// Real ground at real size: terrain that refines as you come close, and the houses, docks, piers, boats and trees standing on it.
// Everything is made in square tiles around the camera, a little each frame, so a lake eight kilometres across stays light.
import * as THREE from 'three'
import { height, shore, cover, SIZE, X0, Z0, SHOPS } from './lake.js'
import { GEO, WOOD, YARD, LAWN, PAVE, SAND, ROCK, SCRUB } from './geo.js'
import { patch } from './env.js'
import { tex, rng, clamp, smooth, lerp, noise, fbm } from './util.js'
import { impostors } from './models.js'
import { SEA } from './place.js'
import { moorings } from './moor.js'
import { SKIP } from './landmarks.js'

// ---- things a hull can hit: turned rectangles in a grid
export class Blocks {
  constructor() { this.c = new Map() }
  add(x, z, a, hx, hz) { // centre, heading of the long side, half sizes across and along
    const b = { x, z, s: Math.sin(a), c: Math.cos(a), hx, hz }, r = Math.hypot(hx, hz) + 3; for (let i = Math.floor((x - r) / 32); i <= Math.floor((x + r) / 32); i++) for (let j = Math.floor((z - r) / 32); j <= Math.floor((z + r) / 32); j++) { const k = i + ',' + j; if (!this.c.has(k)) this.c.set(k, []); this.c.get(k).push(b) } return b }
  rect(x0, x1, z0, z1, f) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, [a, b] = f ? f.out(x, z) : [x, z]; return this.add(a, b, f ? f.ry : 0, (x1 - x0) / 2, (z1 - z0) / 2) }
  near(x, z) { return this.c.get(Math.floor(x / 32) + ',' + Math.floor(z / 32)) || [] }
  // nearest point of a block to (x, z), and how far away it is
  static to(b, x, z) { const dx = x - b.x, dz = z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, p = clamp(u, -b.hx, b.hx), q = clamp(v, -b.hz, b.hz), ex = u - p, ez = v - q; return [ex * b.c + ez * b.s, -ex * b.s + ez * b.c, Math.hypot(ex, ez)] }
  hits(x, z, pad) { return this.near(x, z).some(b => Blocks.to(b, x, z)[2] < pad) }
}
export const shopClear = (x, z, r = 34) => SHOPS.every(s => { const [a, b] = s.in(x, z); return Math.hypot(a, b - 268) > r && !(Math.abs(a) < 12 && b > 214 && b < 292) })

