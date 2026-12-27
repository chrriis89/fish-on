import '@fontsource/barlow/latin-500.css'; import '@fontsource/barlow/latin-600.css'; import '@fontsource/barlow-condensed/latin-600.css'; import '@fontsource/barlow-condensed/latin-700.css'; import '@fontsource/oleo-script-swash-caps/latin-700.css'
import * as THREE from 'three'
import { texturesReady, progress, clamp, lerp, damp, wrapPi, data } from './util.js'
import { loadModels } from './models.js'
import { Env, PRESETS, U } from './env.js'
import { World } from './world.js'
import { Ripples, Water } from './water.js'
import { Pipeline } from './post.js'
import { Boat } from './boat.js'
import { buildStructures } from './structures.js'
import { School, setLo, fishMesh } from './fish.js'
import { Life } from './life.js'
import { LureCam } from './lurecam.js'
import { FX, Line } from './fx.js'
import { Fishing } from './fishing.js'
import { Tank } from './tank.js'
import { UI } from './ui.js'
import { TACKLE, SABIKI, TANKBAIT, BAITS, WEIGHTS, LINES, LN, JOBS, START_CASH, SHALLOW, AMAZON_AT } from './species.js'
import { lureModel } from './lures.js'
import { engine, dragSound, sfx, mute, suspend, initAudio } from './audio.js'
import { height, depth, SHOPS, REAL, X0, Z0, SIZE, shopNear, spotAt } from './lake.js'
import { Blocks } from './land.js'
import { Duty } from './patrol.js'
import { SEA, AMZ, PLACE, PLACES, MATCH, readSave, writeSave } from './place.js'
import { Duel } from './duel.js'
import { matchSave } from './kit.js'
import { seaY } from './sea.js'
import { OCEAN_AT } from './species.js'

const root = document.getElementById('ui'), dev = new URLSearchParams(location.search).has('dev'), dev2 = new URLSearchParams(location.search).get('dev') === '2'
const loadEl = document.getElementById('load'), bar = loadEl.querySelector('i'); progress.cb = (a, b) => { grow(38 + 52 * a / b) }
// Name each step and give the browser a moment to show it, so a stall can be seen and reported.
let at = 4; const grow = v => { at = Math.max(at, v); bar.style.width = at + '%' }
const stage = (t, v) => { loadEl.querySelector('p').textContent = t; grow(v); return new Promise(r => setTimeout(r, 30)) }
const fail = m => { loadEl.querySelector('p').textContent = m }
const clone = o => JSON.parse(JSON.stringify(o)) // structuredClone needs iOS 15.4
const fresh = { cash: START_CASH, bait: { worm: 20 }, lures: ['spinner'], lure: 'worm', rods: ['r1'], rod: 'r1', up: [], paint: 'ember', well: [], book: {}, job: 0, jobN: 0, seen: {}, q: null, wts: ['w1'], wt: null, lines: ['l1'], ln: 'l1', lic: 0 }
const old = readSave(); let save = clone(fresh); Object.assign(save, old || {})
// games saved before line was sold separately: string up every rod they own, so nothing they bought stops working
if (old && !old.lines) {
  const need = { r3: 1, o1: 1, a1: 1, r4: 2, o2: 2, a2: 2, o3: 3, a3: 3, o4: 4, a4: 4 }, best = g => Math.max(0, ...(g.rods || []).map(id => need[id] || 0)); let top = best(save); save.ln = LINES[top].id
  for (const g of Object.values(save.gear || {})) { const k = best(g); g.ln = LINES[k].id; top = Math.max(top, k) } save.lines = LINES.slice(0, top + 1).map(l => l.id)
}
// each place keeps its own tackle, rods and jobs; cash, fish and the boat come along
const GEAR = ['bait', 'lures', 'lure', 'rods', 'rod', 'job', 'jobN', 'ln'], KIT = { lake: fresh, ocean: { bait: { shrimp: 12 }, lures: ['feather'], lure: 'shrimp', rods: ['o1'], rod: 'o1', job: 0, jobN: 0, ln: 'l2' }, amazon: { bait: { meat: 12 }, lures: ['prop'], lure: 'meat', rods: ['a1'], rod: 'a1', job: 0, jobN: 0, ln: 'l2' } }
if ((save.at || 'lake') !== PLACE) { const other = save.gear?.[PLACE] || clone(KIT[PLACE]), mine = {}; for (const k of GEAR) { mine[k] = save[k]; save[k] = other[k] } save.gear = { ...save.gear, [save.at || 'lake']: mine }; save.at = PLACE }
// the loaner rods away from the lake come strung with 40 lb line
if (PLACE !== 'lake' && !save.lines.includes('l2')) save.lines.push('l2')
if (!LN[save.ln]) save.ln = 'l1'
// a match is played with its own tackle, and nothing in it touches the saved game
if (MATCH) save = matchSave(save)
const persist = () => { if (!MATCH) writeSave(save) }
// earlier versions held fish until they were sold at the shop; pay those out
const owed = (save.well || []).reduce((a, f) => a + f.pay, 0), owedN = (save.well || []).length; if (owedN) { save.cash += owed; save.well = []; persist() }

