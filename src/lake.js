// The lake, the ocean and the Amazon: shape, depth and named places. Pure data, shared by terrain, map, sonar and fish.
// The lake is Lake Norman, NC and the ocean runs from Dana Point Harbor to Catalina and San Clemente Island, both read from
// real map data (geo.js). The Amazon is made up here.
import { SEA, AMZ } from './place.js'
import { fbm, noise, clamp, smooth, lerp } from './util.js'
import { GEO, ROCK, WOOD } from './geo.js'
export const REAL = !AMZ
export const SIZE = REAL ? GEO.size : 800, X0 = REAL ? GEO.x0 : -400, Z0 = REAL ? GEO.z0 : -400, N = 512, CELL = SIZE / N
const A = REAL ? GEO.at : {}
// ---- bait shops. Each is built in its own frame, with the dock running from z 262 on the beach to its head at z 226.
// Here (x, z) is where the dock head stands and ry how far the whole thing is turned.
export const SHOPS = SEA ? [{ id: 'shop', name: "Sully's Dana Wharf", x: -262, z: 30, ry: .12 }, { id: 'avalon', name: "Sully's Avalon", x: 4503, z: -912, ry: 2.09 }]
  : AMZ ? [{ id: 'shop', name: "Sully's River Camp", x: 0, z: 226, ry: 0 }] : [{ id: 'shop', name: "Sully's Bait & Tackle", x: -2827, z: -197, ry: -.7 }]
