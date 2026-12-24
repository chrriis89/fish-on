// Fish and tackle data.
export const SPECIES = {
  bluegill: { name: 'Bluegill', len: [5, 10.5], lb: l => .00088 * l ** 3 * 1.25, h: 1.42, w: 1.0, l: 1, pull: .5, price: 5, rarity: 1.5, depth: [.6, 3], spots: { lily: 3, reeds: 2.5, docks: 3, weeds: 1, open: .6 }, bio: 'Pretty, pushy and always hungry. Every angler starts here.' },
  crappie: { name: 'Black Crappie', len: [7, 16], lb: l => .00062 * l ** 3, h: 1.30, w: .85, l: 1, pull: .62, price: 7, rarity: 1.2, depth: [1.2, 5], spots: { timber: 4, docks: 1.6, rock: .3, open: .3 }, bio: 'Paper-thin lips. Reel it gently through the brush.' },
  largemouth: { name: 'Largemouth Bass', len: [10, 24], lb: l => .00058 * l ** 3, h: 1.0, w: 1.12, l: 1, pull: .95, price: 9, rarity: 1.35, depth: [.5, 4], spots: { reeds: 3.2, lily: 3, docks: 2, timber: 2, weeds: 1.3, open: .2 }, bio: 'The reason most people buy a boat.', jumps: 1 },
  smallmouth: { name: 'Smallmouth Bass', len: [9, 21], lb: l => .00056 * l ** 3, h: .95, w: 1.05, l: 1, pull: 1.12, price: 10, rarity: 1, depth: [1.5, 7], spots: { rock: 4, weeds: .6, open: .5 }, bio: 'Pound for pound, the hardest fight in the lake.', jumps: 1.5 },
  walleye: { name: 'Walleye', len: [12, 29], lb: l => .00040 * l ** 3, h: .74, w: .92, l: 1.1, pull: .9, price: 14, rarity: .75, depth: [3, 11], spots: { rock: 1.6, deep: 2, weeds: 1.2, open: .8 }, bio: 'Glass eyes that see best in low light.', low: 1 },
  trout: { name: 'Rainbow Trout', len: [9, 26], lb: l => .00042 * l ** 3, h: .70, w: .85, l: 1.12, pull: 1.05, price: 12, rarity: .9, depth: [2, 10], spots: { deep: 3, open: 1.4, rock: .5 }, bio: 'Cold, clear, open water. Runs like a rocket.', jumps: 1.3, flat: 1 },
  pike: { name: 'Northern Pike', len: [20, 44], lb: l => .00026 * l ** 3, h: .50, w: .66, l: 1.38, pull: 1.45, price: 16, rarity: .6, depth: [1, 6], spots: { weeds: 3, reeds: 1, lily: .7, open: .5 }, bio: 'All teeth and bad temper. Hold on.', flat: 1 },
  catfish: { name: 'Channel Catfish', len: [14, 34], lb: l => .00045 * l ** 3, h: .72, w: 1.32, l: 1.12, pull: 1.35, price: 11, rarity: .7, depth: [4, 14], spots: { deep: 3.4, timber: 1, open: .4 }, bio: 'Lives on the bottom. Hits like a dropped anvil.', flat: 1, whisk: 1 },
}
export const LEGEND = { sp: 'largemouth', name: 'Old Moses', len: 29.5, spot: 'lily' }
// run: how deep the lure works, top: stays on the surface, aff: how much each species likes it
export const TACKLE = [
  { id: 'worm', name: 'Nightcrawler', kind: 'Live bait', live: 1, pack: 12, price: 6, run: 1.3, mode: 'bob', aff: { bluegill: 1.25, crappie: .5, largemouth: .55, smallmouth: .6, trout: .75, catfish: .8, walleye: .6, pike: .1 }, tip: 'Fishes under a bobber. Catches a bit of everything.' },
  { id: 'cricket', name: 'Cricket', kind: 'Live bait', live: 1, pack: 12, price: 7, run: .8, mode: 'bob', aff: { bluegill: 1.6, trout: 1, crappie: .6, smallmouth: .35, largemouth: .2 }, tip: 'Panfish candy. Drop it beside docks and pads.' },
  { id: 'minnow', name: 'Shiner Minnow', kind: 'Live bait', live: 1, pack: 8, price: 10, run: 2.4, mode: 'bob', aff: { crappie: 1.6, walleye: 1.15, pike: .8, smallmouth: .8, largemouth: .85, catfish: .5, trout: .7 }, tip: 'Swims for you. Best around brush and rock.' },
  { id: 'cutbait', name: 'Cut Shad', kind: 'Live bait', live: 1, pack: 6, price: 9, run: 99, mode: 'bottom', aff: { catfish: 1.8, pike: .4, walleye: .25 }, tip: 'Smells awful. Sinks to the bottom, where catfish live.' },
  { id: 'spinner', name: 'Inline Spinner', kind: 'Lure', price: 12, run: 1.4, mode: 'swim', aff: { trout: 1.5, crappie: .9, smallmouth: 1, bluegill: .6, largemouth: .55, pike: .6, walleye: .5 }, tip: 'Flash and thump. Keep it moving.' },
  { id: 'plastic', name: 'Soft Plastic Worm', kind: 'Lure', price: 14, run: 99, mode: 'bottom', aff: { largemouth: 1.45, smallmouth: 1, walleye: .4, catfish: .2 }, tip: 'Drag it slowly through cover. Pause often.' },
  { id: 'jig', name: 'Hair Jig', kind: 'Lure', price: 16, run: 99, mode: 'bottom', aff: { smallmouth: 1.3, walleye: 1.35, crappie: 1.1, largemouth: .9, trout: .4 }, tip: 'Hop it along rock and timber.' },
  { id: 'crank', name: 'Squarebill Crank', kind: 'Lure', price: 22, run: 2, mode: 'swim', aff: { largemouth: 1.2, smallmouth: 1.35, walleye: .8, pike: .8, crappie: .3 }, tip: 'Dives to six feet and wobbles. Bounce it off cover.' },
  { id: 'popper', name: 'Topwater Popper', kind: 'Lure', price: 26, run: 0, mode: 'top', aff: { largemouth: 1.35, smallmouth: 1.35, pike: .7, bluegill: .15 }, low: 1, tip: 'Surface strikes. Deadly at dawn and dusk.' },
  { id: 'frog', name: 'Hollow Frog', kind: 'Lure', price: 28, run: 0, mode: 'top', aff: { largemouth: 1.75, pike: .8 }, tip: 'Slides over pads and reeds without snagging.' },
  { id: 'spoon', name: 'Casting Spoon', kind: 'Lure', price: 24, run: 4, mode: 'swim', aff: { trout: 1.4, pike: 1.35, walleye: .8, smallmouth: .5 }, tip: 'Casts a mile and flutters deep.' },
  { id: 'deep', name: 'Deep Diver', kind: 'Lure', price: 34, run: 5.5, mode: 'swim', aff: { walleye: 1.6, smallmouth: 1, pike: .9, trout: .8, largemouth: .5 }, tip: 'Long bill, eighteen feet down. Walleye love it.' },
  { id: 'swimbait', name: 'Jointed Swimbait', kind: 'Lure', price: 58, run: 2.6, mode: 'swim', aff: { pike: 1.7, largemouth: 1.15, walleye: .6 }, big: 1, tip: 'A big meal for a big fish. Few bites, heavy ones.' },
]
export const TK = Object.fromEntries(TACKLE.map(t => [t.id, t]))
export const RODS = [
  { id: 'r1', name: 'Dockside 10', price: 0, str: 1, reel: 1, cast: 24, note: 'Ten-pound line. Honest, bendy, a little tired.' },
  { id: 'r2', name: 'River Runner 17', price: 140, str: 1.35, reel: 1.18, cast: 30, note: 'Stronger line, faster reel, longer casts.' },
  { id: 'r3', name: 'Sully Signature 25', price: 460, str: 1.8, reel: 1.38, cast: 36, note: 'Built by Sully himself. Made for monsters.' },
]
export const UPGRADES = [
  { id: 'engine', name: '225 HP outboard', price: 320, note: 'A third more top speed.' },
  { id: 'polar', name: 'Polarized glasses', price: 90, note: 'Cuts surface glare so you can see deeper.' },
  { id: 'lagoon', paint: 1, name: 'Lagoon paint', price: 60, note: 'Teal flake with a cream stripe.' },
  { id: 'midnight', paint: 1, name: 'Midnight paint', price: 60, note: 'Deep blue flake.' },
  { id: 'forest', paint: 1, name: 'Forest paint', price: 60, note: 'Pine green flake.' },
]
export const JOBS = [
  { t: 'Catch any fish', n: 1, pay: 20, ok: () => 1 },
  { t: 'Catch 3 bluegill', n: 3, pay: 30, ok: c => c.sp === 'bluegill' },
  { t: 'Catch 2 crappie from Old Timber', n: 2, pay: 45, ok: c => c.sp === 'crappie' && c.spot === 'timber' },
  { t: 'Catch a bass on an artificial lure', n: 1, pay: 50, ok: c => /mouth/.test(c.sp) && !c.live },
  { t: 'Catch a smallmouth at Eagle Rock', n: 1, pay: 60, ok: c => c.sp === 'smallmouth' && c.spot === 'eagle' },
  { t: 'Catch a 3 lb trout or bigger', n: 1, pay: 75, ok: c => c.sp === 'trout' && c.lb >= 3 },
  { t: 'Catch a pike from The Hump', n: 1, pay: 90, ok: c => c.sp === 'pike' && c.spot === 'hump' },
  { t: 'Catch 2 walleye', n: 2, pay: 110, ok: c => c.sp === 'walleye' },
  { t: 'Catch a 10 lb catfish', n: 1, pay: 130, ok: c => c.sp === 'catfish' && c.lb >= 10 },
  { t: 'Land Old Moses in Lily Cove', n: 1, pay: 500, ok: c => c.legend },
]
