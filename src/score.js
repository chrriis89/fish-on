// Scoring for the multiplayer tournaments, used by the match server and by the game.
// fin, Fin for a Fin: a point each for first fish, biggest fish and most fish.
// bag, the Traditional Tournament: the way bass tournaments are won. Your five heaviest fish count, and the heaviest five together win.
// fish: [{ s: seat, sp, lb, at }] in the order they were landed. seats: how many places there are at the table.
export const BAG = 5, GAMES = ['fin', 'bag'], MINUTES = [5, 10, 15]
export function score(fish, seats = 2, game = 'fin') {
  const row = v => Array.from({ length: seats }, () => v), n = row(0), lb = row(0), all = n.map((_, s) => s); let big = null
  for (const f of fish) { n[f.s]++; lb[f.s] += f.lb; if (!big || f.lb > big.lb) big = f }
  // whoever is strictly ahead, or nobody
  const top = by => { const q = [...all].sort((a, b) => by(a, b) || a - b); return { q, lead: fish.length && (seats < 2 || by(q[0], q[1]) < 0) ? q[0] : null } }
  const first = fish.length ? fish[0].s : null, biggest = big ? big.s : null
  // each player's five heaviest, heaviest first
  const kept = all.map(s => fish.filter(f => f.s === s).sort((a, b) => b.lb - a.lb).slice(0, BAG)), bag = kept.map(k => +k.reduce((t, f) => t + f.lb, 0).toFixed(2))
  // level on numbers: the heavier total takes the point
  const most = top((a, b) => n[b] - n[a] || lb[b] - lb[a]).lead, pts = row(0); for (const s of [first, biggest, most]) if (s !== null) pts[s]++
  // level at the end: Fin for a Fin goes to the heavier total, the Traditional Tournament to the biggest single fish
  const { q: rank, lead: win } = top(game === 'bag' ? (a, b) => bag[b] - bag[a] || (kept[b][0]?.lb || 0) - (kept[a][0]?.lb || 0) : (a, b) => pts[b] - pts[a] || lb[b] - lb[a])
  return { game, first, biggest, most, big, n, lb, pts, kept, bag, rank, win }
}
