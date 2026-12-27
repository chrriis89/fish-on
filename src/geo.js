// Real places, baked from public map data by tools/bake/places.py: heights, depths, ground cover, buildings, piers and moored boats.
// Axes: x runs west, z runs north, y is up, in metres. Loaded by boot.js before anything else, because the whole game reads it.
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import { data } from './util.js'
export const WOOD = 0, YARD = 1, LAWN = 2, PAVE = 3, SAND = 4, ROCK = 5, SCRUB = 6
export let GEO = null
const FILE = { lake: './data/norman.json', ocean: './data/socal.json' }
export async function loadGeo(place) {
  if (!FILE[place]) return; const m = await data(FILE[place]), z = atob(m.bin), u = new Uint8Array(z.length); for (let i = 0; i < u.length; i++) u[i] = z.charCodeAt(i)
  const b = unzlibSync(u); let o = 0
  // each sample was predicted from its left, upper and upper-left neighbours; heights are signed square roots, 40 to the root metre
  const grid = (w, d) => { const n = w * d, h = new Float32Array(n), a = new Int32Array(w); for (let j = 0, k = 0; j < d; j++) { let run = 0; for (let i = 0; i < w; i++, k++) { const v = b[o + k] | b[o + n + k] << 8; run += v & 1 ? -(v + 1) / 2 : v / 2; a[i] += run; const q = a[i] / 40; h[k] = q * Math.abs(q) } } o += 2 * n; return h }
  for (const l of m.layers) { l.h = grid(l.w, l.d); l.c = b.subarray(o, o += l.cw * l.cd); l.x1 = l.x0 + (l.w - 1) * l.r; l.z1 = l.z0 + (l.d - 1) * l.r }
  const T = { u1: Uint8Array, u2: Uint16Array }; for (const k in m.arrays) { const [t, n] = m.arrays[k], A = T[t]; m[k] = new A(b.slice(o, o += n * A.BYTES_PER_ELEMENT).buffer) }
  if (m.chart) { m.chart.rows = m.chart.h; m.chart.h = grid(m.chart.w, m.chart.rows) } // soundings of the whole coast, north up
  delete m.bin; GEO = m
}
