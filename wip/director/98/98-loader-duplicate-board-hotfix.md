# 98 · Hotfix: duplicate dartboard on the loading screen

Director, Sun 29 Nov 23:10, for Engine and Q&D. Priority brief: Producer 22:55, Hayden 19:53 ("you see duplicate dartboards"). Branch `dir-s4-art`, folder `s4/loading/`.

**ChatGPT: 9.2/10, approved for hotfix, no P1s.**

| Version | Score |
|---|---|
| Live | 6.5, "visible ghosting" |
| Fix on phone | 9.3 |
| Fix on desktop | 9.0 |

> "The extended walkway is arguably the biggest improvement after the board correction. It makes the loading screen feel like you're approaching the stage rather than looking at an arena wallpaper with a gradient slapped underneath."

## Cause: the code, not the painting

The loader (`index.html` line 28–29, same in `next/index.html`) draws two layers:
- `.ld-bg`: `assets/rb/t_arena.webp` at `50% 30%`, brightness .62;
- `.ld-streak`: `assets/rb/t_streaks.webp` at `50% 40%`, screen blend, opacity .55.

`t_streaks.webp` isn't a light-streak overlay. **It is a whole second arena painting, with its own dartboard, stage, steps and rails.** Screen-blended over a different arena, this gives two boards, a doubled stage outline and doubled rails.

On wider screens the 40% vs 30% position adds a further offset, so even the beams double (`sheets/desktop-offset-40-vs-30.jpg`).

## The fix (`s4/loading/`)

| File | What it does |
|---|---|
| `t_arena.webp` (852×1846, 90 KB) | **One arena, one board**, at the same spot as live. Same logo zone and same red mood. The walkway now runs to the bottom edge: a glossy floor with red reflections, and rails that come towards the camera. This replaces the flat dark bottom band. ChatGPT repainted the walkway; I blended it into the live plate's upper arena, so the beams and haze above the stage are the originals |
| `t_streaks.webp` (25 KB) | **Light only**, cut from that same plate: beams, LEDs and phone lights, plus a soft red haze. The stage is masked out, so this layer can never draw a board again |
| `placeholder.b64` | The inline blurred first-paint image, regenerated from the new plate (24×52 jpeg, 760 chars) |
| `loader-hotfix.patch` | **The release, ready to apply** (`git format-patch`, with the binaries). Checked: applies cleanly to `origin/main` (53e96b3) |

**The patch changes 4 files:**
1. `assets/rb/t_arena.webp`: the new plate.
2. `assets/rb/t_streaks.webp`: the light-only layer.
3. `index.html` line 28–29:
   - the `.ld-streak` position changes from `50% 40%` to `50% 30%`, matching `.ld-bg`;
   - `?v=<sha256[:8]>` is added to both URLs (`fe7cb245`, `43eaed59`), so phones fetch the new art;
   - the placeholder base64 is swapped.
4. `next/index.html`: the same three edits.

The service worker is network-first and caches nothing, so there is nothing else to bust.

Nothing else changes: same layers, same filters, same logo, same bar.

**Engine:** `git am s4/loading/loader-hotfix.patch` (or `git apply`), then release through Q&D. If you rebuild the asset map, `assets/rb/t_arena.webp` isn't in `TOPS_S3V`; only `s3/assets/rb/t_arena.webp` is, and that's a different, clean plate that this patch doesn't touch.

**Checked before hand-off:** I rendered the real loader CSS and markup from the patched `index.html`:

| Screen | Size |
|---|---|
| Phone | 390×844 |
| Short phone | 375×667 |
| Desktop | 1280×800 |
| Tablet | 820×1180 |

The first-paint placeholder alone was checked too.

**Q&D:** please watch one full load on Hayden's iPhone. Look at the board, at the bottom of the screen, and at a hard refresh.

## Scan of the other painted plates

All 54 painted plates on `main` were checked board by board at full resolution:
- the 14 walk-on and oche plates in `s3/plates`;
- `assets/venue/*`;
- `assets/ui/bg_*` and `th_*`;
- `t_hero`;
- `tn_t0`–`t6` (and the `f` versions);
- `venue_t0`–`t6`;
- backroom, locker, and the result win and loss shots.

**No other doubled boards.** Every plate has single, clean boards.
- `venue_t2`–`t6` show extra boards on purpose: TV screens beside the real board in the 3D render.
- The loader is the only place where the code blends one plate over another (I checked every `mix-blend-mode` in `index.html`: the others are gradients, sparkles and holo effects, not plates).

## Optional P2s from ChatGPT (not in the hotfix)

- On desktop the board is a little dim against the spotlights. A local brightness lift would help.
- The empty progress-bar track is faint. Raise `.ld-bar` background from `rgba(255,255,255,.1)` to about `.12`.

## Sheets

| File | Shows |
|---|---|
| `sheets/loader-fix.jpg` | Live vs fix at 390×844, plus the fix at 375×667 |
| `sheets/loader-boards.jpg` | Board zoom, live vs fix |
| `sheets/loader-fix-desktop.jpg` | The fix at 1280×800 |
| `sheets/desktop-offset-40-vs-30.jpg` | Why the position change matters |

Also on the Review Board: `#loader-fix`, `#loader-boards`, `#loader-fix-desktop`.
