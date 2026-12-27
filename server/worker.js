// Match server for the multiplayer tournaments: one Durable Object per match, holding up to eight players' connections, the clock and the catches.
import { DurableObject } from 'cloudflare:workers'
import { score, GAMES, MINUTES } from '../src/score.js'

// the heaviest each fish grows, so a made-up catch is refused. A species that has left the game stays listed, for phones that still have the older version open
const MAX = {"lake":{"bluegill":2,"crappie":3,"largemouth":16,"spotbass":6,"whiteperch":2,"yperch":2,"hybrid":14,"catfish":19,"flathead":64,"bluecat":57,"gar":25,"smallmouth":6,"walleye":10,"trout":8,"pike":23,"laketrout":31,"sturgeon":135},"ocean":{"calico":10,"sheephead":25,"halibut":54,"pcuda":16,"yellowtail":58,"wsb":76,"gsb":507,"mahi":54,"tuna":315,"bluefin":481,"smarlin":223,"leopard":59,"mako":845,"shammer":504,"white":3990,"vermil":15,"sable":24,"sword":655,"sixgill":1838,"gsquid":701,"snapper":21,"cuda":45,"grouper":75,"sail":136,"marlin":825,"blacktip":182,"hammer":825,"tile":48},"amazon":{"piranha":5,"peacock":28,"arowana":14,"tambaqui":70,"payara":39,"redtail":110,"eel":50,"arapaima":728,"piraiba":483}}
const TIMES = ['dawn', 'day', 'dusk'], ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const SEATS = 8, JOIN = 60000, COUNTDOWN = 6000, GRACE = 2500, SLOW = 45000, LOADING = 120000, KEEP = 24 * 3600e3
const HOME = 'https://chrriis89.github.io'
const okOrigin = o => o === HOME || /^http:\/\/localhost(:\d+)?$/.test(o || '')
const cors = o => ({ 'access-control-allow-origin': okOrigin(o) ? o : HOME, 'access-control-allow-methods': 'GET, POST, OPTIONS', vary: 'Origin' })

export default {
  async fetch(req, env) {
    const u = new URL(req.url), o = req.headers.get('Origin'), h = cors(o)
    if (req.method === 'OPTIONS') return new Response(null, { headers: h })
    if (u.pathname === '/') return new Response('Fin for a Fin match server is running.', { headers: h })
    if (!okOrigin(o)) return new Response('Not allowed', { status: 403, headers: h })
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'x' })).success) return new Response('Slow down', { status: 429, headers: h })
    if (u.pathname === '/new' && req.method === 'POST') {
      for (let i = 0; i < 6; i++) { const code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''); if (await env.MATCH.getByName(code).open(code)) return Response.json({ code }, { headers: h }) }
      return new Response('Try again', { status: 503, headers: h })
    }
    const m = u.pathname.match(/^\/play\/([A-Z0-9]{5})$/)
    if (m && req.headers.get('Upgrade') === 'websocket') return env.MATCH.getByName(m[1]).fetch(req)
    return new Response('Not found', { status: 404, headers: h })
  },
}

