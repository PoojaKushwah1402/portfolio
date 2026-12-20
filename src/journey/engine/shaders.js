// Every surface exists in two looks that share geometry: INK 0 is daylight on snow, INK 1 is a flat screen print.

export const common = (ink) => /* glsl */ `
#define INK ${ink}
precision highp float;
uniform vec3 sun, sunCol, amb, gnd, zen, mid, hor, glow, cloud, rock, snow;
uniform vec4 glowK;                      // spread, falloff, strength, halo
uniform float fogD, fogH, disk, cloudA, exposure, rockT, lightMix, time;
uniform sampler2D noiseT, bakeT, reliefT;
uniform highp sampler2DShadow shadowT;
uniform mat4 shadowM;
uniform vec3 inkNear[3], inkFar[3], bands[7];
uniform vec4 band;                       // disc radius, band width
// The printed map: how far it has come, where it starts and reaches, where it stays empty (beside the story, and under the two columns of the legend), the box of the words that lie on it, and half the trail's width; trailTo is how far down the line is drawn
uniform float chart; uniform vec3 chartAt, sheet[5], contour[2], leaf, trail; uniform vec4 quiet, keep, rest[2]; uniform float trailHalf, trailTo;
// The snow the photos stand on, as a picture lying flat under the camera: scale and offset of the picture, and how far the real valley has come through it
uniform sampler2D photoT; uniform vec4 photoAt; uniform float dawn, ended;

float vn(vec2 p){ return texture2D(noiseT, p / 64.).r; }
float fbm(vec2 p){ return texture2D(noiseT, p / 64.).g; }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

/** Uneven edge for changes that travel over the valley: 0 at both ends of the climb, so every change starts and ends clean. */
float wander(vec3 p){ return ((fbm(p.xz * .02) - .5) * .16 + (fbm(p.xz * .0045 + 5.) - .5) * .26) * 4. * chart * (1. - chart); }
// The valley turns into its map in overlapping stages spread over the whole climb, each with its own path across the land:
/** shadows let go first, */
float softened(vec3 p){ return smoothstep(.02, .72, chart + wander(p) * .5); }
/** then the snow slowly warms to paper, */
float warmed(vec3 p){ return smoothstep(.12, .98, chart + wander(p)); }
/** contours grow from the ridges down to the valley floor, */
float drawn(vec3 p, float land){ return smoothstep(0., .34, chart - mix(.62, .16, smoothstep(2., 46., land)) + wander(p) * .6); }
/** trees turn from near to far, */
float flattened(vec3 p, float own){ return smoothstep(0., .46, chart - mix(.2, .5, min(length(p.xz - chartAt.xy) / chartAt.z, 1.)) + (own - .5) * .08 * step(.001, chart) * step(chart, .999)); }
/** and the asphalt turns to ink last. */
float inked(){ return smoothstep(.5, .92, chart); }
float inside(vec2 p, vec4 box){ vec2 off = abs(p - box.xy) - box.zw; return smoothstep(26., -8., max(off.x, off.y)); }
/** The photos' own snow, seen where a flat sheet under the camera would show it, whatever the land does below. */
vec3 photoSnow(vec3 p){ vec3 d = normalize(p - cameraPosition); vec2 at = cameraPosition.xz + d.xz * cameraPosition.y / max(-d.y, .05); return texture2D(photoT, at * photoAt.xy + photoAt.zw).rgb; }
/** How far this spot has changed from the photos' snow to the valley, between two moments of the change; hills a little before the valley floor, with an uneven edge. */
float woken(vec3 p, float from, float to){ float edge = ((fbm(p.xz * .021 + 9.) - .5) * .2 + (fbm(p.xz * .0052 + 2.) - .5) * .34) * 4. * dawn * (1. - dawn); return smoothstep(from, to, dawn + edge + smoothstep(8., 90., p.y) * .1 * step(.001, dawn)); }
vec3 waking(vec3 seen, vec3 p, float from, float to){ return dawn < 1. ? mix(photoSnow(p), seen, woken(p, from, to)) : seen; }
float stillness(vec3 p){ float v = dot(p.xz, quiet.xy); return max(clamp((v - quiet.z) / (quiet.w - quiet.z), 0., 1.), max(inside(p.xz, rest[0]), inside(p.xz, rest[1])) * .94); }
/** Height of the bare land, without road banks and drifts, smooth enough to draw lines from. */
float relief(vec2 xz){
  vec2 s = vec2(textureSize(reliefT, 0)), q = vec2(xz.x / 5120. + .5, -xz.y / 5120.) * s - .5, i = floor(q), f = q - i, g = 1. - f;
  vec2 a = g * g * g / 6., d = f * f * f / 6., b = 2. / 3. - .5 * f * f * (2. - f), c = 1. - a - b - d, l = a + b, r = c + d, u = (i - .5 + b / l) / s, v = (i + 1.5 + d / r) / s;
  return l.y * (l.x * texture2D(reliefT, u).r + r.x * texture2D(reliefT, vec2(v.x, u.y)).r) + r.y * (l.x * texture2D(reliefT, vec2(u.x, v.y)).r + r.x * texture2D(reliefT, v).r);
}
/** Paper tinted by height, with a little of the hill's own light and some grain. */
float lines(float v, float px){ float g = max(fwidth(v), 1e-5); return (1. - smoothstep(px - .55, px + .55, abs(fract(v - .5) - .5) / g)) * (1. - smoothstep(.3, .55, g)); }

vec3 skyBase(vec3 d){
#if INK
  float a = acos(clamp(dot(d, sun), -1., 1.));
  if(a < band.x) return bands[0];
  float s = a / band.y;
  return s < 1. ? bands[1] : s < 2. ? bands[2] : s < 3.1 ? bands[3] : s < 4.4 ? bands[4] : s < 6. ? bands[5] : bands[6];
#else
  float y = max(d.y, 0.);
  vec3 c = mix(mix(hor, mid, smoothstep(0., .22, y)), zen, smoothstep(.12, .75, y));
  float s = max(dot(d, sun), 0.), level = max(dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(sun.xz)), 0.);
  c = mix(c, glow, clamp(pow(level, glowK.x) * exp(-y * glowK.y) * glowK.z, 0., 1.));
  return c + glow * (pow(s, 28.) * .2 + pow(s, 260.) * .5) * glowK.w;
#endif
}
vec3 sky(vec3 d){
  vec3 c = skyBase(d);
#if !INK
  if(d.y > 0.){
    vec2 q = d.xz / (d.y + .12) + vec2(time * .004, 0.) * ended;
    float m = smoothstep(.46, .8, fbm(q * vec2(.55, 1.9) + 3.)) * smoothstep(0., .12, d.y) * smoothstep(.75, .2, d.y), s = max(dot(d, sun), 0.);
    c = mix(c, cloud * (.45 + 1.1 * pow(s, 5.)), m * cloudA);
    c += sunCol * disk * (smoothstep(.9997, .99996, s) + .16 * pow(s, 2600.) + .05 * pow(s, 420.));
  }
#endif
  return c;
}
vec4 baked(vec2 xz){
  vec2 u = vec2(xz.x / 5120. + .5, -xz.y / 5120.);
  vec4 b = texture2D(bakeT, u);
  if(u.x < 0. || u.x > 1.) b.x = 1. - b.x;
  if(u.y < 0.) b.y = 1. - b.y;
  return b;
}
float mountainShadow(vec4 b){ return mix(b.z, b.w, lightMix); }
vec3 paperAt(vec3 p, float land, vec3 N, float calm){
  float h = land + (fbm(p.xz * .05) - .5) * 1.2, e = max(fwidth(h), .05);
  vec3 c = mix(sheet[0], sheet[1], smoothstep(4. - e, 4. + e, h));
  c = mix(c, sheet[2], smoothstep(10. - e, 10. + e, h)); c = mix(c, sheet[3], smoothstep(17. - e, 17. + e, h)); c = mix(c, sheet[4], smoothstep(36. - e, 36. + e, h));
  // the valley's own light stays in the paper: slopes away from the sun and the long mountain shadow keep a little of their violet
  float lit = dot(N, normalize(vec3(-.6, .5, .5))) - .5, dark = clamp(-lit * 1.5, 0., .46) + (1. - mountainShadow(baked(p.xz))) * .28;
  c = mix(c * (1. + max(lit, 0.) * .16), c * vec3(.79, .74, .86), dark * (1. - calm));
  c = mix(c, sheet[0] * vec3(.995, .985, .975), calm * .86);
  return c * (1. + (h21(floor(gl_FragCoord.xy)) - .5) * .022 + (fbm(p.xz * .05) - .5) * .03);
}
float castShadow(vec3 p){
  vec3 q = (shadowM * vec4(p, 1.)).xyz;
  if(min(q.x, q.y) < .002 || max(q.x, q.y) > .998 || q.z > 1.) return 1.;
  float s = 0., e = 1.1 / float(SHADOW_SIZE); q.z -= .00012;
  for(int i = 0; i < 4; i++) s += texture(shadowT, q + vec3(i < 2 ? -e : e, (i == 0 || i == 2) ? -e : e, 0.));
  return s * .25;
}
// Wide, even blur for shadows lying on snow.
float softShadow(vec3 p){
  vec3 q = (shadowM * vec4(p, 1.)).xyz;
  if(min(q.x, q.y) < .004 || max(q.x, q.y) > .996 || q.z > 1.) return 1.;
  float s = 0., e = 2.1 / float(SHADOW_SIZE); q.z -= .00018;
  for(int i = 0; i < TAPS; i++) for(int j = 0; j < TAPS; j++) s += texture(shadowT, q + vec3((float(i) - float(TAPS - 1) * .5) * e, (float(j) - float(TAPS - 1) * .5) * e, 0.));
  s /= float(TAPS * TAPS); if(ended < .5) return s;
  // from the sky the edge of the shadowed stretch would show, and shadows only fall once there is ground to fall on
  vec2 rim = min(q.xy, 1. - q.xy); return mix(1., s, smoothstep(0., .09, min(rim.x, rim.y)) * smoothstep(.4, .95, dawn));
}
vec3 fogged(vec3 c, vec3 p){
#if INK
  return c;
#else
  vec3 v = p - cameraPosition; float L = length(v); vec3 d = v / L;
  float f = 1. - exp(-L * fogD * mix(.45, 1.3, exp(-max(p.y, 0.) * fogH)));
  return mix(c, skyBase(normalize(vec3(d.x, max(d.y * .35, .012), d.z))), clamp(f, 0., 1.));
#endif
}
float farStep(vec3 p, float n){ float f = 1. - exp(-length(p - cameraPosition) * fogD); return clamp(floor(f * 5. + n + .5) / 5., 0., 1.); }
vec3 inkTone(float tone, vec3 p){
  int k = tone > .62 ? 2 : tone > .3 ? 1 : 0;
  return mix(inkNear[k], inkFar[k], farStep(p, (vn(p.xz * .03 + p.y * .05) - .5) * .25));
}
vec4 finish(vec3 c){
#if INK
  c = pow(max(c, 0.), vec3(1. / 2.2)) + (h21(floor(gl_FragCoord.xy / 2.) * .317) - .5) * .045;
#else
  c *= exposure;
  c = mix(c, vec3(.72) + (1. - exp(-(c - .72) / .5)) * .3, step(.72, c));
  c = pow(max(c, 0.), vec3(1. / 2.2)) + (h21(gl_FragCoord.xy * .137) - .5) * .016;
#endif
  return vec4(c, 1.);
}
`

