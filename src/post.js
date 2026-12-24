// Frame pipeline: mirror -> opaque -> water + transparent -> bloom, sun shafts, grade, FXAA.
import * as THREE from 'three'
import { FSQuad, FS_V } from './water.js'
import { U } from './env.js'
const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
const fs = (u, f) => new FSQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS_V, fragmentShader: 'varying vec2 vUv;' + f, depthTest: false, depthWrite: false }))
export class Pipeline {
  constructor(renderer) {
    this.r = renderer
    this.A = new THREE.WebGLRenderTarget(4, 4, { ...HF }); this.A.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)
    this.B = new THREE.WebGLRenderTarget(4, 4, { ...HF })
    this.L = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
    this.mips = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: false })); this.ups = this.mips.slice(0, 4).map(m => m.clone())
    this.R1 = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: false }); this.R2 = this.R1.clone()
    this.blit = new FSQuad(new THREE.ShaderMaterial({ uniforms: { c: { value: null }, d: { value: null } }, depthFunc: THREE.AlwaysDepth, vertexShader: FS_V, fragmentShader: 'varying vec2 vUv;uniform sampler2D c,d;void main(){gl_FragColor=texture2D(c,vUv);gl_FragDepth=texture2D(d,vUv).r;}' }))
    this.down = fs({ t: { value: null }, p: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t;uniform vec2 p;uniform float first;vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*p).rgb,vec3(14.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.4,l);}return c;}void main(){gl_FragColor=vec4((s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.18+s(vec2(0))*.28,1.);}`)
    this.up = fs({ t: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() } }, `uniform sampler2D t,b;uniform vec2 p;vec3 s(vec2 o){return texture2D(t,vUv+o*p).rgb;}void main(){vec3 c=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.0625+(s(vec2(0,1))+s(vec2(0,-1))+s(vec2(1,0))+s(vec2(-1,0)))*.125+s(vec2(0))*.25;gl_FragColor=vec4(texture2D(b,vUv).rgb*.75+c*.85,1.);}`)
    this.mask = fs({ t: { value: null }, d: { value: null } }, `uniform sampler2D t,d;void main(){float z=texture2D(d,vUv).r;gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(4.))*step(.99999,z),1.);}`)
    this.ray = fs({ t: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 1 } }, `uniform sampler2D t;uniform vec2 s;uniform float k;void main(){vec2 d=(s-vUv)*k/12.;vec3 c=vec3(0.);float w=1.,a=0.;vec2 u=vUv;for(int i=0;i<12;i++){c+=texture2D(t,clamp(u,0.,1.)).rgb*w;a+=w;w*=.93;u+=d;}gl_FragColor=vec4(c/a,1.);}`)
    this.comp = fs({ t: { value: null }, b: { value: null }, r: { value: null }, uRay: { value: 0 }, uExp: { value: 1 }, uT: U.uTime, uFade: { value: 1 }, uVig: { value: 1 }, uWarm: { value: 0 }, asp: { value: 1 } }, `uniform sampler2D t,b,r;uniform float uRay,uExp,uT,uFade,uVig,uWarm,asp;
      vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b2=v*(.983729*v+.4329510)+.238081;v=a/b2;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
      void main(){vec3 c=texture2D(t,vUv).rgb;c+=texture2D(b,vUv).rgb*.16+texture2D(r,vUv).rgb*uRay;
        c*=uExp;vec2 q=vUv-.5;q.x*=mix(1.,asp,.35);c*=mix(1.,1.-dot(q,q)*.85,uVig);c=aces(c*1.18);
        float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(-.006,.002,.012)*(1.-l)*(1.-l);
        c=pow(max(c,0.),vec3(1./2.2));gl_FragColor=vec4(c*uFade,dot(c,vec3(.299,.587,.114)));}`)
    this.fx = fs({ t: { value: null }, p: { value: new THREE.Vector2() }, uT: U.uTime }, `uniform sampler2D t;uniform vec2 p;uniform float uT;
      void main(){vec4 m=texture2D(t,vUv);float a=texture2D(t,vUv+vec2(-1,-1)*p).a,b=texture2D(t,vUv+vec2(1,-1)*p).a,c=texture2D(t,vUv+vec2(-1,1)*p).a,d=texture2D(t,vUv+vec2(1,1)*p).a;
       float mn=min(m.a,min(min(a,b),min(c,d))),mx=max(m.a,max(max(a,b),max(c,d)));vec3 o=m.rgb;
       if(mx-mn>max(.035,mx*.09)){vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float rd=max((a+b+c+d)*.03,.0078);float k=1./(min(abs(dir.x),abs(dir.y))+rd);dir=clamp(dir*k,-6.,6.)*p;
        vec3 A=.5*(texture2D(t,vUv+dir*(-.1667)).rgb+texture2D(t,vUv+dir*.1667).rgb);vec3 B=A*.5+.25*(texture2D(t,vUv-dir*.5).rgb+texture2D(t,vUv+dir*.5).rgb);float lb=dot(B,vec3(.299,.587,.114));o=(lb<mn||lb>mx)?A:B;}
       else{vec3 bl=(texture2D(t,vUv+vec2(p.x,0.)).rgb+texture2D(t,vUv-vec2(p.x,0.)).rgb+texture2D(t,vUv+vec2(0.,p.y)).rgb+texture2D(t,vUv-vec2(0.,p.y)).rgb)*.25;o+=clamp((o-bl)*.35,-.05,.05);}
       float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(o+n*.016,1.);}`)
    this.sunV = new THREE.Vector3()
  }
  setSize(w, h) {
    this.w = w; this.h = h; this.A.setSize(w, h); this.B.setSize(w, h); this.L.setSize(w, h)
    let a = w, b = h; this.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); this.ups[i]?.setSize(a, b) })
    this.R1.setSize(w >> 2, h >> 2); this.R2.setSize(w >> 2, h >> 2)
  }
  render(scene, over, cam, water, { rays = true } = {}) {
    const r = this.r
    r.setRenderTarget(this.A); r.clear(); r.render(scene, cam)
    water.prepare(this.A, cam)
    this.blit.m.material.uniforms.c.value = this.A.texture; this.blit.m.material.uniforms.d.value = this.A.depthTexture
    r.setRenderTarget(this.B); r.clear(); this.blit.render(r, this.B); r.render(over, cam)
    let src = this.B; this.mips.forEach((m, i) => { const u = this.down.m.material.uniforms; u.t.value = src.texture; u.p.value.set(1 / src.width, 1 / src.height); u.first.value = i === 0 ? 1 : 0; this.down.render(r, m); src = m })
    for (let i = 3; i >= 0; i--) { const u = this.up.m.material.uniforms; u.t.value = src.texture; u.b.value = this.mips[i].texture; u.p.value.set(1 / src.width, 1 / src.height); this.up.render(r, this.ups[i]); src = this.ups[i] }
    const C = this.comp.m.material.uniforms; const s = this.sunV.copy(U.uSun.value).multiplyScalar(500).add(cam.position).project(cam)
    const vis = s.z < 1 ? Math.max(0, 1 - Math.max(Math.abs(s.x), Math.abs(s.y)) / 1.7) : 0
    C.uRay.value = rays ? vis * .34 : 0
    if (C.uRay.value > 0) { const m = this.mask.m.material.uniforms; m.t.value = this.B.texture; m.d.value = this.A.depthTexture; this.mask.render(r, this.R1); const u = this.ray.m.material.uniforms; u.s.value.set(s.x * .5 + .5, s.y * .5 + .5); u.t.value = this.R1.texture; u.k.value = .75; this.ray.render(r, this.R2); u.t.value = this.R2.texture; u.k.value = .16; this.ray.render(r, this.R1) }
    C.t.value = this.B.texture; C.b.value = src.texture; C.r.value = this.R1.texture; C.asp.value = this.w / this.h; this.comp.render(r, this.L)
    const F = this.fx.m.material.uniforms; F.t.value = this.L.texture; F.p.value.set(1 / this.w, 1 / this.h); this.fx.render(r, null)
  }
}