export class Match extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.short = +env.LENGTH || 0; this.window = +env.JOIN || JOIN
    ctx.blockConcurrencyWhile(async () => { this.r = (await ctx.storage.get('room')) || null; const r = this.r; if (r) { r.host ??= 0; r.set = { mins: 10, game: 'fin', ...r.set }; for (const p of r.seats) if (p) p.in ??= r.phase !== 'done' } })
  }
  async open(code) {
    if (this.r) return false
    this.r = { code, phase: 'lobby', round: 0, set: { game: 'fin', place: 'lake', mins: 10, tod: 'day' }, host: 0, seats: [], goAt: null, fish: [], result: null, used: Date.now() }
    await this.save(); return true
  }
  async save() {
    const r = this.r; await this.ctx.storage.put('room', r)
    await this.ctx.storage.setAlarm(r.phase === 'play' ? r.endAt + GRACE : r.phase === 'loading' ? r.loadBy : r.goAt || r.used + KEEP)
  }
  socks(s) { return this.ctx.getWebSockets().filter(w => { const a = w.deserializeAttachment(); return a && a.s !== undefined && (s === undefined || a.s === s) }) }
  send(w, m) { try { w.send(JSON.stringify(m)) } catch { /* already closed */ } }
  view(s) {
    const r = this.r
    return { t: 'room', now: Date.now(), you: s, room: { code: r.code, phase: r.phase, round: r.round, set: r.set, host: r.host, goAt: r.goAt, startAt: r.startAt, endAt: r.endAt, fish: r.fish, result: r.result, seats: r.seats.map((p, i) => p && { name: p.name, in: p.in, loaded: p.loaded, left: p.left, on: this.on(i) }) } }
  }
  tell() { for (const w of this.socks()) this.send(w, this.view(w.deserializeAttachment().s)) }
  async commit() { this.r.used = Date.now(); this.clock(); await this.save(); this.tell() }
  on(i) { return this.socks(i).length > 0 }
  waiting() { return this.r.phase === 'lobby' || this.r.phase === 'done' }
  // the join window: a minute, from the moment there is somebody to play against
  clock() {
    const r = this.r; if (!this.waiting()) return; const inn = r.seats.map((p, i) => p?.in && i).filter(Number.isInteger)
    if (inn.length < 2) r.goAt = null; else if (!r.goAt && inn.filter(i => this.on(i)).length > 1) r.goAt = Date.now() + this.window
  }
  free(s) { const r = this.r; r.seats[s] = null; this.rehost() }
  rehost() { const r = this.r, ok = p => p && !p.left; if (ok(r.seats[r.host])) return; const s = r.seats.findIndex((p, i) => ok(p) && this.on(i)); r.host = Math.max(0, s < 0 ? r.seats.findIndex(ok) : s) } // the invite's sender hosts; if they go, the next in line does
  start() { // off with everyone who is in
    const r = this.r; if (r.seats.filter((p, i) => p?.in && this.on(i)).length < 2) { r.goAt = null; return false }
    r.seats.forEach((p, i) => { if (!p) return; if (p.in) { p.loaded = false; p.here = this.on(i); return } for (const w of this.socks(i)) { this.send(w, { t: 'no', why: 'started' }); w.serializeAttachment(null); w.close(4005, 'started') } r.seats[i] = null })
    this.rehost(); Object.assign(r, { phase: 'loading', round: r.round + 1, goAt: null, fish: [], result: null, startAt: null, endAt: null }); r.loadBy = Date.now() + SLOW; r.giveUp = Date.now() + LOADING; return true
  }
  // everyone who set out has reached the water, or the slow ones have had long enough and can catch up
  launch(late) {
    const r = this.r, p = r.seats.filter(p => p && !p.left); if (r.phase !== 'loading' || p.filter(x => x.loaded).length < 2 || (!late && p.some(x => x.here && !x.loaded))) return
    r.phase = 'play'; r.startAt = Date.now() + COUNTDOWN; r.endAt = r.startAt + (this.short || r.set.mins * 60000)
  }
  finish(extra) {
    const r = this.r; r.result = { ...score(r.fish, r.seats.length, r.set.game), names: r.seats.map(p => p && p.name), ...extra }; r.phase = 'done'; r.goAt = null
    r.seats.forEach((p, i) => { if (p?.left) r.seats[i] = null; else if (p) p.in = p.loaded = false }); this.rehost()
  }

  async fetch() {
    const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b)
    if (!this.r) { this.send(b, { t: 'no', why: 'missing' }); b.close(4004, 'missing') }
    return new Response(null, { status: 101, webSocket: a })
  }
  async webSocketMessage(w, raw) {
    if (typeof raw !== 'string' || raw.length > 600 || !this.r) return
    let m; try { m = JSON.parse(raw) } catch { return } if (!m || typeof m !== 'object') return
    const r = this.r, me = w.deserializeAttachment(), s = me?.s
    if (m.t === 'ping') return this.send(w, { t: 'pong', c: m.c, now: Date.now() })
    if (m.t === 'hi') return this.join(w, m)
    if (s === undefined || !r.seats[s] || r.seats[s].left) return
    const p = r.seats[s]
    if (m.t === 'pos') { // where the boat is: passed straight on, never stored
      if (r.phase === 'play' && Array.isArray(m.p) && m.p.length === 5 && m.p.every(Number.isFinite)) for (const o of this.socks()) if (o !== w) this.send(o, { t: 'pos', s, p: m.p })
      return
    }
    if (m.t === 'set' && s === r.host && this.waiting()) {
      const { game, place, mins, tod } = { ...r.set, ...m.set }; if (!GAMES.includes(game) || !Object.hasOwn(MAX, place) || !MINUTES.includes(mins) || !TIMES.includes(tod)) return
      r.set = { game, place, mins, tod }
      return this.commit()
    }
    if (m.t === 'ready' && this.waiting()) { p.in = !!m.on; return this.commit() } // in for the next match
    if (m.t === 'start' && s === r.host && this.waiting()) { this.start(); return this.commit() }
    if (m.t === 'loaded' && m.round === r.round && (r.phase === 'loading' || r.phase === 'play')) { p.loaded = true; this.launch(); return this.commit() }
    if (m.t === 'fish') {
      const now = Date.now(), top = Object.hasOwn(MAX[r.set.place], m.sp) ? MAX[r.set.place][m.sp] : 0, dup = r.fish.some(f => f.id === m.id), last = r.fish.findLast(f => f.s === s)
      if (r.phase !== 'play' || m.round !== r.round || dup || typeof m.id !== 'string' || m.id.length > 40 || !(m.lb > 0 && m.lb <= top) || !(m.len > 0 && m.len < 1000) || now < r.startAt || r.fish.length >= 1200) return this.send(w, this.view(s))
      // a catch is stamped when it was landed, as long as that is believable, so a dropped connection doesn't cost a fish
      const at = Math.min(now, Math.max(r.startAt, last?.at || 0, +m.at || now)); if (at > r.endAt) return this.send(w, this.view(s))
      r.fish.push({ id: m.id, s, sp: m.sp, lb: +(+m.lb).toFixed(2), len: +(+m.len).toFixed(1), at }); r.fish.sort((a, b) => a.at - b.at)
      return this.commit()
    }
    if (m.t === 'leave') {
      w.serializeAttachment(null)
      if (this.waiting()) this.free(s)
      else { // walking out mid-match gives up your catches; the last one left wins
        p.left = true; p.key = null; r.fish = r.fish.filter(f => f.s !== s); this.rehost()
        const rest = r.seats.map((x, i) => x && !x.left && i).filter(Number.isInteger); if (rest.length < 2) this.finish({ win: rest[0] ?? null, left: s }); else this.launch()
      }
      return this.commit()
    }
  }
  async join(w, m) {
    const r = this.r, key = typeof m.key === 'string' && m.key.length >= 16 && m.key.length <= 64 ? m.key : null; if (!key) return
    const name = String(m.name || '').replace(/[^\p{L}\p{N} .'_-]/gu, '').trim().slice(0, 14) || 'Angler'
    let s = r.seats.findIndex(p => p?.key === key)
    if (s < 0) {
      const no = why => { this.send(w, { t: 'no', why }); w.close(4003, why) }; if (!this.waiting()) return no('started')
      s = r.seats.findIndex(p => !p); if (s < 0) s = r.seats.length < SEATS ? r.seats.length : r.seats.findIndex((p, i) => i !== r.host && !this.on(i)); if (s < 0) return no('full')
      r.seats[s] = { key, in: true, loaded: false }; if (!r.seats[r.host]) r.host = s
    }
    let n = name; for (let i = 2; r.seats.some((p, j) => p && j !== s && p.name === n); i++) n = `${name.slice(0, 12)} ${i}`; r.seats[s].name = n // two Chrises get told apart
    for (const o of this.socks(s)) if (o !== w) { this.send(o, { t: 'no', why: 'moved' }); o.serializeAttachment(null); o.close(4001, 'moved') } // same player, opened again
    w.serializeAttachment({ s }); await this.commit()
  }
  async webSocketClose(w, code) { w.serializeAttachment(null); try { w.close(code === 1005 || code === 1006 ? 1000 : code) } catch { /* closed */ } if (this.r) { this.clock(); await this.save(); this.tell() } }
  async webSocketError(w) { w.serializeAttachment(null); if (this.r) this.tell() }
  async alarm() {
    const r = this.r, now = Date.now(); if (!r) return
    if (r.phase === 'play') { if (now < r.endAt + GRACE - 50) return this.save(); this.finish(); r.used = now; await this.save(); this.tell(); return }
    if (r.phase === 'loading') { if (now < r.loadBy - 50) return this.save(); this.launch(true); if (r.phase === 'loading') { if (now < r.giveUp - 50) r.loadBy = r.giveUp; else { r.phase = 'lobby'; r.seats = r.seats.map(p => p?.left ? null : p); this.clock() } } r.used = now; await this.save(); this.tell(); return }
    if (r.goAt) { if (now >= r.goAt - 50) this.start(); return this.commit() }
    if (this.socks().length) { r.used = now; return this.save() }
    if (now < r.used + KEEP - 50) return this.save()
    this.r = null; await this.ctx.storage.deleteAll()
  }
}
