import * as THREE from 'three'
import { clamp01, hash, mix, noisePixels, smooth, valueNoise } from './noise'
import { loadHeights } from './heights'
import * as glsl from './shaders'
import { BLEED } from './lettering'
import { SEAM, START } from './course'

const TILE = 5120
const QUALITY = {
  full: {
    heights: 1024,
    bake: 2048,
    shadow: 4096,
    rows: 1.25,
    cols: 190,
    far: [600, 420],
    trees: 21000,
    closeTrees: 1700,
    detail: 62,
    branches: [15, 11],
    taps: 4,
    layers: 26,
    flakes: 300,
    ratio: 2,
    msaa: true,
  },
  light: {
    heights: 512,
    bake: 1024,
    shadow: 2048,
    rows: 1.9,
    cols: 120,
    far: [300, 230],
    trees: 8000,
    closeTrees: 600,
    detail: 40,
    branches: [10, 8],
    taps: 3,
    layers: 14,
    flakes: 130,
    ratio: 1.75,
    msaa: true,
  },
}
const nextFrame = () =>
  new Promise((done) => {
    const t = setTimeout(done, 60)
    requestAnimationFrame(() => {
      clearTimeout(t)
      setTimeout(done)
    })
  })
const colour = (hex, k = 1) => {
  const c = new THREE.Color(hex)
  return new THREE.Vector3(c.r * k, c.g * k, c.b * k)
}
/** A colour as printed: used straight on screen, without light. */
const print = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return new THREE.Vector3(n >> 16, (n >> 8) & 255, n & 255).divideScalar(255)
}
const direction = ({ az, el }) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))

/**
 * A valley with a road through it. Distances along the valley are `a` (metres), heights are `y`, sideways is `x`.
 * `scene` describes the place; nothing in here knows about scrolling.
 */