export const skyVert = /* glsl */ `varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .999999; }`
export const skyFrag = /* glsl */ `varying vec3 d; void main(){ gl_FragColor = finish(sky(normalize(d))); gl_FragColor.rgb = mix(gl_FragColor.rgb, sheet[1], smoothstep(.1, .8, chart) * .85); }`

/** `far` is 0 on the fine strip beside the road and 1 on the coarse land; above 1 it says where that land has to duck under the strip of the last drive. */
export const groundVert = /* glsl */ `uniform float ended; attribute float far; varying vec3 p, n; varying float f; void main(){ p = position; p.y -= 9. * max(far - 1., 0.) * ended; n = normal; f = min(far, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`
export const groundFrag = /* glsl */ `
varying vec3 p, n; varying float f;
void main(){
  float plain = softened(p);
  vec4 b = baked(p.xz); vec2 m = b.xy * 2. - 1.; vec3 M = vec3(m.x, sqrt(max(1. - dot(m, m), .02)), m.y);
  vec3 N = normalize(n); float L = length(p - cameraPosition);
#if INK
  N = normalize(mix(normalize(mix(vec3(0., 1., 0.), N, .45) + vec3(-.12, 0., 0.)), M, f));
  float sh = mix(1., mountainShadow(b), f) * castShadow(p + N * .06), j = (vn(p.xz * .06) - .5) * .12;
  float side = dot(N, normalize(vec3(-.75, .55, .25))), tone = max(side * .95 + .05, dot(N, sun) * sh * 1.6) + j;
  tone *= mix(.8, 1., sh);
  if(step(.42 + j * 2., 1. - N.y) * f > .5) tone = min(tone, .5 - .3 * step(.5, 1. - side));
  gl_FragColor = finish(inkTone(tone, p));
#else
  N = normalize(mix(N, M, f));
  float det = 1. - smoothstep(18., 140., L); vec2 q = p.xz;
  if(det > 0.){ vec2 e = vec2(.06, 0.); N = normalize(N - vec3(fbm(q * 2.2 + e) - fbm(q * 2.2 - e), 0., fbm(q * 2.2 + e.yx) - fbm(q * 2.2 - e.yx)) * 1.15 * det); }
  if(f > .01){ vec2 w = vec2(p.x + p.y * .35, p.z + p.y * .5) * .16, e = vec2(.12, 0.); N = normalize(N - vec3(fbm(w + e) - fbm(w - e), 0., fbm(w + e.yx) - fbm(w - e.yx)) * 1.7 * f * (1. - smoothstep(900., 2600., L))); }
  float rn = fbm(p.xz * .012 + p.y * .006);
  float rockm = smoothstep(rockT, rockT + .13, 1. - N.y + (rn - .5) * .22 - .05 * smoothstep(500., 1000., p.y)) * f * .9;
  vec3 alb = mix(snow, rock * (.6 + .8 * fbm(p.xz * .05 + p.y * .08)), rockm);
  vec3 ragged = p + vec3(fbm(p.xz * .9) - .5, 0., fbm(p.xz * .9 + 9.) - .5) * 1.1 * (1. - f);
  float sh = mountainShadow(b) * softShadow(ragged + N * .05), nd = dot(N, sun);
  sh = mix(sh, 1., plain); nd = mix(nd, max(nd, 0.) * .6 + .34, plain);
  float wrap = mix(max(nd, 0.), max((nd + .35) / 1.35, 0.) * .75, 1. - rockm);
  vec3 c = alb * (sunCol * wrap * sh + mix(gnd, amb, N.y * .5 + .5) * mix(.72, 1., smoothstep(.3, 1., N.y)));
  // shaded snow still sees the bright horizon, so its drifts and ripples keep some shape
  vec2 toSun = normalize(sun.xz); float lee = dot(N.xz, toSun) * (1. - rockm), cover = fbm(p.xz * .045 + 3.), shade = (1. - sh * .8) * (1. - plain);
  c += alb * glow * shade * (.06 + .5 * max(lee + .06, 0.) + .16 * smoothstep(.35, .75, cover));
  c *= 1. + shade * ((cover - .5) * .34 + lee * .55);
  if(det > 0.){
    vec3 V = normalize(cameraPosition - p), H = normalize(V + sun);
    c += sunCol * step(.986, fract(sin(dot(floor(q * 38.), vec2(12.9898, 78.233))) * 43758.5453)) * pow(max(dot(N, H), 0.), 18.) * sh * det * .8 * (1. - rockm);
    c += sunCol * .25 * pow(1. - max(dot(N, V), 0.), 4.) * sh * (1. - rockm) * det;
  }
  vec3 seen = finish(mix(fogged(c, p), c, plain)).rgb;
  if(chart > 0.){
    float calm = stillness(p), land = relief(p.xz), ink = drawn(p, land);
    seen = mix(seen, paperAt(p, land, N, calm), warmed(p));
    // lines sit closer together on the gentle valley floor than on the steep sides
    float level = 4.4 * sqrt(max(land + (fbm(p.xz * .09) - .5) * min(.5, land * .06), 0.) + 3.), thin = lines(level, .95) * ink * .8, bold = lines(level / 5., 1.5) * ink;
    seen = mix(seen, contour[0], thin * (1. - calm * .82)); seen = mix(seen, contour[1], bold * .9 * (1. - calm * .86));
  }
  gl_FragColor = vec4(waking(seen, p, .02, .86), 1.);
#endif
}`

