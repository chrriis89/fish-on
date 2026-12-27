// The buildings and works you steer by, modelled one at a time: Cowans Ford Dam and the McGuire station on Lake Norman,
// the harbor lights, island bridge and tall ship at Dana Point, the Casino and pleasure pier in Avalon.
import * as THREE from 'three'
import { Kit, at, rbox, loft } from './build.js'
import { height } from './lake.js'
import { SEA } from './place.js'
import { lerp } from './util.js'
import { swell } from './sea.js'

// map buildings replaced by the models here: x, z, radius
export const SKIP = SEA ? [[4430, -500, 62]] : [[2330, -3400, 82], [1340, -3567, 20]]
const RED = 0xc22d1c, GREEN = 0x1f7a44, V2 = (x, y) => new THREE.Vector2(x, y)
export const BUOYS = SEA ? [[-560, -470, RED], [-480, -560, GREEN], [4030, -640, RED], [4150, -520, GREEN]] : [[-2700, -330, RED], [-2560, -300, GREEN], [-2360, -760, RED], [-1700, -1300, GREEN], [-900, -1700, RED], [200, -2200, GREEN], [1100, -2500, RED], [1900, -2300, GREEN], [2100, -900, RED], [1900, 900, GREEN], [1950, 2350, RED]]
const box = (k, m, w, h, d, c, M) => k.add(m, new THREE.BoxGeometry(w, h, d), c, M)