// ---- terrain
const Q = 32, LEAF = 64, W = Q + 1, NV = W * W + 4 * W
const INDEX = (() => { const a = [], S = W * W; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const k = j * W + i; a.push(k, k + W, k + 1, k + 1, k + W, k + W + 1) } const side = (f, b) => { for (let i = 0; i < Q; i++) { const p = f(i), q = f(i + 1), P = S + b + i; a.push(p, q, P, q, P + 1, P, p, P, q, q, P, P + 1) } }; side(i => i, 0); side(i => Q * W + i, W); side(i => i * W, 2 * W); side(i => i * W + Q, 3 * W); return new THREE.BufferAttribute(new Uint16Array(a), 1) })()
const G2 = (Q + 3) * (Q + 3), HH = new Float32Array(G2), J = [[0, 0], [1, .4], [-.4, 1], [-1, -.4], [.4, -1]]
// past the reach of single trees the woods become a raised green blanket, so far shores keep their tree line
const canopy = (x, z, size) => { const h = height(x, z); if (size < 1024 || h < .8) return h; const c = cover(x, z), k = c === WOOD ? 1 : c === YARD ? (SEA ? .15 : .55) : 0; return k ? h + k * (SEA ? 4 : 13 + noise(x * .05, z * .05) * 4) * smooth(4, 14, -shore(x, z)) : h }
class Terrain {
  constructor(scene, mat, fine) { this.mat = mat; this.fine = fine; this.g = new THREE.Group(); scene.add(this.g); this.root = this.node(X0, Z0, SIZE); this.make(this.root); this.t = 0; this.n = 0; this.want = [] }
  node(x, z, size) { return { x, z, size, m: null, kids: null, used: 0 } }
  make(n) {
    const st = n.size / Q, p = new Float32Array(NV * 3), nm = new Float32Array(NV * 3), f = new Float32Array(NV), c = new Float32Array(NV * 4); let lo = 1e9, hi = -1e9
    for (let j = -1; j <= Q + 1; j++) for (let i = -1; i <= Q + 1; i++) HH[(j + 1) * (Q + 3) + i + 1] = canopy(n.x + i * st, n.z + j * st, n.size)
    const drop = 1.2 + n.size / 30, jit = GEO.layers[0].r < 10 ? 9 : 5
    const put = (k, i, j, d) => { const x = n.x + i * st, z = n.z + j * st, q = (j + 1) * (Q + 3) + i + 1, h = HH[q]; p[k * 3] = x; p[k * 3 + 1] = h - d; p[k * 3 + 2] = z; if (h < lo) lo = h; if (h > hi) hi = h
      const a = HH[q - 1] - HH[q + 1], b = HH[q - Q - 3] - HH[q + Q + 3], l = Math.hypot(a, 2 * st, b); nm[k * 3] = a / l; nm[k * 3 + 1] = 2 * st / l; nm[k * 3 + 2] = b / l
      if (h > -4) { let w = 0; const wx = noise(x * .06, z * .06) * jit * .7, wz = noise(x * .06 + 40, z * .06) * jit * .7; for (const [u, v] of J) { const g = cover(x + u * jit + wx, z + v * jit + wz); if (g === WOOD) w += .2; else if (g === LAWN) c[k * 4] += .2; else if (g === PAVE) c[k * 4 + 1] += .2; else if (g === SAND) c[k * 4 + 2] += .2; else if (g === ROCK) c[k * 4 + 3] += .2; else if (g === SCRUB) w += SEA ? 0 : .1 } f[k] = w * shopClear(x, z, 26) } }
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) put(j * W + i, i, j, 0)
    for (let i = 0; i < W; i++) { const b = W * W; put(b + i, i, 0, drop); put(b + W + i, i, Q, drop); put(b + 2 * W + i, 0, i, drop); put(b + 3 * W + i, Q, i, drop) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nm, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 1)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4)); g.setIndex(INDEX); g.computeBoundingSphere()
    n.m = new THREE.Mesh(g, this.mat); n.m.receiveShadow = true; n.m.visible = false; n.hi = hi; n.lo = lo; this.g.add(n.m); this.n++
  }
  dist(n, x, y, z) { return Math.hypot(Math.max(0, n.x - x, x - n.x - n.size), Math.max(0, n.z - z, z - n.z - n.size), y) }
  visit(n, x, y, z) {
    n.used = this.t; const d = this.dist(n, x, y, z)
    if (n.size > LEAF && d < n.size * this.fine && !(n.hi < -60 && d > 160) && !(n.hi < -10 && n.size <= 256 && d > 90)) {
      const h = n.size / 2, k = n.kids ||= [this.node(n.x, n.z, h), this.node(n.x + h, n.z, h), this.node(n.x, n.z + h, h), this.node(n.x + h, n.z + h, h)]; let ok = true
      for (const c of k) if (!c.m) { ok = false; c.d = this.dist(c, x, y, z) + h * .2; c.used = this.t; this.want.push(c) }
      if (ok) { for (const c of k) this.visit(c, x, y, z); return }
    }
    if (!(n.hi < -60 && d > 260)) this.show.push(n.m)
  }
  update(cam, ms) {
    const { x, y, z } = cam.position, t0 = performance.now(); this.t++; let more = true
    while (more) { this.want = []; this.show = []; this.visit(this.root, x, Math.max(0, y) * .7, z); if (!this.want.length) break; this.want.sort((a, b) => a.d - b.d); for (const n of this.want) { if (performance.now() - t0 > ms) { more = false; break } this.make(n) } }
    for (const m of this.g.children) m.visible = false; for (const m of this.show) m.visible = true
    if (this.n > 420) this.trim(this.root)
  }
  trim(n) { if (!n.kids) return; if (this.t - n.used > 200) { const rm = c => { if (c.kids) c.kids.forEach(rm); if (c.m) { this.g.remove(c.m); c.m.geometry.dispose(); this.n-- } }; n.kids.forEach(rm); n.kids = null } else n.kids.forEach(c => this.trim(c)) }
}

