// Terrain, forest, shoreline plants, underwater weeds and rocks.
import * as THREE from 'three'
import { H, N, SIZE, CELL, height, shore, SPOTS, CABINS, SHOPS, REAL } from './lake.js'
import { Land, shopClear } from './land.js'
import { patch, U } from './env.js'
import { tex, rng, clamp, smooth, lerp, noise, fbm, canvasTex } from './util.js'
import { geom, impostors } from './models.js'
import { SEA, AMZ } from './place.js'
import { cover } from './lake.js'
import { WOOD, SAND, ROCK, PAVE } from './geo.js'
import { seaPlants } from './tropics.js'
import { riverPlants } from './jungle.js'

const WHITE = new THREE.Color(1, 1, 1)
const M4 = THREE.Matrix4, V3 = THREE.Vector3
const NOREFL = 1 // layer for things skipped in the mirror pass

// real ground cover: lawns, streets, beaches, bare rock; on the coast the rest is dry chaparral
const GROUND = !REAL ? '' : (SEA ? `{vec3 dry=(g*.7+gv*.25)*vec3(1.62,1.18,.62);float bush=smoothstep(.46,.70,texture2D(tL,p*.0131).g*.9+n2*.35);dry=mix(dry,g*vec3(.62,.70,.40)+vec3(.006,.010,.0),bush*.8);land=mix(dry,land,vF);}` : `land=mix(land,g*vec3(1.05,1.02,.80),(1.-vF)*.35);`) +
  `land=mix(land,g*vec3(1.25,1.62,.78)+vec3(.012,.022,.0),vC.x);float ln=texture2D(tM,p*.31).r;land=mix(land,vec3(${SEA ? '.40,.38,.35' : '.27,.27,.27'})*(.72+.6*ln),smoothstep(.35,.62,vC.y));land=mix(land,gv${SEA ? '*vec3(1.08,1.,.88)' : '*vec3(1.35,1.22,.98)'},smoothstep(.2,.7,vC.z));`
const SHORELINE = SEA ? 'rk0=mix(rk0,vec3(dot(rk0,vec3(.34,.5,.16))),.7)*1.1;gv=mix(mix(gv,rk0*vec3(1.1,.98,.80),.55),gv,smoothstep(.1,.5,vC.z));gv=mix(gv,rk0,smoothstep(.2,.6,vC.w));land=mix(land,rk0*vec3(1.1,1.05,.97),smoothstep(.04,.32,vC.w));' : // red Carolina clay under the grass line, riprap where the map has it
  'vec3 clay=md*vec3(2.5,1.32,.80)+vec3(.05,.015,.0);vec3 gv0=gv;gv=mix(clay,gv,smoothstep(.35,.75,n1*.6+n2*.4));gv=mix(gv,gv0*vec3(1.3,1.18,.95),smoothstep(.1,.5,vC.z));land=mix(land,rk0*.9,smoothstep(.3,.7,vC.w));'
function forestDensity(x, z) { if (AMZ) return .9; return smooth(-.35, .25, fbm(x * .014 + 3, z * .014, 3)) }
const clearings = [[0, 285, 34], ...CABINS.map(([x, z]) => [x + 16, z, 17])]
const cleared = (x, z) => { let m = 1; for (const [a, b, r] of clearings) m = Math.min(m, smooth(r * .8, r * 1.15, Math.hypot(x - a, z - b))); return m }

export class World {
  constructor(scene) {
    this.scene = scene; this.scatters = []; this.by = {}; this.gens = []; this.done = new Map(); this.treeTint = treeTint; const mat = this.ground()
    if (REAL) { this.nearTrees({}); this.land = new Land(scene, mat, this); this.impMesh = this.land.impMesh; this.impU = this.land.impU } else { this.terrain(mat); this.forest() }
    this.forest_ = [...this.scatters.flatMap(s => s.meshes), ...(REAL ? [this.land.built] : [])]; this.plants(); this.t = 0
  }

