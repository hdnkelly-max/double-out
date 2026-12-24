# Speed and weight (24 Dec 2026)

## How the page ships now
- `node build.js` makes a shell (`index.html`, 53 KB gzipped, loading screen inside it) plus files in `assets/ui/app-<group>-<sha8>.*`. `tools/split/split.js` does it and says why each rule exists. `TOPS_SPLIT=0 node build.js` gives the old one-file page. `double-out.html` is always the one-file page (tests that read the source text use it).
- Styles stay `<style>` elements in the page, so `url(s4/look/...)` in a `tc/look/*.css` file keeps meaning "from the site root".
- terser (pinned in package.json) takes comments and spaces out. Names stay, so a crash report still reads.
- A lost file reloads the page by itself three times, then asks for a tap. It never shows a half-built game.

## Rules for art and modules
1. Fetch late. Ask for a picture when its screen opens, or through `TOPS_AM.want([...], 1)` for the screen that comes next. Nothing at module load: if a module must fetch by itself, `TOPS_AM.settled.then(...)` first.
2. New art through `TOPS_AM.art('s4/look/<area>/x.webp', {pri})`: decoded off the main thread, kept on the phone until it is repainted, dropped when over 40 MB of pictures or 45 MB of models. An iPhone short of space clears a site's storage whole, guest saves included, so these limits matter.
3. `pri` 0 = on screen now, 1 = next screen, 2 = idle. Idle work never runs in a match.
4. `TOPS_QUALITY.on((level, fx) => ...)`: switch your effect off when `fx.bloom / grain / particles / parallax` says so, use `fx.shadow` for shadow map size. Ask `renderer.setPixelRatio(x)` freely, it is capped. Sharpness goes last, down to 1.5 and no further. The five levels drive `TOPS_LIT.rung()`; look-light's own timer stands down. Contact shadow, chin shadow and head bobble stay at every step. Never touch the throw.
5. After a lost graphics context the document gets `tops-gl-restored`: redraw any render target you made.
6. Models: run `tools/look/pack-glb.mjs` on every GLB before the last commit (about half to a third of the size, same vertices). `perf static` fails a figure over 800 KB.

## Check it
`tools/look/SHOTS` lines, or `node tools/look/perf.js "perf static" out` anywhere (no browser, seconds). Limits in `tools/look/budget.json`; a number over its limit fails the run.
| line | what |
|---|---|
| perf static | page, code, and every s4/look area against its limit |
| perf slow, perf fast | 4x slower CPU at 1.6 or 10 Mbps: first paint, title, hub, first throw, next start, repeat open, bytes |
| perf gpu [levels] | draws, triangles, texture memory per level |
| perf soak 10 1 | ten matches on one page: growth |
| perf pairs 0,3,6 | the same frame at the best, middle and plainest quality |
| perf profile, caught, cover | where time goes, what is thrown and swallowed, what never runs |

The machine draws in software, so seconds are for comparing two builds, not for quoting as an iPhone's.

## release.yml: one optional change
The split page needs no change: `assets/ui/*` is copied, main's `assets/` is only added to, and a rollback restores it with the page. Offline start does need the new service worker published:
1. gate_build, step "Build", after the version.json block: `[ -f tools/split/sw.js ] && cp tools/split/sw.js ../out/sw.js`
2. publish, step "Record the release on main": `git add -A index.html version.json next assets img RELEASES.log` becomes `git add -A index.html version.json next assets img sw.js RELEASES.log`
3. publish, step "Restore main to the rolled-back release": `P="index.html version.json next assets img"` becomes `P="index.html version.json next assets img sw.js"`
Until then the old empty worker stays and the game works as before, online only. To switch offline start off later, publish the old sw.js again.

House-keeping, once a month: `assets/ui/app-*` files on main that none of the last 20 releases name can go.

## Switches
`?lazystage=0` build the 3D at once, `?quietreset=0` the old reload over the hub, `?shots=0` no kept portraits, `?adapt=0` no quality steps, `?q=0..4` pin a step, `?look=0` the old look.
