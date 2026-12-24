// The lake itself: shape, depth and named places. Pure data, shared by terrain, map, sonar and fish.
import { fbm, noise, clamp, smooth, lerp } from './util.js'
export const SIZE = 800, N = 512, CELL = SIZE / N
const water = [[0, 60, 150], [20, -90, 135], [-120, -20, 105], [140, 40, 110], [150, -120, 85], [-150, -165, 70], [-215, 40, 62], [215, 130, 58], [0, 205, 75], [-95, 170, 62], [55, -225, 58]]
const islands = [[62, -28, 30, 1], [-62, -108, 15, 1], [128, -205, 12, 1]]
const HUMP = [-55, 58, 34]
// places with fish-holding cover; radius is where the cover grows
export const SPOTS = [
  { id: 'reeds', name: 'Heron Reeds', x: -232, z: 52, r: 58, type: 'reeds', tip: 'Thick cattails. Bass and bluegill tuck in tight.' },
  { id: 'lily', name: 'Lily Cove', x: 228, z: 140, r: 52, type: 'lily', tip: 'Pads for days. Bring a frog.' },
  { id: 'timber', name: 'Old Timber', x: -165, z: -195, r: 55, type: 'timber', tip: 'Sunken logs and brush. Crappie country.' },
  { id: 'cabins', name: 'Cabin Docks', x: 216, z: -18, r: 62, type: 'docks', tip: 'Skip a bait into the shade under the boards.' },
  { id: 'eagle', name: 'Eagle Rock', x: 48, z: -262, r: 50, type: 'rock', tip: 'Boulders falling into deep water. Smallmouth and walleye.' },
  { id: 'hump', name: 'The Hump', x: -55, z: 58, r: 36, type: 'weeds', tip: 'A weed-topped rise in open water. Pike patrol the edge.' },
  { id: 'island', name: 'Pine Island', x: 62, z: -28, r: 52, type: 'rock', tip: 'Work the shoreline all the way around.' },
  { id: 'deep', name: 'The Deep Hole', x: 10, z: -130, r: 45, type: 'deep', tip: 'Forty feet of cold water. Trout high, catfish low.' },
  { id: 'shop', name: "Sully's Bait & Tackle", x: 0, z: 252, r: 26, type: 'shop', tip: 'Lures, live bait and gear.' },
]
export const NOWAKE = [{ x: 0, z: 222, r: 40 }, { x: 210, z: -14, r: 66 }]
export const DOCK = { x: 0, z: 244 }                 // where the boat ties up
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h) }
function rawH(x, z) {
  let d = 1e9
  for (const [a, b, r] of water) d = smin(d, Math.hypot(x - a, z - b) - r, 34)
  let s = -d + fbm(x * .013 + 5, z * .013, 4) * 40 + fbm(x * .06, z * .06 + 9, 3) * 7
  const sd = Math.hypot((x) / 1.3, z - 262); s = lerp(s, 238 + 14 - z, smooth(46, 18, sd)) // tidy beach at the shop
  for (const [a, b, r] of islands) s = Math.min(s, Math.hypot(x - a, z - b) - r + fbm(x * .05 + a, z * .05, 3) * 12)
  if (s > 0) { // underwater
    const steep = smooth(-.25, .5, noise(x * .012 - 3, z * .012 + 7)) + smooth(70, 20, Math.hypot(x - 48, z + 262)) * 1.4
    const flat = smooth(75, 30, Math.hypot(x + 232, z - 52)) + smooth(65, 25, Math.hypot(x - 228, z - 140)) + smooth(66, 30, Math.hypot(x + 165, z + 195)) * .6
    let D = 9.5 * (1 - Math.exp(-s / lerp(46, 13, clamp(steep)))) ; D *= lerp(1, .34, clamp(flat))
    D += 5 * smooth(70, 5, Math.hypot(x - 10, z + 130)) * smooth(10, 40, s)
    D -= 5.6 * smooth(HUMP[2], 4, Math.hypot(x - HUMP[0], z - HUMP[1]))
    D += fbm(x * .035, z * .035, 3) * 1.5 * smooth(6, 30, s) + fbm(x * .16, z * .16, 2) * .3 * smooth(2, 12, s)
    return -Math.max(D, Math.min(s * .13, .5)) - .02
  }
  const t = -s; const hill = fbm(x * .0075 + 40, z * .0075, 4)
  const gentle = smooth(60, 25, Math.hypot(x, z - 270))
  let h = 1.1 * (1 - Math.exp(-t / lerp(3.2, 9, gentle))) + Math.pow(Math.max(0, t - 6), 1.15) * lerp(.13, .03, gentle) * (.7 + hill * .9) + fbm(x * .07, z * .07, 3) * .7 * smooth(0, 14, t)
  h += smooth(300, 400, Math.max(Math.abs(x), Math.abs(z))) * 14
  return Math.max(h, .02 + t * .05)
}
export const H = new Float32Array((N + 1) * (N + 1))
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = rawH((i / N - .5) * SIZE, (j / N - .5) * SIZE)
export function height(x, z) {
  const u = clamp((x / SIZE + .5) * N, 0, N - .001), v = clamp((z / SIZE + .5) * N, 0, N - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (N + 1) + i
  return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + N + 1] * (1 - f) + H[k + N + 2] * f) * g
}
// private docks: walk east until we hit the bank
export const CABINS = [-62, -16, 34].map(z => { let x = 150; while (height(x, z) < 0 && x < 330) x += .5; return [x, z] })
export const depth = (x, z) => Math.max(0, -height(x, z))
// distance to shore in metres (chamfer transform), negative on land
export const SHORE = (() => {
  const W = N + 1, d = new Float32Array(W * W), q = 1.414
  const run = inv => { const a = new Float32Array(W * W); for (let i = 0; i < a.length; i++) a[i] = (H[i] < 0) !== inv ? 1e4 : 0
    for (let j = 1; j < W; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; a[k] = Math.min(a[k], a[k - 1] + 1, a[k - W] + 1, a[k - W - 1] + q, a[k - W + 1] + q) }
    for (let j = W - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) { const k = j * W + i; a[k] = Math.min(a[k], a[k + 1] + 1, a[k + W] + 1, a[k + W + 1] + q, a[k + W - 1] + q) } return a }
  const a = run(false), b = run(true); for (let i = 0; i < d.length; i++) d[i] = (a[i] - b[i]) * CELL
  return d
})()
export function shore(x, z) { const i = clamp(Math.round((x / SIZE + .5) * N), 0, N), j = clamp(Math.round((z / SIZE + .5) * N), 0, N); return SHORE[j * (N + 1) + i] }
export function spotAt(x, z) { let b = null, m = 1e9; for (const s of SPOTS) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.r * 1.25 && d < m) { m = d; b = s } } return b }
