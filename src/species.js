// Fish and tackle data.
import { SEA, AMZ, BIG } from './place.js'
import * as SEAS from './species_sea.js'
import * as RIVER from './species_amazon.js'
const O = AMZ ? RIVER : SEAS
const LAKE_SPECIES = {
  bluegill: { name: 'Bluegill', len: [5, 10.5], lb: l => .00088 * l ** 3 * 1.25, h: 1.42, w: 1.0, l: 1, pull: .5, price: 5, rarity: 1.5, depth: [.6, 3], spots: { lily: 3, reeds: 2.5, docks: 3, weeds: 1, open: .6 }, bio: 'Pretty, pushy and always hungry. Every angler starts here.' },
  crappie: { name: 'Black Crappie', len: [7, 16], lb: l => .00062 * l ** 3, h: 1.30, w: .85, l: 1, pull: .62, price: 7, rarity: 1.2, depth: [1.2, 5], spots: { timber: 4, docks: 1.6, rock: .3, open: .3 }, bio: 'Paper-thin lips. Reel it gently through the brush.' },
  largemouth: { name: 'Largemouth Bass', len: [10, 24], lb: l => .00058 * l ** 3, h: 1.0, w: 1.12, l: 1, pull: .95, price: 9, rarity: 1.35, depth: [.5, 4], spots: { reeds: 3.2, lily: 3, docks: 2, timber: 2, weeds: 1.3, open: .2 }, bio: 'The reason most people buy a boat.', jumps: 1 },
  spotbass: { name: 'Spotted Bass', len: [9, 21], lb: l => .00055 * l ** 3, h: .95, w: 1.05, l: 1, pull: 1.12, price: 10, rarity: 1.25, depth: [1.5, 8], spots: { rock: 4, weeds: .8, docks: .8, deep: .4, open: .6 }, bio: 'Rows of spots along the belly. It has taken over the rocky banks here, and it never quits.', jumps: 1.4 },
  whiteperch: { name: 'White Perch', len: [6, 13], lb: l => .00062 * l ** 3, h: 1.04, w: .95, l: 1, pull: .58, price: 6, rarity: 1.1, depth: [2, 9], spots: { weeds: 1.4, rock: .7, deep: 1, open: 1.1 }, bio: 'Travels in schools. Catch one and there are fifty more below.' },
  yperch: { name: 'Yellow Perch', len: [6, 13], lb: l => .00050 * l ** 3, h: .84, w: .9, l: 1.04, pull: .55, price: 7, rarity: .9, depth: [1.5, 8], spots: { weeds: 2, reeds: .7, docks: .5, open: .3 }, bio: 'Gold with dark bars. Small, handsome and good to eat.' },
  hybrid: { name: 'Hybrid Striped Bass', len: [14, 30], lb: l => .00050 * l ** 3, h: .96, w: .98, l: 1.04, pull: 1.35, price: 14, rarity: .95, depth: [2, 10], spots: { deep: 3, weeds: 1.6, rock: .9, open: 1.5 }, bio: 'The Bodie bass, stocked here to chase shad. Pound for pound, the hardest fight in the lake.', low: 1 },
  catfish: { name: 'Channel Catfish', len: [14, 34], lb: l => .00045 * l ** 3, h: .72, w: 1.32, l: 1.12, pull: 1.35, price: 11, rarity: .7, depth: [4, 14], spots: { deep: 3.4, timber: 1, open: .4 }, bio: 'Lives on the bottom. Hits like a dropped anvil.', flat: 1, whisk: 1 },
  flathead: { name: 'Flathead Catfish', len: [22, 50], lb: l => .00050 * l ** 3, h: 1, w: 1, l: 1, pull: .95, price: 10, rarity: .6, depth: [3, 14], spots: { timber: 2, deep: 1.6, rock: .8, open: .2 }, bio: 'Hides in sunken wood all day. It wants its dinner alive.' },
  bluecat: { name: 'Blue Catfish', len: [20, 48], lb: l => .00050 * l ** 3, h: 1, w: 1, l: 1, pull: .82, price: 9, rarity: 1, depth: [8, 33], deep: 1, spots: { deep: 3, open: .7 }, bio: 'The heavyweight of the old river channel. You need lead to reach it.' },
  gar: { name: 'Longnose Gar', len: [26, 54], lb: l => .00015 * l ** 3, h: 1, w: 1, l: 1, pull: 1.25, price: 12, rarity: .55, depth: [.5, 4], spots: { weeds: 2, lily: 1.3, reeds: 1, open: .3 }, bio: 'A living fossil in armour, with a beak full of needles.', jumps: 1 },
}
export const SPECIES = BIG ? O.SPECIES : LAKE_SPECIES
export const LEGEND = BIG ? O.LEGEND : { sp: 'largemouth', name: 'Old Moses', len: 29.5, spot: 'lily', pay: 250, on: ['frog', 'swimbait'] }
// run: how deep the lure works, top: stays on the surface, aff: how much each species likes it
export const TACKLE = BIG ? O.TACKLE : [
  { id: 'gill', name: 'Live Bluegill', kind: 'Live bait', live: 1, tank: 1, up: 130, run: 2.6, mode: 'bob', aff: { flathead: 2, largemouth: 1.7, gar: 1.3, hybrid: 1, catfish: 1.3, bluecat: 1.1, spotbass: .5 }, tip: 'Straight from your bait tank. Flathead catfish and big bass cannot resist.' },
  { id: 'worm', name: 'Nightcrawler', kind: 'Live bait', live: 1, pack: 12, price: 4, up: 25, run: 1.3, mode: 'bob', aff: { bluegill: 1.25, yperch: 1.4, whiteperch: 1.3, crappie: .5, largemouth: .55, spotbass: .6, catfish: .9, bluecat: .6, flathead: .15, hybrid: .2, gar: .1 }, tip: 'Fishes under a bobber. Catches a bit of everything.' },
  { id: 'cricket', name: 'Cricket', kind: 'Live bait', live: 1, pack: 12, price: 4, up: 1.5, run: .8, mode: 'bob', aff: { bluegill: 1.6, yperch: 1, whiteperch: .7, crappie: .6, spotbass: .35, largemouth: .2 }, tip: 'Panfish candy. Drop it beside docks and pads.' },
  { id: 'minnow', name: 'Shiner Minnow', kind: 'Live bait', live: 1, pack: 8, price: 7, up: 20, run: 2.4, mode: 'bob', aff: { crappie: 1.6, hybrid: 1.3, whiteperch: 1.2, yperch: 1.1, spotbass: .9, largemouth: .85, gar: 1.2, catfish: .5, flathead: .6 }, tip: 'Swims for you. Best around brush and rock.' },
  { id: 'cutbait', name: 'Cut Shad', kind: 'Live bait', live: 1, pack: 6, price: 8, up: 130, run: 99, mode: 'bottom', aff: { catfish: 1.8, bluecat: 1.9, flathead: .5, gar: .8, hybrid: .5, whiteperch: .3 }, tip: 'Smells awful. Sinks to the bottom, where catfish live.' },
  { id: 'spinner', name: 'Inline Spinner', kind: 'Lure', price: 10, up: 4, run: 1.4, mode: 'swim', aff: { whiteperch: 1.4, spotbass: 1.1, crappie: .9, yperch: .9, bluegill: .6, largemouth: .55, hybrid: .7, gar: .4 }, tip: 'Flash and thump. Keep it moving.' },
  { id: 'plastic', name: 'Soft Plastic Worm', kind: 'Lure', price: 14, up: 6, run: 99, mode: 'bottom', aff: { largemouth: 1.45, spotbass: 1.3, catfish: .2 }, tip: 'Drag it slowly through cover. Pause often.' },
  { id: 'jig', name: 'Hair Jig', kind: 'Lure', price: 16, up: 7, run: 99, mode: 'bottom', aff: { spotbass: 1.35, crappie: 1.1, whiteperch: 1.1, hybrid: 1, yperch: .9, largemouth: .9, bluecat: .4 }, tip: 'Hop it along rock and timber.' },
  { id: 'crank', name: 'Squarebill Crank', kind: 'Lure', price: 24, up: 9, run: 2, mode: 'swim', aff: { largemouth: 1.2, spotbass: 1.35, hybrid: .9, gar: .5, crappie: .3, flathead: .3 }, tip: 'Dives to six feet and wobbles. Bounce it off cover.' },
  { id: 'popper', name: 'Topwater Popper', kind: 'Lure', price: 28, up: 9, run: 0, mode: 'top', aff: { largemouth: 1.35, spotbass: 1.35, hybrid: 1.1, gar: .4, bluegill: .15 }, low: 1, tip: 'Surface strikes. Deadly at dawn and dusk.' },
  { id: 'frog', name: 'Hollow Frog', kind: 'Lure', price: 36, up: 18, run: 0, mode: 'top', aff: { largemouth: 1.75, gar: .4 }, tip: 'Slides over pads and reeds without snagging.' },
  { id: 'spoon', name: 'Casting Spoon', kind: 'Lure', price: 30, up: 14, run: 4, mode: 'swim', aff: { hybrid: 1.6, whiteperch: 1.1, spotbass: .9, gar: .6, yperch: .5, bluecat: .7 }, tip: 'Casts a mile and flutters like a dying shad. Drop it under a school.' },
  { id: 'deep', name: 'Deep Diver', kind: 'Lure', price: 45, up: 14, run: 5.5, mode: 'swim', aff: { hybrid: 1.6, spotbass: 1.1, largemouth: .6, flathead: .5, whiteperch: .5 }, tip: 'Long bill, eighteen feet down. Hybrid stripers love it.' },
  { id: 'swimbait', name: 'Jointed Swimbait', kind: 'Lure', price: 70, up: 40, run: 2.6, mode: 'swim', aff: { largemouth: 1.4, hybrid: 1.6, flathead: 1.2, gar: .9, spotbass: .4 }, big: 1, tip: 'A big meal for a big fish. Few bites, heavy ones.' },
]
// the sabiki rig catches live bait: it is swapped in for the rod, so it is never tied on like a lure
export const SABIKI = { id: 'sabiki', name: 'Sabiki rig', kind: 'Bait rig', mode: 'sabiki', up: 5, aff: {}, tip: 'Six tiny feathered hooks. Drop it, tap JIG, and bring up mackerel a few at a time.' }
export const TK = Object.fromEntries([...TACKLE, SABIKI].map(t => [t.id, t]))
// live bait you catch yourself goes in the bait tank: which kind swims here, and how many fit
export const BAITS = { mack: 'mackerel', gill: 'bluegill' }, TANKBAIT = TACKLE.find(t => t.tank)?.id || null, TANK = 12
export const SHOP = TACKLE.filter(t => !t.tank)
// max: heaviest fish the line is built for. Anything much bigger will probably break it.
export const RODS = BIG ? O.RODS : [
  { id: 'r1', name: 'Dockside', price: 0, str: 1, max: 5, reel: 1, cast: 24, note: 'Honest, bendy, a little tired. Fine for panfish and small bass.' },
  { id: 'r2', name: 'River Runner', price: 60, str: 1.35, max: 12, reel: 1.18, cast: 30, note: 'Stronger line, faster reel, longer casts. Handles most of the lake.' },
  { id: 'r3', name: 'Sully Signature', price: 160, str: 1.8, max: 30, reel: 1.38, cast: 36, note: 'Built by Sully for big hybrids, flathead catfish and Old Moses.' },
  { id: 'r4', name: 'Deep Water Winch', price: 320, str: 2.5, max: 140, reel: 1.6, cast: 34, note: 'Short, stout and geared low. Lifts blue catfish off the bottom.' },
]
// sinkers: all of them reach the bottom. rate is how fast they fall (m/s), and past max (metres) they slow by a third
export const WEIGHTS = [
  { id: 'w1', name: '1 oz sinker', short: '1 oz', price: 6, max: 10, rate: 2.4, note: 'Sinks to the bottom. Quick to 33 ft, slow after that.' },
  { id: 'w2', name: '8 oz sinker', short: '8 oz', price: 25, max: 30.5, rate: 4.6, note: 'Sinks to the bottom. Quick to 100 ft.' },
  { id: 'w3', name: '3 lb deep-drop lead', short: '3 lb', price: 60, max: 160, rate: 8, note: 'Plummets to the bottom, even the 3,900 ft where the squid live.' },
]
export const WT = Object.fromEntries(WEIGHTS.map(w => [w.id, w]))
// line: up is the heaviest fish it holds, min the smallest that isn't put off by it. Yours in every place, like sinkers.
export const LINES = [
  { id: 'l1', test: 10, name: '10 lb mono', price: 0, up: 15, min: 0, w: .8, c: 0xe8f4f4, note: 'Thin and hard to see. Panfish and bass.' },
  { id: 'l2', test: 40, name: '40 lb mono', price: 25, up: 50, min: 1, w: 1, c: 0xbfe6a0, note: 'For big catfish, yellowtail and kelp bass.' },
  { id: 'l3', test: 100, name: '100 lb braid', price: 80, up: 150, min: 6, w: 1.2, c: 0xf0d050, note: 'Holds white seabass, mako, giant sea bass and redtail catfish.' },
  { id: 'l4', test: 300, name: '300 lb braid', price: 220, up: 520, min: 20, w: 1.5, c: 0xf08a3c, note: 'Tuna, marlin, arapaima and most giant squid.' },
  { id: 'l5', test: 900, name: '900 lb steel cable', price: 550, up: 4200, min: 60, w: 1.9, c: 0xb8c2cc, note: 'Great whites and the biggest giant squid. Nothing breaks it.' },
]
export const LN = Object.fromEntries(LINES.map(l => [l.id, l]))
export const LICENSE = 75, TAG = .35 // what a commercial license costs, and the share of its price a tagged fish pays
export const SHALLOW = .9 // under 3 ft nothing bites
export const UPGRADES = [
  { id: 'engine', name: '225 HP outboard', price: 250, note: 'A third more top speed.' },
  { id: 'polar', name: 'Polarized glasses', price: 50, note: 'Cuts surface glare so you can see deeper.' },
  { id: 'lagoon', paint: 1, name: 'Lagoon paint', price: 40, note: 'Teal flake with a cream stripe.' },
  { id: 'midnight', paint: 1, name: 'Midnight paint', price: 40, note: 'Deep blue flake.' },
  { id: 'forest', paint: 1, name: 'Forest paint', price: 40, note: 'Pine green flake.' },
]
export const JOBS = BIG ? O.JOBS : [
  { t: 'Catch any fish', n: 1, pay: 10, ok: () => 1 },
  { t: 'Catch 3 bluegill', n: 3, pay: 20, ok: c => c.sp === 'bluegill' },
  { t: 'Catch 2 crappie from Lucky Creek Timber', n: 2, pay: 30, ok: c => c.sp === 'crappie' && c.spot === 'timber' },
  { t: 'Catch a bass on an artificial lure', n: 1, pay: 35, ok: c => ['largemouth', 'spotbass'].includes(c.sp) && !c.live },
  { t: 'Catch a spotted bass off the Cowans Ford riprap', n: 1, pay: 45, ok: c => c.sp === 'spotbass' && c.spot === 'eagle' },
  { t: 'Catch a 3 lb hybrid striper or bigger', n: 1, pay: 60, ok: c => c.sp === 'hybrid' && c.lb >= 3 },
  { t: 'Catch a yellow perch from the Ramsey Creek Hump', n: 1, pay: 75, ok: c => c.sp === 'yperch' && c.spot === 'hump' },
  { t: 'Catch 2 white perch', n: 2, pay: 90, ok: c => c.sp === 'whiteperch' },
  { t: 'Catch a 10 lb catfish', n: 1, pay: 110, ok: c => c.sp === 'catfish' && c.lb >= 10 },
  { t: 'Land Old Moses in Jetton Cove', n: 1, pay: 400, ok: c => c.legend },
  { t: 'Catch a fish from below 25 ft', n: 1, pay: 60, ok: c => c.down >= 25 },
  { t: 'Catch a blue catfish from the river channel', n: 1, pay: 150, ok: c => c.sp === 'bluecat' },
]
// what a fish is worth: small ones buy bait, big ones buy boats
export const START_CASH = 10, OCEAN_AT = 100, AMAZON_AT = 200, TICKET = 10, TOW = 20
export const worth = (sp, lb) => Math.max(2, Math.round(SPECIES[sp].price * (.4 + Math.pow(lb, .75) * .55)))
