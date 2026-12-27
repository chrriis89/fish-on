// Sky, sun, fog and the shared shader patches (haze, underwater light, caustics, wind).
import * as THREE from 'three'
import { tex, again } from './util.js'
import { SEA, AMZ } from './place.js'

export const PRESETS = {
  dawn: { label: 'First light', sky: 'sky_dawn.jpg', sun: [0.5254, 0.1305, -0.8408], sunCol: [3.3, 1.75, 0.95], hor: [1.05, 0.72, 0.62], horSun: [2.7, 1.55, 0.85], top: [0.16, 0.24, 0.44], fog: 0.0011, mist: 1, ground: [0.20, 0.17, 0.14], exposure: 1.0, clock: '6:10 AM', temp: 61 },
  day: { label: 'Midday', sky: 'sky_day.jpg', sun: [-0.4199, 0.7314, -0.5374], sunCol: [4.0, 3.65, 3.1], hor: [0.80, 1.0, 1.12], horSun: [1.05, 1.15, 1.15], top: [0.28, 0.45, 0.78], fog: 0.0004, mist: 0.05, ground: [0.22, 0.21, 0.15], exposure: 1.0, clock: '12:40 PM', temp: 72 },
  dusk: { label: 'Golden hour', sky: 'sky_dusk.jpg', sun: [-0.5241, 0.1478, -0.8387], sunCol: [4.3, 1.95, 0.85], hor: [1.0, 0.66, 0.62], horSun: [2.6, 1.35, 0.72], top: [0.20, 0.25, 0.50], fog: 0.00062, mist: 0.3, ground: [0.22, 0.16, 0.12], exposure: 1.05, clock: '7:35 PM', temp: 67 },
}

