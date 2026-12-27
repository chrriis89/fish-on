// Things that move on their own: birds overhead, mallards, dragonflies and fish rising.
import * as THREE from 'three'
import { Kit, at } from './build.js'
import { body } from './lures.js'
import { patch } from './env.js'
import { fishMesh } from './fish.js'
import { SPOTS, REAL, depth } from './lake.js'
import { clamp, lerp, damp, wrapPi } from './util.js'
import { sfx } from './audio.js'
import { SEA, AMZ, BIG } from './place.js'
import { seaY } from './sea.js'
import { seaGeo } from './seafish.js'

const ball = (x, y, z) => { const g = new THREE.SphereGeometry(1, 18, 12); g.scale(x, y, z); return g }

function duckModel(hen) {
  const k = new Kit(), back = hen ? 0x6d5236 : 0x8d8a82, side = hen ? 0x9a7a52 : 0xc9c6bd, belly = hen ? 0xb99a70 : 0xe9e6df
  k.add('leather', body([[.17, .012, .012, .02], [.14, .058, .050, .015], [.05, .086, .070, .010], [-.07, .082, .064, .012], [-.17, .046, .034, .030], [-.24, .012, .008, .052]], back, side, belly))
  k.add('leather', ball(.054, .050, .052), hen ? 0x7a5a38 : 0x5a2f1c, at(0, .02, .125)) // breast
  k.add('leather', body([[.165, .030, .030, .055], [.168, .027, .030, .095], [.172, .026, .028, .125]], hen ? 0x7a5e3e : 0x14452c, hen ? 0x8f7048 : 0x1a5a38, hen ? 0x9a7a52 : 0x14452c))
  k.add('leather', new THREE.CylinderGeometry(.026, .036, .10, 16), hen ? 0x84663f : 0x16502f, at(0, .085, .150, .18))
  if (!hen) k.add('leather', new THREE.TorusGeometry(.029, .0045, 8, 22).rotateX(Math.PI / 2 + .18), 0xf2efe6, at(0, .068, .147))
  k.add(hen ? 'leather' : 'gloss', ball(.032, .033, .040), hen ? 0x84663f : 0x12482b, at(0, .150, .168))
  k.add('gloss', ball(.0125, .0058, .030), hen ? 0xb8702a : 0xd9b52e, at(0, .142, .218))
  for (const s of [-1, 1]) { k.add('gloss', ball(.0042, .0042, .0042), 0x080808, at(s * .028, .158, .182)); k.add('leather', ball(.020, .045, .115), hen ? 0x5e452c : 0x8a857b, at(s * .072, .030, -.03, 0, s * -.08, s * .25)); k.add('leather', ball(.006, .012, .024), 0x2c49a8, at(s * .092, .030, -.055)) }
  return k.group()
}

