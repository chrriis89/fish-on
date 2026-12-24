// Loads the packed geometry file produced by tools/bake (positions, normals, uvs, occlusion, indices).
import * as THREE from 'three'
let meta, buf
export let impostors
export async function loadModels() {
  const [j, b] = await Promise.all([fetch('./data/models.json').then(r => r.json()), fetch('./data/models.b64.json').then(r => r.json())])
  meta = j.meta; impostors = j.imp
  const s = atob(b.data); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i)
  buf = u.buffer
}
const cache = {}
export function geom(name) {
  if (cache[name]) return cache[name]
  const m = meta[name]; if (!m) throw Error('no model ' + name)
  const g = new THREE.BufferGeometry()
  const P = new Int16Array(buf, m.p, m.n * 3), p = new Float32Array(m.n * 3); for (let i = 0; i < p.length; i++) p[i] = P[i] / 32767 * m.s
  const U = new Uint16Array(buf, m.u, m.n * 2), u = new Float32Array(m.n * 2); for (let i = 0; i < u.length; i++) u[i] = m.u0 + U[i] / 65535 * (m.u1 - m.u0)
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(buf, m.m, m.n * 3), v => v / 127), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2))
  if (m.a >= 0) g.setAttribute('ao', new THREE.BufferAttribute(new Uint8Array(buf, m.a, m.n), 1, true))
  g.setIndex(new THREE.BufferAttribute(m.w === 2 ? new Uint16Array(buf, m.i, m.c) : new Uint32Array(buf, m.i, m.c), 1))
  g.computeBoundingSphere(); g.computeBoundingBox()
  return cache[name] = g
}
