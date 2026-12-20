const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const fade = (t) => t * t * (3 - 2 * t)

export const clamp01 = (t) => Math.min(1, Math.max(0, t))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => fade(clamp01((x - a) / (b - a)))
export { hash }

export const valueNoise = (x, y) => {
  const X = Math.floor(x),
    Y = Math.floor(y),
    u = fade(x - X),
    v = fade(y - Y)
  return mix(mix(hash(X, Y), hash(X + 1, Y), u), mix(hash(X, Y + 1), hash(X + 1, Y + 1), u), v)
}

/** Tileable noise for the shaders: red is value noise, green is four octaves of it, both repeating every 64 units. */
export function noisePixels(size = 1024, period = 64) {
  const octave = (cells) => {
    const grid = new Float32Array(cells * cells).map((_, i) => hash((i % cells) + cells, Math.floor(i / cells) + 7))
    const step = cells / size,
      out = new Float32Array(size * size)
    const lo = new Uint16Array(size),
      hi = new Uint16Array(size),
      w = new Float32Array(size)
    for (let i = 0; i < size; i++) {
      const p = i * step
      lo[i] = Math.floor(p) % cells
      hi[i] = (lo[i] + 1) % cells
      w[i] = fade(p - Math.floor(p))
    }
    for (let y = 0; y < size; y++) {
      const a = lo[y] * cells,
        b = hi[y] * cells,
        v = w[y]
      for (let x = 0; x < size; x++)
        out[y * size + x] = mix(mix(grid[a + lo[x]], grid[a + hi[x]], w[x]), mix(grid[b + lo[x]], grid[b + hi[x]], w[x]), v)
    }
    return out
  }
  const octaves = [1, 2, 4, 8].map((k) => octave(period * k)),
    data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = octaves[0][i] * 255
    data[i * 4 + 1] = octaves.reduce((sum, o, k) => sum + o[i] * 0.5 ** (k + 1), 0) * 255
    data[i * 4 + 3] = 255
  }
  return data
}
