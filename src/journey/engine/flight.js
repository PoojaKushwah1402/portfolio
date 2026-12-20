import { mix, smooth } from './noise'
import { gathered } from './timeline'

/** Metres a second on the open road and over the map and photos, before the trip is fitted to its time. */
const ROAD = 260,
  MAP = 190
/** Seconds: the shortest trip, the longest to the map, what the photos and the landing add to that, and how long it takes to get going and to land. */
const SHORTEST = 1.35,
  LONGEST = 3.6,
  PHOTOS = 0.35,
  ENDING = 0.5,
  START = 0.5,
  LAND = 0.8
/** Seconds the climb and the descent keep, however far the trip goes. */
const KEPT = 1.12
const STEPS = 600,
  BLUR = 34

/**
 * The route played as a fast-forward between two distances: one steady flight that eases in and out, whatever lies between.
 * The climb from the road and the descent back to it keep their own pace, so both changes are seen; only the rest is hurried.
 */
export function createFlight({ from, to, climb, descent, photos }) {
  const size = (to - from) / STEPS,
    width = Math.abs(size) || 1e-6,
    at = (i) => from + (i + 0.5) * size,
    low = Math.min(from, to),
    high = Math.max(from, to),
    across = (p) => Math.max(0, Math.min(high, p.to) - Math.max(low, p.from)) / (p.to - p.from)
  const longest = LONGEST + PHOTOS * (high >= photos) + ENDING * across(descent),
    reach = Math.max(1, Math.round(BLUR / width))
  /** Seconds per metre along the trip if everything but the two changes goes `hurry` times faster, without steps between fast and slow. */
  const paceAt = (hurry) => {
    const sharp = Array.from({ length: STEPS }, (_, i) => {
      const a = at(i),
        kept = [climb, descent].find((p) => a > p.from && a < p.to)
      return Math.log(kept ? (kept.to - kept.from) / KEPT : mix(ROAD, MAP, smooth(climb.to - 40, climb.to, a)) * hurry)
    })
    let sum = 0,
      n = 0
    const sums = [0]
    for (const s of sharp) sums.push(sums.at(-1) + s)
    return sharp.map((_, i) => {
      const a = Math.max(0, i - reach),
        b = Math.min(STEPS, i + reach + 1)
      sum = sums[b] - sums[a]
      n = b - a
      return width / Math.exp(sum / n)
    })
  }
  const total = (list) => list.reduce((sum, s) => sum + s, 0),
    natural = total(paceAt(1)) + (START + LAND) / 2,
    wanted = Math.min(longest, Math.max(SHORTEST, natural * 0.85)),
    start = Math.min(START, wanted * 0.37),
    land = Math.min(LAND, wanted * 0.5),
    ramps = (start + land) / 2
  let slow = 0.05,
    fast = 14
  for (let i = 0; i < 22; i++) {
    const middle = Math.sqrt(slow * fast)
    total(paceAt(middle)) + ramps > wanted ? (slow = middle) : (fast = middle)
  }
  const clock = new Float64Array(STEPS + 1)
  paceAt(fast).forEach((seconds, i) => {
    clock[i + 1] = clock[i] + seconds
  })
  const end = clock[STEPS],
    duration = end + ramps
  let i = 0
  return {
    duration,
    /** Where the flight is after `t` seconds, and how far it looks past the boards, 0 to 1. */
    at(t) {
      const now = t < duration - land ? gathered(t, start) : end - gathered(duration - t, land)
      while (i < STEPS - 1 && clock[i + 1] < now) i++
      const a = t >= duration ? to : from + size * (i + Math.min(1, Math.max(0, (now - clock[i]) / (clock[i + 1] - clock[i]))))
      return { a, calm: smooth(0, start, t) * (1 - smooth(duration - land * 1.4, duration - 0.1, t)), done: t >= duration }
    },
  }
}
