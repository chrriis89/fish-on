// Fin for a Fin scoring, used by the match server and by the game: a point each for first fish, biggest fish and most fish.
// fish: [{ s: seat, sp, lb, at }] in the order they were landed.
export function score(fish) {
  const n = [0, 0], lb = [0, 0]; let big = null
  for (const f of fish) { n[f.s]++; lb[f.s] += f.lb; if (!big || f.lb > big.lb) big = f }
  // level on numbers: the heavier total takes the point
  const first = fish.length ? fish[0].s : null, biggest = big ? big.s : null, d = n[0] - n[1] || lb[0] - lb[1], most = !fish.length || !d ? null : d > 0 ? 0 : 1
  const pts = [0, 0]; for (const s of [first, biggest, most]) if (s !== null) pts[s]++
  return { first, biggest, most, big, n, lb, pts, win: pts[0] === pts[1] ? null : pts[0] > pts[1] ? 0 : 1 }
}
