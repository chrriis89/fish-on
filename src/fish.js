// Fish bodies, swimming, schooling and how they react to what you throw.
import * as THREE from 'three'
import { geom } from './models.js'
import { patch, U } from './env.js'
import { tex, rng, clamp, lerp, damp, smooth, wrapPi } from './util.js'
import { SPECIES, LEGEND, TK, WT, SHALLOW } from './species.js'
import { depth, SPOTS, spotAt, REAL } from './lake.js'
import { Kit, at } from './build.js'
import { SEA, AMZ, BIG } from './place.js'
import { seaY } from './sea.js'
import { isSea, seaGeo, seaTex } from './seafish.js'
import './newfish.js'
import './localfish.js'
// fish are drawn a little larger than life so small ones read on a phone; giants need no help
export const sizeUp = m => lerp(lerp(1.7, 1.15, clamp(m / .8)), .94, smooth(1.1, 2.6, m))
const BASE = .643 // model length in metres
let LO
export function setLo(a) { LO = new Uint16Array(a) }
const gc = {}
export function fishGeo(sp, lo) {
  if (isSea(sp)) return seaGeo(sp, lo)
  const key = sp + !!lo; if (gc[key]) return gc[key]
  const S = SPECIES[sp], s = geom('fish'), g = new THREE.BufferGeometry(); const P = s.attributes.position, p = new Float32Array(P.count * 3)
  // back profile of the source fish, used to fold away or reshape the spiny fin
  const back = z => { const t = clamp((.325 - z) / .643); const X = [0, .05, .12, .25, .36, .5, .62, .75, .85, 1], Y = [.13, .165, .195, .226, .236, .232, .215, .185, .170, .2]; let i = 0; while (i < 8 && t > X[i + 1]) i++; return lerp(Y[i], Y[i + 1], (t - X[i]) / (X[i + 1] - X[i])) }
  for (let i = 0; i < P.count; i++) {
    let x = -P.getX(i) - .0024, y = P.getY(i), z = .0038 - P.getZ(i); // the scan faces -Z; the game swims +Z
    const b = back(z), t = clamp((.321 - z) / .643)
    if (y > b && z > -.045 && z < .16) { const k = S.flat ? .06 : sp === 'bluegill' || sp === 'crappie' ? .8 : .72; y = b + (y - b) * k }
    if (S.flat && y > b && z <= -.045 && z > -.2) y = b + (y - b) * .8
    const cy = .125; let yy = (y - cy); const bodyK = lerp(1, S.h, smooth(0, .22, t) * smooth(1.02, .72, t) * .75 + .25); yy *= bodyK
    if (sp === 'catfish') { const hd = smooth(.30, .0, t); yy *= lerp(1, .74, hd); x *= lerp(1, 1.35, hd) }
    if (sp === 'pike' && t < .24) { const q = smooth(.24, 0, t); yy = yy * lerp(1, .62, q) + .004 * q; x *= lerp(1, 1.25, q) }
    x *= S.w * lerp(1, S.h, .25); p[i * 3] = x; p[i * 3 + 1] = yy; p[i * 3 + 2] = z * S.l
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', s.attributes.uv); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.count * 3), 3)); g.setIndex(lo ? new THREE.BufferAttribute(LO, 1) : s.index)
  // rebuild normals from the warped shape but keep seams smooth by blending with the source
  const n0 = s.attributes.normal, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3(-n0.getX(i) / S.w, n0.getY(i) / S.h, -n0.getZ(i) / S.l).normalize(); N.setXYZ(i, v.x, v.y, v.z) }
  g.computeBoundingSphere(); return gc[key] = g
}
const mc = {}
export function fishMat(sp, inst) {
  const key = sp + !!inst; if (mc[key]) return mc[key]
  const m = isSea(sp) ? new THREE.MeshStandardMaterial({ map: seaTex(sp), vertexColors: true, roughness: SPECIES[sp]?.shark ? .42 : SPECIES[sp]?.squid ? .34 : .24, metalness: SPECIES[sp]?.shark || SPECIES[sp]?.squid ? 0 : .22, envMapIntensity: 1.15, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: tex(`fish_${sp}.jpg`), normalMap: tex('fish_n.jpg', { srgb: false }), roughness: .34, metalness: .12, envMapIntensity: 1.1, side: THREE.DoubleSide })
  const uni = { uBend: { value: new THREE.Vector4(0, .02, 0, 0) } } // phase, amplitude, turn
  const sq = SPECIES[sp]?.squid // a squid's arms lead and stream, and its mantle pulses
  patch(m, { key: 'fish' + !!inst + (sq ? 'sq' : ''), uniforms: uni, vp: (inst ? 'attribute vec3 iS;' : 'uniform vec4 uBend;') + 'uniform float uTime;varying float vK;', v: `{vec3 sw=${inst ? 'iS' : 'uBend.xyz'};float t=${sq ? 'clamp((position.z+.02)/.42,0.,1.)' : 'clamp((.33-position.z)/.7,0.,1.3)'};${sq ? 'transformed.y+=sin(sw.x*.6-t*4.+position.x*30.)*t*t*(.012+sw.y*.3);transformed.xy*=1.+sin(sw.x*.45)*.045*smoothstep(-.06,-.12,position.z);' : ''}float a=sw.y*(.12+t*t*1.15);transformed.x+=sin(sw.x-t*5.2)*a+sw.z*t*t*.20;vK=position.y;}`, fp: 'varying float vK;', fe: 'outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*.10;' })
  m.userData.bend = uni.uBend.value; return mc[key] = m
}
export function fishMesh(sp) { const m = new THREE.Mesh(fishGeo(sp), fishMat(sp).clone()); const src = fishMat(sp); const uni = { value: new THREE.Vector4(0, .02, 0, 0) }; m.material.onBeforeCompile = sh => { src.onBeforeCompile(sh); sh.uniforms.uBend = uni }; m.material.customProgramCacheKey = src.customProgramCacheKey; m.userData.bend = uni.value; m.castShadow = true
  if (SPECIES[sp]?.whisk) { const k = new Kit(); for (const s of [-1, 1]) { k.tube('rubber', [[s * .022, -.005, .315], [s * .075, -.012, .335], [s * .12, -.05, .27]], .0024, 0x1b1d1f, 10, 5); k.tube('rubber', [[s * .012, -.025, .315], [s * .03, -.055, .31], [s * .035, -.085, .28]], .0018, 0x2a2c2e, 8, 4) } m.add(k.group()) }
  return m }

