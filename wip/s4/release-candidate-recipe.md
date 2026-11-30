# Season 4 launch candidate: merge recipe (Career dry run, 30 Nov 19:45)

Dry run: on a scratch tree from `origin/src` (v4.55), merged in this order. Every Season 4 gate was then run on the result, one test at a time.

1. **`car-s4-living2`** (Career: cards, house catalogue with the shared-save contract, intro strap numbers, gates). Clean merge.
2. **`eng-s4-screens`** (Engine: house hub). One conflict, `tests/reset.js` (test only): keep src's `s3Walk` retry and Engine's `toAim` retry.
3. **`exp-s4-bigstage`** (Experience: Big Stage). One conflict, `build.js`: keep the house-hub lines (`s4fr`, `s4sl`, `s4hs`) and add Big Stage's `s4bs` definition. `page0` ends `…+s4s5+s4fr+s4sl+s4hs+s4p+s4bs` (Big Stage last).
4. **`car-s4-launch-r`** (Career: the launch). One conflict, `build.js`: keep both sides' definitions, then:
   - `head` = `head0` with `s4lh + s4boot` inserted before `<div id="loading"`;
   - `page0 = upd+head+envs+dg+body+(headHasLoader?'':s4lh)+g+…+s4liv+v16+s4l+s4+mu+wo+tn+s4bg+s4s1+s4s2+s4s3+s4s4+s4ftp+s4s5+s4fr+s4sl+s4hs+s4p+s4bs`.
5. **The launch flag in four files that came after the launch branch:** `wip/s4/flag-fix-eng-exp.patch`.
   - `tc/s4house.js`, `tc/s4first.js` and `tc/s4homeslots.js` (Engine);
   - `tc/bigstage.js` (Experience);
   - each needs `const FLAG/ON = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (…)`.

   Without step 5, `s4-launch-build` fails, and with the launch on those modules would switch Season 4 on in the archive and the maintenance build.

## Results on the dry run (each test alone)

| Test | Result |
|---|---|
| s4-launch-build | PASS (with step 5) |
| s4-launch-flag | PASS |
| s4-launch-boot | PASS |
| s4-launch-maint | PASS |
| s4-launch-e2e | PASS |
| s4-bigstage | PASS |
| s4-house-gates | 8/9: **G5 rest week FAIL** (Engine's fix in tc/s4house.js tonight(): a week with no event isn't "can't afford") |
| s4-house-p1, s4-house-homecat, s4-homecat-page, s4-house-layout, s4-house, s4-house-custom, s4-hub, s4-palace-season | PASS (on eng 60a65a1d + car-s4-living2) |

## Still open before the launch commit is pinned
- Engine: the G5 fix, and the step-5 lines in its own files (so it doesn't come back on the next merge).
- Experience: the step-5 line in `tc/bigstage.js`.
- Producer: PITR on or off (runbook risk #3).
