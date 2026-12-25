// Catching live bait: the sabiki rig, the mackerel that school around it, and a full string on the way up.
import * as THREE from 'three'
import { Kit, at } from './build.js'
import { clamp, lerp, damp, smooth } from './util.js'
import { fishGeo, fishMat, fishMesh } from './fish.js'
import { depth } from './lake.js'
import { seaY } from './sea.js'
import { sfx, haptic } from './audio.js'
import { TANK, TANKBAIT } from './species.js'
export const HOOKS = 6
const GAP = .235, TOP = .66, LEAD = -.86 // hook spacing on the leader, its top and its sinker, in metres from the middle
const hookY = i => TOP - .10 - i * GAP
// leader, six gold hooks dressed with pearl skin and red thread, and a lead at the bottom
export function sabikiRig(icon) {
  if (icon) return { g: stub() }
  const k = new Kit(); k.rod('leather', [0, TOP, 0], [0, LEAD, 0], .0016, .0016, 0xdfe9e6, 5); k.add('metal', new THREE.TorusGeometry(.010, .003, 6, 16), 0xd9ae4a, at(0, TOP + .010, 0))
  for (let i = 0; i < HOOKS; i++) {
    const s = i % 2 ? -1 : 1, y = hookY(i), x = s * .105; k.tube('leather', [[0, y + .035, 0], [s * .05, y + .022, 0], [x, y, 0]], .0012, 0xdfe9e6, 8, 4); k.add('gloss', new THREE.SphereGeometry(.0065, 10, 8), 0x2fe0a0, at(0, y + .035, 0)); k.add('gloss', new THREE.SphereGeometry(.0055, 10, 8), 0xd8321c, at(x, y, 0))
    k.tube('metal', [[x, y, 0], [x + s * .018, y - .020, 0], [x + s * .028, y - .038, 0], [x + s * .020, y - .050, 0], [x + s * .006, y - .046, 0], [x + s * .004, y - .036, 0]], .0020, 0xe6b43a, 18, 6)
    for (let j = 0; j < 7; j++) { const a = j * .9, q = .010 + (j % 3) * .004; k.tube('gloss', [[x, y, 0], [x + s * .020 + Math.cos(a) * q * .5, y - .020, Math.sin(a) * q], [x + s * .036 + Math.cos(a) * q, y - .052 - (j % 2) * .008, Math.sin(a) * q * 1.6]], .0022, [0xf4fbff, 0xbfe8f4, 0xffd9ea][j % 3], 6, 4) }
  }
  k.add('metal', new THREE.CapsuleGeometry(.021, .062, 6, 14), 0x8d939a, at(0, LEAD - .05, 0)); k.add('metal', new THREE.TorusGeometry(.007, .0022, 6, 12), 0xc9cdd1, at(0, LEAD + .012, 0)); return { g: k.group(false) }
}
// three hooks drawn big, for the button and the tackle box
function stub() {
  const k = new Kit(); k.rod('leather', [0, .16, 0], [0, -.15, 0], .003, .003, 0xe8f2ef, 6); k.add('metal', new THREE.CapsuleGeometry(.017, .04, 6, 14), 0x9aa0a6, at(0, -.17, 0))
  for (let i = 0; i < 3; i++) { const s = i % 2 ? -1 : 1, y = .125 - i * .085, x = s * .05; k.tube('leather', [[0, y + .02, 0], [x * .6, y + .012, 0], [x, y, 0]], .0026, 0xe8f2ef, 8, 5); k.add('gloss', new THREE.SphereGeometry(.0095, 12, 8), 0xe0402a, at(x, y, 0)); k.tube('metal', [[x, y, 0], [x + s * .022, y - .024, 0], [x + s * .034, y - .046, 0], [x + s * .022, y - .062, 0], [x + s * .004, y - .054, 0], [x + s * .002, y - .040, 0]], .0040, 0xf0bd42, 18, 7); for (let j = 0; j < 6; j++) { const a = j * 1.05, q = .012; k.tube('gloss', [[x, y, 0], [x + s * .026 + Math.cos(a) * q * .6, y - .022, Math.sin(a) * q], [x + s * .046 + Math.cos(a) * q, y - .058, Math.sin(a) * q * 1.4]], .0040, [0xffffff, 0xa8dff2, 0xffc4dc][j % 3], 6, 5) } }
  return k.group(false)
}
const N = 44, O = new THREE.Object3D(), A = new THREE.Vector3()
export class Sabiki {
  constructor(F) {
    this.F = F; const g = fishGeo('mackerel', true).clone(), s = this.iS = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); s.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iS', s); this.im = new THREE.InstancedMesh(g, fishMat('mackerel', true), N); this.im.frustumCulled = false; this.im.visible = false; this.im.layers.set(1); F.scene.add(this.im)
    this.f = Array.from({ length: N }, (_, i) => ({ a: Math.random() * 6.283, r: .55 + Math.random() * 1.9, y: (Math.random() - .5) * 1.7, w: (.65 + Math.random() * .5) * (Math.random() < .12 ? -1 : 1), s: .27 + Math.random() * .07, ph: Math.random() * 9, k: i / N, p: new THREE.Vector3() })); this.on = Array(HOOKS).fill(null); this.near = 0
  }
  get n() { return this.on.filter(Boolean).length }
  get room() { return Math.max(0, TANK - (this.F.save.bait[TANKBAIT] || 0)) }
  // the rig just hit the water
  drop() { this.clear(); this.near = 0; this.jigT = 0; this.wait = 1.2; this.t = 0; this.sit = 0; this.told = 0; this.y = -.4; this.ry = 0; this.yaw = Math.random() * 6; this.kick = 0; const L = this.F.lure; this.im.visible = true; for (const f of this.f) { const a = f.a; f.p.set(L.x + Math.cos(a) * (6 + f.r * 2), -2.5 + f.y, L.z + Math.sin(a) * (6 + f.r * 2)) } }
  clear() { for (const m of this.on) if (m) m.parent?.remove(m); this.on.fill(null); this.im.visible = false }
  jig() { if (this.F.state !== 'water') return; this.jigT = 1.5; this.kick = 1; this.sit = 0; this.near = Math.min(1, this.near + .16); haptic(1) }
  // mackerel on hook i
  take(i) {
    const m = fishMesh('mackerel'), s = (.27 + Math.random() * .05) / .643, d = i % 2 ? -1 : 1; m.scale.setScalar(s); m.castShadow = false; m.userData.side = d; m.userData.s = s; this.F.lureG.add(m); this.on[i] = m; this.hang(m, i); this.sit = 0; this.F.dip = .6; sfx.nibble(); haptic(2); const n = this.n, L = this.F.lure; this.F.fx.rip.drop(L.x, L.z, .2, -.06)
    if (n === 1) this.F.ui.toast('Mackerel on! Keep jigging for more, or reel up.'); if (n === Math.min(HOOKS, this.room)) { this.F.ui.event(n === HOOKS ? 'Full string!' : 'Enough to fill the tank!'); this.F.ui.toast('Reel it up.') }
  }
  // nose at the hook, body streaming off to the side and shaking
  hang(m, i) { const d = m.userData.side, t = this.t + i * 1.9, r = d * (1.05 + Math.sin(t * 1.3) * .5), p = .35 + Math.sin(t * 2.1) * .28; m.rotation.set(p, r - Math.PI + Math.sin(t * 9) * .12, Math.sin(t * 6) * .25, 'YXZ'); A.set(0, 0, .31 * m.userData.s).applyEuler(m.rotation); m.position.set(d * .125, hookY(i) - .042, 0).sub(A) }
  water(dt, v) {
    const F = this.F, L = F.lure, bot = depth(L.x, L.z); this.t += dt; this.jigT = Math.max(0, this.jigT - dt); this.kick = Math.max(0, this.kick - dt * 1.7); F.spd = damp(F.spd, v, 5, dt)
    const d = F.dirToFoot(), dist = Math.hypot(L.x - F.foot.x, L.z - F.foot.z), up = v > .12, full = this.n >= Math.min(HOOKS, this.room), fishy = bot > 2.4, floor = -Math.max(1, Math.min(bot - 1.05, 6.5))
    if (up) { this.y = Math.min(-.35, this.y + v * lerp(1.15, .95, this.n / HOOKS) * dt); L.addScaledVector(d, v * dt * lerp(1, .25, clamp(-this.y / 4))) } else this.y = Math.max(floor, this.y - 1.9 * dt)
    L.y = this.y + Math.sin(this.kick * Math.PI) * .42; F.ly = L.y
    if (dist < 2 && this.y > -.9) { this.land(); return }
    if (!fishy) { if (!this.told) { this.told = 1; F.ui.toast('Mackerel want at least 8 ft of water. Cast somewhere deeper.') } } else {
      this.near = clamp(this.near + dt * (.13 + (this.jigT > 0 ? .10 : 0))); this.wait -= dt * (this.jigT > 0 ? 2.6 : .5) * smooth(.3, .9, this.near) * (up ? .35 : 1)
      if (this.wait <= 0 && !full && this.y < -1.1) { const free = this.on.map((m, i) => m ? -1 : i).filter(i => i >= 0); this.take(free[Math.random() * free.length | 0]); this.wait = 1.1 + Math.random() * 1.7 }
      // a string left hanging works itself loose
      if (this.n && !up) { this.sit += dt; if (this.sit > 13) { this.sit = 8; const i = this.on.findIndex(Boolean); F.lureG.remove(this.on[i]); this.on[i] = null; F.ui.toast('One shook loose. Reel them up before you lose more.'); sfx.lose() } }
      if (this.near > .55 && !this.said) { this.said = 1; F.ui.toast('A school is on your rig. Tap JIG to make them bite.') }
    }
    this.pose(dt)
  }
  land() { const n = this.n; this.clear(); this.F.toReady(); if (n) this.F.onBait(n); else this.F.ui.toast('No bait this time. Let it sink, then tap JIG to jerk it it.') }
  pose(dt) {
    const F = this.F, L = F.lure, sy = seaY(L.x, L.z), near = smooth(0, .9, this.near), im = this.im; this.on.forEach((m, i) => { if (m) { m.userData.bend.x += dt * 24; m.userData.bend.y = .10; this.hang(m, i) } })
    const bot = depth(L.x, L.z), shy = F.spd > 2.6 ? 1.5 : 1; let c = 0; for (const f of this.f) {
      f.a += f.w * dt * lerp(.5, 1.05, near); const r = (f.r * shy + (1 - near) * (5 + f.k * 5)) , ox = f.p.x, oy = f.p.y, oz = f.p.z; A.set(L.x + Math.cos(f.a) * r, clamp(L.y + f.y + Math.sin(f.a * 2.3 + f.ph) * .18, -bot + .2, -.3), L.z + Math.sin(f.a) * r * .85); f.p.lerp(A, 1 - Math.exp(-dt * lerp(1.4, 3, near)))
      if (this.near < .04 + f.k * .4) continue; const vx = f.p.x - ox, vz = f.p.z - oz, vy = f.p.y - oy; O.position.set(f.p.x, f.p.y + sy, f.p.z); if (vx * vx + vz * vz > 1e-8) f.h = Math.atan2(vx, vz); O.rotation.set(clamp(-vy / Math.max(.001, Math.hypot(vx, vz)) * .7, -.5, .5), f.h || 0, -.18 * Math.sign(f.w), 'YXZ'); O.scale.setScalar(f.s / .643); O.updateMatrix(); im.setMatrixAt(c, O.matrix); f.ph += dt * 13; this.iS.setXYZ(c, f.ph, .034, -.35 * Math.sign(f.w)); c++
    } im.count = c; im.instanceMatrix.needsUpdate = true; this.iS.needsUpdate = true
  }
}
