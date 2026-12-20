const context = (width, height) => {
  const c = document.createElement('canvas')
  c.width = Math.ceil(width)
  c.height = Math.ceil(height)
  return c.getContext('2d')
}

/** Solid word for letters that stand in the snow. Words with descenders are held up on thin stakes so every letter shows. */
export function standingWord(text, font) {
  const px = 340,
    base = px * 0.78,
    hangs = /[gjpqy]/,
    probe = context(1, 1)
  probe.font = font(px)
  const c = context(probe.measureText(text).width + 30, base + px * (hangs.test(text) ? 0.26 : 0.02))
  c.font = font(px)
  c.fillStyle = '#fff'
  c.fillText(text, 15, base)
  if (hangs.test(text))
    [...text].forEach((letter, i) => {
      if (/[\s.gjpqy]/.test(letter)) return
      const from = c.measureText(text.slice(0, i)).width,
        to = c.measureText(text.slice(0, i + 1)).width
      c.fillRect(15 + (from + to) / 2 - 3.5, base - 12, 7, px)
    })
  return c.canvas
}

/**
 * Lines painted on the road, first line furthest away. Drawn far taller than they read, so the driver's eye puts them
 * back in proportion. Sizes are metres; `before` and `after` say how much road the paint covers.
 */
export function paintedLines({ lines, width, font, stretch = 4, fit = 0.94 }) {
  const probe = context(1, 1),
    measure = (text, size) => {
      probe.font = font(100)
      return (probe.measureText(text).width / 100) * size
    }
  const set = lines.map((l) => ({ ...l, size: Math.min(l.size, (l.size * width * fit) / measure(l.text, l.size)) })),
    gap = 0.3
  const tall = set.reduce((sum, l) => sum + l.size * (0.78 + gap), gap),
    long = tall * stretch,
    px = 1024 / width,
    c = context(1024, Math.min(4096, 320 * tall)),
    py = c.canvas.height / tall
  c.textAlign = 'center'
  c.setTransform(px / 100, 0, 0, py / 100, 512, 0)
  let y = gap * 50
  for (const l of set) {
    y += l.size * 78
    c.font = font(l.size * 100)
    c.fillStyle = l.colour ?? '#fbeed2'
    c.fillText(l.text, 0, y)
    y += l.size * gap * 100
  }
  return { canvas: c.canvas, before: long / 2, after: long / 2 }
}

/**
 * Lines that start as paint on the road and end as a printed heading. Each gets its own picture, cut to the CSS line box
 * plus a margin, and the place of that box on the road in metres: `half` wide each way, from `near` to `far`.
 */
export const BLEED = 0.22
export function travellingLines({ a, lines, width, font, stretch }) {
  const px = 300,
    probe = context(1, 1),
    gap = 0.3
  probe.font = font(px)
  const set = lines
      .map((l) => ({ ...l, em: probe.measureText(l.text).width / px }))
      .map((l) => ({ ...l, size: Math.min(l.size, (width * 0.94) / l.em) })),
    long = set.reduce((sum, l) => sum + l.size * (0.78 + gap), gap) * stretch
  let y = (gap / 2) * stretch
  return set
    .map((l) => {
      const c = context(l.em * px + px * 0.1, px * (1 + BLEED * 2)),
        m = probe.measureText(l.text),
        base = (1 - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / px) / 2 + m.fontBoundingBoxAscent / px
      c.font = font(px)
      c.fillStyle = '#fff'
      c.fillText(l.text, px * 0.05, px * (BLEED + base))
      y += l.size * 0.78 * stretch
      const top = a + long / 2 - y + base * l.size * stretch
      y += l.size * gap * stretch
      return {
        canvas: c.canvas,
        side: 0.05 / l.em,
        half: ((l.em * l.size) / 2) * (1 + 0.1 / l.em),
        far: top + BLEED * l.size * stretch,
        near: top - (1 + BLEED) * l.size * stretch,
        colour: l.colour,
        accent: l.accent,
      }
    })
    .map((l) => ({ ...l, before: a - l.near, after: l.far - a, a }))
}
