# 59 · Engine handoff · the v3 cast: 8 seeded opponents + 4 pros on the v3 kit (`TOPS_V3CAST`)

Director (art), Sat 21 Nov. Producer asked for v3 looks for all 12 so a v3 match stops mixing styles, and whether there's a cheaper route than 12 bespoke looks.

**Short answer: yes, there is, and I built it.** Your `s3BuildV3` is already recipe-driven (it reads `L.skin / hair / face / glasses / cap / nose`). Only `v3Want` keeps everyone but the five bases on v2. So instead of 12 bespoke looks, one recipe mapping puts **every** seeded opponent and pro on v3, with a small per-name signature table on top.

**Sheet:** `cast59.jpg` on TOPS Vinyl v2. For each of the 12: v2 next to v3, full figure at match framing (3/4 front) and the 3/4 face cam. Built in-game on eng-v3 85179f4 + r16/r19, `?v3=1&v3cast=1&s3pros=1`.

**Patch:** `claude/director/clearance/r59_cast_game4.patch` (applies clean to 85179f4). Knob off = inert.

## The 12

My pick, from the names a player meets first. Swap any name and it still works: unnamed figures get the recipe only.

| | Who | v2 recipe (kept) | v3 hair | Beard | Signature (v3 only) |
|---|---|---|---|---|---|
| 1 | Big Mal | skinny, bald, clean, red shirt | none | none | heavy brows, wide grin, squarer jaw |
| 2 | Shazza | female, short black, clean | `shortC` | none | gold hoops, lashes, arched brows, lopsided smile |
| 3 | Dave Hurring | skinny, brown buzz, stubble, darker skin | `buzzC` | stubble | narrow face, slight squint |
| 4 | Pete the Plumber | grey curls under a white backwards cap, goatee | cap + `underL` in his shirt colour | goatee | big cheeky grin |
| 5 | Deano Marsh (rival) | heavy, blond buzz, full beard | `buzzC` | full (trimmed) | the rival's smirk: one-sided grin, narrowed eyes, low brows |
| 6 | Jonno (mate) | black buzz, clean | `buzzC` | none | the biggest open grin in the cast |
| 7 | Kev Marsh | black curls, stubble | `curly` | stubble | heavier brows, broader cheeks |
| 8 | Lisa Tane | **v2 bug:** a bearded man | `curly` (grey) | none | female build, lashes, silver hoops |
| 9 | Luke Littler | heavy, short dark, stubble | `shortC` | stubble | none (likeness rule) |
| 10 | Michael van Gerwen | bald, dark goatee, green shirt | none | goatee | none |
| 11 | Gerwyn Price | muscle, black buzz, full black beard | `buzzC` | full | none |
| 12 | Luke Humphries | short brown, full beard | `shortC` | full (trimmed) | none |

**Pros and likeness.** The four pros only carry what their v2 recipe already carries: hair style and colour, beard type, build, shirt colours, and v2's jaw and nose numbers. No extra face caricature. Their reads come only with `?s3pros=1` (Hayden 10:32: off by default). With it off, they're ordinary seeded figures and go v3 through the same mapping.

## What the mapping does (`v3Cast`, only for non-base figures)

1. **Hair: the hair23 set, never a base's sculpt.**
   - Today's v3 map would give `quiff` Kai's `quiffL`, `swept` / `horseshoe` Ray's `sweptR`, and `ponytail` / `bun` Mia's `bunL`. Opponents would become recoloured copies of the bases.
   - The cast uses its own map `V3CASTHAIR`:
     - `short` → `shortC`, `buzz` → `buzzC`, `horseshoe` → `horseshoeC`, `mohawk` → `mohawkC`: hair28's generic builds, ported as K entries;
     - `mullet` → `mulletC`, `ponytail` → `ponyC`: new, so the full seeded pool is covered;
     - `quiff` / `curly`: your existing generic entries.
   - `v3CastK`: dark hair keeps dark highlights. `colsFrom`'s 32% lift to white turned Kev's black curls grey under the v3 env.
