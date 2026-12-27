# Fish On!

A 3D fishing game for phones and tablets. It runs in the browser: open the link, turn the phone sideways, tap **Go fishing**.

**[Play it here](https://chrriis89.github.io/fish-on/)**

## Controls

| | Touch | Keyboard |
|---|---|---|
| Drive | Drag the left stick | WASD or arrows |
| Stop and fish | **Fish here** | F |
| Look and aim | Drag the open view | Drag |
| Cast | Hold the reel, let go | Hold C, let go |
| Twitch the lure | **TWITCH** while a fish follows | Space |
| Set the hook | **SWING** when it lights up | Space |
| Reel | Circle your right thumb clockwise | Hold R |
| Fight | Lean the rod pad against the fish; pull it down when the fish jumps | A / D, S |
| Map | Tap the round map | M |

Keep the needle on the balance meter in the gold by reeling at a steady pace. Too fast and the rod snaps, too slow and the fish shakes free.
If fish follow but turn away, the message tells you why: switch lure, change depth, or change speed.

A following fish won't take a lure or bait that just sits there. Give it a twitch, or two or three (each fish wants a different number), and it strikes on the pause after. Leave it still and the fish loses interest and swims off.

On the ocean, a shark may come for your fish once it tires and starts coming in. Reeling at a steady gold pace is too slow to stay ahead of it: wind hard and ride the red to get the fish to the boat first. Sharks won't come right up to the boat.

## Multiplayer tournaments

Live matches between two to eight players, anywhere with an internet connection. Tap **Multiplayer tournaments** on the title screen, pick a type, start a match and send the link (or the five-character code) to your friends.

There are two types, scored in `src/score.js`:

- **Fin for a Fin**: one point each for the first fish, the biggest fish and the most fish. If numbers are level, the heavier total takes the point for most. If players finish level on points, the heavier total wins.
- **Traditional Tournament**: the format real bass tournaments use. Only each player's five heaviest fish count, so a bigger catch replaces the smallest, and the heaviest total wins. If totals are level, the biggest single fish decides. Any species counts, on any course.

How a match runs:

- Whoever starts the match and sends the invite is the host, and picks the type, the length (5, 10 or 15 minutes), the course and the time of day. Everyone else sees the choices live. If the host leaves, the next player takes over.
- Once a second player joins, a one-minute clock runs. Anyone with the code can get in until it ends, then the match starts by itself. The host can tap **Start now** at any time. Every course is open, even ones a player hasn't unlocked.
- Every player gets the same tackle, matched to the course (`src/kit.js`). Nothing earned or saved in a player's own game comes along except boat colour and settings.
- A fish has to be landed before the clock runs out. You see every rival's boat, each in its own colour, on the water and the map, and hear about each catch. Leaving mid-match gives up your catches; the match goes on while two are left.
- Matches pay no money and never touch your own saved game.

The phones talk through a small Cloudflare Worker in `server/`, with one Durable Object per match that keeps the clock and the score. The game reaches it from the public page and from localhost only.

```
npx wrangler dev -c server/wrangler.jsonc --port 8787 --var LENGTH:9000 --var JOIN:4000   # local server with 9 second matches
node server/test.mjs                                                      # plays whole matches against it
npx wrangler deploy -c server/wrangler.jsonc                              # publish the server
```

## Lake, ocean and Amazon

You start with $10 on the lake. Money comes only from catching fish. At first you can only tag and release, which pays a small reward, and catch jobs pay a bonus. Save up $75 for a **commercial fishing license** at Sully's and every catch gets a Keep and sell button that pays about three times as much, in all three places. Sharks and giant sea bass (protected in California) are always tagged and released, for a full research bounty. Speeding in a no-wake zone costs $10 and running aground costs $20.

- The **ocean** opens for good the first time you hold $100.
- The **Amazon River** opens for good once you have caught an ocean fish and hold $200 while on the ocean.

### The real places

**Lake Norman, North Carolina** is true size: a five-mile square of the lower lake around Cornelius, from Playground Island down to Cowans Ford Dam. Shorelines, islands, houses, roads and docks sit where the maps have them, and McGuire Nuclear Station stands by the dam. Sully's is on the beach at Ramsey Creek Park. No open depth survey of the lake exists, so its depths are an estimate built from the old Catawba River channel. Where maps lack private docks, the game adds them in front of the houses.

**Dana Point, California** starts at Dana Wharf inside Dana Point Harbor and runs out to Catalina and San Clemente Island. The harbor, Avalon and Pyramid Cove are true size. The open sea between them is drawn in to about a fourteenth of its length so a crossing takes minutes, but every depth is the real one for that spot. Named waters are real too: 14 Mile Bank, the Slide, Farnsworth Bank, the Catalina Escarpment, the Santa Catalina Basin, the San Pedro Basin, the San Diego Trough, and Crespi, Emery and Thirtymile. Sully's has two shops here, on Dana Wharf and in Avalon.

Both are drawn with north up on the map. Tap a gold ring and **Run there now** to skip the drive. Buildings are the real footprints with simplified fronts. The fish are ones that live in each place, sized and placed to suit the game.

Open the map and tap **Head to the bait shop** to go straight to Sully's without driving there. With two shops, it takes you to the nearer one unless you tap the other first.

### Live bait and the bait tank
The tank on the back deck holds 12 fish you caught yourself, and they swim in it while you drive.

- **Ocean:** the commercial license comes with a **sabiki rig**. Tap **Sabiki rig** to swap it for your rod, cast, let it sink, and tap **JIG**. Up to six mackerel hook themselves one by one; reel up when you have enough, before they shake loose. Tap **Rod and reel** to go back to big game.
- **Lake:** any bluegill you land can go in the tank instead of being sold or released. No license needed.
- Live mackerel and live bluegill are then in the tackle box. They can't be bought.

Each place has its own bait, lures, rods and jobs; cash, the license, line, sinkers, boat upgrades and the fish book are shared. The place is picked at load time in `src/place.js`, so only that place is built.

## Where fish bite

Fish bite anywhere that is at least 3 ft deep. The gold rings are simply the best spots. Any sinker, chosen at the top of the tackle box, takes your bait all the way to the bottom: 1 oz is free and slow, 8 oz is quick to 100 ft, and the 3 lb lead drops like a stone. Some fish, such as blue catfish, vermilion rockfish, sablefish, swordfish and sixgill sharks, live only down deep. **Giant squid** live in the Santa Catalina Basin, about 3,900 ft down between the two islands. The 3 lb lead gets there in half a minute.

### Who lives where

- **Lake Norman:** bluegill, black crappie, white and yellow perch, largemouth and spotted bass, hybrid striped bass, channel, blue and flathead catfish, longnose gar.
- **Dana Point to San Clemente Island:** calico bass, California sheephead, California halibut, Pacific barracuda, yellowtail, white seabass, giant sea bass, dorado, yellowfin and bluefin tuna, striped marlin, swordfish, vermilion rockfish, sablefish, mackerel, leopard, mako, smooth hammerhead, great white and sixgill sharks, and giant squid.

A new species also has to be added to the weight list in `server/worker.js`, or tournaments won't count it.

## Line

Line comes in 10, 40, 100, 300 and 900 lb test and is changed in the tackle box. A fish much heavier than your line, or your rod, will snap it. Small fish are put off by heavy line, so lighter is better for them.

## Run it

```
npm install
npx vite          # development
npx vite build    # writes dist/, which can be hosted anywhere as static files
```

`tools/play.mjs` drives the game headlessly and takes screenshots; set `PLACE=lake`, `ocean` or `amazon`. `tools/bake/` holds the scripts that made the textures, models and map data (`places.py`).

To update the public page, build and push the contents of `dist/` to the `gh-pages` branch.

## Layout

`boot.js` start-up and loading · `geo.js` reads the packed map data · `lake.js` depths, heights and fishing spots · `land.js` terrain tiles, houses and distant trees · `moor.js` docks and moored boats · `landmarks.js` the dam, power station, Casino and beacons · `chart.js` map drawing · `world.js` forest and plants · `jungle.js` Amazon plants · `tropics.js` California kelp, rock and palms · `seafish.js`, `newfish.js`, `localfish.js` modelled fish · `life.js` birds and animals · `water.js` reflections and ripples · `post.js` bloom, sun rays, colour ·
`boat.js` · `structures.js` docks and shop · `fish.js` schools and appetite · `species.js`, `species_sea.js`, `species_amazon.js` fish, lure, rod and job data ·
`fishing.js` cast, bite and fight · `lurecam.js` underwater view · `ui.js` controls, map, sonar, shop · `duel.js` multiplayer tournaments, `net.js` its connection, `kit.js` its tackle, `score.js` its points, `fleet.js` the rivals' boats · `audio.js` sound

## Credits

- Shorelines, buildings, piers and land use: © OpenStreetMap contributors and Overture Maps Foundation (ODbL). The packed map files in `public/data` (`norman.json`, `socal.json`) are available under the same license
- Seafloor: NOAA National Bathymetric Source. Land heights: USGS 3DEP and the 2011 California topobathy lidar. Not for navigation
- Plants, rocks and ground scans: Poly Haven (CC0), by way of the Babylon.js asset library
- Bark: ambientCG (CC0)
- Fish body based on Barramundi Fish, Microsoft, Khronos glTF sample assets (CC0)
- Trees generated with EZ-Tree by Daniel Greenheck (MIT)
- three.js (MIT), including its water normal map
- Fonts: Barlow, Barlow Condensed, Oleo Script Swash Caps (SIL Open Font License)