for (const s of SHOPS) { s.c = Math.cos(s.ry); s.s = Math.sin(s.ry); s.out = (x, z) => [s.x + x * s.c + (z - 226) * s.s, s.z - x * s.s + (z - 226) * s.c]; s.in = (x, z) => { const a = x - s.x, b = z - s.z; return [a * s.c - b * s.s, a * s.s + b * s.c + 226] } }
export const shopNear = (x, z) => SHOPS.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)
const shopSpot = (s, tip) => { const [x, z] = s.out(0, 246); return { id: s.id, name: s.name, x, z, r: 30, type: 'shop', tip, shop: s } }
// ---- places with fish-holding cover; radius is where the cover grows
const LAKE_SPOTS = () => [
  { id: 'reeds', name: 'Ramsey Creek Reeds', x: -3045, z: -238, r: 46, type: 'reeds', tip: 'Thick cattails in the cove behind Ramsey Creek Park. Bass and bluegill tuck in tight.' },
  { id: 'lily', name: 'Jetton Cove', x: -2560, z: 640, r: 52, type: 'lily', tip: 'Pads for days beside Jetton Park. Bring a frog.' },
  { id: 'timber', name: 'Lucky Creek Timber', x: 3320, z: -850, r: 55, type: 'timber', tip: 'Flooded logs and brush on the west side. Crappie country.' },
  { id: 'cabins', name: 'The Peninsula Docks', x: -1180, z: 150, r: 66, type: 'docks', tip: 'Skip a bait into the shade under the boat lifts.' },
  { id: 'eagle', name: 'Cowans Ford Riprap', x: 1640, z: -3255, r: 52, type: 'rock', tip: 'Dam rock falling into the old river channel. Spotted bass live here.' },
  { id: 'hump', name: 'Ramsey Creek Hump', x: -2330, z: -640, r: 38, type: 'weeds', tip: 'A weed-topped rise beside the creek channel. Perch school over it, and gar patrol the edge.' },
  { id: 'island', name: 'Mojo Island', x: A.mojo[0], z: A.mojo[1], r: 60, type: 'rock', tip: 'A sliver of an island in open water. Work the shoreline all the way around.' },
  { id: 'play', name: 'Playground Island', x: A.playground[0], z: A.playground[1], r: 78, type: 'rock', tip: 'Where the locals raft up. Spotted bass hold on the shoals around it.' },
  { id: 'hot', name: 'McGuire Hot Hole', x: 372, z: -3080, r: 58, type: 'rock', tip: 'Warm water from the power station pulls in shad, and hybrids and bass follow them.' },
  { id: 'deep', name: 'Cowans Ford Dam', x: 2150, z: -3120, r: 62, type: 'deep', tip: 'The deepest water in the lake, about 110 feet. Hybrid stripers up high, blue catfish down deep.' },
  shopSpot(SHOPS[0], 'Lures, live bait and gear, on the beach at Ramsey Creek Park.'),
]
const at = (k, dx = 0, dz = 0) => ({ x: A[k][0] + dx, z: A[k][1] + dz })
const SEA_SPOTS = () => [
  { id: 'jetty', name: 'Dana Point Breakwater', ...at('jetty', -70, -120), r: 62, type: 'jetty', tip: 'A mile of tumbled rock at the harbor mouth. Calico bass and sheephead hold tight to it.' },
  { id: 'reef', name: 'Headlands Kelp Reef', ...at('danahead', 20, -60), r: 92, type: 'reef', tip: 'Kelp and boulders under the Dana Point cliffs. Calico bass, sheephead and white seabass.' },
  { id: 'key', name: 'Doheny Beach', ...at('doheny', 60, -120), r: 95, type: 'flats', tip: 'Sand flats off the state beach. Halibut lie buried here, and leopard sharks cruise over them.' },
  { id: 'bank', name: '14 Mile Bank', sub: 'Lasuen Knoll', ...at('lasuen'), r: 92, type: 'bank', tip: 'Lasuen Knoll climbs to within about 450 ft of the surface. Makos and great whites circle it, and rockfish cover the bottom.' },
  { id: 'weed', name: 'Avalon Bank Paddies', sub: 'Avalon Knoll', ...at('avalonbank'), r: 72, type: 'weedline', tip: 'Drifting kelp over a 1,400 ft knoll. Dorado hide under it, and yellowtail patrol outside.' },
  { id: 'wreck', name: 'Wreck of the Valiant', ...at('valiant'), r: 44, type: 'wreck', tip: 'A 162 ft yacht that burned and sank in Descanso Bay in 1930. Giant sea bass and sheephead live around it.' },
  { id: 'drop', name: 'The Slide', ...at('slide'), r: 84, type: 'drop', tip: 'The shelf off the east end of Catalina drops away here. Yellowtail, tuna and marlin.' },
  { id: 'farns', name: 'Farnsworth Bank', ...at('farnsworth'), r: 70, type: 'reef', tip: 'Pinnacles covered in purple hydrocoral, off the back side of Catalina.' },
  { id: 'canyon', name: 'Catalina Escarpment', ...at('escarp'), r: 92, type: 'canyon', tip: 'The wall behind Catalina, falling to 4,000 ft. Striped marlin and giant bluefin.' },
  { id: 'trench', name: 'Santa Catalina Basin', ...at('catbasin'), r: 120, type: 'trench', tip: 'Almost 3,900 ft between the two islands, and black at the bottom. Send a sinker down for giant squid.' },
  { id: 'pedro', name: 'San Pedro Basin', ...at('sanpedro', -500, -160), r: 96, type: 'trench', tip: 'Close to 2,900 ft in the channel north of Catalina. Giant squid country.' },
  { id: 'crespi', name: 'Crespi Knoll', ...at('crespi'), r: 80, type: 'drop', tip: 'A lonely hill on the floor of the Gulf of Santa Catalina. Tuna stack over it.' },
  { id: 'emery', name: 'Emery Knoll', ...at('emery'), r: 84, type: 'canyon', tip: 'A round knoll halfway to San Clemente Island. Swordfish at depth.' },
  { id: 'trough', name: 'San Diego Trough', ...at('sdtrough'), r: 110, type: 'trench', tip: 'More than 3,300 ft of dark water. Squid and sixgill sharks.' },
  { id: 'thirty', name: 'Thirtymile Bank', ...at('thirty'), r: 90, type: 'bank', tip: 'A long ridge above the San Diego Trough. Sharks work the rim.' },
  { id: 'cove', name: 'Pyramid Cove', ...at('pyramidcove', -500, -80), r: 100, type: 'flats', tip: 'The sheltered south end of San Clemente Island. Clear sand and seagrass, with halibut and leopard sharks.' },
  { id: 'head', name: 'Pyramid Head', x: 3440, z: -5130, r: 84, type: 'reef', tip: 'The southeast tip of San Clemente Island. Kelp, rock and big yellowtail.' },
  shopSpot(SHOPS[0], 'Bait, big rods and a place to sell the catch.'), shopSpot(SHOPS[1], 'The same bait and gear, on the waterfront in Avalon.'),
]
const RIVER_SPOTS = [
  { id: 'deep', name: 'Catfish Deep', x: -92, z: 70, r: 48, type: 'deep', tip: 'Ninety feet of dark water. Tie on a sinker and send a piranha chunk to the bottom.' },
  { id: 'sand', name: 'White Sand Bend', x: 110, z: 62, r: 58, type: 'sand', tip: 'Fast water around a sandbar. Payara hold where it drops off.' },
  { id: 'flooded', name: 'The Flooded Forest', x: 285, z: 98, r: 58, type: 'flooded', tip: 'Drive in between the trees. Tambaqui wait for falling fruit, arowana for bugs.' },
  { id: 'village', name: 'Stilt Village', x: 207, z: -112, r: 46, type: 'docks', tip: 'Peacock bass hang in the shade under the houses.' },
  { id: 'lagoon', name: 'Giant Lily Lagoon', x: -30, z: -135, r: 48, type: 'lily', tip: 'Arapaima roll among the pads. The River King lives here.' },
  { id: 'pool', name: 'Piranha Pool', x: 165, z: -325, r: 38, type: 'pool', tip: 'Keep your hands in the boat. Something electric lives here too.' },
  { id: 'fallen', name: 'Fallen Giant', x: -205, z: -172, r: 42, type: 'timber', tip: 'A whole tree went in. Now the peacock bass own it.' },
  { id: 'shop', name: "Sully's River Camp", x: 0, z: 252, r: 26, type: 'shop', shop: SHOPS[0], tip: 'Beef, fruit, big rods and a cold drink.' },
]