function dam(k, blocks) { // Cowans Ford: eleven gates between concrete piers, the powerhouse beside them, a road along the top
  const Z = -3372, X0 = 2090, X1 = 2470, N = 11, W = 14.2, C = 0xb9b4a8, D = 0x9a958a, x0 = 2120
  box(k, 'paint', X1 - X0, 16, 9, C, at((X0 + X1) / 2, -4.2, Z - 5)); box(k, 'paint', X1 - X0, .7, 11, D, at((X0 + X1) / 2, 4.1, Z - 5)); for (const s of [0, 10.6]) { box(k, 'paint', X1 - X0, 1, .3, C, at((X0 + X1) / 2, 4.9, Z + .3 - s)) }
  for (let i = 0; i <= N; i++) { const x = x0 + i * W; box(k, 'paint', 2.4, 17, 5, C, at(x, .5, Z + 1.2)); box(k, 'paint', 1.2, 5.2, 1.2, D, at(x, 11, Z - 1)); if (i < N) { const g = new THREE.CylinderGeometry(9, 9, W - 2.4, 20, 1, true, -1.0, .75).rotateZ(Math.PI / 2); k.add('paint', g, 0x5d6b70, at(x + W / 2, 1.5, Z - 7)); for (let q = 0; q < 4; q++) box(k, 'paint', W - 2.4, .22, .3, 0x46545a, at(x + W / 2, -1 + q * 1.15, Z + 1.0 + Math.sin(q * .5) * .35)) } }
  box(k, 'metal', N * W + 3, .8, 1.6, 0x7e868a, at(x0 + N * W / 2, 13.4, Z - 1)); box(k, 'paint', 5, 4, 4, 0xd9a72a, at(x0 + 4.4 * W, 15.6, Z - 1)) // gantry crane
  const px = x0 + N * W + 62; box(k, 'paint', 104, 15, 20, 0xc4bfb2, at(px, 7, Z - 15)); box(k, 'paint', 106, .8, 22, D, at(px, 14.8, Z - 15)); for (let i = 0; i < 9; i++) { box(k, 'gloss', 7.4, 7, .3, 0x2b3a42, at(px - 46 + i * 11.5, 8.2, Z - 4.9)); box(k, 'paint', 1.3, 13, .8, 0xaaa598, at(px - 40.2 + i * 11.5, 7, Z - 4.8)) }
  blocks.rect(X0 - 30, X1 + 30, Z - 30, Z + 3.8)
  for (let i = 0; i <= 26; i++) { const x = X0 - 8 + i * 15.4; k.rod('metal', [x, 4, Z - 9.8], [x, 10, Z - 9.8], .09, .06, 0x8d9294, 5); k.add('glow', new THREE.SphereGeometry(.16, 6, 5), 0xffdca0, at(x, 10, Z - 9.8)) }
  // the orange float line that keeps boats off the gates
  for (let i = 0; i <= 60; i++) { const t = i / 60, x = lerp(X0 - 20, X1 - 30, t), z = Z + 26 + Math.sin(t * 3.14) * 24; k.add('gloss', new THREE.CapsuleGeometry(.24, .9, 3, 8).rotateZ(1.57), 0xe8641a, at(x, .05, z, 0, Math.cos(t * 3.14) * -.2)) }
}
function mcguire(k, solid) { // two ice condenser containments with shallow domes, vent stacks between them
  for (const [x, z] of [[1312, -3576], [1372, -3562]]) { const y = height(x, z) - 1, r = 20.5, p = [V2(r, 0), V2(r, 38), V2(r + .5, 38.2), V2(r + .5, 39.4), V2(r - .2, 39.6)]; for (let i = 1; i <= 8; i++) { const a = i / 8 * 1.5708; p.push(V2(Math.max(.01, Math.cos(a) * (r - .2)), 39.6 + Math.sin(a) * 11)) } k.add('paint', new THREE.LatheGeometry(p, 48), 0xc9c4b7, at(x, y, z)); for (let i = 0; i < 12; i++) box(k, 'paint', .8, 37.4, .5, 0xb5b0a3, at(x + Math.cos(i * .5236) * r, y + 19, z + Math.sin(i * .5236) * r, 0, -i * .5236 + 1.57)); k.add('glow', new THREE.SphereGeometry(.4, 8, 6), 0xff3a1c, at(x, y + 51.2, z)); solid.add(x, z, 0, r, r) }
  k.rod('paint', [1342, height(1342, -3569), -3569], [1342, 66, -3569], 1.5, 1.2, 0xd8d3c6, 14); box(k, 'paint', 74, 24, 26, 0xbab3a4, at(1348, height(1348, -3596) + 11, -3598, 0, -.2))
  for (let i = 0; i < 7; i++) { // transmission towers marching off to the south
    const x = 1640 + i * 52, z = -3560 - i * 62, y = height(x, z), H = 40; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.rod('metal', [x + a * 3.4, y, z + b * 3.4], [x + a * .5, y + H, z + b * .5], .14, .10, 0x8f979b, 4); for (const q of [.62, .78, .94]) { k.rod('metal', [x - 8 * (1.2 - q * .5), y + H * q, z - 5 * (1.2 - q * .5)], [x + 8 * (1.2 - q * .5), y + H * q, z + 5 * (1.2 - q * .5)], .12, .12, 0x8f979b, 4) } }
}
const beacon = (k, x, z, c, h = 8) => { const y = Math.max(height(x, z), .8); k.add('paint', new THREE.CylinderGeometry(1.5, 1.7, 1.6, 16), 0xc8c2b4, at(x, y + .3, z)); k.rod('paint', [x, y, z], [x, y + h, z], .34, .26, 0xf2efe6, 12); for (const q of [.35, .7]) k.add('paint', new THREE.CylinderGeometry(.36, .36, h * .14, 14), c, at(x, y + h * q, z)); k.add('paint', new THREE.CylinderGeometry(.8, .8, .12, 14), 0x2a2c2e, at(x, y + h, z)); k.add('glow', new THREE.CylinderGeometry(.24, .24, .5, 12), c, at(x, y + h + .32, z)); k.add('paint', new THREE.ConeGeometry(.42, .36, 12), 0x2a2c2e, at(x, y + h + .75, z)); for (let i = 0; i < 6; i++) k.rod('paint', [x + Math.cos(i * 1.047) * .75, y + h, z + Math.sin(i * 1.047) * .75], [x + Math.cos(i * 1.047) * .75, y + h + .8, z + Math.sin(i * 1.047) * .75], .02, .02, 0x2a2c2e, 4) }

