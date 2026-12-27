// Ripple simulation, mirror pass and the clear-water surface shader.
import * as THREE from 'three'
import { U, HAZE } from './env.js'
import { tex } from './util.js'
import { SEA, AMZ } from './place.js'
import { WAVE_GLSL } from './sea.js'
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
export const FS_V = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
export class FSQuad { constructor(mat) { this.m = new THREE.Mesh(tri, mat); this.m.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.m) } render(r, rt) { r.setRenderTarget(rt); r.render(this.s, cam) } }

const RS = 384, SPAN = 72, MAXD = 10
export class Ripples {
  constructor(r) {
    this.r = r; const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }
    this.a = new THREE.WebGLRenderTarget(RS, RS, o); this.b = this.a.clone(); this.c = new THREE.Vector2(); this.drops = []; this.acc = 0
    this.u = { t: { value: null }, sh: { value: new THREE.Vector2() }, d: { value: Array.from({ length: MAXD }, () => new THREE.Vector4()) }, f: { value: new Float32Array(MAXD) }, px: { value: 1 / RS } }
    this.q = new FSQuad(new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: FS_V, fragmentShader: `varying vec2 vUv;uniform sampler2D t;uniform vec2 sh;uniform vec4 d[${MAXD}];uniform float f[${MAXD}];uniform float px;
      void main(){vec2 u=vUv+sh;vec4 c=texture2D(t,u);float l=texture2D(t,u-vec2(px,0.)).r,r=texture2D(t,u+vec2(px,0.)).r,b=texture2D(t,u-vec2(0.,px)).r,a=texture2D(t,u+vec2(0.,px)).r;
       float n=(l+r+a+b)*.5-c.g;n*=.986;n=mix(n,(l+r+a+b)*.25,.04);
       float fo=c.b*.35+(texture2D(t,u-vec2(px,px)).b+texture2D(t,u+vec2(px,px)).b+texture2D(t,u+vec2(px,-px)).b+texture2D(t,u+vec2(-px,px)).b)*.1625;fo=max(0.,fo*.9935-.0006);
       for(int i=0;i<${MAXD};i++){vec4 q=d[i];if(q.z<=0.)continue;float e=length(vUv-q.xy)/q.z;float g=exp(-e*e*2.5);n+=g*q.w;fo+=g*f[i];}
       vec2 ed=smoothstep(vec2(0.),vec2(.06),vUv)*smoothstep(vec2(0.),vec2(.06),1.-vUv);float k=ed.x*ed.y;
       if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){n=0.;c.r=0.;fo=0.;}
       gl_FragColor=vec4(clamp(n,-1.,1.)*k,c.r*k,min(fo,1.6)*k,1.);}` }))
    for (const t of [this.a, this.b]) { r.setRenderTarget(t); r.clear() } r.setRenderTarget(null)
  }
  drop(x, z, radius, h, foam = 0) { if (this.drops.length < 60) this.drops.push([x, z, radius, h, foam]) }
  step(focus) {
    const cell = SPAN / RS, nx = Math.round(focus.x / cell) * cell, nz = Math.round(focus.z / cell) * cell
    this.u.sh.value.set((nx - this.c.x) / SPAN, (nz - this.c.y) / SPAN); this.c.set(nx, nz)
    const ds = this.drops.splice(0, MAXD)
    for (let i = 0; i < MAXD; i++) { const q = ds[i]; if (q) { this.u.d.value[i].set((q[0] - nx) / SPAN + .5, (q[1] - nz) / SPAN + .5, q[2] / SPAN, q[3]); this.u.f.value[i] = q[4] } else this.u.d.value[i].set(0, 0, 0, 0) }
    this.u.t.value = this.a.texture; this.q.render(this.r, this.b);[this.a, this.b] = [this.b, this.a]
  }
  update(dt, focus) { this.acc = Math.min(this.acc + dt, .06); while (this.acc > 1 / 60) { this.acc -= 1 / 60; this.step(focus) } }
}