export const rangeFrag = /* glsl */ `
varying vec3 p, n; varying float f;
void main(){ vec3 N = normalize(n);
#if INK
  gl_FragColor = finish(inkTone(dot(N, normalize(vec3(-.75, .55, .25))) + .05, p));
#else
  gl_FragColor = vec4(mix(finish(fogged(snow * (sunCol * max(dot(N, sun), 0.) + amb * .8), p)).rgb, sheet[1], smoothstep(.1, .9, chart)), 1.);
#endif
}`

export const roadVert = /* glsl */ `varying vec3 p; varying vec2 u; void main(){ p = position; u = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`
export const roadFrag = /* glsl */ `
varying vec3 p; varying vec2 u;
uniform vec3 asphalt, paint; uniform vec2 span; uniform vec4 roadK;   // roadK: half width, wetness, drift reach, paint wear
uniform vec2 gaps[GAPS];
float aa(float d){ float w = fwidth(d); return 1. - smoothstep(-w * .7, w * .7, d); }
void main(){
  float n1 = vn(u * 90.), n2 = vn(u * 34. + 5.), n3 = fbm(u * vec2(.9, .12) + 2.), track = exp(-pow((abs(u.x) - roadK.x * .48) / .55, 2.));
  float a = -p.z, dash = aa(abs(u.x) - .075) * step(fract(a / 9.), .36);
  for(int i = 0; i < GAPS; i++) dash *= 1. - step(gaps[i].x, floor(a / 9.) * 9. + 3.3) * step(floor(a / 9.) * 9., gaps[i].y);
  float wear = smoothstep(.18, .5, .35 * n1 + .35 * n2 + .5 * fbm(u * 3.5)), mark = max(aa(abs(abs(u.x) - roadK.x + .32) - .065), dash) * .9 * mix(1., wear, roadK.w);
  float ends = max(smoothstep(span.x + 16., span.x, a), smoothstep(span.y - 24., span.y, a));
  float drift = smoothstep(roadK.x - .7, roadK.x + .25, abs(u.x) + (fbm(vec2(u.x * 1.4, u.y * .35)) - .5) * roadK.z + (n2 - .5) * .25);
  drift = max(drift, smoothstep(.0, .25, ends * 1.5 - .25 + (fbm(u * vec2(.9, .35)) - .5) * 1.4 - (1. - ends) * .6));
  if(ends > .02 && drift > .9) discard;
  float sh = mountainShadow(baked(p.xz)) * softShadow(p + vec3(0., .05, 0.));
#if INK
  vec3 c = mix(asphalt, inkFar[0], clamp(floor((1. - exp(-length(p - cameraPosition) * fogD * 1.4)) * 5. + .5) / 5., 0., 1.) * .75);
  c = mix(c, c * 1.18, step(.5, track) * .6); c = mix(c, paint, mark); c = mix(c * .72, c, sh);
  gl_FragColor = finish(mix(c, inkTone(.7 * sh + .1, p), step(.5, drift)));
#else
  vec3 V = normalize(cameraPosition - p); float L = length(p - cameraPosition), wet = roadK.y * smoothstep(.35, .7, n3 + track * .35);
  vec3 alb = mix(asphalt * (.65 + .5 * n1 + .35 * n2) * mix(1., .55, wet), paint * 1.35, clamp(mark, 0., 1.));
  float gr = .035 * (1. - wet * .75) * (1. - smoothstep(5., 60., L)); vec3 N = normalize(vec3((n1 - .5) * gr, 1., (n2 - .5) * gr));
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  vec3 rc = (skyBase(normalize(R)) + skyBase(normalize(R + vec3(0., .08, 0.))) + skyBase(normalize(R + vec3(0., .17, 0.)))) / 3.;
  float F = (.04 + .96 * pow(1. - max(dot(V, N), 0.), 5.)) * mix(.28, .95, wet);
  vec3 c = alb * (sunCol * max(sun.y, 0.) * sh * 1.2 + amb) + rc * F * mix(.55, 1., sh);
  c += sunCol * pow(max(dot(normalize(R * vec3(1., .35, 1.)), normalize(sun * vec3(1., .35, 1.))), 0.), 140.) * mix(.05, .5, wet) * sh;
  vec3 sn = snow * (sunCol * max(sun.y * 1.2, .06) * sh + amb * .95);
  vec3 seen = finish(fogged(mix(c, sn, drift * .94 + (1. - drift) * .12 * smoothstep(.55, .8, fbm(u * vec2(1., .16) + 9.))), p)).rgb;
  if(chart > .999 && a < SEAM) discard;   // from here down the map has its own trail
  if(chart > 0.){
    // the asphalt keeps its place until late, then draws in from both sides, pales to a faint track, and the line is inked over it from the top down
    vec2 off = abs(p.xz - keep.xy) - keep.zw; float calm = stillness(p), under = smoothstep(.3, -.05, max(off.x, off.y) / keep.w) * smoothstep(.44, .54, chart);
    float late = inked(), wide = mix(roadK.x, trailHalf, late), e = max(fwidth(u.x), .02), body = mix(1. - drift, 1. - smoothstep(wide - e, wide + e, abs(u.x)), smoothstep(.45, .6, chart));
    float line = smoothstep(trailTo - 4., trailTo + 4., a), strength = mix(1., mix(.26, 1., line), smoothstep(.74, 1., chart)) * (1. - max(calm * .96, under));
    vec3 land = mix(finish(fogged(sn, p)).rgb, paperAt(p, relief(p.xz), vec3(0., 1., 0.), calm), warmed(p));
    seen = mix(land, mix(seen, trail, smoothstep(.34, .84, chart)), mix(1., body * strength, smoothstep(.0, .12, chart)));
  }
  gl_FragColor = vec4(waking(seen, p, .2, .74), 1.);
#endif
}`

