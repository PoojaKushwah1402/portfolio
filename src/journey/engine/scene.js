import { about, contact, person, road } from '../content'
import { START, STORY, bends, boardAt, sideOf, trailBack } from './course'
import { createDrive } from './drive'
import { paintedLines, travellingLines } from './lettering'
import { valueNoise } from './noise'
import { afternoon, dusk, snowValley, sunset, trailMap } from './palettes'

const park = (px) => `760 ${px}px "National Park"`,
  YELLOW = '#f9c565',
  HALF = 4.4
const standing = road.map((_, i) => ({ a: boardAt(i), side: sideOf(i) }))

export default {
  async scene({ narrow, medium, low, short, phone }) {
    const LANE = START + (narrow ? 34 : medium ? 54 : low ? 33 : short ? 31 : 27) // where the first and the last words lie, in plain view
    const paint = (a, options) => ({ a, ...paintedLines({ width: 2 * (HALF - 0.55), font: park, ...options }) }),
      swing = phone ? 4 : 6.5
    const roadX = bends(swing),
      beside = (a, side) => standing.find((b) => b.side === side && a > b.a - 27 && a < b.a + 8)
    const photoSnow = Object.assign(new Image(), { src: '/journey/art/evening-snow.webp' })
    await photoSnow.decode()
    const poles = Array.from({ length: 86 }, (_, i) => START + 4 + (i - 12) * 13).flatMap((a) =>
      [-1, 1]
        .filter((side) => !beside(a, side))
        .map((side) => ({ a, x: roadX(a) + side * (HALF + 1.05) * Math.hypot(1, roadX(a + 0.5) - roadX(a - 0.5)) })),
    )
    return {
      looks: 'real',
      mountains: 0.72,
      forest: 0.4,
      flat: 34,
      fog: 0.00013,
      clouds: 0.6,
      wet: 0.3,
      drift: 1.5,
      roadHalf: HALF,
      roadX,
      near: { from: 40, to: 1430, half: 170 },
      roads: [{ from: 60 - (110 * 1366) / 911, base: 60, to: 1426 }],
      firstLine: { roadX: (a) => (a < START ? 0 : roadX(a)), roads: [{ from: 60, to: 1426 }] },
      arrival: -92,
      photoSnow,
      clearing: (a, side) => (beside(a, side) ? 40 : a < START + 50 ? 30 : 15) + 14 * valueNoise(a * 0.05, side * 7 + 20),
      shadowHalf: 100,
      shadowTo: 900,
      shadowSun: { az: 0.07, el: 0.115 },
      palette: snowValley,
      lights: [afternoon, sunset, dusk],
      poles,
      map: { ...trailMap, trailX: trailBack(roadX), reach: phone ? { to: -1250, half: 300 } : { to: narrow ? -900 : -200, half: 620 } },
      paint: [
        paint(LANE, {
          lines: [
            { text: 'Give me a problem', size: 1.1 },
            { text: 'no one wants to touch.', size: 1.1 },
            { text: person.line[1], size: 1.45, colour: YELLOW },
          ],
          stretch: 4.6,
          fit: 0.86,
        }),
        {
          ending: true,
          shine: 1.75,
          ...paint(LANE, { lines: [{ text: contact.title, size: 2.6, colour: YELLOW }], stretch: 4.6, fit: 0.86 }),
        },
        ...road.map((p, i) =>
          paint(boardAt(i) - 27, {
            lines: [
              { text: String(p.year), size: 1, colour: YELLOW },
              { text: p.name, size: 2.1 },
            ].reverse(),
            stretch: 4.4,
          }),
        ),
      ],
      heading: travellingLines({
        a: STORY,
        font: park,
        width: 2 * (HALF - 0.55),
        lines: [
          { text: about.title[0], size: 1.7 },
          { text: about.title[1], size: 1.9 },
          { text: about.title[2], size: 2.2, colour: YELLOW, accent: true },
        ],
        stretch: 4,
      }),
    }
  },

  direct: createDrive,
}
