// Private docks, marina piers and the boats tied up at them. Built once as small models, then repeated wherever the map has one.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Kit, at, wbox, rbox, loft, mats } from './build.js'
import { height, SHOPS } from './lake.js'
import { GEO } from './geo.js'
import { patch } from './env.js'
import { rng, lerp, clamp } from './util.js'
import { SEA } from './place.js'

const Y = .52, tone = (R, a, b) => new THREE.Color().setHSL(.08 + R.range(-.02, .02), R.range(.05, .2), R.range(a, b))
const quad = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)

// a plain moulded hull: list of [z, half width, deck height, keel height]
function hull(k, st, c, deck = 0xe9e5da, n = 8) { const S = []; for (const [z, w, y1, y0] of st) { const r = []; for (let j = 0; j <= n; j++) { const a = j / n * 2 - 1, e = Math.abs(a); r.push([Math.sign(a) * w * Math.pow(e, .45), y0 + (y1 - y0) * Math.pow(e, 2.2), z]) } S.push(r) } k.add('gloss', loft(S, false, [0, .2, 0]), c); const D = st.map(([z, w, y1]) => [[w * .97, y1 - .04, z], [0, y1 + .02, z], [-w * .97, y1 - .04, z]]); k.add('gloss', loft(D, false, [0, -9, 0]), deck); const [z, w, y1, y0] = st[0]; k.add('gloss', new THREE.BoxGeometry(w * 1.7, y1 * .72, .06), c, at(0, y1 * .60, z + .02)) }
const BOATS = {
  sail: { L: 9.2, make(k, lo) {
    const st = []; for (let i = 0; i <= (lo ? 5 : 18); i++) { const t = i / (lo ? 5 : 18), w = 1.42 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .80 + .16)), .75) * (1 - Math.pow(t, 9)); st.push([(t - .46) * 9.2, Math.max(.02, w), .98 + .30 * Math.pow(Math.abs(t - .42) * 1.7, 2), -.5 + .75 * Math.pow(Math.max(0, t - .72) / .28, 2)]) } hull(k, st, 0xf4f3ee, 0xe6dfce, lo ? 4 : 12)
    k.add('gloss', lo ? new THREE.BoxGeometry(1.4, .5, 3.4) : rbox(1.4, .5, 3.4, .14, 3), 0xf4f3ee, at(0, 1.2, .2)); k.add('gloss', new THREE.BoxGeometry(1.43, .15, 2.3), 0x16222a, at(0, 1.26, .3)); k.rod('metal', [0, .9, .9], [0, 12.4, .9], .075, .05, 0xe6e8ea, lo ? 4 : 10); k.rod('metal', [0, 2.2, .9], [0, 2.1, -3.0], .05, .045, 0xe6e8ea, lo ? 4 : 8); k.add('leather', lo ? new THREE.BoxGeometry(.3, .3, 3.7) : new THREE.CapsuleGeometry(.17, 3.4, 4, 10).rotateX(1.571), 0x1f4e6e, at(0, 2.38, -1.05)); k.rod('metal', [-.8, 7.4, .9], [.8, 7.4, .9], .02, .02, 0xd0d3d6, 4)
    for (const p of lo ? [[0, 1.0, 4.9], [0, 1.05, -4.0]] : [[0, 1.0, 4.9], [0, 1.05, -4.0], [1.25, 1.0, .7], [-1.25, 1.0, .7]]) k.rod('metal', [0, 12.3, .9], p, lo ? .012 : .008, lo ? .012 : .008, 0xb9bdc2, 3)
    if (!lo) { k.add('leather', rbox(1.6, .36, 1.5, .1), 0x27506e, at(0, 1.0, -2.5)); for (const u of [-1, 1]) k.tube('metal', [[u * .18, 1.7, 4.6], [u * .95, 1.66, 2.6], [u * 1.36, 1.62, 0], [u * 1.1, 1.7, -3.6]], .014, 0xd8dbde, 16, 5) } } },
  cruiser: { L: 9.6, make(k, lo) {
    const n = lo ? 6 : 14, st = []; for (let i = 0; i <= n; i++) { const t = i / n; st.push([(t - .5) * 9.6, Math.max(.03, 1.6 * (1 - Math.pow(clamp((t - .45) / .55), 2.2))), 1.15 + .55 * t * t, -.45 + .9 * Math.pow(clamp((t - .6) / .4), 2)]) } hull(k, st, 0xf5f4f0, 0xeceae2, lo ? 4 : 10)
    k.add('gloss', lo ? new THREE.BoxGeometry(2.4, .85, 3.6) : rbox(2.4, .85, 3.6, .2, 3), 0xf5f4f0, at(0, 1.75, .3)); k.add('gloss', new THREE.BoxGeometry(2.44, .34, 3.1), 0x151d22, at(0, 1.9, .5)); k.add('gloss', lo ? new THREE.BoxGeometry(2.5, .1, 3.0) : rbox(2.5, .1, 3.0, .05), 0xf5f4f0, at(0, 2.95, -.1)); for (const [x, z] of [[-1.1, 1.2], [1.1, 1.2], [-1.1, -1.4], [1.1, -1.4]]) k.rod('metal', [x, 2.1, z], [x * .98, 2.95, z], .025, .025, 0xd8dbde, 4)
    k.rod('metal', [0, 3.0, -.8], [0, 4.6, -1.0], .02, .01, 0xe8e8e8, 4); k.rod('metal', [-1, 2.9, -1.2], [-2.6, 6.2, -2.4], .02, .01, 0xe8e8e8, 4); k.rod('metal', [1, 2.9, -1.2], [2.6, 6.2, -2.4], .02, .01, 0xe8e8e8, 4)
    if (!lo) { k.add('leather', rbox(1.9, .4, .6, .1), 0xd9d2c0, at(0, 1.3, -3.6)); for (const u of [-1, 1]) k.tube('metal', [[u * .25, 2.2, 4.4], [u * 1.0, 2.0, 2.9], [u * 1.5, 1.85, .8]], .018, 0xd8dbde, 12, 5) } } },
  bow: { L: 6.2, make(k, lo) {
    const n = lo ? 5 : 12, st = []; for (let i = 0; i <= n; i++) { const t = i / n; st.push([(t - .5) * 6.2, Math.max(.03, 1.15 * (1 - Math.pow(clamp((t - .45) / .55), 2.4))), .72 + .22 * t * t, -.3 + .65 * Math.pow(clamp((t - .6) / .4), 2)]) } hull(k, st, 0xf2f1ec, 0xd9d4c6, lo ? 4 : 10)
    k.add('gloss', new THREE.BoxGeometry(2.0, .2, 6.0), 0x1d3f5c, at(0, .5, -.25, 0, 0, 0)); k.add('gloss', new THREE.BoxGeometry(1.75, .42, .06), 0x1b2a30, at(0, 1.08, .55, -.5)); k.add('leather', new THREE.BoxGeometry(1.7, .4, .5), 0xe4ddcc, at(0, .92, -1.9)); k.add('leather', new THREE.BoxGeometry(.5, .5, .5), 0xe4ddcc, at(.5, .95, -.4)); k.add('leather', new THREE.BoxGeometry(.5, .5, .5), 0xe4ddcc, at(-.5, .95, -.4))
    for (const s of [-1, 1]) k.rod('metal', [s * 1.02, .8, -.3], [s * .8, 2.2, -.7], .03, .03, 0x23272c, 5); k.rod('metal', [-.8, 2.2, -.7], [.8, 2.2, -.7], .03, .03, 0x23272c, 5) } },
  toon: { L: 7.2, make(k, lo) { // pontoon boat
    for (const s of [-1, 1]) k.add('metal', lo ? new THREE.CylinderGeometry(.32, .32, 6.9, 6, 1).rotateX(1.571) : new THREE.CapsuleGeometry(.32, 6.3, 4, 14).rotateX(1.571), 0xc6cbd0, at(s * .85, .10, 0)); k.add('rubber', new THREE.BoxGeometry(2.55, .10, 6.8), 0x8b8478, at(0, .50, 0))
    for (const s of [-1, 1]) { k.add('gloss', new THREE.BoxGeometry(.05, .62, 5.6), 0xe9e6dc, at(s * 1.24, .90, -.1)); k.add('gloss', new THREE.BoxGeometry(.06, .16, 5.6), 0x7a2a22, at(s * 1.245, .92, -.1)); k.add('leather', new THREE.BoxGeometry(.6, .45, 2.2), 0xd8cfba, at(s * .88, .78, 1.6)); k.add('leather', new THREE.BoxGeometry(.6, .45, 1.6), 0xd8cfba, at(s * .88, .78, -1.9)) } k.add('gloss', new THREE.BoxGeometry(2.5, .62, .05), 0xe9e6dc, at(0, .9, 2.7)); k.add('gloss', new THREE.BoxGeometry(.7, .95, .5), 0xf1efe8, at(-.6, 1.0, -.1))
    k.add('leather', lo ? new THREE.BoxGeometry(2.4, .07, 2.7) : rbox(2.4, .08, 2.7, .04), 0x1f4e6e, at(0, 2.55, -.7)); for (const [x, z] of [[-1.15, .6], [1.15, .6], [-1.15, -2], [1.15, -2]]) k.rod('metal', [x, 1.1, z * .4 - .6], [x, 2.52, z], .022, .022, 0xd0d3d6, 4) } },
}
const lift = (k, x, z, lo) => { for (const [a, b] of [[-1.55, -2.2], [1.55, -2.2], [-1.55, 2.2], [1.55, 2.2]]) k.rod('metal', [x + a, -2.4, z + b], [x + a, 1.9, z + b], .06, .06, 0xaeb4b8, lo ? 4 : 8) }
const roof = (k, x, z, w, d, y, c, lo, R) => { // gabled dock roof on posts
  for (const a of [-1, 1]) for (const b of lo ? [-1, 1] : [-1, 0, 1]) k.rod('wood', [x + a * (w / 2 - .15), -2.4, z + b * (d / 2 - .3)], [x + a * (w / 2 - .15), y, z + b * (d / 2 - .3)], .10, .09, 0xb9a992, lo ? 4 : 8)
  const rh = w * .24, sl = Math.atan2(rh, w / 2), len = Math.hypot(rh, w / 2) + .45; for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(len, .09, d + .7), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getZ(i) * .42, p.getX(i) * -.42 * s); k.add('roof', g, c, at(x + s * (w / 4 + .2 * Math.cos(sl)), y + rh / 2 - .2 * Math.sin(sl) + .05, z, 0, 0, -s * sl)) }
  for (const s of [-1, 1]) { k.add('wood', lo ? new THREE.BoxGeometry(w, .22, .1) : wbox(w, .22, .1, .5), 0xe6dfcf, at(x, y - .05, z + s * (d / 2 - .1))); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, rh, 0], 3)); t.setIndex(s > 0 ? [0, 1, 2] : [0, 2, 1]); k.add('paint', t, 0xd9d2c2, at(x, y, z + s * (d / 2 - .1))) } }
