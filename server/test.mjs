// Plays whole matches against a local server: npx wrangler dev -c server/wrangler.jsonc --port 8787 --var LENGTH:9000 --var JOIN:4000, then node server/test.mjs
import assert from 'node:assert/strict'
import { score } from '../src/score.js'
const B = process.env.SERVER || 'http://localhost:8787', O = { Origin: 'http://localhost:5173' }, wait = ms => new Promise(r => setTimeout(r, ms))
class P {
  constructor(code, name, key = crypto.randomUUID()) { Object.assign(this, { code, name, key, pos: 0 }); this.w = new WebSocket(B.replace('http', 'ws') + '/play/' + code, { headers: O }); this.w.onopen = () => this.say({ t: 'hi', key, name }); this.w.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'room') { this.r = m.room; this.you = m.you } if (m.t === 'no') this.no = m.why; if (m.t === 'pos') this.pos++; this.from = m.s } }
  say(m) { this.w.send(JSON.stringify(m)) }
  async until(f, ms = 25000) { const t = Date.now(); while (!f(this)) { if (Date.now() - t > ms) throw Error(`${this.name} timed out: ${f} ${JSON.stringify(this.r)}`); await wait(20) } }
}
// scoring
{ const f = (s, lb) => ({ s, lb }); assert.deepEqual(score([]).pts, [0, 0]); assert.equal(score([]).win, null)
  assert.deepEqual(score([f(0, 1), f(1, 5), f(1, 1)]).pts, [1, 2]); assert.deepEqual(score([f(0, 1), f(1, 5)]).pts, [1, 2], 'level numbers go to the heavier bag'); assert.equal(score([f(0, 2), f(1, 2)]).most, null); assert.equal(score([f(0, 2), f(1, 2)]).win, 0); assert.deepEqual(score([f(1, 9)]).pts, [0, 3])
  const w = score([f(0, 1), f(1, 9), f(2, 2), f(2, 2)], 4); assert.deepEqual(w.pts, [1, 1, 1, 0]); assert.equal(w.win, 1, 'level points go to the heavier bag'); assert.deepEqual(w.rank, [1, 2, 0, 3])
  const many = [1, 2, 3, 4, 5, 6].map(v => f(0, v)), g = score([...many, f(1, 21)], 2, 'bag'); assert.deepEqual(g.bag, [20, 21], 'only the best five count'); assert.equal(g.win, 1); assert.equal(g.kept[0].length, 5); assert.equal(score([f(0, 2), f(0, 2), f(1, 3), f(1, 1)], 2, 'bag').win, 1, 'level bags go to the biggest fish'); assert.equal(score([f(0, 2), f(1, 2)], 2, 'bag').win, null); assert.equal(score([], 2, 'bag').win, null) }
assert.equal((await fetch(B + '/new', { method: 'POST', headers: { Origin: 'https://example.com' } })).status, 403)
const code = async () => (await (await fetch(B + '/new', { method: 'POST', headers: O })).json()).code
const nope = new P('ZZZZZ', 'Lost'); await nope.until(p => p.no); assert.equal(nope.no, 'missing')
const fish = (p, id, sp, lb, at) => p.say({ t: 'fish', round: p.r.round, id, sp, lb, len: 20, at }), loaded = (...q) => q.forEach(p => p.say({ t: 'loaded', round: p.r.round }))

