# TOPS tests and triage kit

Run everything from the repo root after `bash tests/setup.sh` (once per clone, and again after pulling `src`).
Headless browser in the Claude containers: prefix with `NODE_PATH=/opt/node-tools/node_modules PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.
Run one browser test at a time on a 2-core box; two at once can fail with "did not finish (play)".

## Ship gate
| Script | What it checks | Usage |
|---|---|---|
| `regress.js` | Real matches on the real characters (fails if the rig isn't loaded): 3 darts a turn, points match score, legal scores, opponent pose, spare darts, card picks, no page errors. Two matches at once on 4+ cores, one at a time otherwise (`REGRESS_PAR=n` overrides) | `node tests/regress.js 2` (~4.5 min on 2 cores) |
| `regress_assets.js` | Back-to-back Club and Pub matches at 390 px and desktop: board face and on-screen board have colour, every shirt texture drawn, GPU textures/geometries flat, and a pass with character models failing to load. Runs the standalone build (real rig). Add for rendering or loading changes | `node tests/regress_assets.js` · `TOPS_QA_SABOTAGE=1` blanks canvases to prove it fails |
| `sim-ai.js` | Opponent averages per tier and setting inside the rule 11 bands, The Run climbs stage to stage, 180 rates. Required for throw, AI or tuning changes | `node tests/sim-ai.js 200` · `--report-only` |
| `smallphone.js` | Backlog 61/62: every main screen at 360x640 with a worst-case iPhone safe area (47 top, 34 bottom): no sideways page scroll, no control or text under the notch or home indicator, no control cut off. `FLAG=0` loads `?smallphone=0` and fails (proves the test); `VIEWS=360x640,375x667,390x844,430x932` and `STILLS=dir` for the full set | `node tests/smallphone.js` (~5 min) |
| `smallphone-parity.js` | The smallphone layer moves nothing it should not: every selector in `tc/s4smallphone.css` starts with `html.sp`, tokens only there, each dvh after its vh; at zero insets (default 360x640 and 430x932, about 2 min; VIEWS=... for more) key screens have identical geometry with the feature on and with `?smallphone=0` (the 360 menu switches are the one intended change). `SRC=<src build dir>` compares against an unmodified src build too | `node tests/smallphone-parity.js` |
| `smallphone-pad.js` | Match screen at 360x640 and 390x844 with insets: pull pad and board are hit-testable (elementFromPoint), pad inside the viewport and clear of the home-indicator inset, three press/release cycles each start a pull | `node tests/smallphone-pad.js` |

## Bug guards (each failed on the broken version, passes on the fix)
| Script | Bug | Usage |
|---|---|---|
| `regress-12-cloud.js` | #12: v1.75 cloud saves kept the inflated stored opponent | `node tests/regress-12-cloud.js` |
| `bank11.js` | #11: top-right balance didn't drop after a kit-room buy (fails until the #11 fix is in `src`) | `node tests/bank11.js` |

## Triage (for investigating, not in the gate)
| Script | Use it for | Usage |
|---|---|---|
| `gpucap.js` | Emulates a phone GPU texture budget; past the cap, uploads fail like on a phone (#10 reproduced Lee's blank board this way) | `node tests/gpucap.js . 300 4` (dir, MB cap, matches) |
| `leakq.js` | Geometry and texture counts per match across a session; flat means no leak | `node tests/leakq.js` (screenshot to `tests/out/`) |
| `twoclone.js` | Dispose one rigged figure, keep rendering another: no shared geometry freed, programs and frame time steady | `node tests/twoclone.js` |
| `lifecycle.js` | Create, dispose, recreate figures, switch shirt, render a portrait: no missing textures, GL error 0 | `node tests/lifecycle.js` |
| `sim-release.js` (on `collectibles-src` until B3/B4 ships) | Player-side perfect-release rate and average from real tester timing | `node tests/sim-release.js` |

## Notes
- `index.html` (dev build) loads `remy.glb`, which `setup.sh` decodes from `remy.b64.txt`. Without it, scripts run with placeholder figures.
- `double-out-standalone.html` has the rig inlined but loads three.js from a CDN; `regress_assets.js` serves the local copy instead.
- Assets (`img/`, `assets/`) live on `main`; `setup.sh` copies them in unstaged.
