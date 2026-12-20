import { smooth } from './noise'

/** The route in metres along the valley: five companies, then the story, then open road. */
export const START = 100,
  FIRST = 226,
  GAP = 80
export const boardAt = (i) => FIRST + i * GAP
/** Boards alternate: right of the road, then left. */
export const sideOf = (i) => (i % 2 ? -1 : 1)
/** "I build what engineers avoid." on the road, and where the camera starts to climb away from it. */
export const STORY = 608,
  LIFT = 570
/** The four pins on the trail map, at the outer point of each bend. */
export const pinAt = (i) => 620 + i * 100
/** The way towards START, which only the end of the page drives: one gentle bend to each side, straight again before START. */
const arrivalBend = (swing, left) => swing * 1.7 * Math.sin(left / 56) * smooth(0, 56, left)

/**
 * The road bends away from every board, so the board stands ahead of you on the outside of the curve.
 * Past the last one it winds wider, so it reads as a trail once it is seen from above.
 */
export const bends = (swing) => (a) =>
  a < START - 13
    ? arrivalBend(swing, START - 13 - a)
    : swing * Math.sin(((a - FIRST + 6) / GAP + 0.5) * Math.PI) * smooth(START + 26, FIRST - 30, a) * (1 - smooth(pinAt(0), pinAt(1), a)) -
      17 * Math.cos(((a - pinAt(0)) / 100) * Math.PI) * smooth(LIFT + 30, pinAt(1) - 10, a)
/** On the map the trail keeps winding back down past the companies. Below SEAM this line replaces the road, which is out of sight until then. */
export const SEAM = 470
export const trailBack = (roadX) => (a) => {
  const t = smooth(SEAM - 110, SEAM, a)
  return roadX(a) * t + (1 - t) * (-15 * Math.cos(((a - pinAt(0)) / 100) * Math.PI) - 5 * Math.sin(a / 53))
}
