// Multiplayer tournaments: live matches for two to eight anglers, as Fin for a Fin or as a Traditional Tournament.
import * as THREE from 'three'
import { Fleet, color } from './fleet.js'
import { SPECIES } from './species.js'
import { MATCH, PLACES, setMatch, clearMatch } from './place.js'
import { PRESETS } from './env.js'
import { swell } from './sea.js'
import { score, BAG, MINUTES } from './score.js'
import { Net, newMatch, HOME, ONLINE } from './net.js'
import { clamp, damp, smooth, wrapPi } from './util.js'
import { sfx, haptic, mute, engine } from './audio.js'
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e } // names come from other players, so everything goes in as text
const btn = (cls, text, f) => { const b = el('button', cls, text); b.onclick = () => { sfx.ui(); f(b) }; return b }
const lbs = v => v >= 100 ? `${Math.round(v).toLocaleString()} lb` : v >= 1 ? `${v.toFixed(1)} lb` : `${Math.max(1, Math.round(v * 16))} oz`
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` }
const mem = { get name() { try { return localStorage.getItem('fishon.name') || '' } catch { return '' } }, set name(v) { try { localStorage.setItem('fishon.name', v) } catch { /* private browsing */ } } }
const WHY = { missing: 'There is no match with that code. Check it, or start a new one.', full: 'Eight anglers are already in that match. Start a new one.', started: 'That match has already started. The same code lets you in once it ends.', moved: 'This match is open in another window on this device.' }
const POINTS = [['first', 'First fish'], ['biggest', 'Biggest fish'], ['most', 'Most fish']]
const GAMES = {
  fin: { name: 'Fin for a Fin', tag: 'first, biggest and most fish', rules: 'One point each for the first fish, the biggest fish and the most fish. Most points wins.', go: 'First fish, biggest fish, most fish.' },
  bag: { name: 'Traditional Tournament', tag: 'heaviest five fish wins', rules: 'Like a real bass tournament. Only your five heaviest fish count, so a bigger catch replaces your smallest. Heaviest total wins.', go: 'Your five heaviest fish count.' },
}
const STATUS = ['', 'fishing', 'fish on!', 'landed one']
const paint = (e, s) => { e.style.setProperty('--c', color(s)); return e }

export class Duel {
  constructor(root, g) { Object.assign(this, g); this.root = root; this.on = !!MATCH; this.live = false; this.over = false; this.t = 0; this.sent = 9; this.pv = []; this.boats = new Map(); if (this.on) this.build() }
  get kind() { return GAMES[(this.on ? MATCH.set : this.room?.set)?.game] || GAMES.fin }
  get bagged() { return this.kind === GAMES.bag }
  name(s) { return this.room?.seats[s]?.name || 'your rival' }
  who(s) { return s === null || s === undefined ? '' : s === this.you ? 'You' : this.name(s) }
  others() { return (this.room?.seats || []).map((p, i) => p && !p.left && i !== this.you ? i : -1).filter(i => i >= 0) } // the seats you are up against
  versus() { const o = this.others(); return o.length === 1 ? this.name(o[0]) : `${o.length} rivals` }

  // ---- before the match: pick a name, share a code, agree the rules
  invited() { return (new URLSearchParams(location.search).get('fin') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) }
  panel(...kids) { this.box?.remove(); const b = this.box = el('div', 'sheet fin'); const x = btn('close', '✕', () => this.quit()); x.setAttribute('aria-label', 'Close'); const h = el('header', '', el('h2', '', this.room ? this.kind.name : 'Multiplayer tournaments'), x), s = el('div', 'scroll'); s.append(...kids); b.append(h, s); for (const k of ['keydown', 'keyup']) b.addEventListener(k, e => e.stopPropagation()); this.root.append(b); return s }
  close() { this.box?.remove(); this.box = null; this.screen = null }
  quit() { if (this.on) return this.exit(); if (this.net) { this.net.say({ t: 'leave' }); this.net.stop(); this.net = null } clearInterval(this.tick); this.room = null; history.replaceState(null, '', location.pathname); this.close() }
  open(msg = '', code = this.invited()) {
    this.screen = 'join'; const name = el('input'), c = el('input', 'code'), note = el('p', 'note', msg)
    Object.assign(name, { value: mem.name, maxLength: 14, placeholder: 'Your name', autocomplete: 'off' }); Object.assign(c, { value: code, maxLength: 5, placeholder: 'Code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false }); name.setAttribute('aria-label', 'Your name'); c.setAttribute('aria-label', 'Match code'); c.oninput = () => { c.value = c.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }
    const ok = () => { const n = name.value.trim(); if (!n) { note.textContent = 'Type your name first, so the others know who they are up against.'; name.focus(); return '' } return mem.name = n }
    const join = () => { if (!ok()) return; if (c.value.length !== 5) { note.textContent = 'The code is five letters and numbers.'; return } this.connect(c.value) }
    const make = async b => { if (!ok()) return; b.disabled = true; note.textContent = 'Setting up your match...'; try { const k = await newMatch(); if (this.screen === 'join') { this.wish = this.game || 'fin'; this.connect(k) } } catch { note.textContent = 'Could not reach the match server. Check your connection and try again.'; b.disabled = false } }
    const games = el('div', 'games', ...Object.entries(GAMES).map(([k, G]) => { const b = btn(k === (this.game || 'fin') ? 'act' : '', G.name, () => { this.game = k; for (const x of games.children) x.classList.toggle('act', x === b) }); b.append(el('span', '', G.rules)); return b }))
    const intro = el('p', 'intro', code ? 'Live fishing against your friends, two to eight anglers. Same water, same tackle, separate boats.' : 'Live, for two to eight anglers. Same water, same tackle, separate boats. Pick a tournament:')
    if (!ONLINE) { const a = btn('pay', 'Open the public game', () => window.open(HOME + (code ? '?fin=' + code : ''), '_blank')); this.panel(intro, games, el('p', 'note', 'Matches run on the public copy of the game. Open it in Safari or Chrome:'), el('p', 'url', HOME.replace('https://', '')), a); return }
    const make1 = btn('pay', code ? 'Start a new match' : 'Start a match', make), join1 = btn('pay', 'Join', join); (code ? make1 : join1).classList.add('alt')
    const j = el('div', 'row', c, join1), m = el('div', 'row', make1)
    this.panel(intro, ...(code ? [] : [games]), el('label', '', 'Your name', name), ...(code ? [el('label', '', 'You have been challenged. Your match code:', j), el('label', '', 'Or start your own:', games, m)] : [el('label', '', 'Challenge your friends:', m), el('label', '', 'Got a code? Join their match:', j)]), note)
  }
  connect(code) {
    this.net?.stop(); this.code = code; this.net = new Net(code, mem.name || 'Angler', {
      room: (r, you) => this.sync(r, you), pos: m => this.rivalAt(m.s, m.p), down: () => { if (this.screen === 'lobby') this.lobby() },
      no: why => { this.net = null; if (this.screen === 'results') { this.missed = true; this.results() } else if (this.on) { this.live = false; this.panel(el('p', 'note', WHY[why] || WHY.missing), btn('pay', 'Back to the game', () => this.exit())) } else { clearInterval(this.tick); this.open(WHY[why] || WHY.missing, why === 'started' ? code : '') } } })
    if (!this.on) { this.screen = 'lobby'; this.panel(el('p', 'note', 'Joining the match...')) }
  }
  sync(r, you) {
    const was = this.room; this.room = r; this.you = you
    if (this.wish) { const game = this.wish; this.wish = null; if (r.host === you && r.set.game !== game) this.net.say({ t: 'set', set: { game } }) }
    if ((r.phase === 'loading' || r.phase === 'play') && !(MATCH && MATCH.code === r.code && MATCH.round === r.round)) { // off to the right water, with match tackle
      if (this.going) return; this.going = true; clearInterval(this.tick); this.panel(el('h1', '', 'Heading out'), el('p', 'note', `${PLACES[r.set.place].full}, ${PRESETS[r.set.tod].label.toLowerCase()}, ${r.set.mins} minutes.`))
      if (setMatch({ code: r.code, round: r.round, set: r.set, seat: you })) setTimeout(() => location.replace(location.pathname + (this.dev ? '?dev=2' : '')), 500); else this.panel(el('p', 'note', 'This browser is blocking storage, which matches need. Turn off private browsing and try again.')); return
    }
    if (this.on && this.ready && MATCH.round === r.round && !r.seats[you].loaded && (r.phase === 'loading' || r.phase === 'play')) this.net.say({ t: 'loaded', round: r.round })
    if (this.on && was && r.round === was.round && r.phase === 'play') this.news(was, r)
    if (this.on && r.phase === 'done' && !this.screen) { this.finish(); this.results() } else if (this.screen === 'results') this.results(); else if (r.phase === 'lobby' || (r.phase === 'done' && this.screen === 'lobby')) { if (this.on) this.halt(); this.lobby() }
    this.bar()
  }
  lobby() {
    this.screen = 'lobby'; const r = this.room; if (!r) return; const top = this.box?.querySelector('.scroll')?.scrollTop || 0, link = `${HOME}?fin=${r.code}`, host = r.host === this.you, up = this.net?.up
    const inn = r.seats.map((p, i) => p?.in ? i : -1).filter(i => i >= 0), here = inn.filter(i => r.seats[i].on).length, hn = r.seats[r.host]?.name || 'The host'
    const seat = i => { const p = r.seats[i]; return paint(el('div', 'seat' + (p.on ? '' : ' off'), el('b', '', p.name + (i === this.you ? ' (you)' : '')), el('span', '', !p.on ? 'Lost connection' : i === r.host ? 'Host' : 'In')), i) }
    const sets = (key, k) => this.room.set[key] !== k && this.net?.say({ t: 'set', set: { [key]: k } })
    const pick = (label, key, opts) => el('div', 'pick', el('b', '', label), el('div', 'opts', ...opts.filter(([k]) => host || r.set[key] === k).map(([k, [a, b]]) => { const x = host ? btn(r.set[key] === k ? 'act' : '', a, () => sets(key, k)) : el('div', 'act', a); x.append(el('span', '', b)); return x })))
    const share = btn('pay' + (inn.length > 1 ? ' alt' : ''), 'Send invite link', async b => { const text = `I challenge you to a Fish On! tournament: ${this.kind.name}, ${r.set.mins} minutes of live fishing. Code ${r.code}`; try { if (navigator.share) { await navigator.share({ title: 'Fish On! tournament', text, url: link }); return } await navigator.clipboard.writeText(link); b.textContent = 'Link copied' } catch (e) { if (e?.name !== 'AbortError') b.replaceWith(el('p', 'url', link)) } })
    const open = inn.length < 8 ? [el('div', 'seat open', el('b', '', inn.length > 1 ? `Room for ${8 - inn.length} more` : 'Waiting for a rival'), el('span', '', 'Send them the link or code'))] : []
    const s = this.panel(el('div', 'top', el('div', 'codebox', el('span', '', 'Match code'), el('b', '', r.code)), share), el('div', 'seats', ...inn.map(seat), ...open),
      pick('Tournament', 'game', Object.entries(GAMES).map(([k, G]) => [k, [G.name, G.tag]])), pick('Length', 'mins', MINUTES.map(m => [m, [`${m} min`, m === 5 ? 'quick' : m === 10 ? 'standard' : 'long']])),
      pick('Course', 'place', Object.entries(PLACES).map(([k, p]) => [k, [p.full, p.fish]])), pick('Time of day', 'tod', Object.entries(PRESETS).map(([k, p]) => [k, [p.label, p.clock]])), el('p', 'same', 'Same tackle for everyone, matched to the course.'),
      el('p', 'note', !up ? 'Connection lost. Reconnecting...' : (host ? 'You are hosting, so these choices are yours. ' : `${hn} is hosting and makes these choices. `) + (r.goAt ? 'Anyone with the code can join until the clock runs out.' : 'Once someone joins, others have one minute to get in.')))
    const count = el('div', 'count'), go = btn('pay go', 'Start now', () => this.net?.say({ t: 'start' })); go.disabled = here < 2 || !up; this.box.append(el('div', 'row end', count, ...(host ? [go] : []))); s.scrollTop = top
    const tick = () => { const left = r.goAt && this.net ? r.goAt - this.net.now() : 0, t = !r.goAt ? 'Waiting for a rival' : left > 0 ? `Starts in ${clock(left)}` : 'Starting...'; if (count.textContent !== t) count.textContent = t }
    clearInterval(this.tick); tick(); this.tick = setInterval(() => this.screen === 'lobby' && this.box?.contains(count) ? tick() : clearInterval(this.tick), 250)
  }

  // ---- the match itself
  build() { // the rivals' boats, the score bar and the start line
    this.root.classList.add('duel'); this.fleet = new Fleet(this.scene, this.over3, this.people); const q = this.q = { a: el('div', 'side'), t: el('b', 'time'), b: el('div', 'side'), f: el('div', 'feed') }; this.el = el('div', '', el('div', 'line', q.a, q.t, q.b), q.f); this.el.id = 'finbar'; this.root.append(this.el)
    this.wait = el('div', 'startline', el('h1', '', this.kind.name), el('p', '', '')); this.root.append(this.wait)
  }
  begin() { this.ready = true; this.boat.frozen = true; this.connect(MATCH.code); try { navigator.wakeLock?.request('screen').catch(() => {}) } catch { /* not offered here */ } }
  halt() { this.live = false; this.boat.frozen = true; this.wait.hidden = true; this.hud.h.hidden = true; engine(0, 0) }
  scores() { const f = this.room?.fish || [], mine = (this.net?.queue || []).filter(q => !f.some(x => x.id === q.id)).map(q => ({ ...q, s: this.you })); return score([...f, ...mine].sort((a, b) => a.at - b.at), Math.max(2, this.room?.seats.length || 0), MATCH.set.game) }
  bar() { // you on the left, the best of the rest on the right
    if (!this.on || !this.room) return; const S = this.scores(), me = this.you, o = this.others(), ri = S.rank.find(s => o.includes(s)), q = this.q, many = o.length > 1; this.root.classList.toggle('many', many)
    const side = (e, s) => { const n = s === undefined ? '' : this.who(s), p = s === undefined ? '' : this.bagged ? S.bag[s] ? lbs(S.bag[s]) : '0 lb' : String(S.pts[s]), t = `${n}|${p}|${s}`; if (e.dataset.t !== t) { e.dataset.t = t; if (s !== undefined && s !== me) paint(e, s); e.replaceChildren(el('span', '', n), el('b', '', p)) } }; side(q.a, me); side(q.b, ri)
    if (this.feedT > 0) return
    const cell = (n, s, x) => { const w = many && s !== null ? [el('b', '', this.who(s))] : [], e = el('span', s === me ? 'me' : s === null ? '' : 'ri', el('i', '', `${n}${x ? ' ' + x : ''}`), ...w); return s === null || s === me ? e : paint(e, s) }
    const k = JSON.stringify([S.first, S.biggest, S.most, S.n, S.big?.lb, S.bag, this.net?.up, o]); if (this.fk === k) return; this.fk = k
    if (this.net && !this.net.up) q.f.replaceChildren(el('span', 'bad', 'Reconnecting. Keep fishing, your catches are saved.')); else q.f.replaceChildren(...(this.bagged ? this.five(S, cell) : [cell('First', S.first), cell('Biggest', S.biggest, S.big ? lbs(S.big.lb) : ''), cell('Most', S.most, !S.big ? '' : many ? S.most === null ? '' : String(S.n[S.most]) : `${S.n[me]}-${S.n[ri] ?? 0}`)]))
  }
  // the Traditional Tournament's second line: how full your bag is, the fish to beat to improve it, and the biggest so far
  five(S, cell) { const k = S.kept[this.you], full = k.length === BAG, own = (a, b) => el('span', '', el('i', '', a + ' '), el('b', 'me', b)); return [own('Your bag', `${k.length} of ${BAG}`), own(full ? 'To beat' : 'Smallest', k.length ? lbs(k.at(-1).lb) : 'none'), cell('Biggest', S.biggest, S.big ? lbs(S.big.lb) : '')] }
  feed(t, s) { this.q.f.replaceChildren(paint(el('span', 'ri', t), s)); this.feedT = 4.5; this.fk = null }
  news(was, r) {
    was.seats.forEach((p, s) => { if (p && !p.left && r.seats[s]?.left && s !== this.you) this.feed(`${p.name} left the match.`, s) }); if (r.fish.length <= was.fish.length) return
    const N = r.seats.length, had = new Set(was.fish.map(f => f.id)), g = MATCH.set.game, a = score(was.fish, N, g), b = score(r.fish, N, g); for (const f of r.fish) if (!had.has(f.id) && f.s !== this.you) { const took = this.bagged ? b.win === f.s && a.win !== f.s ? ' Takes the lead!' : b.big === f ? ' Biggest so far!' : '' : r.fish[0] === f ? ' First fish!' : b.big === f ? ' Biggest so far!' : b.most === f.s && a.most !== f.s ? ' Most fish!' : ''; this.feed(`${this.name(f.s)}: ${lbs(f.lb)} ${SPECIES[f.sp]?.name || 'fish'}.${took}`, f.s); sfx.nibble(); haptic(1) }
  }
  // called by the game when a fish is landed
  caught(c) {
    const S = SPECIES[c.sp], hud = this.hud, before = this.scores(); if (this.live) { this.net.fish({ sp: c.sp, lb: c.lb, len: c.len }); this.bar() } const now = this.scores(), me = this.you
    const five = () => { const a = before.kept[me], b = now.kept[me]; return now.win === me && before.win !== me ? 'You take the lead!' : a.length < BAG ? `In the bag: ${b.length} of ${BAG}` : b.at(-1).lb > a.at(-1).lb || now.bag[me] > before.bag[me] ? `Replaces your ${lbs(a.at(-1).lb)}` : 'Not one of your top five' }
    const st = this.bagged ? five() : !before.big ? 'First fish!' : now.big !== before.big && now.biggest === me && now.big.lb === c.lb ? 'Biggest so far!' : now.most === me && before.most !== me ? 'You lead on numbers!' : ''
    const e = hud.cc = el('div', 'catch', ...(st ? [el('div', 'stamp', st)] : []), el('h1', '', S.name), el('div', 'big', el('div', '', el('b', '', lbs(c.lb)), el('span', '', 'weight')), el('div', '', el('b', '', c.len.toFixed(1) + '″'), el('span', '', 'length'))), el('div', 'btns', btn('keep', 'Back to fishing', () => { e.remove(); this.fishing.hideFish(); hud.refresh() }))); this.root.append(e)
  }
  finish() { // lines out: put everything down where it is
    if (this.over) return; this.over = true; this.live = false; const h = this.hud, F = this.fishing; h.letGo(); h.closeSheet(); h.cc?.remove(); h.cEl?.remove(); this.duty.card?.remove()
    if (F.state === 'caught') F.hideFish(); if (F.state === 'fight') { this.scene.remove(F.mesh); F.sharkGone(); h.jump(false) } if (F.state !== 'off') F.exit(); h.mode = 'title'; h.h.hidden = true; this.boat.v = 0; this.boat.frozen = true; engine(0, 0); sfx.horn(); haptic(3)
    this.wait.hidden = false; this.wait.className = 'startline'; this.wait.replaceChildren(el('h1', '', 'Lines out!'), el('p', '', 'Weighing the catch...')); this.follow(0)
  }
  results() {
    if (this.room.result && !this.missed) this.end = this.room; const r = this.end, R = r?.result; if (!R) return; const first = this.screen !== 'results'; this.screen = 'results'; this.wait.hidden = true; this.el.hidden = true
    const bagged = R.game === 'bag', me = this.you, won = R.win === me, who = s => s === me ? 'You' : R.names[s] || 'Your rival', order = R.rank.filter(s => R.names[s]), rest = order.filter(s => s !== me), two = R.names.filter(Boolean).length === 2, ri = two ? R.names.findIndex((n, s) => n && s !== me) : -1
    if (first) won ? sfx.win() : sfx.lose()
    const head = R.win === null ? 'A dead heat!' : won ? 'You win!' : `${who(R.win)} wins!`, sub = R.left !== undefined ? R.left === me ? 'You left the match.' : two ? `${who(R.left)} left the match.` : 'Everyone else left the match.' : !r.fish.length ? 'Nobody landed a fish.' : won ? `${bagged ? '' : 'A fin for a fin. '}You out-fished ${two ? who(ri) : `${rest.length} rivals`}.` : R.win === null ? bagged ? 'Level on weight.' : 'Level on points.' : bagged ? `Heaviest bag: ${lbs(R.bag[R.win])}.` : 'A fin for a fin. Get them back.'
    const row = ([k, t]) => { const s = R[k], f = k === 'first' ? r.fish[0] : R.big, lv = k === 'most' && s !== null && R.n.some((n, i) => i !== s && n === R.n[s]), d = !r.fish.length ? 'No fish' : k === 'most' ? (two ? `${R.n[me]} to ${R.n[ri]}` : s === null ? 'Level' : `${R.n[s]} fish`) + (lv ? ', heavier bag wins' : '') : `${lbs(f.lb)} ${SPECIES[f.sp]?.name || ''}, ${clock(f.at - r.startAt)} in`, e = el('div', 'res' + (s === me ? ' me' : s === null ? '' : ' ri'), el('span', '', t), el('b', '', s === null ? 'No point' : who(s)), el('small', '', d)); return s === null || s === me ? e : paint(e, s) }
    const five = s => el('div', 'bag', el('b', '', `${who(s)}: best ${R.kept[s].length || BAG} of ${R.n[s]}`), ...r.fish.filter(f => f.s === s).sort((a, b) => b.lb - a.lb).slice(0, 8).map((f, i) => el('p', i < BAG ? '' : 'cut', `${lbs(f.lb)} ${SPECIES[f.sp]?.name || ''}`)))
    const bag = bagged ? five : s => el('div', 'bag', el('b', '', `${who(s)}: ${R.n[s]} fish${R.n[s] ? ', ' + lbs(R.lb[s]) : ''}`), ...r.fish.filter(f => f.s === s).sort((a, b) => b.lb - a.lb).slice(0, 6).map(f => el('p', '', `${lbs(f.lb)} ${SPECIES[f.sp]?.name || ''}`)))
    const top = this.box?.querySelector('.scroll')?.scrollTop || 0, b = this.panel(el('h1', won ? 'won' : '', head), el('p', 'note', sub), two ? el('div', 'tally' + (bagged ? ' lb' : ''), el('span', '', 'You'), el('b', '', bagged ? `${lbs(R.bag[me])} - ${lbs(R.bag[ri])}` : `${R.pts[me]} - ${R.pts[ri]}`), el('span', '', who(ri))) : this.table(R, order, who), el('div', 'ress', ...(bagged ? POINTS.slice(1, 2) : POINTS).map(row)), el('div', 'bags', bag(me), ...(two ? [bag(ri)] : []))); if (!first) b.scrollTop = top
    const now = this.room, away = !this.others().some(s => now.seats[s].on), keen = this.others().filter(s => now.seats[s].in), again = btn('pay', this.missed ? 'The next match left without you' : away ? 'Rematch (nobody else is here)' : keen.length === 1 ? `${this.name(keen[0])} wants a rematch!` : keen.length ? `${keen.length} rivals want a rematch!` : 'Rematch', () => { this.net?.say({ t: 'ready', on: true }); this.lobby() }); again.disabled = !!this.missed
    this.box.append(el('div', 'row end', btn('pay alt', 'Back to my game', () => this.exit()), again))
  }
  table(S, order, who) { return el('div', 'table', ...order.map((s, i) => { const e = el('div', 'tr' + (s === this.you ? ' me' : ''), el('i', '', String(i + 1)), el('b', '', who(s)), el('span', '', S.game === 'bag' ? `${S.n[s]} fish${S.kept[s].length ? ', biggest ' + lbs(S.kept[s][0].lb) : ''}` : `${S.n[s]} fish${S.n[s] ? ', ' + lbs(S.lb[s]) : ''}`), el('b', 'p', S.game === 'bag' ? S.bag[s] ? lbs(S.bag[s]) : '0 lb' : `${S.pts[s]} pt${S.pts[s] === 1 ? '' : 's'}`)); return s === this.you ? e : paint(e, s) })) }
  menu() { // stands in for the pause menu during a match
    const h = this.hud, s = this.save, o = this.others(), S = this.scores(), w = el('div', 'scroll', ...(o.length > 1 ? [this.table(S, S.rank.filter(q => q === this.you || o.includes(q)), q => this.who(q))] : [])), row = (t, b, f) => w.append(el('div', 'set', el('span', '', t), btn('pay', b, f)))
    row('Sound', s.mute ? 'Off' : 'On', b => { s.mute = !s.mute; mute(s.mute); b.textContent = s.mute ? 'Off' : 'On' }); row('Picture quality', h.qName(), b => { h.on.quality(); b.textContent = h.qName() }); row(o.length > 1 ? 'Leave the match. Your catches stop counting.' : `Leave the match. ${this.versus()} takes the win.`, 'Leave', b => { if (b.dataset.sure) return this.exit(); b.dataset.sure = 1; b.textContent = 'Tap again to leave' }); w.append(el('p', 'note', 'The clock keeps running while this is open.')); h.open(this.kind.name, [w])
  }
  exit() { if (this.gone) return; this.gone = true; this.live = false; this.net?.say({ t: 'leave' }); this.net?.stop(); clearMatch(); setTimeout(() => location.replace(location.pathname), 350) }

  // ---- every frame
  update(dt) {
    if (!this.on) return; this.t += dt; const r = this.room, now = this.net?.now(); if (this.feedT > 0 && (this.feedT -= dt) <= 0) this.bar()
    if (!this.over && !this.screen) {
      const p = this.wait.lastChild, h = this.wait.firstChild, set = (a, b) => { if (h.textContent !== a) { h.textContent = a; this.wait.classList.toggle('n', a.length < 2) } if (p.textContent !== b) p.textContent = b }
      if (!r) set(this.kind.name, 'Connecting...'); else if (r.phase === 'loading') set(this.kind.name, `Waiting for ${this.others().length > 1 ? 'everyone' : this.versus()} to reach the water...`)
      else if (r.phase === 'play') {
        const to = r.startAt - now; if (to > 0) { const n = Math.ceil(to / 1000); set(n > 3 ? 'Get ready' : String(n), `You against ${this.versus()}. ${this.kind.go}`); if (n <= 3 && n !== this.beep) { this.beep = n; sfx.tick(); haptic(1) } }
        else if (!this.live && now < r.endAt) { this.live = true; this.wait.hidden = true; this.boat.frozen = false; this.hud.h.hidden = false; this.hud.mode = 'drive'; this.hud.refresh(); this.hud.event('Go fish!'); sfx.horn(); haptic(3); setTimeout(() => this.live && this.hud.coach('drive'), 1600) }
        else if (now >= r.endAt) this.finish()
      }
    }
    const left = r?.startAt ? clamp(r.endAt - Math.max(now, r.startAt), 0, 1e9) : MATCH.set.mins * 60000, t = clock(left); if (this.tt !== t) { this.tt = t; this.q.t.textContent = t; const low = this.live && left <= 60000; this.q.t.classList.toggle('low', low); if (this.live && Math.ceil(left / 1000) === 60) this.hud.toast('One minute left!'); if (low && left <= 10000) sfx.tick(); this.bar() }
    if (this.live) this.report(dt); this.follow(dt)
  }
  report(dt) { // tell the other phones where we are, three times a second while anything changes
    if ((this.sent += dt) < .33) return; const b = this.boat, s = this.fishing.state, st = s === 'fight' ? 2 : s === 'caught' ? 3 : s === 'off' ? 0 : 1, v = [b.pos.x, b.pos.z, wrapPi(b.h), b.v, st].map(x => +x.toFixed(2)); if (this.sent < 4 && v.every((x, i) => Math.abs(x - this.pv[i]) < .02)) return; this.pv = v; this.sent = 0; this.net?.say({ t: 'pos', p: v })
  }
  rivalAt(s, p) {
    const [x, z, h, v, st] = p; let R = this.boats.get(s)
    if (!R) { R = { x, z, h, s, col: color(s), b: this.fleet.boat(s), tag: paint(el('div', 'rtag'), s) }; this.root.prepend(R.tag); this.boats.set(s, R) }
    Object.assign(R, { tx: x, tz: z, th: h, v, st, age: 0 }); if (Math.hypot(R.x - x, R.z - z) > 40) Object.assign(R, { x, z, h })
  }
  follow(dt) {
    for (const [s, R] of this.boats) if (this.over || !this.room?.seats[s] || this.room.seats[s].left) { R.b.free(); R.tag.remove(); this.boats.delete(s) } else this.sail(R, dt)
    const up = []; for (const R of [...this.boats.values()].sort((a, b) => a.d - b.d)) if (!R.tag.hidden) { const w = R.tag.textContent.length * 4 + 10; if (up.some(q => Math.abs(q.x - R.sx) < q.w + w && Math.abs(q.y - R.sy) < 26)) R.tag.hidden = true; else up.push({ x: R.sx, y: R.sy, w }) } // nearest name wins where they would overlap
    this.hud.rivals = [...this.boats.values()]
  }
  sail(R, dt) {
    const b = R.b, cam = this.cam, d = Math.hypot(R.x - cam.position.x, R.z - cam.position.z); b.g.visible = true; b.detail(R.d = d)
    R.age += dt; if (R.age < 1) { R.tx += Math.sin(R.th) * R.v * dt; R.tz += Math.cos(R.th) * R.v * dt } R.x = damp(R.x, R.tx, 5, dt); R.z = damp(R.z, R.tz, 5, dt); R.h += wrapPi(R.th - R.h) * (1 - Math.exp(-5 * dt)); const sp = Math.abs(R.v), w = swell(R.x, R.z), pl = smooth(5, 11, sp)
    b.pos.set(R.x, 0, R.z); b.h = R.h; b.g.position.set(R.x, w.y + pl * .12 + Math.sin(this.t * 1.3 + R.s) * .015, R.z); b.g.rotation.set(w.p(R.h) - smooth(1.5, 5, sp) * .07, R.h, w.r(R.h) + Math.sin(this.t * 1.1 + R.s) * .01, 'YXZ'); b.g.updateMatrixWorld(true); b.glass.position.copy(b.g.position); b.glass.quaternion.copy(b.g.quaternion)
    const V = this.vv ||= new THREE.Vector3(); R.wk = (R.wk || 0) + sp * dt; if (R.wk > .5 && d < 70) { R.wk = 0; const s = clamp(sp / 9); b.local(0, 0, -3, V); this.fx.rip.drop(V.x, V.z, .7, -.05 * s, .05 + .45 * s); if (sp > 3) this.fx.wake(b, sp, pl) }
    V.set(R.x, w.y + 2.5, R.z).project(cam); const show = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1 && d < 220 && this.live && this.fishing.state !== 'caught' && !this.hud.sheet; R.tag.hidden = !show; if (show) { R.sx = (V.x + 1) / 2 * innerWidth; R.sy = (1 - V.y) / 2 * innerHeight; R.tag.style.transform = `translate(${R.sx.toFixed(1)}px,${R.sy.toFixed(1)}px) translate(-50%,-100%)`; const t = this.name(R.s) + (STATUS[R.st] ? ` · ${STATUS[R.st]}` : ''); if (R.tag.textContent !== t) R.tag.textContent = t }
  }
}