// ---- houses: one instanced box with a pitched roof, its siding, windows and shingles drawn in the shader
function houseGeo() {
  const p = [], o = [], r = [], f = [], ix = []; const quad = (vs, fc) => { const b = p.length / 3; for (const [x, y, z, ox = 0, oy = 0, oz = 0, R = 0] of vs) { p.push(x, y, z); o.push(ox, oy, oz); r.push(R); f.push(fc) } ix.push(b, b + 1, b + 2); if (vs.length > 3) ix.push(b, b + 2, b + 3) }
  const h = .5; quad([[h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]], 0); quad([[-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]], 0); quad([[-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]], 1); quad([[h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]], 1)
  const e = .5, y = -.24; quad([[h, 1, h, e, y, .4], [h, 1, -h, e, y, -.4], [0, 1, -h, 0, 0, -.4, 1], [0, 1, h, 0, 0, .4, 1]], 2); quad([[-h, 1, -h, -e, y, -.4], [-h, 1, h, -e, y, .4], [0, 1, h, 0, 0, .4, 1], [0, 1, -h, 0, 0, -.4, 1]], 2)
  quad([[-h, 1, h, 0, 0, .001], [h, 1, h, 0, 0, .001], [0, 1, h, 0, -.02, .001, 1]], 3); quad([[h, 1, -h], [-h, 1, -h], [0, 1, -h, 0, -.02, 0, 1]], 3)
  for (const [a, b, c, d] of [[1, 1, 1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1], [1, -1, -1, -1]]) quad([[.2, .9, .3, a * .4, 0, b * .5], [.2, .9, .3, c * .4, 0, d * .5], [.2, 1, .3, c * .4, .8, d * .5, 1], [.2, 1, .3, a * .4, .8, b * .5, 1]], 4)
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(.577), 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setAttribute('aK', new THREE.Float32BufferAttribute(f, 1)); g.setIndex(ix); return g
}
function houseMat() {
  const PAL = SEA ? ['.60,.54,.44', '.50,.40,.28', '.68,.66,.60', '.46,.35,.24', '.55,.38,.26', '.36,.42,.45', '.62,.52,.36'] : ['.66,.66,.63', '.46,.46,.44', '.34,.41,.47', '.58,.52,.43', '.42,.19,.13', '.20,.25,.29', '.66,.60,.50']
  return patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
    key: 'house', uniforms: { tSh: { value: tex('shingle_c.jpg') }, tBo: { value: tex('boulder_c.jpg') } },
    vp: 'attribute vec3 aO;attribute float aR,aK;attribute vec4 iA,iB,iC;varying vec3 vL;varying vec4 vD,vK;',
    v: `{vec3 q=vec3(position.x*iB.x,position.y*iB.y+aR*iB.w,position.z*iB.z);float pit=step(.01,iB.w);q+=aO*mix(1.,pit,step(aK,3.5));q.z-=aR*step(aK,3.5)*sign(position.z)*iC.z*iB.x*.5;if(aK>3.5&&(iC.y<.45||pit<.5||iC.x>.5))q=vec3(0.);
      vL=q;vD=vec4(iB.x,iB.y,iB.z,iB.w);vK=vec4(aK,iC.x,iC.y,iC.w);float c=cos(iA.w),s=sin(iA.w);transformed=iA.xyz+vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);}`,
    fp: `varying vec3 vL;varying vec4 vD,vK;uniform float uLit;uniform sampler2D tSh,tBo;vec3 hN;float hWin,hOn;
      float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float bx(vec2 p,vec2 b,float a){vec2 d=abs(p)-b;return 1.-smoothstep(-a,a,max(d.x,d.y));}`,
    f: `hN=normalize(cross(dFdx(vWP),dFdy(vWP)));if(dot(hN,cameraPosition-vWP)<0.)hN=-hN;hWin=0.;hOn=0.;
     {float fc=vK.x,kd=vK.y,sd=vK.z,sq=fract(sd*7.31),dist=length(vWP-cameraPosition),near=smoothstep(140.,30.,dist);
      vec3 wall=${PAL.map((c, i) => i ? `sq<${((i + 1) / PAL.length).toFixed(3)}?vec3(${c})` : `sq<${(1 / PAL.length).toFixed(3)}?vec3(${c})`).join(':')}:vec3(.7);bool brick=${SEA ? 'false' : 'sq>.571&&sq<=.714'};
      vec3 trim=${SEA ? 'mix(vec3(.80,.77,.70),vec3(.28,.20,.14),step(.6,fract(sd*3.7)))' : 'mix(vec3(.84,.84,.80),vec3(.10,.10,.11),step(.8,fract(sd*3.7)))'};
      if(fc>1.5&&fc<2.5){vec2 u=vec2(vL.z,(vL.y-vD.y)*1.6);vec3 rc=${SEA ? 'fract(sd*5.3)<.62?vec3(1.05,.42,.24):fract(sd*5.3)<.8?vec3(.62,.56,.50):vec3(.95,.62,.42)' : 'fract(sd*5.3)<.4?vec3(.42,.42,.44):fract(sd*5.3)<.75?vec3(.58,.49,.40):vec3(.34,.37,.42)'};
        if(vD.w<.01){diffuseColor.rgb=mix(vec3(.42,.41,.39),vec3(.60,.58,.55),sq)*(.85+.3*texture2D(tBo,vWP.xz*.05).r);}
        else diffuseColor.rgb=texture2D(tSh,u*${SEA ? 'vec2(.30,.45)' : '.36'}).rgb*rc*1.55*(.82+.18*smoothstep(-.3,1.2,vL.y-vD.y));}
      else if(fc>3.5){diffuseColor.rgb=${SEA ? 'wall' : 'vec3(.34,.17,.12)'}*(.8+.4*texture2D(tBo,vWP.xy*.5).r);}
      else{float zz=fc<.5?vL.z:vL.x,len=fc<.5?vD.z:vD.x,y=vL.y,aa=clamp(fwidth(y)*.8+fwidth(zz)*.4,.004,.6);
        if(kd>.5&&kd<2.5||kd>3.5){wall=mix(wall,vec3(.50,.46,.39),.5);}
        ${SEA ? 'wall*=.94+.12*texture2D(tBo,vec2(zz,y)*.35).r;' : 'if(brick){vec2 b=vec2(zz/.42,y/.14);b.x+=.5*mod(floor(b.y),2.);vec2 g=fract(b);wall*=mix(1.,.78+.4*hh(floor(b)),near);wall=mix(wall,vec3(.55,.50,.45),near*(1.-step(.05,g.x)*step(.12,g.y))*.8);}else wall*=1.-near*.30*smoothstep(.82,1.,fract(y/.19));'}
        if(kd<.5&&y<.9+sd*.7&&fract(sd*11.)<.5)wall=vec3(.44,.41,.37)*(.45+1.1*texture2D(tBo,vec2(zz,y)*.30).r);
        diffuseColor.rgb=wall;
        if(fc<1.5&&len>2.2){float fl=max(1.,floor(vD.y/2.75)),fh=vD.y/fl,fy=floor(min(y/fh,fl-.01)),yy=y-fy*fh;bool big=kd>.5&&kd<2.5||kd>3.5;float n=max(1.,floor(len/(big?3.4:2.7))),cw=len/n,uu=(zz/len+.5)*n,id=floor(uu),X=(uu-id-.5)*cw;float r=hh(vec2(id+sd*91.+fc*17.,fy+sd*37.));
          vec2 hs=big?vec2(cw*.42,fh*.29):r<.34&&fy<.5?vec2(min(1.15,cw*.4),1.08):vec2(.55,.70);float cy=big?fh*.55:r<.34&&fy<.5?1.16:1.62;bool has=kd<2.5||kd>3.5?r<.86:r<.3;
          if(has&&y>.2&&yy<fh){vec2 p=vec2(X,yy-cy);float fr=bx(p,hs+.11,aa),gl=bx(p,hs,aa);vec2 mu=abs(fract((p/hs*.5+.5)*(hs.x>.8?vec2(big?3.:2.,1.):vec2(1.,2.)))-.5);float mt=max(step(.5-.035/hs.x*(hs.x>.8?1.:.5),mu.x),step(.5-.05/hs.y,mu.y))*near;
            vec3 vv=normalize(cameraPosition-vWP);float fre=pow(1.-max(dot(vv,hN),0.),3.);vec3 glass=vec3(.018,.026,.030)+vec3(.10,.13,.15)*(.35+fre);glass=mix(glass,trim*.8,mt);
            diffuseColor.rgb=mix(mix(wall,trim,fr),glass,gl);hWin=gl*(1.-mt);hOn=step(fract(r*17.3+sd*3.),.52);}}
        float eave=vD.w>.01?smoothstep(vD.y-.75,vD.y-.05,y):0.;if(fc<1.5)diffuseColor.rgb*=1.-.45*eave;diffuseColor.rgb*=mix(.60,1.,smoothstep(0.,.9,y));
        float cr=len*.5-abs(zz);diffuseColor.rgb=mix(diffuseColor.rgb,trim*.85,(1.-smoothstep(.10,.12+aa,cr))*step(fc,1.5)*${SEA ? '0.' : 'near'});}
     }`,
    fn: 'normal=normalize((viewMatrix*vec4(hN,0.)).xyz);',
    fe: 'outgoingLight=mix(outgoingLight,uFogA*.16+outgoingLight,hWin);outgoingLight+=vec3(2.3,1.12,.36)*hWin*hOn*uLit;',
  })
}

