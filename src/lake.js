// The lake, the ocean and the Amazon: shape, depth and named places. Pure data, shared by terrain, map, sonar and fish.
import { SEA, AMZ } from './place.js'
import { fbm, noise, clamp, smooth, lerp } from './util.js'
export const SIZE = SEA ? 1200 : 800, N = 512, CELL = SIZE / N
const water = [[0, 60, 150], [20, -90, 135], [-120, -20, 105], [140, 40, 110], [150, -120, 85], [-150, -165, 70], [-215, 40, 62], [215, 130, 58], [0, 205, 75], [-95, 170, 62], [55, -225, 58]]
const islands = [[62, -28, 30, 1], [-62, -108, 15, 1], [128, -205, 12, 1]]
const HUMP = [-55, 58, 34]
// places with fish-holding cover; radius is where the cover grows
const LAKE_SPOTS = [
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
const SEA_SPOTS = [
  { id: 'jetty', name: 'Lighthouse Jetty', x: 88, z: 160, r: 40, type: 'jetty', tip: 'Tumbled rock and moving water. Snapper and barracuda hold tight to it.' },
  { id: 'key', name: 'Palm Key', x: -165, z: 35, r: 84, type: 'flats', tip: 'White sand and seagrass. Barracuda hunt here, and blacktip sharks cruise the edges.' },
  { id: 'reef', name: 'Coral Gardens', x: 185, z: -55, r: 74, type: 'reef', tip: 'Living coral in clear water. Snapper, grouper and barracuda.' },
  { id: 'wreck', name: 'Wreck of the Mary Gale', x: -45, z: -95, r: 40, type: 'wreck', tip: 'Big grouper live inside. Sharks know it too.' },
  { id: 'weed', name: 'The Weed Line', x: -230, z: -215, r: 66, type: 'weedline', tip: 'Mahi hide under the floating weed. Sailfish patrol outside it.' },
  { id: 'drop', name: 'The Drop-Off', x: 50, z: -225, r: 66, type: 'drop', tip: 'The floor falls away here. Tuna, mahi and sailfish.' },
  { id: 'canyon', name: 'Blue Canyon', x: -60, z: -400, r: 90, type: 'canyon', tip: 'Two hundred and fifty feet of blue. Marlin and giant tuna.' },
  { id: 'trench', name: 'Kraken Trench', x: -300, z: -400, r: 66, type: 'trench', tip: 'More than four hundred feet, and black at the bottom. Send a sinker down for giant squid.' },
  { id: 'bank', name: 'Shark Bank', x: 170, z: -345, r: 78, type: 'bank', tip: 'Hammerheads and great whites. Bring your biggest rod.' },
  { id: 'shop', name: "Sully's Harbor", x: 0, z: 252, r: 26, type: 'shop', tip: 'Bait, big rods and a place to sell the catch.' },
]
const RIVER_SPOTS = [
  { id: 'deep', name: 'Catfish Deep', x: -92, z: 70, r: 48, type: 'deep', tip: 'Ninety feet of dark water. Tie on a sinker and send a piranha chunk to the bottom.' },
  { id: 'sand', name: 'White Sand Bend', x: 110, z: 62, r: 58, type: 'sand', tip: 'Fast water around a sandbar. Payara hold where it drops off.' },
  { id: 'flooded', name: 'The Flooded Forest', x: 285, z: 98, r: 58, type: 'flooded', tip: 'Drive in between the trees. Tambaqui wait for falling fruit, arowana for bugs.' },
  { id: 'village', name: 'Stilt Village', x: 207, z: -112, r: 46, type: 'docks', tip: 'Peacock bass hang in the shade under the houses.' },
  { id: 'lagoon', name: 'Giant Lily Lagoon', x: -30, z: -135, r: 48, type: 'lily', tip: 'Arapaima roll among the pads. The River King lives here.' },
  { id: 'pool', name: 'Piranha Pool', x: 165, z: -325, r: 38, type: 'pool', tip: 'Keep your hands in the boat. Something electric lives here too.' },
  { id: 'fallen', name: 'Fallen Giant', x: -205, z: -172, r: 42, type: 'timber', tip: 'A whole tree went in. Now the peacock bass own it.' },
  { id: 'shop', name: "Sully's River Camp", x: 0, z: 252, r: 26, type: 'shop', tip: 'Beef, fruit, big rods and a cold drink.' },
]
export const SPOTS = SEA ? SEA_SPOTS : AMZ ? RIVER_SPOTS : LAKE_SPOTS
export const FOREST = { x: 285, z: 104, r: 62 }
export const NOWAKE = SEA ? [{ x: 0, z: 222, r: 46 }, { x: 185, z: -55, r: 52 }] : AMZ ? [{ x: 0, z: 222, r: 40 }, { x: 204, z: -112, r: 46 }] : [{ x: 0, z: 222, r: 40 }, { x: 210, z: -14, r: 66 }]
export const JETTY = [64, 262, 86, 166]
export const WRECK = { x: -45, z: -95, h: .7 }
export const DOCK = { x: 0, z: 244 }                 // where the boat ties up
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h) }
const segD = (x, z, [a, b, c, d]) => { const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) }
export const jettyD = (x, z) => segD(x, z, JETTY)
const keys = [[-165, 35, 46], [-262, 112, 24], [196, 44, 17], [-345, -40, 15]]
function seaH(x, z) {
  const X = Math.abs(x), rough = smooth(45, 120, X)
  let s = 252 - z + (fbm(x * .008 + 3, 1.7, 3) * 70 - 6) * rough + fbm(x * .05, z * .05, 3) * 7 * smooth(30, 80, X)
  s = Math.min(s, Math.hypot((x - 380) * .8, z - 205) - 105 + fbm(x * .02, z * .02, 3) * 40)
  for (const [a, b, r] of keys) s = Math.min(s, Math.hypot(x - a, (z - b) * 1.25) - r + fbm(x * .035 + a, z * .035, 3) * 16)
  const jd = jettyD(x, z) - 4.6 + noise(x * .2, z * .2) * .9; s = Math.min(s, jd)
  if (s > 0) {
    let D = 7 * (1 - Math.exp(-s / 52)) + 5 * smooth(60, 230, s)
    if (jd < 30) D = Math.max(D, 5 * (1 - Math.exp(-jd / 7)))
    D = lerp(D, 3.7 + fbm(x * .05, z * .05, 3) * 2.2, .92 * smooth(92, 42, Math.hypot(x - 185, z + 55)))
    const k = smooth(-150, -290, z + fbm(x * .01, z * .01, 3) * 80); D += k * 44 + 26 * smooth(120, 20, Math.hypot(x + 60, z + 400)) + 84 * smooth(92, 26, Math.hypot(x + 300, z + 400))
    D = lerp(D, 8 + fbm(x * .04, z * .04, 3) * 4, smooth(100, 26, Math.hypot(x - 170, z + 345)))
    D += fbm(x * .03, z * .03, 3) * 2 * smooth(8, 60, s) + fbm(x * .16, z * .16, 2) * .25 * smooth(2, 12, s)
    return -Math.max(D, Math.min(s * .08, .6)) - .02
  }
  const t = -s; let h = 1.25 * (1 - Math.exp(-t / 8)) + Math.pow(Math.max(0, t - 14), 1.1) * .06 * smooth(50, 130, X + Math.max(0, 250 - z)) + fbm(x * .06, z * .06, 3) * .8 * smooth(4, 20, t)
  if (z > 330) h += (z - 330) * .12
  return Math.max(h, .02 + t * .04)
}
// main channel, a loop through the jungle, and two creeks that lead off to hidden pools
const RUN = [[-440, 78], [-300, 35], [-190, -5], [-90, 70], [10, 120], [120, 85], [220, 10], [320, -40], [440, -62]], LOOP = [[-190, -5], [-235, -120], [-170, -230], [-40, -285], [90, -250], [170, -160], [205, -60], [220, 10]], CREEK = [[10, 120], [-10, 30], [-35, -40], [-30, -110]], CUT = [[90, -250], [150, -310]], GAP = [[262, -5], [272, 80]]
const way = (x, z, P, r) => { let d = 1e9; for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(x, z, [...P[i], ...P[i + 1]])); return d - r }
function riverH(x, z) {
  const n = fbm(x * .017 + 5, z * .017, 4), m = fbm(x * .06, z * .06 + 9, 3), c = (a, b, r) => Math.hypot(x - a, z - b) - r
  let d = way(x, z, RUN, 60) - n * 26; for (const [v, k] of [[c(-14, 190, 74) - n * 18, 22], [way(x, z, LOOP, 32) - n * 14, 16], [way(x, z, CREEK, 15) - n * 6, 12], [way(x, z, CUT, 14) - n * 5, 10], [way(x, z, GAP, 20) - n * 6, 12], [c(-30, -135, 48) - n * 16, 12], [c(165, -325, 36) - n * 12, 10], [c(FOREST.x, FOREST.z, FOREST.r) - n * 16, 14]]) d = smin(d, v, k)
  let s = -d + m * 4; s = Math.min(s, 380 - Math.abs(x) + m * 14 + n * 20)
  const sd = Math.hypot(x / 1.3, z - 262); s = lerp(s, 238 + 14 - z, smooth(46, 18, sd)); s = Math.min(s, c(110, 60, 14) + n * 10)
  if (s > 0) {
    const bar = smooth(52, 16, c(110, 60, 0)), wood = smooth(68, 44, c(FOREST.x, FOREST.z, 0)), pads = smooth(58, 34, c(-30, -135, 0))
    let D = 8 * (1 - Math.exp(-s / lerp(15, 30, bar))) + 5 * smooth(20, 56, s); D = lerp(D, Math.min(D, 1.9 + n * 1.6), wood); D = lerp(D, Math.min(D, 2.5 + n * 1.4), pads)
    D += 16 * smooth(56, 6, Math.hypot((x + 92) * .8, z - 70)) * smooth(6, 34, s) + 5 * smooth(30, 6, c(165, -325, 0)) + fbm(x * .035, z * .035, 3) * 1.6 * smooth(6, 30, s) * (1 - wood * .7) + fbm(x * .16, z * .16, 2) * .3 * smooth(2, 12, s)
    return -Math.max(D, Math.min(s * .13, .6)) - .02
  }
  const t = -s, camp = smooth(60, 25, Math.hypot(x, z - 270)), isle = smooth(40, 20, c(110, 60, 0)); let h = lerp(1.5, 1, isle) * (1 - Math.exp(-t / lerp(2.4, 9, Math.max(camp, isle)))) + Math.pow(Math.max(0, t - 8), 1.1) * .05 * (1 - camp) + fbm(x * .07, z * .07, 3) * .7 * smooth(0, 14, t) * (1 - isle)
  h += smooth(300, 400, Math.max(Math.abs(x), Math.abs(z))) * 8 * smooth(12, 50, t); return Math.max(h, .02 + t * .05)
}
function rawH(x, z) {
  if (SEA) return seaH(x, z); if (AMZ) return riverH(x, z)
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
export const CABINS = (SEA ? [] : AMZ ? [-140, -112, -84] : [-62, -16, 34]).map(z => { let x = AMZ ? 185 : 150; while (height(x, z) < 0 && x < 330) x += .5; return [x, z] })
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