const deck = (k, x, z, w, d, lo, R, across) => { if (lo) k.add('wood', new THREE.BoxGeometry(w, .22, d), tone(R, .6, .72), at(x, Y - .11, z)); else { const n = Math.round((across ? w : d) / .22); for (let i = 0; i < n; i++) k.add('wood', across ? wbox(.2, .045, d, .5, R()) : wbox(w, .045, .2, .5, R()), tone(R, .6, .84), across ? at(x - w / 2 + (i + .5) * w / n, Y - .022, z) : at(x, Y - .022, z - d / 2 + (i + .5) * d / n)); k.add('wood', wbox(w, .2, .08, .5), 0x8a7a66, at(x, Y - .15, z - d / 2 + .05)); k.add('wood', wbox(w, .2, .08, .5), 0x8a7a66, at(x, Y - .15, z + d / 2 - .05)); for (const s of [-1, 1]) k.add('wood', wbox(.08, .2, d, .5), 0x8a7a66, at(x + s * (w / 2 - .05), Y - .15, z)) }
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.rod('wood', [x + a * (w / 2 - .1), -2.8, z + b * (d / 2 - .15)], [x + a * (w / 2 - .1), Y + (lo ? .05 : .28), z + b * (d / 2 - .15)], .10, .09, 0xa99880, lo ? 4 : 8) }
const chairs = (k, x, z, c) => { for (const s of [-.6, .6]) { k.add('wood', new THREE.BoxGeometry(.58, .06, .6), c, at(x + s, Y + .36, z)); k.add('wood', new THREE.BoxGeometry(.58, .72, .06), c, at(x + s, Y + .68, z - .34, -.3)); for (const q of [-.27, .27]) k.add('wood', new THREE.BoxGeometry(.06, .55, .62), c, at(x + s + q, Y + .27, z)) } }
const umbrella = (k, x, z, c, lo) => { k.rod('metal', [x, Y, z], [x, Y + 2.3, z], .025, .02, 0xd8d8d4, 5); k.add('leather', new THREE.ConeGeometry(1.35, .55, lo ? 6 : 12), c, at(x, Y + 2.3, z)) }
// what stands at the end of a private dock; +z points out over the water
const HEADS = [
  (k, lo, R) => { deck(k, 0, 2, 4.6, 4, lo, R); chairs(k, -.9, 1.7, 0xf1ece0); umbrella(k, 1.2, 1.9, 0xb23a26, lo) },
  (k, lo, R) => { deck(k, 0, .8, 3.4, 1.6, lo, R); deck(k, -2.5, 4.6, 1.4, 8.6, lo, R); roof(k, 0, 5, 6.0, 8.6, 3.1, 0xb8b2a6, lo, R); lift(k, 0, 5.2, lo); boat(k, 'toon', lo, 0, .75, 5.2) },
  (k, lo, R) => { deck(k, 0, 1.6, 6.4, 3.2, lo, R); deck(k, -3.9, 4.4, 1.3, 8.2, lo, R); lift(k, -1.4, 6.2, lo); boat(k, 'bow', lo, -1.4, .7, 6.1); chairs(k, 1.6, 1.4, 0x2f7f86) },
  (k, lo, R) => { deck(k, 0, 1.1, 8, 2.2, lo, R, true); deck(k, 4.3, 4.6, 1.4, 8.2, lo, R); roof(k, 1.2, 5.4, 5.2, 7.6, 3.0, 0x8f8a84, lo, R); lift(k, 1.4, 5.4, lo); boat(k, 'bow', lo, 1.4, .8, 5.4); umbrella(k, -2.6, 1.1, 0x24557a, lo) },
]
const HB = [[[0, 2, 2.3, 2]], [[0, 5, 3, 4.6]], [[0, 1.6, 3.2, 1.6], [-2.6, 5, 2.2, 4]], [[0, 1.1, 4, 1.1], [1.6, 5.2, 3.4, 4]]]
function boat(k, id, lo, x, y, z) { const q = new Kit(); BOATS[id].make(q, lo); const M = at(x, y, z); for (const m in q.b) for (const g of q.b[m]) { g.applyMatrix4(M); (k.b[m] ||= []).push(g) } }
// near models keep their materials; far ones become one plain coloured mesh
const parts = k => { const L = mats(); return Object.keys(k.b).map(m => [mergeGeometries(k.b[m]), L[m]]) }
const flat = k => mergeGeometries(Object.values(k.b).flat())

