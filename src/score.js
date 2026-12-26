// Fin for a Fin scoring, used by the match server and by the game: a point each for first fish, biggest fish and most fish.
// fish: [{ s: seat, sp, lb, at }] in the order they were landed. seats: how many places there are at the table.
export function score(fish, seats = 2) {
  const n = Array(seats).fill(0), lb = Array(seats).fill(0), pts = Array(seats).fill(0), all = n.map((_, s) => s); let big = null
  for (const f of fish) { n[f.s]++; lb[f.s] += f.lb; if (!big || f.lb > big.lb) big = f }
  // whoever is strictly ahead, or nobody
  const top = by => { const q = [...all].sort((a, b) => by(a, b) || a - b); return { q, lead: fish.length && (seats < 2 || by(q[0], q[1]) < 0) ? q[0] : null } }
  // level on numbers: the heavier total takes the point
  const first = fish.length ? fish[0].s : null, biggest = big ? big.s : null, most = top((a, b) => n[b] - n[a] || lb[b] - lb[a]).lead
  for (const s of [first, biggest, most]) if (s !== null) pts[s]++
  // level on points, which three players easily are: the heavier total again
  const { q: rank, lead: win } = top((a, b) => pts[b] - pts[a] || lb[b] - lb[a])
  return { first, biggest, most, big, n, lb, pts, rank, win }
}