// ---- far trees: cards that show the right side of a baked tree
function treeMat() {
  const U1 = { uNear: { value: 42 }, tA: { value: tex('imp_c.webp', { repeat: false }) }, tN: { value: tex('imp_n.jpg', { srgb: false, repeat: false }) } }
  const m = patch(new THREE.MeshLambertMaterial({ alphaTest: .5, side: THREE.DoubleSide }), {
    key: 'impr', uniforms: U1,
    vp: 'attribute vec4 iA,iB,iC;attribute vec3 iD;varying vec2 vU0,vU1;varying float vMix,vH;varying vec3 vTint,vR,vF;uniform float uNear,uTime;',
    v: `{vec3 b=iA.xyz;vec2 toC=cameraPosition.xz-b.xz;float dist=length(toC);vec2 f=toC/max(dist,.01);vF=vec3(f.x,0.,f.y);vR=vec3(f.y,0.,-f.x);
      float a=atan(f.x,f.y)-iA.w;float n=iB.z;float k=fract(a/6.2831853)*n;float k0=floor(k);vMix=k-k0;float k1=mod(k0+1.,n);k0=mod(k0,n);
      vec2 c=iC.xy;vec2 u=vec2(uv.x,uv.y)*vec2(.99,.995)+vec2(.005,.0);float yb=1.-iB.w-c.y;vU0=vec2((k0+u.x)*c.x,yb+u.y*c.y);vU1=vec2((k1+u.x)*c.x,yb+u.y*c.y);vH=uv.y;vTint=iD;
      float sway=sin(uTime*.9+iA.x*.3+iA.z*.2)*.012*uv.y*uv.y*iB.y*.25;float show=step(uNear*(.93+.14*iC.z)*step(iC.w,9.),dist)*mix(1.,1.34,smoothstep(420.,900.,dist));
      transformed=b+(vR*(position.x*iB.x+sway)+vec3(0.,position.y*iB.y,0.))*show;}`,
    fp: 'varying vec2 vU0,vU1;varying float vMix,vH;varying vec3 vTint,vR,vF;uniform sampler2D tA,tN;',
    f: `float w=smoothstep(.25,.75,vMix);vec4 c0=texture2D(tA,vU0),c1=texture2D(tA,vU1);vec4 c=mix(c0,c1,w);vec2 dx=dFdx(vU0*2048.),dy=dFdy(vU0*2048.);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
      diffuseColor=vec4(c.rgb*vTint*mix(.62,1.,smoothstep(0.,.35,vH)),c.a*(1.+lod*.28));`,
    fn: `vec3 nn=mix(texture2D(tN,vU0).xyz,texture2D(tN,vU1).xyz,w)*2.-1.;vec3 nw=normalize(vR*nn.x+vec3(0.,1.,0.)*nn.y+vF*nn.z);normal=normalize((viewMatrix*vec4(nw,0.)).xyz);`,
    fe: `{vec3 vd=normalize(vWP-cameraPosition);float b=pow(max(dot(vd,uSun),0.),5.);outgoingLight+=diffuseColor.rgb*uSunCol*b*.30*smoothstep(.1,.6,vH);}`,
  })
  return [m, U1]
}
const NAMES = ['spruceA', 'spruceB', 'aspen', 'oak'], TS = 256, FAR = SEA ? 2300 : 1750

