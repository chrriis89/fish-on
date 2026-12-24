// Amazon River fish, tackle, rods and jobs. Same fields as the lake's in species.js.
const F = { h: 1, w: 1, l: 1 }
export const SPECIES = {
  piranha: { ...F, name: 'Red-Bellied Piranha', len: [6, 14], lb: l => .00150 * l ** 3, pull: .85, price: 11, rarity: 1.6, depth: [.6, 5], spots: { pool: 6, lily: 1.2, flooded: 1.6, docks: 1.6, timber: 1, open: .7 }, bio: 'Small, loud and all teeth. Mind your fingers.' },
  peacock: { ...F, name: 'Peacock Bass', len: [11, 34], lb: l => .00068 * l ** 3, pull: 1.05, price: 12, rarity: 1.3, depth: [.6, 5], spots: { timber: 3, docks: 2.6, flooded: 2, sand: 1.4, lily: .8, open: .4 }, bio: 'Hits a surface lure like a dropped brick.', jumps: 1.4 },
  arowana: { ...F, name: 'Silver Arowana', len: [18, 42], lb: l => .00018 * l ** 3, pull: .95, price: 17, rarity: 1, depth: [.4, 2.4], spots: { flooded: 3, lily: 2.6, open: .3 }, bio: 'The water monkey. It leaps clear out to grab bugs off branches.', jumps: 2 },
  tambaqui: { ...F, name: 'Tambaqui', len: [16, 42], lb: l => .00092 * l ** 3, pull: 1.0, price: 11, rarity: 1, depth: [1, 6], spots: { flooded: 3.2, pool: .8, sand: .8, docks: .8, open: .5 }, bio: 'Cracks nuts with teeth like yours. Fruit falls, it comes.' },
  payara: { ...F, name: 'Payara', len: [16, 44], lb: l => .00044 * l ** 3, pull: 1.12, price: 14, rarity: .9, depth: [1.5, 9], spots: { sand: 3.2, timber: 1.4, deep: 1, open: .5 }, bio: 'The vampire fish. Those fangs fit into slots in its own skull.', jumps: 1 },
  redtail: { ...F, name: 'Redtail Catfish', len: [22, 54], lb: l => .00068 * l ** 3, pull: 1.0, price: 9, rarity: .9, depth: [4, 20], spots: { deep: 3, timber: 1.2, sand: .8, open: .5 }, bio: 'Honks when you lift it. Truly.' },
  eel: { ...F, name: 'Electric Eel', len: [34, 92], lb: l => .000062 * l ** 3, pull: .8, price: 18, rarity: .7, depth: [1, 6], spots: { pool: 2, lily: 1, flooded: .8, open: .15 }, bio: 'Six hundred volts. Sully says to let go first.', zap: 1 },
  arapaima: { ...F, name: 'Arapaima', len: [52, 118], lb: l => .00026 * l ** 3, pull: 1.3, price: 9, rarity: .8, depth: [.8, 5], spots: { lily: 3.4, flooded: .5, open: .12 }, bio: 'The river giant. It breathes air, so watch for it to roll.', jumps: 1.2, second: 1 },
  piraiba: { ...F, name: 'Goliath Catfish', len: [58, 138], lb: l => .00018 * l ** 3, pull: 1.25, price: 8, rarity: .8, depth: [9, 27], deep: 1, spots: { deep: 3, open: .2 }, bio: 'The piraíba. Swims the whole river, sea to mountains and back.', second: 1 },
}
export const LEGEND = { sp: 'arapaima', name: 'The River King', len: 140, spot: 'lagoon', pay: 2500, on: ['tetra', 'paddle'] }
export const TACKLE = [
  { id: 'meat', name: 'Beef Strip', kind: 'Live bait', live: 1, pack: 12, price: 8, up: 130, run: 1.6, mode: 'bob', aff: { piranha: 1.7, redtail: 1.1, eel: .9, peacock: .45, payara: .4, piraiba: .4, tambaqui: .2 }, tip: 'One drop in the water and the piranhas come running.' },
  { id: 'fruit', name: 'Palm Fruit', kind: 'Live bait', live: 1, pack: 12, price: 10, up: 90, run: 1.4, mode: 'bob', aff: { tambaqui: 1.9, arowana: .6, piranha: .35, redtail: .45 }, tip: 'Plop it under the trees, just like it fell.' },
  { id: 'tetra', name: 'Live Tetra', kind: 'Live bait', live: 1, pack: 8, price: 18, up: 450, run: 2, mode: 'bob', aff: { peacock: 1.5, payara: 1.5, arowana: 1.3, arapaima: 1.4, piranha: .7, eel: .8, redtail: .6 }, tip: 'Everything with a mouth wants one.' },
  { id: 'chunk', name: 'Piranha Chunk', kind: 'Live bait', live: 1, pack: 6, price: 26, up: 700, min: 6, run: 4, mode: 'bob', aff: { redtail: 1.8, piraiba: 1.9, eel: 1.2, payara: .8, arapaima: .4 }, tip: 'Put a sinker on it and drop it in the deepest hole you can find.' },
  { id: 'prop', name: 'Woodchopper', kind: 'Lure', price: 30, up: 30, run: 0, mode: 'top', aff: { peacock: 1.8, arowana: 1.5, piranha: .5, payara: .5 }, low: 1, tip: 'Rips and splashes across the top. Peacock bass hate it.' },
  { id: 'spoonr', name: 'River Spoon', kind: 'Lure', price: 40, up: 40, run: 2.6, mode: 'swim', aff: { payara: 1.3, peacock: 1.2, piranha: 1, arowana: .8, tambaqui: .2 }, tip: 'Bright, heavy and piranha-proof.' },
  { id: 'jerk', name: 'Red Jerkbait', kind: 'Lure', price: 75, up: 60, min: 2, run: 3.2, mode: 'swim', aff: { payara: 2, peacock: 1.4, arowana: .6, redtail: .4 }, tip: 'Work it fast through moving water for payara.' },
  { id: 'bucktail', name: 'Bucktail Jig', kind: 'Lure', price: 55, up: 160, run: 99, mode: 'bottom', aff: { redtail: 1.2, peacock: 1.2, payara: 1, piranha: .5, piraiba: .5 }, tip: 'Hop it along the bottom of the channel.' },
  { id: 'paddle', name: 'Giant Paddletail', kind: 'Lure', price: 150, up: 700, min: 25, run: 1.8, mode: 'swim', aff: { arapaima: 2.1, payara: .8, redtail: .7, peacock: .6 }, big: 1, tip: 'Swim it slowly past the lilies and hold on.' },
]
export const RODS = [
  { id: 'a1', name: 'Jungle Loaner', price: 0, str: 1, max: 30, reel: 1.15, cast: 26, note: 'Free with the trip. Piranha, peacock bass and small payara.' },
  { id: 'a2', name: 'Canopy Runner', price: 150, str: 1.35, max: 90, reel: 1.3, cast: 31, note: 'For big tambaqui, redtail catfish and trophy payara.' },
  { id: 'a3', name: 'River Giant', price: 450, str: 1.8, max: 260, reel: 1.5, cast: 35, note: 'Built for arapaima and the smaller goliath catfish.' },
  { id: 'a4', name: 'The Anaconda', price: 1300, str: 2.2, max: 800, reel: 1.7, cast: 36, note: 'There is nothing in this river it cannot lift.' },
]
export const JOBS = [
  { t: 'Catch any Amazon fish', n: 1, pay: 30, ok: () => 1 },
  { t: 'Catch 3 piranha', n: 3, pay: 60, ok: c => c.sp === 'piranha' },
  { t: 'Catch a peacock bass', n: 1, pay: 70, ok: c => c.sp === 'peacock' },
  { t: 'Catch a tambaqui in the Flooded Forest', n: 1, pay: 100, ok: c => c.sp === 'tambaqui' && c.spot === 'flooded' },
  { t: 'Catch 2 silver arowana', n: 2, pay: 130, ok: c => c.sp === 'arowana' },
  { t: 'Catch a payara', n: 1, pay: 140, ok: c => c.sp === 'payara' },
  { t: 'Catch a redtail catfish from below 25 ft', n: 1, pay: 200, ok: c => c.sp === 'redtail' && c.down >= 25 },
  { t: 'Catch an electric eel', n: 1, pay: 220, ok: c => c.sp === 'eel' },
  { t: 'Catch a goliath catfish in Catfish Deep', n: 1, pay: 400, ok: c => c.sp === 'piraiba' && c.spot === 'deep' },
  { t: 'Catch an arapaima', n: 1, pay: 500, ok: c => c.sp === 'arapaima' },
  { t: 'Land The River King', n: 1, pay: 2500, ok: c => c.legend },
]
