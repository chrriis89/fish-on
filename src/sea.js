// Ocean swell, shared by the water shader and everything that floats. Flat calm on the lake.
import { SEA } from './place.js'
import { smooth } from './util.js'
import { U } from './env.js'
// direction x, z, wavelength, height
export const WAVES = [[.35, .94, 46, .20], [-.42, .91, 27, .115], [.80, .60, 15, .055], [-.75, .66, 8.5, .028]].map(([x, z, l, a]) => { const n = Math.hypot(x, z), k = 6.2832 / l; return [x / n * k, z / n * k, Math.sqrt(9.8 * k) * .8, a] })
// 0 behind the breakwaters of Dana Point Harbor and inside Avalon Bay, 1 on open water
export const calm = (x, z) => .12 + .88 * (1 - smooth(-20, 60, Math.max(Math.min((x - 880) * -.322 + (z - 80) * .947, x + 500, 1130 - x), Math.min((x - 4260) * .914 - (z + 560) * .406, -440 - z, z + 1250, 4900 - x))))
const R = { y: 0, gx: 0, gz: 0, p: h => -Math.atan(R.gx * Math.sin(h) + R.gz * Math.cos(h)) * .8, r: h => Math.atan(R.gx * Math.cos(h) - R.gz * Math.sin(h)) * .6 }
export function swell(x, z) {
  R.y = R.gx = R.gz = 0; if (!SEA) return R
  const t = U.uTime.value, c = calm(x, z); for (const [kx, kz, w, a] of WAVES) { const f = kx * x + kz * z - w * t, s = Math.sin(f) * a * c, d = Math.cos(f) * a * c; R.y += s; R.gx += d * kx; R.gz += d * kz } return R
}
export const seaY = (x, z) => SEA ? swell(x, z).y : 0
export const WAVE_GLSL = SEA ? `vec3 swell(vec2 p){float c=.12+.88*(1.-smoothstep(-20.,60.,max(min(min((p.x-880.)*-.322+(p.y-80.)*.947,p.x+500.),1130.-p.x),min(min((p.x-4260.)*.914-(p.y+560.)*.406,-440.-p.y),min(p.y+1250.,4900.-p.x)))));vec3 o=vec3(0.);${WAVES.map(([kx, kz, w, a]) => `{float f=${kx.toFixed(5)}*p.x+${kz.toFixed(5)}*p.y-${w.toFixed(4)}*uTime;o+=vec3(sin(f),cos(f)*${kx.toFixed(5)},cos(f)*${kz.toFixed(5)})*${a.toFixed(4)};}`).join('')}return o*c;}` : 'vec3 swell(vec2 p){return vec3(0.);}'
