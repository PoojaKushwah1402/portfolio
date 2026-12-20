import { clamp01 } from './noise'

export const progress = (from, to, at) => clamp01((at - from) / (to - from))
/** A soft hill: 1 at the top, level there, and fading out on both sides without a corner anywhere. */
export const hill = (d) => Math.exp(-d * d)

/**
 * Turns scrolling into distance. Pace is the number of pixels scrolled per metre: `cruise` on the open road, rising
 * softly by `slow` around every stop. Because pace is one smooth curve, the camera never changes speed at a joint.
 */
export function pacing({ from, to, cruise, stops }) {
  const step = 0.25,
    n = Math.ceil((to - from) / step),
    size = (to - from) / n,
    pace = (a) => stops.reduce((sum, s) => sum + s.slow * hill((a - s.at) / s.reach), cruise)
  const scroll = new Float64Array(n + 1)
  for (let i = 1; i <= n; i++) {
    const a = from + i * size
    scroll[i] = scroll[i - 1] + (size / 6) * (pace(a - size) + 4 * pace(a - size / 2) + pace(a))
  }
  return {
    length: scroll[n],
    scrollAt(a) {
      const u = Math.min(n, Math.max(0, (a - from) / size)),
        i = Math.min(n - 1, Math.floor(u))
      return scroll[i] + (scroll[i + 1] - scroll[i]) * (u - i)
    },
    distanceAt(y) {
      if (y <= 0) return from
      if (y >= scroll[n]) return to
      let lo = 0,
        hi = n
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        scroll[mid] > y ? (hi = mid) : (lo = mid)
      }
      const a = from + lo * size,
        h = scroll[hi] - scroll[lo],
        t = (y - scroll[lo]) / h,
        m0 = h / pace(a),
        m1 = h / pace(a + size)
      return a + t * (m0 + t * (3 * size - 2 * m0 - m1 + t * (m0 + m1 - 2 * size)))
    },
  }
}

/** Follows a moving value with a soft lag that takes the same time at any frame rate. */
export const follow = (value, target, seconds, dt) => target + (value - target) * Math.exp(-dt / seconds)

/** How far something has come `t` after setting off, if it takes `ramp` to reach its full pace of 1. */
export const gathered = (t, ramp) => {
  const u = clamp01(t / ramp)
  return ramp * (u ** 3 - u ** 4 / 2) + Math.max(0, t - ramp)
}
/** A stretch of `length` at pace 1 that eases in and out, `ramp` at each end. It takes `length + ramp`. */
export const glided = (t, length, ramp) => (t < (length + ramp) / 2 ? gathered(t, ramp) : length - gathered(length + ramp - t, ramp))