async function start() {
  const canvas = document.getElementById('gl'); const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.append(loadEl); loadEl.style.opacity = 1; fail('Your device paused the graphics. Reload to keep fishing.') })
  const scene = new THREE.Scene(), over = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 2, .06, AMZ ? 2400 : 9000); cam.layers.enable(1); scene.add(cam)
  // fonts are nice to have: never let them hold up the game
  const font = f => Promise.race([Promise.resolve(document.fonts?.load(f)).catch(() => {}), new Promise(r => setTimeout(r, 3000))])
  const [people, lo] = await Promise.all([data('./data/people.json'), data('./data/fishlo.json'), loadModels(), font('700 40px "Oleo Script Swash Caps"'), font('700 40px "Barlow Condensed"'), font('600 20px "Barlow Condensed"')]); setLo(lo)
  await stage(SEA ? 'Raising Catalina' : AMZ ? 'Growing the jungle' : 'Planting the shoreline', 12)
  const env = new Env(r, scene), world = new World(scene); await stage(SEA ? 'Filling the ocean' : AMZ ? 'Filling the river' : 'Filling the lake', 20); const rip = new Ripples(r), water = new Water(r, rip), pipe = new Pipeline(r); over.add(water.mesh); water.onMirror = on => world.mirror(on)
  let shop = SHOPS[0] // the bait shop we are at, or were last
  over.add(new THREE.HemisphereLight(0xffffff, 0x99aabb, 1.2)); const oSun = new THREE.DirectionalLight(0xffffff, 1); over.add(oSun)
  await stage('Launching the boat', 26)
  const boat = new Boat(scene, over, people, world.land ? world.land.blocks : new Blocks()); const place = buildStructures(scene, boat, world); const berth = (x, z, h) => { const [a, b] = shop.out(x, z); boat.pos.set(a, 0, b); boat.h = h + shop.ry }; const moor = () => { berth(-5.2, 221.2, -Math.PI / 2 - .12); boat.v = boat.vh = boat.thr = boat.steer = 0; boat.hit = null }; moor(); if (MATCH?.seat) { const s = MATCH.seat % 2 ? 1 : -1; berth(5.2 * s, 221.2 - 5 * (MATCH.seat >> 1), s * (Math.PI / 2 + .12)) } // side by side off the end of the dock
  await stage('Stocking the fish', 32)
  const school = new School(scene), fx = new FX(over, rip), line = new Line(over)
  const on = {}, G = { scene, over, cam, boat, school, fx, line, save, world, env, canvas, persist, on }
  const ui = { }; G.ui = new Proxy(ui, { get: (_, k) => typeof hud[k] === 'function' ? hud[k].bind(hud) : hud[k] })
  const fishing = new Fishing(G); G.fishing = fishing; const hud = new UI(root, G); hud.h.hidden = true; hud.mode = 'title'
  const tx = new THREE.CanvasTexture(hud.sonar); tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; hud.tex = tx; hud.scr = 1; boat.setScreen(tx)
  boat.rocks = (x, z) => world.rocks(x, z); const duty = new Duty({ scene, overScene: over, boat, cam, fx, save, persist }, people); hud.duty = duty
  let tod = MATCH ? MATCH.set.tod : SEA || AMZ ? 'day' : 'dusk'; const duel = new Duel(root, { scene, over3: over, people, boat, cam, fx, save, hud, fishing, duty, dev }); if (MATCH) hud.duel = duel
  const setTime = async k => { tod = k; await env.set(k); over.environment = scene.environment; over.environmentIntensity = .9; oSun.position.copy(U.uSun.value).multiplyScalar(50); oSun.color.copy(U.uSunCol.value); pipe.comp.m.material.uniforms.uExp.value = PRESETS[k].exposure }
  // ---- picture quality adapts to the device
  let scale = 1, qual = save.q ?? 1, W = 0, Hh = 0; const caps = () => [1.15, 1.7, 2.25][qual]
  function resize() { const w = innerWidth, h = innerHeight; const dpr = Math.min(devicePixelRatio || 1, caps()) * scale; const maxPx = [1.0e6, 1.75e6, 3.2e6][qual]; const k = Math.min(1, Math.sqrt(maxPx / (w * h * dpr * dpr))); r.setPixelRatio(1); r.setSize(Math.round(w * dpr * k), Math.round(h * dpr * k), false); W = w; Hh = h; const pw = canvas.width, ph = canvas.height; pipe.setSize(pw, ph); water.setSize(pw, ph, [.35, .5, .6][qual]); cam.aspect = w / h; fov() }
  let baseFov = 58; function fov() { const a = W / Hh; cam.fov = a < 1 ? Math.min(84, 2 * Math.atan(Math.tan(baseFov * Math.PI / 360) * Math.min(1.75, 1.22 / a)) * 180 / Math.PI) : baseFov; cam.updateProjectionMatrix() }
  addEventListener('resize', () => setTimeout(resize, 60)); on.quality = () => { qual = (qual + 1) % 3; save.q = qual; scale = 1; persist(); resize() }
  on.upgrade = () => { if (boat.paint !== save.paint) boat.setPaint(save.paint); water.u.uSeeThrough.value = save.up.includes('polar') ? .55 : 1 }; on.upgrade()
  await stage('Painting the scenery', 38); await setTime(tod); await texturesReady(); await stage('Almost there', 92); resize(); mute(save.mute)
  // lure pictures, rendered once
  { const S = 224, H = 170, rt = new THREE.WebGLRenderTarget(S, H, { samples: 4 }), sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, S / H, .01, 5); sc.environment = scene.environment; sc.environmentIntensity = 1.5; const d = new THREE.DirectionalLight(0xfff2dd, 4.5); d.position.set(1, 2, 1.4); sc.add(d); const px = new Uint8Array(S * H * 4), cv = document.createElement('canvas'); cv.width = S; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(S, H); hud.icons = {}; for (const t of [...TACKLE, ...(SEA ? [SABIKI] : []), ...WEIGHTS]) { const m = lureModel(t.id, 1); m.rotation.set(.18, Math.PI / 2 + .55, .12); if (t === SABIKI) m.rotation.set(0, .3, .75); sc.add(m); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), q = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); const dist = Math.max(z.x / (S / H), z.y) / 2 / Math.tan(12 * Math.PI / 180) * 1.12 + z.z / 2; c.position.set(q.x, q.y + dist * .12, q.z + dist); c.lookAt(q); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, c); r.readRenderTargetPixels(rt, 0, 0, S, H, px); for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const a = ((H - 1 - j) * S + i) * 4, o = (j * S + i) * 4; for (let k = 0; k < 3; k++) { const v = px[a + k] / 255; im.data[o + k] = Math.pow(Math.min(1, v * 1.25 / (v * .35 + 1)), 1 / 2.2) * 255 } im.data[o + 3] = px[a + 3] } x.putImageData(im, 0, 0); hud.icons[t.id] = cv.toDataURL('image/png'); sc.remove(m) } rt.dispose(); r.setRenderTarget(null) }

  // ---- modes
  const chase = { yaw: boat.h, pitch: .235, off: 0, t: 9 }; const C = new THREE.Vector3(), L = new THREE.Vector3(); let shopT = 0
  on.look = (dx, dy) => { if (hud.mode === 'fish') fishing.look(dx, dy); else if (hud.mode === 'drive') { chase.off -= dx * .006; chase.pitch = clamp(chase.pitch + dy * .004, .03, .75); chase.t = 0 } }
  on.reset = () => { if (MATCH) return; save = clone(fresh); persist(); location.reload() }; on.travel = to => { if (MATCH) return; hud.letGo(); save.place = to; save.go = 1; persist(); root.append(fade); fade.style.opacity = 1; setTimeout(() => location.reload(), 450) }; on.fish = () => { if (MATCH && !duel.live) return; if (duty.st === 'chase') { hud.toast('The warden wants a word first.'); return } if (hud.mode !== 'drive') return; if (depth(boat.pos.x, boat.pos.z) < .6) { hud.toast('Too shallow to fish here. Move somewhere deeper.'); return } hud.mode = 'fish'; boat.v *= .3; fishing.enter(); hud.refresh() }
  on.drive = () => { if (MATCH && !duel.live) return; fishing.exit(); hud.mode = 'drive'; chase.yaw = boat.h; chase.off = 0; hud.refresh(); hud.coach('drive') }
  // live bait goes in the tank on the back deck, and we go and watch
  const tank = new Tank({ boat, fx, save, cam }); on.tank = async (n, from) => {
    const add = Math.min(n, tank.room), back = n - add, id = TANKBAIT; if (!add) { hud.toast('Your bait tank is full, so they went back.'); return } if (!tank.body) { hud.busy = true; hud.refresh(); await Promise.race([tank.load(), new Promise(r => setTimeout(r, 4000))]); hud.busy = false }
    if (tank.body && hud.mode === 'fish') { const yaw = fishing.yaw; hud.mode = 'tank'; hud.el.toast.classList.remove('show'); fishing.stow(true); tank.begin(BAITS[id], add, from, () => hud.tanked(add, back, use => { tank.end(); hud.mode = 'fish'; fishing.stow(false); fishing.yaw = yaw; fishing.pitch = -.16; if (use) { save.lure = id; save.rig = null; fishing.equip(); persist() } hud.refresh() })) }
    save.bait[id] = (save.bait[id] || 0) + add; persist(); hud.refresh(); if (hud.mode !== 'tank') hud.toast(`${add} more in the bait tank.`)
  }; setTimeout(() => tank.id && tank.load(), 6000)
  on.time = async k => { root.append(fade); fade.style.opacity = 1; await new Promise(r => setTimeout(r, 450)); await setTime(k); fade.style.opacity = 0; setTimeout(() => fade.remove(), 600) }
  on.shop = () => { if (MATCH) return; hud.mode = 'shop'; shopT = 0; engine(0, 0); hud.refresh(); hud.openShop(); hud.onClose = () => { hud.mode = 'drive'; hud.refresh() } }
  // straight to the bait shop from the map: tie up at Sully's dock and walk in
  let heading = false; on.toShop = async to => {
    if (heading || MATCH) return; heading = true; hud.closeSheet(); hud.busy = true; hud.refresh(); root.append(fade); void fade.offsetWidth; fade.style.opacity = 1; await new Promise(r => setTimeout(r, 480))
    if (hud.mode === 'fish') fishing.exit(); shop = to || shopNear(boat.pos.x, boat.pos.z); moor(); chase.yaw = boat.h; chase.off = 0; hud.way = null; hud.busy = false; on.shop(); cut.m = 'shop'; cut.t = 1; fade.style.opacity = 0; setTimeout(() => fade.remove(), 600); heading = false
  }
  // the real places are big, so a spot picked on the map can be reached without the drive
  on.run = async s => {
    if (heading || MATCH && !duel.live) return; if (s.type === 'shop' && !MATCH) return on.toShop(s.shop); heading = true; hud.closeSheet(); hud.busy = true; hud.refresh(); root.append(fade); void fade.offsetWidth; fade.style.opacity = 1; await new Promise(r => setTimeout(r, 480))
    if (hud.mode === 'fish') { fishing.exit(); hud.mode = 'drive' } let best = [s.x, s.z], bs = -1; for (let i = 0; i < 90; i++) { const a = i * 2.4, r = Math.sqrt(i / 90) * s.r * 1.1, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; let d = 9; for (let k = 0; k < 8; k++) d = Math.min(d, depth(x + Math.sin(k * .785) * 7, z + Math.cos(k * .785) * 7)); if (boat.blocks.hits(x, z, 6)) d = 0; const v = Math.min(d, 2.5) - r / s.r * .4; if (v > bs) { bs = v; best = [x, z] } }
    boat.pos.set(best[0], 0, best[1]); boat.h = Math.atan2(s.x - best[0], s.z - best[1]) || Math.PI; boat.v = boat.vh = boat.thr = 0; boat.hit = null; chase.yaw = boat.h; chase.off = 0; hud.way = null; hud.busy = false; hud.refresh(); cut.t = 1; cam.position.set(best[0], 4, best[1]); await new Promise(r => setTimeout(r, 60)); world.update(1, cam, true); fade.style.opacity = 0; setTimeout(() => fade.remove(), 600); heading = false
  }
  const fade = document.createElement('div'); fade.style.cssText = 'position:absolute;inset:0;background:#081c22;opacity:0;transition:opacity .45s'
  // ---- title
  const ORDER = Object.keys(PLACES), openTo = { lake: 1, ocean: SEA || save.sea, amazon: AMZ || save.river }, opens = { ocean: `opens at $${OCEAN_AT}`, amazon: `$${AMAZON_AT} on the ocean` }
  const title = document.createElement('div'); title.id = 'title'; title.innerHTML = `<div class="logo">Fish On!</div><div class="bot"><div class="times">${Object.entries(PRESETS).map(([k, p]) => `<button data-k="${k}" class="${k === tod ? 'act' : ''}">${p.label}<span>${p.clock}</span></button>`).join('')}</div><div class="water">${ORDER.map(k => `<button class="${k === PLACE ? 'act' : ''}" ${openTo[k] ? '' : 'disabled'}>${PLACES[k].full}<span>${k === PLACE ? 'you are here' : openTo[k] ? PLACES[k].fish : opens[k]}</span></button>`).join('')}</div><div class="go2"><button id="fin">Multiplayer tournaments<span>challenge your friends, live</span></button><button id="play">Go fishing</button></div></div>`
  root.insertBefore(title, loadEl); title.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => { initAudio(); title.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('act', x === b)); await on.time(b.dataset.k); root.append(title) })
  title.querySelectorAll('.water button').forEach((b, i) => { const to = ORDER[i]; b.onclick = () => { if (to !== PLACE) { on.travel(to); save.go = 0; persist() } } })
  title.querySelector('#fin').onclick = () => { initAudio(); duel.open() }
  title.querySelector('#play').onclick = () => { initAudio(); title.style.opacity = 0; title.style.pointerEvents = 'none'; setTimeout(() => title.remove(), 700); hud.h.hidden = false; hud.mode = 'drive'; chase.yaw = boat.h; hud.refresh(); setTimeout(() => hud.coach('drive'), 1200); if (owedN) setTimeout(() => { hud.earned(owed); hud.toast(`Sully paid you $${owed} for the ${owedN} fish in your livewell. From now on you get paid as soon as you catch one.`, 7000) }, 900); const j = JOBS[save.job]; if (j) setTimeout(() => { if (hud.mode === 'drive' && !hud.sheet) hud.toast(`Sully's job board: ${j.t}. Pays $${j.pay}.`, 6000) }, 7600) }

  // glide between camera setups instead of cutting
  const cut = { m: 'title', t: 1, p: new THREE.Vector3(), q: new THREE.Quaternion(), lp: new THREE.Vector3(), lq: new THREE.Quaternion() }
  function camera(dt) {
    if (hud.mode !== cut.m) { cut.m = hud.mode; cut.p.copy(cut.lp); cut.q.copy(cut.lq); cut.t = cut.lp.distanceTo(boat.pos) < 60 ? 0 : 1 }
    aim(dt); const nr = AMZ || hud.mode !== 'drive' && hud.mode !== 'title' ? .06 : .25; if (cam.near !== nr) { cam.near = nr; cam.updateProjectionMatrix() } if (cut.t < 1) { cut.t = Math.min(1, cut.t + dt / 1.1); const e = cut.t * cut.t * (3 - 2 * cut.t); cam.position.lerpVectors(cut.p, C.copy(cam.position), e); cam.quaternion.slerpQuaternions(cut.q, cam.quaternion.clone(), e) }
    cut.lp.copy(cam.position); cut.lq.copy(cam.quaternion)
  }
  function aim(dt) {
    if (hud.mode === 'title') { const t = clock * .035, a = -2.55 + Math.sin(t) * .22 + shop.ry; C.set(boat.pos.x + Math.sin(a + 3.3) * 7.6, 1.55 + Math.sin(t * 1.3) * .2, boat.pos.z + Math.cos(a + 3.3) * 7.6); C.x += shop.s * 1.5; C.z += shop.c * 1.5; const lx = W / Hh < 1 ? -.2 : -1.2; L.set(boat.pos.x + lx * shop.c - shop.s, 1.35, boat.pos.z - lx * shop.s - shop.c); cam.position.copy(C); cam.lookAt(L) }
    else if (hud.mode === 'shop') { shopT += dt; const e = 1 - Math.exp(-shopT * 1.6); const Y = place.shops[shop.id].shopY, [cx, cz] = shop.out(lerp(3.5, -2.4, e), lerp(252, 257.6, e)), [lx, lz] = shop.out(lerp(0, W / Hh > 1.1 ? -4.6 : 1.4, e), 267); C.set(cx, Y + 1.75, cz); L.set(lx, Y + (W / Hh > 1.1 ? 1.5 : -1.2), lz); cam.position.copy(C); cam.lookAt(L) }
    else if (hud.mode === 'drive') { chase.t += dt; if (chase.t > 1.6 && Math.abs(boat.v) > 1.5) chase.off = damp(chase.off, 0, 1.4, dt); chase.yaw += wrapPi(boat.h - chase.yaw) * (1 - Math.exp(-3.2 * dt)); const y = chase.yaw + chase.off, sp = Math.abs(boat.v), d = lerp(6.9, 8.6, clamp(sp / 17)) * (W / Hh < 1 ? 1.12 : 1), cp = Math.cos(chase.pitch); C.set(boat.pos.x - Math.sin(y) * d * cp, .95 + Math.sin(chase.pitch) * d + .55, boat.pos.z - Math.cos(y) * d * cp); C.y = Math.max(C.y, height(C.x, C.z) + .8, .6); cam.position.copy(C); L.set(boat.pos.x + Math.sin(y) * 3, 1.05, boat.pos.z + Math.cos(y) * 3); cam.lookAt(L); const sk = clamp((sp - 9) / 8) * .012; cam.rotateZ(boat.vh * .035 + Math.sin(clock * 23) * sk * .4); cam.position.y += Math.sin(clock * 19) * sk; if (SEA) cam.position.y = Math.max(cam.position.y + seaY(boat.pos.x, boat.pos.z) * .7, seaY(C.x, C.z) + .55); const bf = 58 + clamp(sp / 17) * 9; if (Math.abs(bf - baseFov) > .05) { baseFov = bf; fov() } return }
    else if (hud.mode === 'tank') { tank.aim(C, L, dt, W / Hh); cam.position.copy(C); cam.lookAt(L) }
    else if (hud.mode === 'scene') { duty.aim(C, L, dt, W / Hh); cam.position.copy(C); cam.lookAt(L) }
    const z = hud.mode === 'fish' ? fishing.zoom : 58; if (Math.abs(baseFov - z) > .02) { baseFov = z; fov() }
  }
  const life = new Life(scene, fx), lc = new LureCam(r); let lastDt = .016
  let clock = 0, frame = 0, tms = 0, tn = 0, slow = 0, wary = 8, rose = 0
  function tick(dt) {
    if (fishing.state === 'fight' && fishing.mode === 'jump') dt *= .5 // slow motion while a fish is in the air
    clock += dt; lastDt = dt; const paused = hud.paused && hud.mode !== 'shop'; const inp = hud.update(paused ? 0 : dt)
    const nd = hud.mode === 'drive' && (shop = shopNear(boat.pos.x, boat.pos.z), Math.hypot(boat.pos.x - shop.x, boat.pos.z - shop.z) < 17) && Math.abs(boat.v) < 5; if (nd !== hud.nearDock) { hud.nearDock = nd }
    if (!paused) { boat.update(dt, { drive: hud.mode === 'drive', x: inp.x, y: inp.y, engine: save.up.includes('engine') ? 1.3 : 1 }, rip, fx); engine(Math.abs(boat.v), hud.mode === 'drive' ? Math.abs(boat.thr) : 0) }
    if (!paused) { if (tank.on) tank.act(dt); tank.update(dt) } if (!paused && hud.mode !== 'title' && hud.mode !== 'shop' && hud.mode !== 'tank') duty.update(dt, hud, tod)
    if (hud.mode === 'fish') fishing.update(paused ? 0 : dt, inp, tod); camera(dt); cam.updateMatrixWorld(true)
    if (hud.mode === 'drive' && boat.v < .8 && clock > 12 && spotNear()) hud.coach('anchor')
    if (!paused) { school.update(dt, cam, boat, fishing.lure, tod); life.update(dt, cam, boat, school, hud.mode); fx.update(dt); const fc = hud.mode === 'fish' ? L.copy(boat.pos).addScaledVector(cam.getWorldDirection(C), 16) : boat.pos; rip.update(dt, fc) }
    duel.update(dt); place.update(clock); if (REAL && !paused) edge(dt); env.update(paused ? 0 : dt, hud.mode === 'title' || hud.mode === 'shop' ? L.set(cam.position.x, 0, cam.position.z) : boat.pos); world.update(dt, cam, !frame)
  }
  // nothing past the edge of the map, so the boat eases to a halt there
  let warned = 0; const edge = dt => { warned -= dt; const p = boat.pos, ox = Math.max(0, p.x - X0 - SIZE + 90) + Math.min(0, p.x - X0 - 90), oz = Math.max(0, p.z - Z0 - SIZE + 90) + Math.min(0, p.z - Z0 - (SEA ? 90 : 420)); if (!ox && !oz) return; p.x -= ox * Math.min(1, dt * 1.5); p.z -= oz * Math.min(1, dt * 1.5); boat.v *= Math.exp(-dt * .9); if (warned <= 0) { warned = 9; hud.toast(`That is the edge of the ${SEA ? 'chart' : 'map'}. Turn back toward the gold rings.`) } }
  const spotNear = () => !!spotAt(boat.pos.x, boat.pos.z)
  const hideM = [line.m, fishing.lureG]
  function draw() { r.info.reset(); hideM[2] = fishing.rod.g; hideM[3] = fishing.cm || fishing.lureG; hideM[4] = hud.mode === 'fish' ? boat.motor : fishing.lureG; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = qual > 0 || frame % 2 === 0; frame++; water.renderMirror(scene, cam, [...new Set(hideM)]); pipe.render(scene, over, cam, water, { rays: qual > 0 })
    const s = fishing.state, el = hud.camEl(); if (el) { const b = el.getBoundingClientRect(), k = canvas.width / W, F = fishing, fight = s === 'fight', bob = F.bobbing, down = fight ? 0 : -F.lure.y; const foc = fight ? L.set(F.mesh.position.x, F.fy, F.mesh.position.z) : L.set(F.lure.x, bob ? F.ly ?? -.5 : F.lure.y, F.lure.z); lc.q.m.material.uniforms.e.value = PRESETS[tod].exposure * (2.1 + clamp(down / 30) * 2.2); lc.render(scene, world, foc, F.foot, fight ? F.f.m : F.rig ? 1.05 : .22, fight ? null : F.f, lastDt, { x: b.left * k, y: b.top * k, w: b.width * k, h: b.height * k, r: 13 * k }, canvas.width, canvas.height, [fishing.rod.g, boat.g]) } else lc.on = false }
  let last = performance.now(), raf; function loop(t) { raf = requestAnimationFrame(loop); const ms = t - last; last = t; tick(Math.min(ms / 1000, .05))
    // drop or raise resolution to hold a smooth frame rate; if a raise proves too much, wait far longer before trying again, so the picture doesn't pulse
    if (ms < 200) { tms += ms; if (++tn >= 50) { rose--; const a = tms / tn; tms = tn = 0; if (a > 30 && scale <= .551 && qual > 0) { qual--; scale = .8; resize(); slow = 20 } else if (a > 24 && scale > .55) { if (rose > 0) wary = Math.min(200, wary * 3); scale = Math.max(.55, scale * (a > 34 ? .8 : .9)); resize(); slow = Math.max(6, wary) } else if (a < 17.2 && scale < 1 && --slow < 0) { scale = Math.min(1, scale * 1.06); resize(); slow = wary; rose = 7 } } }
    if (!window.noDraw) draw() }
  document.addEventListener('visibilitychange', () => { const h = document.hidden; suspend(h); if (!dev || dev2) { cancelAnimationFrame(raf); if (!h) { last = performance.now(); raf = requestAnimationFrame(loop) } } })
  tick(.016); r.compile(scene, cam); r.compile(over, cam); draw(); bar.style.width = '100%'; loadEl.style.opacity = 0; loadEl.style.pointerEvents = 'none'; setTimeout(() => loadEl.remove(), dev ? 0 : 900)
  if (MATCH) { title.remove(); chase.yaw = boat.h; hud.mode = 'drive'; duel.begin() } else if (duel.invited()) duel.open()
  if (save.go && !MATCH) { save.go = 0; persist(); title.querySelector('#play').onclick() }
  if (dev) window.HT = height
  if (dev) window.G = { ...G, duel, duty, tank, sfx, engine, dragSound, lc, life, ui: hud, fishing, tick, draw, setTime, r, THREE, chase, U, pipe, water, rip, place, fishMesh, title, on, step: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) tick(dt) }, view: (x, y, z, a, b, c) => { cam.position.set(x, y, z); cam.lookAt(a, b, c); cam.updateMatrixWorld(true); world.update(1, cam, true); draw() } }; if (!dev || dev2) raf = requestAnimationFrame(loop)
  window.ready = true
}
start().catch(e => { console.error(e); fail(/webgl/i.test(e?.message) ? 'This device could not start the 3D graphics. Update iOS, Safari or Chrome, then try again.' : /fetch|load|network|json/i.test(e?.message || e?.type) ? 'The download was interrupted. Check your connection, then reload.' : 'The game could not start. Reload to try again.') })