/** The trail further down the map, printed over the trees. */
export const trailFrag = /* glsl */ `
varying vec3 p; varying vec2 u;
void main(){ float e = max(fwidth(u.x), .02); gl_FragColor = vec4(trail, 1. - smoothstep(trailHalf - e, trailHalf + e, abs(u.x))); }`

export const decalFrag = /* glsl */ `
varying vec3 p; varying vec2 u; uniform sampler2D map; uniform float wearK, shine;
void main(){
  vec4 t = texture2D(map, u); if(t.a < .01) discard;
  float wear = smoothstep(.16, .46, .35 * vn(p.xz * 40.) + .35 * vn(p.xz * 17.) + .5 * fbm(p.xz * 3.5)), sh = mountainShadow(baked(p.xz)) * softShadow(p + vec3(0., .05, 0.));
#if INK
  vec3 c = t.rgb * mix(.72, 1., sh);
#else
  vec3 c = fogged(t.rgb * (sunCol * max(sun.y, 0.) * sh * 1.2 + amb) * 1.5 * shine, p);
#endif
  gl_FragColor = vec4(finish(c).rgb, t.a * mix(1., wear, wearK) * (1. - smoothstep(.06, .4, chart)) * smoothstep(.3, .75, dawn));
}`

/** Words that lie on the road as paint, then slide over the ground to their printed place, changing softly from paint to ink as each letter leaves the asphalt. */
export const travelVert = /* glsl */ `
uniform float morph; uniform vec4 place; varying vec3 p; varying vec2 u;
void main(){ u = uv; vec3 to = vec3(mix(place.x, place.z, uv.x), .045, -mix(place.y, place.w, uv.y)); p = mix(position, to, morph); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`
export const travelFrag = /* glsl */ `
varying vec3 p; varying vec2 u; uniform sampler2D map, roadLine; uniform float morph; uniform vec3 onRoad, onMap; uniform vec4 roadK;
void main(){
  float al = texture2D(map, u).a; if(al < .01) discard;
  float wear = smoothstep(.16, .46, .35 * vn(p.xz * 40.) + .35 * vn(p.xz * 17.) + .5 * fbm(p.xz * 3.5)), sh = mountainShadow(baked(p.xz)) * softShadow(p + vec3(0., .05, 0.));
  vec4 at = texture2D(roadLine, vec2((-p.z - roadK.y) / (roadK.z - roadK.y), .5)); float off = abs(p.x - at.x) * at.y, road = (1. - smoothstep(roadK.x - 1.7, roadK.x + 1.3, off)) * (1. - smoothstep(.42, .54, chart));
  vec3 paint = finish(fogged(onRoad * (sunCol * max(sun.y, 0.) * mix(sh, .8, smoothstep(0., .03, morph)) * 1.2 + amb) * 1.5, p)).rgb;
  gl_FragColor = vec4(mix(onMap, paint, road), al * mix(1., wear, .45 * (1. - smoothstep(0., .05, morph))));
}`

