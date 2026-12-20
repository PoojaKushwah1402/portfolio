import Lenis from 'lenis'
import { createFlight } from './flight'
import { LANDING } from './landing'
import { SHEET, createRests } from './rests'
import { createMenu } from './menu'
import { clamp01, smooth } from './noise'
import scene from './scene'

/** How far the loading screen is once the fonts, the code and the scene are there. The rest follows the valley itself. */
const LOADED = { start: 0.04, fonts: 0.08, code: 0.16, scene: 0.2, valley: 0.97 }
const FONTS = ['760 40px "National Park"', '500 16px "National Park"'],
  SAVED_SPOT = 'journey-spot'
const $ = (s, root = document) => root.querySelector(s),
  $$ = (s, root = document) => [...root.querySelectorAll(s)]
const root = document.documentElement
const memory = {
  get: (k) => {
    try {
      return sessionStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k, v) => {
    try {
      sessionStorage.setItem(k, v)
    } catch {
      /* private frame */
    }
  },
}
const canDraw = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2') && 'DecompressionStream' in window
  } catch {
    return false
  }
}

class Journey {
  async open() {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !canDraw()
    this.report(LOADED.start)
    root.classList.toggle('still', still)
    this.wire()
    const code = still ? null : import('./world')
    code?.catch(() => {}) // a failure is handled where the code is used
    await Promise.all(FONTS.map((f) => document.fonts.load(f, 'Pooja 0123')))
    this.report(LOADED.fonts)
    if (!still)
      try {
        await this.start(code)
      } catch (error) {
        console.warn('3D view unavailable, showing the plain version.', error)
        this.world = null
        root.classList.add('still')
      }
    this.report(1)
    root.classList.remove('loading')
    root.classList.add('ready')
    if (this.world)
      setTimeout(() => {
        $('#backdrop').hidden = true
      }, 900)
  }

  report(t) {
    $('#loading .done').style.strokeDashoffset = 100 * (1 - t)
    $('#loading b').textContent = `${Math.round(t * 100)}%`
  }

  async start(code) {
    const { createWorld } = await code,
      stage = this.stageSize(),
      light = stage.width < 700 || (navigator.hardwareConcurrency || 8) <= 4
    this.report(LOADED.code)
    const valley = await scene.scene({
      narrow: stage.width < 1000,
      medium: stage.width < 1240 && stage.height > 700,
      low: stage.height < 760,
      short: stage.height < 890,
      phone: stage.width < 700,
    })
    this.report(LOADED.scene)
    this.world = await createWorld({
      canvas: $('#world'),
      scene: valley,
      quality: light ? 'light' : 'full',
      onProgress: (t) => this.report(LOADED.scene + t * (LOADED.valley - LOADED.scene)),
    })
    this.ratio = Math.min(devicePixelRatio || 1, light ? 1.75 : 1.5)
    this.times = []
    this.last = 0
    this.lenis = new Lenis({ lerp: 0.085, autoRaf: false })
    this.measure()
    this.jump(this.places[location.hash.slice(1)] ?? (+memory.get(SAVED_SPOT) || 0) * this.layout.total)
    $$('.play img').forEach((img) => img.decode().catch(() => {}))
    const loop = (now) => {
      requestAnimationFrame(loop)
      this.tick(now)
    }
    requestAnimationFrame(loop)
  }

  stageSize() {
    const b = $('#probe').getBoundingClientRect()
    return { width: Math.round(b.width), height: Math.round(b.height) }
  }