  ground() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff })
    mat.defines = { USE_UV: '' }
    const u = { tG: { value: tex('grass_c.jpg', { aniso: 8 }) }, tL: { value: tex('leaves_c.jpg') }, tR: { value: tex(SEA || AMZ ? 'sand_c.jpg' : 'gravel_c.jpg', { aniso: 8 }) }, tRn: { value: tex(SEA || AMZ ? 'sand_n.jpg' : 'gravel_n.jpg', { srgb: false }) }, tM: { value: tex('ground_c.jpg') }, tB: { value: tex('boulder_c.jpg') } }
    patch(mat, {
      key: 'terrain', uniforms: u, vp: 'attribute float aF;varying float vF;varying vec3 vNw;' + (REAL ? 'attribute vec4 aC;varying vec4 vC;' : ''), v: 'vF=aF;vNw=normal;' + (REAL ? 'vC=aC;' : ''),
      fp: 'uniform sampler2D tG,tL,tR,tRn,tM,tB;varying float vF;varying vec3 vNw;' + (REAL ? 'varying vec4 vC;' : ''),
      f: `{vec2 p=vWP.xz;float y=vWP.y;
        float n1=texture2D(tM,p*.011).g*2.2;float n2=texture2D(tL,p*.037).r*1.5;
        vec3 g=texture2D(tG,p*.21).rgb;g=mix(g,texture2D(tG,p*.049+.3).rgb,.45);g*=mix(vec3(1.05,.98,.62),vec3(.72,.92,.55),clamp(n1*1.4-.4,0.,1.))*1.05;
        vec3 lf=texture2D(tL,p*.16).rgb*vec3(.50,.56,.40);
        vec3 gv=texture2D(tR,p*.23).rgb;vec3 gv2=texture2D(tR,p*.071).rgb;gv=mix(gv,gv2,.4);
        vec3 md=texture2D(tM,p*.17).rgb;
        float slope=1.-vNw.y;
        vec3 land=mix(g,lf,clamp(vF*1.5-.15+(n2-.5)*.6,0.,1.));land*=mix(1.,.62,vF);${GROUND}
        vec3 rk=${SEA ? 'mix(texture2D(tB,vec2(p.x+p.y,y*1.3)*.14).rgb,texture2D(tB,vec2(p.x-p.y*.6,y)*.019).rgb,.6)' : 'texture2D(tB,vec2(p.x+p.y,y*1.3)*.14).rgb'}*1.5+.05;${REAL ? 'vec3 rk0=texture2D(tB,p*.17).rgb*1.5+.05;' : ''}land=mix(land,rk${SEA ? '*mix(vec3(1.35,1.10,.78),vec3(1.12,1.10,1.04),clamp(vC.w*1.5,0.,1.))' : ''},smoothstep(${SEA ? '.36,.62' : REAL ? '.34,.5' : '.22,.4'},slope+(n2-.5)*.12));
        float beach=smoothstep(${SEA ? '.75,.25' : AMZ ? '.60,.15' : '.95,.32'},y+(n2-.5)*.5);${AMZ ? 'float isl=smoothstep(40.,22.,distance(p,vec2(110.,60.)))+smoothstep(36.,20.,distance(p,vec2(0.,262.)));isl=clamp(isl,0.,1.);beach=max(beach,isl*smoothstep(1.5,1.,y));land*=vec3(.70,.66,.46);vec3 mud=md*vec3(1.45,1.02,.64);gv=mix(mix(mud,gv*vec3(.66,.53,.37),.35+.3*n2),gv*vec3(1.08,1.,.86),isl);' : ''}${REAL ? SHORELINE : ''}vec3 c=mix(land,gv*vec3(1.02,.98,.90),beach);
        // underwater: pebbles in the shallows fading to pale silt and dark mud, with algae patches
        float d=-y;vec3 bed=mix(gv*vec3(1.05,1.0,.86),md*vec3(1.55,1.5,1.12),smoothstep(.6,3.2,d+(n2-.5)*1.6));
        bed=mix(bed,bed*vec3(.50,.72,.36),smoothstep(.45,.95,n1+n2*.35-.25)*smoothstep(.4,1.6,d)*.8);
        ${AMZ ? 'bed=mix(gv*vec3(.92,.86,.62),md*vec3(1.35,1.12,.66),smoothstep(.8,4.5,d+(n2-.5)*1.6));bed=mix(bed,bed*vec3(.55,.66,.34),smoothstep(.45,.95,n1+n2*.35-.25)*smoothstep(.4,1.6,d)*.7);' : ''}
        ${SEA ? `bed=mix(gv*vec3(1.04,1.02,.98),gv*vec3(.62,.72,.78),smoothstep(14.,40.,d));float sg=smoothstep(.50,.85,n1*.75+n2*.45-.28);bed=mix(bed,vec3(.050,.085,.035)*(.6+n2),sg*smoothstep(1.,2.5,d)*smoothstep(26.,14.,d)*.82);bed=mix(bed,rk*vec3(.62,.52,.44),smoothstep(.16,.34,slope));` : ''}
        c=mix(c,bed,step(0.,d));
        c*=mix(1.,${SEA ? '.66' : '.52'},smoothstep(.30,.04,y)*step(-.02,y)); // wet band
        c*=mix(1.,.74,smoothstep(0.,.25,d));
        diffuseColor.rgb=c;}`,
      fn: `{vec3 q=texture2D(tRn,vWP.xz*.23).xyz*2.-1.;float k=vWP.y<.8?1.05:.35;k*=smoothstep(90.,15.,length(vWP-cameraPosition));vec3 w=normalize(vNw+vec3(q.x,0.,-q.y)*k);normal=normalize((viewMatrix*vec4(w,0.)).xyz);}`,
    })
    return mat
  }
  terrain(mat) {
    const CH = 8, Q = N / CH, idx = {}
    const mkIdx = st => { const a = [], W = Q + 1; for (let j = 0; j < Q; j += st) for (let i = 0; i < Q; i += st) { const k = j * W + i, r = k + st, d = k + st * W, e = d + st; a.push(k, d, r, r, d, e) }
      const sk = W * W; const side = (f, base) => { for (let i = 0; i < Q; i += st) { const p = f(i), q = f(i + st), P = sk + base + i, R = sk + base + i + st; a.push(p, q, P, q, R, P, p, P, q, q, P, R) } }
      side(i => i, 0); side(i => Q * W + i, W); side(i => i * W, 2 * W); side(i => i * W + Q, 3 * W); return new THREE.BufferAttribute(new Uint16Array(a), 1) }
    for (const s of [1, 2, 4, 8]) idx[s] = mkIdx(s)
    this.chunks = []
    const h = (i, j) => H[clamp(j, 0, N) * (N + 1) + clamp(i, 0, N)]
    for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++) {
      const W = Q + 1, n = W * W + 4 * W, p = new Float32Array(n * 3), nm = new Float32Array(n * 3), f = new Float32Array(n)
      const put = (k, i, j, drop) => { const x = (i / N - .5) * SIZE, z = (j / N - .5) * SIZE; p[k * 3] = x; p[k * 3 + 1] = h(i, j) - drop; p[k * 3 + 2] = z
        const nx = h(i - 1, j) - h(i + 1, j), nz = h(i, j - 1) - h(i, j + 1), l = Math.hypot(nx, 2 * CELL, nz); nm[k * 3] = nx / l; nm[k * 3 + 1] = 2 * CELL / l; nm[k * 3 + 2] = nz / l
        const sh = -shore(x, z); f[k] = sh > 0 ? forestDensity(x, z) * smooth(2, 9, sh) * cleared(x, z) : 0 }
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) put(j * W + i, ci * Q + i, cj * Q + j, 0)
      for (let i = 0; i < W; i++) { const b = W * W; put(b + i, ci * Q + i, cj * Q, 3); put(b + W + i, ci * Q + i, cj * Q + Q, 3); put(b + 2 * W + i, ci * Q, cj * Q + i, 3); put(b + 3 * W + i, ci * Q + Q, cj * Q + i, 3) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nm, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 1)); g.setIndex(idx[4]); g.computeBoundingSphere()
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.scene.add(m); this.chunks.push(m)
    }
    this.idx = idx
    // distant hills ring so the terrain edge never shows
  }

  // ---- generic instanced scatter that keeps only instances near the camera
  scatter(name, parts, items, { range, cap, shadow = false, reflect = false }) {
    const cells = new Map(), CS = REAL ? 32 : 24, n = REAL ? cap : Math.min(cap, items.length)
    const meshes = parts.map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, n); im.count = 0; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; im.setColorAt(0, new THREE.Color(1, 1, 1)); if (!reflect) im.layers.set(NOREFL); this.scene.add(im); return im })
    const s = { name, cells, CS, range, cap: n, meshes, items }; this.scatters.push(s); this.by[name] = s; this.addItems(name, items); return s
  }
  addItems(name, items) {
    const s = this.by[name]; if (!s) return; const { cells, CS } = s
    for (const it of items) { const k = Math.floor(it.x / CS) + ',' + Math.floor(it.z / CS); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); it.m = new M4().compose(new V3(it.x, it.y, it.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(it.rx || 0, it.r || 0, it.rz || 0)), new V3(it.s, it.sy || it.s, it.s)); it.c = it.c || WHITE }
  }
  // Shore plants for the real places are made square by square as the camera gets near. n: tries per square of 32 m; lo, hi: distance from shore where it can grow
  gen(name, n, lo, hi, f, then) { this.gens.push({ name, n, lo, hi, f, then }) }
  grow(cx, cz, force) {
    const K = 4, ci = Math.floor(cx / 32), cj = Math.floor(cz / 32), want = []; for (let i = ci - K; i <= ci + K; i++) for (let j = cj - K; j <= cj + K; j++) { const k = i + ',' + j; if (!this.done.has(k)) want.push([Math.hypot(i + .5 - cx / 32, j + .5 - cz / 32), i, j, k]) }
    want.sort((a, b) => a[0] - b[0]); const t0 = performance.now()
    for (const [, i, j, k] of want) {
      const s0 = shore(i * 32 + 16, j * 32 + 16), R = this.R = rng((i * 7349 + j * 91813) >>> 0), cell = { cover: [], rocks: [], names: [] }; this.done.set(k, cell)
      for (const g of this.gens) { if (s0 - 27 > g.hi || s0 + 27 < g.lo) continue; const o = []; for (let q = 0; q < g.n; q++) { const x = (i + R()) * 32, z = (j + R()) * 32, sh = shore(x, z); if (sh > g.hi || sh < g.lo) continue; const it = g.f(x, z, height(x, z), sh); if (it) o.push(...(Array.isArray(it) ? it : [{ x, z, r: R() * 6.283, ...it }])) } if (!o.length) continue; for (const it of o) it.g = k; g.then?.(o, cell); if (Array.isArray(g.name)) g.name.forEach((n, q) => { cell.names.push(n); this.addItems(n, o.filter((_, i) => i % g.name.length === q)) }); else { cell.names.push(g.name); this.addItems(g.name, o) } }
      if (!force && performance.now() - t0 > 4) break
    }
    if (this.done.size > 420) for (const [k, c] of this.done) { const [i, j] = k.split(',').map(Number); if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) < 8) continue; for (const n of c.names) { const m = this.by[n].cells, l = m.get(k); if (l) m.set(k, l.filter(q => q.g !== k)) } this.done.delete(k) }
  }
  // is there cover for fish right here?
  covered(x, z) {
    const hit = s => (s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + .8) ** 2; if (this.structure.some(hit)) return true; if (!REAL) return false
    const i = Math.floor(x / 32), j = Math.floor(z / 32); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if (this.done.get(a + ',' + b)?.cover.some(hit)) return true; return this.land.blocks.hits(x, z, 1)
  }
  addRock(x, z, r) { const C = this.rockC, k = Math.floor(x / 8) + ',' + Math.floor(z / 8); if (!C.has(k)) C.set(k, []); C.get(k).push({ x, z, r }) }

  forest() {
    const R = rng(11), trees = []
    for (let gx = -SIZE / 2 + 6; gx < SIZE / 2 - 6; gx += 5.6) for (let gz = -SIZE / 2 + 6; gz < SIZE / 2 - 6; gz += 5.6) {
      const x = gx + R.range(-2.7, 2.7), z = gz + R.range(-2.7, 2.7), sh = -shore(x, z), c = R(), t = R(), sc = R()
      if (sh < 3.4 || cleared(x, z) < .9) continue
      if (AMZ && (sh < 9 || sh > 95 || Math.hypot(x - 110, z - 60) < 36)) continue
      if (SEA && (sh < 16 || z > 440 || z < 215)) continue
      const d = forestDensity(x, z); const far = smooth(90, 160, sh)
      if (c > d * .95 * lerp(1, .72, far) + .36) continue
      const y = height(x, z); if (y < .7) continue
      const birch = fbm(x * .02 - 7, z * .02 + 3, 2)
      const type = SEA ? 3 : AMZ ? (t < .36 ? 2 : 3) : t < .12 + smooth(.0, .3, birch) * .5 && sh < 60 ? (R() < .55 ? 2 : 3) : (t < .62 ? 0 : 1)
      trees.push({ x, y: y - .15, z, r: R() * 6.283, type, s: [1, 1, .62, .62][type] * lerp(.62, 1.28, sc * sc * .6 + sc * .4) * (sh < 7 ? .8 : 1) * (AMZ ? type === 2 ? 1.28 : 1.12 : 1), tint: R() })
    }
    this.trees = trees
    const names = ['spruceA', 'spruceB', 'aspen', 'oak'], NEAR = 20
    // far trees: view-dependent impostors
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, .5, 1, 0], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); q.setIndex([0, 1, 2, 2, 1, 3])
    const A = new Float32Array(trees.length * 4), B = new Float32Array(trees.length * 4), Cc = new Float32Array(trees.length * 4), Dd = new Float32Array(trees.length * 3)
    trees.forEach((t, i) => { const m = impostors[names[t.type]]; A.set([t.x, t.y, t.z, t.r], i * 4); B.set([m.w * t.s, m.h * t.s, m.n, m.y], i * 4); Cc.set([m.cw, m.ch, t.tint, t.type], i * 4); t.col = treeTint(t); Dd.set([t.col.r, t.col.g, t.col.b], i * 3) })
    q.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); q.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); q.setAttribute('iC', new THREE.InstancedBufferAttribute(Cc, 4)); q.setAttribute('iD', new THREE.InstancedBufferAttribute(Dd, 3)); q.instanceCount = trees.length
    const im = new THREE.MeshLambertMaterial({ alphaTest: .5, side: THREE.DoubleSide })
    this.impU = { uNear: { value: NEAR }, tA: { value: tex('imp_c.webp', { repeat: false }) }, tN: { value: tex('imp_n.jpg', { srgb: false, repeat: false }) } }
    patch(im, {
      key: 'imp', uniforms: this.impU,
      vp: 'attribute vec4 iA,iB,iC;attribute vec3 iD;varying vec2 vU0,vU1;varying float vMix,vH;varying vec3 vTint,vR,vF;uniform float uNear,uTime;',
      v: `{vec3 b=iA.xyz;vec2 toC=cameraPosition.xz-b.xz;float dist=length(toC);vec2 f=toC/max(dist,.01);vF=vec3(f.x,0.,f.y);vR=vec3(f.y,0.,-f.x);
        float a=atan(f.x,f.y)-iA.w;float n=iB.z;float k=fract(a/6.2831853)*n;float k0=floor(k);vMix=k-k0;float k1=mod(k0+1.,n);k0=mod(k0,n);
        vec2 c=iC.xy;vec2 u=vec2(uv.x,uv.y)*vec2(.99,.995)+vec2(.005,.0);float yb=1.-iB.w-c.y;vU0=vec2((k0+u.x)*c.x,yb+u.y*c.y);vU1=vec2((k1+u.x)*c.x,yb+u.y*c.y);vH=uv.y;vTint=iD;
        float sway=sin(uTime*.9+iA.x*.3+iA.z*.2)*.012*uv.y*uv.y*iB.y*.25;
        float show=step(uNear*(.93+.14*iC.z),dist);
        transformed=b+(vR*(position.x*iB.x+sway)+vec3(0.,position.y*iB.y,0.))*show;}`,
      fp: 'varying vec2 vU0,vU1;varying float vMix,vH;varying vec3 vTint,vR,vF;uniform sampler2D tA,tN;',
      f: `float w=smoothstep(.25,.75,vMix);vec4 c0=texture2D(tA,vU0),c1=texture2D(tA,vU1);vec4 c=mix(c0,c1,w);vec2 dx=dFdx(vU0*2048.),dy=dFdy(vU0*2048.);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
        ${AMZ ? 'float mx=max(c.r,max(c.g,c.b)),sat=(mx-min(c.r,min(c.g,c.b)))/max(mx,.001);vec3 vT=mix(vec3(.62,.60,.52),vTint,smoothstep(.18,.42,sat));' : 'vec3 vT=vTint;'}
        diffuseColor=vec4(c.rgb*vT*mix(.62,1.,smoothstep(0.,.35,vH)),c.a*(1.+lod*.28));`,
      fn: `vec3 nn=mix(texture2D(tN,vU0).xyz,texture2D(tN,vU1).xyz,w)*2.-1.;vec3 nw=normalize(vR*nn.x+vec3(0.,1.,0.)*nn.y+vF*nn.z);normal=normalize((viewMatrix*vec4(nw,0.)).xyz);`,
      fe: `{vec3 vd=normalize(vWP-cameraPosition);float b=pow(max(dot(vd,uSun),0.),5.);outgoingLight+=diffuseColor.rgb*uSunCol*b*.30*smoothstep(.1,.6,vH);}`,
    })
    const mesh = new THREE.Mesh(q, im); mesh.frustumCulled = false; this.scene.add(mesh); this.impMesh = mesh
    const col = {}; for (const t of trees) if (-shore(t.x, t.z) < 46) (col[names[t.type]] ||= []).push({ x: t.x, y: t.y, z: t.z, r: t.r, s: t.s, c: t.col, near: NEAR * (.93 + .14 * t.tint) })
    this.nearTrees(col); for (const s of this.scatters) s.meshes[0].userData.plain = 1
    this.NEAR = NEAR
  }
  // near trees: real geometry
  nearTrees(col) {
    const names = ['spruceA', 'spruceB', 'aspen', 'oak'], NEAR = AMZ ? 20 : 42
    const leafMat = (map, key, trans) => foliage(new THREE.MeshLambertMaterial({ map: tex(map, { repeat: false }), alphaTest: .4, side: THREE.DoubleSide }), key, .05, trans)
    const barkMat = (map, key) => foliage(new THREE.MeshLambertMaterial({ map: tex(map) }), key, 0, 0, true)
    const oak = [barkMat('bark_oak.jpg', 'bk'), leafMat('leaf_oak.webp', 'lf', .30)]; const mats = SEA ? [0, 0, 0, oak] : [[barkMat('bark_pine.jpg', 'bk'), leafMat('bough.webp', 'lf', .30)], null, [barkMat('bark_birch.jpg', 'bk'), leafMat('leaf_aspen.webp', 'lf', .30)], oak]; mats[1] = mats[0]
    names.forEach((n, i) => (SEA && i < 3) || (AMZ && i < 2) || this.scatter(n, [[geom(n + '_trunk'), mats[i][0]], [geom(n + '_leaf'), mats[i][1]]], col[n] || [], { range: NEAR * 1.08, cap: AMZ ? 3 : i > 1 ? 12 : 34, shadow: true, reflect: false }))
    this.NEAR = NEAR
  }

  plants() {
    if (AMZ) return riverPlants(this, { foliage, build, blade, weedGeo, tuftGeo, brushGeo, flowerGeo })
    if (SEA) return seaPlants(this, { foliage, build, blade, weedGeo, tuftGeo, brushGeo })
    const R0_ = rng(77), R = Object.assign(() => (this.R || R0_)(), { range: (a, b) => a + (b - a) * (this.R || R0_)(), pick: a => a[Math.floor((this.R || R0_)() * a.length)] }), S = Object.fromEntries(SPOTS.map(s => [s.id, s]))
        const inSpot = (s, k = 1) => { const a = R() * 6.283, r = Math.sqrt(R()) * s.r * k; return [s.x + Math.cos(a) * r, s.z + Math.sin(a) * r] }
    const near = (n, s, k, f) => { const o = []; let g = 0; while (o.length < n && g++ < n * 60) { const [x, z] = inSpot(s, k); const it = f(x, z, height(x, z), shore(x, z)); if (it) o.push({ x, z, r: R() * 6.283, ...it }) } return o }
    const dockClear = (x, z) => SHOPS.every(s => Math.hypot(...s.in(x, z).map((v, i) => v - i * 236)) > 26) && !this.land.blocks.hits(x, z, 1.6)
    const shopPath = (x, z) => SHOPS.every(s => { const [a, b] = s.in(x, z); return Math.abs(a) > 9 || b < 236 || b > 300 })
    this.structure = []; this.rockC = new Map() // cover positions for fish and the sonar: {x,z,r,type}
    // boulders + rocks
    const bm = new THREE.MeshLambertMaterial({ map: tex('boulder_c.jpg'), normalMap: tex('boulder_n.jpg', { srgb: false }) })
    patch(bm, { key: 'boulder', f: 'diffuseColor.rgb=diffuseColor.rgb*1.75+.02;if(vWP.y<.02)diffuseColor.rgb*=vec3(.62,.70,.52);diffuseColor.rgb*=mix(1.,.55,smoothstep(.35,.05,vWP.y)*step(0.,vWP.y));' })
    const rocky = (x, z, h, sh) => { if (!dockClear(x, z)) return; const n = fbm(x * .03 + 60, z * .03, 2); if (sh > 7 || sh < -3 || n < .05 || h < -3) return; const s = R.range(.25, 1.25) * R.range(.6, 1.1); return { y: h - s * .1, s, rx: R.range(-.3, .3), rz: R.range(-.3, .3) } }
    const eagle = (x, z, h, sh) => { if (sh < -7 || h < -9) return; const s = R.range(.5, 2.9) * (R() < .25 ? 1.3 : .7); return { y: h - s * .12, s, rx: R.range(-.5, .5), rz: R.range(-.5, .5) } }
    const isle = (x, z, h, sh) => { if (Math.abs(sh) > 8) return; const s = R.range(.4, 1.7); return { y: h - s * .15, s, rx: R.range(-.4, .4), rz: R.range(-.4, .4) } }
    const riprap = (x, z, h, sh) => { if (cover(x, z) !== ROCK || h < -5 || !dockClear(x, z)) return rocky(x, z, h, sh); const s = R.range(.5, 1.5); return { y: h - s * .15, s, rx: R.range(-.5, .5), rz: R.range(-.5, .5) } }
    const bl = [...near(150, S.eagle, 1, eagle), ...near(90, S.island, .9, isle), ...near(110, S.play, 1, isle), ...near(60, S.hot, 1, eagle)]
    ;[1, 2, 3].forEach(k => this.scatter('boulder' + k, [[geom('boulder' + k), bm]], bl.filter((_, i) => i % 3 === k - 1), { range: 62, cap: 40, shadow: true, reflect: true })); this.farRocks(bm); const R0 = geom('boulder1').boundingBox, hx = Math.min(R0.max.x - R0.min.x, R0.max.z - R0.min.z) / 2, hard = b => { if (b.y + b.s * R0.max.y * .75 > -.32 && height(b.x, b.z) < -.25) this.addRock(b.x, b.z, b.s * hx * .8) }; bl.forEach(hard)
    this.gen(['boulder1', 'boulder2', 'boulder3'], 60, -4, 8, riprap, o => { o.forEach(hard); this.addItems('farrock', o) })
    bl.filter(b => b.s > 1 && b.y < -.6).forEach(b => this.structure.push({ x: b.x, z: b.z, r: b.s * 2, type: 'rock' }))
    // logs + brush in the timber cove, a few elsewhere
    const lm = patch(new THREE.MeshLambertMaterial({ map: tex('log_c.jpg'), normalMap: tex('log_n.jpg', { srgb: false }) }), { key: 'log', f: 'diffuseColor.rgb*=2.2;if(vWP.y<0.)diffuseColor.rgb*=vec3(.75,.82,.60);' })
    const log = (x, z, h, sh) => { if (!dockClear(x, z) || h > -.3 || h < -5) return; const s = R.range(1.4, 3.1); const tilt = R() < .45 ? Math.min(.9, Math.atan2(-h + R.range(.1, 1), s * 1.6)) : R.range(-.1, .1); return { y: h + Math.abs(Math.sin(tilt)) * s * 1.5 + .1, s, rz: tilt } }
    const logs = near(95, S.timber, 1, log), as = (type, r, every = 1) => (o, cell) => o.forEach((q, i) => i % every === 0 && cell.cover.push({ x: q.x, z: q.z, r, type })); this.gen('log', 2, 1, 9, (x, z, h, sh) => R() < .5 ? log(x, z, h, sh) : null, as('timber', 2.4))
    this.scatter('log', [[geom('log'), lm]], logs, { range: 85, cap: 110, shadow: true, reflect: true })
    logs.forEach(l => this.structure.push({ x: l.x, z: l.z, r: 2.4, type: 'timber' }))
    const sm = patch(new THREE.MeshLambertMaterial({ map: tex('stump_c.jpg') }), { key: 'log' })
    this.scatter('stump', [[geom('stump'), sm]], near(30, S.timber, 1, (x, z, h) => h < -.2 && h > -3 ? { y: h - .1, s: R.range(.9, 1.7), sy: R.range(1.5, 3.4) } : null), { range: 60, cap: 50, shadow: true }); this.gen('stump', 2, -20, -3, (x, z, h) => cover(x, z) === WOOD && shopClear(x, z) ? { y: h - .12, s: R.range(.5, 1) } : null)
    // sunken brush piles: bare branch clusters
    const bg = brushGeo(), bmat = patch(new THREE.MeshLambertMaterial({ color: 0x6b553c }), { key: 'log2' })
    const brush = near(34, S.timber, 1, (x, z, h) => h < -1 && h > -5 ? { y: h, s: R.range(.9, 1.7) } : null); this.gen('brush', 1, 5, 26, (x, z, h) => h < -1.4 && h > -5.5 && dockClear(x, z) ? { y: h, s: R.range(.9, 1.8) } : null, as('timber', 2.6))
    this.scatter('brush', [[bg, bmat]], brush, { range: 60, cap: 40 }); brush.forEach(b => this.structure.push({ x: b.x, z: b.z, r: 2.6, type: 'timber' }))
    // cattails
    const rg = reedGeo(), rm = foliage(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'reed', .10, .35)
    const reedOK = (x, z, h, sh) => h < .25 && h > -1.25 && dockClear(x, z)
    const shoreReed = (x, z, h, sh) => reedOK(x, z, h, sh) && sh > -1 && sh < 5 && fbm(x * .025 - 20, z * .025 + 5, 2) > .10
    const mk = h => ({ y: Math.min(h, .1) - .05, s: R.range(.85, 1.35), sy: R.range(.85, 1.25) + Math.max(0, -h) * .45, c: new THREE.Color().setHSL(R.range(.16, .23), R.range(.35, .6), R.range(.62, .85)) })
    const reeds = near(1500, S.reeds, 1.15, (x, z, h, sh) => reedOK(x, z, h) && noise(x * .11, z * .11) > -.35 ? mk(h) : null); this.gen('reeds', 330, -1, 5, (x, z, h, sh) => shoreReed(x, z, h, sh) && ![SAND, ROCK].includes(cover(x, z)) ? mk(h) : null, as('reeds', 2.2, 6)); reeds.push(...near(260, S.lily, 1.2, (x, z, h, sh) => reedOK(x, z, h) && sh < 6 ? mk(h) : null))
    this.scatter('reeds', [[rg, rm]], reeds, { range: 105, cap: 800, reflect: true })
    reeds.forEach((r, i) => { if (i % 6 === 0 && height(r.x, r.z) < -.3) this.structure.push({ x: r.x, z: r.z, r: 2.2, type: 'reeds' }) })
    // lily pads and flowers
    const pg = padGeo(), pm = patch(new THREE.MeshStandardMaterial({ map: padTex(), roughness: .42, side: THREE.DoubleSide, envMapIntensity: .7 }), { key: 'pad', vp: 'uniform float uTime;', v: '#ifdef USE_INSTANCING\n transformed.y+=(sin(uTime*1.1+instanceMatrix[3].x*2.+position.x*2.)*.012+.012)/max(.2,length(instanceMatrix[1].xyz));\n#endif' })
    const cl = near(120, S.lily, 1.1, (x, z, h) => h < -.35 && h > -2.6 ? {} : null).concat(near(26, S.reeds, 1.2, (x, z, h) => h < -.4 && h > -2.2 ? {} : null))
    const pads = [], leaf = (c, pads) => { const n = 10 + R() * 20; for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.pow(R(), .7) * 3.4, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (height(x, z) < -.25) pads.push({ x, y: .012 + R() * .012, z, r: R() * 6.28, s: R.range(.15, .36), rx: R.range(-.04, .04), rz: R.range(-.04, .04), c: new THREE.Color().setHSL(R.range(.2, .31), .5, R.range(.55, .8)) }) } }; cl.forEach(c => { leaf(c, pads); this.structure.push({ x: c.x, z: c.z, r: 3.2, type: 'lily' }) })
    this.gen('pads', 1, 2, 10, (x, z, h) => h > -2 && h < -.35 && fbm(x * .02 + 90, z * .02, 2) > .1 && dockClear(x, z) ? (o => (leaf({ x, z }, o), o))([]) : null, (o, cell) => o[0] && cell.cover.push({ x: o[0].x, z: o[0].z, r: 3.2, type: 'lily' }))
    this.scatter('pads', [[pg, pm]], pads, { range: 75, cap: 2200, reflect: false })
    const fg = flowerGeo(), fm = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'flower', fe: 'outgoingLight+=diffuseColor.rgb*.18;' })
    this.scatter('lotus', [[fg, fm]], pads.filter(() => R() < .06).map(p => ({ x: p.x + .2, y: .03, z: p.z + .1, r: R() * 6, s: R.range(.10, .16) })), { range: 60, cap: 120, reflect: true })
    // underwater weeds
    const wg = weedGeo(), wm = foliage(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'weed', .35, .25)
    const weed = (x, z, h, sh) => h < -.9 && h > -5.6 && fbm(x * .04 + 11, z * .04, 3) > .02 && dockClear(x, z) ? { y: h - .05, s: R.range(.6, 1.2), sy: Math.min(R.range(.5, 1.5), (-h - .25) / 1.25), c: new THREE.Color().setHSL(R.range(.17, .30), R.range(.35, .6), R.range(.55, .85)) } : null
    this.gen('weeds', 60, 1, 90, weed, as('weeds', 2.5, 9)); const weeds = [...near(900, S.hump, 1, (x, z, h) => h > -6.5 && h < -1 ? { y: h, s: R.range(.8, 1.4), sy: Math.min(R.range(1, 2.2), (-h - .4) / 1.25), c: new THREE.Color().setHSL(R.range(.2, .3), .5, .7) } : null), ...near(500, S.lily, 1.1, weed), ...near(500, S.reeds, 1.1, weed)]
    this.scatter('weeds', [[wg, wm]], weeds, { range: 34, cap: 700 }); weeds.forEach((w, i) => i % 9 === 0 && this.structure.push({ x: w.x, z: w.z, r: 2.5, type: 'weeds' }))
    // bank grass and ferns
    const gm = foliage(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'gr', .12, .22, false)
    const fern = foliage(new THREE.MeshLambertMaterial({ map: tex('fern.webp', { repeat: true }), alphaTest: .35, side: THREE.DoubleSide }), 'gr', .06, .25, false, 'diffuseColor.rgb*=vec3(1.75,1.8,1.35);')
    this.scatter('grass', [[tuftGeo(), gm]], [], { range: 50, cap: 1000 }); this.gen('grass', 380, -15, -1.2, (x, z, h) => h > .3 && shopPath(x, z) && ![SAND, PAVE, ROCK].includes(cover(x, z)) && (cover(x, z) === WOOD || R() < .5) ? { y: h - .03, s: R.range(.6, 1.35), c: new THREE.Color().setHSL(R.range(.17, .26), .4, R.range(.6, .9)) } : null)
    ;['fernA', 'fernB'].forEach(n => this.scatter(n, [[geom(n), fern]], [], { range: 42, cap: 130 })); this.gen(['fernA', 'fernB'], 44, -18, -3, (x, z, h) => cover(x, z) === WOOD && shopClear(x, z) && fbm(x * .014 + 3, z * .014, 3) > -.1 ? { y: h - .03, s: R.range(1, 2) } : null)
  }

  // beyond a stone's throw a boulder is eighty triangles instead of a thousand
  farRocks(mat) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, b = geom('boulder1').boundingBox, u = g.attributes.uv, q = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map(v => v * .5); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + noise(x * 2 + 4, z * 2 + y * 1.7) * .22; p.setXYZ(i, x * q[0] * k, y * q[1] * k + (b.max.y + b.min.y) / 2, z * q[2] * k); u.setXY(i, x * .5, y * .5 + z * .3) } g.computeVertexNormals(); const m = mat.clone(), f = mat.onBeforeCompile; m.normalMap = null; if (SEA) m.color.setRGB(1.6, 1.5, 1.4); m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#ifdef USE_INSTANCING\n if(distance(cameraPosition.xz,instanceMatrix[3].xz)<60.)transformed=vec3(0.);\n#endif\n#include <project_vertex>') }; m.customProgramCacheKey = () => 'farrock'; this.scatter('farrock', [[g, m]], [], { range: 128, cap: 700, reflect: true }) }

  // rocks near the surface that a hull can hit
  rocks(x, z) { const o = [], i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const c = this.rockC.get(a + ',' + b); if (c) o.push(...c) } return o }

  mirror(on) { this.impU.uNear.value = on ? 0 : AMZ ? 20 : 42 }

  update(dt, cam, force) {
    if (REAL) { this.land.update(cam, force); this.grow(cam.position.x, cam.position.z, force) }
    this.t -= dt; if (this.t > 0 && !force) return; this.t = .35
    const cx = cam.position.x, cz = cam.position.z, dir = new V3(); cam.getWorldDirection(dir)
    if (!REAL) for (const c of this.chunks) { const d = Math.max(0, c.geometry.boundingSphere.center.distanceTo(cam.position) - 50); const l = d < 45 ? 1 : d < 130 ? 2 : d < 300 ? 4 : 8; if (c.geometry.index !== this.idx[l]) c.geometry.setIndex(this.idx[l]) }
    for (const s of this.scatters) {
      let n = 0; const r2 = s.range * s.range, k = Math.ceil(s.range / s.CS), ci = Math.floor(cx / s.CS), cj = Math.floor(cz / s.CS); let list = []
      for (let i = ci - k; i <= ci + k; i++) for (let j = cj - k; j <= cj + k; j++) { const c = s.cells.get(i + ',' + j); if (!c) continue; for (const it of c) { const dx = it.x - cx, dz = it.z - cz, d2 = dx * dx + dz * dz; if (d2 > (it.near ? it.near * it.near : r2)) continue; if (d2 > 500 && dx * dir.x + dz * dir.z < -.35 * Math.sqrt(d2)) continue; it.d = d2; list.push(it) } }
      if (list.length > s.cap) { list.sort((a, b) => a.d - b.d); list.length = s.cap }
      for (const m of s.meshes) { n = 0; for (const it of list) { m.setMatrixAt(n, it.m); m.setColorAt(n++, m.userData.plain ? WHITE : it.c) } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }
    }
  }
}