export const treeVert = /* glsl */ `
uniform float chart, dawn; uniform vec4 quiet, keep, rest[2];
attribute vec4 inst; attribute float rim; varying vec3 p, n, lp; varying float e, o;
void main(){ e = rim; o = fract(inst.w * 37.7);
  float r = fract(inst.x * 13.7) * 6.28; mat2 m = mat2(cos(r), -sin(r), sin(r), cos(r));
  vec3 q = position; q.xz = m * q.xz * (.85 + .4 * fract(inst.z * 7.3)); n = normal; n.xz = m * n.xz; lp = position;
  vec3 spot = inst.xyz; float bare = 0.;
  if(chart > 0.){
    // trees make room for the words, and the forest thins out into the patches a map shows
    float own = fract(inst.w * 37.7); vec2 off = abs(spot.xz - keep.xy) - keep.zw; float gap = max(off.x, off.y) / keep.w, patchy = sin(spot.x * .031 + 1.7 * sin(spot.z * .017)) + sin(spot.z * .043 + 2. * sin(spot.x * .013 + 1.));
    vec2 one = abs(spot.xz - rest[0].xy) - rest[0].zw, two = abs(spot.xz - rest[1].xy) - rest[1].zw; float legend = smoothstep(8., 0., min(max(one.x, one.y), max(two.x, two.y)) - 46. * own * own);
    bare = max(legend, max(max(clamp((dot(spot.xz, quiet.xy) - quiet.z) / (quiet.w - quiet.z), 0., 1.) * smoothstep(0., .3, chart - .34 - own * .3), smoothstep(1., .4, gap) * smoothstep(0., .16, chart)), smoothstep(.1, -.25, patchy) * smoothstep(0., .34, chart - .24 - own * .42)));
  }
  // out of the photos' snow the trees come up one after the other
  if(dawn < 1.) bare = max(bare, 1. - smoothstep(0., .34, dawn - .08 - fract(inst.w * 37.7) * .42));
  p = q * inst.w * (1. - bare) + spot; if(bare > .98) p = vec3(0., -900., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`