// one right-hand wing of a blue morpho: iridescent blue, dark border, white flecks. Head end is +z, which is the bottom of the canvas
function morphoWing() {
  const c = document.createElement('canvas'); c.width = 110; c.height = 128; const g = c.getContext('2d'); g.translate(0, 128); g.scale(1, -1)
  const fore = new Path2D('M0 66 C20 92 62 124 104 118 C108 96 92 70 72 60 C46 54 18 58 0 62Z'), hind = new Path2D('M0 66 C30 70 66 70 78 54 C88 34 74 12 50 6 C30 2 14 24 0 56Z')
  const b = g.createRadialGradient(4, 64, 4, 4, 64, 104); b.addColorStop(0, '#123a78'); b.addColorStop(.3, '#1f6fd0'); b.addColorStop(.62, '#2b8de6'); b.addColorStop(.8, '#123c86'); b.addColorStop(.9, '#0b0d14')
  for (const w of [hind, fore]) { g.fillStyle = b; g.fill(w); g.lineWidth = 9; g.strokeStyle = '#0b0d14'; g.save(); g.clip(w); g.stroke(w); g.lineWidth = 1.2; g.strokeStyle = 'rgba(8,20,52,.55)'; for (let i = 0; i < 12; i++) { const a = -1.2 + i * .2; g.beginPath(); g.moveTo(2, 62); g.lineTo(2 + Math.cos(a) * 120, 62 + Math.sin(a) * 120); g.stroke() } g.restore() }
  g.fillStyle = '#dfe9f2'; for (const [x, y] of [[96, 110], [94, 100], [88, 89], [80, 77], [73, 45], [70, 32], [61, 20]]) { g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

export class Life {
  constructor(scene, fx) {
    this.fx = fx; this.scene = scene; this.t = 0
    // soaring birds: two bent wings and a slim body, flapped in the vertex shader
    const p = [], w = (a, b, c) => p.push(...a, ...b, ...c)
    for (const s of [-1, 1]) { w([0, 0, .16], [s * .42, .05, .12], [0, 0, -.12]); w([s * .42, .05, .12], [s * .40, .05, -.08], [0, 0, -.12]); w([s * .42, .05, .12], [s * .95, 0, -.10], [s * .40, .05, -.08]) }
    w([0, .03, .38], [.055, 0, 0], [-.055, 0, 0]); w([.055, 0, 0], [0, 0, -.42], [-.055, 0, 0]); w([0, 0, -.22], [.09, 0, -.46], [-.09, 0, -.46])
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals()
    const m = patch(new THREE.MeshStandardMaterial({ color: SEA ? 0xe9ecec : AMZ ? 0xffffff : 0x2a2724, roughness: .9, side: THREE.DoubleSide }), { v: '{float id=float(gl_InstanceID);float b=smoothstep(-.2,.5,sin(uTime*.35+id*1.7));float f=sin(uTime*(8.5+mod(id,3.))+id*2.3)*(.12+.60*b)+.10;transformed.y+=abs(position.x)*f*(.7+abs(position.x)*.5);}', vp: 'uniform float uTime;', key: 'bird' })
    this.birds = new THREE.InstancedMesh(g, m, 16); this.birds.frustumCulled = false; if (AMZ) for (let i = 0; i < 16; i++) this.birds.setColorAt(i, new THREE.Color(i < 9 ? 0xf4f4ee : [0xe01c10, 0x1848d8, 0xe01c10, 0xf0b010, 0x1848d8, 0xe01c10, 0x18a040][i - 9])); scene.add(this.birds); this.o = new THREE.Object3D()
    // mallards, in small family groups by the shallows
    this.ducks = []; const dr = duckModel(false), he = duckModel(true)
    for (const id of BIG ? [] : ['reeds', 'lily', 'cabins', 'shop']) {
      const s = SPOTS.find(q => q.id === id); let x = s.x, z = s.z, g = 0
      while (g++ < 60) { const a = g * 2.4, r = 6 + g * .7; x = s.x + Math.cos(a) * r; z = s.z + Math.sin(a) * r; if (depth(x, z) > .5 && depth(x, z) < 3) break }
      const lead = { hx: x, hz: z, x, z, h: g, tx: x, tz: z, wait: 0 }
      for (let i = 0; i < 3; i++) { const o = (i ? he : dr).clone(); o.scale.setScalar(i ? 1.25 : 1.35); scene.add(o); this.ducks.push({ o, lead, i, x: x - i * .5, z: z - i * .4, h: 0, v: 0, r: Math.random() }) }
    }
    // dragonflies around the bow
    const k = new Kit(); if (AMZ) k.add('gloss', ball(.0032, .0032, .018), 0x1d1712, at(0, 0, -.006)); else { k.add('gloss', ball(.0032, .0032, .024), 0x1c7fb0, at(0, 0, -.016)); k.add('gloss', ball(.005, .005, .009), 0x145a86, at(0, 0, .012)); k.add('gloss', ball(.006, .0045, .0045), 0x0f3d2c, at(0, 0, .023)) }
    const wm = new THREE.MeshStandardMaterial(AMZ ? { map: morphoWing(), alphaTest: .5, side: THREE.DoubleSide, roughness: .45 } : { color: 0xdfeef2, transparent: true, opacity: .35, side: THREE.DoubleSide, roughness: .2 })
    this.flies = [0, 1, 2].map(i => { const q = new THREE.Group(); q.add(k.group(false)); const wings = [-1, 1].map(s => { const u = new THREE.Group(); if (AMZ) { const e = new THREE.Mesh(new THREE.PlaneGeometry(.085, .1), wm); e.rotation.x = -Math.PI / 2; e.scale.x = s; e.position.set(s * .0425, .002, 0); u.add(e) } else for (const z of [.010, -.004]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.5, 14), wm); e.scale.set(.044, .009, 1); e.rotation.x = -Math.PI / 2; e.position.set(s * .024, .003, z); u.add(e) } q.add(u); return u }); q.scale.setScalar(1.5); scene.add(q); return { q, wings, p: new THREE.Vector3(), to: new THREE.Vector3(), t: 0, i } })
    this.rise = 3; this.leap = null
    // a pod of dolphins that comes to play around a moving boat
    if (AMZ) this.caimans()
    if (BIG) { const m = new THREE.MeshStandardMaterial({ color: AMZ ? 0xffa8a0 : 0xffffff, vertexColors: true, roughness: .22, envMapIntensity: 1.1, side: THREE.DoubleSide }), g = seaGeo('dolphin'); this.pod = [0, 1, 2, 3].map(i => { const o = new THREE.Mesh(g, m); o.scale.setScalar((2.2 + i * .12) / .643); o.castShadow = true; o.rotation.order = 'YXZ'; o.visible = false; scene.add(o); return { o, s: [-3.4, 3.9, -5.6, 6.4][i], lag: [2.5, -.5, -3, 4][i], p: i * .27, u: 0 } }); this.podT = 14; this.podOn = 0; this.pp = new THREE.Vector3(); this.ph = 0 }
  }
  update(dt, cam, boat, school, mode) {
    this.t += dt; const t = this.t, o = this.o
    for (let i = 0; i < 16; i++) { const f = i < 9, a = f ? t * .032 + 1 : t * .05 * (i % 2 ? 1 : -1) + i * 2.1, r = f ? 170 : 40 + i * 7; if (f) { const k = i - 4, h = a + Math.PI / 2; o.position.set((REAL ? boat.pos.x : 0) + Math.sin(a) * r - Math.sin(h) * Math.abs(k) * 2.4 + Math.cos(h) * k * 2.1, 46 + Math.sin(t * .3 + i) * .6, (REAL ? boat.pos.z : 0) + Math.cos(a) * r - Math.cos(h) * Math.abs(k) * 2.4 - Math.sin(h) * k * 2.1); o.rotation.set(0, h, 0) } else { const s = i % 2 ? 1 : -1; o.position.set(boat.pos.x + Math.sin(a) * r, 15 + i * 1.3 + Math.sin(t * .4 + i) * 2, boat.pos.z - 20 + Math.cos(a) * r); o.rotation.set(0, a + s * Math.PI / 2, s * -.35, 'YXZ') } o.scale.setScalar(f ? 1.25 : .9); o.updateMatrix(); this.birds.setMatrixAt(i, o.matrix) } this.birds.instanceMatrix.needsUpdate = true
    for (const d of this.ducks) {
      const L = d.lead, bx = L.x - boat.pos.x, bz = L.z - boat.pos.z, bd = Math.hypot(bx, bz)
      if (!d.i) { L.wait -= dt; if (bd < 9) { L.tx = L.x + bx / bd * 6; L.tz = L.z + bz / bd * 6; L.wait = 1 } else if (L.wait <= 0) { L.wait = 6 + Math.random() * 9; L.tx = L.hx + (Math.random() - .5) * 12; L.tz = L.hz + (Math.random() - .5) * 12 } if (depth(L.tx, L.tz) < .25) { L.tx = L.hx; L.tz = L.hz } }
      const tx = d.i ? L.x - Math.sin(L.h) * d.i * .55 + Math.cos(L.h) * (d.i - 1.5) * .9 : L.tx, tz = d.i ? L.z - Math.cos(L.h) * d.i * .55 - Math.sin(L.h) * (d.i - 1.5) * .9 : L.tz, dx = tx - d.x, dz = tz - d.z, q = Math.hypot(dx, dz), go = q > .25 ? clamp(q * .5, .12, bd < 9 ? 1.5 : .5) : 0
      d.v = damp(d.v, go, 2, dt); if (go) d.h += clamp(wrapPi(Math.atan2(dx, dz) - d.h), -1, 1) * Math.min(1, dt * 1.8); d.x += Math.sin(d.h) * d.v * dt; d.z += Math.cos(d.h) * d.v * dt; if (!d.i) { L.x = d.x; L.z = d.z; L.h = d.h }
      d.o.visible = bd < 90; d.o.position.set(d.x, .012 + Math.sin(t * 2 + d.r * 9) * .006, d.z); d.o.rotation.set(Math.sin(t * 1.3 + d.r * 7) * .03, d.h, Math.sin(t * 1.7 + d.r * 5) * .04); d.r2 = (d.r2 || 0) - dt; if (bd < 40 && d.v > .1 && d.r2 < 0) { d.r2 = .3; this.fx.rip.drop(d.x, d.z, .16, -.022) }
    }
    if (BIG) this.dolphins(dt, boat, mode); if (AMZ) this.lurk(dt, boat)
    const fish = mode === 'fish' && !SEA; for (const f of this.flies) { f.q.visible = fish; if (!fish) { f.t = -1; continue } if (f.t < 0) { f.p.copy(cam.position); f.p.y += 1; f.t = 0 } f.t -= dt; if (f.t <= 0) { f.t = .7 + Math.random() * 2.6; boat.local((Math.random() - .5) * 4.4, 0, 4.2 + Math.random() * 3.5, f.to); f.to.y = (AMZ ? 1.1 : .5) + Math.random() * 1.3 } const px = f.p.x, pz = f.p.z; f.p.lerp(f.to, 1 - Math.exp(-3.4 * dt)); f.q.position.copy(f.p); f.q.position.y += Math.sin(t * 7 + f.i) * .012; const mx = f.p.x - px, mz = f.p.z - pz; if (Math.hypot(mx, mz) > .3 * dt) f.q.rotation.y = Math.atan2(mx, mz); f.wings.forEach((w, s) => { w.rotation.z = AMZ ? (s ? -1 : 1) * (.25 + Math.sin(t * 17 + f.i * 2) * .95) : Math.sin(t * 150 + s * Math.PI) * .5 }) }
    // rings, and now and then a leap, wherever there really are fish
    this.rise -= dt; if (this.rise <= 0 && mode !== 'shop') { this.rise = 2.5 + Math.random() * 6; const L = school.near(boat.pos.x, boat.pos.z, 38).filter(f => f.st === 'cruise' && Math.hypot(f.x - boat.pos.x, f.z - boat.pos.z) > 7); const f = L[Math.random() * L.length | 0]; if (f) { this.fx.rip.drop(f.x, f.z, .2 + f.m * .3, -.09, .1); setTimeout(() => this.fx.rip.drop(f.x, f.z, .3, -.05), 260); if (Math.random() < .4 && !this.leap && f.m > .2 && f.m < 3) { const m = fishMesh(f.sp); m.scale.setScalar(f.m / .643 * (f.m > 1 ? 1 : 1.5)); this.scene.add(m); this.leap = { m, x: f.x, z: f.z, a: Math.random() * 6.28, t: 0, k: Math.max(1, f.m * 1.1) }; this.fx.splash(f.x, f.z, .6); sfx.splash(.25) } } }
    const l = this.leap; if (l) { l.t += dt / .85 / Math.sqrt(l.k); const s = l.t; l.m.position.set(l.x + Math.sin(l.a) * s * 1.1 * l.k, Math.sin(Math.min(1, s) * Math.PI) * .7 * l.k - .12 * l.k + seaY(l.x, l.z), l.z + Math.cos(l.a) * s * 1.1 * l.k); l.m.rotation.set(-1.0 + s * 2.1, l.a, Math.sin(s * 9) * .5, 'YXZ'); l.m.userData.bend.x += dt * 26; l.m.userData.bend.y = .11; if (s >= 1) { this.fx.splash(l.m.position.x, l.m.position.z, .8); sfx.splash(.35); this.scene.remove(l.m); l.m.material.dispose(); this.leap = null } }
  }
  // caimans: only the eyes and back show, and they slip under when you come close
  caimans() {
    const k = new Kit(), B = 0x2c3020, F2 = 0x43482e, W = 0x8a8458; k.add('leather', body([[1.02, .035, .022, .02], [.96, .070, .034, .02], [.80, .072, .038, .02], [.62, .105, .060, .03], [.50, .125, .075, .03], [.36, .105, .075, .02], [.10, .185, .110, .0], [-.25, .195, .115, 0], [-.55, .13, .09, 0], [-.95, .062, .062, .0], [-1.45, .024, .05, .0], [-1.75, .006, .02, .0]], B, F2, W))
    for (const s of [-1, 1]) { k.add('leather', ball(.040, .038, .050), B, at(s * .072, .098, .56)); k.add('gloss', ball(.018, .018, .024), 0xd8a020, at(s * .100, .108, .565)); k.add('gloss', ball(.007, .017, .010), 0x050505, at(s * .115, .108, .567)); k.add('leather', ball(.020, .016, .022), B, at(s * .032, .050, .985)); for (let i = 0; i < 13; i++) k.add('leather', new THREE.ConeGeometry(.024, .050, 4), B, at(s * .055 * (i > 8 ? .5 : 1), (i < 3 ? .095 : .115 - Math.max(0, i - 5) * .006), .22 - i * .135)); for (const z of [.12, -.42]) k.add('leather', ball(.10, .035, .05), F2, at(s * .22, -.06, z, 0, s * .5)) }
    this.cai = SPOTS.filter(s => s.type !== 'shop' && s.type !== 'docks' && s.type !== 'deep').map((s, i) => { let x = s.x, z = s.z, g = 0; while (g++ < 90) { const a = g * 2.4 + i, r = 8 + g * .7; x = s.x + Math.cos(a) * r; z = s.z + Math.sin(a) * r; if (depth(x, z) > .7 && depth(x, z) < 2.6) break } const o = k.group(); o.scale.setScalar(1 + (i % 3) * .22); o.rotation.order = 'YXZ'; this.scene.add(o); return { o, hx: x, hz: z, x, z, h: i * 1.3, y: 0, t: 3 + i, v: 0, tx: x, tz: z } })
  }
  lurk(dt, boat) { for (const c of this.cai) { const bd = Math.hypot(c.x - boat.pos.x, c.z - boat.pos.z), shy = bd < 11; c.t -= dt; if (c.t <= 0) { c.t = 7 + Math.random() * 12; const a = Math.random() * 6.28, r = Math.random() * 9, x = c.hx + Math.cos(a) * r, z = c.hz + Math.sin(a) * r; if (depth(x, z) > .6) { c.tx = x; c.tz = z } } const d = Math.hypot(c.tx - c.x, c.tz - c.z), go = d > .6 ? .45 : 0; c.v = damp(c.v, go, 1.2, dt); if (go) c.h += clamp(wrapPi(Math.atan2(c.tx - c.x, c.tz - c.z) - c.h), -1, 1) * Math.min(1, dt * .9); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; c.y = damp(c.y, shy ? -1.1 : -.035, shy ? .9 : .5, dt); c.o.visible = bd < 110 && c.y > -.9; c.o.position.set(c.x, c.y + Math.sin(this.t * 1.1 + c.hx) * .008, c.z); c.o.rotation.set(-.02, c.h + Math.sin(this.t * 1.6) * .05 * c.v, 0); if (bd < 45 && c.v > .1 && c.y > -.2 && Math.random() < dt * 3) this.fx.rip.drop(c.x, c.z, .3, -.03) } }
  dolphins(dt, boat, mode) {
    this.podT -= dt; const go = mode === 'drive' && boat.v > (AMZ ? 4 : 7) && depth(boat.pos.x, boat.pos.z) > 4; if (this.podT <= 0) { if (this.podOn) { this.podOn = 0; this.podT = 30 + Math.random() * 30 } else if (go) { this.podOn = 1; this.podT = 22; this.pp.copy(boat.pos); this.ph = boat.h; for (const d of this.pod) d.u = d.p } }
    if (this.podOn && !go && mode !== 'drive') this.podT = Math.min(this.podT, 2)
    if (this.podOn) { const e = 1 - Math.exp(-2.2 * dt); this.pp.x += Math.sin(this.ph) * boat.v * dt; this.pp.z += Math.cos(this.ph) * boat.v * dt; this.pp.lerp(boat.pos, e); this.ph += wrapPi(boat.h - this.ph) * Math.min(1, dt * 1.6) }
    for (const d of this.pod) {
      const v0 = d.o.visible; if (this.podOn) d.u += dt / 1.9; else if (v0) d.u += dt / 1.9; const c = d.u % 1, air = c < .5, q = c / .5, was = d.air
      const f = air ? (q - .5) * 2.2 : 0, x = this.pp.x + Math.cos(this.ph) * -d.s + Math.sin(this.ph) * (d.lag + 2 + f), z = this.pp.z + Math.sin(this.ph) * d.s + Math.cos(this.ph) * (d.lag + 2 + f), y = air ? Math.sin(q * Math.PI) * 1.55 - .45 : -.45 - Math.sin((c - .5) / .5 * Math.PI) * 1.1
      d.o.visible = !!this.podOn || (v0 && !(!air && c > .7)); if (depth(x, z) < 2.5) d.o.visible = false; if (!d.o.visible) { d.air = air; continue }
      d.o.position.set(x, y + seaY(x, z), z); d.o.rotation.set(air ? lerp(-.75, .85, q) : lerp(.55, -.6, (c - .5) / .5), this.ph + d.s * -.012, 0)
      if (was !== undefined && was !== air) { this.fx.splash(x + Math.sin(this.ph) * (air ? .8 : 1), z + Math.cos(this.ph) * (air ? .8 : 1), air ? .7 : 1.1); if (!air) sfx.splash(.35) } d.air = air
    }
  }
}