async function duel() { // two players, start to finish, then again
  const c = await code(), a = new P(c, 'Ann'); await a.until(p => p.r); a.say({ t: 'start' }); await wait(150); assert.equal(a.r.phase, 'lobby', 'nobody to play yet'); assert.equal(a.r.goAt, null)
  const b = new P(c, 'Bo<b>'); await a.until(p => p.r.seats[1]); assert.equal(a.r.seats[1].name, 'Bob'); assert.ok(a.r.goAt > Date.now(), 'the join clock starts with the second player')
  b.say({ t: 'set', set: { place: 'amazon', tod: 'dawn' } }); b.say({ t: 'start' }); await wait(150); assert.equal(a.r.set.place, 'lake', 'only the host sets the rules'); assert.equal(a.r.phase, 'lobby', 'only the host starts early')
  for (const bad of [{ place: 'constructor' }, { mins: 7 }, { mins: '15' }, { game: 'poker' }]) a.say({ t: 'set', set: bad }); a.say({ t: 'set', set: { place: 'ocean', tod: 'dusk' } }); a.say({ t: 'set', set: { mins: 15 } }); await a.until(p => p.r.set.mins === 15); assert.deepEqual(a.r.set, { game: 'fin', place: 'ocean', mins: 15, tod: 'dusk' }); a.say({ t: 'start' }); await b.until(p => p.r.phase === 'loading')
  const x = new P(c, 'Late'); await x.until(p => p.no); assert.equal(x.no, 'started')
  loaded(a, b); await a.until(p => p.r.phase === 'play'); fish(a, 'early', 'snapper', 5); await wait(a.r.startAt - Date.now() + 100)
  fish(a, 'huge', 'snapper', 9999); fish(a, 'odd', 'bluegill', 1); fish(b, 'b1', 'snapper', 6); await a.until(p => p.r.fish.length); fish(b, 'b1', 'snapper', 6); fish(a, 'a1', 'mahi', 12); fish(a, 'a2', 'snapper', 3); await b.until(p => p.r.fish.length === 3)
  assert.deepEqual(b.r.fish.map(f => f.id), ['b1', 'a1', 'a2']); a.say({ t: 'pos', p: [1, 2, 3, 4, 0] }); await b.until(p => p.pos === 1); assert.equal(b.from, 0)
  b.w.close(); await a.until(p => !p.r.seats[1].on); const b2 = new P(c, 'Bob', b.key); await a.until(p => p.r.seats[1].on); assert.equal(b2.r.fish.length, 3)
  await a.until(p => p.r.phase === 'done'); assert.deepEqual(a.r.result.pts, [2, 1]); assert.equal(a.r.result.win, 0); fish(a, 'late', 'mahi', 12); await wait(200); assert.equal(a.r.fish.length, 3); assert.equal(a.r.goAt, null)
  // rematch, then walking out hands it to the other player
  a.say({ t: 'ready', on: true }); await wait(150); assert.equal(a.r.goAt, null); b2.say({ t: 'ready', on: true }); await a.until(p => p.r.goAt); a.say({ t: 'start' }); await a.until(p => p.r.phase === 'loading' && p.r.round === 2); assert.equal(a.r.fish.length, 0); loaded(a, b2); await a.until(p => p.r.phase === 'play')
  a.say({ t: 'leave' }); await b2.until(p => p.r.phase === 'done'); assert.equal(b2.r.result.win, 1); assert.equal(b2.r.result.left, 0); assert.equal(b2.r.result.names[0], 'Ann'); assert.equal(b2.r.host, 1, 'whoever stays hosts')
}
async function crowd() { // eight at once: the clock starts it by itself
  const c = await code(), q = []; for (let i = 0; i < 8; i++) { q.push(new P(c, i % 2 ? 'Sam' : 'P' + i)); await q[i].until(p => p.r) } const [a] = q; assert.equal(a.r.seats.length, 8); assert.deepEqual([1, 3].map(i => q[7].r.seats[i].name), ['Sam', 'Sam 2'])
  const x = new P(c, 'Ninth'); await x.until(p => p.no); assert.equal(x.no, 'full')
  q[7].w.close(); await a.until(p => !p.r.seats[7].on); const y = new P(c, 'Ninth'); await y.until(p => p.r); assert.equal(y.you, 7, 'an empty chair can be taken'); q[7] = y
  a.say({ t: 'set', set: { game: 'bag' } }); await a.until(p => p.r.phase === 'loading', 6000); loaded(...q.slice(0, 7)); await wait(200); assert.equal(a.r.phase, 'loading', 'waits for the last one'); loaded(q[7]); await a.until(p => p.r.phase === 'play')
  a.say({ t: 'pos', p: [1, 2, 3, 4, 0] }); await q[7].until(p => p.pos === 1); assert.equal(a.pos, 0); await wait(a.r.startAt - Date.now() + 50)
  q.forEach((p, i) => fish(p, 'f' + i, 'bluegill', 1 + i / 10)); await a.until(p => p.r.fish.length === 8)
  // the host walks out: their catch goes, the match goes on, and the next player hosts
  a.say({ t: 'leave' }); await q[1].until(p => p.r.seats[0].left); assert.equal(q[1].r.phase, 'play'); assert.equal(q[1].r.fish.length, 7); assert.equal(q[1].r.host, 1); const back = new P(c, 'P0', a.key); await back.until(p => p.no)
  await q[1].until(p => p.r.phase === 'done'); assert.equal(q[1].r.result.game, 'bag'); assert.equal(q[1].r.result.bag[7], 1.7); assert.equal(q[1].r.result.biggest, 7); assert.equal(q[1].r.result.win, 7); assert.equal(q[1].r.seats[0], null)
  // two want another; someone new joins them; the rest are left looking at the result
  q[1].say({ t: 'ready', on: true }); const z = new P(c, 'New'); await z.until(p => p.r); assert.equal(z.you, 0); await z.until(p => p.r.goAt); q[1].say({ t: 'start' }); await z.until(p => p.r.phase === 'loading'); await q[4].until(p => p.no); assert.equal(q[4].no, 'started'); assert.equal(z.r.seats.filter(Boolean).length, 2)
}
await Promise.all([duel(), crowd()]); console.log('match server: all good'); process.exit(0)
