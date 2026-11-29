# The Town: Season 4 prototype

One file: `index.html` (46 KB of our own code, Three.js r128 from cdnjs). Open it on a phone in portrait.

## What it proves
- The career can live in a small walkable town instead of menus, on a phone, in portrait, with one thumb.
- Tūī Downs is fictional. It has a Kiwi feel and no real places: corrugated roofs, a dairy, an RSA, pohutukawa, a ute, a zebra crossing with belisha beacons, an evening sky.
- Five places with signs: Kauri Arms (pub, you start here), Tūī Downs RSA, TAB, Golden Fry (chippy), your flat. There's also a dairy, and a locked road to the Arena (the Arena glows at the end of the street).
- Walk to a door and a bottom card shows. Example: "Kauri Arms. Pub league night tonight. 3 locals at the board." The card has one red button.
- Inside the pub: who's at the board (nickname, average, one line each), bar gossip, rival Deano at the bar, **Challenge** (stub match card: "501, best of 3 legs, vs Kev 'The Plumber' Marsh") and **Money match $20** (stake card, then a 1-leg match card).
- RSA: club regulars and a sponsor (Shah Electrical). Club night stays locked until 75 pts. TAB: form guide and odds. Chippy: gossip about who's in form, plus a local sponsor. Flat: trophy shelf (1 won, 5 locked). Arena road: "Locked. Reach the Regional Opens."
- Ambient: two locals wander the footpaths and sometimes chat in speech bubbles. The pub sign glows and flickers. Street lamps and shop windows are lit.

## Controls
- Tap the street to walk there. Tap a building or its sign to walk to its door.
- Walk away from a door, or tap ×, to close the card.
- Tap the **TOPS** title to show or hide the fps counter (fps, draw calls, triangles, pixel ratio). `?fps=1` shows it on load.
- `?fixed=1` turns off auto resolution. By default the pixel ratio drops from 2 to 1.5 to 1 if fps sits under 42 for 3 s.

## How it's built (performance)
- All static geometry (ground, buildings, trees, cars, props) merges into one mesh with vertex colours. All signs, windows and lamp heads merge into a second unlit mesh with one 1024 px canvas atlas.
- Every figure's feet are one InstancedMesh. Blob shadows are another InstancedMesh. Lamp glows are one Points cloud.
- Total: **12 draw calls, about 79k triangles** for the whole scene. No shadow maps, no post-processing. Pixel ratio is capped at 2.
- Vinyl look: rounded boxes, capsule bodies, soft Phong sheen, warm low sun, hemisphere fill, fog.

## Measured (headless Chromium, Playwright)
| Viewport | Console errors | Tap-to-walk | All 7 door cards | fps (SwiftShader, 10 s, dpr 1) | Script only (draw stubbed) |
|---|---|---|---|---|---|
| 390 x 844 | 0 | yes | yes | 13.5 | 60 (vsync cap) |
| 360 x 780 | 0 | yes | yes | 14.1 | 60 (vsync cap) |

SwiftShader draws every pixel on the CPU, so 13-14 fps is a floor and tells you nothing about a phone GPU. With drawing switched off, the script runs at the 60 fps cap, so game logic isn't the bottleneck. 12 draw calls and 79k triangles sit well inside a mid phone's budget. **Not yet run on a real iPhone or Android.** That's the next check: Hayden's iPhone and David's Android, fps counter on. (The only console output was SwiftShader's "GPU stall due to ReadPixels" warning, which Playwright's screenshots cause.)

Test script: `../town-test.js` (`node town-test.js town [fps|shots]`). It serves the CDN Three.js from a local r128 copy because this sandbox blocks cdnjs.

Screenshots (390 x 844 @2x): `shot-1-street.png`, `shot-2-pub-door.png`, `shot-3-pub-inside.png`, `shot-4-match-start.png`, `shot-5-flat-trophies.png`.

## What a real build needs
1. **Engine integration with Vinyl v3 figures**
   - The player uses the real v3 figure and the creator look.
   - Locals use a cheap town LOD: no hair sweeps, merged body, shared skeleton or a baked walk cycle. Keep 3-5 figures on screen at most. The v3 hair cost (0.6-1.5 ms a frame at 4x throttle) rules out full figures for a crowd.
   - Reuse anims.glb for the walk and idle clips.
   - "Challenge" hands off to the existing `beginMatch`. The town is a scene state, not a new page.
2. **Asset budget**
   - Town under 1.5 MB total: one meshopt glb (or build it in code like this prototype), one 1024 px sign atlas (webp), and the existing Vinyl palette.
   - Targets: 30 draw calls or fewer, 150k triangles or fewer, no real-time shadows.
   - Load the town through Cache Storage with build.js content hashes, like the S3 plates.
3. **Save and career hookup**
   - Places map onto `tc/circuit.js`. Kauri Arms runs League night and the Kauri Cup. The RSA unlocks at Club. The TAB form guide reads `oppAvg()` and real results. The flat shows `circuit.titles`. The Arena gate opens at level 3 or higher. Money matches reuse the back-room money match.
   - Characters come from `AINAMES` plus rumour and banter packs from v041.js.
   - Town state (where you stand, what's dismissed, today's gossip) saves into `TOPS_SAVE_NS`. Every match reloads the page (v16.js), so you respawn at the door you left from.
   - Slot it into the tc/s3.js wrapper chain. The Circuit tab stays as the fast path.
4. **Content**: each level needs its own locals, rumours, sponsors and rival beats. Writing that is the real cost, not the 3D.

## Top 3 risks
1. **Phone performance with real figures.** This prototype is cheap because the figures are simple. Adding the v3 figures, the existing 3.9 MB bundle, and the match scene in the same WebGL context could bring back the lag Hayden saw on match 2. Mitigations: test on his iPhone first, use a town LOD for figures, and free the town before a match starts.
2. **Walking adds friction.** Most mates played 0 Season 3 matches. If the town costs extra taps between matches, it hurts the people we want back. Every trip must stay one tap to the next match ("Play next" on the HUD, tap a door from anywhere), with walking as the fun part, not a toll.
3. **Integration and scope.** The career code is a stack of monkey-patched layers. Places, events, money, trophies and story all have to hook into it, and each change goes through ChatGPT review plus about 200 Playwright tests. Mitigations: ship the town as a skin over the existing Circuit data first (same events, same rules), then add hustles, gossip and sponsors in later patches.

A design note: in portrait the street has to stay narrow (about 8 m between shopfronts) and signs need to face the camera, or the far side of the street falls off the screen. Any real town layout should follow the same rule.