export async function createWorld({ canvas, scene: S, quality = 'full', onProgress = () => {} }) {
  const Q = QUALITY[quality],
    NEAR = S.near
  const heights = await loadHeights(Q.heights, (t) => onProgress(t * 0.55))
  const size = Q.heights,
    cell = TILE / size,
    scale = S.mountains,
    roads = S.roads,
    roadX = S.roadX,
    half = S.roadHalf
  onProgress(0.58)
  await nextFrame()

  const at = (i, j) => {
    i = Math.abs(i)
    if (i > size - 1) i = 2 * (size - 1) - i
    return heights[Math.min(size - 1, Math.abs(j)) * size + Math.max(0, i)]
  }
  const mountain = (x, a) => {
    const u = x / cell + size / 2,
      v = a / cell,
      X = Math.floor(u),
      Y = Math.floor(v),
      p = u - X,
      q = v - Y
    return mix(mix(at(X, Y), at(X + 1, Y), p), mix(at(X, Y + 1), at(X + 1, Y + 1), p), q) * scale
  }
  const reaches = (roads) => (a) =>
    roads.reduce((m, r) => Math.max(m, smooth(r.from - 4, r.from + 10, a) * (1 - smooth(r.to - 16, r.to + 2, a))), 0)
  const onRoad = reaches(roads)
  // where the road runs at a slant, distance to it is shorter than the sideways gap
  const slant = (a) => {
    const s = Math.abs(roadX(a + 0.5) - roadX(a - 0.5))
    return 1 / Math.hypot(1, Math.max(0, s - 0.26))
  }
  const land = (roadX, onRoad) => (x, a) => {
    const d = Math.abs(x - roadX(a)) * slant(a),
      m = onRoad(a),
      base = mountain(x, a) * smooth(26, 150, d)
    const open =
      0.34 + (valueNoise(x * 0.16, a * 0.13) - 0.5) * 0.45 + (valueNoise(x * 0.05, a * 0.05) - 0.5) * 2.6 * smooth(S.flat, S.flat + 44, d)
    if (m === 0) return base + open
    const drift = (valueNoise(x * 0.35, a * 0.22) - 0.5) * 0.5 + (valueNoise(x * 1.3, a * 1.1) - 0.5) * 0.1
    const bank =
      smooth(half - 0.1, half + 0.9, d) *
      (0.75 * (0.55 + 0.45 * Math.exp(-(((d - half - 1.5) / 1.2) ** 2))) + drift * smooth(half + 0.4, half + 4, d)) *
      (1 - smooth(60, 200, d))
    const road = bank + (valueNoise(x * 0.05, a * 0.05) - 0.5) * 1.6 * smooth(16, 60, d) - (d < half + 0.2 ? 0.3 : 0)
    return base + mix(open, road, m)
  }
  const height = land(roadX, onRoad)

  // ── shared uniforms
  const light = S.lights.map((l) => ({
    dir: direction(l),
    sunCol: colour(l.sun ?? S.palette.sun, l.sunI),
    zen: colour(l.zen ?? S.palette.zen),
    mid: colour(l.mid ?? S.palette.mid),
    hor: colour(l.hor ?? S.palette.hor),
    amb: colour(S.palette.amb, l.ambI),
    gnd: colour(S.palette.gnd ?? S.palette.amb, l.ambI * 0.5),
    glow: colour(l.glow ?? S.palette.glow, l.glowI),
    k: new THREE.Vector4(...l.glowK),
    disk: l.disk,
    rockT: l.rockT,
    exposure: l.exposure,
  }))
  const P = S.palette,
    flat = (list) => (list ?? []).map((c) => colour(c)),
    black = (n) => Array.from({ length: n }, () => new THREE.Vector3())
  const heightT = new THREE.DataTexture(heights, size, size, THREE.RedFormat, THREE.FloatType)
  heightT.minFilter = heightT.magFilter = THREE.LinearFilter
  heightT.wrapS = THREE.MirroredRepeatWrapping
  heightT.needsUpdate = true
  const reliefT = new THREE.DataTexture(
    Uint16Array.from(heights, (h) => THREE.DataUtils.toHalfFloat(h * scale)),
    size,
    size,
    THREE.RedFormat,
    THREE.HalfFloatType,
  )
  Object.assign(reliefT, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    needsUpdate: true,
  })
  const photoT = new THREE.Texture(S.photoSnow)
  Object.assign(photoT, {
    flipY: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: 8,
    generateMipmaps: true,
    needsUpdate: true,
  })
  const noiseT = new THREE.DataTexture(noisePixels(), 1024, 1024)
  Object.assign(noiseT, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    needsUpdate: true,
  })
  const U = {
    sun: { value: light[0].dir.clone() },
    sunCol: { value: light[0].sunCol.clone() },
    amb: { value: light[0].amb.clone() },
    gnd: { value: light[0].gnd.clone() },
    glow: { value: light[0].glow.clone() },
    zen: { value: light[0].zen.clone() },
    mid: { value: light[0].mid.clone() },
    hor: { value: light[0].hor.clone() },
    cloud: { value: colour(P.cloud) },
    rock: { value: colour(P.rock) },
    snow: { value: colour(P.snow) },
    glowK: { value: light[0].k.clone() },
    fogD: { value: S.fog },
    fogH: { value: 0.0018 },
    disk: { value: light[0].disk },
    cloudA: { value: S.clouds },
    exposure: { value: light[0].exposure },
    rockT: { value: light[0].rockT },
    lightMix: { value: 0 },
    time: { value: 0 },
    chart: { value: 0 },
    chartAt: { value: new THREE.Vector3(0, 0, 900) },
    quiet: { value: new THREE.Vector4(1, 0, -9e5, -9e6) },
    photoT: { value: photoT },
    photoAt: { value: new THREE.Vector4(1, 1, 0, 0) },
    dawn: { value: 1 },
    ended: { value: 0 },
    rest: { value: [0, 1].map(() => new THREE.Vector4(0, 9e6, 1, 1)) },
    trailHalf: { value: 3 },
    trailTo: { value: 1e6 },
    sheet: { value: S.map ? S.map.paper.map(print) : black(5) },
    contour: { value: S.map ? ['line', 'ridge'].map((c) => print(S.map[c])) : black(2) },
    leaf: { value: print(S.map?.tree ?? '#000') },
    trail: { value: print(S.map?.trail ?? '#000') },
    keep: { value: new THREE.Vector4(0, 0, 1, 1) },
    noiseT: { value: noiseT },
    reliefT: { value: reliefT },
    shadowT: { value: null },
    shadowM: { value: new THREE.Matrix4() },
    inkNear: { value: S.ink ? flat(S.ink.near) : black(3) },
    inkFar: { value: S.ink ? flat(S.ink.far) : black(3) },
    bands: { value: S.ink ? flat(S.ink.bands) : black(7) },
    band: { value: new THREE.Vector4(0.06, 0.13) },
  }
  const bakes = [{ value: null }, { value: null }]
  const painted = [...(S.paint ?? []), ...(S.heading ?? [])]
  const gaps = painted.length ? painted.map((n) => new THREE.Vector2(n.a - n.before, n.a + n.after)) : [new THREE.Vector2(-9, -9)]
  const defines = { SHADOW_SIZE: Q.shadow, GAPS: gaps.length, LAYERS: `${Q.layers}.`, SEAM: `${SEAM}.`, TAPS: Q.taps }
  const inked = [] // meshes with both looks
  const looks = S.looks // 'real', 'ink' or 'both'
  const surface = (vert, frag, uniforms = {}, options = {}) => {
    const make = (ink) =>
      new THREE.ShaderMaterial({
        defines,
        uniforms: { ...U, bakeT: bakes[ink], ...uniforms },
        vertexShader: vert,
        fragmentShader: glsl.common(ink) + frag,
        ...options,
      })
    return { real: looks === 'ink' ? null : make(0), ink: looks === 'real' ? null : make(1) }
  }
  let stale = false
  const scene = new THREE.Scene(),
    casters = new THREE.Scene()
  const add = (geometry, pair, order = 0) => {
    const mesh = new THREE.Mesh(geometry, pair.real ?? pair.ink)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    scene.add(mesh)
    if (pair.real && pair.ink) inked.push([mesh, pair])
    return mesh
  }
  const cast = (geometry, vertexShader, fragmentShader = 'void main(){ gl_FragColor = vec4(1.); }', uniforms = { dawn: { value: 1 } }) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({ defines, uniforms, vertexShader, fragmentShader, side: THREE.DoubleSide }),
    )
    mesh.frustumCulled = false
    casters.add(mesh)
    return mesh
  }
  const sheetGrid = (cols, rows, place) => {
    const pos = new Float32Array((cols + 1) * (rows + 1) * 3),
      far = new Float32Array((cols + 1) * (rows + 1)),
      index = new Uint32Array(cols * rows * 6)
    for (let j = 0, k = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++, k++) {
        const [x, y, a, f] = place(i / cols, j / rows)
        pos[k * 3] = x
        pos[k * 3 + 1] = y
        pos[k * 3 + 2] = -a
        far[k] = f
      }
    for (let j = 0, k = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const q = j * (cols + 1) + i,
          r = q + cols + 1
        index[k++] = q
        index[k++] = q + 1
        index[k++] = r
        index[k++] = q + 1
        index[k++] = r + 1
        index[k++] = r
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('far', new THREE.BufferAttribute(far, 1))
    g.setIndex(new THREE.BufferAttribute(index, 1))
    g.computeVertexNormals()
    return g
  }

  // ── ground: a fine strip along the road, a coarse sheet for the mountains
  const ground = surface(glsl.groundVert, glsl.groundFrag)
  const rows = Math.round((NEAR.to - NEAR.from) / Q.rows),
    row = (NEAR.to - NEAR.from) / rows,
    strand = (from, to, rows) =>
      sheetGrid(Q.cols, rows, (u, v) => {
        const t = u * 2 - 1,
          off = 22 * t + (NEAR.half - 22) * t ** 3 * Math.abs(t),
          a = mix(from, to, v),
          x = roadX(a) + off
        return [x, height(x, a), a, smooth(110, 165, Math.abs(off))]
      }),
    nearby = strand(NEAR.from, NEAR.to, rows)
  add(nearby, ground)
  // the last drive comes from further back: the same strip once more, one row of it shared so that no seam shows
  const back = S.arrival ? Math.ceil((NEAR.from - S.arrival) / row) : 0,
    first = NEAR.from - back * row,
    arrival = []
  if (back) {
    const g = strand(first, NEAR.from + row, back + 1),
      n = g.attributes.normal,
      w = Q.cols + 1
    arrival.push(add(g, ground))
    for (let i = 0; i < w; i++) nearby.attributes.normal.setXYZ(i, n.getX(back * w + i), n.getY(back * w + i), n.getZ(back * w + i))
  }
  onProgress(0.68)
  await nextFrame()
  const sink = (x, a) =>
    9 *
    (1 - smooth(130, 152, Math.abs(x - roadX(a)))) *
    smooth(NEAR.from + 6, NEAR.from + 16, a) *
    (1 - smooth(NEAR.to - 24, NEAR.to - 8, a))
  add(
    sheetGrid(...Q.far, (u, v) => {
      const t = u * 2 - 1,
        x = 1500 * t + 3400 * t ** 3,
        a = -80 + 1900 * v + (TILE - 5 - 1820) * v ** 3
      const duck = back
        ? (1 - smooth(130, 152, Math.abs(x - roadX(a)))) * smooth(first + 6, first + 16, a) * (1 - smooth(NEAR.from + 6, NEAR.from + 16, a))
        : 0
      return [x, height(x, a) - sink(x, a), a, 1 + duck]
    }),
    ground,
  )
  add(
    sheetGrid(260, 60, (u, v) => {
      const x = (u - 0.5) * 26000,
        a = 5000 + v * 9000
      return [
        x,
        mountain(x / 3.2, 5000 - v * 2800) * 1.15 * smooth(0, 0.12, v) * smooth(200, 2600, Math.abs(x - light[0].dir.x * 3000)) - 40,
        a,
        1,
      ]
    }),
    surface(glsl.groundVert, glsl.rangeFrag),
  )
  add(new THREE.SphereGeometry(30000, 48, 24), surface(glsl.skyVert, glsl.skyFrag, {}, { side: THREE.BackSide, depthWrite: false }), 5)
  onProgress(0.76)
  await nextFrame()

  // ── road strips and lettering painted on them
  const frame = (a, line = roadX) => {
    const t = line(a + 0.5) - line(a - 0.5),
      l = Math.hypot(t, 1)
    return { x: line(a), nx: 1 / l, na: -t / l }
  }
  const strip = (from, to, width, step, lift, line) => {
    const pos = [],
      uv = [],
      index = [],
      n = Math.ceil((to - from) / step)
    for (let i = 0; i <= n; i++) {
      const a = mix(from, to, i / n),
        f = frame(a, line)
      for (const s of [-1, 1]) {
        pos.push(f.x + f.nx * s * width, lift, -(a + f.na * s * width))
        uv.push(s, i / n)
      }
      if (i < n) {
        const q = i * 2
        index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    return g
  }
  const offset = (k) => ({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k })
  for (const r of roads) {
    const g = strip(r.from, r.to, half + 0.7, 1.5, 0.02),
      uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (half + 0.7), uv.getY(i) * (r.to - r.from) + r.from - (r.base ?? r.from))
    add(
      g,
      surface(
        glsl.roadVert,
        glsl.roadFrag,
        {
          asphalt: { value: colour(P.asphalt) },
          paint: { value: colour(P.paint) },
          span: { value: new THREE.Vector2(r.from, r.to) },
          gaps: { value: gaps },
          roadK: { value: new THREE.Vector4(half, S.wet, S.drift, 0.5) },
        },
        offset(2),
      ),
      1,
    )
  }
  /** Where the road runs, for shaders: sideways position and slant, sampled along the valley. */
  const roadLine = () => {
    const n = 1400,
      data = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      const a = mix(NEAR.from, NEAR.to, i / (n - 1)),
        s = roadX(a + 0.5) - roadX(a - 0.5)
      data[i * 4] = roadX(a)
      data[i * 4 + 1] = 1 / Math.hypot(1, s)
    }
    const t = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat, THREE.HalfFloatType)
    t.image.data = Uint16Array.from(data, THREE.DataUtils.toHalfFloat)
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.needsUpdate = true
    return t
  }
  const texture = (source) => {
    const t = new THREE.CanvasTexture(source)
    t.anisotropy = 16
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const paints = (S.paint ?? []).map((n) => [
    !!n.ending,
    add(
      strip(n.a - n.before, n.a + n.after, half - 0.55, 0.8, 0.035),
      surface(
        glsl.roadVert.replace('u = uv;', 'u = vec2(uv.x * .5 + .5, uv.y);'),
        glsl.decalFrag,
        { map: { value: texture(n.canvas) }, wearK: { value: n.ending ? 0.2 : 0.45 }, shine: { value: n.shine ?? 1 } },
        { ...offset(4), transparent: true, depthWrite: false },
      ),
      2,
    ),
  ])

  // ── words that start as paint on the road and travel to their place on the map
  const morph = { value: 0 },
    travellers = (S.heading ?? []).map((l) => {
      const cols = 24,
        rows = 6,
        start = [],
        uv = [],
        index = []
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const a = mix(l.near, l.far, j / rows),
            f = frame(a),
            s = ((i / cols) * 2 - 1) * l.half
          start.push(f.x + f.nx * s, 0.045, -(a + f.na * s))
          uv.push(i / cols, j / rows)
          if (i < cols && j < rows) {
            const q = j * (cols + 1) + i,
              r = q + cols + 1
            index.push(q, q + 1, r, q + 1, r + 1, r)
          }
        }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(start, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(index)
      const u = {
        map: { value: texture(l.canvas) },
        morph,
        place: { value: new THREE.Vector4(0, 0, 1, 1) },
        onRoad: { value: colour(l.colour ?? P.paint) },
        onMap: { value: print(l.accent ? S.map.red : '#14363c') },
      }
      return {
        l,
        u,
        mesh: add(
          g,
          surface(
            glsl.travelVert,
            glsl.travelFrag,
            { ...u, roadLine: { value: roadLine() }, roadK: { value: new THREE.Vector4(half, NEAR.from, NEAR.to, 0) } },
            { ...offset(4), transparent: true, depthWrite: false },
          ),
          8,
        ),
      }
    })

  // ── pines: branch by branch beside the road, skirts of cones further off, plain cones behind
  const geometry = (pts, rim, nor) => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1))
    if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    else g.computeVertexNormals()
    return g
  }
  const branchPine = (tiers, most) => {
    const pts = [],
      rim = [],
      nor = []
    const face = (corners, edges, out) => {
      const [a, b, c] = corners.map((v) => new THREE.Vector3(...v)),
        n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      if (n.y < 0) n.negate()
      n.lerp(new THREE.Vector3(...out), 0.45).normalize()
      corners.forEach((v, i) => {
        pts.push(...v)
        rim.push(edges[i])
        nor.push(n.x, n.y, n.z)
      })
    }
    for (let t = 0; t < tiers; t++) {
      const k = t / tiers,
        y = 0.13 + 0.8 * k ** 0.94,
        reach = 0.245 * (1 - k) ** 0.82 + 0.018,
        n = Math.round(most - (most - 5) * k),
        twist = t * 2.4
      for (let i = 0; i < n; i++) {
        const th = twist + ((i + 0.5 * hash(i, t)) / n) * Math.PI * 2,
          r = reach * (0.78 + 0.4 * hash(i + 3, t * 1.7)),
          droop = r * (0.42 + 0.28 * hash(i, t + 9)),
          wide = ((Math.PI * r * 0.92) / n) * 1.5,
          c = Math.cos(th),
          z = Math.sin(th)
        const at = (along, aside, low) => [
          c * r * along - z * aside,
          y + 0.055 * (1 - k * 0.5) * (1 - along) - droop * along ** 1.5 - low,
          z * r * along + c * aside,
        ]
        const root = at(0, 0, -0.012),
          ridge = at(0.62, 0, 0),
          tip = at(1, 0, 0.004),
          left = at(0.6, wide * 0.62, r * 0.13),
          right = at(0.6, -wide * 0.62, r * 0.13),
          leftTip = at(0.88, wide * 0.34, r * 0.1),
          rightTip = at(0.88, -wide * 0.34, r * 0.1),
          out = [c * 0.6, 0.8, z * 0.6]
        face([root, left, ridge], [0.15, 1, 0], out)
        face([root, ridge, right], [0.15, 0, 1], out)
        face([ridge, left, leftTip], [0, 1, 1], out)
        face([ridge, rightTip, right], [0, 1, 1], out)
        face([ridge, leftTip, tip], [0, 1, 0.8], out)
        face([ridge, tip, rightTip], [0, 0.8, 1], out)
      }
    }
    // a dark core so daylight never shows through the middle, and the trunk
    for (let i = 0; i < 7; i++) {
      const [a, b] = [i, i + 1].map((q) => (q / 7) * Math.PI * 2),
        o = [Math.cos(a), 0.2, Math.sin(a)]
      face(
        [
          [Math.cos(a) * 0.13, 0.13, Math.sin(a) * 0.13],
          [0, 0.93, 0],
          [Math.cos(b) * 0.13, 0.13, Math.sin(b) * 0.13],
        ],
        [2, 2, 2],
        o,
      )
      face(
        [
          [Math.cos(a) * 0.018, -0.03, Math.sin(a) * 0.018],
          [0, 0.3, 0],
          [Math.cos(b) * 0.018, -0.03, Math.sin(b) * 0.018],
        ],
        [2, 2, 2],
        o,
      )
    }
    return geometry(pts, rim, nor)
  }
  const pine = (tiers, sides) => {
    const pts = [],
      rim = []
    for (let t = 0; t < tiers; t++) {
      const y0 = 0.1 + (t / tiers) * 0.78,
        y1 = Math.min(1, y0 + (1.9 / tiers) * (1 - (t / tiers) * 0.45)),
        r = 0.27 * (1 - t / tiers) ** 0.85 + 0.02,
        ring = (i) => {
          const th = (i / sides) * Math.PI * 2 + t,
            q = r * (sides > 7 ? (i % 2 ? 1 : 0.55) : 1) * (0.85 + 0.3 * hash(i % sides, t))
          return [Math.cos(th) * q, y0 - (i % 2 ? 0.035 : 0), Math.sin(th) * q]
        }
      for (let i = 0; i < sides; i++) {
        pts.push(...ring(i), 0, y1, 0, ...ring(i + 1))
        rim.push(0.62, 0.05, 0.62)
      }
    }
    return geometry(pts, rim)
  }
  // every tree from START on keeps its place, whatever the road does before: the choice is made on the first line of the road
  const line = S.firstLine ?? { roadX, roads },
    firstX = line.roadX,
    firstLand = land(firstX, reaches(line.roads))
  const beside = [],
    close = [],
    distant = []
  let seed = 1
  const rnd = () => hash(seed++ * 1.37, 4.2)
  const plant = (list, x, a, tall) => list.push(x, height(x, a) - 0.2, -a, tall)
  for (let i = 0; i < Q.trees * 9 && distant.length < Q.trees * 4; i++) {
    const a = 60 + rnd() ** 1.5 * 3600,
      x = firstX(a) + (rnd() * 2 - 1) * (190 + a * 0.62),
      d = Math.abs(x - firstX(a))
    if (d < S.clearing(a, Math.sign(x - firstX(a)))) continue
    const density = valueNoise(x * 0.011 + 3, a * 0.011)
    if (density < S.forest + (d < 70 ? 0.1 : 0)) continue
    const y = firstLand(x, a)
    if (y > 430 * scale + density * 120 || Math.abs(firstLand(x + 6, a) - y) / 6 > 1.05) continue
    const near = d < 120 && a < NEAR.to
    if (near && close.length >= Q.closeTrees * 4) continue
    plant(near ? (d < Q.detail ? beside : close) : distant, x, a, 6 + rnd() * 9)
  }
  const pineU = { pine: { value: colour(P.pine) } }
  for (const [list, g] of [
    [beside, branchPine(...Q.branches)],
    [close, pine(7, 12)],
    [distant, pine(3, 5)],
  ]) {
    g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(list), 4))
    g.instanceCount = list.length / 4
    add(g, surface(glsl.treeVert, glsl.treeFrag, pineU, { side: THREE.DoubleSide }))
    if (list !== distant) cast(g, glsl.treeVert)
  }
  // ── the woods along the last drive, and behind them as far as the view from the sky reaches
  if (back) {
    const beside = [],
      far = [],
      wide = S.map.reach.half
    let n = 1
    const any = () => hash(n++ * 2.13, 5.1)
    const tryAt = (list, x, a, near, thick) => {
      const d = Math.abs(x - roadX(a))
      if (d > near && valueNoise(x * 0.011 + 3, a * 0.011) > S.forest + thick && height(x, a) < 430 * scale)
        plant(list, x, a, 6 + any() * 9)
    }
    for (let i = 0; i < 900 * (Q.detail / 62); i++) {
      const a = mix(first + 4, START - 10, any())
      tryAt(beside, roadX(a) + (any() * 2 - 1) * Q.detail, a, 11 + 12 * valueNoise(a * 0.06, 3), 0.02)
    }
    for (let i = 0; i < 560 * wide * 0.07; i++) {
      const x = (any() * 2 - 1) * wide,
        a = mix(-360, 60, any())
      if (Math.abs(x - roadX(a)) > Q.detail || a < first) tryAt(far, x, a, 16, 0.05)
    }
    for (const [list, g] of [
      [beside, branchPine(...Q.branches)],
      [far, pine(3, 5)],
    ]) {
      g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(list), 4))
      g.instanceCount = list.length / 4
      arrival.push(
        add(g, surface(glsl.treeVert, glsl.treeFrag, { ...pineU, simple: { value: +(list === far) } }, { side: THREE.DoubleSide })),
      )
      if (list === beside) arrival.push(cast(g, glsl.treeVert))
    }
  }
  // ── further down the map: land, trees and trail that only the view from above ever reaches
  const beyond = []
  if (S.map) {
    const { to, half: wide } = S.map.reach,
      woods = []
    let n = 1
    const any = () => hash(n++ * 1.71, 8.6)
    beyond.push(
      add(
        sheetGrid(150, 110, (u, v) => {
          const x = (u * 2 - 1) * 900,
            a = mix(to, -76, v)
          return [x, height(x, a), a, 1]
        }),
        ground,
      ),
    )
    for (let i = 0; i < (SEAM - to) * wide * 0.035; i++) {
      const x = (any() * 2 - 1) * wide,
        a = mix(to, SEAM, any()),
        tall = 6 + any() * 9
      if ((a > 60 && Math.abs(x) < 190 + a * 0.62) || Math.abs(x - S.map.trailX(a)) < 14) continue
      if (valueNoise(x * 0.011 + 3, a * 0.011) > S.forest + 0.06 && height(x, a) < 430 * scale) plant(woods, x, a, tall)
    }
    const g = pine(3, 5)
    g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(woods), 4))
    g.instanceCount = woods.length / 4
    beyond.push(add(g, surface(glsl.treeVert, glsl.treeFrag, pineU, { side: THREE.DoubleSide })))
    const line = strip(to, SEAM, 9, 3, 0.05, S.map.trailX),
      uv = line.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 9)
    beyond.push(
      add(
        line,
        surface(glsl.roadVert, glsl.trailFrag, {}, { side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false }),
        7,
      ),
    )
  }
  onProgress(0.86)
  await nextFrame()

  // ── snow poles
  if (S.poles?.length) {
    const pos = [],
      nor = [],
      col = [],
      red = colour(P.pole),
      white = colour('#f4f1ea')
    for (const { x, a } of S.poles)
      for (const [w, h, y, c] of [
        [0.07, 1.7, 0.85, red],
        [0.074, 0.3, 1.36, white],
      ]) {
        const g = new THREE.BoxGeometry(w, h, w).toNonIndexed()
        g.translate(x, y + 0.3, -a)
        pos.push(...g.attributes.position.array)
        nor.push(...g.attributes.normal.array)
        for (let i = 0; i < g.attributes.position.count; i++) col.push(c.x, c.y, c.z)
      }
    const g = new THREE.BufferGeometry()
    for (const [k, v] of [
      ['position', pos],
      ['normal', nor],
      ['color', col],
    ])
      g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3))
    add(g, surface(glsl.poleVert, glsl.poleFrag))
    cast(g, 'void main(){ gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }')
  }

  // ── standing letters, which can sink into and rise out of the snow
  const words = new Map()
  for (const w of S.words ?? []) {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)),
      n = Q.layers
    g.instanceCount = n
    g.setAttribute(
      'layer',
      new THREE.InstancedBufferAttribute(
        Float32Array.from({ length: n }, (_, i) => i / n),
        1,
      ),
    )
    const x = w.x + roadX(w.a),
      map = { value: texture(w.canvas) },
      u = {
        map,
        place: { value: new THREE.Vector4(x, height(x, w.a) - w.h * (w.sink ?? 0), -w.a, 0) },
        size: { value: new THREE.Vector4((w.h * w.canvas.width) / w.canvas.height, w.h, w.depth ?? 0.4, w.yaw ?? 0) },
        ground: { value: height(x, w.a) },
        face: { value: colour(P.letter) },
        edge: { value: colour(P.letterEdge) },
      }
    add(g, surface(glsl.wordVert, glsl.wordFrag, u, { side: THREE.DoubleSide, alphaToCoverage: true }))
    cast(g, glsl.wordVert, glsl.wordDepthFrag, u)
    if (w.id) words.set(w.id, { u, full: w.h, shown: 1 })
  }

  // ── posts and shadows for HTML boards that stand in the valley
  const standing = { drive: [], ending: [] },
    wood = colour(P.post),
    plainVert = 'void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }'
  const setBoards = (list, set = 'drive') => {
    const boards = standing[set]
    boards.splice(0).forEach((m) => {
      m.removeFromParent()
      m.geometry.dispose()
    })
    stale = true
    const pos = [],
      nor = [],
      col = []
    for (const b of list) {
      const shade = cast(new THREE.PlaneGeometry(b.w, b.h), plainVert),
        across = new THREE.Vector3(...b.across)
      shade.position.set(...b.centre)
      shade.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(
          across,
          new THREE.Vector3(...b.up),
          new THREE.Vector3().crossVectors(across, new THREE.Vector3(...b.up)),
        ),
      )
      boards.push(shade)
      for (const k of [-0.36, 0.36]) {
        const x = b.centre[0] + across.x * b.w * k,
          z = b.centre[2] + across.z * b.w * k - 0.2,
          foot = height(x, -z) - 0.6,
          top = b.centre[1],
          g = new THREE.BoxGeometry(0.17, top - foot, 0.17).toNonIndexed()
        g.translate(x, (top + foot) / 2, z)
        pos.push(...g.attributes.position.array)
        nor.push(...g.attributes.normal.array)
        for (let i = 0; i < g.attributes.position.count; i++) col.push(wood.x, wood.y, wood.z)
      }
    }
    if (!pos.length) return setEnding(ended)
    const g = new THREE.BufferGeometry()
    for (const [k, v] of [
      ['position', pos],
      ['normal', nor],
      ['color', col],
    ])
      g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3))
    boards.push(add(g, surface(glsl.poleVert, glsl.poleFrag)), cast(g, plainVert))
    setEnding(ended)
  }

  // ── falling snow
  const flakes = { strength: { value: 0 }, px: { value: 1 } }
  if (looks !== 'ink') {
    const g = new THREE.BufferGeometry(),
      n = Q.flakes
    g.setAttribute(
      'seed',
      new THREE.BufferAttribute(
        Float32Array.from({ length: n * 4 }, (_, i) => hash(i, 9.1)),
        4,
      ),
    )
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...U, ...flakes },
        vertexShader: glsl.flakeVert,
        fragmentShader: glsl.flakeFrag,
        transparent: true,
        depthWrite: false,
      }),
    )
    m.frustumCulled = false
    m.renderOrder = 9
    scene.add(m)
    flakes.mesh = m
  }

  // ── renderer and the one-time passes
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.msaa, alpha: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.info.autoReset = true
  const bake = (reach, rough) => {
    const target = new THREE.WebGLRenderTarget(Q.bake, Q.bake, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      anisotropy: 8,
      depthBuffer: false,
      wrapT: THREE.MirroredRepeatWrapping,
    })
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: glsl.bakeVert,
        fragmentShader: glsl.bakeFrag,
        depthTest: false,
        uniforms: {
          heightT: { value: heightT },
          sunA: { value: light[0].dir },
          sunB: { value: (light[1] ?? light[0]).dir },
          scale: { value: scale },
          reach: { value: reach },
          rough: { value: rough },
          noiseT: { value: noiseT },
        },
      }),
    )
    const stage = new THREE.Scene()
    quad.frustumCulled = false
    stage.add(quad)
    renderer.setRenderTarget(target)
    renderer.render(stage, new THREE.Camera())
    renderer.setRenderTarget(null)
    quad.material.dispose()
    return target.texture
  }
  if (looks !== 'ink') bakes[0].value = bake(7, 1.35)
  if (looks !== 'real') bakes[1].value = bake(16, 0)
  heightT.dispose()
  let castShadows
  {
    const point = new THREE.Vector3(),
      sunEye = (back) => {
        const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000),
          middle = new THREE.Vector3(0, 0, -(NEAR.from + NEAR.to) / 2 + back),
          box = new THREE.Box3()
        eye.position.copy(middle).addScaledVector(direction(S.shadowSun), 2000)
        eye.lookAt(middle)
        eye.updateMatrixWorld()
        for (const x of [-S.shadowHalf, S.shadowHalf])
          for (const y of [0, 14])
            for (const a of [NEAR.from - back, S.shadowTo - back])
              box.expandByPoint(point.set(x, y, -a).applyMatrix4(eye.matrixWorldInverse))
        Object.assign(eye, {
          left: box.min.x,
          right: box.max.x,
          bottom: box.min.y,
          top: box.max.y,
          near: Math.max(1, -box.max.z - 200),
          far: -box.min.z + 50,
        })
        eye.updateProjectionMatrix()
        return {
          eye,
          matrix: new THREE.Matrix4()
            .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
            .multiply(eye.projectionMatrix)
            .multiply(eye.matrixWorldInverse),
        }
      },
      eyes = [sunEye(0), sunEye(NEAR.from - first)] // the last drive needs its shadows further back
    const depth = new THREE.DepthTexture(Q.shadow, Q.shadow, THREE.UnsignedIntType)
    depth.compareFunction = THREE.LessEqualCompare
    depth.minFilter = depth.magFilter = THREE.LinearFilter
    const target = new THREE.WebGLRenderTarget(Q.shadow, Q.shadow, { depthTexture: depth })
    castShadows = () => {
      const { eye, matrix } = eyes[U.ended.value]
      U.shadowM.value.copy(matrix)
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(casters, eye)
      renderer.setRenderTarget(null)
      stale = false
    }
    U.shadowT.value = depth
    castShadows()
  }
  onProgress(0.93)
  await nextFrame()

  /** The valley as it is at the end of the page: other words on the road, another board beside it. */
  let ended = false,
    below = false
  const setEnding = (on) => {
    ended = on
    U.ended.value = +on
    for (const mesh of arrival) mesh.visible = on
    for (const [ending, mesh] of paints) mesh.visible = ending === on
    for (const [set, list] of Object.entries(standing)) for (const mesh of list) mesh.visible = (set === 'ending') === on
    showBeyond(below)
    stale = true
  }
  const showBeyond = (on) => {
    below = on
    beyond.forEach((mesh, i) => {
      mesh.visible = ended ? i === 0 : on
    })
  } // the land itself is also seen from the sky at the end

  const camera = new THREE.PerspectiveCamera(46, 1, 0.4, 40000)
  camera.rotation.order = 'YXZ'
  const view = { width: 1, height: 1, ratio: 1 }
  const look = (ink) =>
    inked.forEach(([mesh, pair]) => {
      mesh.material = ink ? pair.ink : pair.real
    })
  const compile = async () => {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera)
  }
  if (looks === 'both') {
    look(true)
    await compile()
    look(false)
  }
  await compile()
  onProgress(1)

  setEnding(false)
  showBeyond(false)
  return {
    setEnding,
    showBeyond,
    renderer,
    roadX,
    height,
    roadHalf: half,
    resize(width, height_, ratio) {
      view.ratio = Math.min(ratio, Q.ratio)
      view.width = width
      view.height = height_
      renderer.setPixelRatio(view.ratio)
      renderer.setSize(width, height_, false)
      camera.aspect = width / height_
      flakes.px.value = height_ * view.ratio
    },
    get ratio() {
      return view.ratio
    },
    get viewProjection() {
      return new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
    },
    setPose({ x, y, a, yaw = 0, pitch = 0, roll = 0, fov = 46 }) {
      camera.position.set(x, y, -a)
      camera.rotation.set(pitch, -yaw, roll)
      camera.fov = fov
      camera.near = 0.4 + Math.max(0, y - 20) * 0.2
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    },
    setLight(t) {
      const i = Math.min(light.length - 2, Math.floor(t)),
        [a, b] = [light[i], light[i + 1]]
      U.lightMix.value = Math.min(1, t)
      t -= i
      U.sun.value.copy(a.dir).lerp(b.dir, t).normalize()
      U.glowK.value.copy(a.k).lerp(b.k, t)
      for (const k of ['sunCol', 'amb', 'gnd', 'glow', 'zen', 'mid', 'hor']) U[k].value.copy(a[k]).lerp(b[k], t)
      for (const k of ['disk', 'rockT', 'exposure']) U[k].value = mix(a[k], b[k], t)
    },
    /** Describes the printed map: where it starts to appear, how far it reaches, where it stays empty for text, and the trail's half width. */
    setMap({ centre: [x, a], reach, quiet: [along, ahead, from, to], trail: wide }) {
      U.chartAt.value.set(x, -a, reach)
      U.quiet.value.set(along, -ahead, from, to)
      U.trailHalf.value = wide
    },
    /** Where the two columns of the legend lie: boxes in metres that stay free of trees and lines. */
    setLegend(boxes) {
      boxes.forEach(({ x0, x1, a0, a1 }, i) => U.rest.value[i].set((x0 + x1) / 2, -(a0 + a1) / 2, (x1 - x0) / 2, (a0 - a1) / 2))
    },
    /** The photos' snow under the sky view, as scale and offset of the picture, and how far the valley has come through it: 1 is the valley alone. */
    setPhotoSnow(at) {
      U.photoAt.value.set(...at)
    },
    setDawn(t) {
      U.dawn.value = t
    },
    /** Moves the board of the last picture `metres` further down the road. */
    pushBoard(metres, shown) {
      const [shade, posts, shadow] = standing.ending
      if (!posts) return
      shade.userData.z ??= shade.position.z
      for (const mesh of standing.ending) mesh.visible = ended && shown
      shade.position.z = shade.userData.z - metres
      posts.position.z = shadow.position.z = -metres
      posts.updateMatrixWorld()
      if (Math.abs(metres - (posts.userData.at ?? -9)) > 0.4 || (metres === 0 && posts.userData.at)) {
        posts.userData.at = metres
        stale = true
      }
    },
    /** `t` turns the valley into its map, 0 to 1. The trail is inked from the far end down to `to` metres. */
    setChart(t, to) {
      U.chart.value = t
      U.trailTo.value = to
    },
    /** Gives the travelling words their place on the map: one box in metres per line. */
    setHeading(boxes) {
      travellers.forEach(({ l, u }, i) => {
        const { x0, a0, x1, a1 } = boxes[i],
          wide = (x1 - x0) * l.side,
          tall = (a0 - a1) * BLEED
        u.place.value.set(x0 - wide, a1 - tall, x1 + wide, a0 + tall)
      })
      const x0 = Math.min(...boxes.map((b) => b.x0)),
        x1 = Math.max(...boxes.map((b) => b.x1)),
        a0 = Math.max(...boxes.map((b) => b.a0)),
        a1 = Math.min(...boxes.map((b) => b.a1))
      U.keep.value.set((x0 + x1) / 2, -(a0 + a1) / 2, (x1 - x0) / 2, (a0 - a1) / 2)
    },
    setMorph(t) {
      morph.value = t
      for (const { mesh } of travellers) mesh.material.depthTest = t < 0.002
    },
    showHeading(on) {
      for (const { mesh } of travellers) mesh.visible = on
    },
    setSnowfall(t) {
      flakes.strength.value = t
      if (flakes.mesh) flakes.mesh.visible = t > 0.01
    },
    setBoards,
    basis: () => {
      const e = camera.matrixWorld.elements
      return { right: [e[0], e[1], e[2]], up: [e[4], e[5], e[6]], ahead: [-e[8], -e[9], -e[10]], eye: [e[12], e[13], e[14]] }
    },
    raiseWord(id, t) {
      const w = words.get(id)
      if (!w || Math.abs(w.shown - t) < 0.002) return
      w.shown = t
      w.u.size.value.y = w.full * Math.max(t, 0.001)
      stale = true
    },
    project(x, y, a) {
      const v = new THREE.Vector3(x, y, -a).project(camera)
      return [(v.x * 0.5 + 0.5) * view.width, (0.5 - v.y * 0.5) * view.height, v.z]
    },
    render(time) {
      if (stale) castShadows()
      U.time.value = time
      renderer.render(scene, camera)
    },
    /** Copies the current view, in either look, onto a 2D canvas. */
    snapshot(target, ink) {
      if (stale) castShadows()
      if (looks === 'both') look(ink)
      renderer.render(scene, camera)
      if (looks === 'both') look(false)
      target.width = renderer.domElement.width
      target.height = renderer.domElement.height
      target.getContext('2d').drawImage(renderer.domElement, 0, 0)
    },
    stats: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, ratio: view.ratio }),
    finish: () =>
      new Promise((done) => {
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        done()
      }),
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose?.()
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
