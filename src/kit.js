// The tackle for a Fin for a Fin match: one box per course, the same for both players. It is built fresh each time,
// so nothing a player has earned or saved comes into the match, and nothing in the match goes back to their own game.
import { TACKLE, WEIGHTS } from './species.js'
import { PLACE } from './place.js'
// The rod suits the course: bass, pike and catfish on the lake; tuna, marlin and hammerheads on the ocean; arapaima on the Amazon.
const BOX = {
  lake: { rod: 'r3', ln: 'l1', lines: ['l1', 'l2'], lure: 'worm' },
  ocean: { rod: 'o3', ln: 'l3', lines: ['l2', 'l3', 'l4'], lure: 'mullet' },
  amazon: { rod: 'a3', ln: 'l2', lines: ['l2', 'l3', 'l4'], lure: 'tetra' },
}
const buyable = TACKLE.filter(t => !t.tank)
export const matchSave = ({ mute, q, finder, seen, paint }) => { // only settings, tips already seen and boat colour come along
  const B = BOX[PLACE]
  return { mute, q, finder, seen: { ...seen }, paint, up: [], cash: 0, lic: 0, rig: null, well: [], book: {}, job: 0, jobN: 0, sharkSeen: 1, pace: 1,
    rods: [B.rod], rod: B.rod, ln: B.ln, lines: B.lines, lure: B.lure, lures: buyable.filter(t => !t.live).map(t => t.id), bait: Object.fromEntries(buyable.filter(t => t.live).map(t => [t.id, 60])), wts: WEIGHTS.map(w => w.id), wt: null }
}