export class Land {
  constructor(scene, mat, world) {
    this.world = world; this.scene = scene; this.blocks = new Blocks(); this.ter = new Terrain(scene, mat, 1.3); this.tiles = new Map(); this.impMesh = new THREE.Group(); this.built = new THREE.Group(); scene.add(this.impMesh, this.built)
    ;[this.tmat, this.impU] = treeMat(); this.hmat = houseMat(); this.hgeo = houseGeo(); this.quad = { p: new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, .5, 1, 0], 3), n: new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3), u: new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2) }
    this.solid = new Blocks(); this.sortHouses(); this.moor = moorings(this); this.want = []; this.k = 0
  }
  at(x, z) { const i = Math.floor(x / TS), j = Math.floor(z / TS), k = i + ',' + j; let t = this.tiles.get(k); if (!t) { t = { i, j, k, h: [], w: [], in: {}, x: (i + .5) * TS, z: (j + .5) * TS, o: null }; this.tiles.set(k, t) } return t }
  sortHouses() {
    const { bx, bz, bw, bd, ba, bh, bk } = GEO; for (let i = 0; i < bx.length; i++) {
      let x = bx[i] / 6 + X0, z = bz[i] / 6 + Z0, w = bw[i] / 2, d = bd[i] / 2, a = ba[i] / 255 * Math.PI; if (!shopClear(x, z, 26) || SKIP.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2])) continue; if (w > d) { [w, d] = [d, w]; a += Math.PI / 2 }
      // the lake's drawn-down shoreline and the map's houses can disagree by a few metres: step back onto the bank
      for (let n = 0; n < 5 && shore(x, z) > -(w / 2 + 2.5) && bk[i] !== 1 && bk[i] !== 2; n++) { const e = 6, gx = shore(x + e, z) - shore(x - e, z), gz = shore(x, z + e) - shore(x, z - e), l = Math.hypot(gx, gz) || 1, q = shore(x, z) + w / 2 + 3; x -= gx / l * q; z -= gz / l * q } if (shore(x, z) > -1) continue
      const b = { x, z, w, d, a, h: bh[i] / 5, k: bk[i], i }; this.at(x, z).h.push(b); this.solid.add(x, z, a, w / 2, d / 2)
    }
  }
  houses(t) {
    if (!t.h.length) return; const n = t.h.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4)
    t.h.forEach((b, q) => {
      const c = Math.cos(b.a), s = Math.sin(b.a); let lo = 1e9, hi = -1e9; for (const [u, v] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [0, 0]]) { const h = height(b.x + u * b.w * c + v * b.d * s, b.z - u * b.w * s + v * b.d * c); lo = Math.min(lo, h); hi = Math.max(hi, h) }
      lo = Math.max(lo, .15) - .25; hi = Math.min(Math.max(hi, .3), lo + 3.2); const R = rng(b.i * 7 + 3), hs = b.k === 0 || b.k === 3, sd = R(); let seed = noise(b.x * .021, b.z * .021) * .5 + .5; seed = (seed * 3 + sd) % 1
      A.set([b.x, lo, b.z, b.a], q * 4); B.set([b.w, b.h + hi - lo, b.d, hs ? Math.min(4.2, b.w * .5 * (SEA ? .34 : R.range(.5, .78))) : 0], q * 4); C.set([b.k, seed, R() < (SEA ? .5 : .34) ? 1 : 0, 0], q * 4)
    })
    const g = new THREE.InstancedBufferGeometry(); g.index = this.hgeo.index; for (const k in this.hgeo.attributes) g.setAttribute(k, this.hgeo.attributes[k]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = n
    const m = new THREE.Mesh(g, this.hmat); this.sphere(g, t); t.o.push(m); this.built.add(m)
  }
  sphere(g, t) { const y = height(t.x, t.z); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(t.x, Math.max(0, y), t.z), TS * .72 + (SEA ? 60 : 24)) }
  // which trees stand where follows the real ground cover: thick in the woods, a few in the yards
  trees(t) {
    const R = rng((t.i * 7919 + t.j * 104729) >>> 0), L = [], x0 = t.i * TS, z0 = t.j * TS, near = {}, tint = this.world.treeTint, ST = SEA ? 7.4 : 6.2; let s0 = 1e9; for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) s0 = Math.min(s0, shore(x0 + a * 64, z0 + b * 64)); if (s0 > 40) return
    for (let gx = x0 + ST / 2; gx < x0 + TS; gx += ST) for (let gz = z0 + ST / 2; gz < z0 + TS; gz += ST) {
      const x = gx + R.range(-3, 3), z = gz + R.range(-3, 3), r0 = R(), r1 = R(), r2 = R(), r3 = R(), sh = -shore(x, z); if (sh < 3.2) continue; const c = cover(x, z); let p, type = 3, s
      if (SEA) { // chaparral on the hills, street trees in town
        if (c === SCRUB || c === WOOD) { p = c === WOOD ? .8 : smooth(-.25, .35, fbm(x * .02, z * .02, 3)) * .75 + .06; s = c === WOOD ? lerp(.28, .6, r2) : lerp(.10, .30, r2 * r2) } else if (c === YARD) { p = .17; s = lerp(.2, .46, r2) } else if (c === LAWN) { p = .05; s = .4 } else continue
        if (r0 > p) continue
      } else {
        const d = c === WOOD || c === SCRUB ? .62 + .38 * smooth(-.3, .2, fbm(x * .014 + 3, z * .014, 3)) : c === YARD ? .27 : c === LAWN ? .035 : 0; if (r0 > d * (sh > 170 ? .55 : 1)) continue
        type = r1 < .44 ? (r1 < .2 ? 0 : 1) : r1 < .54 ? 2 : 3; s = (type < 2 ? 1 : .62) * lerp(.62, 1.22, r2 * r2 * .6 + r2 * .4) * (sh < 7 ? .8 : 1)
      }
      if (!shopClear(x, z)) continue; if (c !== WOOD && c !== SCRUB && this.solid.hits(x, z, 2.6) || this.solid.hits(x, z, 1)) continue; const y = height(x, z); if (y < .6) continue
      L.push({ x, y: y - .15, z, r: r3 * 6.283, type, s, tint: r1 * 7.7 % 1, o: Math.min(sh / 110, 1) + r2 * .5, sh })
    }
    if (!L.length) return; L.sort((a, b) => a.o - b.o); const n = L.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4), D = new Float32Array(n * 3)
    L.forEach((q, i) => { const m = impostors[NAMES[q.type]]; q.col = tint(q); const small = SEA && q.s < .34; A.set([q.x, q.y, q.z, q.r], i * 4); B.set([m.w * q.s * (small ? 1.35 : 1), m.h * q.s * (small ? .8 : 1), m.n, m.y], i * 4); C.set([m.cw, m.ch, q.tint, small ? 10 : q.type], i * 4); D.set([q.col.r, q.col.g, q.col.b], i * 3); if (q.sh < 46 && !small) (near[NAMES[q.type]] ||= []).push({ x: q.x, y: q.y, z: q.z, r: q.r, s: q.s, c: q.col, near: 42 * (.93 + .14 * q.tint) }) })
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', this.quad.p); g.setAttribute('normal', this.quad.n); g.setAttribute('uv', this.quad.u); g.setIndex([0, 1, 2, 2, 1, 3])
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(D, 3)); g.instanceCount = n; this.sphere(g, t)
    const m = new THREE.Mesh(g, this.tmat); m.userData.n = n; t.tr = m; this.impMesh.add(m); if (!t.fedT) for (const k in near) this.world.addItems(k, near[k]); t.fedT = 1
  }
  build(t) { t.o = []; this.houses(t); this.trees(t); this.moor.tile(t) }
  drop(t) { for (const m of t.o) { m.parent.remove(m); if (m.userData.own !== 0) m.geometry.dispose(); m.dispose?.() } if (t.tr) { t.tr.parent.remove(t.tr); t.tr.geometry.dispose(); t.tr = null } t.o = null }
  update(cam, force) {
    this.ter.update(cam, force ? 1e9 : 4.5); const { x, z } = cam.position; if (this.k-- > 0 && !force) return; this.k = 5
    const n = Math.ceil(FAR / TS), ci = Math.floor(x / TS), cj = Math.floor(z / TS), want = []; for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { const X = (i + .5) * TS, Z = (j + .5) * TS; if (X < X0 || Z < Z0 || X > X0 + SIZE || Z > Z0 + SIZE) continue; const d = Math.hypot(X - x, Z - z); if (d < FAR + 60) { const t = this.at(X, Z); t.d = d; if (!t.o) want.push(t) } }
    want.sort((a, b) => a.d - b.d); const t0 = performance.now(); for (const t of want) { this.build(t); if (!force && performance.now() - t0 > 5) break }
    for (const t of this.tiles.values()) { if (!t.o) continue; const d = Math.hypot(t.x - x, t.z - z); for (const m of t.o) if (m.userData.all) m.count = Math.ceil(m.userData.all * lerp(1, .3, smooth(380, 1300, d - 130))); if (d > FAR + 700) { this.drop(t); continue } if (t.tr) t.tr.geometry.instanceCount = Math.ceil(t.tr.userData.n * lerp(1, .42, smooth(350, 1100, d - 130))) }
  }
}