2. **Beards on the shaped v3 face (`beardC`).**
   - `v2Beard` sits on the plain ellipsoid, so on the v3 head stubble hung under the jaw like a neck beard.
   - `beardC` lays stubble, goatee and walrus on `v3HeadPoint`, the way `beardL` does.
   - `full` uses `beardL` itself, trimmed (chin .3), recoloured per figure.
3. **Skin: the bases' family, following doc 51 automatically.**
   - Take the nearest base by colour, keep the recipe's per-channel offset from it in linear light, and apply that to the base's in-game colour (your `V2SKIN`).
   - Today the seeded skins aren't in `V2SKIN`, so v2 reads them as linear and they render pale. The cast now sits beside the bases.
   - **When you land the doc 51 solve in `V2SKIN` for the five bases, the cast follows with no table of its own.**
   - I tried applying the doc 51 ratios on top of your calibration directly. It overshoots badly (everyone went red), because your pipeline doesn't wash skin out the way the lab does. That's why doc 51 asks you to re-measure at your face cam.
4. **Build:** the v2 build multiplier, damped to 60% width and 70% belly (the v3 torso is already wider than v2's standard). `const BK = L._castBK || V2BODY.standard`.
5. **Face:** the v2 jaw, nose and shoulder numbers go onto the v3 face rig (`L.v3face`). Brow colour is darkened from the hair. Women get thin arched brows and lashes.
6. **Signatures:** `V3SIG`, keyed by the game's full names. 8 entries, none for the pros.

## Checks (in-game, eng-v3 + this patch, `?v3=1&v3cast=1&s3pros=1`)

| Test | Result |
|---|---|
| Dart vs hair/beard/cap/hoops, k 0.01, 6 places (`tests/s3-dart-cast.js`, your s3-dart-hair on the 12) | **PASS**, 25,968 samples. Closest: Price 14.6 mm (beard, creator preview), Humphries 24.5, Deano 26.4, Kev 28, Dave 33.3, Littler 36, Pete 82.7; bald and clean-shaven figures 99 |
| Clip test, 12 figures × all clips (`tests/s3-clip-cast.js`) | **PASS**: 12 figures × 19 clips, 34.6M checks (heavy and muscle builds included) |
| s3-match, knob off | **PASS** (`v3Want` is unchanged unless `V3CAST` is on, and `v3Cast` is only reached through it) |

**Cost per figure (measured):**

| | Draw calls | Tris |
|---|---|---|
| v2 opponent today | 67–89 | 107–130k |
| v3 cast | 69–95 | 124–130k |
| **Delta** | **+2 to +6** | **about +17k** |

The doc 41 worry ("90 draw calls per v3 figure, body merge first") applies **equally to the v2 opponents today**. Your body merge helps both, but it doesn't block the cast.

## Decisions for Producer / Hayden

1. **Big Mal is skinny in v2** (the seed draws it). I kept it, because the brief says recognisable from v2. Making him heavy is a one-word change in `V3SIG` if you want the name joke.
2. **Lisa Tane is a v2 bug.** `charKey` picks a male model, so `s3Look` never sees her as a woman and v2 gives her a full grey beard. v3 fixes her in `V3SIG`. **Engine:** the v2 fix belongs in `s3Look`'s `fem` test (use the CAR-7c women's-name list).
3. **Which 8.** Mine are the 4 Pub regulars, Deano, Jonno, and the first two Club names. Tell me if you want others. Only the signature row changes.

## What Engine needs to do

1. Apply the patch and run your own `s3-dart-hair` and `s3-clip-game` with the two new spec lists (both test files are in the worktree: `tests/s3-dart-cast.js`, `tests/s3-clip-cast.js`).
2. Capture the 12 at your match camera and face cam, Pub / Club / Arena, `v3cast` on and off.
3. Watch:
   - **Price's beard:** the closest dart margin, 14.6 mm at creator preview.
   - **Pete's white cap:** `underL`'s red-cap tuning (env .2, rough .5) on white.
   - **Buzz cuts on dark hair:** Jonno and Price read faint at the face cam. If ChatGPT wants more, darken `buzzC`'s skin blend from .15 to .05.

## Risk

LOW–MEDIUM. One knob. New meshes only on non-base figures. Bases untouched.