const MAXI = 46
export class School {
  constructor(scene) {
    this.R = rng(2024); this.fish = []; this.scene = scene; this.im = {}
    for (const sp in SPECIES) { const g = fishGeo(sp, true).clone(); const iS = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 3), 3); iS.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iS', iS); const m = new THREE.InstancedMesh(g, fishMat(sp, true), MAXI); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.layers.set(1); scene.add(m); this.im[sp] = m }
    const R = this.R; const place = (sp, cx, cz, r, spot, n) => { const S = SPECIES[sp]; for (let i = 0, g = 0; i < n && g < 200; g++) { const a = R() * 6.283, q = Math.sqrt(R()) * r, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, d = depth(x, z); if (d < .9 || d < S.depth[0] * .8) continue; const k = Math.pow(R(), 2.1); this.add(sp, x, z, lerp(S.len[0], S.len[1], k), spot); i++ } }
    for (const s of SPOTS) { if (s.type === 'shop' && AMZ) { place('piranha', 0, 218, 20, 'shop', 12); place('peacock', 0, 214, 24, 'shop', 5); continue } if (s.type === 'shop') { const [x, z] = s.shop.out(0, 224); if (SEA) { place('calico', x, z, 16, 'shop', 10); place('pcuda', x, z, 20, 'shop', 4) } else { place('bluegill', x, z, 14, 'shop', 14); place('largemouth', x, z, 16, 'shop', 4); place('crappie', x, z, 14, 'shop', 4) } continue } for (const sp in SPECIES) { const w = SPECIES[sp].spots[s.type]; if (w) place(sp, s.x, s.z, s.r * 1.05, s.id, Math.round(w * SPECIES[sp].rarity * (SEA ? s.r * s.r / 640 : AMZ ? s.r * s.r / 700 : 2.6))) } }
    for (const sp in SPECIES) { const w = SPECIES[sp].spots.open || 0; if (REAL) { for (let i = 0; i < w * (SEA ? 16 : 12) * (sp === 'bluegill' ? 3 : 1); i++) this.add(sp, 1e6, 1e6, lerp(SPECIES[sp].len[0], SPECIES[sp].len[1], Math.pow(R(), 2.1)), null).roam = 1; continue } for (let i = 0; i < w * 12; i++) { const x = R.range(-360, 360), z = R.range(-330, 215); if (depth(x, z) > 2) place(sp, x, z, 12, null, 1 + (sp === 'bluegill' ? 3 : 0)) } }
    const l = SPOTS.find(s => s.id === LEGEND.spot); this.legend = this.add(LEGEND.sp, l.x - 6, l.z - 8, LEGEND.len, l.id); this.legend.legend = true
    // fish that belong nowhere in particular: they turn up wherever you stop, so any water worth fishing holds some
    this.rovers = []; for (let i = 0; i < 22; i++) { const f = this.add(Object.keys(SPECIES)[0], l.x, l.z, 8, null); f.rover = 1; f.gone = 1e9; this.rovers.push(f) }
    this.M = new THREE.Object3D()
  }
  // Keep some fish within reach of (x,z). Which kinds depends on depth, cover, bait and sinker. Returns why there are none.
  rove(x, z, id, wt, boat) {
    const d = depth(x, z), T = TK[id], W = WT[wt], sp = spotAt(x, z); if (d < SHALLOW) return 'shallow'
    if (SEA && !sp && d > 48 && (!W || T.mode === 'top')) return 'deep' // blue water between the marks: whatever lives here is far below
    const reach = T.mode === 'top' ? .5 : W ? d : T.mode === 'bottom' ? d : T.run
    const near = this.near(x, z, 15).filter(f => this.appeal(f, id, clamp(reach, Math.min(f.dep, d) - 2, f.dep + 2), .6, 'day', d, W).a > .35 && f.st !== 'hooked' && Math.abs(Math.min(f.dep, d) - reach) < 5 + (W ? reach * .4 : 0)).length
    let want = 6 - near; if (want <= 0) return ''
    const kinds = []; let sum = 0; for (const k in SPECIES) { const S = SPECIES[k]; if (S.squid && this.rovers.filter(f => f.sp === k && !f.gone && Math.hypot(f.x - x, f.z - z) < 30).length > 1) continue; if (S.depth[0] > d - .1 || (S.deep && reach < S.depth[0] - 3)) continue; const w = ((sp && S.spots[sp.type] || 0) * .8 + (S.spots.open ?? .25) + .15) * S.rarity * (.12 + (T.aff[k] || 0)) * (W && reach > 7 ? S.depth[1] < reach - 6 ? .05 : S.deep ? 3 : 1 : 1) * ((S.shark || S.second) && !S.deep && !sp ? .25 : 1); kinds.push([k, w]); sum += w }
    if (!sum) return ''
    for (const f of this.rovers) {
      if (want <= 0) break; if (f.st === 'hooked' || f.rest > 0 || (!f.gone && Math.hypot(f.x - x, f.z - z) < 30)) continue
      let X, Z, g = 0; do { const a = Math.random() * 6.283, r = 7 + Math.random() * 8; X = x + Math.cos(a) * r; Z = z + Math.sin(a) * r } while (g++ < 12 && (depth(X, Z) < SHALLOW || Math.hypot(X - boat.pos.x, Z - boat.pos.z) < 5)); if (g > 12) continue
      if (!kinds.length) break; let q = Math.random() * sum, k = kinds[0][0]; for (const [a, w] of kinds) { q -= w; if (q <= 0) { k = a; break } } const S = SPECIES[k], D = depth(X, Z)
      if (S.squid) { const i = kinds.findIndex(q => q[0] === k); sum -= kinds[i][1]; kinds.splice(i, 1); if (!kinds.length) want = 0 } // one at a time
      Object.assign(f, { sp: k, hx: X, hz: Z, x: X, z: Z, len: lerp(S.len[0], S.len[1], Math.pow(Math.random(), 2.1)), gone: 0, st: 'cruise', tgt: null, cool: 0, mood: lerp(.8, 1.25, Math.random()), spot: sp?.id || null, h: Math.random() * 6.28, v: .2, pit: 0 }); f.m = f.len * .0254; f.dep = W && reach > 7 ? clamp(reach - Math.random() * 3.5, S.depth[0], S.depth[1]) : clamp(lerp(S.depth[0], Math.min(S.depth[1], Math.max(S.depth[0], reach + 3)), Math.random()), .4, 99); f.y = -Math.min(f.dep, D - .25); want--
    }
    return ''
  }
  add(sp, x, z, len, spot) { const R = this.R, S = SPECIES[sp]; const f = { sp, hx: x, hz: z, x, z, y: -1, len, m: len * .0254, spot, h: R() * 6.28, v: .2, ph: R() * 9, tgt: null, t: R() * 5, amp: .02, turn: 0, st: 'cruise', mood: R.range(.75, 1.25), cool: 0 }; f.dep = R.range(...S.depth); f.y = -Math.min(f.dep, depth(x, z) - .2); this.fish.push(f); return f }
  weight(f) { return +(SPECIES[f.sp].lb(f.len) * (f.legend ? .92 : 1)).toFixed(2) }
  near(x, z, r) { return this.fish.filter(f => !f.gone && (f.x - x) ** 2 + (f.z - z) ** 2 < r * r) }
  steer(f, tx, ty, tz, sp, dt, k = 2.2) { const a = Math.atan2(tx - f.x, tz - f.z), d = wrapPi(a - f.h) * smooth(.02, .45, Math.hypot(tx - f.x, tz - f.z)); // once it has arrived there is nothing left to turn toward
    f.turn = damp(f.turn, clamp(d, -1, 1), 5, dt); f.h += clamp(d, -1, 1) * Math.min(1, k * dt / (1 + Math.max(0, f.m - 1) * .5)); f.v = damp(f.v, sp, 2.5, dt); f.x += Math.sin(f.h) * f.v * dt; f.z += Math.cos(f.h) * f.v * dt; f.y = damp(f.y, ty, .9 + sp, dt); f.pit = damp(f.pit || 0, clamp((ty - f.y) * -.7, -.5, .5), 3, dt) }
  update(dt, cam, boat, lure, time) {
    const n = {}; for (const sp in this.im) n[sp] = 0; const cx = cam.position.x, cz = cam.position.z
    for (const f of this.fish) {
      if (f.rest > 0) f.rest -= dt; if (f.gone) { if (f.rover) continue; f.gone -= dt; if (f.gone <= 0) { f.gone = 0; f.x = f.hx; f.z = f.hz; f.st = 'cruise'; f.tgt = null; if (!f.legend) { const S = SPECIES[f.sp]; f.len = lerp(S.len[0], S.len[1], Math.pow(Math.random(), 2.1)); f.m = f.len * .0254; f.mood = lerp(.75, 1.25, Math.random()) } } continue }
      // open water is endless here, so its fish keep pace with the boat instead of being strewn over the whole map
      if (f.roam && f.st === 'cruise' && Math.hypot(f.x - boat.pos.x, f.z - boat.pos.z) > 190) { const S = SPECIES[f.sp], a = Math.random() * 6.283, r = 45 + Math.random() * 120, x = boat.pos.x + Math.sin(a) * r, z = boat.pos.z + Math.cos(a) * r, d = depth(x, z); if (d < 2 || d < S.depth[0]) continue; f.x = f.hx = x; f.z = f.hz = z; f.dep = lerp(S.depth[0], Math.min(S.depth[1], d), Math.random()); f.y = -Math.min(f.dep, d - .2); f.tgt = null }
      const dx = f.x - cx, dz = f.z - cz, d2 = dx * dx + dz * dz; const far = d2 > 75 * 75; f.acc = (f.acc || 0) + dt; if (far && f.acc < .5) continue; const h = Math.min(f.acc, .5); f.acc = 0
      f.cool = Math.max(0, f.cool - h)
      if (f.st === 'cruise') { f.t -= h; if (f.t <= 0 || !f.tgt) { const R = this.R, a = R() * 6.283, r = R.range(2, 9) * (f.m > 1.2 ? 2.6 : 1); let x = f.hx + Math.cos(a) * r, z = f.hz + Math.sin(a) * r; if (depth(x, z) < .8) { x = f.hx; z = f.hz } f.tgt = [x, -Math.min(f.dep * R.range(.7, 1.15), Math.max(.35, depth(x, z) - .25)), z]; f.t = R.range(3, 9); f.cs = R.range(.12, .55) * (1 + Math.min(1.6, f.m * .5) * (BIG ? 1 : 0)); if (SPECIES[f.sp].shark && !SPECIES[f.sp].deep && R() < .6) f.tgt[1] = -.05 }
        this.steer(f, f.tgt[0], f.tgt[1], f.tgt[2], f.cs, h); const bd = Math.hypot(f.x - boat.pos.x, f.z - boat.pos.z); if (Math.abs(boat.v) > 4 && bd < 7) { f.st = 'flee'; f.t = 1.6; f.fa = Math.atan2(f.x - boat.pos.x, f.z - boat.pos.z) } }
      else if (f.st === 'flee') { f.t -= h; this.steer(f, f.x + Math.sin(f.fa) * 4, f.y - .3, f.z + Math.cos(f.fa) * 4, 3.2, h, 7); if (f.t <= 0) { f.st = 'cruise'; f.tgt = null; f.cool = Math.max(f.cool, 5) } }
      const fl = -Math.max(.18, depth(f.x, f.z) - f.m * .18); if (f.st !== 'hooked') f.y = clamp(f.y, fl, SPECIES[f.sp].shark ? -.075 * f.m : -.12 - f.m * .12); if (f.st !== 'hooked' && depth(f.x, f.z) < .45) { f.h = Math.atan2(f.hx - f.x, f.hz - f.z); f.x += Math.sin(f.h) * .3; f.z += Math.cos(f.h) * .3 }
      f.ph += h * (3 + f.v * 7); f.amp = damp(f.amp, .012 + Math.min(.055, f.v * .022), 4, h)
      if (d2 < (f.m > 1.4 ? 8100 : 2304) && f.st !== 'hooked') { const m = this.im[f.sp], i = n[f.sp]; if (i < MAXI) { const o = this.M, s = f.m / BASE / SPECIES[f.sp].l * sizeUp(f.m); o.position.set(f.x, f.y + seaY(f.x, f.z) * Math.exp(f.y * .25), f.z); o.rotation.set(f.pit || 0, f.h, 0, 'YXZ'); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.geometry.attributes.iS.setXYZ(i, f.ph, f.amp, f.turn); n[f.sp]++ } }
    }
    for (const sp in this.im) { const m = this.im[sp]; m.count = n[sp]; m.visible = n[sp] > 0; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iS.needsUpdate = true }
  }
  // how keen is this fish on this lure right now? returns score and the main reason it is low
  appeal(f, id, lureDepth, speed, tod, bottom, W) {
    const S = SPECIES[f.sp], T = TK[id], mode = W ? 'sunk' : T.mode; let a = T.aff[f.sp] || .04; const why = []
    if (a < .45) why.push('kind')
    const dz = T.mode === 'top' ? Math.max(0, f.dep - 2.6) : Math.abs(lureDepth - Math.min(f.dep, bottom)); const far = 2.65 + (W ? lureDepth * .12 : 0), dk = Math.exp(-dz * dz / (far * far)); if (dk < .5) why.push(lureDepth < f.dep ? 'deeper' : 'shallower'); a *= S.deep || dz > 12 ? dk : .25 + .75 * dk
    const low = tod !== 'day'; if (T.low) a *= low ? 1.25 : .7; if (S.low) a *= low ? 1.2 : .75; if (f.sp === 'largemouth' && low) a *= 1.1
    if (mode === 'swim') a *= speed > .35 ? (speed > 3.6 ? .75 : 1.1) : .45; if (mode === 'swim' && speed <= .35) why.push('faster'); if ((mode === 'bottom' || mode === 'sunk') && speed > 2.2) { a *= .5; why.push('slower') }
    if (T.big) a *= f.len > 18 ? 1.3 : .35; const lb = this.weight(f); if (T.up && lb > T.up) { a *= Math.max(.03, Math.pow(T.up / lb, 2.2)); why.unshift('bigger') } if (this.ln && lb < this.ln.min) { a *= .55; why.push('line') } if (f.legend) a *= LEGEND.on.includes(id) ? .42 : .04
    return { a: a * f.mood, why: why[0] || 'mood' }
  }
}
