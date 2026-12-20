/**
 * CSS transform that lays a width × height element on a rectangle in the 3D world.
 * The element's own place on the page (size.x, size.y) is cancelled first.
 * origin is the element's top left corner, right and down are world vectors spanning its full width and height.
 */
export function planeTransform(viewProjection, stage, size, origin, right, down) {
  const e = viewProjection,
    clip = ([x, y, z], w) => [0, 1, 2, 3].map((r) => e[r] * x + e[r + 4] * y + e[r + 8] * z + e[r + 12] * w)
  const column = (v, w, k) => {
    const [x, y, , q] = clip(v, w)
    return [(((x + q) * stage.width) / 2) * k, (((q - y) * stage.height) / 2) * k, 0, q * k]
  }
  const a = column(right, 0, 1 / size.width),
    b = column(down, 0, 1 / size.height),
    c = column(origin, 1, 1)
  const depth = c[3] || 1,
    n = (v) => +(v / depth).toFixed(9)
  return `translate(${-size.x}px, ${-size.y}px) matrix3d(${[...a, ...b].map(n)},0,0,1,0,${c.map(n)})`
}
