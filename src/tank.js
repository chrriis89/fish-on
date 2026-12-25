// The bait tank on the back deck: a clear-sided live well with fish that really swim in it,
// and the short scene where the angler kneels, lifts the lid and drops the new bait in.
import * as THREE from 'three'
import { Kit, at, rbox } from './build.js'
import { clamp, lerp, damp, smooth, wrapPi, data } from './util.js'
import { fishGeo, fishMesh } from './fish.js'
import { sfx, haptic } from './audio.js'
import { TK, TANK, TANKBAIT, BAITS } from './species.js'
const V = THREE.Vector3
// size and place on the boat. y is the deck, WL the water line
const X = -.53, Y = .515, Z = -2.38, W = .78, D = .48, H = .46, WL = Y + .375
const KNEEL = [X, Y + .425, Z + .66], UP = .225, FORE = .312 // hips, then arm lengths
const HINGE = [X - W / 2 + .02, Y + H + .012, Z]
const SIZE = { mackerel: [.185, .225], bluegill: [.135, .175] }
export class Tank {
  constructor({ boat, fx, save, cam }) {
    Object.assign(this, { boat, fx, save, cam }); this.g = new THREE.Group(); this.wet = new THREE.Group(); boat.g.add(this.g); boat.glass.add(this.wet); this.fish = []; this.t = 0; this.on = false; this.build(); this.sync()
  }
  get id() { return TANKBAIT }
  get n() { return this.id ? this.save.bait[this.id] || 0 : 0 }
  get room() { return Math.max(0, TANK - this.n) }
  build() {
    const k = new Kit(), white = 0xf3efe4, trim = 0x2a2d33, w = W / 2, d = D / 2
    k.add('gloss', rbox(W + .06, .07, D + .06, .025), white, at(X, Y + .035, Z)); k.add('gloss', rbox(W - .04, .012, D - .04, .004), 0x5fb4c4, at(X, Y + .075, Z))
    k.add('gloss', rbox(W, H - .05, .022, .008), 0xb4dfe6, at(X, Y + H / 2 + .02, Z + d - .012)) // pale back wall, so the fish stand out
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.add('gloss', rbox(.036, H - .04, .036, .012), white, at(X + a * (w - .012), Y + H / 2 + .02, Z + b * (d - .012)))
    for (const b of [-1, 1]) k.add('gloss', rbox(W + .03, .036, .036, .012), white, at(X, Y + H - .012, Z + b * (d - .008))); for (const a of [-1, 1]) k.add('gloss', rbox(.036, .036, D + .02, .012), white, at(X + a * (w - .008), Y + H - .012, Z))
    // pump line, valve and a drain in the corner
    k.tube('rubber', [[X + w + .05, Y + .04, Z + d - .06], [X + w + .055, Y + .24, Z + d - .06], [X + w + .03, Y + H + .015, Z + d - .06], [X + w - .05, Y + H - .01, Z + d - .06], [X + w - .055, WL - .05, Z + d - .06]], .013, trim, 26, 8); k.add('metal', new THREE.CylinderGeometry(.022, .022, .03, 14), 0xd2d5d8, at(X + w + .055, Y + .17, Z + d - .06)); k.add('gloss', rbox(.012, .02, .05, .005), 0xb3261a, at(X + w + .08, Y + .17, Z + d - .06))
    this.g.add(k.group())
    const l = new Kit(); l.add('gloss', rbox(W + .02, .026, D + .02, .011), white, at(w - .02, .010, 0)); l.add('rubber', rbox(W * .8, .006, D * .72, .003), 0x3a3e44, at(w - .02, .025, 0)); l.rod('metal', [.16, .026, .15], [.16, .066, .15], .007, .007, 0xd8dbde, 8); l.rod('metal', [.30, .026, .15], [.30, .066, .15], .007, .007, 0xd8dbde, 8); l.rod('metal', [.155, .066, .15], [.305, .066, .15], .009, .009, 0xd8dbde, 10)
    this.lid = new THREE.Group(); this.lid.add(l.group()); this.lid.position.set(...HINGE); this.g.add(this.lid)
    // clear walls and tinted water, drawn after everything solid
    const glass = (g, m) => { const o = new THREE.Mesh(g, m); this.wet.add(o); return o }, pane = new THREE.MeshStandardMaterial({ color: 0xcfeef2, transparent: true, opacity: .10, roughness: .04, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide })
    glass(new THREE.PlaneGeometry(W - .05, H - .08).rotateY(Math.PI), pane).position.set(X, Y + H / 2 + .02, Z - d + .004); for (const a of [-1, 1]) glass(new THREE.PlaneGeometry(D - .05, H - .08).rotateY(a * Math.PI / 2), pane).position.set(X + a * (w - .004), Y + H / 2 + .02, Z)
    const tint = new THREE.MeshBasicMaterial({ color: 0x1f9fb8, transparent: true, opacity: .27, depthWrite: false }); glass(new THREE.PlaneGeometry(W - .05, WL - Y - .08).rotateY(Math.PI), tint).position.set(X, (WL + Y + .08) / 2, Z - d + .012); for (const a of [-1, 1]) glass(new THREE.PlaneGeometry(D - .05, WL - Y - .08).rotateY(a * Math.PI / 2), tint).position.set(X + a * (w - .012), (WL + Y + .08) / 2, Z)
    const tg = new THREE.PlaneGeometry(W - .05, D - .05, 26, 16).rotateX(-Math.PI / 2); this.top = glass(tg, new THREE.MeshStandardMaterial({ color: 0x9fdbe2, transparent: true, opacity: .30, roughness: .06, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide })); this.top.position.set(X, WL, Z); this.rings = []
    this.bub = new THREE.InstancedMesh(new THREE.SphereGeometry(.0045, 7, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: .05, envMapIntensity: 2, depthWrite: false }), 34); this.bub.frustumCulled = false; this.wet.add(this.bub); this.b = Array.from({ length: 34 }, () => ({ u: Math.random(), x: Math.random(), z: Math.random(), s: .5 + Math.random() }))
  }
  // make the swimmers match the number of live bait on board
  sync() {
    const show = !!this.id && (this.save.lic || this.id === 'gill'); this.g.visible = this.wet.visible = show; if (!show) return; const sp = BAITS[this.id], want = this.on ? this.hold : this.n
    while (this.fish.length > want) { const f = this.fish.shift(); this.g.remove(f.m) } while (this.fish.length < want) this.fish.push(this.one(sp, true))
  }
  one(sp, inside) {
    const m = fishMesh(sp); m.layers.set(1); const L = lerp(...SIZE[sp], Math.random()); m.scale.setScalar(L / .643); m.castShadow = false; this.g.add(m); const i = this.idx = (this.idx || 0) + 1; if (!this.on) m.geometry = fishGeo(sp, true)
    const f = { m, sp, L, a: i * 2.4, sd: .75 + Math.random() * .5, r: .55 + (i * .37 % 1) * .45, y: (i * .618) % 1, st: inside ? 'swim' : 'held', v: new V(), k: inside ? 1 : 0, h: 0, ph: Math.random() * 9 }; if (inside) this.path(f, m.position); return f
  }
  path(f, out) { return out.set(X + Math.cos(f.a) * .262 * f.r + Math.sin(f.a * .37 + f.ph) * .03, Y + .125 + f.y * .20 + Math.sin(f.a * .9 + f.ph) * .018, Z + Math.sin(f.a) * .125 * f.r) }
  swim(dt) {
    const p = P1, q = P2; for (const f of this.fish) {
      const m = f.m, B = m.userData.bend; if (f.st === 'held') { B.x += dt * 26; B.y = .10 + Math.sin(this.t * 9 + f.ph) * .05; continue }
      if (f.st === 'fall') { f.v.y -= 7.5 * dt; m.position.addScaledVector(f.v, dt); m.rotation.x = damp(m.rotation.x, 1.35, 7, dt); m.rotation.z = damp(m.rotation.z, 0, 6, dt); B.x += dt * 30; B.y = .13; if (m.position.y < WL) { f.st = 'dive'; f.k = 0; f.v.y *= .45; this.plop(m.position) } continue }
      for (const g of this.fish) if (g !== f && Math.abs(g.y - f.y) < .4) { const d = wrapPi(f.a - g.a); if (Math.abs(d) < .8) f.a += Math.sign(d || 1) * dt * .5 * (1 - Math.abs(d)) } // keep a little room between them
      f.a += dt * f.sd * (f.st === 'dive' ? 1.7 : 1) * .95; this.path(f, p)
      if (f.st === 'dive') { f.k = Math.min(1, f.k + dt / .9); f.v.multiplyScalar(Math.exp(-dt * 5)); m.position.addScaledVector(f.v, dt); m.position.lerp(p, f.k * f.k * .14 + dt * 2); m.position.y = Math.max(m.position.y, Y + .12); if (f.k >= 1) f.st = 'swim' } else m.position.lerp(p, 1 - Math.exp(-7 * dt))
      const a0 = f.a; f.a += .12; this.path(f, q); f.a = a0; const h = Math.atan2(q.x - p.x, q.z - p.z); f.h += Math.atan2(Math.sin(h - f.h), Math.cos(h - f.h)) * Math.min(1, dt * 7); m.rotation.set(damp(m.rotation.x, clamp((p.y - q.y) * 3, -.3, .3), 4, dt), f.h, 0, 'YXZ'); B.x += dt * (9 + f.sd * 5); B.y = damp(B.y, .045, 3, dt); B.z = .35
    }
  }
  plop(p) { this.rings.push({ x: p.x - X, z: p.z - Z, t: 0 }); sfx.plop(.8); haptic(1); const o = this.boat.local(p.x, WL + .01, p.z); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, v = .15 + Math.random() * .5; this.fx.emit(o.x, o.y, o.z, Math.cos(a) * v, .9 + Math.random() * 1.5, Math.sin(a) * v, .003 + Math.random() * .006, .45 + Math.random() * .3, .9, 1.4) } }
  water(dt) {
    const p = this.top.geometry.attributes.position; for (const r of this.rings) r.t += dt; this.rings = this.rings.filter(r => r.t < 1.6)
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = Math.sin(x * 26 + this.t * 3.1) * .0016 + Math.sin(z * 31 - this.t * 2.3) * .0014; for (const r of this.rings) { const d = Math.hypot(x - r.x, z - r.z); y += Math.sin((d - r.t * .5) * 62) * .011 * Math.exp(-Math.abs(d - r.t * .42) * 11) * (1 - r.t / 1.6) } p.setY(i, y) } p.needsUpdate = true; this.top.geometry.computeVertexNormals()
    const M = M1; this.b.forEach((b, i) => { b.u += dt * (.55 + b.s * .25); if (b.u > 1) { b.u = 0; b.x = Math.random(); b.z = Math.random() } const y = lerp(Y + .09, WL - .004, b.u); M.makeScale(b.s, b.s, b.s).setPosition(X + W / 2 - .07 - b.x * .05 + Math.sin(b.u * 14 + i) * .007, y, Z + D / 2 - .10 + b.z * .04); this.bub.setMatrixAt(i, M) }); this.bub.instanceMatrix.needsUpdate = true
  }
  update(dt) { // every frame: cheap when nobody is close enough to see it
    this.t += dt; if (!this.g.visible && !this.on) { if (this.id && (this.save.lic || this.id === 'gill')) this.sync(); return } if (!this.on && this.fish.length !== this.n) this.sync(); if (!this.on && this.cam.position.distanceTo(this.boat.pos) > 22) return; this.swim(dt); this.water(dt)
  }
  // ---- the scene
  async load(people) { if (this.body || this.loading) return this.loading; return this.loading = data('./data/angler.json').then(d => { const mk = q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.setIndex(q.i); return g }
    const add = (g, flip) => { const m = new THREE.Mesh(g, this.boat.skin); m.castShadow = m.receiveShadow = true; this.man.add(m); return m }; this.man = new THREE.Group(); this.man.visible = false; this.boat.g.add(this.man); this.body = add(mk(d.body)); const u = mk(d.upper), f = mk(d.fore), fm = f.clone(); { for (const k of ['position', 'normal']) { const a = fm.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)) } fm.index = fm.index.clone(); const I = fm.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t } }
    this.arms = { L: [add(u), add(f)], R: [add(u), add(fm)] }; const k = new Kit(); k.rod('leather', [0, 0, 0], [0, -1, 0], .0011, .0011, 0xe8f0ee, 5); this.string = k.group(false); this.string.visible = false; this.g.add(this.string) }).catch(() => { this.loading = null }) }
  // two-bone reach: shoulder s to hand h, elbow pushed toward `pole`
  reach(arm, s, h, pole) {
    const d = P3.copy(h).sub(s); let l = d.length(); const m = UP + FORE - .004; if (l > m) { h = P4.copy(s).addScaledVector(d, m / l); l = m; d.copy(h).sub(s) } d.normalize(); const a = (UP * UP - FORE * FORE + l * l) / (2 * l), b = Math.sqrt(Math.max(0, UP * UP - a * a)), n = P5.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), e = P6.copy(s).addScaledVector(d, a).addScaledVector(n, b)
    const aim = (o, from, to, up) => { o.position.copy(from); const z = P7.copy(to).sub(from).normalize(), x = P8.crossVectors(up, z).normalize(), y = P9.crossVectors(z, x); M1.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(M1) }; aim(arm[0], s, e, n); aim(arm[1], e, h, UPV); return h
  }
  // sp: what was caught, n: how many. from: 'rig' for a string of them, 'hand' for one
  begin(sp, n, from, done) {
    this.hold = this.n; this.on = true; this.sync(); for (const f of this.fish) f.m.geometry = fishGeo(f.sp, false); this.st = 0; this.from = from; this.done = done; this.boat.driver.visible = false; this.man.visible = true; this.seen = false; this.lidA = 0; this.drop = 0; this.count = n
    this.new = Array.from({ length: n }, () => { const f = this.one(sp, false); this.fish.push(f); f.m.userData.bend.x = Math.random() * 6; return f }); this.string.visible = from === 'rig'; this.gap = Math.min(.09, .42 / Math.max(1, n)); this.T1 = 1.15; this.T2 = this.T1 + .75; this.T3 = this.T2 + n * .30 + .35; this.pose(0)
  }
  end() { this.on = false; this.man.visible = false; this.string.visible = false; this.boat.driver.visible = true; this.new = []; this.lid.rotation.z = 0; for (const f of this.fish) { f.st = 'swim'; f.m.geometry = fishGeo(f.sp, true) } this.sync() }
  act(dt) { // the lid comes up, the fish go in one by one, the lid comes down
    this.st += dt; const t = this.st, was = this.lidA; this.lidA = smooth(.30, this.T1, t) * (1 - smooth(this.T3 + .15, this.T3 + .85, t)); if (was < .02 && this.lidA >= .02) sfx.ui(); if (was > .02 && this.lidA <= .02) sfx.plop(.3)
    while (this.drop < this.new.length && t > this.T2 + this.drop * .30) { const f = this.new[this.new.length - 1 - this.drop++]; f.st = 'fall'; f.v.set((Math.random() - .5) * .12, -.1, (Math.random() - .5) * .08); this.g.attach(f.m) }
    this.pose(dt); if (!this.seen && t > this.T3 + .75) { this.seen = true; this.done?.() }
  }
  pose(dt) {
    const t = this.st, b = this.body, br = Math.sin(this.t * 1.7) * .006, look = smooth(this.T3, this.T3 + .8, t); b.position.set(KNEEL[0], KNEEL[1] + br * .4, KNEEL[2]); b.rotation.set(br + .03 * Math.sin(t * 1.1) + look * .05, Math.PI + Math.sin(t * .6) * .03, 0, 'YXZ'); b.updateMatrix()
    const sh = (s, o) => o.set(s * .205, .485, .095).applyMatrix4(b.matrix) // shoulders, after the lean baked into the body
    this.lid.rotation.z = this.lidA * 1.78; this.lid.updateMatrix()
    // facing the stern, his left hand is on the hinge side: it works the lid while the right brings the fish
    const grip = P10.set(.23, .072, .15).applyMatrix4(this.lid.matrix), rest = P11.set(X - .20, Y + H + .03, Z + D / 2 + .02), on = smooth(.05, .30, t) * (1 - smooth(this.T3 + .75, this.T3 + 1.15, t)); grip.lerp(rest, 1 - on); this.reach(this.arms.L, sh(1, P12), grip, P13.set(-.8, -.55, .4))
    const up = smooth(.45, this.T1 + .45, t), dn = smooth(this.T2, this.T3 - .2, t), away = smooth(this.T3 - .1, this.T3 + .6, t), rig = this.from === 'rig', h = P14.set(X + .33, Y + .50, Z + .52).lerp(P15.set(X + .12, rig ? Y + H + .60 : Y + H + .30, Z + .10), up); h.y -= dn * (rig ? .16 : .05); h.y += Math.sin(t * 5) * .006 * up; h.lerp(P15.set(X + .27, Y + H + .035, Z + D / 2 + .03), away); const hand = this.reach(this.arms.R, sh(-1, P16), h, P13.set(.8, -.6, .35)).clone()
    const held = this.new.filter(f => f.st === 'held'); held.forEach((f, i) => { const sw = Math.sin(t * 7 + i * 1.7), m = f.m; if (rig) { m.position.set(hand.x + (i % 2 ? -1 : 1) * .012 + sw * .006, hand.y - .10 - i * this.gap - f.L * .5, hand.z + sw * .01); m.rotation.set(-Math.PI / 2 + .28, i % 2 ? 1.35 : -1.35, sw * .22, 'YXZ') } else { m.position.set(hand.x, hand.y - .035 - f.L * .48, hand.z); m.rotation.set(-Math.PI / 2, -1.25, sw * .22, 'YXZ') } })
    if (rig) { this.string.visible = away < .95; this.string.position.copy(hand); this.string.scale.set(1, .14 + this.gap * this.count, 1) }
  }
  aim(C, L, dt, asp) {
    const b = this.boat, t = this.st, wide = asp > 1, e = smooth(this.T3 - .15, this.T3 + 1.1, t), s = smooth(0, this.T2, t), o = Math.sin(this.t * .25) * .05; const far = P1.set(X - (wide ? .95 : .75) + s * .12, Y + 1.0, Z - (wide ? 1.32 : 2.1)), near = P2.set(X - .34 + o, Y + .46, Z - (wide ? .84 : 1.42)); b.local(...lerp3(far, near, e), C); b.local(...lerp3(P3.set(X + .04, Y + .56, Z + .2), P4.set(X + .02, Y + (wide ? .13 : .06), Z), e), L)
  }
}
const [P1, P2, P3, P4, P5, P6, P7, P8, P9, P10, P11, P12, P13, P14, P15, P16] = Array.from({ length: 16 }, () => new V()), M1 = new THREE.Matrix4(), UPV = new V(0, 1, 0)
const lerp3 = (a, b, t) => [lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)]
