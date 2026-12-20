/** Screens scrolled while the sheet comes in, while its top then stands still, and while its last row stands still before it leaves. */
export const SHEET = { slide: 0.85, head: 0.7, foot: 0.8 }
/** Seconds each rest lasts at least, even in a hard flick; screens a second the page may catch up with the wheel afterwards. */
const HOLD = 0.5,
  CATCH_UP = 3
/** Screens the page may be ahead of the camera on its way down and back up, so the two never come apart. */
const AHEAD = 0.35

/**
 * Follows the scroll position, exactly, except where a hard flick would skip a rest of the photos: there it waits half a
 * second and then catches up, and in the descent, where it waits for the camera. `land`, `head`, `foot` and `leave` are where the two rests start and end.
 */
export function createRests({ stage, land, head, foot, leave, arrived }) {
  const S = stage.height,
    rests = [
      { from: land, to: head, seconds: 0 },
      { from: foot, to: leave, seconds: 0 },
    ]
  let at = null,
    behind = false
  return {
    jump(y) {
      at = y
      behind = false
      for (const r of rests) r.seconds = HOLD
      return y
    },
    /** `landed`: the sheet covers everything. `camera`: how far the camera is in the last picture, in screens after `leave`. `settled`: it has arrived. */
    follow(y, dt, { landed, camera, settled }) {
      if (at === null) return this.jump(y)
      let lowest = -Infinity,
        highest = Infinity
      const hold = Math.abs(y - at) > S * 14 ? HOLD * 0.4 : HOLD
      for (const r of rests) {
        if (at >= r.from - 2 && at <= r.to + 2) r.seconds += landed ? dt : 0
        else if (at < r.from - S * 0.15 || at > r.to + S * 0.15) r.seconds = 0
        if (r.seconds >= hold) continue
        if (at <= r.to) highest = Math.min(highest, r.to)
        if (at >= r.from) lowest = Math.max(lowest, r.from)
      }
      if (!landed && at <= land) highest = Math.min(highest, land)
      if (!settled && at <= arrived) highest = Math.min(highest, arrived)
      if (camera > 0.01 && !settled) highest = Math.min(highest, Math.max(at, leave + (camera + AHEAD) * S))
      if (camera > 0.01) lowest = Math.max(lowest, Math.min(at, leave + (camera - AHEAD) * S))
      const goal = Math.max(lowest, Math.min(highest, y)),
        most = behind && at > land - S ? CATCH_UP * S * dt : Infinity
      at += Math.max(-most, Math.min(most, goal - at))
      behind = Math.abs(y - at) > 0.5
      return at
    },
  }
}
