// The live line to the match server. Reconnects by itself, keeps a shared clock, and holds on to catches until the server has them.
const LOCAL = /^(localhost|127\.)/.test(location.hostname)
export const HOME = 'https://chrriis89.github.io/fish-on/', SERVER = LOCAL ? 'http://localhost:8787' : 'https://fish-on-match.mccarthy-chris89.workers.dev'
// other copies of the game, such as the one inside Claude, are not allowed to reach the server
export const ONLINE = LOCAL || location.href.startsWith(HOME.slice(0, -1))
const KEYS = 'fishon.fin.keys', rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
// a private key per match lets the same phone back into its seat after a dropped call or a reload
function keyFor(code) { let k = {}; try { k = JSON.parse(localStorage.getItem(KEYS)) || {} } catch { /* none kept */ } if (!k[code]) { k = { ...Object.fromEntries(Object.entries(k).slice(-4)), [code]: rnd() }; try { localStorage.setItem(KEYS, JSON.stringify(k)) } catch { /* private browsing */ } } return k[code] }
export async function newMatch() {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000)
  try { const r = await fetch(SERVER + '/new', { method: 'POST', signal: c.signal }); if (!r.ok) throw Error('new ' + r.status); return (await r.json()).code } finally { clearTimeout(t) }
}
export class Net {
  constructor(code, name, cb) { Object.assign(this, { code, name, cb }); this.key = keyFor(code); this.off = 0; this.best = 1e9; this.queue = []; this.up = false; this.tries = 0; this.open(); this.beat = setInterval(() => this.pulse(), 5000); this.vis = () => { if (!document.hidden) this.pulse() }; document.addEventListener('visibilitychange', this.vis) }
  open() {
    clearTimeout(this.again); const w = this.w = new WebSocket(`${SERVER.replace('http', 'ws')}/play/${this.code}`); this.heard = Date.now()
    w.onopen = () => { if (w === this.w) { this.say({ t: 'hi', key: this.key, name: this.name }); this.ping() } }
    w.onmessage = e => { if (w !== this.w) return; this.heard = Date.now(); const m = JSON.parse(e.data)
      if (m.t === 'pong') { const rtt = Date.now() - m.c; if (rtt < this.best) { this.best = rtt; this.off = m.now - m.c - rtt / 2 } return }
      if (m.t === 'no') { this.stop(); this.cb.no(m.why); return }
      if (m.t === 'room') { this.up = true; this.tries = 0; if (this.best === 1e9) this.off = m.now - Date.now(); this.room = m.room; this.you = m.you
        this.queue = this.queue.filter(f => f.round === m.room.round && m.room.phase === 'play' && !m.room.fish.some(q => q.id === f.id)); if (!this.synced) { this.synced = true; this.queue.forEach(f => this.say(f)) } this.cb.room(m.room, m.you) } else this.cb[m.t]?.(m) }
    w.onclose = w.onerror = () => { if (w !== this.w || this.dead) return; this.w = null; this.up = this.synced = false; this.cb.down?.(); this.again = setTimeout(() => this.open(), Math.min(5000, 500 * 2 ** this.tries++)) }
  }
  drop() { const w = this.w; if (!w) return; w.onclose?.(); try { w.close() } catch { /* gone */ } }
  ping() { this.say({ t: 'ping', c: Date.now() }) }
  pulse() { if (this.dead || !this.w) return; if (Date.now() - this.heard > 12000) this.drop(); else this.ping() }
  now() { return Date.now() + this.off }
  say(m) { if (this.w?.readyState === 1) this.w.send(JSON.stringify(m)) }
  fish(f) { const m = { t: 'fish', id: rnd().slice(0, 12), round: this.room.round, at: Math.round(this.now()), ...f }; this.queue.push(m); this.say(m); return m }
  stop() { this.dead = true; clearInterval(this.beat); clearTimeout(this.again); document.removeEventListener('visibilitychange', this.vis); const w = this.w; this.w = null; setTimeout(() => { try { w?.close() } catch { /* gone */ } }, 200) }
}
