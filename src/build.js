// Small modelling kit: collect coloured primitives per material, merge into few draw calls.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { tex } from './util.js'
import { patch } from './env.js'
let L
export function mats() {
  if (L) return L
  const S = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o })
  L = {
    wood: S({ map: tex('planks_c.jpg', { aniso: 8 }), normalMap: tex('planks_n.jpg', { srgb: false }), roughness: .82, envMapIntensity: .55 }),
    roof: S({ map: tex('shingle_c.jpg', { aniso: 8 }), normalMap: tex('shingle_n.jpg', { srgb: false }), roughness: .92, envMapIntensity: .4 }),
    paint: S({ roughness: .55 }), gloss: S({ roughness: .16, metalness: .0 }), metal: S({ roughness: .24, metalness: 1 }), rubber: S({ roughness: .78 }), leather: S({ roughness: .48 }),
    flake: S({ roughness: .17, metalness: .45 }), glow: patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { key: 'glow', fe: 'outgoingLight*=uGlow;', fp: 'uniform float uGlow;', uniforms: { uGlow: { value: 3.2 } } }),
    log: new THREE.MeshLambertMaterial({ map: tex('bark_oak.jpg'), vertexColors: true }),
  }
  L.wood.onBeforeCompile = (b => function (s, r) { b.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{float w=smoothstep(.34,.10,vWP.y);diffuseColor.rgb*=1.45*mix(vec3(1.),vec3(.42,.46,.34),w);}') })(L.wood.onBeforeCompile)
  return L
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), C = new THREE.Color()
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S1)
// box whose uvs follow its real size, with the plank grain along the long side
export function wbox(w, h, d, k = .5, off = Math.random()) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv
  for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], s = [w, h, d], N = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))]; const ax = [0, 1, 2].filter(q => N[q] < .5); if (s[ax[0]] < s[ax[1]]) ax.reverse(); u.setXY(i, a[ax[0]] * k + off, a[ax[1]] * k + off * 3) }
  return g
}
export const rbox = (w, h, d, r = .03, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
export class Kit {
  constructor() { this.b = {} }
  add(mat, g, color = 0xffffff, m) {
    g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m)
    C.set(color); if (!g.attributes.color) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)) }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    if (!g.attributes.normal) g.computeVertexNormals()
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k)
    ;(this.b[mat] ||= []).push(g); return this
  }
  rod(mat, a, b, r0, r1 = r0, color, seg = 10) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), g = new THREE.CylinderGeometry(r1, r0, l, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return this.add(mat, g, color) }
  tube(mat, pts, r, color, seg = 24, rs = 8) { return this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs), color) }
  group(shadow = true) { const g = new THREE.Group(), L = mats(); for (const k in this.b) { const m = new THREE.Mesh(mergeGeometries(this.b[k]), L[k]); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = true; g.add(m) } return g }
}
export function loft(rings, closed = false, ref) { // rings: array of arrays of [x,y,z]
  const n = rings[0].length, p = [], u = [], i = []; rings.forEach((r, a) => r.forEach((q, b) => { p.push(...q); u.push(a / (rings.length - 1), b / (n - 1)) }))
  for (let a = 0; a < rings.length - 1; a++) for (let b = 0; b < n - 1; b++) { const k = a * n + b; i.push(k, k + 1, k + n, k + 1, k + n + 1, k + n) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals()
  if (ref) { const P = g.attributes.position, N = g.attributes.normal; let q = 0; for (let k = 0; k < P.count; k++) q += Math.sign((P.getX(k) - ref[0]) * N.getX(k) + (P.getY(k) - ref[1]) * N.getY(k) + (P.getZ(k) - ref[2]) * N.getZ(k)); if (q < 0) { for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t } g.setIndex(i); g.computeVertexNormals() } }
  if (closed) { const N = g.attributes.normal; for (let a = 0; a < rings.length; a++) { const s = a * n, e = s + n - 1, v = new THREE.Vector3(N.getX(s) + N.getX(e), N.getY(s) + N.getY(e), N.getZ(s) + N.getZ(e)).normalize(); N.setXYZ(s, v.x, v.y, v.z); N.setXYZ(e, v.x, v.y, v.z) } }
  return g
}