export const treeFrag = /* glsl */ `
varying vec3 p, n, lp; varying float e, o; uniform vec3 pine; uniform float simple;
void main(){
  vec3 N = normalize(n); N.y = abs(N.y); float r = length(lp.xz), sn = smoothstep(.26, .6, (1. - e) * .66 + .55 * (fbm(vec2(p.x + p.z * .6, p.y * 1.4 - p.z) * 2.6) - .5) + (N.y - .6) * .5) * step(e, 1.5);
#if INK
  float side = dot(N, normalize(vec3(-.75, .55, .25)));
  gl_FragColor = finish(sn > .62 && side > .35 ? inkTone(.7, p) : mix(pine, inkFar[0], farStep(p, 0.)));
#else
  float sh = mountainShadow(baked(p.xz)); vec3 V = normalize(cameraPosition - p);
  // seen from the sky in the evening, the simple trees carry snow too
  if(simple * V.y > .3) sn = max(sn, smoothstep(.3, .8, V.y) * smoothstep(.46, .56, fbm(vec2(p.x + p.z * .6, p.y * .8 - p.z) * 1.7)));
  vec3 a = mix(pine * (.85 + .8 * vn(p.xz * 5.)), snow * .95, sn * .82) * mix(.4, 1., smoothstep(.02, .2, r + lp.y * .1)) * (e > 1.5 ? .6 : 1.);
  vec3 c = a * (sunCol * (max(dot(N, sun), 0.) * .8 + .1) * sh + mix(gnd, amb, N.y * .5 + .5) * .9);
  c += sunCol * .35 * pow(max(dot(-V, sun), 0.), 12.) * sh * smoothstep(.04, .2, r) * a;
  gl_FragColor = vec4(mix(finish(fogged(c, p)).rgb, leaf * (.9 + .22 * vn(p.xz * .7)) * mix(.84, 1.06, clamp(lp.y, 0., 1.)), flattened(p, o)), 1.);
  if(dawn < 1.) gl_FragColor.rgb = mix(photoSnow(p), gl_FragColor.rgb, smoothstep(0., .15, dawn - .1 - o * .42));
#endif
}`