export const SPOTS = SEA ? SEA_SPOTS() : AMZ ? RIVER_SPOTS : LAKE_SPOTS()
export const SPOT = Object.fromEntries(SPOTS.map(s => [s.id, s]))
export const FOREST = { x: 285, z: 104, r: 62 }
export const NOWAKE = AMZ ? [{ x: 0, z: 222, r: 40 }, { x: 204, z: -112, r: 46 }] : [...SHOPS.map(s => { const [x, z] = s.out(0, 222); return { x, z, r: 46 } }), ...(SEA ? [] : [{ x: SPOT.cabins.x, z: SPOT.cabins.z, r: 66 }])]
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h) }
const segD = (x, z, [a, b, c, d]) => { const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) }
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

// ---- real places: layers of measured heights, the fine ones laid over the coarse one
const L = REAL ? GEO.layers : [], SEAM = 36
// smooth (quadratic B-spline) sampling, so 3 to 6 metre data gives rounded ground
function spline(l, a, x, z) {
  const u = clamp((x - l.x0) / l.r, 0, l.w - 1.001), v = clamp((z - l.z0) / l.r, 0, l.d - 1.001), i = Math.min(l.w - 2, Math.max(1, Math.round(u))), j = Math.min(l.d - 2, Math.max(1, Math.round(v))), f = u - i, g = v - j
  const a0 = .5 * (.5 - f) ** 2, a1 = .75 - f * f, a2 = .5 * (.5 + f) ** 2, b0 = .5 * (.5 - g) ** 2, b1 = .75 - g * g, b2 = .5 * (.5 + g) ** 2, w = l.w, k = j * w + i, p = k - w, q = k + w
  return b0 * (a[p - 1] * a0 + a[p] * a1 + a[p + 1] * a2) + b1 * (a[k - 1] * a0 + a[k] * a1 + a[k + 1] * a2) + b2 * (a[q - 1] * a0 + a[q] * a1 + a[q + 1] * a2)
}
const layered = (key, x, z) => { let v = spline(L[0], L[0][key], x, z); for (let i = 1; i < L.length; i++) { const l = L[i], e = Math.min(x - l.x0, l.x1 - x, z - l.z0, l.z1 - z); if (e > 0) { const w = spline(l, l[key], x, z); return e < SEAM ? lerp(v, w, e / SEAM) : w } } return v }
const SOFT = SEA || AMZ ? [] : [[SPOT.lily, 2.3], [SPOT.reeds, 1.7], [SPOT.timber, 3.2]]
function realH(x, z) {
  let h = layered('h', x, z); const m = Math.abs(h)
  if (m < 400) h += fbm(x * .06, z * .06, 3) * Math.min(m * .16, h > 0 ? .8 : .55) + noise(x * .37, z * .37) * Math.min(m * .05, .09)
  if (h < 0) { for (const [s, d] of SOFT) { const k = Math.hypot(x - s.x, z - s.z) / s.r; if (k < 1.7) h = Math.max(h, lerp(-d + fbm(x * .05, z * .05, 3) * 1.2, h, smooth(1, 1.7, k))) } if (!SEA) { const q = Math.hypot(x - SPOT.hump.x, z - SPOT.hump.z); if (q < 60) h += (-h - 2.1) * smooth(58, 6, q) } }
  // a tidy beach and enough water for the dock at each shop
  for (const s of SHOPS) { const a = x - s.x, b = z - s.z; if (a * a + b * b > 7600) continue; const [lx, lz] = s.in(x, z), k = smooth(50, 24, Math.hypot(lx / 1.3, lz - 254)); if (k <= 0) continue; const t = lz - 252; h = lerp(h, t < 0 ? -7 * (1 - Math.exp(t / 52)) - .02 : 1.25 * (1 - Math.exp(-t / 8)) + .02, k) }
  return h
}
export const H = new Float32Array(REAL ? 0 : (N + 1) * (N + 1))
if (!REAL) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = riverH((i / N - .5) * SIZE, (j / N - .5) * SIZE)
function gridH(x, z) {
  const u = clamp((x / SIZE + .5) * N, 0, N - .001), v = clamp((z / SIZE + .5) * N, 0, N - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (N + 1) + i
  return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + N + 1] * (1 - f) + H[k + N + 2] * f) * g
}
export const height = REAL ? realH : gridH
// private docks on the Amazon: walk east until we hit the bank
export const CABINS = (AMZ ? [-140, -112, -84] : []).map(z => { let x = 185; while (height(x, z) < 0 && x < 330) x += .5; return [x, z] })
export const depth = (x, z) => Math.max(0, -height(x, z))
// distance to shore in metres (chamfer transform), negative on land
function chamfer(H, W, D, cell) {
  const d = new Float32Array(W * D), q = 1.414
  const run = inv => { const a = new Float32Array(W * D); for (let i = 0; i < a.length; i++) a[i] = (H[i] < 0) !== inv ? 1e4 : 0
    for (let j = 1; j < D; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; let v = a[k]; if (!v) continue; v = Math.min(v, a[k - 1] + 1, a[k - W] + 1, a[k - W - 1] + q, a[k - W + 1] + q); a[k] = v }
    for (let j = D - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) { const k = j * W + i; let v = a[k]; if (!v) continue; v = Math.min(v, a[k + 1] + 1, a[k + W] + 1, a[k + W + 1] + q, a[k + W - 1] + q); a[k] = v } return a }
  const a = run(false), b = run(true); for (let i = 0; i < d.length; i++) d[i] = (a[i] - b[i]) * cell
  return d
}
export const SHORE = REAL ? null : chamfer(H, N + 1, N + 1, CELL); for (const l of L) l.s = chamfer(l.h, l.w, l.d, l.r)
export function shore(x, z) { if (REAL) return layered('s', x, z); const i = clamp(Math.round((x / SIZE + .5) * N), 0, N), j = clamp(Math.round((z / SIZE + .5) * N), 0, N); return SHORE[j * (N + 1) + i] }
// what the ground is covered with (codes in geo.js)
export function cover(x, z) { if (!REAL) return WOOD; for (let i = L.length - 1; i >= 0; i--) { const l = L[i]; if (x < l.x0 || x > l.x1 || z < l.z0 || z > l.z1) continue; return l.c[Math.min(l.cd - 1, Math.round((z - l.z0) / l.r / 2)) * l.cw + Math.min(l.cw - 1, Math.round((x - l.x0) / l.r / 2))] } return ROCK }
export function spotAt(x, z) { let b = null, m = 1e9; for (const s of SPOTS) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.r * 1.25 && d < m) { m = d; b = s } } return b }
// ---- the chart: where a game position really is. Dana Point, Avalon and Pyramid Cove are true size; the open sea between them is drawn in.
// off Dana Point the true-size water ends sooner on the seaward side: metres south of `h` count `q` times over (see places.py)
const reach = (dx, dz, h = 0, q = 0) => Math.hypot(dx, dz + Math.min(0, dz + h) * q)
export function real(x, z) {
  const S = GEO.sites, k = GEO.shrink, X = -x; let e = S[0][0] + X * k, n = S[0][1] + z * k; const e0 = e, n0 = n
  for (const [a, b, sx, sz, r0, r1, h, q] of S) { const u = -sx, f = 1 - smooth(r0, r1, reach(X - u, z - sz, h, q)); e += f * (a + X - u - e0); n += f * (b + z - sz - n0) } return [e, n]
}
export function unreal(e, n) {
  const S = GEO.sites, k = GEO.shrink; for (const [a, b, sx, sz, r0, , h, q] of S) if (reach(e - a, n - b, h, q) < r0) return [sx - (e - a), sz + n - b]
  let x = -(e - S[0][0]) / k, z = (n - S[0][1]) / k; for (let i = 0; i < 60; i++) { const [E, M] = real(x, z), [a, c] = real(x + 1, z), [b, d] = real(x, z + 1), A1 = a - E, B1 = b - E, C1 = c - M, D1 = d - M, q = A1 * D1 - B1 * C1, u = e - E, v = n - M; let dx = (u * D1 - v * B1) / q, dz = (v * A1 - u * C1) / q; const m = Math.min(1, 60 / (Math.hypot(dx, dz) || 1)); x += dx * m; z += dz * m; if (Math.hypot(u, v) < 5) break } return [x, z]
}
