import { clamp01, mix } from './noise'
import { progress } from './timeline'

export const ease = (t) => {
    t = clamp01(t)
    return t * t * t * (t * (6 * t - 15) + 10)
  },
  soft = (a, b, t) => {
    const u = progress(a, b, t)
    return u * u * (3 - 2 * u)
  }

/** The field of view of the pictures taken straight from above. */
export const LENS = 26

/**
 * Carries a driving pose up towards a view from the sky, `t` from 0 on the road to 1 straight above. Height grows evenly
 * to the eye, the gaze turns down with it, and the road's own steering fades out early. Used for the climb and, backwards, for the descent.
 */
export function carryUp(p, sky, t) {
  const rise = mix(ease(t), soft(0, 1, t), 0.7),
    y = p.y * (sky.y / p.y) ** rise,
    w = (y - p.y) / (sky.y - p.y),
    flat = 1 - ease(t / 0.7)
  return Object.assign(p, {
    pitch: mix(p.pitch, sky.pitch, mix(ease(t / 0.97), soft(0, 0.97, t), 0.6)),
    x: mix(p.x, sky.x, w),
    a: mix(p.a, sky.a, w),
    y,
    yaw: p.yaw * flat,
    roll: p.roll * flat,
    fov: mix(p.fov, sky.fov, soft(0.4, 1, t)),
  })
}
