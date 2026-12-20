import { LENS, carryUp, soft } from './aloft'
import { START } from './course'
import { smooth } from './noise'
import { planeTransform } from './plane'
import { follow, gathered, progress } from './timeline'

/**
 * The end of the page in screens scrolled after the photos start to leave: the camera comes down from `from` to `to`,
 * rolls to a stop at `stop`, and at `length` the last thing has arrived.
 */
export const LANDING = { from: 0.25, to: 1.9, stop: 3.1, length: 3.5 }
/** Metres the road goes by in a screen, and over how many screens it slows down; how fast the sky view runs out; seconds the descent and the climb back take at least; screens a second elsewhere. */
const PACE = 64,
  BRAKE = 0.62,
  GLIDE = { until: 0.9, ease: 0.55 },
  SWIFTEST = [1.6, 1.2],
  FREE = 3,
  LAG = 0.12
/** The photos' snow lies as if the view from the sky showed this many metres from top to bottom, and is centred here. */
const TALL = 520,
  OVER = 78
/**
 * Everything stands in the valley from the start, one thing behind the other, small at first. `lead` is how many metres further
 * down the road each one begins; between `from` and `to` it is caught up with. So they grow to full size one after the other.
 */
const COMING = {
  ask: { lead: 62, from: 1.6, to: 2.6 },
  big: { lead: 150, from: 2.0, to: 3.05 },
  role: { lead: 165, from: 2.06, to: 3.12 },
  letter: { lead: 84, from: 2.5, to: LANDING.length },
}
/** Without a board beside the road, the headline takes the time up to the end. */
const ALONE = { big: { to: 3.36 }, role: { to: LANDING.length } }
/** The valley is still under the photos' snow before this, so nothing is seen of what stands in it. */
const HIDDEN_UNTIL = 0.9

/**
 * The lift in reverse. The photos' snow turns into the valley's own snow seen from above, the camera comes down and looks up,
 * touches down rolling, and drives to the spot where the page began: first the painted words, then the question, the headline, and the board.
 */
export function createLanding({ stage, world, poseAt, pin, pieces, tile }) {
  const W = stage.width,
    S = stage.height,
    k = S / TALL,
    sky = { x: 0, y: S / 2 / Math.tan((LENS * Math.PI) / 360) / k, pitch: -Math.PI / 2, fov: LENS }
  const rest = { ...poseAt(START) },
    withBoard = pieces.some((p) => p.el.matches('.letter')),
    parts = pieces.map((piece) => {
      const veil = piece.el.matches('.veil'),
        name = veil ? 'ask' : Object.keys(COMING).find((c) => piece.el.classList.contains(c))
      return { ...pin(piece, { ...rest }), name, veil, ...COMING[name], ...(withBoard ? {} : ALONE[name]) }
    })
  const look = { x: null, from: 0, there: false, dawn: -1 }
  const gap = (x) => PACE * gathered(LANDING.stop - x, BRAKE),
    overAt = (raw) => OVER + (S * gathered(GLIDE.until - raw, GLIDE.ease)) / k
  const shown = (q, on) => {
    if (q.shown !== on) {
      q.shown = on
      q.el.style.visibility = on ? 'visible' : 'hidden'
    }
  }

  return {
    /** Puts the photos' snow under the sky view exactly where the sheet shows it: `top` is the sheet's upper edge on screen when the photos start to leave. */
    matchSnow(top) {
      const a = overAt(0)
      world.setPhotoSnow([k / tile.width, k / tile.height, W / 2 / tile.width, (S / 2 + a * k - top) / tile.height])
    },
    /** `raw` is where the page is, in screens after the photos start to leave. The camera follows softly, and never races down. */
    update(raw, dt, hurried) {
      const still = dt === undefined || look.x === null,
        high = look.x > LANDING.from && look.x < LANDING.to,
        most = hurried ? Infinity : (high ? (LANDING.to - LANDING.from) / SWIFTEST[+(raw < look.x)] : FREE) * (dt ?? 0)
      look.from = still ? raw : look.from + Math.max(-most, Math.min(most, follow(look.from, raw, hurried ? 0.05 : LAG, dt) - look.from))
      look.x = still ? raw : follow(look.x, look.from, hurried ? 0.05 : LAG, dt)
      if (raw <= LANDING.from && look.x < LANDING.from) look.x = look.from = raw // until the descent starts, the snow moves with the page to the pixel
      const x = look.x,
        t = 1 - progress(LANDING.from, LANDING.to, x),
        dawn = progress(LANDING.from - 0.03, 1.3, x),
        left = gap(x),
        there = LANDING.length - x < 0.0006,
        seen = x > HIDDEN_UNTIL,
        p = poseAt(START - (there ? 0 : left))
      if (t > 0) carryUp(p, { ...sky, a: overAt(Math.max(0, Math.min(raw, x + 0.25))) }, t)
      world.setLight(2)
      world.setChart(0, 1e6)
      world.setDawn(dawn)
      world.setPose(p)
      world.setSnowfall(smooth(0.55, 1, 1 - t))
      const ahead = { letter: 0 }
      for (const q of parts) ahead[q.name] = q.lead * (1 - soft(q.from, q.to, x))
      world.pushBoard(ahead.letter, seen)
      if (!(look.there && there)) {
        const m = world.viewProjection
        for (const q of parts) {
          const further = ahead[q.name]
          shown(q, seen)
          if (!seen) continue
          q.el.style.transform = there
            ? 'none'
            : planeTransform(m, stage, q.box, [q.origin[0], q.origin[1], q.origin[2] - further], q.right, q.down)
          if (q.veil) q.el.style.opacity = progress(80, 8, left + further).toFixed(2)
        }
      }
      look.there = there
      return { x }
    },
    leave() {
      look.x = null
      look.there = false
      for (const q of parts) shown(q, false)
      world.setDawn(1)
    },
  }
}
