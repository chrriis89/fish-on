// Docks, Sully's bait shop, the cabins.
import * as THREE from 'three'
import { Kit, at, wbox, rbox, loft } from './build.js'
import { height as ground, depth, CABINS, NOWAKE, SHOPS, REAL } from './lake.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasTex, rng, lerp } from './util.js'
import { patch } from './env.js'
import { SEA, AMZ } from './place.js'
import { landmarks, BUOYS } from './landmarks.js'
const R = rng(31)
const tone = (a, b) => new THREE.Color().setHSL(.08 + R.range(-.02, .02), R.range(.05, .22), R.range(a, b))
const v3 = (x, y, z) => new THREE.Vector3(x, y, z)
export const DECK_Y = .72
let height = ground // while a shop is being built this reads the ground under it, in the shop's own frame

function dock(k, x0, z0, x1, z1, w, y = DECK_Y, lights) { // planked dock along a line
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.floor(L / .21), M = new THREE.Matrix4().makeTranslation(x0, 0, z0).multiply(new THREE.Matrix4().makeRotationY(a))
  const put = (m, g, c, mm) => k.add(m, g, c, M.clone().multiply(mm))
  for (let i = 0; i < n; i++) put('wood', wbox(w + R.range(-.03, .05), .045, .19, .5, R()), tone(.62, .86), at(R.range(-.015, .015), y - .022 + R.range(-.004, .004), (i + .5) * L / n, 0, R.range(-.008, .008)))
  for (const s of [-1, 0, 1]) put('wood', wbox(.09, .20, L, .5, R()), 0x8a7a66, at(s * (w / 2 - .10), y - .15, L / 2))
  for (let q = 0; q <= Math.round(L / 2.6); q++) { const z = q / Math.round(L / 2.6) * (L - .3) + .15; for (const s of [-1, 1]) { const p = v3(s * (w / 2 + .04), 0, z).applyMatrix4(M), b = height(p.x, p.z) - .5; if (b > y - .3) continue; const top = y + (q % 2 ? .10 : .34) + R.range(-.03, .05); k.add('log', new THREE.CylinderGeometry(.095, .115, top - b, 10).translate(0, (top + b) / 2, 0), tone(.55, .75), at(p.x, 0, p.z, R.range(-.02, .02), R() * 6, R.range(-.02, .02))); k.add('wood', new THREE.CylinderGeometry(.10, .10, .02, 10), 0xb9a88e, at(p.x, top + .005, p.z)) } }
  if (lights) for (let z = 1; z < L; z += 4.2) { const p = v3(w / 2 - .06, 0, z).applyMatrix4(M); k.add('metal', new THREE.CylinderGeometry(.03, .04, .34, 8), 0x3a352e, at(p.x, y + .17, p.z)); k.add('glow', new THREE.CylinderGeometry(.045, .045, .09, 10), 0xffc06a, at(p.x, y + .37, p.z)); k.add('metal', new THREE.ConeGeometry(.08, .06, 10), 0x2c2823, at(p.x, y + .45, p.z)) }
}
function house(k, { x, z, w, d, h, ry = 0, wall = 0x7d8f86, trim = 0xe9e0cc, roof = 0xffffff, porch = 2.4, y = 1.0, windows = 2, door = 0x8f2a1c, chimney, stilts }) {
  const M = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry)); const put = (m, g, c, mm) => k.add(m, g, c, M.clone().multiply(mm))
  const wc = new THREE.Color(wall), board = .2
  // lap siding, front faces +Z local
  const rows = Math.round(h / board); for (let i = 0; i < rows; i++) { const yy = (i + .5) * h / rows, c = wc.clone().multiplyScalar(R.range(1.5, 1.75)); for (const s of [-1, 1]) { put('wood', wbox(w, h / rows + .015, .05, .4, R()), c, at(0, yy, s * d / 2, -.05 * s)); put('wood', wbox(.05, h / rows + .015, d, .4, R()), c, at(s * w / 2, yy, 0, 0, 0, .05 * s)) } }
  put('paint', new THREE.BoxGeometry(w - .06, h, d - .06), 0x1d1812, at(0, h / 2, 0))
  const rh = w * .33, ov = .55
  for (const s of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rh); put('wood', (g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .4, u.getY(i) * .4); return g })(new THREE.ExtrudeGeometry(tri, { depth: .06, bevelEnabled: false })), wc.clone().multiplyScalar(1.55), at(0, h, s * d / 2 - .03)) }
  const sl = Math.atan2(rh, w / 2), len = Math.hypot(rh, w / 2) + ov
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(len, .09, d + ov * 2 + (porch ? 0 : 0)); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getZ(i) * .42, p.getX(i) * .42 * -s); put('roof', g, roof, at(s * (w / 4 + ov * .5 * Math.cos(sl) - .0), h + rh / 2 - ov * .5 * Math.sin(sl) + .06, 0, 0, 0, -s * sl)); for (const e of [-1, 1]) put('wood', wbox(len, .18, .05, .4, R()), trim, at(s * (w / 4 + ov * .5 * Math.cos(sl)), h + rh / 2 - ov * .5 * Math.sin(sl), e * (d / 2 + ov), 0, 0, -s * sl)) }
  put('roof', new THREE.CylinderGeometry(.09, .09, d + ov * 2, 8).rotateX(1.571), 0x9a9a9a, at(0, h + rh + .10, 0))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put('wood', wbox(.15, h, .15, .5, R()), trim, at(sx * w / 2, h / 2, sz * d / 2))
  const win = (px, py, pz, ww, hh, side) => { const m = side ? at(px, py, pz, 0, Math.PI / 2 * side) : at(px, py, pz); const q = (g, c, mm, mt = 'wood') => put(mt, g, c, m.clone().multiply(mm)); q(new THREE.PlaneGeometry(ww, hh), 0xffa94d, at(0, 0, .035), 'glow'); q(new THREE.PlaneGeometry(ww, hh * .42), 0x7a3f14, at(0, -hh * .29, .037), 'glow'); for (const s of [-1, 1]) { q(wbox(.10, hh + .2, .09, .5), trim, at(s * (ww / 2 + .05), 0, .04)); q(wbox(ww + .3, .10, .11, .5), trim, at(0, s * (hh / 2 + .05), .045)) } q(wbox(.045, hh, .05, .5), trim, at(0, 0, .05)); q(wbox(ww, .045, .05, .5), trim, at(0, .05, .05)); q(wbox(ww + .4, .05, .2, .5), trim, at(0, -hh / 2 - .12, .1)) }
  const f = d / 2 + .02
  put('wood', wbox(1.05, 2.1, .07, .5), new THREE.Color(door).multiplyScalar(2), at(0, 1.05, f + .03)); put('glow', new THREE.PlaneGeometry(.62, .72), 0xffa94d, at(0, 1.48, f + .072)); for (const s of [-1, 1]) put('wood', wbox(.11, 2.25, .1, .5), trim, at(s * .58, 1.1, f + .03)); put('wood', wbox(1.35, .12, .12, .5), trim, at(0, 2.2, f + .035)); put('metal', new THREE.SphereGeometry(.035, 10, 8), 0xd0a24a, at(.40, 1.0, f + .10))
  for (let i = 0; i < windows; i++) for (const s of [-1, 1]) win(s * lerp(1.0, w / 2, (i + .62) / windows), 1.45, f, Math.min(1.25, w / 2 / windows * .55), 1.05)
  win(w / 2 + .02, 1.45, 0, 1.3, 1.0, 1); win(-w / 2 - .02, 1.45, 0, 1.3, 1.0, -1)
  if (porch) { for (let i = 0; i < porch / .2; i++) put('wood', wbox(w + .3, .05, .19, .5, R()), tone(.6, .8), at(0, -.025, d / 2 + .1 + i * .2)); for (const px of [-w / 2 + .1, -w / 6, w / 6, w / 2 - .1]) { put('wood', wbox(.13, 2.42, .13, .5, R()), trim, at(px, 1.21, d / 2 + porch - .1)); } put('wood', wbox(w + .2, .18, .12, .5, R()), trim, at(0, 2.45, d / 2 + porch - .1)); const g = new THREE.BoxGeometry(w + .7, .08, porch + .6); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * .42, p.getZ(i) * -.42); put('roof', g, roof, at(0, 2.75, d / 2 + porch / 2 + .1, .16)) }
  if (stilts) { put('wood', wbox(w + .3, .22, d + .3, .5), 0x7a6248, at(0, -.12, 0)); for (let i = 0; i < 4; i++) for (const pz of [-d / 2 + .3, .2, d / 2 + porch - .3]) put('log', new THREE.CylinderGeometry(.12, .15, 3.6, 10), 0xb9a184, at(-w / 2 + .4 + i * (w - .8) / 3, -1.95, pz, R.range(-.03, .03), 0, R.range(-.03, .03))); for (let i = 0; i < 9; i++) put('wood', wbox(1.2, .07, .26, .5), tone(.6, .8), at(0, -.1 - i * .24, d / 2 + porch + .15 + i * .26)); for (const s of [-1, 1]) put('wood', wbox(.08, .16, 3.2, .5), 0x8a7256, at(s * .6, -1.12, d / 2 + porch + 1.2, .745)) }
  else put('wood', wbox(w + .3, 2.4, d + .3, .5), 0x7a7268, at(0, -1.22, 0)); if (chimney) { put('paint', new THREE.BoxGeometry(.7, 2.2, .7), 0x6b5a50, at(-w * .28, h + rh * .8, -d * .2)); put('paint', new THREE.BoxGeometry(.84, .14, .84), 0x4a4038, at(-w * .28, h + rh * .8 + 1.1, -d * .2)) }
  return M
}
function sign(w, h, draw, x, y, z, ry = 0) { const t = canvasTex(1024, Math.round(1024 * h / w), draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), patch(new THREE.MeshStandardMaterial({ map: t, roughness: .7, envMapIntensity: .5 }), { key: 'sign', fe: 'outgoingLight+=diffuseColor.rgb*.35;' })); m.position.set(x, y, z); m.rotation.y = ry; return m }
export function chair(k, x, y, z, ry, c) { const M = at(x, y, z, 0, ry); const p = (g, m) => k.add('wood', g, new THREE.Color(c).multiplyScalar(1.7), M.clone().multiply(m)); for (let i = 0; i < 5; i++) p(wbox(.11, .85 - Math.abs(i - 2) * .06, .025, .5), at((i - 2) * .125, .62, -.24, -.32)); for (let i = 0; i < 5; i++) p(wbox(.62, .025, .1, .5), at(0, .34 + i * .018, -.18 + i * .115)); for (const s of [-1, 1]) { p(wbox(.13, .03, .72, .5), at(s * .37, .56, .02)); p(wbox(.07, .56, .1, .5), at(s * .35, .28, .3)); p(wbox(.06, .1, .85, .5), at(s * .3, .24, -.08, .16)) } }

