import { LIFT, START, boardAt, sideOf } from './course'
import { createLanding } from './landing'
import { createLift } from './lift'
import { mix, smooth } from './noise'
import { planeTransform } from './plane'
import { follow, hill, pacing, progress } from './timeline'

/** How a board is read: sideways shift of the camera, how long the road slows, and over what stretch. */
const READING = { wide: { shift: 2.2, slow: 2.1, reach: 0.45, blend: 0.78 }, stacked: { shift: 5.2, slow: 2.1, reach: 0.5, blend: 1.25 } }
/** CRUISE is screens per metre; the lags say how many seconds the camera takes to catch up, longer in the climb so a hard flick stays gentle. */
const CRUISE = 0.018,
  LAG = 0.1,
  CLIMB_LAG = 0.2,
  TURN_LAG = 0.22
/** On a menu flight the camera goes a little higher, cuts the corners, and aims far ahead instead of turning to every board. */
const FLIGHT = { higher: 5, follow: 0.5, aim: 80, turn: 0.45, lag: 0.14, turnLag: 0.42 }

/**
 * One unbroken camera move along the road. Scroll is distance: easy between stops, slow past each board.
 *
 * Everything written is HTML. Each piece is laid out in CSS the way it should look at its reading moment, then pinned
 * to the spot in the valley that the camera would see there. From then on it is simply a thing you drive towards and past.
 */
