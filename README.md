# Fish On!

A 3D lake fishing game for phones and tablets. It runs in the browser: open the link, turn the phone sideways, tap **Go fishing**.

**[Play it here](https://chrriis89.github.io/fish-on/)**

## Controls

| | Touch | Keyboard |
|---|---|---|
| Drive | Drag the left stick | WASD or arrows |
| Stop and fish | **Fish here** | F |
| Look and aim | Drag the open view | Drag |
| Cast | Hold the reel, let go | Hold C, let go |
| Set the hook | **SWING** when it lights up | Space |
| Reel | Circle your right thumb counter-clockwise | Hold R |
| Fight | Lean the rod pad against the fish; pull it down when the fish jumps | A / D, S |
| Map | Tap the round map | M |

Keep the needle on the balance meter in the gold by reeling at a steady pace. Too fast and the rod snaps, too slow and the fish shakes free.
If fish follow but turn away, the message tells you why: switch lure, change depth, or change speed.

## Lake and ocean

You start with $10 on the lake. Money comes only from catching fish: a fish you keep is sold on the spot, a released fish pays a smaller tag reward, and catch jobs pay a bonus. Speeding in a no-wake zone costs $10 and running aground costs $20. The ocean opens for good the first time you hold $100. Each place has its own bait, lures, rods and jobs; cash, boat upgrades and the fish book are shared. The place is picked at load time in `src/place.js`, so only that place is built and downloaded.

## Run it

```
npm install
npx vite          # development
npx vite build    # writes dist/, which can be hosted anywhere as static files
```

`tools/play.mjs` drives the game headlessly and takes screenshots. `tools/bake/` holds the scripts that made the textures and models.

To update the public page, build and push the contents of `dist/` to the `gh-pages` branch.

## Layout

`lake.js` terrain and fishing spots · `world.js` forest and plants · `water.js` reflections and ripples · `post.js` bloom, sun rays, colour ·
`boat.js` · `structures.js` docks and shop · `fish.js` schools and appetite · `species.js` fish, lure, rod and job data ·
`fishing.js` cast, bite and fight · `lurecam.js` underwater view · `ui.js` controls, map, sonar, shop · `audio.js` sound

## Credits

- Plants, rocks and ground scans: Poly Haven (CC0), by way of the Babylon.js asset library
- Bark: ambientCG (CC0)
- Fish body based on Barramundi Fish, Microsoft, Khronos glTF sample assets (CC0)
- Trees generated with EZ-Tree by Daniel Greenheck (MIT)
- three.js (MIT), including its water normal map
- Fonts: Barlow, Barlow Condensed, Oleo Script Swash Caps (SIL Open Font License)
