import * as THREE from 'three'
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt))
export const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a))
export function rng(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; f.range = (a, b) => a + (b - a) * f(); f.pick = a => a[Math.floor(f() * a.length)]; return f }
const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g) * 2 - 1 }
export function fbm(x, y, o = 4) { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.3; y = y * 2.03 - 9.1; a *= 0.5 } return s }

// ---- textures
const mgr = new THREE.LoadingManager()
const tl = new THREE.TextureLoader(mgr)
export const progress = { set cb(f) { mgr.onProgress = (u, a, b) => f(a, b) } }
const cache = {}
export function tex(name, { srgb = true, repeat = true, aniso = 4 } = {}) {
  const k = name + srgb
  if (cache[k]) return cache[k]
  const t = tl.load('./tex/' + name); t.userData.src = './tex/' + name
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = aniso
  return cache[k] = t
}
// Ask again for a picture whose first request stalled or failed.
export const again = t => { const i = new Image(); i.onload = () => { if (!t.image) { t.image = i; t.needsUpdate = true } }; i.src = t.userData.src + '?again=' + Date.now() }
// Resolves when every picture has arrived, asking once more for any that stall. If nothing new arrives for a while it goes ahead anyway: a late picture appears when it lands.
export const texturesReady = (quiet = 8000) => new Promise(r => {
  let last = -1, since = performance.now(), asked = false; const late = () => Object.values(cache).filter(t => !t.image)
  const i = setInterval(() => { const l = late(), now = performance.now(); if (l.length !== last) { last = l.length; since = now } if (l.length && !asked && now - since > quiet) { asked = true; since = now; l.forEach(again) } if (!l.length || now - since > quiet) { clearInterval(i); r() } }, 50)
})
// Loads a data file. A request that stops moving is dropped and tried again, because phones can leave one hanging for good.
export async function data(url, tries = 4) {
  for (let n = 1; ; n++) {
    const c = new AbortController(); let t; const alive = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 6000 + n * 3000) }
    try {
      alive(); const res = await fetch(url, { signal: c.signal, cache: n > 1 ? 'reload' : 'default' }); if (!res.ok) throw Error('load ' + res.status)
      if (!res.body?.getReader) return await res.json()
      const rd = res.body.getReader(), dec = new TextDecoder(); let s = ''
      for (;;) { alive(); const { done, value } = await rd.read(); if (done) break; s += dec.decode(value, { stream: true }) }
      return JSON.parse(s + dec.decode())
    } catch (e) { if (n >= tries) throw Error('load ' + url); await new Promise(r => setTimeout(r, 400 * n)) } finally { clearTimeout(t) }
  }
}
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