export function createDrive({ stage, world, page, finale, tile, nav }) {
  const W = stage.width,
    S = stage.height,
    stacked = W < 1000,
    phone = W < 700,
    fov = phone ? 56 : stacked ? 52 : 46,
    F = S / 2 / Math.tan((fov * Math.PI) / 360)
  const { roadX } = world,
    steer = (a) => Math.atan((roadX(a + 23) - roadX(a + 1)) / 22),
    bend = (a) => (steer(a + 4) - steer(a - 14)) / 18,
    farSteer = (a) => FLIGHT.turn * Math.atan((roadX(a + FLIGHT.aim) - roadX(a)) / FLIGHT.aim)
  const depthOf = (el) => +(stacked ? (el.dataset.depthStacked ?? el.dataset.depth) : el.dataset.depth)
  const boxOf = (el) => {
    let x = 0,
      y = 0
    for (let e = el; e && e !== page && e !== finale; e = e.offsetParent) {
      x += e.offsetLeft
      y += e.offsetTop
    }
    return { x, y, width: el.offsetWidth, height: el.offsetHeight }
  }
  const tilt = (y) => Math.atan((y - S / 2) / F)

  // ── reading pose at each stop
  const horizon = S * (stacked ? 0.25 : 0.47),
    how = READING[stacked ? 'stacked' : 'wide']
  const groups = [...page.querySelectorAll('[data-stop]')].map((el) => {
    const i = +el.dataset.stop,
      a = boardAt(i),
      side = sideOf(i)
    const pieces = [...el.querySelectorAll('[data-depth]')].map((e) => ({ el: e, box: boxOf(e), depth: depthOf(e) })),
      near = Math.min(...pieces.map((p) => p.depth)),
      far = Math.max(...pieces.map((p) => p.depth))
    const bottom = Math.max(...pieces.map((p) => p.box.y + p.box.height)),
      at = a - near,
      shift = side * how.shift
    // turn just enough for the road's edge to clear the side of the board that faces it
    const edge = Math.min(...pieces.map((p) => (side > 0 ? p.box.x - W / 2 : W / 2 - p.box.x - p.box.width))),
      roadAway = side * (roadX(at + far) - roadX(at) - shift)
    const turn = phone ? side * -0.035 : stacked ? side * 0.06 : side * Math.atan((roadAway + world.roadHalf + 1 - edge / (F / far)) / far)
    return {
      side,
      a,
      at,
      pieces,
      height: 0.7 + ((bottom - horizon) * near) / F,
      slow: (how.slow * S) / near,
      reach: how.reach * near,
      blend: how.blend * near,
      x: shift,
      yaw: turn - steer(at),
      pitch: tilt(horizon),
    }
  })
  const cruise = Math.max(...groups.map((g) => g.height)),
    open = tilt(S * (stacked ? 0.5 : 0.56)),
    level = stacked ? -0.15 : -0.085

  // ── scroll to distance, distance to pose: both without joints
  const lift = createLift({ stage, world, page, screen: 1 / CRUISE }),
    route = pacing({ from: START, to: LIFT + lift.length, cruise: CRUISE * S, stops: groups })
  const poseAt = (a, calm = 0) => {
    const p = {
      a,
      x: roadX(a) * mix(1, FLIGHT.follow, calm),
      y: cruise + FLIGHT.higher * calm,
      yaw: mix(steer(a), farSteer(a), calm),
      pitch: mix(open, level, Math.max(smooth(START, START + 62, a), smooth(START - 2, START - 64, a))),
      roll: 0,
      fov,
    }
    let lean = 1
    for (const g of groups) {
      const w = hill((a - g.at) / g.blend) * (1 - calm)
      p.x += g.x * w
      p.yaw += g.yaw * w
      p.pitch += (g.pitch - level) * w
      lean -= 0.75 * w
    }
    p.roll = -bend(a) * 2.4 * lean * (1 - 0.85 * calm)
    return p
  }
  const lightAt = (a) => smooth(START, boardAt(4), a)

  // ── pin every piece to the valley
  const pin = ({ el, box, depth }, from, stopA = START) => {
    world.setPose(from)
    const b = world.basis(),
      k = depth / F,
      point = (px, py) => [0, 1, 2].map((i) => b.eye[i] + b.right[i] * (px - W / 2) * k + b.up[i] * (S / 2 - py) * k + b.ahead[i] * depth)
    return {
      el,
      box,
      depth,
      stopA,
      w: box.width * k,
      h: box.height * k,
      origin: point(box.x, box.y),
      centre: point(box.x + box.width / 2, box.y + box.height / 2),
      across: b.right,
      up: b.up,
      right: b.right.map((v) => v * box.width * k),
      down: b.up.map((v) => -v * box.height * k),
    }
  }
  const opening = [...page.querySelectorAll('[data-opening]')].map((el) => pin({ el, box: boxOf(el), depth: depthOf(el) }, poseAt(START)))
  const boards = groups.flatMap((g) =>
    g.pieces.map((p) => ({ ...pin(p, { a: g.at, x: roadX(g.at) + g.x, y: cruise, yaw: steer(g.at) + g.yaw, pitch: g.pitch, fov }, g.a) })),
  )
  const pinned = [...opening, ...boards]
  world.setBoards(pinned.filter((p) => p.el.matches(stacked ? '.poster, .card' : '.poster, .card, .facts')))
  // ── the end of the page comes back to the same spot on the road; on narrow screens its board follows below as a card
  const last = [...finale.querySelectorAll('[data-ending]')]
      .filter((el) => !stacked || !el.matches('.letter'))
      .map((el) => ({ el, box: boxOf(el), depth: depthOf(el) })),
    landing = createLanding({ stage, world, poseAt, pin, pieces: last, tile })
  world.setBoards(
    last.filter((p) => p.el.matches('.letter')).map((p) => pin(p, poseAt(START))),
    'ending',
  )
  // nearer things are drawn over further ones
  for (const p of pinned) p.el.style.zIndex = Math.round(12000 - p.stopA * 10 - p.depth * 2)

  /** How far the nearest passing piece has slid under the menu, 0 to 1. */
  const covers = (m, q) => {
    const corner = (u, v) => {
      const [x, y, z] = [0, 1, 2].map((i) => q.origin[i] + q.right[i] * u + q.down[i] * v),
        w = m[3] * x + m[7] * y + m[11] * z + m[15]
      return w < 0.5
        ? null
        : [(((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) * W) / 2, ((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * S) / 2]
    }
    const all = [corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)]
    if (all.includes(null)) return 0
    const xs = all.map((c) => c[0]),
      ys = all.map((c) => c[1])
    return Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 ? 0 : progress(nav + 10, nav - 14, Math.min(...ys))
  }

  const lay = (m, q) => {
    q.el.style.transform = planeTransform(m, stage, q.box, q.origin, q.right, q.down)
  }
  const look = { a: null, from: 0, yaw: 0, roll: 0, calm: 0, ease: 0 },
    end = LIFT + lift.length
  return {
    pose: (y) => poseAt(route.distanceAt(y)),
    cruise,
    boards,
    groups,
    length: route.length,
    marks: groups.map((g) => route.scrollAt(g.at)),
    settled: route.scrollAt(lift.settledAt),
    legend: route.scrollAt(lift.legendAt),
    climb: lift.climb,
    look,
    /** Scroll to metres and back, also past the end of the road, where a screen stays as long as before. */
    distanceAt: (y) => (y < route.length ? route.distanceAt(y) : end + (y - route.length) / (CRUISE * S)),
    scrollAt: (a) => (a < end ? route.scrollAt(a) : route.length + (a - end) * CRUISE * S),
    /** Moves the camera towards scroll position `y`: distance eases in and out, steering settles a little later. Without `dt` it goes there at once; `calm` is given on a menu flight, which sets its own pace. */
    update(y, dt, calm) {
      const target = route.distanceAt(y),
        still = dt === undefined || look.a === null
      const climbing = smooth(LIFT - 22, LIFT + 10, look.a ?? 0),
        above = smooth(lift.settledAt - 12, lift.settledAt + 4, look.a ?? 0),
        slow = climbing * (1 - above),
        lag = mix(LAG, CLIMB_LAG, slow),
        most = calm === undefined ? mix(700, lift.pace, slow) * (dt ?? 0) : Infinity,
        step = follow(look.from, target, lag, dt ?? 0) - look.from
      look.from = still ? target : look.from + Math.max(-most, Math.min(most, step))
      look.a = still ? target : follow(look.a, look.from, lag, dt)
      look.calm = still ? 0 : follow(look.calm, calm ?? 0, FLIGHT.lag, dt)
      look.ease = still ? 0 : follow(look.ease, calm === undefined ? 0 : 1, 0.4, dt)
      const turnLag = mix(TURN_LAG, FLIGHT.turnLag, look.ease)
      const p = poseAt(look.a, look.calm)
      look.yaw = p.yaw = still ? p.yaw : follow(look.yaw, p.yaw, turnLag, dt)
      look.roll = p.roll = still ? p.roll : follow(look.roll, p.roll, turnLag, dt)
      world.setLight(lightAt(look.a))
      const chart = lift.apply(p, look.a)
      world.setPose(p)
      const m = world.viewProjection
      let cover = 0
      for (const q of pinned) {
        const ahead = -q.centre[2] - p.a,
          visible = ahead > 1 && ahead < 290 && look.a < LIFT + 8
        if (q.visible !== visible) {
          q.visible = visible
          q.el.style.visibility = visible ? 'visible' : 'hidden'
        }
        if (!visible) continue
        lay(m, q)
        q.el.style.opacity = progress(290, 250, ahead).toFixed(2)
        if (ahead < 70) cover = Math.max(cover, covers(m, q))
      }
      lift.print(m, look.a)
      return { cover, chart }
    },
    landing,
  }
}
