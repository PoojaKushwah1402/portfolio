/** Loads the valley heightmap: base64 gzip in JSON, predicted from its neighbours, low bytes then high bytes, 1/8 m steps. */
export async function loadHeights(size, onProgress) {
  const response = await fetch(`/journey/heights-${size}.json`)
  if (!response.ok) throw new Error(`heights: ${response.status}`)
  const total = size === 1024 ? 1374430 : 371090,
    parts = [],
    reader = response.body.getReader()
  for (let seen = 0, next; !(next = await reader.read()).done;) {
    parts.push(next.value)
    seen += next.value.length
    onProgress(Math.min(1, seen / total))
  }
  const packed = Uint8Array.from(atob(JSON.parse(await new Blob(parts).text()).heights), (c) => c.charCodeAt(0))
  const bytes = new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const count = size * size,
    raw = new Uint16Array(count),
    heights = new Float32Array(count)
  for (let j = 0, k = 0; j < size; j++)
    for (let i = 0; i < size; i++, k++) {
      const z = bytes[k] | (bytes[count + k] << 8),
        delta = (z >> 1) ^ -(z & 1)
      const left = i ? raw[k - 1] : j ? raw[k - size] : 0
      raw[k] = left + delta + (i && j ? raw[k - size] - raw[k - size - 1] : 0)
      heights[k] = raw[k] / 8
    }
  return heights
}