function tallShip() { // a two-masted topsail schooner like the ones at the Ocean Institute
  const k = new Kit(), L = 30, S = [], D = []; for (let i = 0; i <= 24; i++) { const t = i / 24, w = Math.max(.06, 3.4 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .86 + .10)), .6) * (1 - Math.pow(t, 8))), y1 = 2.3 + 1.5 * Math.pow(Math.abs(t - .45) * 1.8, 2), z = (t - .5) * L, r = []; for (let j = 0; j <= 14; j++) { const a = j / 14 * 2 - 1, e = Math.abs(a); r.push([Math.sign(a) * w * Math.pow(e, .4), lerp(-1.6 + 1.9 * Math.pow(Math.max(0, t - .75) / .25, 2), y1, Math.pow(e, 2)), z]) } S.push(r); D.push([[w * .95, y1 - .9, z], [0, y1 - .75, z], [-w * .95, y1 - .9, z]]) }
  k.add('gloss', loft(S, false, [0, 1, 0]), 0x1b1d20); k.add('wood', loft(D, false, [0, -30, 0]), 0xc9ac7c); for (const s of [-1, 1]) for (const [a, c] of [[.93, 0xc49a3c], [.80, 0xefe6d0]]) k.tube('paint', S.map(r => { const p = r[s > 0 ? 14 : 0], q = r[s > 0 ? 12 : 2]; return [lerp(q[0], p[0], a) * 1.012, lerp(q[1], p[1], a), p[2]] }), .12, c, 40, 5)
  for (const [z, w, d] of [[-8, 3, 4], [2, 2.4, 3]]) { box(k, 'wood', w, 1, d, 0xb98f5c, at(0, 2.2, z)); box(k, 'wood', w + .3, .12, d + .3, 0x8a6238, at(0, 2.75, z)) }
  k.rod('wood', [0, 3.4, 13.4], [0, 6.4, 22.5], .24, .10, 0xb0854e, 10)
  const m = [[5.2, 24, 1], [-4.2, 25, 0]]; for (const [z, H, sq] of m) { k.rod('wood', [0, 1, z], [0, H * .66, z - .4], .30, .24, 0xb0854e, 12); k.rod('wood', [0, H * .62, z - .3], [0, H, z - .6], .16, .07, 0xc79c62, 8); k.rod('wood', [0, 4, z - .5], [0, 3.8, z - 9.4], .14, .12, 0xb0854e, 8); k.rod('wood', [0, 14, z - .5], [0, 16.6, z - 6.6], .12, .10, 0xb0854e, 8); k.add('leather', new THREE.CapsuleGeometry(.30, 7.6, 4, 10).rotateX(1.571), 0xe6dbc0, at(0, 4.3, z - 5)); if (sq) for (const [y, w] of [[15.6, 6.4], [19.4, 4.8]]) { k.rod('wood', [-w, y, z + .4], [w, y, z + .4], .11, .11, 0xb0854e, 8); k.add('leather', new THREE.CapsuleGeometry(.2, w * 1.7, 3, 8).rotateZ(1.571), 0xe6dbc0, at(0, y + .22, z + .4)) } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.rod('rubber', [s * 3.0, 3, z - 1.6 + i * .7], [s * .1, H * .64, z - .3], .022, .016, 0x26221c, 4) }
  for (const [a, b] of [[[0, 24, 4.6], [0, 6.3, 22]], [[0, 15.8, 4.8], [0, 5, 18]], [[0, 24.6, -4.8], [0, 15.8, 4.8]], [[0, 25, -4.8], [0, 4.4, -14]]]) k.rod('rubber', a, b, .025, .025, 0x26221c, 4)
  return k.group()
}
function casino(k, blocks, solid) { // twelve storeys of white Art Deco drum: arcade, blind walls with murals, the ballroom's open loggia, a red tile roof
  const X = 4427, Z = -500, R = 26.5, W = 0xf3eee0, S = 0xddd5c2, y = Math.max(1.5, height(X, Z)), P = [[R + 2.2, -4], [R + 2.2, .6], [R, .7], [R, 13.4], [R + .7, 13.7], [R + .7, 14.6], [R - .8, 14.8], [R - .8, 24], [R + 1.4, 24.5], [R + 1.4, 25.6], [R - 5, 25.8]]
  k.add('paint', new THREE.LatheGeometry(P.map(p => V2(...p)), 72), W, at(X, y, Z)); k.add('paint', new THREE.CylinderGeometry(R - 5, R - 5, 8, 60, 1, true), 0xe8dfca, at(X, y + 29.5, Z)); k.add('paint', new THREE.CylinderGeometry(R + .6, R + 1.0, 1.4, 72), W, at(X, y + 33.8, Z)); k.add('roof', new THREE.ConeGeometry(R + 1.6, 5.6, 72), 0xff8a5a, at(X, y + 37.2, Z)); k.add('paint', new THREE.CylinderGeometry(3.6, 4.2, 3.2, 28), W, at(X, y + 40.4, Z)); k.add('roof', new THREE.ConeGeometry(4.4, 2, 28), 0xff8a5a, at(X, y + 43, Z)); k.rod('metal', [X, y + 43, Z], [X, y + 47, Z], .1, .06, 0xd8c890, 6)
  const ring = (n, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832; f(a, Math.sin(a), Math.cos(a), i) } }, arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); return new THREE.ShapeGeometry(s, 10) }, A = arch(3.2, 8.6), B = arch(2.7, 6.2)
  ring(32, (a, s, c) => k.add('gloss', A, 0x3a3630, at(X + s * (R + .05), y + 1, Z + c * (R + .05), 0, a))); ring(32, (a, s, c) => box(k, 'paint', .75, 12.6, .7, S, at(X + Math.sin(a + .098) * R, y + 7, Z + Math.cos(a + .098) * R, 0, a + .098)))
  ring(16, (a, s, c, i) => { if (i % 2) return; box(k, 'paint', 4, 5.6, .16, [0x2f8a96, 0x2a6f9c, 0x3a9a8a, 0x276a88][i / 2 % 4], at(X + s * (R - .72), y + 19.6, Z + c * (R - .72), 0, a)); box(k, 'paint', 2.4, 3.4, .2, 0xd9b25a, at(X + s * (R - .70), y + 19.2, Z + c * (R - .70), 0, a)) })
  ring(56, (a, s, c) => k.rod('paint', [X + s * (R + .4), y + 25.6, Z + c * (R + .4)], [X + s * (R + .4), y + 33.2, Z + c * (R + .4)], .34, .30, W, 8)); ring(28, (a, s, c) => k.add('glow', B, 0x6a3c12, at(X + s * (R - 4.92), y + 26, Z + c * (R - 4.92), 0, a))); ring(56, (a, s, c) => box(k, 'paint', 2.8, .3, .2, W, at(X + Math.sin(a + .056) * (R + .4), y + 26.9, Z + Math.cos(a + .056) * (R + .4), 0, a + .056)))
  k.add('metal', new THREE.TorusGeometry(R + 1.9, .1, 5, 72).rotateX(1.571), 0x2f7f76, at(X, y + 1.8, Z)); solid.add(X, Z, 0, R + 4, R + 4); blocks.add(X, Z, 0, R + 2, R + 2); blocks.add(X, Z, .785, R + 2, R + 2)
}

