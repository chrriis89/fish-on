// The bass boat: hull, rigging, angler, physics.
import * as THREE from 'three'
import { Kit, at, rbox, loft, mats } from './build.js'
import { canvasTex, clamp, lerp, smooth, damp } from './util.js'
import { height, shore } from './lake.js'
import { U } from './env.js'
import { swell } from './sea.js'
import { TANKBAIT } from './species.js'
const Z0 = -2.9, Z1 = 3.3, LEN = Z1 - Z0
const hw = t => 1.15 * (1 - Math.pow(clamp((t - .46) / .54), 2.5) * .90), sheer = t => .54 + .13 * t * t, keel = t => -.30 + .70 * Math.pow(clamp((t - .52) / .48), 2.3)
export const PAINTS = { ember: ['#7d1510', '#d9471b', '#f4e9d8'], lagoon: ['#063d4a', '#17a2a0', '#f2efe2'], midnight: ['#0a1230', '#3a57c4', '#dfe6f2'], forest: ['#12301c', '#7fae3a', '#f0ead2'] }
export function hullTex(p, k = 1) {
  return canvasTex(2048 * k, 512 * k, (g, w, H) => { g.scale(k, k); w /= k; H /= k; const h = H / 2; for (const port of [0, 1]) { g.save(); g.translate(0, port * h); g.beginPath(); g.rect(0, 0, w, h); g.clip()
    // one half per side, so the lettering reads the right way round on both
    const [a, b, c] = p; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(0, 0, w, h)
    const sw = (y0, y1, y2, col, th) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, y0); g.bezierCurveTo(w * .3, y0, w * .55, y1, w, y2); g.lineTo(w, y2 + th * .25); g.bezierCurveTo(w * .55, y1 + th, w * .3, y0 + th * 1.5, 0, y0 + th * 1.4); g.fill() }
    sw(40, 90, 150, b, 95); sw(180, 205, 170, c, 14); sw(22, 74, 140, c, 9)
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},${170 + Math.random() * 80 | 0},${Math.random() * .22})`; g.fillRect(Math.random() * w, Math.random() * h, 1.3, 1.3) }
    g.fillStyle = c; g.font = 'italic 900 92px "Barlow Condensed",sans-serif'; g.textBaseline = 'middle'; g.save(); g.textAlign = 'center'; g.translate(560, 122); g.scale(port ? -1.55 : 1.55, 1); g.fillText('FISH ON!', 0, 0); g.restore(); g.restore() }
  })
}
export class Boat {
  constructor(scene, over, people) {
    this.pos = new THREE.Vector3(0, 0, 214); this.h = Math.PI; this.v = 0; this.vh = 0; this.pitch = 0; this.roll = 0; this.bob = 0; this.steer = 0; this.thr = 0; this.ag = 0; this.agr = 0; this.frozen = false; this.hit = null; this.rocks = null
    this.g = new THREE.Group(); this.glass = new THREE.Group(); scene.add(this.g); over.add(this.glass)
    this.hull(); this.fit(people); this.t = 0; this.blocks = []
  }
  hull() {
    const T = 34, rings = [], ringsL = [], bot = []
    for (let i = 0; i <= T; i++) { const t = Math.min(i / T, .9995), z = Z0 + LEN * (1 - Math.pow(1 - t, 1.25)), tt = (z - Z0) / LEN, w = hw(tt), ys = sheer(tt), yk = keel(tt), k = Math.pow(clamp((tt - .5) / .5), 2), wc = w * lerp(.86, .62, k), yc = lerp(-.13, ys - .20, k)
      const side = s => [[wc * s, yc, z], [lerp(wc, w, .55) * s, lerp(yc, ys, .28), z], [w * s, lerp(yc, ys, .62), z], [w * 1.004 * s, lerp(yc, ys, .84), z], [w * s, ys - .012, z]]
      rings.push(side(-1)); ringsL.push(side(1).reverse()); const st = []; for (let q = -6; q <= 6; q++) { const a = Math.abs(q) / 6; st.push([wc * q / 6, lerp(yk, yc, Math.pow(a, 1.25)) - (Math.abs(q) === 3 ? .018 : 0), z]) } bot.push(st) }
    this.paintMat = new THREE.MeshStandardMaterial({ roughness: .15, metalness: .30, envMapIntensity: 1.25 }); this.setPaint('ember')
    const A = loft(rings, false, [0, .1, 0]), B = loft(ringsL, false, [0, .1, 0]); // v runs bottom->top on starboard, top->bottom on port
    const uv = (g, flip, half) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), half + .5 * clamp(flip ? 1 - u.getY(i) : u.getY(i), .004, .996)) }
    uv(B, true, 0); uv(A, false, .5)
    for (const g of [A, B]) { const m = new THREE.Mesh(g, this.paintMat); m.castShadow = true; this.g.add(m) }
    const k = new Kit(); k.add('gloss', loft(bot, false, [0, 1.5, 0]), 0xe9e4d8)
    // transom
    { const s = new THREE.Shape(); const w = hw(0), wc = w * .86; s.moveTo(0, keel(0)); s.lineTo(wc, -.13); s.lineTo(w, .30); s.lineTo(w, sheer(0)); s.lineTo(-w, sheer(0)); s.lineTo(-w, .30); s.lineTo(-wc, -.13); k.add('gloss', new THREE.ShapeGeometry(s).rotateY(Math.PI), 0x7a1712, at(0, 0, Z0)) }
    for (const s of [-1, 1]) { k.add('rubber', rbox(.62, .045, .34, .02), 0x3b3e44, at(s * .74, .10, Z0 - .15)); k.add('gloss', rbox(.60, .05, .05, .012), 0xf1ece0, at(s * .74, .36, Z0 - .012)); k.add('gloss', rbox(.09, .06, .03, .012), 0xff2a18, at(s * 1.0, .27, Z0 - .012)) }
    // gunwale cap + rub rail
    for (const s of [-1, 1]) { const cap = [], rail = []; for (let i = 0; i <= 40; i++) { const t = i / 40, z = Z0 + LEN * (1 - Math.pow(1 - t, 1.6)) * .9995, tt = (z - Z0) / LEN, w = hw(tt), y = sheer(tt); const q = [[w, y - .014], [w - .015, y + .018], [w - .07, y + .03], [w - .13, y + .02], [w - .15, y - .02], [w - .152, y - .10]].map(([x, yy]) => [Math.max(0, x) * s, yy, z]); cap.push(s > 0 ? q : q.reverse()); rail.push([(w + .008) * s, y - .03, z]) } k.add('gloss', loft(cap), 0xf1ece0); k.tube('rubber', rail, .021, 0x15161a, 60, 6) }
    // decks
    const outline = (z0, z1, inset) => { const s = new THREE.Shape(), n = 26, P = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); P.push([Math.max(.02, hw((z - Z0) / LEN) - inset), z]) } s.moveTo(P[0][0], P[0][1]); P.forEach(p => s.lineTo(...p)); P.slice().reverse().forEach(p => s.lineTo(-p[0], p[1])); return s }
    const deck = (z0, z1, yTop, h, col) => { const g = new THREE.ExtrudeGeometry(outline(z0, z1, .145), { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, yTop, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.2, u.getY(i) * 2.2); const m = new THREE.Mesh(g, this.carpet); m.receiveShadow = true; m.castShadow = true; this.g.add(m) }
    this.carpet = new THREE.MeshStandardMaterial({ roughness: .97, envMapIntensity: .35, map: canvasTex(256, 256, (g, w) => { g.fillStyle = '#4b4e53'; g.fillRect(0, 0, w, w); for (let i = 0; i < 26000; i++) { const v = 45 + Math.random() * 75 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 6},.55)`; g.fillRect(Math.random() * w, Math.random() * w, 1.5, 1.5) } }, { repeat: true }) })
    deck(.62, 3.12, .555, .5); deck(-2.86, -1.18, .515, .46); deck(-1.18, .62, .10, .06)
    const hatch = (x, z, w, d, y) => { k.add('rubber', rbox(w, .016, d, .03), 0x33363b, at(x, y + .004, z)); k.add('metal', rbox(.07, .012, .035, .005), 0xd8dadd, at(x, y + .015, z - d * .36)) }
    hatch(-.42, 1.35, .62, .95, .555); hatch(.42, 1.35, .62, .95, .555); hatch(0, 2.22, .7, .5, .56); if (!TANKBAIT) hatch(-.4, -1.75, .6, .6, .515); hatch(.4, -1.75, .6, .6, .515)
    // cockpit side panels
    for (const s of [-1, 1]) k.add('leather', rbox(.05, .40, 1.8, .02), 0x3a3d42, at(s * .985, .31, -.28))
    this.kit = k
  }
  setPaint(n) { this.paint = n; this.paintMat.map?.dispose(); this.paintMat.map = hullTex(PAINTS[n] || PAINTS.ember); this.paintMat.needsUpdate = true }
  fit(people) {
    const k = this.kit, dark = 0x1a1c20, cream = 0xe8dfcc, red = 0x8f1d14
    // seats
    const seat = (x, z, single) => { k.add('leather', rbox(.52, .17, .52, .07, 4), cream, at(x, .36, z)); k.add('leather', rbox(.34, .05, .40, .025), 0x5b5e63, at(x, .452, z + .02)); k.add('leather', rbox(.50, .54, .15, .07, 4), cream, at(x, .70, z - .27, -.16)); k.add('leather', rbox(.32, .42, .06, .03), 0x5b5e63, at(x, .70, z - .195, -.16)); for (const s of [-1, 1]) k.add('leather', rbox(.10, .38, .19, .045, 4), red, at(x + s * .235, .66, z - .22, -.16)); k.add('rubber', rbox(.48, .22, .46, .03), dark, at(x, .20, z)) }
    seat(-.50, -.80); seat(.50, -.80); k.add('leather', rbox(.36, .12, .34, .05, 4), cream, at(0, .37, -.86)); k.add('rubber', rbox(.34, .22, .4, .03), dark, at(0, .20, -.86))
    // console, dash
    k.add('gloss', rbox(.72, .50, .34, .06, 4), 0xf1ece0, at(-.55, .36, .34)); k.add('gloss', rbox(.68, .20, .40, .06, 4), 0xf1ece0, at(-.55, .645, .30, .35)); k.add('rubber', rbox(.60, .16, .03, .015), dark, at(-.55, .665, .115, -.42))
    k.add('metal', new THREE.CylinderGeometry(.045, .045, .02, 20), 0xc9ccd0, at(-.76, .70, .10, 1.15)); k.add('metal', new THREE.CylinderGeometry(.045, .045, .02, 20), 0xc9ccd0, at(-.34, .70, .10, 1.15))
    // finder bracket + bezel; the live screen is a separate mesh
    k.add('rubber', rbox(.34, .22, .045, .02), dark, at(-.55, .90, .22, -.22)); k.rod('metal', [-.55, .74, .26], [-.55, .82, .24], .016, .016, 0x888c92)
    k.add('rubber', rbox(.30, .19, .04, .02), dark, at(.30, .72, 2.35, -.75, Math.PI)); k.rod('metal', [.30, .56, 2.42], [.30, .67, 2.38], .014, .014, 0x888c92)
    // throttle
    k.add('rubber', rbox(.07, .12, .16, .02), dark, at(-.965, .56, -.30)); k.rod('metal', [-.94, .60, -.30], [-.93, .76, -.24], .010, .010, 0xd0d3d6); k.add('rubber', new THREE.SphereGeometry(.032, 14, 10), 0x111214, at(-.93, .775, -.235))
    // cleats, nav lights, rail
    for (const [x, z] of [[-.93, -2.5], [.93, -2.5], [-.98, .8], [.98, .8]]) { k.add('metal', rbox(.03, .025, .16, .01), 0xe2e4e6, at(x, sheer((z - Z0) / LEN) + .055, z)); k.add('metal', rbox(.025, .04, .05, .01), 0xe2e4e6, at(x, sheer((z - Z0) / LEN) + .035, z)) }
    k.add('gloss', rbox(.12, .05, .07, .02), 0x222222, at(0, .66, 3.02)); k.add('glow', new THREE.SphereGeometry(.018, 10, 8), 0xff2412, at(.045, .67, 3.04)); k.add('glow', new THREE.SphereGeometry(.018, 10, 8), 0x18ff5a, at(-.045, .67, 3.04))
    k.rod('metal', [.62, .52, -2.55], [.62, 1.35, -2.55], .009, .009, 0xd5d8db); k.add('glow', new THREE.SphereGeometry(.026, 12, 10), 0xfff2d8, at(.62, 1.37, -2.55))
    // trolling motor on the bow
    k.rod('rubber', [-.10, .64, 2.0], [-.20, .67, 3.05], .022, .022, 0x1b1d21); k.add('rubber', rbox(.13, .10, .24, .035), 0x20242b, at(-.10, .65, 1.92)); k.add('gloss', new THREE.CapsuleGeometry(.055, .26, 6, 14).rotateX(Math.PI / 2), 0x23272e, at(-.21, .66, 2.98)); k.add('metal', rbox(.20, .03, .5, .01), 0xaeb3b8, at(-.16, .595, 2.55))
    // rods strapped to the deck
    ;[[.62, .62, 2.55, .22], [.70, .62, 2.5, .30]].forEach(([x, z0, z1, x1], i) => { k.rod('rubber', [x, .585, z0], [lerp(x, x1, .16), .585, lerp(z0, z1, .16)], .013, .012, 0x2a2622); k.rod('gloss', [lerp(x, x1, .16), .585, lerp(z0, z1, .16)], [x1, .59, z1], .006, .002, i ? 0x9c1c12 : 0x1b4f63); k.add('metal', new THREE.CylinderGeometry(.028, .028, .05, 16).rotateZ(1.57), i ? 0xb68a3a : 0x3b3f45, at(x - .01, .62, z0 + .24)) })
    // tackle tray
    k.add('gloss', rbox(.34, .13, .22, .02), 0x284a3a, at(.52, .175, .28)); k.add('gloss', rbox(.35, .02, .23, .01), 0xc9a34a, at(.52, .245, .28))
    this.g.add(k.group())
    // steering wheel
    const w = new Kit(); w.add('rubber', new THREE.TorusGeometry(.165, .016, 10, 36), 0x101114); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.57; w.rod('metal', [0, 0, 0], [Math.cos(a) * .16, Math.sin(a) * .16, 0], .011, .008, 0xc7cacd) } w.add('gloss', new THREE.CylinderGeometry(.034, .034, .03, 20).rotateX(1.57), 0x9c1c12)
    this.wheel = w.group(); this.wheelP = new THREE.Group(); this.wheelP.position.set(-.55, .73, -.06); this.wheelP.rotation.x = -.42 + Math.PI; this.wheelP.add(this.wheel); this.g.add(this.wheelP); const col = new Kit(); col.rod('metal', [-.55, .73, -.06], [-.55, .67, .10], .017, .02, 0x6d7278); this.g.add(col.group())
    // windshield (drawn after the water)
    const sh = []; for (let i = 0; i <= 14; i++) { const a = lerp(-1.25, 1.25, i / 14); const x = -.55 + Math.sin(a) * .36, z = .20 + Math.cos(a) * .22; sh.push([[x, .74, z], [lerp(-.55, x, .90), .92, z - .10], [lerp(-.55, x, .80), 1.05, z - .20]]) }
    this.glass.add(new THREE.Mesh(loft(sh), new THREE.MeshStandardMaterial({ color: 0x1b2a30, transparent: true, opacity: .34, roughness: .05, metalness: .1, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false })))
    // outboard
    const o = new Kit(); const pr = [[-.03, .20, .30, .0], [.06, .235, .37, .0], [.22, .25, .40, .02], [.40, .24, .40, .04], [.54, .205, .36, .05], [.62, .13, .26, .06], [.645, .02, .06, .06]]
    const ring = ([y, a, b, dz]) => { const r = []; for (let i = 0; i <= 28; i++) { const t = -i / 28 * 6.2832, c = Math.cos(t), s = Math.sin(t), e = .62; r.push([Math.sign(c) * Math.pow(Math.abs(c), e) * a, y, -Math.sign(s) * Math.pow(Math.abs(s), e) * b - dz]) } return r }
    o.add('gloss', loft(pr.map(ring), true, [0, .3, 0]), 0x0d0e11, at(0, .52, -.30)); o.add('gloss', loft([[.12, .244, .384, .01], [.17, .252, .398, .015]].map(ring), true, [0, .15, 0]), 0xb3261a, at(0, .52, -.30)); o.add('metal', loft([[.185, .253, .40, .017], [.20, .254, .402, .018]].map(ring), true, [0, .19, 0]), 0xd9dcdf, at(0, .52, -.30))
    o.add('rubber', rbox(.24, .62, .34, .06, 4), 0x17191d, at(0, .22, -.30)); o.add('gloss', rbox(.10, .62, .26, .045, 4), 0x17191d, at(0, -.32, -.32)); o.add('gloss', rbox(.30, .02, .44, .01), 0x17191d, at(0, -.36, -.36)); o.add('gloss', new THREE.CapsuleGeometry(.062, .34, 6, 16).rotateX(1.5708), 0x17191d, at(0, -.62, -.34)); o.add('rubber', rbox(.34, .44, .10, .02), 0x202329, at(0, .28, -.06))
    this.motor = new THREE.Group(); this.motor.position.set(0, 0, Z0 - .04); this.motor.add(o.group())
    const pk = new Kit(); for (let i = 0; i < 3; i++) { const b = new THREE.SphereGeometry(.1, 12, 8); b.scale(.55, 1, .10); b.rotateY(.6); b.translate(0, .10, 0); b.rotateZ(i * 2.094); pk.add('metal', b, 0xb9bdc2) } this.prop = pk.group(); this.prop.position.set(0, -.62, -.62); this.motor.add(this.prop); this.g.add(this.motor)
    // angler
    const mk = d => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); g.setIndex(d.i); return g }
    this.skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: .6 })
    this.driver = new THREE.Mesh(mk(people.driver), this.skin); this.driver.position.set(-.55, .45, -.62); this.driver.scale.setScalar(.98); this.driver.castShadow = this.driver.receiveShadow = true; this.g.add(this.driver)
    this.handGeo = mk(people.hand)
  }
  setScreen(tex) { const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); const a = new THREE.Mesh(new THREE.PlaneGeometry(.30, .18), m); a.position.set(-.55, .905, .195); a.rotation.set(.22, Math.PI, 0, 'YXZ'); this.g.add(a); const b = new THREE.Mesh(new THREE.PlaneGeometry(.265, .155), m); b.position.set(.30, .735, 2.332); b.rotation.set(-.75, Math.PI, 0, 'YXZ'); this.g.add(b) }
  local(x, y, z, out = new THREE.Vector3()) { return out.set(x, y, z).applyMatrix4(this.g.matrixWorld) }
  update(dt, inp, rip, fx) {
    this.t += dt; const active = inp.drive
    const thr = active ? inp.y : 0, st = active ? inp.x : 0
    this.thr = damp(this.thr, thr, 3, dt); this.steer = damp(this.steer, st, 5, dt)
    const vmax = 17 * (inp.engine || 1), target = this.thr > 0 ? this.thr * vmax : this.thr * 3.5
    const k = Math.abs(target) > Math.abs(this.v) ? .75 : (Math.abs(thr) < .05 ? .55 : 1.1); const pv = this.v
    this.v = damp(this.v, target, k, dt); const acc = (this.v - pv) / Math.max(dt, 1e-3)
    const sp = Math.abs(this.v), turn = 1.05 * this.steer * smooth(.0, 3.5, sp) * lerp(1, .62, sp / 17) * (this.v < 0 ? -1 : 1) + this.steer * .35 * smooth(.1, 1, Math.abs(this.thr) + .5) * smooth(3, 0, sp)
    this.vh = damp(this.vh, turn, 3.2, dt); this.h -= this.vh * dt
    const f = new THREE.Vector3(Math.sin(this.h), 0, Math.cos(this.h)); let nx = this.pos.x + f.x * this.v * dt, nz = this.pos.z + f.z * this.v * dt
    if (this.frozen) { nx = this.pos.x; nz = this.pos.z; this.v = 0 }
    // shore + obstacle response
    let px = nx, pz = nz; if (!this.frozen) for (const o of [2.4, -2.2]) { const x = px + f.x * o, z = pz + f.z * o; if (height(x, z) > -.5) { const e = 3, gx = height(x + e, z) - height(x - e, z), gz = height(x, z + e) - height(x, z - e), l = Math.hypot(gx, gz) || 1; if (o * this.v > 0 && this.v > 5.5 && (gx * f.x + gz * f.z) / l * this.v > 3.2) this.hit = { x, z, rock: false }; const push = Math.min(.25, (height(x, z) + .5) * .8 + .04); px -= gx / l * push; pz -= gz / l * push; if (sp > 2) fx?.bump(sp); this.v *= Math.exp(-dt * 5) } }
    if (this.rocks && !this.frozen) for (const b of this.rocks(px, pz)) for (const o of [2.2, .6, -1.4]) { const x = px + f.x * o, z = pz + f.z * o, dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), r = b.r + (o > 2 ? .45 : .95); if (d < r && d > .001) { if (this.v > 5.5 && -(dx * f.x + dz * f.z) / d * this.v > 3) this.hit = { x: b.x + dx / d * b.r, z: b.z + dz / d * b.r, rock: true }; px += dx / d * (r - d); pz += dz / d * (r - d); if (sp > 1.5) fx?.bump(sp * .7); this.v *= Math.exp(-dt * 7) } }
    if (!this.frozen) for (const b of this.blocks) for (const o of [1.8, 0, -1.8]) { const x = px + f.x * o, z = pz + f.z * o; const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1), d = Math.hypot(x - cx, z - cz), r = 1.25; if (d < r) { if (d < .001) { px += 0; pz -= .2 } else { px += (x - cx) / d * (r - d); pz += (z - cz) / d * (r - d) } if (sp > 2) fx?.bump(sp * .7); this.v *= Math.exp(-dt * 6) } }
    this.pos.x = px; this.pos.z = pz
    const plane = smooth(5, 11, sp), hump = smooth(1.5, 5, sp) * (1 - plane)
    this.pitch = damp(this.pitch, -(hump * .115 + plane * .045 + clamp(acc * .012, -.05, .06)), 2.6, dt); this.roll = damp(this.roll, this.vh * (.10 + plane * .20), 3, dt)
    const w = this.t, calm = .35 + sp * .05; const y = (Math.sin(w * 1.3) * .012 + Math.sin(w * 2.1 + 1) * .007) * 1.4 + plane * (.10 + Math.abs(Math.sin(w * 5.3)) * .014 * plane)
    const W = swell(px, pz), A = this.ag; this.g.position.set(px, y + W.y + A * .24, pz); this.g.rotation.set(this.pitch + W.p(this.h) - A * .13 + Math.sin(w * .9) * .006 * calm + Math.sin(w * 7.1) * .004 * plane, this.h, this.roll + W.r(this.h) + this.agr * .16 + Math.sin(w * 1.1 + 2) * .010, 'YXZ'); this.g.updateMatrixWorld(true)
    this.glass.position.copy(this.g.position); this.glass.quaternion.copy(this.g.quaternion)
    this.wheel.rotation.z = this.steer * 1.9; this.motor.rotation.y = -this.steer * .45 * (this.v < -.2 ? -1 : 1); this.prop.rotation.z += dt * (6 + sp * 9) * Math.sign(this.thr || .001) * (Math.abs(this.thr) > .02 ? 1 : 0)
    // wake
    const p = new THREE.Vector3(); this.wt = (this.wt || 0) + sp * dt
    if (this.wt > .28) { this.wt = 0; const s = clamp(sp / 9); this.local(0, 0, -3.0, p); rip.drop(p.x + (Math.random() - .5) * .5, p.z + (Math.random() - .5) * .5, .62, -.05 * s - .012, .05 + .46 * s); for (const q of [-1, 1]) { const zz = lerp(1.5, -1.2, plane); this.local(q * .95, 0, zz, p); rip.drop(p.x, p.z, .48, .055 * s + .008, .03 + .30 * s) } if (sp > 3) fx?.wake(this, sp, plane) }
    else if (sp < .5 && Math.random() < dt * 1.2) { this.local((Math.random() - .5) * 2.3, 0, (Math.random() - .5) * 5.4, p); rip.drop(p.x, p.z, .3, .012) }
    U.uBoat.value.set(px, pz, Math.sin(this.h), Math.cos(this.h))
  }
}
U.uBoat = { value: new THREE.Vector4(1e5, 1e5, 0, 1) }
