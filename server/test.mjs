// Plays whole matches against a local server: npx wrangler dev -c server/wrangler.jsonc --port 8787 --var LENGTH:9000, then node server/test.mjs
import assert from 'node:assert/strict'
import { score } from '../src/score.js'
const B = process.env.SERVER || 'http://localhost:8787', O = { Origin: 'http://localhost:5173' }, wait = ms => new Promise(r => setTimeout(r, ms))
class P {
  constructor(code, name, key = crypto.randomUUID()) { Object.assign(this, { code, name, key, pos: 0 }); this.w = new WebSocket(B.replace('http', 'ws') + '/play/' + code, { headers: O }); this.w.onopen = () => this.say({ t: 'hi', key, name }); this.w.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'room') { this.r = m.room; this.you = m.you } if (m.t === 'no') this.no = m.why; if (m.t === 'pos') this.pos++ } }
  say(m) { this.w.send(JSON.stringify(m)) }
  async until(f, ms = 25000) { const t = Date.now(); while (!f(this)) { if (Date.now() - t > ms) throw Error(`${this.name} timed out: ${f} ${JSON.stringify(this.r)}`); await wait(20) } }
}
// scoring
{ const f = (s, lb) => ({ s, lb }); assert.deepEqual(score([]).pts, [0, 0]); assert.equal(score([]).win, null)
  assert.deepEqual(score([f(0, 1), f(1, 5), f(1, 1)]).pts, [1, 2]); assert.deepEqual(score([f(0, 1), f(1, 5)]).pts, [1, 2], 'level numbers go to the heavier bag'); assert.equal(score([f(0, 2), f(1, 2)]).most, null); assert.deepEqual(score([f(1, 9)]).pts, [0, 3]) }
assert.equal((await fetch(B + '/new', { method: 'POST', headers: { Origin: 'https://example.com' } })).status, 403)
const code = async () => (await (await fetch(B + '/new', { method: 'POST', headers: O })).json()).code
const nope = new P('ZZZZZ', 'Lost'); await nope.until(p => p.no); assert.equal(nope.no, 'missing')
const c = await code(), a = new P(c, 'Ann'); await a.until(p => p.r); const b = new P(c, 'Bo<b>'); await a.until(p => p.r.seats[1]); assert.equal(a.r.seats[1].name, 'Bob')
const x = new P(c, 'Third'); await x.until(p => p.no); assert.equal(x.no, 'full')
a.say({ t: 'ready', on: true }); await b.until(p => p.r.seats[0].ready); b.say({ t: 'set', set: { place: 'amazon', tod: 'dawn' } }); await wait(200); assert.equal(a.r.set.place, 'lake', 'only the host sets the rules'); assert.equal(a.r.seats[0].ready, true); a.say({ t: 'set', set: { place: 'ocean', tod: 'dusk' } }); await a.until(p => p.r.set.place === 'ocean'); assert.equal(a.r.seats[0].ready, false, 'a change of rules asks both again')
a.say({ t: 'set', set: { place: 'constructor', tod: 'dusk' } }); a.say({ t: 'ready', on: true }); b.say({ t: 'ready', on: true }); await a.until(p => p.r.phase === 'loading'); assert.equal(a.r.set.place, 'ocean')
a.say({ t: 'loaded', round: 1 }); b.say({ t: 'loaded', round: 1 }); await a.until(p => p.r.phase === 'play')
const fish = (p, id, sp, lb, at) => p.say({ t: 'fish', round: 1, id, sp, lb, len: 20, at })
fish(a, 'early', 'snapper', 5); await wait(a.r.startAt - Date.now() + 100)
fish(a, 'huge', 'snapper', 9999); fish(a, 'odd', 'bluegill', 1); fish(b, 'b1', 'snapper', 6); await a.until(p => p.r.fish.length); fish(b, 'b1', 'snapper', 6); fish(a, 'a1', 'mahi', 12); fish(a, 'a2', 'snapper', 3); await b.until(p => p.r.fish.length === 3)
assert.deepEqual(b.r.fish.map(f => f.id), ['b1', 'a1', 'a2']); a.say({ t: 'pos', p: [1, 2, 3, 4, 0] }); await b.until(p => p.pos === 1)
b.w.close(); await a.until(p => !p.r.seats[1].on); const b2 = new P(c, 'Bob', b.key); await a.until(p => p.r.seats[1].on); assert.equal(b2.r.fish.length, 3)
await a.until(p => p.r.phase === 'done'); assert.deepEqual(a.r.result.pts, [2, 1]); assert.equal(a.r.result.win, 0); fish(a, 'late', 'mahi', 12); await wait(200); assert.equal(a.r.fish.length, 3)
// rematch, then walking out hands it to the other player
a.say({ t: 'ready', on: true }); b2.say({ t: 'ready', on: true }); await a.until(p => p.r.phase === 'loading' && p.r.round === 2); assert.equal(a.r.fish.length, 0); a.say({ t: 'loaded', round: 2 }); b2.say({ t: 'loaded', round: 2 }); await a.until(p => p.r.phase === 'play'); a.say({ t: 'leave' }); await b2.until(p => p.r.phase === 'done'); assert.equal(b2.r.result.win, 1); assert.equal(b2.r.result.left, 0)
b2.say({ t: 'leave' }); await wait(200); a.say({ t: 'set', set: { place: 'amazon', tod: 'dawn' } }); await a.until(p => p.r.set.place === 'amazon' && p.r.host === 0)
console.log('match server: all good'); process.exit(0)
