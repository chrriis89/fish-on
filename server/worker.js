// Match server for Fin for a Fin: one Durable Object per match, holding both players' connections, the clock and the catches.
import { DurableObject } from 'cloudflare:workers'
import { score } from '../src/score.js'

// the heaviest each fish grows, so a made-up catch is refused
const MAX = {"lake":{"bluegill":2,"crappie":3,"largemouth":16,"smallmouth":6,"walleye":10,"trout":8,"pike":23,"catfish":19,"laketrout":31,"sturgeon":135},"ocean":{"snapper":21,"cuda":45,"grouper":75,"mahi":54,"tuna":315,"sail":136,"marlin":825,"blacktip":182,"hammer":825,"white":3990,"tile":48,"sword":655,"sixgill":1838,"gsquid":701},"amazon":{"piranha":5,"peacock":28,"arowana":14,"tambaqui":70,"payara":39,"redtail":110,"eel":50,"arapaima":728,"piraiba":483}}
const TIMES = ['dawn', 'day', 'dusk'], ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const COUNTDOWN = 6000, GRACE = 2500, LOADING = 120000, KEEP = 24 * 3600e3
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
    super(ctx, env); this.length = +env.LENGTH || 600000
    ctx.blockConcurrencyWhile(async () => { this.r = (await ctx.storage.get('room')) || null; if (this.r) this.r.host ??= 0 })
  }
  async open(code) {
    if (this.r) return false
    this.r = { code, phase: 'lobby', round: 0, set: { place: 'lake', tod: 'day' }, host: 0, seats: [null, null], fish: [], result: null, used: Date.now() }
    await this.save(); return true
  }
  async save() {
    const r = this.r; await this.ctx.storage.put('room', r)
    await this.ctx.storage.setAlarm(r.phase === 'play' ? r.endAt + GRACE : r.phase === 'loading' ? r.loadBy : r.used + KEEP)
  }
  socks(s) { return this.ctx.getWebSockets().filter(w => { const a = w.deserializeAttachment(); return a && a.s !== undefined && (s === undefined || a.s === s) }) }
  send(w, m) { try { w.send(JSON.stringify(m)) } catch { /* already closed */ } }
  view(s) {
    const r = this.r, on = [0, 1].map(i => this.socks(i).length > 0)
    return { t: 'room', now: Date.now(), you: s, room: { code: r.code, phase: r.phase, round: r.round, set: r.set, host: r.host, startAt: r.startAt, endAt: r.endAt, fish: r.fish, result: r.result, seats: r.seats.map((p, i) => p && { name: p.name, ready: p.ready, loaded: p.loaded, on: on[i] }) } }
  }
  tell() { for (const w of this.socks()) this.send(w, this.view(w.deserializeAttachment().s)) }
  async commit() { this.r.used = Date.now(); await this.save(); this.tell() }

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
    if (s === undefined || !r.seats[s]) return
    const p = r.seats[s]
    if (m.t === 'pos') { // where the boat is: passed straight on, never stored
      if (r.phase === 'play' && Array.isArray(m.p) && m.p.length === 5 && m.p.every(Number.isFinite)) for (const o of this.socks(1 - s)) this.send(o, { t: 'pos', p: m.p })
      return
    }
    if (m.t === 'set' && s === r.host && (r.phase === 'lobby' || r.phase === 'done')) {
      const q = m.set || {}; if (!Object.hasOwn(MAX, q.place) || !TIMES.includes(q.tod)) return
      r.set = { place: q.place, tod: q.tod }; for (const x of r.seats) if (x) x.ready = false // both agree to what they are about to play
      return this.commit()
    }
    if (m.t === 'ready' && (r.phase === 'lobby' || r.phase === 'done')) {
      p.ready = !!m.on; if (r.seats.every(x => x?.ready)) { r.phase = 'loading'; r.round++; r.loadBy = Date.now() + LOADING; r.fish = []; r.result = null; r.startAt = r.endAt = null; for (const x of r.seats) x.ready = x.loaded = false }
      return this.commit()
    }
    if (m.t === 'loaded' && m.round === r.round && (r.phase === 'loading' || r.phase === 'play')) {
      p.loaded = true; if (r.phase === 'loading' && r.seats.every(x => x?.loaded)) { r.phase = 'play'; r.startAt = Date.now() + COUNTDOWN; r.endAt = r.startAt + this.length }
      return this.commit()
    }
    if (m.t === 'fish') {
      const now = Date.now(), top = Object.hasOwn(MAX[r.set.place], m.sp) ? MAX[r.set.place][m.sp] : 0, dup = r.fish.some(f => f.id === m.id), last = r.fish.findLast(f => f.s === s)
      if (r.phase !== 'play' || m.round !== r.round || dup || typeof m.id !== 'string' || m.id.length > 40 || !(m.lb > 0 && m.lb <= top) || !(m.len > 0 && m.len < 1000) || now < r.startAt || r.fish.length >= 400) return this.send(w, this.view(s))
      // a catch is stamped when it was landed, as long as that is believable, so a dropped connection doesn't cost a fish
      const at = Math.min(now, Math.max(r.startAt, last?.at || 0, +m.at || now)); if (at > r.endAt) return this.send(w, this.view(s))
      r.fish.push({ id: m.id, s, sp: m.sp, lb: +(+m.lb).toFixed(2), len: +(+m.len).toFixed(1), at }); r.fish.sort((a, b) => a.at - b.at)
      return this.commit()
    }
    if (m.t === 'leave') {
      if (r.phase === 'play' || r.phase === 'loading') { r.phase = 'done'; r.result = { ...score(r.fish), win: 1 - s, left: s } } else if (r.seats.filter(Boolean).length > 1) { r.seats[s] = null; r.host = 1 - s; r.phase = 'lobby'; r.result = null; r.fish = [] } // whoever stays hosts the next one
      for (const x of r.seats) if (x) x.ready = false
      await this.commit(); return
    }
  }
  async join(w, m) {
    const r = this.r, key = typeof m.key === 'string' && m.key.length >= 16 && m.key.length <= 64 ? m.key : null; if (!key) return
    const name = String(m.name || '').replace(/[^\p{L}\p{N} .'_-]/gu, '').trim().slice(0, 14) || 'Angler'
    let s = r.seats.findIndex(p => p?.key === key)
    if (s < 0) { s = r.phase === 'lobby' ? r.seats.findIndex(p => !p) : -1; if (s < 0) { this.send(w, { t: 'no', why: 'full' }); w.close(4003, 'full'); return } r.seats[s] = { key, name, ready: false, loaded: false } } else r.seats[s].name = name
    for (const o of this.socks(s)) if (o !== w) { this.send(o, { t: 'no', why: 'moved' }); o.serializeAttachment(null); o.close(4001, 'moved') } // same player, opened again
    w.serializeAttachment({ s }); await this.commit()
  }
  async webSocketClose(w, code) { w.serializeAttachment(null); try { w.close(code === 1005 || code === 1006 ? 1000 : code) } catch { /* closed */ } if (this.r) { await this.save(); this.tell() } }
  async webSocketError(w) { w.serializeAttachment(null); if (this.r) this.tell() }
  async alarm() {
    const r = this.r, now = Date.now(); if (!r) return
    if (r.phase === 'play') { if (now < r.endAt + GRACE - 50) return this.save(); r.phase = 'done'; r.result = score(r.fish); r.used = now; await this.save(); this.tell(); return }
    if (r.phase === 'loading') { if (now < r.loadBy - 50) return this.save(); r.phase = 'lobby'; r.used = now; await this.save(); this.tell(); return }
    if (this.socks().length) { r.used = now; return this.save() }
    if (now < r.used + KEEP - 50) return this.save()
    this.r = null; await this.ctx.storage.deleteAll()
  }
}