export class Water {
  constructor(renderer, ripples) {
    this.r = renderer; this.rip = ripples
    this.refl = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter }); this.mcam = new THREE.PerspectiveCamera()
    this.u = { ...U, tC: { value: null }, tD: { value: null }, tR: { value: this.refl.texture }, tN: { value: tex('waternormals.jpg', { srgb: false, aniso: 8 }) }, tS: { value: null }, uS: { value: new THREE.Vector4() }, res: { value: new THREE.Vector2() }, iVP: { value: new THREE.Matrix4() }, wind: { value: SEA ? 1.55 : 1 }, uSeeThrough: { value: 1 } }
    const mat = this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, depthWrite: true, side: THREE.DoubleSide,
      vertexShader: 'uniform float uTime;varying vec3 vWP;varying vec4 vC;' + WAVE_GLSL + 'void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=swell(w.xz).x*smoothstep(420.,60.,length(position.xz));vWP=w.xyz;gl_Position=vC=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 vWP;varying vec4 vC;uniform sampler2D tC,tD,tR,tN,tS;uniform vec4 uS;uniform vec2 res;uniform mat4 iVP;uniform float wind;uniform vec4 uBoat;${HAZE}${WAVE_GLSL}
      vec3 wpos(vec2 uv,float d){vec4 p=iVP*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}
      vec2 nm(vec2 p){return texture2D(tN,p).xy*2.-1.;}
      void main(){
        {vec2 q=vWP.xz-uBoat.xy;vec2 l=vec2(q.x*uBoat.w-q.y*uBoat.z,q.x*uBoat.z+q.y*uBoat.w);if(l.y>-2.88&&l.y<3.1){float tt=(l.y+2.9)/6.2;float w=1.15*(1.-pow(clamp((tt-.46)/.54,0.,1.),2.5)*.90)*.84;if(abs(l.x)<w)discard;}}
        vec2 sc=vC.xy/vC.w*.5+.5;vec3 V=cameraPosition-vWP;float dist=length(V);V/=dist;vec2 p=vWP.xz;float t=uTime;
        // wind lanes: glassy patches between ruffled ones
        float lane=texture2D(tN,p*.0031+vec2(t*.0011,0.)).x*.6+texture2D(tN,p*.0087-vec2(0.,t*.0016)).y*.4;lane=smoothstep(.36,.62,lane);
        float amp=mix(.22,1.,lane)*wind;
        vec2 n=nm(p*.031+vec2(t*.010,t*.006))*.85+nm(p*.083+vec2(-t*.016,t*.012))*.75;
        n+=nm(p*.29+vec2(t*.05,-t*.035))*.55*smoothstep(130.,10.,dist)+nm(p*.71-vec2(t*.07,t*.09))*.35*smoothstep(45.,4.,dist);
        n*=.085*amp*mix(1.,.42,smoothstep(20.,260.,dist));
        vec2 su=(p-uS.xy)/uS.z+.5;float foam=0.;
        if(su.x>0.&&su.y>0.&&su.x<1.&&su.y<1.){float e=uS.w;float hl=texture2D(tS,su-vec2(e,0.)).r,hr=texture2D(tS,su+vec2(e,0.)).r,hb=texture2D(tS,su-vec2(0.,e)).r,ht=texture2D(tS,su+vec2(0.,e)).r;n+=clamp(vec2(hl-hr,hb-ht)*2.6,-.7,.7);foam=texture2D(tS,su).b;}
        ${SEA ? 'vec3 sw=swell(p);n-=sw.yz*mix(1.,.35,smoothstep(60.,420.,dist));foam+=smoothstep(.17,.36,sw.x)*smoothstep(.50,.78,texture2D(tN,p*.021+t*.004).x)*.75*smoothstep(500.,120.,dist);' : ''}
        vec3 N=normalize(vec3(n.x,1.,n.y));
        float NV=max(dot(N,V),.02);
        // refraction
        float d0=texture2D(tD,sc).r;vec3 w0=wpos(sc,d0);float th0=max(0.,vWP.y-w0.y);
        vec2 off=n*vec2(1.,-1.)*min(1.,th0*.8)*.55/(1.+dist*.06);off.x*=res.y/res.x;
        vec2 r1=clamp(sc+off,.001,.999);float d1=texture2D(tD,r1).r;vec3 w1=wpos(r1,d1);if(w1.y>vWP.y-.01){r1=sc;w1=w0;}
        vec3 bed=texture2D(tC,r1).rgb;float path=min(length(w1-vWP),60.);float vd=max(vWP.y-w1.y,0.);
        vec3 ab=${SEA ? 'vec3(.235,.046,.034)' : AMZ ? 'vec3(.120,.095,.230)' : 'vec3(.205,.052,.060)'};vec3 T=exp(-ab*path);
        float amb=dot(uAmbTop,vec3(.33))+dot(uSunCol,vec3(.33))*.16*clamp(uSun.y+.25,0.,1.);
        vec3 scat=${SEA ? 'vec3(.004,.054,.112)' : AMZ ? 'vec3(.074,.086,.030)' : 'vec3(.022,.080,.086)'}*amb*1.0+uSunCol*vec3(.010,.032,.022)*pow(max(dot(-V,uSun),0.),3.);
        vec3 refr=bed*T+scat*(1.-exp(-path*${SEA ? '.060' : '.085'}));
        // reflection
        vec2 ro=n*vec2(1.,-.55)*(.30+.9/(1.+dist*.05));vec2 ruv=vec2(sc.x,1.-sc.y)+ro*vec2(res.y/res.x,-1.)*.55;ruv=clamp(ruv,.002,.998);
        vec3 refl=texture2D(tR,ruv).rgb;
        float far=smoothstep(15.,200.,dist)*lane;if(far>0.)refl=mix(refl,(texture2D(tR,clamp(ruv+vec2(0.,-.010),0.001,.999)).rgb+texture2D(tR,clamp(ruv+vec2(0.,-.024),0.001,.999)).rgb+texture2D(tR,clamp(ruv+vec2(.003,-.042),0.001,.999)).rgb)/3.,far*.8);
        float F=.02+.98*pow(1.-NV,5.);F=mix(F,F*.80,smoothstep(40.,300.,dist)*lane);
        vec3 c=mix(refr,refl,clamp(F,0.,1.));
        // sun glitter
        vec3 Hh=normalize(V+uSun);vec2 g=nm(p*1.9+vec2(t*.13,t*.09))+nm(p*2.7-vec2(t*.11,-t*.15));vec3 Ng=normalize(vec3(n.x+g.x*.05*amp,1.,n.y+g.y*.05*amp));
        float sp=pow(max(dot(Ng,Hh),0.),mix(900.,260.,smoothstep(10.,160.,dist)));c+=uSunCol*sp*(1.1+3.*F);
        // foam from wakes and splashes, plus a soft edge at the bank
        float fn=texture2D(tN,p*.23+n*.4).x*texture2D(tN,p*.61-vec2(t*.02)).y;float fz=clamp((texture2D(tN,p*.47+n*.9+vec2(t*.03,0.)).x*texture2D(tN,p*1.37-vec2(0.,t*.05)).y*texture2D(tN,p*3.1+n).x-.055)*5.2,0.,1.);float ff=clamp(foam*1.15,0.,.93);float fm=smoothstep(1.-ff,1.42-ff,fz)*smoothstep(.02,.2,foam)+smoothstep(.45,1.1,foam)*.28;
        float edge=smoothstep(.16,.0,th0)*step(d0,.99999);fm=max(fm,edge*.35*smoothstep(.2,.45,fn+sin(t*1.1+p.x*.7+p.y*.6)*.06));
        vec3 fc=uAmbTop*1.1+uSunCol*(.10+.35*uSun.y);c=mix(c,fc,clamp(fm,0.,.85));
        c=mix(c,refr,edge*.6);
        gl_FragColor=vec4(applyHaze(c,vWP),1.);}`,
    })
    const g = new THREE.RingGeometry(.1, 1400, SEA ? 160 : AMZ ? 48 : 72, SEA ? 88 : AMZ ? 24 : 40); if (!AMZ) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), t = (r - .1) / 1399.9, q = (.1 + 8500 * (Math.exp(t * 7.8) - 1) / (Math.exp(7.8) - 1)) / r; p.setXY(i, x * q, y * q) } } g.rotateX(-Math.PI / 2)
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5
  }
  setSize(w, h, k) { this.refl.setSize(Math.round(w * k), Math.round(h * k)); this.u.res.value.set(w, h) }
  renderMirror(scene, cam, hide) {
    const m = this.mcam; m.copy(cam, false); m.layers.set(0); m.near = cam.near; m.far = cam.far
    // reflect camera across y=0
    const e = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), q = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), up = new THREE.Vector3(0, 1, 0).transformDirection(cam.matrixWorld)
    m.position.set(e.x, -e.y, e.z); m.up.set(-up.x, up.y, -up.z); m.lookAt(e.x + q.x, -e.y - q.y, e.z + q.z)
    m.updateMatrixWorld(); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
    U.uClip.value = 1; hide.forEach(o => { o._v = o.visible; o.visible = false }); this.onMirror?.(true)
    const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false
    this.r.setRenderTarget(this.refl); this.r.clear(); this.r.render(scene, m)
    this.r.shadowMap.autoUpdate = sh; U.uClip.value = 0; hide.forEach(o => { o.visible = o._v }); this.onMirror?.(false);
  }
  prepare(rtA, cam) {
    this.mesh.position.set(cam.position.x, 0, cam.position.z)
    this.u.tC.value = rtA.texture; this.u.tD.value = rtA.depthTexture
    this.u.iVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert()
    this.u.tS.value = this.rip.a.texture; this.u.uS.value.set(this.rip.c.x, this.rip.c.y, SPAN, 1 / RS)
  }
}
