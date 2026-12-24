// Small underwater view that follows the lure, drawn over the finished frame.
import * as THREE from 'three'
import { U } from './env.js'
import { FSQuad, FS_V } from './water.js'
import { depth } from './lake.js'
import { seaY } from './sea.js'
import { clamp, damp, smooth } from './util.js'
export class LureCam {
  constructor(r) {
    this.r = r; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.cam = new THREE.PerspectiveCamera(52, 1.6, .03, 60); this.cam.layers.enable(1); this.p = new THREE.Vector3(); this.t = new THREE.Vector3(); this.set = false; this.n = 0
    this.q = new FSQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { t: { value: this.rt.texture }, e: { value: 1 }, s: { value: new THREE.Vector2() }, rad: { value: 10 } }, vertexShader: FS_V, fragmentShader: `varying vec2 vUv;uniform sampler2D t;uniform float e,rad;uniform vec2 s;
      void main(){vec3 c=texture2D(t,vUv).rgb*e;vec2 q=vUv-.5;c*=1.-dot(q,q)*.9;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.18);c=pow(clamp(c,0.,1.),vec3(1./2.2));vec2 d=abs(q)*s-(s*.5-rad);float a=length(max(d,0.))-rad;gl_FragColor=vec4(c,clamp(.5-a,0.,1.));}` }))
  }
  // focus: what to look at. from: angler side. len: subject length. other: fish that is following
  render(scene, world, focus, from, len, other, dt, rect, W, H, hide) {
    const w = Math.round(rect.w), h = Math.round(rect.h); if (w < 8) return; if (this.rt.width !== w || this.rt.height !== h) { this.rt.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.q.m.material.uniforms.s.value.set(w, h) }
    const dx = from.x - focus.x, dz = from.z - focus.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, k = .55 + len * (len > 1.2 ? .85 : 1.15), sy = seaY(focus.x, focus.z), bot = depth(focus.x, focus.z)
    const x = focus.x + ux * k * .75 - uz * k * .8, z = focus.z + uz * k * .75 + ux * k * .8, y = clamp(focus.y + .10 + len * .1, -depth(x, z) + .16, -.16) + sy, e = this.on ? 5 : 1e6
    const tx = other ? focus.x * .55 + other.x * .45 : focus.x, tz = other ? focus.z * .55 + other.z * .45 : focus.z; const p = this.p, t = this.t
    p.set(damp(p.x, x, e, dt), damp(p.y, y, e, dt), damp(p.z, z, e, dt)); t.set(damp(t.x, tx, e * 1.6, dt), damp(t.y, clamp(focus.y, -bot, .5) + sy, e * 1.6, dt), damp(t.z, tz, e * 1.6, dt)); this.on = true
    if (this.n++ % 2 === 0 || !dt) { // every other frame is plenty for a view this size
      this.cam.position.copy(p); this.cam.lookAt(t); this.cam.updateMatrixWorld(true); const off = []; for (const o of [world.impMesh, ...world.forest_, ...hide]) if (o && o.visible) { o.visible = false; off.push(o) }
      const auto = this.r.shadowMap.needsUpdate; this.r.shadowMap.needsUpdate = false; U.uDeep.value = 1 + smooth(16, 85, -p.y); this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(scene, this.cam); U.uDeep.value = 0; this.r.shadowMap.needsUpdate = auto; for (const o of off) o.visible = true
    }
    const r = this.r; r.setRenderTarget(null); this.q.m.material.uniforms.rad.value = rect.r; r.setViewport(rect.x, H - rect.y - h, w, h); this.q.render(r, null); r.setViewport(0, 0, W, H)
  }
}