export function landmarks(scene, world, blocks) {
  const k = new Kit(), { solid } = world.land; let ship = null
  if (!SEA) { dam(k, blocks); mcguire(k, solid) } else {
    beacon(k, -345, -340, GREEN); beacon(k, -291, -73, RED); beacon(k, 4098, -912, RED, 6); beacon(k, 3516, -5108, 0xfff2cc, 5)
    { // the road over to the island
      const [x0, z0, x1, z1] = [402, 300, 374, 482], a = Math.atan2(x1 - x0, z1 - z0), l = Math.hypot(x1 - x0, z1 - z0) + 12, M = at((x0 + x1) / 2, 0, (z0 + z1) / 2, 0, a), p = m => M.clone().multiply(m); box(k, 'paint', 11, .8, l, 0xbdb7a9, p(at(0, 5.0, 0))); box(k, 'paint', 7.6, .06, l, 0x4a4946, p(at(0, 5.44, 0))); for (const s of [-1, 1]) { box(k, 'paint', .3, 1.1, l, 0xd9d3c4, p(at(s * 5.3, 5.9, 0))); for (let i = -4; i <= 4; i++) { const g = p(at(s * 4, .5, i * l / 9.5)); k.add('paint', new THREE.CylinderGeometry(.55, .6, 9, 12), 0xb1ab9d, g) } } for (let i = -4; i <= 4; i++) box(k, 'paint', 10.6, .8, 1.3, 0xb1ab9d, p(at(0, 4.3, i * l / 9.5))); for (let i = -4; i <= 4; i++) { const c = Math.cos(a), s = Math.sin(a), z = i * l / 9.5; for (const q of [-4, 4]) blocks.add((x0 + x1) / 2 + q * c + z * s, (z0 + z1) / 2 - q * s + z * c, a, .6, .6) }
    }
    casino(k, blocks, solid)
    { // Green Pleasure Pier: its fish market and booths stand near the outer end
      const G = 0x2f7f5e, T = 0xf2ede0, u = Math.atan2(-118, 140), M = at(4326, .6, -1012, 0, u), p = m => M.clone().multiply(m); for (const [z, w, d, h] of [[0, 6, 9, 3], [11, 4, 5, 2.7], [-13, 3.6, 4, 2.6], [22, 4.4, 5, 2.8]]) { box(k, 'paint', w, h, d, G, p(at(0, h / 2, z))); box(k, 'paint', w + .05, .3, d + .05, T, p(at(0, h - .3, z))); for (const s of [-1, 1]) { k.add('roof', new THREE.BoxGeometry(w * .62, .1, d + .8), 0xb9b4a8, p(at(s * w * .27, h + w * .13, z, 0, 0, -s * .5))); box(k, 'glow', .06, 1.1, d * .5, 0x6a3f16, p(at(s * (w / 2 + .02), 1.5, z))); box(k, 'paint', .05, 1.4, d * .5 + .3, T, p(at(s * (w / 2 + .005), 1.5, z))) } } for (let i = 0; i < 12; i++) k.add('glow', new THREE.SphereGeometry(.14, 8, 6), 0xffd690, p(at(i % 2 ? 1.4 : -1.4, 3.3, -30 + i * 6))) ; for (let i = 0; i < 12; i++) k.rod('paint', [i % 2 ? 1.4 : -1.4, 0, -30 + i * 6], [i % 2 ? 1.4 : -1.4, 3.2, -30 + i * 6], .05, .04, G, 6) }
    ship = tallShip(); ship.position.set(985, 0, 470); ship.rotation.y = 2.95; scene.add(ship); blocks.add(985, 470, 2.95, 3.6, 15.5)
  }
  for (const [x, z] of BUOYS) blocks.add(x, z, 0, .3, .3)
  const g = k.group(false); scene.add(g)
  return { update(t) { if (ship) { const w = swell(985, 470); ship.position.y = w.y * .4; ship.rotation.z = Math.sin(t * .6) * .012 } } }
}