  measure() {
    const stage = this.stageSize(),
      page = $('.drive .stage')
    for (const el of $$('[data-depth]')) el.style.transform = 'none'
    root.style.setProperty('--stage', `${stage.height}px`) // fixed until the next measuring, so a phone's keyboard moves nothing
    this.world.resize(stage.width, stage.height, this.ratio)
    this.director = scene.direct({
      stage,
      page,
      world: this.world,
      finale: $('.finale .end'),
      tile: { width: 1280, height: 760 },
      nav: $('.nav').offsetHeight,
    })
    const S = stage.height,
      length = Math.round(this.director.length),
      sled = $('.sled').offsetHeight,
      rest = $('.end').offsetHeight - S,
      px = (screens) => Math.round(S * screens)
    // the sheet slides in, its top stands still, it scrolls by, its last row stands still, and then the camera comes down; what does not fit the last screen scrolls on
    const land = length + px(SHEET.slide),
      head = land + px(SHEET.head),
      foot = head + sled - S,
      leaves = foot + px(SHEET.foot),
      arrived = leaves + px(LANDING.length)
    $('.drive').style.height = `${length + S}px`
    for (const [name, value] of Object.entries({
      wait: head - length,
      hang: -(head - length) - sled + S,
      stay: leaves - foot,
      run: arrived - leaves - S,
      sled: sled + head - length,
      finale: arrived - leaves + rest,
    }))
      root.style.setProperty(`--${name}`, `${value}px`)
    this.layout = { stage, length, land, head, foot, leaves, arrived, strip: $('.strip').offsetHeight, total: arrived + rest }
    this.lenis.resize()
    this.rests = createRests({ stage, land, head, foot, leave: leaves, arrived })
    this.director.landing.matchSnow(S - sled)
    this.places = {
      top: 0,
      work: this.director.marks[0],
      about: this.director.settled,
      stack: this.director.legend,
      play: land,
      contact: arrived,
    }
  }

  jump(y) {
    window.scrollTo(0, y)
    this.lenis?.scrollTo(y, { immediate: true, force: true })
    if (this.layout) {
      this.director.landing.leave()
      this.y = this.scrolled = this.rests.jump(this.within(y))
      this.director.update(this.y)
      this.slide()
    }
  }

  within(y) {
    return Math.max(0, Math.min(this.layout.total, y))
  }

  /**
   * Where the upper edge of the photos' sheet stands at scroll position `y`, and that of the last picture. While the page waits
   * for a rest or for the camera, both are `held`: taken out of the scroll, so that a phone's own scrolling cannot shake them.
   */
  sheetTop(y) {
    const { length, head, foot, leaves } = this.layout
    return y < length ? length - y : -Math.max(0, Math.min(y, foot) - head) - Math.max(0, y - leaves)
  }
  /** How far the strip under the menu has slid down inside that sheet. */
  stripTop(y) {
    const { head, foot, stage, strip } = this.layout
    return Math.max(0, Math.min(-this.sheetTop(y), foot - head + stage.height - strip))
  }
  endTop(y) {
    const { leaves, arrived, stage } = this.layout
    return Math.max(0, leaves + stage.height - y) - Math.max(0, y - arrived)
  }

  /**
   * The photos come in from the left over the held map during the first 85% of a screen and land softly. After a hard flick
   * they wait until the camera is up there, and then take their time. At the end their sheet scrolls away, but the snow stays.
   */
  slide(dt) {
    const { length, land, head, leaves, stage } = this.layout,
      S = stage.height,
      up = this.ended || this.director.look.a > this.director.climb.to + 20,
      wanted = up ? clamp01((this.y - length) / (land - length)) : 0,
      sled = $('.sled')
    const u = (this.slid = dt === undefined ? wanted : Math.min(wanted, (this.slid ?? 0) + dt / (this.flight ? 0.3 : 0.6))),
      shown = u < 0.7 ? u / 0.85 : 1 - (1 - u) ** 2 / 0.51,
      top = this.sheetTop(this.y),
      held = Math.abs(top - this.sheetTop(this.scrolled)) > 0.5
    this.end(u === 1 && this.y > (head + leaves) / 2)
    if (this.ended) this.settle(dt)
    const raw = (this.y - leaves) / S
    // shortly before it leaves, the sheet's own snow makes way for the same snow in the valley
    sled.classList.toggle('bare', this.ended && raw > -0.12)
    this.covered = u === 1 && raw < -0.12
    sled.classList.toggle('held', held)
    sled.style.transform = u < 1 || held ? `translate3d(${((shown - 1) * 112).toFixed(3)}%, ${held ? top.toFixed(2) : 0}px, 0)` : 'none'
    sled.inert = u < 0.47 || raw > 0.6
    sled.style.setProperty('--shift', `${held ? this.stripTop(this.y).toFixed(2) : 0}px`)
    sled.style.setProperty('--under', (clamp01(((this.y - head) / S) * 12) * (1 - smooth(0.84, 0.9, raw))).toFixed(2))
    sled.style.setProperty('--cast', (1 - smooth(0.3, 0.72, raw)).toFixed(2))
    sled.style.setProperty(
      '--drift',
      `${(-7 * (clamp01((this.y - length) / (head - length)) + clamp01((raw + SHEET.foot) / SHEET.foot))).toFixed(2)}px`,
    )
  }