function treeTint(t) { const c = new THREE.Color(); const k = t.tint; if (SEA) return t.s < .34 ? c.setRGB(lerp(.72, 1.25, k), lerp(.80, 1.12, k), lerp(.52, .74, k)) : c.setRGB(lerp(.70, 1.0, k), lerp(.98, 1.3, k), lerp(.55, .8, k))
  if (AMZ) return t.type === 2 ? c.setRGB(lerp(.34, .62, k), lerp(1.0, 1.55, k), lerp(.6, 1.2, k)) : k < .03 ? c.setRGB(2.6, 1.5, .5) : c.setRGB(lerp(.55, 1.05, k), lerp(.85, 1.35, k), lerp(.5, .8, k))
  if (t.type < 2) c.setRGB(lerp(1.1, 2.0, k), lerp(1.2, 1.75, k), lerp(1.25, 1.05, k))
  else if (t.type === 2) c.setRGB(lerp(1.2, 1.5, k), lerp(1.05, 1.3, k), .85)
  else k < .35 ? c.setRGB(2.6, 1.05, .55) : c.setRGB(lerp(1.15, 1.9, k), lerp(1.15, 1.2, k), .8)
  return c }

// wind + baked occlusion + light through the leaves
function foliage(mat, key, sway, trans, bark, extra = '') {
  const ao = !['reed', 'weed', 'gr'].includes(key)
  return patch(mat, {
    key: 'fol' + key + (bark ? 'b' : ''), vp: `uniform float uTime;${ao ? 'attribute float ao;' : ''}varying float vAO;`,
    v: `vAO=${ao ? 'ao' : '1.'};
    #ifdef USE_INSTANCING
    {vec3 o=instanceMatrix[3].xyz;float w=uTime*${key === 'weed' ? '.7' : '1.5'}+o.x*.35+o.z*.28;float k=${key === 'lf' ? 'length(position.xz)*.09' : 'position.y'};
     transformed.x+=(sin(w)+.5*sin(w*2.3+position.y*3.))*${sway.toFixed(3)}*k${key === 'lf' ? '' : '*k*.5'};transformed.z+=cos(w*.8+1.)*${sway.toFixed(3)}*k*.6;}
    #endif`,
    fp: 'varying float vAO;', f: `diffuseColor.rgb*=mix(.35,1.,vAO);${extra}`,
    fn: bark ? '' : 'if(!gl_FrontFacing)normal=-normal;' + (key === 'gr' ? 'normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.75));' : ''),
    fe: trans ? `{vec3 vd=normalize(vWP-cameraPosition);float b=pow(max(dot(vd,uSun),0.),4.);outgoingLight+=diffuseColor.rgb*uSunCol*(b*${trans.toFixed(2)}+.03)*vAO;}` : '',
  })
}
function build(f) { const p = [], n = [], c = [], u = [], i = []; f({ p, n, c, u, i }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); if (u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); return g }
function blade(o, x, z, a, h, w, bend, c0, c1, S = 4) { const b = o.p.length / 3, dx = Math.cos(a), dz = Math.sin(a); for (let s = 0; s <= S; s++) { const t = s / S, y = h * t * (1 - bend * t * .25), r = bend * h * t * t * .6, ww = w * (1 - t * .92) * (.6 + .8 * Math.min(1, t * 3)) * .5; for (const k of [-1, 1]) { o.p.push(x + dx * r - dz * ww * k, y, z + dz * r + dx * ww * k); const nx = -dx * .6 - dz * k * .5, nz = -dz * .6 + dx * k * .5; o.n.push(nx * .6 + 0, .75, nz * .6); o.c.push(...[0, 1, 2].map(q => lerp(c0[q], c1[q], t))) } } for (let s = 0; s < S; s++) { const k = b + s * 2; o.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
function reedGeo() { const R = rng(4); return build(o => { for (let k = 0; k < 15; k++) { const a = R() * 6.28, r = R() * .34; blade(o, Math.cos(a) * r, Math.sin(a) * r, a + R.range(-.7, .7), R.range(1.1, 2.0), .038, R.range(.08, .5), [.20, .24, .09], [.52, .56, .24], 3) }
  for (let k = 0; k < 2; k++) { const a = R() * 6.28, r = R() * .22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = R.range(1.55, 2.05); const cyl = (y0, y1, w0, w1, col) => { const b = o.p.length / 3; for (let j = 0; j < 2; j++) for (let q = 0; q < 4; q++) { const t = q / 4 * 6.283, w = j ? w1 : w0; o.p.push(x + Math.cos(t) * w, j ? y1 : y0, z + Math.sin(t) * w); o.n.push(Math.cos(t), .1, Math.sin(t)); o.c.push(...col) } for (let q = 0; q < 4; q++) { const q2 = (q + 1) % 4; o.i.push(b + q, b + 4 + q, b + q2, b + q2, b + 4 + q, b + 4 + q2) } }
    cyl(0, h, .007, .005, [.42, .44, .2]); cyl(h - .22, h - .2, .006, .021, [.2, .1, .04]); cyl(h - .2, h - .02, .022, .021, [.23, .115, .045]); cyl(h - .02, h, .021, .005, [.2, .1, .04]); cyl(h, h + .1, .004, .001, [.6, .5, .3]) } }) }
function tuftGeo() { const R = rng(14); return build(o => { for (let k = 0; k < 16; k++) { const a = R() * 6.28, r = R() * .26; blade(o, Math.cos(a) * r, Math.sin(a) * r, a + R.range(-.5, .5), R.range(.25, .62), .022, R.range(.3, 1.1), [.10, .14, .045], [.36, .44, .15], 2) } }) }
function weedGeo() { const R = rng(9); return build(o => { for (let k = 0; k < 13; k++) { const a = R() * 6.28, r = R() * .5; blade(o, Math.cos(a) * r, Math.sin(a) * r, a, R.range(.6, 1.25), .10, R.range(.2, .9), [.05, .09, .03], [.20, .29, .09], 4) } }) }
function brushGeo() { const R = rng(21); return build(o => { const stick = (p, d, l, w, dep) => { const q = p.clone().addScaledVector(d, l), b = o.p.length / 3, s = new V3(0, 1, 0).cross(d); if (s.lengthSq() < .01) s.set(1, 0, 0); s.normalize(); const t = s.clone().cross(d); for (const [e, ww] of [[p, w], [q, w * .55]]) for (let k = 0; k < 4; k++) { const a = k * 1.571, v = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a)); o.p.push(e.x + v.x * ww, e.y + v.y * ww, e.z + v.z * ww); o.n.push(v.x, v.y, v.z) } for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; o.i.push(b + k, b + 4 + k, b + k2, b + k2, b + 4 + k, b + 4 + k2) }
    if (dep < 3) { const n = 3 + (dep === 0 ? 2 : 0); for (let k = 0; k < n; k++) { const e = d.clone().add(new V3(R.range(-1, 1), R.range(-.3, .7), R.range(-1, 1)).multiplyScalar(.8)).normalize(); stick(p.clone().lerp(q, R.range(.35, 1)), e, l * R.range(.5, .8), w * .55, dep + 1) } } }
  for (let k = 0; k < 4; k++) stick(new V3(R.range(-.5, .5), 0, R.range(-.5, .5)), new V3(R.range(-1, 1), R.range(.5, 1.2), R.range(-1, 1)).normalize(), R.range(.9, 1.4), .05, 0) }) }
