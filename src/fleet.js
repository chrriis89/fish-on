// The other boats in a match. The first one is built in full, then melted down to a few meshes that every rival shares, so seven of them stay cheap to draw.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Boat, hullTex } from './boat.js'
// a colour per seat, for the hull, the name tag, the map and the score. Red and gold stay free: those mean you.
export const COLORS = ['#3fb8e8', '#5fd08a', '#b99aff', '#ff86bd', '#eef2f4', '#c6e24c', '#35d6c4', '#dba66e']
export const color = s => COLORS[s % COLORS.length]
export class Fleet {
  constructor(scene, over, people) { Object.assign(this, { scene, over, people }) }
  mold() {
    const src = new Boat(new THREE.Group(), new THREE.Group(), this.people), by = new Map(); src.g.updateMatrixWorld(true)
    src.g.traverse(m => { if (!m.isMesh || m === src.driver) return; const r = m.material.roughness, g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrixWorld); const k = m.material.uuid + Object.keys(g.attributes).sort(); if (!by.has(k)) by.set(k, { mat: m.material, small: r > .2 && r < .9, gs: [], hull: m.material === src.paintMat }); by.get(k).gs.push(g) })
    src.paintMat.map.dispose(); this.paint = src.paintMat; this.glass = src.glass.children[0]; this.driver = src.driver; this.parts = [...by.values()].map(b => ({ ...b, geo: mergeGeometries(b.gs) }))
  }
  boat(seat) {
    if (!this.parts) this.mold(); const g = new THREE.Group(), glass = this.glass.clone(), c = new THREE.Color(color(seat)), hex = k => '#' + c.clone().multiplyScalar(k).getHexString()
    const paint = this.paint.clone(); paint.map = hullTex([hex(.22), hex(.8), '#f4efe2'], .5)
    for (const p of this.parts) { const m = new THREE.Mesh(p.geo, p.hull ? paint : p.mat); m.castShadow = true; m.receiveShadow = !p.hull; m.userData.small = p.small; g.add(m) } g.add(this.driver.clone())
    g.visible = glass.visible = false; this.scene.add(g); this.over.add(glass); return { g, glass, pos: new THREE.Vector3(), h: 0, local: Boat.prototype.local,
      // far off, the seats and fittings are too small to see, and only near boats throw a shadow
      detail(d) { const k = d > 50 ? 0 : d > 25 ? 1 : 2; glass.visible = k > 0; if (k === this.k) return; this.k = k; for (const m of g.children) { m.castShadow = k > 1 && !m.userData.small; m.visible = k > 0 || !m.userData.small } }, free: () => { g.removeFromParent(); glass.removeFromParent(); paint.map.dispose(); paint.dispose() } }
  }
}