export const poleVert = /* glsl */ `attribute vec3 color; varying vec3 p, n, c; void main(){ p = (modelMatrix * vec4(position, 1.)).xyz; n = normal; c = color; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`
export const poleFrag = /* glsl */ `
varying vec3 p, n, c;
void main(){
#if INK
  gl_FragColor = finish(c * (n.x < -.5 ? 1. : .8));
#else
  if(chart > .2 + .5 * h21(floor(p.xz * .5))) discard;
  gl_FragColor = vec4(waking(finish(fogged(c * (sunCol * max(dot(normalize(n), sun), 0.) + mix(gnd, amb, n.y * .5 + .5)), p)).rgb, p, .3, .8), 1.);
#endif
}`

// Standing letters: one alpha plane stacked many times, front layer lit as a face and the rest as an edge.
export const wordVert = /* glsl */ `
attribute float layer; uniform vec4 place; uniform vec4 size; varying vec3 p; varying vec2 u; varying float l;
void main(){ u = uv; l = layer; vec3 q = vec3(position.x * size.x, (position.y + .5) * size.y, -layer * size.z); float c = cos(size.w), s = sin(size.w);
  q.xz = vec2(c * q.x + s * q.z, -s * q.x + c * q.z); p = q + place.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`
export const wordFrag = /* glsl */ `
varying vec3 p; varying vec2 u; varying float l; uniform sampler2D map; uniform float ground; uniform vec3 face, edge;
void main(){
  float al = texture2D(map, u).a, w = fwidth(al); al = clamp((al - .5) / max(w, .001) + .5, 0., 1.); if(al < .5) discard;
  float drift = smoothstep(.09, .0, p.y - ground + (vn(p.xz * 3.) - .5) * .08);
#if INK
  gl_FragColor = vec4(finish(l < .5 / LAYERS ? face : edge).rgb, al);
#else
  vec3 c = (l < .5 / LAYERS ? face * amb * 1.15 : edge * (amb * .95 + sunCol * .12)) * (.9 + .15 * vn(p.xy * 14.));
  gl_FragColor = vec4(finish(fogged(mix(c, snow * (amb * 1.02 + sunCol * .34), drift), p)).rgb, al);
#endif
}`
export const wordDepthFrag = /* glsl */ `varying vec2 u; uniform sampler2D map; void main(){ if(texture2D(map, u).a < .5) discard; gl_FragColor = vec4(1.); }`