function padGeo() { return build(o => { o.p.push(0, 0, 0); o.n.push(0, 1, 0); o.u.push(.5, .5); const S = 22; for (const [r, y] of [[.62, .012], [1, .05]]) for (let k = 0; k <= S; k++) { const a = .13 + k / S * (6.283 - .26), w = 1 + Math.sin(a * 5) * .015; o.p.push(Math.cos(a) * r * w, y + (r === 1 ? Math.sin(a * 4) * .03 : 0), Math.sin(a) * r * w); o.n.push(-Math.cos(a) * .12, 1, -Math.sin(a) * .12); o.u.push(.5 + Math.cos(a) * r * .49, .5 + Math.sin(a) * r * .49) } for (let k = 0; k < S; k++) { o.i.push(0, 2 + k, 1 + k); const a = 1 + k, b = a + S + 1; o.i.push(a, a + 1, b, b, a + 1, b + 1) } }) }
function padTex() { return canvasTex(256, 256, (g, w) => { const r = rng(5), gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, '#a9b75a'); gr.addColorStop(.15, '#7f9a3e'); gr.addColorStop(.85, '#5d7d2f'); gr.addColorStop(1, '#7a5a34'); g.fillStyle = gr; g.fillRect(0, 0, w, w); for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283; g.strokeStyle = 'rgba(196,205,120,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a + .05) * 70, 128 + Math.sin(a + .05) * 70, 128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); g.stroke() } for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${r() < .5 ? '40,60,20' : '180,170,90'},${r() * .22})`; g.beginPath(); g.arc(r() * w, r() * w, r() * 5, 0, 7); g.fill() } }) }
function flowerGeo() { return build(o => { for (const [n, r, y, up, c] of [[9, 1, 0, .35, [1, .82, .90]], [8, .85, .1, .75, [1, .92, .95]], [6, .55, .2, 1.1, [1, .98, .97]]]) for (let k = 0; k < n; k++) { const a = k / n * 6.283 + up, dx = Math.cos(a), dz = Math.sin(a), b = o.p.length / 3, w = .24 * r; const P = [[0, y, 0], [r * .55, y + up * .35, w], [r * .55, y + up * .35, -w], [r, y + up * .8, 0]]; for (const [u, v, s] of P) { o.p.push(dx * u - dz * s, v, dz * u + dx * s); o.n.push(-dx * .3, 1, -dz * .3); const e = u / r; o.c.push(lerp(1, c[0], e), lerp(.97, c[1], e), lerp(.85, c[2], e)) } o.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) } const b = o.p.length / 3; for (let k = 0; k < 7; k++) { const a = k / 6 * 6.283, r = k === 6 ? 0 : .16; o.p.push(Math.cos(a) * r, .28 + (k === 6 ? .08 : 0), Math.sin(a) * r); o.n.push(0, 1, 0); o.c.push(1, .75, .15) } for (let k = 0; k < 6; k++) o.i.push(b + k, b + 6, b + (k + 1) % 6) }) }