  /** The descent and the last drive. The form wakes up once its board stands in place. */
  settle(dt) {
    const { leaves, arrived, stage } = this.layout,
      now = this.director.landing.update(Math.min(LANDING.length, (this.y - leaves) / stage.height), dt, !!this.flight),
      end = $('.end'),
      top = this.endTop(this.y),
      held = Math.abs(top - this.endTop(this.scrolled)) > 0.5
    const settled = now.x > LANDING.length - (this.standing ? 0.14 : 0.02)
    if (settled !== this.standing) {
      this.standing = settled
      end.inert = !settled
      end.classList.toggle('arrived', settled)
    }
    end.classList.toggle('held', held)
    end.style.transform = held ? `translate3d(0, ${top.toFixed(2)}px, 0)` : 'none'
    this.landed = now
  }

  /** While the photos cover everything, the valley behind them changes from the map to the last picture, and back. */
  end(on) {
    if (on === this.ended) return
    this.ended = on
    this.world.setEnding(on)
    root.classList.toggle('ended', on)
    $('.finale').inert = !on
    $('.end').inert = true
    $('.end').classList.remove('arrived')
    this.standing = false
    if (!on) this.director.landing.leave()
  }

  tick(now) {
    const delta = now - this.last,
      dt = Math.min(0.1, delta / 1000),
      flown = this.flight && this.fly(delta / 1000)
    this.last = now
    this.lenis.raf(now)
    const { total, arrived } = this.layout
    this.scrolled = flown?.y ?? this.within(this.lenis.animatedScroll)
    const y = (this.y = flown
      ? this.rests.jump(flown.y)
      : this.rests.follow(this.scrolled, dt, { landed: this.slid === 1, camera: this.ended ? this.landed.x : 0, settled: this.standing }))
    if (delta < 200 && !this.covered) this.adapt(delta) // before drawing: resizing empties the canvas
    const { cover, chart } = this.ended ? { chart: 1 } : this.director.update(y, dt, flown?.calm)
    this.slide(dt)
    const x = this.ended ? this.landed.x : 0,
      sheet = smooth(0.3, 0.9, chart),
      haze = $('.haze').style
    haze.setProperty(
      '--cover',
      (this.ended ? Math.max(1 - smooth(1.05, 1.7, x), clamp01((y - arrived) / 60)) : Math.max(cover, sheet)).toFixed(2),
    )
    haze.setProperty('--paper-in', `${(sheet * 100).toFixed(1)}%`)
    if (!this.covered) {
      if (!this.ended) this.world.setSnowfall(1 - smooth(0, 0.5, chart))
      this.world.render(now / 1000)
    }
    this.markSection(y)
    if (Math.abs(y - (this.saved ?? -99)) > 40) {
      this.saved = y
      memory.set(SAVED_SPOT, (y / total).toFixed(5))
    }
  }

