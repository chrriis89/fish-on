// The other boats: a game warden for no-wake zones and a rescue boat for when you hit the rocks.
import * as THREE from 'three'
import { Kit, at, rbox, loft } from './build.js'
import { canvasTex, clamp, lerp, damp, smooth, wrapPi } from './util.js'
import { depth, NOWAKE } from './lake.js'
import { swell } from './sea.js'
import { sfx, engine } from './audio.js'
import { TICKET, TOW } from './species.js'
const V = THREE.Vector3, Z0 = -3.5, Z1 = 3.9, LEN = Z1 - Z0
const hw = t => 1.28 * (1 - Math.pow(clamp((t - .42) / .58), 2.4) * .92), sheer = t => .74 + .30 * t * t, keel = t => -.42 + .95 * Math.pow(clamp((t - .55) / .45), 2.2)
const LOOK = {
  warden: { hull: '#16382a', band: '#d9ae4a', text: 'GAME WARDEN', ink: '#f4e9d0', top: 0x1d4634, deck: 0x9aa29a, lights: [[7, .25, .1], [.15, .5, 8]], shirt: [.50, .42, .27], vest: [.09, .19, .11] },
  rescue: { hull: '#e2501c', band: '#f6f3ea', text: 'RESCUE', ink: '#ffffff', top: 0xf2f0e8, deck: 0xb9bdb9, lights: [[8, 3.2, .3], [8, 3.2, .3]], shirt: [.06, .10, .20], vest: [.95, .30, .05] },
}
export class Patrol {
  constructor(scene, over, people, kind) {
    const L = this.L = LOOK[kind]; this.kind = kind; this.g = new THREE.Group(); this.glass = new THREE.Group(); this.pos = new V(); this.h = 0; this.v = 0; this.t = 0; this.wt = 0; this.pitch = 0; this.roll = 0; this.lamps = []
    const side = s => { const R = []; for (let i = 0; i <= 34; i++) { const t = Math.min(i / 34, .9995), z = Z0 + LEN * (1 - Math.pow(1 - t, 1.25)), q = (z - Z0) / LEN, w = hw(q), y1 = sheer(q), k = Math.pow(clamp((q - .5) / .5), 2), wc = w * lerp(.84, .55, k), y0 = lerp(-.16, y1 - .34, k); const r = [[wc * s, y0, z], [lerp(wc, w, .6) * s, lerp(y0, y1, .30), z], [w * s, lerp(y0, y1, .66), z], [w * s, y1, z]]; R.push(s > 0 ? r.reverse() : r) } return R }
    const tex = canvasTex(2048, 512, (g, w, H) => { const h = H / 2; for (const p of [0, 1]) { g.save(); g.translate(0, p * h); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = L.hull; g.fillRect(0, 0, w, h); g.fillStyle = L.band; g.beginPath(); g.moveTo(w * .60, 0); g.lineTo(w * .68, 0); g.lineTo(w * .60, h); g.lineTo(w * .52, h); g.fill(); g.globalAlpha = .75; g.beginPath(); g.moveTo(w * .70, 0); g.lineTo(w * .72, 0); g.lineTo(w * .64, h); g.lineTo(w * .62, h); g.fill(); g.globalAlpha = 1; g.fillRect(0, h * .86, w, h * .14); g.fillStyle = L.ink; g.font = '700 128px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '8px'; g.translate(w * .27, h * .46); g.scale(p ? -1.35 : 1.35, 1); g.fillText(L.text, 0, 0); g.restore() } })
    const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: .22, metalness: .1, envMapIntensity: 1.1 }), uv = (g, flip, half) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), half + .5 * clamp(flip ? 1 - u.getY(i) : u.getY(i), .004, .996)); return g }
    for (const g of [uv(loft(side(1), false, [0, .1, 0]), true, 0), uv(loft(side(-1), false, [0, .1, 0]), false, .5)]) { const m = new THREE.Mesh(g, pm); m.castShadow = true; this.g.add(m) }
    const k = new Kit(), white = 0xf1ece0, dark = 0x1a1c20, bot = [], dk = []
    for (let i = 0; i <= 34; i++) { const t = Math.min(i / 34, .9995), z = Z0 + LEN * (1 - Math.pow(1 - t, 1.25)), q = (z - Z0) / LEN, w = hw(q), y1 = sheer(q), kk = Math.pow(clamp((q - .5) / .5), 2), wc = w * lerp(.84, .55, kk), y0 = lerp(-.16, y1 - .34, kk), r = [], d = []; for (let j = -5; j <= 5; j++) { const a = Math.abs(j) / 5; r.push([wc * j / 5, lerp(Math.min(keel(q), y0), y0, Math.pow(a, 1.2)), z]); d.push([-w * .93 * j / 5, lerp(.40, y1 - .16, smooth(.62, .8, q)), z]) } bot.push(r); dk.push(d) }
    k.add('gloss', loft(bot, false, [0, 1.5, 0]), white); k.add('rubber', loft(dk, false, [0, -9, 0]), L.deck)
    k.add('gloss', rbox(2.5, .92, .10, .03), L.top, at(0, .30, Z0 + .04))
    for (const s of [-1, 1]) { const inn = []; for (let i = 0; i <= 34; i++) { const z = lerp(Z0 + .06, Z1 - .25, i / 34), q = (z - Z0) / LEN, w = (hw(q) - .02) * s, r = [[w * .93, .36, z], [w, sheer(q) - .02, z]]; inn.push(s > 0 ? r : r.reverse()) } const ig = loft(inn); k.add('gloss', ig, 0xe9e5da); const ib = ig.clone(); ib.index.array.reverse(); ib.computeVertexNormals(); k.add('gloss', ib, 0xe9e5da) }
    for (const s of [-1, 1]) { const rail = [], pipe = []; for (let i = 0; i <= 40; i++) { const t = i / 40, z = Z0 + LEN * (1 - Math.pow(1 - t, 1.6)) * .998, q = (z - Z0) / LEN; rail.push([hw(q) * s, sheer(q) + .01, z]); if (q > .55) pipe.push([(hw(q) - .06) * s, sheer(q) + .34 * smooth(.55, .66, q), z]) } k.tube('rubber', rail, .055, dark, 70, 8); k.tube('metal', pipe, .017, 0xe0e3e5, 40, 7); for (let i = 1; i < pipe.length; i += 5) k.rod('metal', [pipe[i][0], pipe[i][1] - .34, pipe[i][2]], pipe[i], .012, .012, 0xe0e3e5, 6) }
    // centre console, seat, T-top
    k.add('gloss', rbox(.95, .95, .62, .09, 4), white, at(0, .85, .55)); k.add('gloss', rbox(.86, .24, .44, .06, 4), white, at(0, 1.33, .50, .3)); k.add('rubber', rbox(.76, .20, .03, .015), dark, at(0, 1.33, .30, -.35)); k.add('gloss', rbox(.72, .5, .5, .06), white, at(0, .62, -.80)); k.add('leather', rbox(.78, .14, .54, .06, 4), dark, at(0, .90, -.80)); k.add('leather', rbox(.78, .52, .12, .05, 4), dark, at(0, 1.20, -1.06, -.12))
    for (const sx of [-1, 1]) { k.rod('metal', [sx * .56, .42, .80], [sx * .66, 2.42, .55], .026, .024, 0xd6dadd); k.rod('metal', [sx * .56, .42, -.45], [sx * .66, 2.42, -.75], .026, .024, 0xd6dadd); k.rod('metal', [sx * .60, 1.30, .69], [sx * .60, 1.30, -.58], .016, .016, 0xd6dadd) }
    k.add('gloss', rbox(1.72, .09, 2.15, .04, 4), L.top, at(0, 2.47, -.08)); k.rod('gloss', [.62, 2.5, -.9], [.72, 4.2, -1.15], .012, .004, 0xf4f4f0); k.rod('gloss', [-.62, 2.5, -.9], [-.70, 3.5, -1.05], .012, .004, 0xf4f4f0); k.add('gloss', new THREE.CylinderGeometry(.24, .26, .14, 26), white, at(0, 2.60, -.55))
    k.add('rubber', rbox(1.18, .06, .20, .02), dark, at(0, 2.55, .42)); { const w = new Kit(); w.add('rubber', new THREE.TorusGeometry(.17, .016, 10, 32), dark, at(0, 1.27, .22, -.5)); this.g.add(w.group()) }
    for (const x of [-.42, .42]) { k.add('gloss', rbox(.36, .56, .54, .13, 5), kind === 'warden' ? 0x1b1d20 : 0xf1ece0, at(x, .98, Z0 - .34)); k.add('gloss', rbox(.365, .05, .55, .02), kind === 'warden' ? 0xd9ae4a : 0xe2501c, at(x, .84, Z0 - .34)); k.add('gloss', rbox(.17, 1.1, .28, .06, 4), dark, at(x, .18, Z0 - .34)) }
    if (kind === 'rescue') { for (const s of [-1, 1]) { k.add('gloss', new THREE.TorusGeometry(.28, .07, 12, 30), 0xf26a1c, at(s * .60, 1.75, -.1, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) k.add('gloss', new THREE.TorusGeometry(.28, .073, 12, 8, .4), 0xffffff, at(s * .60, 1.75, -.1, 0, Math.PI / 2, i * 1.571 + .6)) } k.add('gloss', rbox(.6, .42, .4, .05), 0xe2501c, at(0, .62, 1.9)); k.add('gloss', rbox(.30, .08, .02, .01), 0xffffff, at(0, .66, 2.105)); k.add('gloss', rbox(.08, .28, .02, .01), 0xffffff, at(0, .66, 2.105)) } else { k.add('gloss', rbox(.85, .38, .42, .05), 0xe8e6dc, at(0, .60, 1.95)); k.add('metal', rbox(.1, .04, .03, .01), 0xb5babd, at(0, .68, 2.17)) }
    // tow post
    k.rod('metal', [0, .4, -2.7], [0, 1.15, -2.7], .045, .045, 0xb9bec2); k.rod('metal', [-.16, 1.02, -2.7], [.16, 1.02, -2.7], .03, .03, 0xb9bec2)
    this.g.add(k.group())
    for (const [i, x] of [[0, -.32], [1, .32]]) { const m = new THREE.Mesh(rbox(.50, .13, .19, .04), new THREE.MeshBasicMaterial({ toneMapped: false })); m.position.set(x, 2.64, .42); this.g.add(m); this.lamps.push(m) }
    const sh = []; for (let i = 0; i <= 14; i++) { const a = lerp(-1.3, 1.3, i / 14), x = Math.sin(a) * .47, z = .50 + Math.cos(a) * .34; sh.push([[x, 1.32, z], [x * .94, 1.66, z - .12], [x * .86, 1.90, z - .2]]) } this.glass.add(new THREE.Mesh(loft(sh), new THREE.MeshStandardMaterial({ color: 0x1b2a30, transparent: true, opacity: .34, roughness: .05, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false })))
    // same person model as the angler, in uniform
    const d = people.driver, c = d.c.slice(); for (let i = 0; i < c.length; i += 3) { const [r, g, b] = [c[i], c[i + 1], c[i + 2]]; const to = r > g * 2.7 ? [L.vest, r / .62] : b > r * 1.7 && b > .06 ? [L.shirt, b / .40] : null; if (to) for (let q = 0; q < 3; q++) c[i + q] = to[0][q] * Math.min(1, to[1]) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(d.i); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: .6 })); m.position.set(0, .95, -.66); m.castShadow = true; this.g.add(m)
    const hat = new Kit(), hc = kind === 'warden' ? 0x9a8152 : 0xf4f4ee; const prof = kind === 'warden' ? [[.215, .768], [.21, .782], [.12, .785], [.108, .80], [.104, .86], [.085, .905], [.04, .925], [0, .915]] : [[.118, .745], [.128, .76], [.126, .80], [.108, .86], [.07, .90], [0, .915]]
    hat.add('leather', new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), 32), hc, at(0, .95, -.66)); if (kind === 'warden') hat.add('leather', new THREE.CylinderGeometry(.110, .112, .022, 28, 1, true), 0x3a2a18, at(0, .95 + .803, -.66)); this.g.add(hat.group())
    this.scene = scene; this.over = over; this.on = false
  }
  show(x, z, h) { this.pos.set(x, 0, z); this.h = h; if (!this.on) { this.scene.add(this.g); this.over.add(this.glass); this.on = true } this.place() }
  hide() { if (this.on) { this.scene.remove(this.g); this.over.remove(this.glass); this.on = false } }
  local(x, y, z, out = new V()) { return out.set(x, y, z).applyMatrix4(this.g.matrixWorld) }
  place() { const t = this.t, w = swell(this.pos.x, this.pos.z), pl = smooth(5, 11, this.v); this.g.position.set(this.pos.x, w.y + Math.sin(t * 1.2) * .02 + pl * .16, this.pos.z); this.g.rotation.set(this.pitch + w.p(this.h), this.h, this.roll + w.r(this.h) + Math.sin(t * 1.05) * .015, 'YXZ'); this.g.updateMatrixWorld(true); this.glass.position.copy(this.g.position); this.glass.quaternion.copy(this.g.quaternion) }
  // drive towards a point, slowing to arrive
  go(dt, x, z, vmax, face, arrive = 0) {
    const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz), want = arrive ? Math.min(vmax, Math.max(0, d) * .9) : vmax; const a = d > 1.6 ? Math.atan2(dx, dz) : face ?? this.h, pv = this.v; this.v = damp(this.v, want, 1.4, dt); let turn = clamp(wrapPi(a - this.h), -1, 1) * (d > 1.6 ? 2 : 1.3); this.h += turn * dt * Math.min(1, .35 + this.v / 5)
    if (arrive && d < 9) { const e = 1 - Math.exp(-1.3 * dt); this.pos.x += dx * e; this.pos.z += dz * e; if (face !== undefined) this.h += wrapPi(face - this.h) * (1 - Math.exp(-1.6 * smooth(9, 2, d) * dt)) } else { this.pos.x += Math.sin(this.h) * this.v * dt; this.pos.z += Math.cos(this.h) * this.v * dt }
    this.pitch = damp(this.pitch, -(smooth(1.5, 5, this.v) * .09 - smooth(6, 12, this.v) * .05), 2.5, dt); this.roll = damp(this.roll, -turn * .12 * smooth(3, 10, this.v), 3, dt); this.acc = this.v - pv; return d
  }
  update(dt, fx) {
    this.t += dt; this.place(); const f = Math.floor(this.t * 5) % 4, C = this.L.lights; this.lamps.forEach((m, i) => { const on = f === i * 2 || (this.kind === 'rescue' && f === i * 2 + 1); m.material.color.setRGB(...(on ? C[i] : [.12, .05, .05])) })
    this.wt += this.v * dt; if (this.wt > .4) { this.wt = 0; const s = clamp(this.v / 9), p = new V(); this.local(0, 0, -3.7, p); fx.rip.drop(p.x, p.z, .8, -.05 * s, .05 + .5 * s); for (const q of [-1, 1]) { this.local(q * 1.05, 0, -.6, p); fx.rip.drop(p.x, p.z, .55, .05 * s, .03 + .3 * s) } if (this.v > 3) fx.wake(this, this.v, smooth(5, 11, this.v)) }
  }
}

