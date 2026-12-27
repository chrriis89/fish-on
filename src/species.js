// Fish and tackle data.
import { SEA, AMZ, BIG } from './place.js'
import * as SEAS from './species_sea.js'
import * as RIVER from './species_amazon.js'
const O = AMZ ? RIVER : SEAS
const LAKE_SPECIES = {
  bluegill: { name: 'Bluegill', len: [5, 10.5], lb: l => .00088 * l ** 3 * 1.25, h: 1.42, w: 1.0, l: 1, pull: .5, price: 5, rarity: 1.5, depth: [.6, 3], spots: { lily: 3, reeds: 2.5, docks: 3, weeds: 1, open: .6 }, bio: 'Pretty, pushy and always hungry. Every angler starts here.' },
  crappie: { name: 'Black Crappie', len: [7, 16], lb: l => .00062 * l ** 3, h: 1.30, w: .85, l: 1, pull: .62, price: 7, rarity: 1.2, depth: [1.2, 5], spots: { timber: 4, docks: 1.6, rock: .3, open: .3 }, bio: 'Paper-thin lips. Reel it gently through the brush.' },
  largemouth: { name: 'Largemouth Bass', len: [10, 24], lb: l => .00058 * l ** 3, h: 1.0, w: 1.12, l: 1, pull: .95, price: 9, rarity: 1.35, depth: [.5, 4], spots: { reeds: 3.2, lily: 3, docks: 2, timber: 2, weeds: 1.3, open: .2 }, bio: 'The reason most people buy a boat.', jumps: 1 },
  smallmouth: { name: 'Smallmouth Bass', len: [9, 21], lb: l => .00056 * l ** 3, h: .95, w: 1.05, l: 1, pull: 1.12, price: 10, rarity: 1, depth: [1.5, 7], spots: { rock: 4, weeds: .6, open: .5 }, bio: 'Pound for pound, the hardest fight in the lake.', jumps: 1.5 },
  walleye: { name: 'Walleye', len: [12, 29], lb: l => .00040 * l ** 3, h: .74, w: .92, l: 1.1, pull: .9, price: 14, rarity: .75, depth: [3, 11], spots: { rock: 1.6, deep: 2, weeds: 1.2, open: .8 }, bio: 'Glass eyes that see best in low light.', low: 1 },
  trout: { name: 'Rainbow Trout', len: [9, 26], lb: l => .00042 * l ** 3, h: .70, w: .85, l: 1.12, pull: 1.05, price: 12, rarity: .9, depth: [2, 10], spots: { deep: 3, open: 1.4, rock: .5 }, bio: 'Cold, clear, open water. Runs like a rocket.', jumps: 1.3, flat: 1 },
  pike: { name: 'Northern Pike', len: [20, 44], lb: l => .00026 * l ** 3, h: .50, w: .66, l: 1.38, pull: 1.45, price: 16, rarity: .6, depth: [1, 6], spots: { weeds: 3, reeds: 1, lily: .7, open: .5 }, bio: 'All teeth and bad temper. Hold on.', flat: 1 },
  catfish: { name: 'Channel Catfish', len: [14, 34], lb: l => .00045 * l ** 3, h: .72, w: 1.32, l: 1.12, pull: 1.35, price: 11, rarity: .7, depth: [4, 14], spots: { deep: 3.4, timber: 1, open: .4 }, bio: 'Lives on the bottom. Hits like a dropped anvil.', flat: 1, whisk: 1 },
  laketrout: { name: 'Lake Trout', len: [16, 40], lb: l => .00046 * l ** 3, h: 1, w: 1, l: 1, pull: .85, price: 14, rarity: 1, depth: [6.5, 30], deep: 1, spots: { deep: 3, open: .7 }, bio: 'Lives in the cold and the dark. You need lead to reach it.' },
  sturgeon: { name: 'Lake Sturgeon', len: [34, 76], lb: l => .00030 * l ** 3, h: 1, w: 1, l: 1, pull: .52, price: 9, rarity: .55, depth: [7.5, 33], deep: 1, spots: { deep: 2, open: .3 }, bio: 'A living fossil in armour. It was here before the lake was.' },
}
export const SPECIES = BIG ? O.SPECIES : LAKE_SPECIES
export const LEGEND = BIG ? O.LEGEND : { sp: 'largemouth', name: 'Old Moses', len: 29.5, spot: 'lily', pay: 250, on: ['frog', 'swimbait'] }
// run: how deep the lure works, top: stays on the surface, aff: how much each species likes it
export const TACKLE = BIG ? O.TACKLE : [
  { id: 'gill', name: 'Live Bluegill', kind: 'Live bait', live: 1, tank: 1, up: 130, run: 2.6, mode: 'bob', aff: { pike: 1.9, largemouth: 1.7, catfish: 1.5, walleye: .8, laketrout: .9, smallmouth: .5, sturgeon: .3 }, tip: 'Straight from your bait tank. Big pike, bass and catfish cannot resist.' },
  { id: 'worm', name: 'Nightcrawler', kind: 'Live bait', live: 1, pack: 12, price: 4, up: 25, run: 1.3, mode: 'bob', aff: { bluegill: 1.25, crappie: .5, largemouth: .55, smallmouth: .6, trout: .75, catfish: .8, walleye: .6, pike: .1, sturgeon: 1.1, laketrout: .4 }, tip: 'Fishes under a bobber. Catches a bit of everything.' },
  { id: 'cricket', name: 'Cricket', kind: 'Live bait', live: 1, pack: 12, price: 4, up: 1.5, run: .8, mode: 'bob', aff: { bluegill: 1.6, trout: 1, crappie: .6, smallmouth: .35, largemouth: .2 }, tip: 'Panfish candy. Drop it beside docks and pads.' },
  { id: 'minnow', name: 'Shiner Minnow', kind: 'Live bait', live: 1, pack: 8, price: 7, up: 20, run: 2.4, mode: 'bob', aff: { crappie: 1.6, walleye: 1.15, pike: .8, smallmouth: .8, largemouth: .85, catfish: .5, trout: .7, laketrout: 1.5 }, tip: 'Swims for you. Best around brush and rock.' },
  { id: 'cutbait', name: 'Cut Shad', kind: 'Live bait', live: 1, pack: 6, price: 8, up: 130, run: 99, mode: 'bottom', aff: { catfish: 1.8, pike: .4, walleye: .25, sturgeon: 1.8, laketrout: .6 }, tip: 'Smells awful. Sinks to the bottom, where catfish live.' },
  { id: 'spinner', name: 'Inline Spinner', kind: 'Lure', price: 10, up: 4, run: 1.4, mode: 'swim', aff: { trout: 1.5, crappie: .9, smallmouth: 1, bluegill: .6, largemouth: .55, pike: .6, walleye: .5 }, tip: 'Flash and thump. Keep it moving.' },
  { id: 'plastic', name: 'Soft Plastic Worm', kind: 'Lure', price: 14, up: 6, run: 99, mode: 'bottom', aff: { largemouth: 1.45, smallmouth: 1, walleye: .4, catfish: .2 }, tip: 'Drag it slowly through cover. Pause often.' },
  { id: 'jig', name: 'Hair Jig', kind: 'Lure', price: 16, up: 7, run: 99, mode: 'bottom', aff: { smallmouth: 1.3, walleye: 1.35, crappie: 1.1, largemouth: .9, trout: .4, laketrout: 1.3 }, tip: 'Hop it along rock and timber.' },
  { id: 'crank', name: 'Squarebill Crank', kind: 'Lure', price: 24, up: 9, run: 2, mode: 'swim', aff: { largemouth: 1.2, smallmouth: 1.35, walleye: .8, pike: .8, crappie: .3 }, tip: 'Dives to six feet and wobbles. Bounce it off cover.' },
  { id: 'popper', name: 'Topwater Popper', kind: 'Lure', price: 28, up: 9, run: 0, mode: 'top', aff: { largemouth: 1.35, smallmouth: 1.35, pike: .7, bluegill: .15 }, low: 1, tip: 'Surface strikes. Deadly at dawn and dusk.' },
  { id: 'frog', name: 'Hollow Frog', kind: 'Lure', price: 36, up: 18, run: 0, mode: 'top', aff: { largemouth: 1.75, pike: .8 }, tip: 'Slides over pads and reeds without snagging.' },
  { id: 'spoon', name: 'Casting Spoon', kind: 'Lure', price: 30, up: 14, run: 4, mode: 'swim', aff: { trout: 1.4, pike: 1.35, walleye: .8, smallmouth: .5, laketrout: 1.6 }, tip: 'Casts a mile and flutters deep.' },
  { id: 'deep', name: 'Deep Diver', kind: 'Lure', price: 45, up: 14, run: 5.5, mode: 'swim', aff: { walleye: 1.6, smallmouth: 1, pike: .9, trout: .8, largemouth: .5 }, tip: 'Long bill, eighteen feet down. Walleye love it.' },
  { id: 'swimbait', name: 'Jointed Swimbait', kind: 'Lure', price: 70, up: 40, run: 2.6, mode: 'swim', aff: { pike: 1.7, largemouth: 1.15, walleye: .6 }, big: 1, tip: 'A big meal for a big fish. Few bites, heavy ones.' },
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
  { id: 'r3', name: 'Sully Signature', price: 160, str: 1.8, max: 30, reel: 1.38, cast: 36, note: 'Built by Sully for monster pike, big catfish and Old Moses.' },
  { id: 'r4', name: 'Deep Water Winch', price: 320, str: 2.5, max: 140, reel: 1.6, cast: 34, note: 'Short, stout and geared low. Lifts sturgeon off the bottom.' },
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
  { id: 'l1', test: 10, name: '10 lb mono', price: 0, up: 15, min: 0, w: .8, c: 0xe8f4f4, note: 'Thin and hard to see. Panfish, bass and trout.' },
  { id: 'l2', test: 40, name: '40 lb mono', price: 25, up: 50, min: 1, w: 1, c: 0xbfe6a0, note: 'For big pike and catfish, and reef fish.' },
  { id: 'l3', test: 100, name: '100 lb braid', price: 80, up: 150, min: 6, w: 1.2, c: 0xf0d050, note: 'Holds sturgeon, grouper, sailfish and redtail catfish.' },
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
  { t: 'Catch a bass on an artificial lure', n: 1, pay: 35, ok: c => /mouth/.test(c.sp) && !c.live },
  { t: 'Catch a smallmouth off the Cowans Ford riprap', n: 1, pay: 45, ok: c => c.sp === 'smallmouth' && c.spot === 'eagle' },
  { t: 'Catch a 3 lb trout or bigger', n: 1, pay: 60, ok: c => c.sp === 'trout' && c.lb >= 3 },
  { t: 'Catch a pike from the Ramsey Creek Hump', n: 1, pay: 75, ok: c => c.sp === 'pike' && c.spot === 'hump' },
  { t: 'Catch 2 walleye', n: 2, pay: 90, ok: c => c.sp === 'walleye' },
  { t: 'Catch a 10 lb catfish', n: 1, pay: 110, ok: c => c.sp === 'catfish' && c.lb >= 10 },
  { t: 'Land Old Moses in Jetton Cove', n: 1, pay: 400, ok: c => c.legend },
  { t: 'Catch a fish from below 25 ft', n: 1, pay: 60, ok: c => c.down >= 25 },
  { t: 'Catch a lake sturgeon', n: 1, pay: 150, ok: c => c.sp === 'sturgeon' },
]
// what a fish is worth: small ones buy bait, big ones buy boats
export const START_CASH = 10, OCEAN_AT = 100, AMAZON_AT = 200, TICKET = 10, TOW = 20
export const worth = (sp, lb) => Math.max(2, Math.round(SPECIES[sp].price * (.4 + Math.pow(lb, .75) * .55)))