export function moorings(land) {
  const { world, blocks } = land, R = rng(515), NEAR = SEA ? 74 : 110, far = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'mfar', v: `if(distance(cameraPosition.xz,instanceMatrix[3].xz)<${(NEAR - 5).toFixed(1)})transformed=vec3(0.);`, f: 'diffuseColor.rgb*=mix(1.,.55,smoothstep(.3,.0,vWP.y));' })
  const P = {}; const make = (id, f, o) => { const a = new Kit(), b = new Kit(); f(a, false, rng(9)); f(b, true, rng(9)); P[id] = [[flat(b), far, 1]]; world.scatter(id, parts(a), [], { range: NEAR, shadow: true, reflect: true, ...o }) }
  if (!SEA) { HEADS.forEach((f, i) => make('head' + i, f, { cap: 9 })) }
  for (const id in BOATS) make(id, (k, lo) => BOATS[id].make(k, lo), { cap: SEA ? 40 : 24 })
  const WHITE = new THREE.Color(1, 1, 1), tints = [0xffffff, 0xffffff, 0xfff8ea, 0xdfe8f0, 0xb8cbe0, 0xffe9d8].map(c => new THREE.Color(c)); const busy = land.world.keepClear || (() => false)
  const put = (id, it) => { const t = land.at(it.x, it.z); (t.in[id] ||= []).push(it) }
  // docks from the lake shore: a walkway as long as the shallows need, then one of the four ends
  for (const [x, z, a, l] of GEO.docks || []) { if (SHOPS.some(s => Math.hypot(s.x - x, s.z - z) < 55) || busy(x, z)) continue; const s = Math.sin(a), c = Math.cos(a), L = Math.max(4, l - 4), h = Math.floor(R() * 4), X = x + s * L, Z = z + c * L; land.at(x, z).w.push([x + s * L / 2, z + c * L / 2, a, L, 1.5, Y]); put('head' + h, { x: X, y: 0, z: Z, r: a, s: 1, c: R() < .5 ? WHITE : tints[2] }); blocks.add(x + s * L / 2, z + c * L / 2, a, .8, L / 2); for (const [u, v, hx, hz] of HB[h]) blocks.add(X + u * c + v * s, Z - u * s + v * c, a, hx, hz) }
  for (const [x, z, d, l, t] of GEO.boats || []) { if (SHOPS.some(s => Math.hypot(s.x - x, s.z - z) < 44) || busy(x, z)) continue; const id = t ? 'sail' : SEA ? (R() < .72 ? 'cruiser' : 'bow') : R() < .45 ? 'toon' : R() < .8 ? 'bow' : 'cruiser', a = d * Math.PI / 180, s = clamp(l / BOATS[id].L, .72, 1.35); put(id, { x, y: 0, z, r: a + R.range(-.03, .03), s, c: R.pick(tints) }); blocks.add(x, z, a, 1.3 * s, l / 2) }
  // marina piers as drawn on the map
  const seg = (q, w, y) => { for (let i = 0; i + 3 < q.length; i += 2) { const [a, b, c, d] = [q[i], q[i + 1], q[i + 2], q[i + 3]], l = Math.hypot(c - a, d - b); if (l < .4) continue; const x = (a + c) / 2, z = (b + d) / 2; if (SHOPS.some(s => Math.hypot(s.x - x, s.z - z) < 30) || busy(x, z)) continue; land.at(x, z).w.push([x, z, Math.atan2(c - a, d - b), l + w * .4, w, y]); blocks.add(x, z, Math.atan2(c - a, d - b), w / 2, l / 2) } }
  for (const q of GEO.piers || []) { let l = 0; for (let i = 0; i + 3 < q.length; i += 2) l += Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]); seg(q, l > 40 ? 2.4 : 1.7, .6) } for (const q of GEO.fingers || []) seg(q, 1, .56)
  for (const q of GEO.decks || []) { let x = 0, z = 0; const n = q.length / 2; for (let i = 0; i < q.length; i += 2) { x += q[i] / n; z += q[i + 1] / n } if (!busy(x, z) && !SHOPS.some(s => Math.hypot(s.x - x, s.z - z) < 30)) land.at(x, z).w.push(q) }
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), Qn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0)
  return { add(id, far, items) { P[id] = far; for (const it of items) put(id, it) }, tile(t) {
    for (const id in t.in) { const l = t.in[id]; for (const [g, mt, thin] of P[id]) { const m = new THREE.InstancedMesh(g, mt, l.length); l.forEach((o, i) => { m.setMatrixAt(i, M.compose(V.set(o.x, o.y, o.z), Qn.setFromAxisAngle(UP, o.r), S.set(o.s, o.sy || o.s, o.s))); m.setColorAt(i, o.c) }); m.userData.own = 0; if (thin) m.userData.all = l.length; m.computeBoundingSphere(); t.o.push(m); land.built.add(m) } if (!t.fed) world.addItems(id, l) }
    if (t.w.length) { const K = new Kit(), Rn = rng(t.i * 31 + t.j * 17 + 5); for (const s of t.w) { if (s.length !== 6 || !(s[5] < 1)) { const sh = new THREE.Shape(); for (let i = 0; i < s.length; i += 2) sh[i ? 'lineTo' : 'moveTo'](s[i], -s[i + 1]); const g = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false }).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .5, u.getY(i) * .5); K.add('wood', g, 0xc9bda8, at(0, .35, 0)); continue }
        const [x, z, a, l, w, y] = s, T = at(x, 0, z, 0, a), c = tone(Rn, .66, .8), g = new THREE.BoxGeometry(w, .24, l), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * .5, p.getZ(i) * .5 + p.getY(i)); K.add('wood', g, c, T.clone().multiply(at(0, y - .12, 0))); if (w > 1.2) for (let q = -l / 2 + .6; q < l / 2; q += 6.5) { const i = Rn() < .5 ? -1 : 1; K.add('wood', new THREE.BoxGeometry(.24, 3.6, .24), 0xa3937c, T.clone().multiply(at(i * (w / 2 + .1), y - .7, q))) } }
      const m = new THREE.Mesh(mergeGeometries(K.b.wood), mats().wood); m.receiveShadow = true; t.o.push(m); land.built.add(m) }
    t.fed = 1
  } }
}