// Sully's: the same shop wherever you find it, turned to face its own water
function shop(S, scene, blocks) {
  const k = new Kit(), extra = new THREE.Group(); height = (x, z) => ground(...S.out(x, z))
  // ---- main dock: runs out from the shop, T-head
  dock(k, 0, 262, 0, 226, 2.6, DECK_Y, true); dock(k, -8.5, 226, 8.5, 226, 2.4, DECK_Y - .001); dock(k, 13, 254, 13, 236, 1.7, DECK_Y - .1)
  blocks.rect(-1.4, 1.4, 226, 262, S); blocks.rect(-8.5, 8.5, 224.8, 227.2, S); blocks.rect(12.1, 13.9, 236, 254, S)
  const Y = Math.max(height(0, 268), 1.0) + .25
  dock(k, 0, 266.2, 0, 261, 2.6, DECK_Y + .16)
  house(k, { x: 0, z: 270, w: 10.5, d: 6.4, h: 3.1, ry: Math.PI, wall: AMZ ? 0x8a6636 : 0x5f8078, trim: AMZ ? 0xd9c08a : 0xefe6d0, roof: AMZ ? 0xf0c878 : 0xb7b3ac, y: Y, porch: 3, door: 0xa03320, chimney: true })
  const FZ = 270 - 3.2
  for (let i = 0; i < 4; i++) k.add('wood', wbox(3, .16, .34, .5), tone(.6, .8), at(0, DECK_Y + .2 + i * (Y - DECK_Y - .2) / 4, FZ - 3.3 - (3 - i) * .3))
  // big sign over the porch
  const board = (g, w, h) => { g.fillStyle = '#1d4650'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f3e3b8'; g.lineWidth = 9; g.strokeRect(18, 18, w - 36, h - 36); g.lineWidth = 3; g.strokeRect(32, 32, w - 64, h - 64); g.textAlign = 'center'; g.fillStyle = '#0b2228'; g.font = '700 150px "Oleo Script Swash Caps",serif'; g.fillText("Sully's", w / 2 + 6, 156); g.fillStyle = '#f6c25b'; g.fillText("Sully's", w / 2, 150); g.fillStyle = '#f5ecd6'; g.font = '700 62px "Barlow Condensed",sans-serif'; g.letterSpacing = '10px'; g.fillText('BAIT & TACKLE', w / 2, h - 52); g.globalAlpha = .12; for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < .5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 40, 1.4) } g.globalAlpha = 1 }
  extra.add(sign(5.2, 1.3, board, 0, Y + 3.72, FZ - 3.2, Math.PI)); k.add('wood', wbox(5.45, 1.52, .1, .5), 0x8a5a34, at(0, Y + 3.72, FZ - 3.13)); for (const s of [-1, 1]) k.rod('wood', [s * 2, Y + 2.8, FZ - 3.0], [s * 2, Y + 4.3, FZ - 3.0], .05, .05, 0x6a5a48)
  const small = (txt, bg, fg, w, h) => (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(22, 22, W - 44, H - 44); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; txt.forEach((t, i) => { g.font = `800 ${t[1]}px "Barlow Condensed",sans-serif`; g.fillText(t[0], W / 2, H * (i + .5) / txt.length * .84 + H * .08) }) }
  extra.add(sign(1.0, .8, small([['LIVE', 260], ['BAIT', 300]], '#b3261a', '#fff3da'), 3.3, Y + 1.55, FZ - .1 - .02, Math.PI)); extra.add(sign(.95, .62, small([['ICE', 330]], '#dfeef2', '#1b5c86'), -3.35, Y + 1.22, FZ - .94, Math.PI))
  // ice chest, barrels, crates, minnow tank, rod rack, chairs, buoys
  k.add('gloss', rbox(1.5, 1.5, .8, .05), 0xe8edf0, at(-3.35, Y + .75, FZ - .5)); k.add('metal', rbox(.04, .5, .04, .01), 0xb5babd, at(-3.0, Y + .8, FZ - .92))
  for (const [x, z, c] of [[3.0, -.55, 0x7a4a26], [3.65, -.5, 0x6b4122], [4.6, -2.5, 0x73502f]]) { const b = [[0, .25], [.15, .29], [.42, .32], [.70, .29], [.85, .25]].map(p => new THREE.Vector2(p[1], p[0])); k.add('wood', new THREE.LatheGeometry(b, 18), new THREE.Color(c).multiplyScalar(1.9), at(x, Y, FZ + z)); for (const yy of [.14, .70]) k.add('metal', new THREE.CylinderGeometry(.297, .297, .05, 18, 1, true), 0x4a4542, at(x, Y + yy, FZ + z)) }
  for (let i = 0; i < 6; i++) { const x = 2.65 + i * .22; k.rod('gloss', [x, Y, FZ - 1.0], [x + .05, Y + 2.0, FZ - .2], .009, .003, [0x9c1c12, 0x1b4f63, 0x2a2622, 0xb68a3a, 0x3c5a2a, 0x222222][i]); k.add('metal', new THREE.CylinderGeometry(.03, .03, .05, 12).rotateZ(1.57), 0xa9adb1, at(x + .02, Y + .35, FZ - .92)) }
  chair(k, -1.95, Y, FZ - 1.6, Math.PI + .3, 0x2f7f86); chair(k, -4.4, Y, FZ - 2.1, Math.PI - .25, 0xc8472a); chair(k, 6.8, DECK_Y, 226.2, Math.PI + .25, 0xe2b04a); chair(k, 7.7, DECK_Y, 226.1, Math.PI - .15, 0x2f7f86)
  for (const [x, z, s] of [[1.0, 258, .5], [-1.0, 247, .42], [-.95, 246.4, .34], [7.6, 227.0, .4]]) { const M = at(x, DECK_Y, z, 0, R() * 1); for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { k.add('wood', wbox(s, .07, .02, .7, R()), tone(.7, .95), M.clone().multiply(at(0, .05 + i * .11, q * s * .38))); k.add('wood', wbox(.02, .07, s * .76, .7, R()), tone(.7, .95), M.clone().multiply(at(q * s / 2, .05 + i * .11, 0))) } k.add('wood', wbox(s, .02, s * .74, .7), 0x8a7a66, M.clone().multiply(at(0, .02, 0))) }
  // dock corner post with life ring, fuel pump
  k.rod('log', [-1.15, DECK_Y - .2, 229.6], [-1.15, DECK_Y + 1.5, 229.6], .08, .07, 0xb0a18c); k.add('gloss', new THREE.TorusGeometry(.27, .065, 12, 30), 0xf2efe6, at(-1.15, DECK_Y + 1.12, 229.48)); for (let i = 0; i < 4; i++) k.add('gloss', new THREE.TorusGeometry(.27, .068, 12, 8, .42), 0xc22d1c, at(-1.15, DECK_Y + 1.12, 229.48, 0, 0, i * 1.571 + .6))
  k.add('gloss', rbox(.55, 1.35, .42, .08), 0xb3261a, at(-7.4, DECK_Y + .68, 226.4)); k.add('gloss', rbox(.44, .42, .05, .02), 0xf3ead6, at(-7.4, DECK_Y + 1.05, 226.18)); k.add('glow', new THREE.SphereGeometry(.17, 18, 14), 0xffe2b0, at(-7.4, DECK_Y + 1.52, 226.4)); k.tube('rubber', [[-7.1, DECK_Y + .9, 226.4], [-6.85, DECK_Y + .5, 226.3], [-6.95, DECK_Y + .2, 226.3], [-7.1, DECK_Y + .75, 226.22]], .018, 0x111111)
  // string lights along poles down the dock
  const poles = []; for (let i = 0; i < 5; i++) { const z = 261 - i * 8.2, s = i % 2 ? 1 : -1; poles.push([s * 1.35, DECK_Y + 2.9, z]); k.rod('log', [s * 1.35, DECK_Y - .4, z], [s * 1.35, DECK_Y + 2.95, z], .055, .045, 0x9a8a74) } poles.unshift([-3, Y + 2.7, FZ - 3]); poles.push([-8, DECK_Y + 2.7, 226]); k.rod('log', [-8, DECK_Y - .4, 226], [-8, DECK_Y + 2.75, 226], .055, .045, 0x9a8a74)
  for (let i = 0; i < poles.length - 1; i++) { const a = v3(...poles[i]), b = v3(...poles[i + 1]), n = 9, P = []; for (let j = 0; j <= n; j++) { const t = j / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * .55; P.push(p.toArray()); if (j) k.add('glow', new THREE.SphereGeometry(.045, 8, 6), 0xffb65c, at(p.x, p.y - .07, p.z)) } k.tube('rubber', P, .008, 0x1a1a1a, 18, 4) }
  // flag
  k.rod('paint', [8.2, DECK_Y - .5, 225.6], [8.2, DECK_Y + 4.6, 225.6], .035, .025, 0xe8e4da); k.add('metal', new THREE.SphereGeometry(.06, 10, 8), 0xd9ae4a, at(8.2, DECK_Y + 4.65, 225.6))
  const fg = new THREE.PlaneGeometry(1.5, .85, 16, 6); fg.translate(.75, 0, 0); const flag = new THREE.Mesh(fg, patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: canvasTex(256, 144, (g, w, h) => { g.fillStyle = '#17505a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6c25b'; g.fillRect(0, h * .78, w, h * .08); g.fillStyle = '#f5ecd6'; g.beginPath(); g.ellipse(118, 58, 52, 22, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(160, 58); g.lineTo(204, 30); g.lineTo(194, 58); g.lineTo(204, 86); g.fill(); g.fillStyle = '#17505a'; g.beginPath(); g.arc(88, 52, 5, 0, 7); g.fill() }) }), { key: 'flag', vp: 'uniform float uTime;', v: 'transformed.z+=sin(position.x*4.5-uTime*5.)*.10*position.x;transformed.y+=sin(position.x*3.-uTime*4.)*.03*position.x;' })); flag.position.set(8.2, DECK_Y + 4.1, 225.6); flag.rotation.y = .5; flag.castShadow = true; extra.add(flag)
  height = ground; const g = k.group(); g.add(extra); g.rotation.y = S.ry; g.position.set(S.x - 226 * S.s, 0, S.z - 226 * S.c); scene.add(g); g.updateMatrixWorld(true); return { shopY: Y, FZ }
}