  markSection(y) {
    const S = this.layout.stage.height,
      { work, about, stack, play } = this.places,
      here =
        y > this.layout.leaves + S * 0.9
          ? 'contact'
          : y > play - S * 0.6
            ? 'play'
            : y > stack - S * 0.5
              ? 'stack'
              : y > about - S * 1.8
                ? 'about'
                : y > work - S * 0.9
                  ? 'work'
                  : 'top'
    if (here !== this.here) {
      this.here = here
      $$('.nav nav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.to === here))
    }
  }

  /** Trades pixels for speed on slower machines. If fewer pixels change nothing (a browser saving battery holds 30 a second), sharpness comes back for good. */
  adapt(delta) {
    this.times.push(delta)
    if (this.settled || this.times.length < 45) return
    const typical = this.times.sort((a, b) => a - b)[30],
      { width, height } = this.layout.stage,
      set = (ratio) => {
        this.ratio = ratio
        this.world.resize(width, height, ratio)
      }
    this.times = []
    if (this.trial) {
      const { before, from } = this.trial
      this.trial = null
      if (typical > before * 0.92) {
        this.settled = true
        set(from)
        return
      }
    }
    this.slow = typical > 21 ? (this.slow ?? 0) + 1 : 0 // one hiccup is not a slow machine
    if (this.slow > 1 && this.ratio > 0.85) {
      this.trial = { before: typical, from: (this.sharp ??= this.ratio) }
      set(Math.max(0.85, this.ratio * 0.7))
    }
  }

  /** The menu plays the whole way there as a fast-forward, forwards or backwards. */
  goTo(id) {
    if (!this.world) {
      id === 'top' ? window.scrollTo(0, 0) : document.getElementById(id).scrollIntoView()
      this.focus(id)
      return
    }
    const { director } = this,
      {
        leaves,
        stage: { height: S },
      } = this.layout,
      path = createFlight({
        from: director.distanceAt(this.y),
        to: director.distanceAt(this.places[id]),
        climb: director.climb,
        descent: { from: director.distanceAt(leaves + S * LANDING.from), to: director.distanceAt(leaves + S * LANDING.to) },
        photos: director.distanceAt(this.layout.land),
      })
    this.lenis.stop()
    this.flight = { id, path, t: 0, coasting: performance.now() - this.wheeled < 150 }
  }

  /** One frame of the flight: the scroll position goes along, so anyone can take over anywhere. */
  fly(seconds) {
    const { flight, director } = this,
      { a, calm, done } = flight.path.at((flight.t += Math.min(0.05, seconds))),
      y = director.scrollAt(a)
    this.lenis.scrollTo(y, { immediate: true, force: true })
    if (done) {
      this.land()
      this.focus(flight.id)
    }
    return { y, calm }
  }

  land() {
    if (this.flight) {
      this.flight = null
      this.lenis.start()
    }
  }

  /** A wheel that is still rolling out from before the click does not count as taking over. */
  takeOver(e) {
    const now = performance.now(),
      gap = now - (this.wheeled ?? -1e4),
      size = Math.abs(e.deltaY),
      grown = size > (this.push ?? 0) * 1.5 + 4
    if (e.type === 'wheel') {
      this.wheeled = now
      this.push = size
    }
    if (!this.flight || e.repeat || (e.type === 'wheel' && this.flight.coasting && gap < 150 && !grown)) return
    this.land()
  }

  focus(id) {
    const goal = $(id === 'top' ? 'h1' : `#${id}`)
    goal.tabIndex = -1
    goal.focus({ preventScroll: true })
  }

  stops() {
    return [...Object.values(this.places), this.layout.total]
  }

  /** The same spot between the same two sections after the page has been measured again. */
  sameSpot(y, before) {
    const after = this.stops(),
      i = Math.max(
        0,
        before.findLastIndex((stop, i) => stop <= y && i < before.length - 1),
      ),
      size = before[i + 1] - before[i]
    return after[i] + (size ? (y - before[i]) / size : 0) * (after[i + 1] - after[i])
  }

  /** A phone's keyboard may shrink the window while someone types. The page stays as it is then. */
  keyboardOnly() {
    const { stage } = this.layout,
      now = this.stageSize()
    return (
      now.width === stage.width && (now.height === stage.height || (now.height < stage.height && !!document.activeElement.closest('form')))
    )
  }

  wire() {
    for (const kind of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
      window.addEventListener(kind, (e) => this.takeOver(e), { capture: true, passive: true })
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-to]')
      if (link) {
        e.preventDefault()
        this.goTo(link.dataset.to)
      }
      const print = matchMedia('(hover: none)').matches && e.target.closest('.prints button')
      $$('.prints button').forEach((b) => b.setAttribute('aria-expanded', b === print && b.ariaExpanded !== 'true'))
    })
    this.menu = createMenu({
      button: $('.opener'),
      list: $('#sections'),
      page: ['.drive', '.play', '.finale'].map((q) => $(q)),
      hold: (open) => this.lenis?.[open ? 'stop' : 'start'](),
    })
    let wait, from
    window.addEventListener('resize', () => {
      from ??= this.y
      clearTimeout(wait)
      wait = setTimeout(() => {
        const y = from
        from = undefined
        if (!this.world || !this.layout || this.keyboardOnly()) return
        this.menu.close()
        const before = this.stops(),
          bound = this.flight?.id
        this.land()
        this.measure()
        this.jump(this.sameSpot(y, before))
        this.world.render(performance.now() / 1000)
        if (bound) this.goTo(bound)
      }, 140)
    })
  }
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
export const startJourney = () => new Journey().open()