if (!AMZ) for (const [k, sun] of [['dawn', [-0.3398, 0.1132, -0.9337]], ['day', [-0.379, 0.788, -0.4851]], ['dusk', [0.3064, 0.1305, -0.9429]]]) Object.assign(PRESETS[k], { sky: `sky_sea_${k}.jpg`, sun, flip: k !== 'day' }) // x runs west here, so the sun must come up on the minus side; the photographed sky is mirrored to match
if (!AMZ && !SEA) { PRESETS.dawn.fog = .0007; PRESETS.dawn.mist = .7; PRESETS.day.fog = .00027; PRESETS.dusk.fog = .00036 }
if (SEA) {
  Object.assign(PRESETS.dawn, { sunCol: [3.4, 1.75, 0.95], hor: [1.10, 0.80, 0.68], horSun: [2.6, 1.55, 0.88], top: [0.17, 0.25, 0.46], fog: 0.00036, mist: .25, ground: [0.16, 0.20, 0.24], temp: 60 })
  Object.assign(PRESETS.day, { sunCol: [4.0, 3.75, 3.25], hor: [0.78, 1.02, 1.16], horSun: [1.05, 1.18, 1.2], top: [0.24, 0.44, 0.84], fog: 0.00021, mist: 0, ground: [0.22, 0.28, 0.28], temp: 71 })
  Object.assign(PRESETS.dusk, { sunCol: [4.4, 1.95, 0.85], hor: [1.05, 0.72, 0.64], horSun: [2.7, 1.35, 0.7], top: [0.20, 0.26, 0.52], fog: 0.00026, mist: 0.1, ground: [0.20, 0.18, 0.18], temp: 66 })
}
if (AMZ) { // wet heat: green-white haze over tea-coloured water
  Object.assign(PRESETS.dawn, { sky: 'sky_sea_dawn.jpg', sun: [0.3398, 0.1332, -0.9337], sunCol: [3.4, 1.9, 1.0], hor: [1.0, 0.84, 0.68], horSun: [2.5, 1.6, 0.9], top: [0.18, 0.27, 0.40], fog: 0.0019, mist: 1.2, ground: [0.14, 0.17, 0.08], temp: 77 })
  Object.assign(PRESETS.day, { sky: 'sky_sea_day.jpg', sun: [-0.379, 0.788, -0.4851], sunCol: [4.1, 3.75, 3.0], hor: [0.80, 1.0, 0.98], horSun: [1.10, 1.18, 1.05], top: [0.27, 0.45, 0.72], fog: 0.0011, mist: .35, ground: [0.15, 0.20, 0.08], temp: 89 })
  Object.assign(PRESETS.dusk, { sky: 'sky_sea_dusk.jpg', sun: [-0.3064, 0.1505, -0.9429], sunCol: [4.4, 2.05, 0.85], hor: [1.05, 0.74, 0.54], horSun: [2.7, 1.45, 0.7], top: [0.21, 0.27, 0.46], fog: 0.0013, mist: .6, ground: [0.16, 0.15, 0.08], temp: 84 })
}
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
  uFogA: { value: new THREE.Color() }, uFogB: { value: new THREE.Color() }, uFogD: { value: 0.001 }, uMist: { value: 0 },
  uClip: { value: 0 }, uCaus: { value: null }, uWindT: { value: 0 }, uAmbTop: { value: new THREE.Color() }, uDeep: { value: 0 }, uLit: { value: 0 },
}
const C = THREE.ShaderChunk
// uDeep: 0 in the main view, 1 in the underwater one, rising to 2 where daylight runs out and only the camera's lamp is left
export const HAZE = /* glsl */`
uniform float uTime,uFogD,uMist,uClip,uDeep; uniform vec3 uSun,uSunCol,uFogA,uFogB,uAmbTop; uniform sampler2D uCaus;
vec3 hazeCol(vec3 dir){float m=max(dot(dir,uSun),0.);return mix(uFogA,uFogB,pow(m,3.)*.75+pow(m,24.)*.25);}
vec3 deepCol(vec3 d){float k=smoothstep(-.35,.75,d.y);return mix(${SEA ? 'vec3(.002,.030,.075),vec3(.05,.27,.38)' : AMZ ? 'vec3(.012,.026,.012),vec3(.125,.185,.085)' : 'vec3(.004,.030,.036),vec3(.05,.20,.20)'},k)*(.35+dot(uAmbTop+uSunCol*.10,vec3(.45)))+uSunCol*vec3(.05,.075,.05)*pow(max(dot(d,uSun),0.),5.);}
vec3 dusk(vec3 c){return c*mix(1.,.045,clamp(uDeep-1.,0.,1.));}
vec3 applyHaze(vec3 c,vec3 wp){if(uDeep>.5){vec3 q=wp-cameraPosition;float e=length(q);float up=smoothstep(-.05,.12,wp.y);return mix(mix(c,dusk(deepCol(q/e)),1.-exp(-e*(1.-.62*clamp(uDeep-1.,0.,1.))*${SEA ? 'vec3(.17,.075,.06)' : AMZ ? 'vec3(.17,.14,.24)' : 'vec3(.30,.15,.15)'})),dusk(deepCol(q/e)),up*smoothstep(1.5,3.,e));}
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 float low=exp(-max(wp.y,0.)*.16);float f=1.-exp(-d*uFogD*(.75+low*(.5+uMist*2.2)));return mix(c,hazeCol(v),clamp(f,0.,1.));}
vec3 underwater(vec3 c,vec3 wp){float d=-wp.y;if(d<=0.)return c;vec2 q=wp.xz+uSun.xz*d*.6;
 float k=min(texture2D(uCaus,q*.13+vec2(uTime*.021,uTime*.013)).r,texture2D(uCaus,q*.171-vec2(uTime*.017,-uTime*.023)).r);k=k*k*3.6;
 float s=clamp(uSun.y*1.6+.25,0.,1.);
 vec3 lamp=vec3(0.);if(uDeep>1.){float e=length(wp-cameraPosition);lamp=vec3(.27,.33,.31)*clamp(uDeep-1.,0.,1.)/(1.+e*e*.0035);}
 return c*(lamp+exp(-d*${SEA ? 'vec3(.12,.034,.022)' : AMZ ? 'vec3(.075,.062,.15)' : 'vec3(.17,.055,.05)'})*(.80+k*s*1.5*exp(-d*.11)*smoothstep(0.,.35,d)));}
`
C.fog_pars_vertex = 'varying vec3 vWP;'
C.fog_vertex = `vec4 wpF=vec4(transformed,1.);
#ifdef USE_INSTANCING
 wpF=instanceMatrix*wpF;
#endif
 vWP=(modelMatrix*wpF).xyz;`
C.fog_pars_fragment = 'varying vec3 vWP;' + HAZE
C.fog_fragment = 'if(uClip>.5&&vWP.y<-.03)discard;gl_FragColor.rgb=applyHaze(underwater(gl_FragColor.rgb,vWP),vWP);'
THREE.Material.prototype.onBeforeCompile = function (sh) { Object.assign(sh.uniforms, U) }