const TALK = ['Morning', 'Afternoon', 'Evening']
export class Duty {
  constructor(g, people) { Object.assign(this, g); this.people = people; this.st = 'idle'; this.over = 0; this.cool = 0; this.trail = []; this.b = {}; this.ca = 0; const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xe9dcae, roughness: .9 })); m.visible = false; m.frustumCulled = false; this.rope = m; this.scene.add(m) }
  get busy() { return this.st !== 'idle' && this.st !== 'leave' }
  get(kind) { return this.b[kind] ||= new Patrol(this.scene, this.overScene, this.people, kind) }
  zone(x, z) { return NOWAKE.find(n => Math.hypot(x - n.x, z - n.z) < n.r) }
  clear(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); if (depth(x, z) < 1.1 || this.boat.blocks.some(b => x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2)) return false } return true }
  // ---- called every frame
  update(dt, hud, tod) {
    this.hud = hud; const { boat } = this, P = boat.pos, sp = Math.abs(boat.v); this.t = (this.t || 0) + dt; this.cool = Math.max(0, this.cool - dt)
    if (hud.mode === 'drive') { const T = this.trail, l = T[T.length - 1]; if (depth(P.x, P.z) > 1.2 && (!l || Math.hypot(l[0] - P.x, l[1] - P.z) > 1)) { T.push([P.x, P.z]); if (T.length > 60) T.shift() } }
    const z = this.in = hud.mode === 'drive' ? this.zone(P.x, P.z) : null, fast = z && sp > 3.8; this.fast = fast
    if (z && z !== this.last) { if (!this.busy) hud.toast(sp > 3.8 ? 'No-wake zone. Ease off to 8 mph or the warden will come.' : 'No-wake zone. Stay under 8 mph.', 4200) } this.last = z
    if (this.st === 'idle' && hud.mode === 'drive') { this.over = fast ? this.over + dt : Math.max(0, this.over - dt * .5); if (this.over > 3 && !this.cool) { this.over = 0; this.vs = sp; this.warden() } if (boat.hit) this.aground(boat.hit) } else if (this.st === 'leave' && boat.hit && hud.mode === 'drive') { this.a?.hide(); this.aground(boat.hit) }
    boat.hit = null; if (this.st === 'idle') return
    this[this.st](dt, tod); this.a?.update(dt, this.fx); if (this.a?.on && hud.mode === 'scene') engine(this.a.v * .8, this.a.v > .5 ? .4 : .05)
  }
  set(st) { this.st = st; this.t = 0 }
  // ---- warden
  warden() {
    const P = this.boat.pos, h = this.boat.h; let best = null; for (const r of [62, 48, 36, 26]) { for (let i = 0; i < 24 && !best; i++) { const a = h + Math.PI + (i % 2 ? 1 : -1) * (i >> 1) * .26, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (this.clear(x, z, P.x, P.z)) best = [x, z, a + Math.PI] } if (best) break }
    if (!best) return; this.a = this.get('warden'); this.a.v = 14; this.a.show(...best); this.n = 0; this.set('chase'); this.hud.event('Game warden!', true); this.hud.toast('Lights behind you. Pull over.', 3600); sfx.siren()
  }
  chase(dt) { const P = this.boat.pos; if ((this.n += dt) > 1.7) { this.n = 0; sfx.siren() } const d = this.a.go(dt, P.x, P.z, Math.max(17, Math.abs(this.boat.v) + 7)); if (d < 15 || this.t > 12) { if (this.t > 12) this.a.pos.set(P.x - Math.sin(this.boat.h) * 14, 0, P.z - Math.cos(this.boat.h) * 14); this.sd = this.pick(); this.begin(); this.set('stop') } }
  pick() { const P = this.boat.pos, h = this.boat.h, q = s => depth(P.x + Math.cos(h) * s * 3.4, P.z - Math.sin(h) * s * 3.4), near = s => Math.hypot(this.a.pos.x - P.x - Math.cos(h) * s * 3.4, this.a.pos.z - P.z + Math.sin(h) * s * 3.4); return q(1) < 1 ? -1 : q(-1) < 1 ? 1 : near(1) < near(-1) ? 1 : -1 }
  begin() { const h = this.hud; h.letGo(); h.closeSheet(); h.mode = 'scene'; h.refresh(); this.ca = Math.atan2(this.cam.position.x - this.boat.pos.x, this.cam.position.z - this.boat.pos.z) }
  done() { this.card?.remove(); this.card = null; const h = this.hud; h.mode = 'drive'; h.refresh(); engine(0, 0) }
  side(k = 0) { const { pos: P, h } = this.boat, s = this.sd; return [P.x + Math.cos(h) * s * 3.1 + Math.sin(h) * k, P.z - Math.sin(h) * s * 3.1 + Math.cos(h) * k] }
  stop(dt, tod) {
    this.boat.v = damp(this.boat.v, 0, 1.6, dt); const d = this.a.go(dt, ...this.side(-.4), 13, this.boat.h, 1); if ((d < .5 && this.boat.v < .5) || this.t > 9) {
      const s = this.save, mph = Math.round(this.vs * 2.237), fine = Math.min(TICKET, s.cash), hi = TALK[{ dawn: 0, day: 1, dusk: 2 }[tod]]; this.set('talk')
      const [t, b] = fine ? [`${hi}. I clocked you at ${mph} mph in a no-wake zone. That's a $${TICKET} ticket${fine < TICKET ? `, but I'll take the $${fine} you have` : ''}. Keep it under eight by the docks.`, `Pay $${fine}`] : [`${hi}. That was ${mph} mph in a no-wake zone. Your wallet is empty, so I'll let it slide. Go catch something.`, 'Thanks, officer']
      this.say('Game warden', t, b, () => { if (fine) { s.cash -= fine; sfx.buy() } else sfx.ui(); this.persist(); this.cool = 14; this.done(); this.set('leave') })
    }
  }
  talk(dt) { this.boat.v = damp(this.boat.v, 0, 1.6, dt); this.a.go(dt, ...this.side(-.4), 3, this.boat.h, 1) }
  leave(dt) { const a = this.a, P = this.boat.pos; if (this.t < .1 || depth(a.pos.x + Math.sin(this.lh) * 16, a.pos.z + Math.cos(this.lh) * 16) < 1.4) { let m = -1e9; for (let i = 0; i < 16; i++) { const h = a.h + (i % 2 ? 1 : -1) * (i >> 1) * .4; let q = 99; for (const r of [6, 12, 20, 30, 42]) q = Math.min(q, depth(a.pos.x + Math.sin(h) * r, a.pos.z + Math.cos(h) * r)); const s = Math.min(q, 2) - i * .04 + Math.min(12, Math.hypot(a.pos.x + Math.sin(h) * 14 - P.x, a.pos.z + Math.cos(h) * 14 - P.z)) * .08; if (s > m) { m = s; this.lh = h } } } a.go(dt, a.pos.x + Math.sin(this.lh) * 20, a.pos.z + Math.cos(this.lh) * 20, this.t < 2 ? 4 : 15); if (Math.hypot(a.pos.x - P.x, a.pos.z - P.z) > 95 || this.t > 16) { a.hide(); this.set('idle') } }
  // ---- rescue
  back(s) { // the way we came in, measured in metres from the rocks
    const P = this.p0, T = this.path; let l = 0, a = [P.x, P.z]; for (const p of T) { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (l + d >= s) { const t = (s - l) / d; return [lerp(a[0], p[0], t), lerp(a[1], p[1], t)] } l += d; a = p } const q = T[Math.max(0, T.length - 4)] || a; let dx = a[0] - P.x, dz = a[1] - P.z; const n = Math.hypot(dx, dz) || 1; let e = s - l, x, z; do { x = a[0] + dx / n * e; z = a[1] + dz / n * e; e -= 1 } while (e > 0 && depth(x, z) < 1.1); return [x, z] }
  aground(hit) {
    const b = this.boat; this.p0 = b.pos.clone(); this.path = this.trail.slice().reverse(); if (!this.path.length) { let m = 0, q = null; for (let i = 0; i < 24; i++) { const a = i * .262, d = depth(b.pos.x + Math.sin(a) * 14, b.pos.z + Math.cos(a) * 14); if (d > m) { m = d; q = a } } this.path = [[b.pos.x + Math.sin(q) * 14, b.pos.z + Math.cos(q) * 14]] }
    b.v = 0; b.frozen = true; this.h0 = b.h; this.cs = 0; this.hitS = hit.rock ? 1 : .7; this.sgn = Math.random() < .5 ? -1 : 1; this.begin(); this.set('crash'); sfx.crunch(); this.fx.splash(hit.x, hit.z, 1.6); this.fx.splash(hit.x + 1, hit.z, 1); this.hud.event(hit.rock ? 'You hit the rocks!' : 'You ran aground!', true)
  }
  crash(dt) { const b = this.boat; b.ag = damp(b.ag, this.hitS, 7, dt); b.agr = this.sgn * b.ag; if (this.t > 1.5) { const [x, z] = this.back(56), [x1, z1] = this.back(40); this.a = this.get('rescue'); this.a.v = 13; this.a.show(x, z, Math.atan2(x1 - x, z1 - z)); sfx.horn(); this.hud.toast('Rescue boat on the way.', 3600); this.set('come') } }
  come(dt) { const [x, z] = this.back(10.5), [px, pz] = this.back(4), out = Math.atan2(x - px, z - pz); const d = this.a.go(dt, x, z, 13, out, 1); if ((d < 1 && Math.abs(wrapPi(out - this.a.h)) < .4) || this.t > 13) { this.set('hitch'); this.hud.toast('Hang tight, we\'ll pull you off.', 3000); sfx.hook() } }
  hitch(dt) { this.a.go(dt, ...this.back(10.5), 2, undefined, 1); this.tie(clamp(this.t / .9), .5); if (this.t > 1.8) { this.set('tow'); sfx.horn() } }
  tow(dt) {
    const b = this.boat, T = 6.5, u = clamp(this.t / T), s = 13 * u * u * (3 - 2 * u); const [x, z] = this.back(s), [ax, az] = this.back(10.5 + s); b.pos.x = x; b.pos.z = z; const slip = smooth(.08, .42, u); b.ag = this.hitS * (1 - slip) + Math.sin(this.t * 16) * .06 * (1 - slip) * smooth(0, .1, u); b.agr = this.sgn * b.ag; if (u < .4 && Math.random() < dt * 9) { this.fx.splash(b.pos.x + Math.sin(b.h) * 2.6, b.pos.z + Math.cos(b.h) * 2.6, .5); if (Math.random() < .3) sfx.bump() }
    const [bx, bz] = this.back(12.5 + s); this.a.go(dt, ax, az, 5, Math.atan2(bx - ax, bz - az), 1); this.a.v = 3 * Math.sin(u * Math.PI) + .3; this.tie(1, u < .9 ? 0 : (u - .9) * 6); if (u >= 1) { this.rope.visible = false; b.ag = 0; b.agr = 0; this.set('free'); const fee = this.fee = Math.min(TOW, this.save.cash); this.say('Rescue boat', fee ? `There you go, floating again. The tow is $${TOW}${fee < TOW ? `, but $${fee} will do` : ''}. Give the shallows some room.` : 'There you go, floating again. Your wallet is empty, so this one is on us. Give the shallows some room.', fee ? `Pay $${fee}` : 'Thank you!', () => this.finish()) }
  }
  free(dt) { const b = this.boat, [x, z] = this.back(13), [px, pz] = this.back(8), out = Math.atan2(x - px, z - pz) + .5; b.h += wrapPi(out - b.h) * (1 - Math.exp(-.8 * dt)); const [ax, az] = this.back(23.5); this.a.go(dt, ax + Math.cos(out) * 3, az - Math.sin(out) * 3, 3, undefined, 1); }
  finish() { const b = this.boat; this.save.cash -= this.fee; this.fee ? sfx.buy() : sfx.ui(); this.persist(); b.frozen = false; b.v = 0; b.ag = b.agr = 0; this.trail = []; this.done(); this.set('leave') }
  tie(k, slack) { // rope from our stern cleat to the tow post
    const p = this.a.local(0, 1.08, -2.7), q = this.boat.local(0, .62, -2.75), e = p.clone().lerp(q, k), P = []; for (let i = 0; i <= 14; i++) { const t = i / 14, v = p.clone().lerp(e, t); v.y -= Math.sin(t * Math.PI) * (.12 + slack * .9); P.push(v) } this.rope.geometry.dispose(); this.rope.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 24, .026, 6); this.rope.visible = true }
  say(who, text, btn, f) { this.card?.remove(); const e = this.card = document.createElement('div'); e.className = 'duty'; e.innerHTML = '<h3></h3><p></p><button class="pay"></button>'; e.querySelector('h3').textContent = who; e.querySelector('p').textContent = text; const b = e.querySelector('button'); b.textContent = btn; b.onclick = () => { b.onclick = null; f() }; this.hud.root.append(e); sfx.ui() }
  // slow orbit that keeps both boats in view
  aim(C, L, dt, asp) { const b = this.boat.pos, a = this.a?.on ? this.a.pos : b; const talk = this.st === 'talk' || this.st === 'stop', d = Math.min(26, Math.hypot(a.x - b.x, a.z - b.z)), k = talk ? .5 : clamp(18 / Math.max(18, d)) * .5; L.set(lerp(b.x, a.x, k), .9, lerp(b.z, a.z, k)); if (talk && this.sd) { const w = this.boat.h + this.sd * 2.35; this.ca += wrapPi(w - this.ca) * (1 - Math.exp(-.9 * dt)) } else if (this.st === 'come' || this.st === 'hitch') { const w = Math.atan2(a.x - b.x, a.z - b.z); if (!this.cs) { const q = s => depth(b.x + Math.sin(w + s * 1.45) * 12, b.z + Math.cos(w + s * 1.45) * 12) - Math.abs(wrapPi(w + s * 1.45 - this.ca)); this.cs = q(1) > q(-1) ? 1 : -1 } this.ca += wrapPi(w + this.cs * 1.3 - this.ca) * (1 - Math.exp(-1.6 * dt)) } else this.ca += dt * .10; const r = (talk ? 7.6 : 9 + d * .35) * (asp < 1 ? 1.5 : 1); C.set(L.x + Math.sin(this.ca) * r, talk ? 2.7 : 3.4 + d * .06, L.z + Math.cos(this.ca) * r); let g = 0; while (depth(C.x, C.z) < .5 && g++ < 12) C.y += .35; if (this.st === 'crash') { const s = Math.max(0, .5 - this.t) * .35; C.x += Math.sin(this.t * 60) * s; C.y += Math.cos(this.t * 47) * s } if (this.card) { if (asp > 1) { const q = r * .20 * Math.min(2, asp); L.x += Math.cos(this.ca) * q; L.z -= Math.sin(this.ca) * q } else L.y -= 1.2 } }
}