export const flakeVert = /* glsl */ `
attribute vec4 seed; uniform float px, time; varying float b;
void main(){
  vec3 box = vec3(70., 46., 80.), q = seed.xyz * box + vec3(sin(time * .4 + seed.w * 30.) * .6 + time * .5, -time * (.8 + seed.w * .7), time * .2);
  q = mod(q - cameraPosition, box) - box * vec3(.5, .5, 1.); vec4 v = viewMatrix * vec4(q + cameraPosition, 1.); float L = max(-v.z, .1), near = 1. + smoothstep(9., 3., L) * 2.4;
  b = smoothstep(1.5, 4., L) * smoothstep(78., 50., L) / (near * near); gl_PointSize = clamp((.5 + seed.w) * px * .042 / L * near, 1.2, px * .026); gl_Position = projectionMatrix * v;
}`
export const flakeFrag = /* glsl */ `varying float b; uniform float strength; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(1., .985, .97, smoothstep(1., .15, r) * .7 * b * strength); }`

export const bakeVert = /* glsl */ `varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }`
/** Normals and the long mountain shadows never change, so they are worked out once and stored. */
export const bakeFrag = /* glsl */ `
varying vec2 u; uniform sampler2D heightT, noiseT; uniform vec3 sunA, sunB; uniform float scale, reach, rough;
float fbm(vec2 p){ return texture2D(noiseT, p / 64.).g; }
float hgt(vec2 q){ return texture2D(heightT, vec2(q.x / 5120. + .5, q.y / 5120.)).r * scale; }
float lit(vec3 p, vec3 s){ float t = 25., r = 1.; for(int i = 0; i < 110; i++){ vec3 q = p + s * t; if(q.y > 1700. * scale || -q.z > 5120.) break; r = min(r, .5 + (q.y - hgt(vec2(q.x, -q.z))) / (t * .035)); if(r < 0.) break; t += max(10., t * .04); } return smoothstep(0., 1., r); }
void main(){
  vec2 q = vec2((u.x - .5) * 5120., u.y * 5120.); float e = reach;
  vec3 M = normalize(vec3(hgt(q - vec2(e, 0.)) - hgt(q + vec2(e, 0.)), 2. * e, hgt(q + vec2(0., e)) - hgt(q - vec2(0., e))));
  vec3 p = vec3(q.x, hgt(q), -q.y) + M * 4.;
  vec2 w = vec2(p.x + p.y * .35, p.z + p.y * .5) * .07, d = vec2(.063, 0.), g = vec2(fbm(w + d) - fbm(w - d), fbm(w + d.yx) - fbm(w - d.yx));
  M = normalize(M - vec3(g.x, 0., g.y) * rough * (4.5 * (1. - smoothstep(.7, .95, M.y)) + .8)); gl_FragColor = vec4(M.xz * .5 + .5, lit(p, sunA), lit(p, sunB));
}`
