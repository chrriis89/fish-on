// Ocean fish, tackle, rods and jobs. Same fields as the lake's in species.js.
export const SPECIES = {
  snapper: { name: 'Red Snapper', len: [12, 34], lb: l => .00050 * l ** 3, h: 1.0, w: 1.0, l: 1, pull: .72, price: 10, rarity: 1.5, depth: [1.8, 9], spots: { reef: 3.2, jetty: 2.6, wreck: 2, bank: .5 }, bio: 'The best-tasting fish on the reef, and it knows it.' },
  cuda: { name: 'Great Barracuda', len: [20, 60], lb: l => .00020 * l ** 3, h: 1, w: 1, l: 1, pull: .92, price: 9, rarity: 1, depth: [.6, 5], spots: { reef: 2, jetty: 2, flats: 2.6, wreck: 1.6, open: .3 }, bio: 'Hangs like a log, strikes like a spear.', jumps: .7 },
  grouper: { name: 'Black Grouper', len: [18, 52], lb: l => .00052 * l ** 3, h: 1.04, w: 1.25, l: 1.02, pull: 1.05, price: 10, rarity: .8, depth: [2.5, 14], spots: { wreck: 4, reef: 1.8, bank: 1.6 }, bio: 'One gulp, then straight for the nearest hole.', flat: 0 },
  mahi: { name: 'Mahi-Mahi', len: [20, 62], lb: l => .00022 * l ** 3, h: 1, w: 1, l: 1, pull: 1.0, price: 12, rarity: 1.2, depth: [.5, 4], spots: { weedline: 5, drop: 1.8, open: .5 }, bio: 'Pure gold and blue. Never far from floating weed.', jumps: 1.6 },
  tuna: { name: 'Yellowfin Tuna', len: [26, 84], lb: l => .00052 * l ** 3, h: 1, w: 1, l: 1, pull: 1.3, price: 9, rarity: .9, depth: [1, 7], spots: { drop: 3.4, canyon: 3, open: .3 }, bio: 'All muscle. It will not stop, so neither can you.' },
  sail: { name: 'Sailfish', len: [50, 110], lb: l => .00010 * l ** 3, h: 1, w: 1, l: 1, pull: 1.12, price: 13, rarity: .7, depth: [.6, 4], spots: { drop: 2.6, weedline: 1.6, canyon: .8, open: .25 }, bio: 'Fastest fish in the sea. Keep the line tight when it flies.', jumps: 2.2 },
  marlin: { name: 'Blue Marlin', len: [70, 165], lb: l => .00018 * l ** 3, h: 1, w: 1, l: 1, pull: 1.38, price: 9, rarity: .9, depth: [.8, 6], spots: { canyon: 4, drop: .7 }, bio: 'The one they write books about.', jumps: 1.9, second: 1 },
  blacktip: { name: 'Blacktip Shark', len: [36, 84], lb: l => .00030 * l ** 3, h: 1, w: 1, l: 1, pull: 1.1, price: 8, rarity: .9, depth: [.4, 5], spots: { flats: 2, wreck: 1.6, bank: 1.6, reef: .7, drop: .5 }, bio: 'Spins clean out of the water. Tagged and let go.', jumps: 1.2, shark: 1 },
  hammer: { name: 'Great Hammerhead', len: [78, 165], lb: l => .00018 * l ** 3, h: 1, w: 1, l: 1, pull: 1.32, price: 6.5, rarity: .9, depth: [.4, 7], spots: { bank: 3.4, canyon: .5, wreck: .3 }, bio: 'Wide head, tall fin, long memory. Tagged and let go.', shark: 1, second: 1 },
  white: { name: 'Great White Shark', len: [96, 200], lb: l => .00033 * l ** 3, h: 1, w: 1, l: 1, pull: 1.5, price: 5.5, rarity: .8, depth: [.5, 8], spots: { bank: 2.6 }, bio: 'You are going to need a bigger rod. Tagged and let go.', jumps: .8, shark: 1, second: 1 },
  tile: { name: 'Golden Tilefish', len: [16, 44], lb: l => .00055 * l ** 3, h: 1, w: 1, l: 1, pull: .7, price: 13, rarity: 1.6, depth: [26, 78], deep: 1, spots: { canyon: 2, drop: 1.2, open: .9 }, bio: 'Digs its burrow in the mud, far below the light.' },
  sword: { name: 'Swordfish', len: [66, 150], lb: l => .00019 * l ** 3, h: 1, w: 1, l: 1, pull: 1.3, price: 11, rarity: .8, depth: [30, 80], deep: 1, spots: { canyon: 1.6, drop: .4, open: .35 }, bio: 'Hunts the deep by day. Every captain wants just one.', jumps: .8, second: 1 },
  sixgill: { name: 'Sixgill Shark', len: [90, 186], lb: l => .00028 * l ** 3, h: 1, w: 1, l: 1, pull: 1.15, price: 7, rarity: .6, depth: [32, 150], deep: 1, spots: { canyon: 1, trench: .7, open: .25 }, bio: 'Older than the dinosaurs, and in no hurry. Tagged and let go.', shark: 1, second: 1 },
  gsquid: { name: 'Giant Squid', len: [228, 516], lb: l => .0000050 * l ** 3, h: 1, w: 1, l: 1, pull: 1.4, price: 22, rarity: .8, depth: [62, 150], deep: 1, squid: 1, spots: { trench: 3.4, canyon: .35, open: .05 }, bio: 'Eyes the size of dinner plates. Sailors called it the Kraken.', second: 1 },
}
export const LEGEND = { sp: 'white', name: 'The Duchess', len: 228, spot: 'bank', pay: 3000, on: ['bonito', 'tunahead'] }
export const TACKLE = [
  { id: 'shrimp', name: 'Live Shrimp', kind: 'Live bait', live: 1, pack: 12, price: 6, up: 20, run: 2.4, mode: 'bob', aff: { snapper: 1.5, cuda: .5, grouper: .6, mahi: .5, blacktip: .15, tile: 1 }, tip: 'Everything on the reef eats shrimp.' },
  { id: 'mullet', name: 'Live Mullet', kind: 'Live bait', live: 1, pack: 8, price: 16, up: 130, min: 3, run: 2.6, mode: 'bob', aff: { cuda: 1.4, grouper: 1.3, blacktip: 1.2, sail: 1.1, tuna: .7, mahi: .9, snapper: .4, hammer: .4 }, tip: 'A big swimming meal. Reef, flats and blue water.' },
  { id: 'squid', name: 'Whole Squid', kind: 'Live bait', live: 1, pack: 8, price: 14, up: 420, min: 2, run: 7, mode: 'bob', aff: { grouper: 1.5, snapper: 1.2, tuna: 1, mahi: .8, blacktip: .5, tile: 1.7, sword: 1.7, sixgill: .4, gsquid: 1.1 }, tip: 'Drifts deep, down where grouper and tuna feed.' },
  { id: 'bonito', name: 'Bloody Bonito', kind: 'Live bait', live: 1, pack: 5, price: 30, up: 900, min: 25, run: 3.2, mode: 'bob', aff: { blacktip: 1.5, hammer: 1.9, white: 1.6, grouper: .5, marlin: .2, sixgill: 1.7, sword: .9, gsquid: 1.3 }, tip: 'Smells like dinner from a mile away. Shark bait.' },
  { id: 'tunahead', name: 'Tuna Head', kind: 'Live bait', live: 1, pack: 3, price: 60, up: 4000, min: 120, run: 3.6, mode: 'bob', aff: { white: 1.9, hammer: 1.4, blacktip: .4, sixgill: 1.6, gsquid: .9 }, tip: 'Only something enormous can swallow it.' },
  { id: 'feather', name: 'Feather Jig', kind: 'Lure', price: 15, up: 45, run: 1.4, mode: 'swim', aff: { mahi: 1.5, cuda: .9, tuna: .8, snapper: .5, sail: .25 }, tip: 'Simple, flashy, fast. Mahi love it.' },
  { id: 'vjig', name: 'Slow-Pitch Jig', kind: 'Lure', price: 45, up: 90, run: 14, mode: 'bottom', aff: { grouper: 1.5, snapper: 1.4, tuna: .8, cuda: .4, tile: 1.4, sword: .5 }, tip: 'Drop it to the bottom and work it up.' },
  { id: 'gtpop', name: 'Bluewater Popper', kind: 'Lure', price: 60, up: 160, min: 5, run: 0, mode: 'top', aff: { tuna: 1.4, mahi: 1.2, cuda: 1.2, sail: .6, blacktip: .7 }, low: 1, tip: 'Loud and splashy. Watch for the explosion.' },
  { id: 'plug', name: 'Diving Plug', kind: 'Lure', price: 85, up: 330, min: 6, run: 4.2, mode: 'swim', aff: { tuna: 1.7, grouper: 1.1, cuda: 1, mahi: .8, sail: .5, marlin: .3 }, tip: 'Digs down fourteen feet and shakes. Tuna crusher.' },
  { id: 'sqjig', name: 'Glowing Squid Jig', kind: 'Lure', price: 120, up: 900, min: 40, run: 99, mode: 'bottom', aff: { gsquid: 2.3, sword: .9, sixgill: .3 }, tip: 'Glows in the dark, with a crown of spikes. Drop it down Kraken Trench.' },
  { id: 'skirt', name: 'Marlin Skirt', kind: 'Lure', price: 150, up: 1000, min: 20, run: 1, mode: 'swim', aff: { marlin: 2.2, sail: 1.7, tuna: .8, mahi: .7 }, big: 1, tip: 'The classic billfish lure. Reel it fast.' },
]
export const RODS = [
  { id: 'o1', name: 'Charter Loaner', price: 0, str: 1, max: 40, reel: 1.15, cast: 28, note: 'Free with the trip. Good for reef fish and small mahi.' },
  { id: 'o2', name: 'Reef Runner', price: 120, str: 1.35, max: 130, reel: 1.3, cast: 32, note: 'Heavy enough for big grouper, sailfish and blacktip sharks.' },
  { id: 'o3', name: 'Blue Water 80', price: 400, str: 1.8, max: 500, reel: 1.5, cast: 36, note: 'Two-speed gold reel. Giant tuna, marlin, hammerheads and most giant squid.' },
  { id: 'o4', name: 'The Monster Tamer', price: 1200, str: 2.2, max: 4000, reel: 1.7, cast: 36, note: 'Cable leader, unlimited class. Built for great whites and the biggest squid.' },
]
export const JOBS = [
  { t: 'Catch any ocean fish', n: 1, pay: 25, ok: () => 1 },
  { t: 'Catch 2 red snapper', n: 2, pay: 40, ok: c => c.sp === 'snapper' },
  { t: 'Catch a barracuda', n: 1, pay: 45, ok: c => c.sp === 'cuda' },
  { t: 'Catch 2 mahi at the Weed Line', n: 2, pay: 90, ok: c => c.sp === 'mahi' && c.spot === 'weed' },
  { t: 'Catch a grouper from the wreck', n: 1, pay: 100, ok: c => c.sp === 'grouper' && c.spot === 'wreck' },
  { t: 'Tag a blacktip shark', n: 1, pay: 120, ok: c => c.sp === 'blacktip' },
  { t: 'Catch a 60 lb tuna or bigger', n: 1, pay: 180, ok: c => c.sp === 'tuna' && c.lb >= 60 },
  { t: 'Catch a sailfish', n: 1, pay: 200, ok: c => c.sp === 'sail' },
  { t: 'Tag a hammerhead at Shark Bank', n: 1, pay: 300, ok: c => c.sp === 'hammer' },
  { t: 'Catch a blue marlin', n: 1, pay: 400, ok: c => c.sp === 'marlin' },
  { t: 'Tag a great white shark', n: 1, pay: 600, ok: c => c.sp === 'white' },
  { t: 'Find The Duchess at Shark Bank', n: 1, pay: 2500, ok: c => c.legend },
  { t: 'Catch a golden tilefish with a deep weight', n: 1, pay: 150, ok: c => c.sp === 'tile' },
  { t: 'Catch a swordfish', n: 1, pay: 500, ok: c => c.sp === 'sword' },
  { t: 'Catch a giant squid', n: 1, pay: 800, ok: c => c.sp === 'gsquid' },
]
