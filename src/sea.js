// Ocean swell, shared by the water shader and everything that floats. Flat calm on the lake.
import { SEA } from './place.js'
import { smooth } from './util.js'
import { U } from './env.js'
// direction x, z, wavelength, height
export const WAVES = [[.35, .94, 46, .20], [-.42, .91, 27, .115], [.80, .60, 15, .055], [-.75, .66, 8.5, .028]].map(([x, z, l, a]) => { const n = Math.hypot(x, z), k = 6.2832 / l; return [x / n * k, z / n * k, Math.sqrt(9.8 * k) * .8, a] })
export const calm = z => smooth(236, 130, z) * .88 + .12 // the harbour is sheltered
const R = { y: 0, gx: 0, gz: 0, p: h => -Math.atan(R.gx * Math.sin(h) + R.gz * Math.cos(h)) * .8, r: h => Math.atan(R.gx * Math.cos(h) - R.gz * Math.sin(h)) * .6 }
export function swell(x, z) {
  R.y = R.gx = R.gz = 0; if (!SEA) return R
  const t = U.uTime.value, c = calm(z); for (const [kx, kz, w, a] of WAVES) { const f = kx * x + kz * z - w * t, s = Math.sin(f) * a * c, d = Math.cos(f) * a * c; R.y += s; R.gx += d * kx; R.gz += d * kz } return R
}
export const seaY = (x, z) => SEA ? swell(x, z).y : 0
export const WAVE_GLSL = SEA ? `vec3 swell(vec2 p){float c=smoothstep(236.,130.,p.y)*.88+.12;vec3 o=vec3(0.);${WAVES.map(([kx, kz, w, a]) => `{float f=${kx.toFixed(5)}*p.x+${kz.toFixed(5)}*p.y-${w.toFixed(4)}*uTime;o+=vec3(sin(f),cos(f)*${kx.toFixed(5)},cos(f)*${kz.toFixed(5)})*${a.toFixed(4)};}`).join('')}return o*c;}` : 'vec3 swell(vec2 p){return vec3(0.);}'