export function buildStructures(scene, boat, world) {
  const blocks = boat.blocks, at_ = {}; for (const S of SHOPS) at_[S.id] = shop(S, scene, blocks)
  const k = new Kit(), extra = new THREE.Group()
  // ---- cabins on the east shore
  const pal = [[0x7a5a34, 0xb99a62, 0xe8c070], [0x2f7f86, 0xe8dcc0, 0xdcb468], [0xa8482c, 0xe8d8b0, 0xe8c070]]
  CABINS.forEach(([x, z], i) => { dock(k, x + 5, z, x - 13, z, 2.0, DECK_Y - .08, i === 1); dock(k, x - 12.2, z - 3.4, x - 12.2, z + 3.4, 1.9, DECK_Y - .081); blocks.rect(x - 13, x + 5, z - 1, z + 1); blocks.rect(x - 13.2, x - 11.2, z - 3.4, z + 3.4); const yy = height(x + 17, z) + (AMZ ? 2.1 : .7); house(k, { x: x + 17, z, w: 8, d: 6, h: 2.8, ry: -Math.PI / 2, wall: pal[i][0], trim: pal[i][1], roof: pal[i][2], y: yy, porch: 2.2, windows: 1, chimney: !AMZ, stilts: AMZ }); chair(k, x - 12.4, DECK_Y - .08, z + 2.2, -Math.PI / 2 - .2, [0xc8472a, 0x2f7f86, 0xe2b04a][i])
    // canoe pulled up beside the dock
    const c = []; for (let a = 0; a <= 16; a++) { const t = a / 16 * 2 - 1, w = .42 * (1 - Math.pow(Math.abs(t), 2.4)), r = []; for (let b = 0; b <= 10; b++) { const s = b / 10 * Math.PI; r.push([-Math.cos(s) * w, -Math.sin(s) * .34 * (1 - Math.pow(Math.abs(t), 6)) + Math.pow(Math.abs(t), 4) * .16, t * 2.3]) } c.push(r) } const cg = loft(c); cg.computeVertexNormals(); const M = at(x + 1.5, height(x + 1.5, z + 3) + .42, z + 3, .1, 1.3, .15); k.add('gloss', cg, [0x9c2a18, 0x2d5a3a, 0x24506a][i], M); const ci = cg.clone(); ci.index.array.reverse(); ci.scale(.97, .95, .98); ci.computeVertexNormals(); k.add('wood', ci, 0xcaa878, M) })
  // navigation buoys
  for (const [x, z, c] of (REAL ? BUOYS : [[-20, 160, 0xc22d1c], [22, 160, 0x1f7a44], [-215, 20, 0xc22d1c], [235, 0, 0x1f7a44]])) { k.add('gloss', new THREE.CylinderGeometry(.18, .30, .9, 16), c, at(x, .35, z, .06, 0, .05)); k.add('gloss', new THREE.CylinderGeometry(.46, .46, .22, 20), 0xf1ece0, at(x, .02, z)); k.add('glow', new THREE.SphereGeometry(.07, 10, 8), c, at(x + .04, .86, z)) }
  // no-wake buoys: white cans with the orange ring, spaced around each slow zone
  { const gs = [], n0 = new THREE.CylinderGeometry(.27, .27, 1.15, 28, 1, true); for (const z of NOWAKE) { const n = Math.round(z.r / 4.2); for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.283, x = z.x + Math.sin(a) * z.r, q = z.z + Math.cos(a) * z.r; if (depth(x, q) < .9) continue; const M = at(x, .52, q, R.range(-.06, .06), Math.atan2(x - z.x, q - z.z) + Math.PI / 2, R.range(-.06, .06)); gs.push(n0.clone().applyMatrix4(M)); k.add('gloss', new THREE.SphereGeometry(.27, 24, 8, 0, 6.2832, 0, 1.571).scale(1, .35, 1), 0xf4f1e6, M.clone().multiply(at(0, .575, 0))); k.add('gloss', new THREE.TorusGeometry(.30, .10, 10, 28).rotateX(1.571), 0xf4f1e6, M.clone().multiply(at(0, -.50, 0))) } }
    const t = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#ee6a17'; g.fillRect(0, 26, w, 42); g.fillRect(0, h - 70, w, 42); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [256, 768]) { g.strokeStyle = '#ee6a17'; g.lineWidth = 24; g.beginPath(); g.ellipse(x, 196, 116, 104, 0, 0, 7); g.stroke(); g.fillStyle = '#15181a'; g.font = '700 84px "Barlow Condensed",sans-serif'; g.fillText('8', x, 176); g.font = '700 42px "Barlow Condensed",sans-serif'; g.fillText('MPH', x, 236); g.font = '700 96px "Barlow Condensed",sans-serif'; g.fillText('NO WAKE', x, 374) } })
    const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ map: t, roughness: .4 })); m.castShadow = true; extra.add(m) }
  const marks = REAL ? landmarks(scene, world, blocks) : null
  scene.add(k.group(), extra); return { shops: at_, update: t => marks?.update(t) }
}
