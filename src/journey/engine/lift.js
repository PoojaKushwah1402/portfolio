import { LENS, carryUp, soft } from './aloft'
import { LIFT, SEAM, pinAt } from './course'
import { mix } from './noise'
import { planeTransform } from './plane'
import { glided, progress } from './timeline'

/** Lengths in screens scrolled: the climb, the pins coming down one after the other, and time to read. `BEAT` is the gap between two pins. */
const CLIMB = 2.32,
  ARRIVE = 1.2,
  READ = 0.48,
  BEAT = 0.27,
  FIRST = 0.12
/** Then the view travels down the trail to the legend, easing in and out, and stays for a while. */
const EASE = 0.34,
  STAY = 0.4
/** The first fact hangs at the top of the trail, the furthest point. */
const spotAt = (i) => pinAt(3 - i)

/**
 * The camera leaves the road at driving speed, climbs over the valley and ends looking straight down, while the valley
 * turns into a printed trail map. The painted words travel with it and become the map's heading.
 * `screen` is how many metres of road go by in one screen of scrolling.
 */
export function createLift({ stage, world, page, screen }) {
  const W = stage.width,
    S = stage.height,
    stacked = W < 1000,
    phone = W < 700,
    sheet = page.querySelector('.sheet'),
    pins = [...sheet.querySelectorAll('.pins li')]
  const text = sheet.querySelector('.lead'),
    textEnd = text.offsetTop + text.offsetHeight,
    label = Math.max(...pins.map((li) => li.lastElementChild.offsetHeight)) / 2
  // ── the settled map: where the trail runs on screen and how far apart its pins are
  const trailX = phone ? 40 : stacked ? W * 0.2 : W * 0.615,
    top = stacked ? Math.max(S * (phone ? 0.5 : 0.46), textEnd + label + 22) : S * 0.25,
    gap = stacked ? Math.min(phone ? 98 : 108, (S - 62 - label - top) / 3) : S * 0.183
  const k = gap / 100,
    F = S / 2 / Math.tan((LENS * Math.PI) / 360),
    high = F / k,
    settled = { x: (W / 2 - trailX) / k, y: high, a: pinAt(3) - (S / 2 - top) / k, yaw: 0, pitch: -Math.PI / 2, roll: 0, fov: LENS }
  const toWorld = (px, py) => [settled.x + (px - W / 2) / k, settled.a + (S / 2 - py) / k]
  pins.forEach((li, i) => {
    li.style.left = `${W / 2 + (world.roadX(spotAt(i)) - settled.x) * k}px`
    li.style.top = `${S / 2 - (spotAt(i) - settled.a) * k}px`
  })
  sheet.style.setProperty('--drop', `${Math.min(72, gap * 0.48)}px`)
  const [quietFrom, quietTo] = stacked
    ? [toWorld(0, textEnd + 46)[1], toWorld(0, textEnd + 4)[1]]
    : [toWorld(text.offsetLeft + text.offsetWidth + 150, 0)[0], toWorld(text.offsetLeft + text.offsetWidth + 10, 0)[0]]
  world.setMap({
    centre: [world.roadX(LIFT + 60), LIFT + 60],
    reach: (Math.hypot(W, S) / k) * 0.8,
    quiet: stacked ? [0, 1, quietFrom, quietTo] : [1, 0, quietFrom, quietTo],
    trail: Math.max(2.5, (phone ? 3.2 : 4.6) / k),
  })
  const heading = [...sheet.querySelectorAll('h2 span')].map((el) => {
    const h2 = el.offsetParent === sheet ? { offsetLeft: 0, offsetTop: 0 } : el.offsetParent
    return { x: h2.offsetLeft + el.offsetLeft, y: h2.offsetTop + el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }
  })
  const block = { x: heading[0].x + Math.max(...heading.map((l) => l.w)) / 2, y: (heading[0].y + heading[2].y + heading[2].h) / 2 }
  /** The words lie on the ground, wherever the camera sees screen point (px, py), as large as they will be printed. */
  const layHeading = (p, px, py) => {
    const f = S / 2 / Math.tan((p.fov * Math.PI) / 360),
      u = (px - W / 2) / f,
      v = (S / 2 - py) / f,
      sin = Math.sin(p.pitch),
      cos = Math.cos(p.pitch),
      ahead = cos - v * sin,
      fall = -(sin + v * cos),
      reach = p.y / fall,
      m = reach / f
    const x = p.x + (u * Math.cos(p.yaw) + ahead * Math.sin(p.yaw)) * reach,
      a = p.a + (ahead * Math.cos(p.yaw) - u * Math.sin(p.yaw)) * reach,
      tall = Math.min(2.6, -1 / sin) * m
    world.setHeading(
      heading.map((l) => ({
        x0: x + (l.x - block.x) * m,
        x1: x + (l.x + l.w - block.x) * m,
        a0: a - (l.y - block.y) * tall,
        a1: a - (l.y + l.h - block.y) * tall,
      })),
    )
  }

  /** How far down the trail is inked `u` screens after the climb: from pin to pin, resting a moment at each. */
  const stops = [settled.a + S / 2 / k + 8, ...pins.map((_, i) => spotAt(i)), SEAM - 10]
  const lineAt = (u) =>
    stops
      .slice(1)
      .reduce((a, next, i) => a + (next - stops[i]) * soft(i ? FIRST + (i - 1) * BEAT + 0.08 : 0, FIRST + i * BEAT, u), stops[0])

  // ── the legend, one screen further down the same sheet
  const legend = sheet.querySelector('.legend'),
    columns = [...legend.querySelectorAll('[data-column]')].map((el) => {
      let x = 0,
        y = 0
      for (let e = el; e !== sheet; e = e.offsetParent) {
        x += e.offsetLeft
        y += e.offsetTop
      }
      return { x, y, right: x + el.offsetWidth, bottom: y + el.offsetHeight }
    })
  const bottom = Math.max(...columns.map((c) => c.bottom)),
    travel = Math.max(S, bottom + (phone ? 28 : 40) - S),
    start = CLIMB + ARRIVE + READ
  world.setLegend(
    [0, 1]
      .map((i) => columns[i] ?? columns[0])
      .map((c) => {
        const [x0, a0] = toWorld(c.x - 16, c.y),
          [x1, a1] = toWorld(c.right, c.bottom)
        return { x0, x1, a0, a1 }
      }),
  )
  const travelled = (s) =>
    Math.round(glided(Math.max(0, Math.min(travel / S + EASE, (s - LIFT) / screen - start)), travel / S, EASE) * S * 4) / 4
  /** Where the legend can be read from its top. */
  const readAt = () => {
    let s = LIFT + start * screen
    while (travelled(s) < Math.min(travel, legend.offsetTop - (phone ? 12 : 0)) - 0.5) s += 0.05
    return s
  }

  const box = { x: 0, y: 0, width: W, height: S },
    [left, far] = toWorld(0, 0),
    origin = [left, 0, -far],
    right = [W / k, 0, 0],
    down = [0, 0, S / k],
    shown = {}
  const set = (name, value) => {
    if (shown[name] === value) return false
    shown[name] = value
    return true
  }
  return {
    length: (start + travel / S + EASE + STAY) * screen,
    legendAt: readAt(),
    climb: { from: LIFT, to: LIFT + CLIMB * screen },
    settledAt: LIFT + (CLIMB + ARRIVE) * screen,
    /** Metres a second the camera may climb at most, so a hard flick still shows the whole way up. */
    pace: (CLIMB * screen) / 1.6,
    /** Carries the driving pose up towards the map. Returns how far the valley has turned into it, 0 to 1. */
    apply(p, s) {
      const t = progress(0, CLIMB * screen, s - LIFT)
      if (!t) {
        world.setChart(0, 1e6)
        world.setMorph(0)
        return 0
      }
      const down = travelled(s)
      if (set('beyond', down > 0)) world.showBeyond(down > 0)
      carryUp(p, settled, t)
      const u = progress(0.05, 0.985, t),
        chart = mix(u, soft(0, 1, u), 0.5),
        glide = soft(0.1, 0.9, t),
        aside = phone ? glide : soft(0.12, 0.62, t)
      world.setChart(chart, lineAt((s - LIFT) / screen - CLIMB))
      world.setMorph(soft(0.02, 0.36, t))
      layHeading(p, mix(W * (phone ? 0.6 : 0.5), block.x, aside), mix(S * (stacked ? 0.68 : 0.65), block.y, glide))
      p.a -= down / k
      return chart
    },
    /** Lays the printed sheet on the ground it belongs to. */
    print(m, s) {
      const t = progress(0, CLIMB * screen, s - LIFT),
        ink = soft(0.93, 0.995, t)
      if (set('on', ink > 0)) sheet.style.visibility = ink > 0 ? 'visible' : 'hidden'
      const done = t > 0.9995
      if (set('done', done)) {
        sheet.classList.toggle('settled', done)
        world.showHeading(!done)
      }
      if (!ink) return
      if (set('ink', ink)) sheet.style.setProperty('--ink-in', ink.toFixed(3))
      sheet.style.transform = t >= 1 ? `translate3d(0, ${-travelled(s)}px, 0)` : planeTransform(m, stage, box, origin, right, down)
      pins.forEach((li, i) => {
        const on = soft(FIRST + i * BEAT - 0.05, FIRST + i * BEAT + 0.15, (s - LIFT) / screen - CLIMB)
        if (set(i, on)) li.style.setProperty('--on', on.toFixed(3))
      })
    },
  }
}
