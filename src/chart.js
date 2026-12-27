// Charts of the real places, north up: a detailed one that follows the boat, and one of the whole lake or coast.
import { GEO } from './geo.js'
import { height, cover, real, unreal, X0, Z0 } from './lake.js'
import { SEA } from './place.js'
import { clamp } from './util.js'
const WATER = SEA ? [[206, 244, 232], [142, 226, 220], [82, 196, 208], [38, 146, 184], [24, 104, 158], [15, 74, 128], [10, 50, 100], [7, 34, 76]] : [[199, 232, 222], [139, 205, 203], [84, 168, 178], [44, 124, 145], [23, 84, 109], [13, 56, 80]]
const STEP = SEA ? [3, 8, 18, 45, 180, 500, 900] : [1.5, 4, 8, 14, 22]
const LAND = SEA ? [[96, 128, 74], [196, 186, 132], [140, 176, 96], [176, 170, 158], [242, 228, 186], [150, 130, 108], [204, 188, 138]] : [[112, 146, 92], [178, 186, 126], [150, 186, 104], [168, 166, 158], [240, 225, 184], [146, 134, 116], [160, 170, 110]]
const band = D => { let q = 0; while (q < STEP.length && D > STEP[q]) q++; return q }
function ink(d, k, h, left, up, c) { // colour of one point, from its height and its neighbours to the left and above
  let r, g, b; if (h < 0) { const q = band(-h);[r, g, b] = WATER[q]; if (left < 0 && band(-left) !== q || up < 0 && band(-up) !== q) { r *= .80; g *= .88; b *= .93 } } else { const s = clamp(1 + (h - up) * .05 + (h - left) * .03, .74, 1.22);[r, g, b] = LAND[c] || LAND[1]; r *= s; g *= s; b *= s } if (h >= 0 && (left < 0 || up < 0) || h < 0 && (left >= 0 || up >= 0)) { r *= .62; g *= .62; b *= .60 } d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255 }
// draws a picture a few rows at a time so the game never stops for it
class Sheet {
  constructor(w, h, m, cx, cz) { this.w = w; this.h = h; this.m = m; this.cx = cx; this.cz = cz; this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.c = this.cv.getContext('2d'); this.im = this.c.createImageData(w, h); this.j = 0; this.up = new Float32Array(w).fill(1) }
  x(i) { return this.cx - (i - this.w / 2) * this.m } z(j) { return this.cz - (j - this.h / 2) * this.m }
  run(rows) { const { w, h, im } = this; for (let n = 0; n < rows && this.j < h; n++, this.j++) { let left = 1; const z = this.z(this.j); for (let i = 0; i < w; i++) { const x = this.x(i), v = height(x, z); ink(im.data, (this.j * w + i) * 4, v, left, this.up[i], v >= 0 ? cover(x, z) : 0); left = v; this.up[i] = v } } if (this.j < h) return false; if (this.im) { this.c.putImageData(im, 0, 0); this.im = null; this.works() } return true }
  works() { // buildings and docks
    const { c, m } = this, P = (x, z) => [(this.cx - x) / m + this.w / 2, (this.cz - z) / m + this.h / 2], { bx, bz, bw, bd, ba } = GEO, R = Math.max(this.w, this.h) * m / 2; c.fillStyle = SEA ? '#8a6a55' : '#7a5a4a'
    if (m < 4) for (let i = 0; i < bx.length; i++) { const x = bx[i] / 6 + X0, z = bz[i] / 6 + Z0; if (Math.abs(x - this.cx) > R || Math.abs(z - this.cz) > R) continue; const [a, b] = P(x, z), w = bw[i] / 2 / m, d = bd[i] / 2 / m; c.save(); c.translate(a, b); c.rotate(-ba[i] / 255 * Math.PI); c.fillRect(-w / 2, -d / 2, w, d); c.restore() }
    if (m < 4) { c.strokeStyle = '#6b4a2c'; c.lineWidth = 1.2; c.beginPath(); for (const q of [...(GEO.piers || []), ...(GEO.docks || []).map(([x, z, a, l]) => [x, z, x + Math.sin(a) * (l + 3), z + Math.cos(a) * (l + 3)])]) { if (Math.abs(q[0] - this.cx) > R || Math.abs(q[1] - this.cz) > R) continue; for (let i = 0; i < q.length; i += 2) c[i ? 'lineTo' : 'moveTo'](...P(q[i], q[i + 1])) } c.stroke() }
  }
}
export class Charts {
  constructor(x, z) { this.near = new Sheet(560, 560, 2, x, z); this.near.run(1e9); this.next = null; this.all = SEA ? null : new Sheet(1250, 1000, 6.9, 0, -50) }
  tick(x, z) { const n = this.near; if (!this.next && Math.max(Math.abs(x - n.cx), Math.abs(z - n.cz)) > 260) this.next = new Sheet(560, 560, 2, x, z); if (this.next) { if (this.next.run(14)) { this.near = this.next; this.next = null } } else this.all?.run(3) }
  // the coast at its true proportions, drawn from the soundings
  coast() {
    if (this.sea) return this.sea; const { w, rows, h: H } = GEO.chart, K = 4, cv = document.createElement('canvas'); cv.width = w * K; cv.height = rows * K; const c = cv.getContext('2d'), im = c.createImageData(cv.width, cv.height), at = (u, v) => { const i = clamp(Math.floor(u), 0, w - 2), j = clamp(Math.floor(v), 0, rows - 2), f = clamp(u - i), g = clamp(v - j), k = j * w + i; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + w] * (1 - f) + H[k + w + 1] * f) * g }, up = new Float32Array(cv.width).fill(1)
    for (let j = 0; j < cv.height; j++) { let left = 1; for (let i = 0; i < cv.width; i++) { const v = at(i / K - .5, j / K - .5); ink(im.data, (j * cv.width + i) * 4, v, left, up[i], v > 0 ? 6 : 0); left = v; up[i] = v } } c.putImageData(im, 0, 0); return this.sea = cv
  }
  // what the big map shows: a picture and the way from the water to a point on it (1500 by 1200) and back
  view(whole, boat) {
    if (whole && SEA) { const cv = this.coast(), g = GEO.chart, k = 1500 / g.w, top = (g.rows * k - 1200) * .5; return { cv, sx: 0, sy: top / k * 4, sw: cv.width, sh: 1200 / k * 4, Q: (x, z) => { const [e, n] = real(x, z); return [(e - g.e0) / g.r * k, (g.rows - (n - g.n0) / g.r) * k - top] }, back: (a, b) => unreal(g.e0 + a / k * g.r, g.n0 + (g.rows - (b + top) / k) * g.r), k: 0 } }
    const s = whole ? this.all : this.near; if (whole) s.run(1e9); const k = 1500 / s.w, top = (s.h * k - 1200) / 2; return { cv: s.cv, sx: 0, sy: top / k, sw: s.w, sh: 1200 / k, Q: (x, z) => [((s.cx - x) / s.m + s.w / 2) * k, ((s.cz - z) / s.m + s.h / 2) * k - top], back: (a, b) => [s.cx - (a / k - s.w / 2) * s.m, s.cz - ((b + top) / k - s.h / 2) * s.m], k: k / s.m }
  }
}
