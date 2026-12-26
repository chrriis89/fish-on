// What each angler carries in a Fin for a Fin match. It is built fresh for the match and never written to the player's own game.
import { TACKLE, RODS, LINES, WEIGHTS } from './species.js'
import { PLACE } from './place.js'
export const TACKLES = { weekend: { name: 'Weekend tackle', note: 'Same mid-size gear for both' }, trophy: { name: 'Trophy tackle', note: 'Same top gear for both, big fish on' }, own: { name: 'Your own', note: 'Whatever each of you has bought' } }
const WEEKEND = {
  lake: { rod: 'r2', ln: 'l1', lines: ['l1', 'l2'], lure: 'worm', lures: ['spinner', 'plastic', 'jig', 'crank', 'popper'], bait: ['worm', 'minnow', 'cutbait'] },
  ocean: { rod: 'o2', ln: 'l2', lines: ['l2', 'l3'], lure: 'shrimp', lures: ['feather', 'vjig', 'gtpop'], bait: ['shrimp', 'mullet', 'squid'] },
  amazon: { rod: 'a2', ln: 'l2', lines: ['l2', 'l3'], lure: 'meat', lures: ['prop', 'spoonr', 'jerk', 'bucktail'], bait: ['meat', 'fruit', 'tetra'] },
}
const ids = a => a.map(t => t.id), stock = a => Object.fromEntries(a.map(id => [id, 60]))
export function matchSave(mine, tackle) {
  const s = { ...mine, cash: 0, lic: 0, rig: null, well: [], book: {}, job: 0, jobN: 0 }, W = WEEKEND[PLACE]
  if (tackle === 'weekend') Object.assign(s, { rods: [W.rod], rod: W.rod, ln: W.ln, lines: W.lines, lure: W.lure, lures: W.lures, bait: stock(W.bait), wts: ids(WEIGHTS), wt: null, up: [] })
  if (tackle === 'trophy') Object.assign(s, { rods: ids(RODS), rod: RODS[RODS.length - 1].id, ln: PLACE === 'lake' ? 'l2' : 'l4', lines: ids(LINES), lure: { lake: 'minnow', ocean: 'mullet', amazon: 'tetra' }[PLACE], lures: ids(TACKLE.filter(t => !t.live)), bait: stock(ids(TACKLE.filter(t => t.live))), wts: ids(WEIGHTS), wt: null, up: ['engine'] })
  return s
}
