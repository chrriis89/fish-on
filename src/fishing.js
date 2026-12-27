// Cast, retrieve, bite, swing, fight, land.
import * as THREE from 'three'
import { clamp, lerp, damp, smooth, wrapPi } from './util.js'
import { depth, spotAt, REAL } from './lake.js'
import { SPECIES, TK, RODS, WT, LN, LINES, SHALLOW } from './species.js'
import { lureModel, bobber, rodModel, ROD_LEN } from './lures.js'
import { fishMesh, sizeUp } from './fish.js'
import { SEA, BIG } from './place.js'
import { seaY } from './sea.js'
import { isSea } from './seafish.js'
import { sfx, dragSound, haptic } from './audio.js'
import { Sabiki } from './bait.js'
const V = THREE.Vector3
export class Fishing {
  constructor(g) { // g: { scene, over, cam, boat, school, fx, line, save, ui }
    Object.assign(this, g); this.state = 'off'; this.lure = new V(); this.yaw = 0; this.pitch = -.12; this.lean = 0; this.bow = 0; this.reel = 0; this.spin = 0; this.T = 0; this.bob = bobber(); this.bob.visible = false; this.bob.scale.setScalar(1.7); this.over.add(this.bob); this.lureG = new THREE.Group(); this.scene.add(this.lureG); this.foot = new V(); this.sw = 0; this.kick = new V(); this.zoom = 58; this.hold = new THREE.Group(); this.cam.add(this.hold); this.lookT = 0; if (SEA) this.sab = new Sabiki(this); this.equip(); this.line.visible = false
  }
  get rodD() { return RODS.find(r => r.id === this.save.rod) || RODS[0] }
  // the sabiki rig comes with the commercial license, for catching mackerel on the ocean
  get rig() { return !!this.sab && !!this.save.lic && this.save.rig === 'sabiki' }
  get tk() { return this.rig ? TK.sabiki : TK[this.save.lure] }
  swap() { this.save.rig = this.rig ? null : 'sabiki'; this.toReady(); this.equip() }
  // the sinker on the line, if this lure can carry one
  get wt() { return this.tk.mode === 'top' || this.rig ? null : WT[this.save.wt] || null }
  get ln() { return LN[this.save.ln] || LINES[0] }
  get bobbing() { return this.tk.mode === 'bob' && !this.wt }
  // line out to the fish, counting how far down it is
  get far() { return Math.hypot(this.D, this.dp || 0) }
  equip() {
    this.school.ln = this.ln; this.line.w = this.ln.w; this.line.c.set(this.ln.c)
    const tier = this.rig ? 4 : RODS.indexOf(this.rodD); if (this.tier !== tier) { if (this.rod) this.hold.remove(this.rod.g); this.rod = rodModel(this.boat.handGeo, this.boat.skin, tier); this.rod.g.visible = this.state !== 'off' && this.state !== 'caught'; this.hold.add(this.rod.g); this.tier = tier }
    this.lureG.clear(); this.lureM = lureModel(this.tk.id); this.lureM.scale.setScalar(this.rig ? 1 : 1.9); this.lureG.add(this.lureM); if (this.wt) { const k = this.save.wt === 'w3' ? 1.7 : this.save.wt === 'w2' ? 1.25 : .85; this.lead = lureModel(this.save.wt); this.lead.scale.setScalar(1.7); this.lead.position.set(0, .05 + .03 * k, .11); this.lureG.add(this.lead) } this.lureG.visible = this.state !== 'off'
  }
  enter() { this.state = 'ready'; this.yaw = this.boat.h; this.pitch = -.16; this.rod.g.visible = true; this.lureG.visible = true; this.line.visible = true; this.pw = 0; this.boat.driver.visible = false }
  exit() { this.cleanup(); this.state = 'off'; this.rod.g.visible = false; this.lureG.visible = false; this.line.visible = false; this.bob.visible = false; this.boat.driver.visible = true; dragSound(0) }
  cleanup() { this.sab?.clear(); if (this.f) { if (this.f.st !== 'hooked') { this.f.st = 'cruise'; this.f.tgt = null } this.f = null } this.bite = 0; this.bob.visible = false }
  onBait(n) { this.ui.on.tank(n, 'rig') }
  // put the rod away while the angler tends the bait tank
  stow(on) { this.toReady(); this.rod.g.visible = this.lureG.visible = this.line.visible = !on; this.bob.visible = false; this.boat.driver.visible = false }
  toReady() { this.cleanup(); this.state = 'ready'; this.T = 0; this.pw = 0; dragSound(0) }
  charge() { if (this.state === 'ready') { if (this.rig && !this.sab.room) { this.ui.toast('Your bait tank is full. Switch to your rod and reel and use some.'); sfx.no(); return } if (this.tk.live && !(this.save.bait[this.tk.id] > 0)) { this.ui.toast(this.tk.tank ? `No ${this.tk.id === 'mack' ? 'mackerel' : 'bluegill'} left in the bait tank. Catch more, or tie on something else.` : `You're out of ${this.tk.name.toLowerCase()}. Open the tackle box to switch.`); sfx.no(); return } this.state = 'charge'; this.pw = 0; this.pt = 0 } }
  release() {
    if (this.state !== 'charge') return; const p = this.pw, R = this.rig ? lerp(4.5, 12, p) : lerp(6, this.rodD.cast, p); let d = R; const sx = Math.sin(this.yaw), sz = Math.cos(this.yaw), f = this.foot; while (d > 3 && depth(f.x + sx * d, f.z + sz * d) < .28) d -= .5
    this.from = this.rod.tip(new V()); this.to = new V(f.x + sx * d, 0, f.z + sz * d); this.ft = 0; this.fT = .55 + d * .026; this.state = 'fly'; this.sw = 1; sfx.cast(); haptic(1)
  }
  land() {
    this.state = 'water'; this.lure.copy(this.to); this.lure.y = this.bobbing ? 0 : -.02; this.rest = 0; this.told = 0; this.onBot = false; this.fx.splash(this.to.x, this.to.z, this.tk.big ? .8 : .4); sfx.plop(this.tk.big ? 1.2 : .8); if (this.rig) this.sab.drop(); this.ot = 0; this.scan = .8; this.nib = 0; this.bite = 0; this.spd = 0; this.ui.bite(false)
    for (const f of this.school.near(this.to.x, this.to.z, 1.4)) if (f.y > -1.6) { f.st = 'flee'; f.t = 1.2; f.fa = Math.atan2(f.x - this.to.x, f.z - this.to.z) }
  }
  swing() {
    this.sw = 1.2; if (this.state !== 'water') return; sfx.hook(); if (this.rig) { this.sab.jig(); return }
    if (this.bite > 0) { const q = this.biteT - this.bite; this.hook(q) } else if (this.f && this.nib > 0) { this.ui.toast('Too soon. Wait for the full take.'); this.reject(null, true) } else { this.haul(.5, this.wt ? -this.lure.y : 0); this.fx.rip.drop(this.lure.x, this.lure.z, .3, -.05, .1); haptic(1); const f = this.f; if (f && f.st === 'follow') { f.tw = (f.tw || 0) + 1; f.int = Math.min(1.2, (f.int ?? 1) + .55); f.lastTw = 0; f.t = Math.min(f.t, f.insp * .6) } }
  }
  // Bring the lure toward the boat by up to s metres. One that is still deep stops a few metres off the bow and comes
  // straight up from there: right under the rod it would hop from side to side and shake the view with it.
  haul(s, down) { const L = this.lure, d = Math.hypot(this.foot.x - L.x, this.foot.z - L.z), k = Math.min(s, d - lerp(1.2, 4.2, clamp((down - .8) / 4))); if (k > 0) L.addScaledVector(this.dirToFoot(), k) }
  dirToFoot() { return new V(this.foot.x - this.lure.x, 0, this.foot.z - this.lure.z).normalize() }
  reject(why, early) { const f = this.f; if (!f) return; f.st = 'flee'; f.t = 1.1; f.fa = Math.random() * 6.28; f.cool = early ? 25 : 16; this.f = null; this.nib = 0; this.bite = 0; this.scan = 1.6; if (why) this.ui.hint(f.sp, why) }
  hook(q) {
    const f = this.f, S = SPECIES[f.sp]; this.bite = 0; this.nib = 0; f.st = 'hooked'; this.perfect = q < .38; this.lb = this.school.weight(f)
    this.mesh = fishMesh(f.sp); const sc = f.m / .643 / S.l * (f.m > 1.2 ? 1 : 1.18) * sizeUp(f.m); this.mesh.scale.setScalar(sc); this.scene.add(this.mesh); this.state = 'fight'
    this.F = BIG ? clamp(S.pull * (.40 + Math.sqrt(this.lb / this.rodD.max) * .72), .28, 1.6) : clamp(S.pull * (.34 + Math.sqrt(this.lb) * .33) / this.rodD.str, .26, 1.75); this.giant = BIG ? smooth(1, 3.4, f.m) : 0; this.dp = Math.max(0, -f.y); this.down = Math.round(this.dp * 3.28); this.wind = S.second || f.legend ? 1 : 0; this.weak = this.ln.up < this.rodD.max ? 'line' : 'rod'; this.big = Math.max(0, this.lb / Math.min(this.ln.up, this.rodD.max) - 1.1); this.inked = !S.squid; this.st = 1; this.T = .5; this.strain = 0; this.slack = 0; this.D = Math.max(4, Math.hypot(f.x - this.foot.x, f.z - this.foot.z)); this.a = Math.atan2(f.x - this.foot.x, f.z - this.foot.z); this.dir = Math.random() < .5 ? -1 : 1; this.mode = 'run'; this.mt = 1.8; this.fy = f.y; this.fh = this.a; this.jump = 0; this.ftm = 0; this.seen = false; this.ran = 0; this.lean = 0
    this.fx.splash(f.x, f.z, .8 + this.F * .5); sfx.splash(.8); haptic(3); this.ui.event(this.perfect ? 'Perfect hookset!' : 'Fish on!'); this.bob.visible = false
    // ocean: a shark may come for a hooked fish (not for sharks, squid or giants). It shows up a few seconds into the fight
    this.shk = null; this.shkAt = SEA && !S.shark && !S.squid && !S.release && f.m < 2.4 && Math.random() < (this.save.sharkSeen ? .4 : .7) ? .3 + Math.random() * .3 : -1   // shows up once the fish has tired to this much stamina, when it is coming in
  }
  end(won, msg) {
    this.sharkGone(); this.scene.remove(this.mesh); this.mesh.material.dispose(); dragSound(0); const f = this.f; this.f = null; this.bite = 0
    if (won) { f.st = 'cruise'; f.tgt = null; f.gone = f.legend ? 900 : f.rover ? 1e9 : 150; f.rest = f.rover ? 6 : 0; this.state = 'caught'; sfx.win(); haptic(3); const s = spotAt(this.boat.pos.x, this.boat.pos.z); this.ui.caught({ sp: f.sp, len: +f.len.toFixed(1), lb: this.lb, legend: !!f.legend, down: this.down, lure: this.tk.id, live: !!this.tk.live, spot: s?.id === f.spot ? f.spot : (f.spot || s?.id), time: this.tod }); this.showFish(f) } else { f.st = 'flee'; f.t = 1.6; f.fa = this.a; f.cool = 45; f.x = this.mesh.position.x; f.z = this.mesh.position.z; this.ui.event(msg, true); sfx.lose(); this.state = 'ready'; this.pw = 0; this.T = 0 }
  }
  showFish(f) { this.cm = fishMesh(f.sp); this.cm.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.onBeforeCompile = this.cm.material.onBeforeCompile; o.material.envMapIntensity = 2.6; if (o.material.map) { o.material.emissive.set(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = this.tod === 'day' ? .22 : .24 } } }); const S = SPECIES[f.sp]; this.roll = S.flatfish ? 1.15 : 0; this.cms = f.m / .643 / S.l; this.cml = f.m; this.scene.add(this.cm); if (!this.fist) { this.fist = new THREE.Mesh(longArm(this.boat.handGeo), this.boat.skin); this.fist.frustumCulled = false; this.fist.rotation.order = 'YXZ' } this.scene.add(this.fist); this.side = f.m > 1.35; this.fist.visible = !this.side; if (isSea(f.sp)) this.cm.material.emissiveIntensity *= this.side ? .8 : .3; if (this.side) this.cm.material.envMapIntensity = 1.8; this.ct = 0; this.rod.g.visible = false; this.lureG.visible = false; this.line.visible = false; this.cp0 = this.pitch }
  hideFish() { if (this.cm) { this.scene.remove(this.cm, this.fist); this.cm.material.dispose(); this.cm = null } this.rod.g.visible = true; this.lureG.visible = true; this.line.visible = true; this.toReady() }
  look(dx, dy) { if (this.state === 'fight' || this.state === 'caught') return; this.lookT = 2.2; const k = this.zoom / 58; this.yaw -= dx * .0052 * k; this.pitch = clamp(this.pitch - dy * .0042 * k, -1.25, .35) }

  update(dt, inp, tod) {
    this.tod = tod; const { boat, cam, rod } = this; if (this.state === 'off') return
    boat.local(0, .56, 2.25, this.foot)
    // reel input: thumb circle speed in turns per second
    this.spin = damp(this.spin, inp.reel, 9, dt); const turns = this.spin; const v = turns * 1.02 * this.rodD.reel; this.crankA = (this.crankA || 0) + turns * 6.283 * dt; rod.crank.rotation.x = this.crankA
    this.lean = damp(this.lean, inp.lean, 9, dt); this.bow = damp(this.bow, inp.bow, 10, dt); this.sw = Math.max(0, this.sw - dt * 2.6)
    if (this.state === 'charge') { this.pt += dt; this.pw = .5 - .5 * Math.cos(Math.min(this.pt * 2.3, 1e9)) }
    if (this.state === 'fly') { this.ft += dt; const t = Math.min(1, this.ft / this.fT); this.lure.lerpVectors(this.from, this.to, t); this.lure.y = lerp(this.from.y, 0, t) + Math.sin(t * Math.PI) * (1.2 + this.fT * 1.7); if (t >= 1) this.land() }
    if ((this.rt2 = (this.rt2 || 0) - dt) <= 0 && this.state !== 'fight' && this.state !== 'caught' && !this.bite && !this.rig) { this.rt2 = .7; const w = this.state === 'water', a = w ? this.lure : this.foot, k = w ? 0 : 14; this.none = this.school.rove(a.x + Math.sin(this.yaw) * k, a.z + Math.cos(this.yaw) * k, this.tk.id, this.wt?.id, this.boat); if (w && this.none === 'deep' && !this.told && this.ot > 3) { this.told = 1; this.ui.toast(`${Math.round(depth(a.x, a.z) * 3.28)} ft deep here, and the fish are down there with it. Tie on a sinker, or head for a gold ring.`, 6500) } }
    if (this.state === 'water') this.rig ? this.sab.water(dt, v) : this.water(dt, v)
    if (this.state === 'fight') this.fight(dt, v, turns)
    if (this.state === 'caught') this.pose(dt)
    this.camera(dt); this.visuals(dt)
  }
  water(dt, v) {
    const T = this.tk, L = this.lure, W = this.wt, bob = this.bobbing; this.ot += dt; this.spd = damp(this.spd, v, 5, dt); const bot = depth(L.x, L.z)
    if (v > .02) this.haul(v * dt * (W ? lerp(.8, .22, clamp(-L.y / 6)) : 1), W ? -L.y : 0)
    const dist = Math.hypot(L.x - this.foot.x, L.z - this.foot.z); if (dist < 1.9 && !this.bite && (!W || L.y > -1.5)) { this.toReady(); return }
    if (W) { // the lead takes it down; winding lifts it, resting lets it settle again
      const to = -bot + .12; if (v > .15) { L.y = Math.min(-.3, L.y + v * 1.1 * (REAL ? 1 - L.y / 40 : 1) * dt); this.rest = 1.8 } else if ((this.rest -= dt) <= 0) L.y -= W.rate * (L.y < -W.max ? .7 : 1) * (REAL ? 1 - L.y / 70 : 1) * dt; L.y = Math.max(L.y, to); this.ly = L.y
      const was = this.onBot; this.onBot = L.y <= to + .05; if (this.onBot && !was) { haptic(1); if (bot > 12 && !this.save.bot) { this.save.bot = 1; this.ui.toast(`On the bottom, ${Math.round(bot * 3.28)} ft down. Wait for a bite, or reel up a little and let it drop again.`, 5500) } }
    } else if (T.mode === 'bob') { this.ly = -Math.min(T.run, bot - .15); L.y = 0 } else if (T.mode === 'top') { L.y = .0; if (v > .5 && Math.random() < dt * 5) { this.fx.rip.drop(L.x, L.z, .16, -.07, .15); if (T.id.includes('pop') && Math.random() < .4) { sfx.plop(.4); this.fx.splash(L.x, L.z, .12) } } } else { const run = T.mode === 'bottom' ? bot - .06 - Math.min(.5, v * .28) : v > .25 ? Math.min(T.run, bot - .12) : Math.min(T.run * 1.5 + .6, bot - .08); const rate = T.mode === 'bottom' ? 1.1 * (REAL ? 1 - L.y / 30 : 1) : v > .25 ? 1.3 : .55; const y = -run; L.y += clamp(y - L.y, -rate * dt, 1.4 * dt) }
    const ld = bob ? -this.ly : -L.y; const lp = this.lp ||= new V(); lp.set(L.x, bob ? this.ly : L.y, L.z)
    if (bot < SHALLOW && !this.f) { if (!this.told) { this.told = 1; this.ui.toast('Too shallow here. Fish need at least 3 ft of water. Cast somewhere deeper.') } return }
    const falling = W && !this.onBot && this.rest <= 0 && bot > 25; if (falling) this.ot = Math.min(this.ot, 6) // on a long drop, fish near the top let it go by
    if (!this.f) {
      this.scan -= dt; if (this.scan <= 0) { this.scan = .3; let best = null, bs = 0; const R = this.ot > 5 ? 26 : 11; for (const f of this.school.near(L.x, L.z, R)) { if (f.st !== 'cruise' || f.cool > 0 || (falling && !SPECIES[f.sp].deep && f.dep < bot - 8) || (T.min && this.school.weight(f) < T.min) || (f.legend && Math.random() > .06)) continue; const q = this.school.appeal(f, T.id, ld, v, this.tod, bot, W); const s = q.a * (1.15 - Math.hypot(f.x - L.x, f.z - L.z) / R * .7) * (.6 + Math.random() * .8); if (s > bs) { bs = s; best = f; this.q = q } } if (best && Math.random() < clamp(.16 + bs * .42) * (this.ot > 5 ? 1.25 : 1)) { this.f = best; best.st = 'follow'; best.t = 0; best.insp = .5 + Math.random() * 1.6; best.need = 1 + (Math.random() * (T.live ? 2 : 3) | 0); best.tw = 0; best.int = 1; best.lastTw = 9; this.ui.coach('twitch') } else if (this.ot > 20) { this.ot = 7; this.ui.quiet() } }
    } else {
      const f = this.f, dx = lp.x - f.x, dz = lp.z - f.z, dy = Math.abs(lp.y - f.y), d = Math.hypot(dx, dz, dy > 1.2 ? dy : 0), hl = f.m * .55
      if (this.bite > 0) { this.bite -= dt; f.x = lp.x - Math.sin(f.h) * hl; f.z = lp.z - Math.cos(f.h) * hl; f.y = damp(f.y, lp.y - .25, 3, dt); f.h += Math.sin(this.ot * 9) * dt * 2; f.amp = .05; if (T.mode === 'bob') this.ly -= 0; if (Math.random() < dt * 6) this.fx.rip.drop(L.x, L.z, .22, -.07, .08); if (this.bite <= 0) { this.ui.toast('It let go. Tap SWING the moment it takes.'); this.ui.bite(false); sfx.lose(); if (T.live) this.useBait(); this.reject(null, true) } return }
      const m = f.m * .5 + .16; const back = f.h; this.school.steer(f, lp.x - Math.sin(back) * hl * .4, clamp(lp.y - .06, -bot + .15, -.12), lp.z - Math.cos(back) * hl * .4, d > 5 ? 2.4 : d > m + .5 ? 1.35 + v * .7 : Math.max(.12, v * .95), dt, 4)
      // a lure that just sits loses the fish; a twitch (tap TWITCH) wakes it up, and it strikes on the pause after enough of them
      f.lastTw = (f.lastTw ?? 9) + dt
      if (f.need) { f.int = (f.int ?? 1) - dt * (v > .25 ? .07 : T.live ? .2 : .3); if (f.int <= 0) { this.reject('twitch'); return } }
      const ready = !f.need || (f.tw >= f.need && f.lastTw < 1.8)
      if (d < m + .55) { f.t += dt; if (f.t > f.insp && (ready || this.nib > 0)) { const q = this.school.appeal(f, T.id, ld, v, this.tod, bot, W); if (this.nib > 0) { this.nibT -= dt; if (this.nibT <= 0) { this.nib--; if (this.nib > 0) this.nibble(); else this.take() } } else if (Math.random() < clamp(.12 + q.a * .82, .05, .97)) { this.nib = 1 + (T.live ? 1 + (Math.random() * 2 | 0) : Math.random() < .5 ? 1 : 0); this.nibT = .1 } else this.reject(q.a < .75 ? q.why : null) } } else f.t = Math.max(0, f.t - dt * .3)
      if (dist < 3.4 && this.f && !this.bite && Math.random() < dt * .8) this.reject(null)
    }
  }
  nibble() { this.nibT = .28 + Math.random() * .5; sfx.nibble(); this.fx.rip.drop(this.lure.x, this.lure.z, .15, -.06); this.dip = .35; haptic(1) }
  take() { const f = this.f; this.biteT = this.bite = lerp(1.75, 1.2, clamp(f.len / 40)); this.dip = 1; this.fx.splash(this.lure.x, this.lure.z, this.tk.mode === 'top' ? .5 + f.m * 1.2 : .22); sfx.splash(this.tk.mode === 'top' ? .8 : .3); sfx.bite(); haptic(2); this.ui.bite(true) }
  useBait() { const b = this.save.bait; b[this.tk.id] = Math.max(0, (b[this.tk.id] || 0) - 1); this.ui.refresh() }
  fight(dt, v, turns) {
    const f = this.f, S = SPECIES[f.sp], M = this.mesh; this.ftm += dt; const tired = this.st <= 0; const F = tired ? .14 : this.F * lerp(.62, 1, this.st)
    this.mt -= dt; if (tired && this.wind) { this.wind = 0; this.st = .42; this.mode = 'run'; this.mt = 2.4; this.dir *= -1; this.ui.event('Second wind!'); this.fx.splash(M.position.x, M.position.z, 1.4); sfx.splash(1); return }
    if (this.mt <= 0 && this.jump <= 0) { const r = Math.random(); if (tired) { this.mode = 'tired'; this.mt = 2 } else if (S.jumps && r < .24 * S.jumps && this.ran > 1 && this.dp < 3 && this.D < (BIG ? 60 : 34)) { this.mode = 'jump'; this.jump = 1.15; this.jT = 0; this.bowed = false; this.mt = 1.2; this.ui.jump(true) } else if (r < .68) { this.mode = 'run'; this.mt = lerp(1.3, 3.1, Math.random()) * (this.ran ? 1 : .8); if (Math.random() < .72) this.dir *= -1; this.ran++ } else { this.mode = 'hold'; this.mt = lerp(1.2, 2.6, Math.random()) } }
    if (tired && this.mode === 'run') { this.mode = 'tired'; this.mt = 2 } // a spent fish stops pulling at once, so leaning on it can't go slack
    const run = this.mode === 'run', m = clamp(-this.lean * this.dir * -1, -1, 1) // lean is opposite the run when they differ in sign on screen
    // T is the balance needle. Reeling pushes it right, easing off lets it fall left, and the fish keeps knocking it about.
    const w = this.half = BIG || this.F > .5 ? lerp(.27, .19, clamp((this.F - .3) / 1.2)) : .28, lo = this.lo = .67 - w, hi = this.hi = .67 + w, kF = Math.min(1.1, .62 + F * .4)
    let T = tired ? .20 : run ? .42 + .30 * F : .24 + .15 * F; const rr = clamp(turns / 3.2, 0, 1.25); T += rr * (tired ? .74 : run ? .80 : .86) * kF + (tired ? .025 : .05 + .05 * F) * (Math.sin(this.ftm * 2.7) + Math.sin(this.ftm * 4.9 + 1) * .6); if (run) T -= m * (m > 0 ? .20 : .26)
    if (this.mode === 'jump') { this.jT += dt; if (inp_bow(this)) this.bowed = true; T = this.bowed ? .28 : .55 + this.jT * .5; this.jump -= dt; if (this.jump <= 0) { this.ui.jump(false); if (this.bowed) { this.st -= .16; this.ui.event('Good bow!') } else if (Math.random() < (this.perfect ? .16 : .34) * clamp(.5 + F * .5)) { this.end(false, 'It threw the hook in the air'); return } this.fx.splash(M.position.x, M.position.z, 1 + this.F * .6); sfx.splash(1.1); this.mode = 'hold'; this.mt = 1 } }
    if (this.big && !tired) T += Math.min(.55, this.big * .30) * (run || rr > .2 ? 1 : .35) // more fish than the line was built for
    this.T = damp(this.T, Math.max(0, T), 4.2, dt)
    const soft = lerp(.62, 1, clamp(this.F / .9)), air = this.mode === 'jump' || this.ftm < 1.4
    this.strain = clamp(this.strain + (this.T > hi ? dt * soft * Math.min(.44, .20 + (this.T - hi) * 1.1) : -dt * .5)); this.slack = clamp(this.slack + (this.T < lo && !air ? dt * soft * (tired ? .6 : 1) * (.24 + (lo - this.T) * 1.0) : -dt * .6))
    { const bad = Math.max(this.strain, this.slack); if (bad > .35) { this.alarm = (this.alarm || 0) - dt; if (this.alarm <= 0) { this.alarm = lerp(.34, .10, bad); sfx.tick(); if (bad > .6) haptic(1) } } }
    if (this.strain >= 1) { sfx.snap(); this.end(false, `Too fast! The ${this.weak} snapped`); this.ui.toast(!this.big ? `Ease off the reel when the needle climbs right. Your ${this.weak === 'line' ? 'line is retied' : 'spare tip is on'}, no charge.` : this.weak === 'line' ? `That fish was too heavy for ${this.ln.test} lb line. Tie on a heavier one in the tackle box, or buy some at Sully's.` : `That fish was too heavy for a ${this.rodD.max} lb rod. Bigger rods land bigger fish.`, 6500); return } if (this.slack >= 1) { this.end(false, 'Too slow! It shook the hook'); this.ui.toast('Keep winding so the needle stays out of the left side.', 6500); return }
    const zone = this.T > lo && this.T < hi ? 1 : 0; this.zone = zone; if (!tired) this.st = Math.max(0, this.st - dt * (.022 + .058 * zone + (run ? .045 * Math.max(0, m) : 0) + (this.perfect ? .008 : 0)) / (.28 + this.F * 1.6) / (f.legend ? 1.6 : 1) / (1 + this.giant * .55))
    const out = run ? (1.0 + 2.0 * F) * (1 - .5 * Math.max(0, m)) * (1 - rr * .45) : this.mode === 'jump' ? .3 : 0; let dD = (out - (run ? v * .22 : v * lerp(1, .55, F * this.st))) * (BIG && run ? 1 + this.giant * .45 : 1) * dt
    if (this.dp > 1.2) { const b = depth(f.x, f.z) - .4; if (dD < 0) { this.dp += dD * (1.6 + this.dp / 22); dD *= .3 } else { this.dp += dD * .7; dD *= .5 } this.dp = clamp(this.dp, 0, Math.max(0, b)) } // hooked deep: it has to come up before it comes in
    this.D = clamp(this.D + dD, 1.4, BIG ? 78 : 42); dragSound(run ? clamp(out * .35) * clamp(1.2 - rr) : 0)
    const lat = (run ? 1.5 + 1.9 * F : this.mode === 'jump' ? 1 : tired ? .15 : .5) * (1 - .55 * Math.max(0, run ? m : 0)); let na = this.a + this.dir * lat / Math.max(3.5, this.D) * dt; let x = this.foot.x + Math.sin(na) * this.D, z = this.foot.z + Math.cos(na) * this.D; if (depth(x, z) < .7) { this.dir *= -1; na = this.a; let g = 0; while (depth(this.foot.x + Math.sin(na) * this.D, this.foot.z + Math.cos(na) * this.D) < .7 && this.D > 2.5 && g++ < 6) this.D -= .25 } this.a = na; x = this.foot.x + Math.sin(this.a) * this.D; z = this.foot.z + Math.cos(this.a) * this.D
    const bd = depth(x, z); let ty = tired ? -.10 - f.m * .02 : -Math.min(bd - .3, run ? .45 + F * .5 + f.m * .12 : .32); if (this.mode === 'hold') ty = -.22; if (S.shark && !tired) ty = -.085 * f.m; if (this.dp > 1.2) ty = Math.min(ty, -this.dp)
    if (this.mode === 'jump') { const q = clamp(this.jT / 1.05); this.fy = Math.sin(q * Math.PI) * (.75 + this.F * .35) * (1 + Math.max(0, f.m - 1) * .28) - .1; if (!this.jq && q > .04) { this.jq = 1; this.fx.splash(x, z, 1 + this.F * .5); sfx.splash(1) } } else { this.jq = 0; this.fy = damp(this.fy, ty, this.dp > 1.2 ? 4 : 1.8, dt) }
    const toA = this.a + Math.PI; const head = run ? this.a + this.dir * 1.25 : this.mode === 'jump' ? this.a + this.dir * 1.2 : tired ? toA : toA + Math.sin(this.ftm * 2.2) * .7; this.fh += clamp(wrapPi(head - this.fh), -1, 1) * Math.min(1, dt * 5)
    const amp = tired ? .012 : this.mode === 'jump' ? .13 : run ? .07 : .045; M.userData.bend.x += dt * (tired ? 5 : this.mode === 'jump' ? 30 : run ? 22 : 13); M.userData.bend.y = damp(M.userData.bend.y, amp, 6, dt); M.userData.bend.z = Math.sin(this.ftm * 5) * (this.mode === 'jump' ? .9 : .2)
    M.position.set(x, this.fy + seaY(x, z), z); M.rotation.set(this.mode === 'jump' ? lerp(-1.0, .9, clamp(this.jT)) : 0, this.fh, tired ? damp(M.rotation.z, 1.25, 3, dt) : this.mode === 'jump' ? Math.sin(this.jT * 14) * .8 : Math.sin(this.ftm * 3) * .2, 'YXZ'); f.x = x; f.z = z; f.y = this.fy
    if (this.fy > -.4 && this.mode !== 'jump' && Math.random() < dt * (tired ? 1.2 : 7)) { this.fx.rip.drop(x, z, .28, -.08, .16); if (!tired && Math.random() < .3) { this.fx.splash(x, z, .25 + F * .2); if (Math.random() < .5) sfx.plop(.6) } }
    if (this.shark(dt, x, z, turns)) return
    if (!this.inked && this.dp < 6 && this.D < 34) { this.inked = true; this.ui.ink(); sfx.splash(1); this.fx.splash(x, z, 1.2) }
    if (this.D < 12 + f.m * 3 && !this.seen && this.fy > -1.2) { this.seen = true; this.ui.seen(f) }
    if (this.D < 2.5 + (f.m > 1.15 ? f.m * .3 : 0) && this.dp < 1.7) { if (this.st < .22) { this.useBaitIf(); this.end(true); return } else { this.mode = 'run'; this.mt = 1.8; this.D = 2.9 + (f.m > 1.15 ? f.m * .4 : 0); this.ui.event('It saw the boat!') ; this.fx.splash(x, z, 1) } }
    if (this.ftm > .5) { this.lure.set(x + Math.sin(this.fh) * f.m * .5, this.fy, z + Math.cos(this.fh) * f.m * .5) }
  }
  useBaitIf() { if (this.tk.live) this.useBait() }
  // A shark homes in on the hooked fish from out beyond it. Reel it to the boat before the shark closes the gap; sharks won't come right up to the boat.
  // Returns true if the shark took the fish.
  shark(dt, x, z, turns) {
    if (this.shkAt > 0 && !this.shk && this.st < this.shkAt && this.D > 13 && this.dp < 4) {
      const sp = Math.random() < .15 ? 'white' : Math.random() < .3 ? 'shammer' : 'mako', S = SPECIES[sp], m = sp === 'white' ? 2.3 : sp === 'shammer' ? 1.9 : 1.7
      const mesh = fishMesh(sp); mesh.scale.setScalar(m / .643 / S.l * sizeUp(m)); this.scene.add(mesh)
      this.shk = { sp, m, mesh, g: 12 + Math.random() * 4, spd: (sp === 'white' ? 3.35 : 3.1) * (.95 + Math.random() * .1), w: Math.random() * 6, h: 0 }; this.shkAt = -1
      this.save.sharkSeen = 1; this.ui.event(`Shark! Reel in fast!`, true); this.ui.toast(`A ${S.name.toLowerCase()} is after your fish. Wind hard and ride the red if you have to: get it to the boat before the shark gets it.`, 6000); sfx.splash(1); haptic(3)
    }
    const k = this.shk; if (!k) return false
    k.g += (1.1 * Math.min(turns, 3.6) - k.spd) * dt;   // the gap closes at the shark's speed; only winding hard (about 3 turns a second, into the red) out-paces it
    k.w += dt
    const d = this.D + k.g, wob = Math.sin(k.w * 1.3) * Math.min(1, k.g / 6) * .35, a = this.a + wob / Math.max(4, d), sx = this.foot.x + Math.sin(a) * d, sz = this.foot.z + Math.cos(a) * d, sy = -.13 * k.m + seaY(sx, sz)
    const M = k.mesh, hd = Math.atan2(x - sx, z - sz); k.h += clamp(wrapPi(hd - k.h), -1, 1) * Math.min(1, dt * 4); M.position.set(sx, sy, sz); M.rotation.set(0, k.h, Math.sin(k.w * 3) * .12, 'YXZ'); M.userData.bend.x += dt * 16; M.userData.bend.y = .06
    if (Math.random() < dt * 8) this.fx.rip.drop(sx, sz, .3, -.08, .2)
    if (this.D < 8.5) { this.sharkGone(); this.ui.event('The shark turned away!'); return false }
    if (k.g <= 0) { this.fx.splash(x, z, 2.2); sfx.splash(1.3); haptic(3); this.sharkGone(); this.end(false, 'A shark ate your fish!'); this.ui.toast('Next time a shark shows up, reel harder, even into the red. A snapped line costs less than a lost fish.', 6500); return true }
    return false
  }
  sharkGone() { const k = this.shk; if (!k) return; this.scene.remove(k.mesh); k.mesh.material.dispose(); this.shk = null }
  // too big to lift: it lies beside the boat, rolled so its flank shows
  alongside(dt) {
    this.ct += dt; const c = this.cam, S = this.cm, L = this.cml, asp = c.aspect, land = asp > 1.1; let rel = wrapPi(this.yaw - this.boat.h); const want = clamp(rel, -1.55, 1.55); this.yaw += (want - rel) * Math.min(1, dt * 3)
    const vis = Math.tan(c.fov * Math.PI / 360) * 2, dist = Math.max(2.2, L * 1.02 / (vis * (land ? .56 * asp : .98 * asp))), f = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), r = new V(-f.z, 0, f.x), e = 1 - Math.pow(1 - clamp(this.ct / 1.4), 3), t = this.ct
    S.scale.setScalar(this.cms); S.position.copy(c.position).addScaledVector(f, dist).addScaledVector(r, land ? -.17 * asp * vis * dist : 0); S.position.y = seaY(S.position.x, S.position.z) + lerp(-.6, .034, e) * L + Math.sin(t * 1.4) * .02 * L
    S.rotation.set(Math.sin(t * .8) * .03, this.yaw - Math.PI / 2 - .16 + Math.sin(t * .5) * .06, -.50 + Math.sin(t * 1.1) * .08 + (this.roll || 0), 'YXZ'); this.sideP = -Math.atan2(c.position.y - S.position.y + (land ? 0 : dist * .16), dist) + (land ? .10 : 0)
    const b = S.userData.bend; b.x += dt * (t < 2.6 ? 13 : 4); b.y = damp(b.y, t < 2.6 ? .05 : .018, 2, dt); if (Math.random() < dt * (t < 2.6 ? 6 : 1.6)) this.fx.rip.drop(S.position.x + r.x * (Math.random() - .5) * L, S.position.z + r.z * (Math.random() - .5) * L, .34, -.06, .2); if (t < 2.4 && Math.random() < dt * 5) this.fx.splash(S.position.x + r.x * L * .42, S.position.z + r.z * L * .42, .5)
  }
  pose(dt) { if (this.side) return this.alongside(dt); this.ct += dt; const c = this.cam, S = this.cm; const big = clamp(this.cml, .16, 1.35), asp = c.aspect; const vis = Math.tan(c.fov * Math.PI / 360) * 2; const wantW = asp > 1.1 ? .43 * asp : .84 * asp; const dist = Math.max(.42, big * 1.10 / (vis * wantW)); const e = 1 - Math.pow(1 - clamp(this.ct / .9), 3); const yaw = this.yaw; const f = new V(Math.sin(yaw), 0, Math.cos(yaw)), r = new V(-f.z, 0, f.x); S.scale.setScalar(this.cms); S.position.copy(c.position).addScaledVector(f, dist).addScaledVector(r, (asp > 1.1 ? -.175 * asp * vis * dist : 0)); S.position.y += lerp(-.8, asp > 1.1 ? .02 : .09, e) * dist * 1.1 + Math.sin(this.ct * 1.3) * .004; S.rotation.set((asp > 1.1 ? -.50 : -.72) + Math.sin(this.ct * .9) * .03, yaw - Math.PI / 2 - .30 - Math.sin(this.ct * .55) * .16, Math.sin(this.ct * .8) * .05 + (this.roll || 0), 'YXZ'); { const hs = Math.max(lerp(.60, 1, clamp((this.cml - .12) / .25)), dist / .62), mouth = new V(.006, -.004, .300).multiplyScalar(this.cms).applyEuler(S.rotation).add(S.position); this.fist.scale.setScalar(hs); this.fist.quaternion.setFromEuler(E1.set(0, yaw + Math.PI, 0)).multiply(Q1.setFromEuler(E1.set(0, 0, -.42))).multiply(Q1.setFromEuler(E1.set(-.10, -1.25, -.28, 'YXZ'))); E1.order = 'XYZ'; this.fist.position.copy(mouth).addScaledVector(r, .030 * hs); this.fist.position.y += .012 * hs } const b = S.userData.bend; b.x += dt * (this.ct < 2.4 ? 17 : 5); b.y = damp(b.y, this.ct < 2.4 ? .030 : .008, 2, dt); if (this.ct < 3 && Math.random() < dt * 14) this.fx.emit(S.position.x + (Math.random() - .5) * big * .5, S.position.y - big * .12, S.position.z + (Math.random() - .5) * .1, 0, -.1, 0, .004, .8, .8, 1.6) }
  camera(dt) {
    const c = this.cam; if (this.state === 'fight') { const k = this.mode === 'jump' ? 5 : 3; this.yaw += wrapPi(this.a - this.yaw) * Math.min(1, k * dt); const tp = -Math.atan2(1.55 + Math.min(0, -this.fy) * .5, this.D) * .62 + (this.mode === 'jump' ? .05 : 0); this.pitch = damp(this.pitch, clamp(tp, -.55, .1), 2.5, dt) }
    if (this.state === 'caught') this.pitch = damp(this.pitch, this.side ? this.sideP || -.3 : -.05, 3, dt)
    // ease in towards the lure or the fish, unless the player is looking around
    this.lookT = Math.max(0, this.lookT - dt); let z = 58; const L = this.lure; if ((this.state === 'water' || this.state === 'fly') && !this.lookT) { const d = Math.max(3, Math.hypot(L.x - c.position.x, L.z - c.position.z)), ay = Math.atan2(L.x - c.position.x, L.z - c.position.z); z = clamp(66 - d * 1.75, 27, 58) - (this.bite > 0 ? 5 : 0); if (this.state === 'fly') z = 50; const e = this.state === 'fly' ? 2.5 : 2; if (Math.hypot(L.x - c.position.x, L.z - c.position.z) > 1) this.yaw += wrapPi(ay + .012 * z / 27 - this.yaw) * Math.min(1, e * dt); this.pitch = damp(this.pitch, -Math.atan2(2.1, d) + z * .0016, e, dt) } else if (this.state === 'fight') z = clamp((this.giant ? 62 : 60) - this.D * lerp(1.45, .85, this.giant || 0), BIG ? 20 : 28, 58) - (this.mode === 'jump' ? clamp(this.D * .75, 0, 14) : 0)
    this.zoom = damp(this.zoom, z, this.bite > 0 || this.mode === 'jump' && this.state === 'fight' ? 6 : 1.8, dt)
    const p = this.boat.local(0, .56 + 1.58, 2.15); const back = new V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); c.position.copy(p).addScaledVector(back, .35); c.rotation.set(this.pitch, this.yaw + Math.PI, this.state === 'fight' ? this.lean * .025 : 0, 'YXZ'); c.updateMatrixWorld(true)
  }
  visuals(dt) {
    const { rod, cam } = this, g = rod.g, fight = this.state === 'fight', wide = cam.aspect > 1; const px = wide ? .085 : .05, py = wide ? -.225 : -.33
    let tilt = fight ? -.52 + this.T * -.10 + this.bow * -.75 : this.state === 'water' ? -.82 : -.70; { const q = Math.tan(cam.fov * Math.PI / 360) / Math.tan(29 * Math.PI / 180); this.hold.scale.set(q, q, 1) } let rz = fight ? .16 - this.lean * .80 : .13; if (this.state === 'charge') { tilt = lerp(-.5, .55, smooth(0, .25, this.pt)) } if (this.sw > 0) tilt += this.state === 'fly' ? -.75 * this.sw : Math.sin(Math.min(1, this.sw) * Math.PI) * .75
    this.rt = damp(this.rt ?? tilt, tilt, this.state === 'fly' ? 22 : 9, dt); this.rz = damp(this.rz ?? 0, rz, 8, dt); g.position.set(px + (fight ? this.lean * .05 : 0), py, -.50); g.rotation.set(this.rt, .10, this.rz - .06, 'YXZ'); g.updateMatrixWorld(true)
    // rod bend follows the line direction
    const tip = rod.tip(); const L = this.lure; if (this.state === 'ready' || this.state === 'charge') { const w = this.boat.t; L.copy(tip); L.y -= .34; L.x += Math.sin(w * 2.1) * .015; L.z += Math.cos(w * 1.7) * .015 }
    const dir = new V().copy(L).sub(tip).normalize(); const inv = new THREE.Quaternion(); g.getWorldQuaternion(inv).invert(); dir.applyQuaternion(inv); let load = fight ? .30 + this.T * .95 : this.state === 'water' ? .05 + clamp(this.spin * .03, 0, .08) + (this.bite > 0 ? .30 : 0) + (this.dip || 0) * .06 : this.state === 'fly' ? .02 : this.state === 'charge' ? .14 : .03; load += this.sw > 0 && this.state === 'water' ? .15 * this.sw : 0; const B = rod.bend, shake = fight ? Math.sin(this.ftm * 31) * .012 * this.T : 0; B.x = damp(B.x, dir.x * load - (fight ? this.T * .30 * (1 + this.lean * .5) : 0) + shake, 12, dt); B.z = damp(B.z, dir.z * load, 12, dt); rod.tip(tip)
    // lure + bobber
    const G = this.lureG, T = this.tk; if (this.lureM.userData.kick) { const b = this.lureM.userData.kick; b.x += dt * (this.f ? 26 : 12); b.y = this.f ? .11 : .05 } G.visible = !(fight && this.ftm > .3) && this.state !== 'caught' && this.state !== 'off'; const toF = Math.atan2(tip.x - L.x, tip.z - L.z)
    if (this.rig && this.state === 'water') { this.dip = Math.max(0, (this.dip || 0) - dt * 2.2); this.bob.visible = false; G.position.set(L.x, L.y + seaY(L.x, L.z), L.z); G.rotation.set(Math.sin(this.boat.t * 1.6) * .05, toF + Math.sin(this.boat.t * .7) * .25, Math.sin(this.boat.t * 1.9) * .05 * (1 + this.sab.n * .3), 'YXZ') } else if (this.rig) { this.bob.visible = false; G.position.set(L.x, L.y - .66, L.z); G.rotation.set(0, toF, this.state === 'fly' ? .9 : Math.sin(this.boat.t * 2) * .04, 'YXZ') } else if (this.state === 'water' && this.bobbing) { this.dip = Math.max(0, (this.dip || 0) - dt * (this.bite > 0 ? .1 : 2.6)); const by = -.0 - (this.bite > 0 ? .16 : this.dip * .05) + Math.sin(this.boat.t * 2.2) * .006; const sy = seaY(L.x, L.z); this.bob.visible = true; this.bob.position.set(L.x, by + sy, L.z); this.bob.rotation.set(Math.sin(this.boat.t * 1.7) * .06 + this.dip * .5, 0, Math.cos(this.boat.t * 1.3) * .06); G.position.set(L.x, this.ly + sy, L.z); G.rotation.set(1.2, this.boat.t * .3, 0) } else { this.bob.visible = false; G.position.copy(L); if (this.state === 'water') { G.position.y += seaY(L.x, L.z); const w = this.boat.t; G.rotation.set(T.mode === 'top' ? .06 : -.12, toF + Math.sin(w * 22) * .22 * clamp(this.spd), Math.sin(w * 22 + 1) * .25 * clamp(this.spd), 'YXZ') } else G.rotation.set(-1.3, this.boat.t * .6, 0) }
    if (this.state !== 'caught') { const e = this.le ||= new V(); e.copy(L); const sy = seaY(L.x, L.z); if (fight) e.y = Math.max(e.y, 0) + sy; else if (this.state === 'water') e.y += sy; { const dn = fight ? this.dp : this.state === 'water' && (this.wt || this.rig) ? -L.y - (this.rig ? .66 : 0) : 0; if (dn > .6) { const h = tip.y - sy; e.set(lerp(tip.x, L.x, h / (h + dn)), sy, lerp(tip.z, L.z, h / (h + dn))) } } if (this.state === 'water' && this.bobbing) e.set(L.x, Math.max(sy - .02, this.bob.position.y + .10), L.z); this.line.set(tip, e, fight ? clamp(.10 - this.T * .3, 0, .1) : this.state === 'water' ? clamp(.55 - this.spin * .25 - (this.bite > 0 ? .5 : 0), .02, .6) : this.state === 'fly' ? .5 : 0, cam, sy) }
  }
}
// same glove, with the sleeve stretched so its end stays out of frame
const E1 = new THREE.Euler(), Q1 = new THREE.Quaternion()
function longArm(g) { const o = g.clone(), p = o.attributes.position, d = new V(.12, -.40, -.56).normalize(), v = new V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.dot(d) - .20; if (k > 0) { v.addScaledVector(d, k * 1.5); p.setXYZ(i, v.x, v.y, v.z) } } return o }
const inp_bow = f => f.bow > .5