// add custom snippets to a built-in material while keeping the shared uniforms
let pid = 0
export function patch(mat, { uniforms = {}, vp = '', v = '', vn = '', fp = '', f = '', fn = '', fe = '', key } = {}) {
  const id = key || 'p' + pid++
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, uniforms)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + vp)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + v).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + vn)
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + fp)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + f)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + fn)
      .replace('#include <opaque_fragment>', fe + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => id
  return mat
}

export class Env {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene
    U.uCaus.value = tex('caustics.jpg', { srgb: false })
    scene.fog = new THREE.Fog(0xffffff, 1, 1000)
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true
    const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.bias = -0.0006; s.normalBias = 0.05
    this.shadowSize(30); scene.add(this.sun, this.sun.target)
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(this.hemi)
    this.skyU = { ...U, tSky: { value: null }, uDisc: { value: 1 }, uFlip: { value: 1 } }
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform sampler2D tSky;uniform float uDisc,uFlip;${HAZE}
      void main(){vec3 n=normalize(d);if(uDeep>.5){vec3 c=deepCol(n);if(n.y>.02){vec2 q=n.xz/n.y;float r=texture2D(uCaus,q*.10+uTime*.02).r*texture2D(uCaus,q*.13-uTime*.017).r;c+=vec3(.5,.8,.7)*(uAmbTop+uSunCol*.2)*r*1.3*smoothstep(.02,.5,n.y);}gl_FragColor=vec4(dusk(c),1.);return;}float el=max(n.y,0.);float t=pow(asin(clamp(el,0.,1.))/1.5707963,1./1.7);
       vec3 c=textureLod(tSky,vec2(atan(n.z,n.x*uFlip)/6.2831853,clamp(t,.002,.998)),0.).rgb;c=c*c*6.;
       float m=max(dot(n,uSun),0.);float lum=dot(c,vec3(.3,.6,.1));
       c+=uSunCol*(smoothstep(.99985,.99993,m)*24.*uDisc+pow(m,900.)*1.6*uDisc+pow(m,60.)*.12);
       c=mix(c,hazeCol(n),exp(-el*46.)*.85);
       if(n.y<0.)c=mix(c,vec3(.02,.05,.055)+uFogA*.1,smoothstep(0.,.12,-n.y));
       gl_FragColor=vec4(c,1.);}` }))
    this.dome.renderOrder = -1000; this.dome.frustumCulled = false; scene.add(this.dome)
    this.envScene = new THREE.Scene(); this.pm = new THREE.PMREMGenerator(renderer)
  }
  shadowSize(s) { const c = this.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 260; c.updateProjectionMatrix(); this.ss = s }
  async set(name) {
    const p = PRESETS[name]; this.name = name; this.p = p
    const t = tex(p.sky, { srgb: false }); t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter
    if (!t.image) await new Promise((r, no) => { let n = 0; const i = setInterval(() => { if (t.image) { clearInterval(i); r() } else if (++n % 270 === 0) { if (n > 1300) { clearInterval(i); no(Error('load sky')) } else again(t) } }, 30) })
    this.skyU.tSky.value = t
    U.uSun.value.set(...p.sun).normalize(); U.uSunCol.value.setRGB(...p.sunCol); U.uFogA.value.setRGB(...p.hor); U.uFogB.value.setRGB(...p.horSun); U.uFogD.value = p.fog; U.uMist.value = p.mist; U.uAmbTop.value.setRGB(...p.top)
    this.sun.color.setRGB(...p.sunCol); this.sun.intensity = 1.25
    this.hemi.color.setRGB(p.top[0] * 1.6 + p.hor[0] * .55, p.top[1] * 1.6 + p.hor[1] * .55, p.top[2] * 1.6 + p.hor[2] * .55); this.hemi.groundColor.setRGB(...p.ground); this.hemi.intensity = 1.5
    U.uLit.value = { dawn: .55, day: 0, dusk: 1 }[name]; this.skyU.uFlip.value = p.flip ? -1 : 1; this.skyU.uDisc.value = .12
    this.envScene.add(this.dome); const old = this.envRT; this.envRT = this.pm.fromScene(this.envScene, 0, .1, 200); this.scene.add(this.dome); old?.dispose()
    this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = .85; this.skyU.uDisc.value = 1
  }
  update(dt, focus) {
    U.uTime.value += dt
    const s = this.ss * 2 / 2048, L = U.uSun.value
    const x = Math.round(focus.x / 4) * 4, z = Math.round(focus.z / 4) * 4
    this.sun.target.position.set(x, 0, z); this.sun.position.set(x, 0, z).addScaledVector(L, 130)
  }
}
