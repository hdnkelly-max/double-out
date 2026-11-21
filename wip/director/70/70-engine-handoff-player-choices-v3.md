# 70 · Engine handoff · the player's creator choices on v3 (`TOPS_DOC70`) + V3CAST follows the v3 flag

Director (art), Sun 22 Nov. Producer: GO on the doc 69 blocker. The player path borrows the cast mapping.

**Patch:** `r70_player_v3_game4.patch` against **your `eng-skin52` @ 1d1f7c6** (8D). It applies clean and adds 18 lines.

## Sheets

All 8D | doc 70 side by side, in game, `?v3=1`. 128 looks.

| Sheet | What |
|---|---|
| `s70_saves.jpg` | The **3 live S3 saves** (face + body) |
| `s70_hair.jpg` | 8 hair choices × 5 bases |
| `s70_face.jpg` | 5 facial-hair choices × 5 bases |
| `s70_skin.jpg` | 7 skins × 5 bases |
| `s70_body.jpg` | 4 builds × 5 bases |
| `s70_cap.jpg` | Cap with a teal shirt × 5 bases |

## What changes

The player branch only; the cast is untouched. The base's own defaults are untouched: a look that only picks a base builds exactly as 8D (live save 1).

| Choice | 8D | Doc 70 |
|---|---|---|
| **Hair the base doesn't own** (short, buzz, mullet) | The v2 shell on the v3 skull (a flat cap) | The doc 59 cast styles (`shortC`, `buzzC`, `mulletC`) with the cast hair kit (`v3CastK`) |
| Quiff, curly, horseshoe, ponytail | The sculpts (`quiffL`, `curlyL`, `sweptR`, `bunL`) | Unchanged (they already fit any v3 head) |
| **Stubble, goatee, walrus** | v2 beards hanging under the v3 jaw | `beardC` on the v3 face. **Stubble is painted into the skin map** (doc 67) at .8 for players (the cast keeps .5), so a picked stubble reads |
| **Full beard** | Dazza's signature beard on anyone | The plain trimmed beard; **Dazza's own full beard stays his signature** |
| **Skin** | Tama: the pick lost (8A forces his base). Others: uncalibrated | Nearest-base skin (`v3CastSkin`) plus your 8D cast normalisation (`v3CastSkin8`). **Tama's pick is honoured** (the 8A base override is skipped only when the player picked a skin) |
| **Build** (skinny, heavy, muscle) | Lost: v3 has one body | The damped cast build (`_castBK`, ×.6). **Mia ×.3**: at ×.6 the `look` clip's fist touched her wider torso (1.4 cm). Torso width ±5–7% |
| **Cap** | Always Dazza's red | Follows `capC`, else the shirt. Dazza's own cap stays red |
| Glasses, wristband, shirt, hair colour | Fine | Unchanged |

**The 3 live saves:**
- Save 1 (Kai, default): identical to 8D.
- Save 2 (Ray, cap): the cap is now his dark shirt colour, as on v2.
- Save 3 (Tama, lighter skin, heavy, quiff): his lighter skin and heavier build come back.

## V3CAST follows the v3 flag (Producer's decision)

`V3CAST` now defaults to on whenever `TOPS_V3FLAG` is on, so the player and the cast switch together. `?v3cast=0` (sticky) or `TOPS_V3CAST=0` opts a device out. With v3 off, nothing changes: `v3Want` still requires the v3 flag.

Pros: `s3pros` stays off by default, so under V3CAST the pros are seeded figures. Cards follow the shipping flags (Producer). The Regulars stay painted.

## Checks (1d1f7c6 + this patch, `?v3=1`)

| Test | Result |
|---|---|
| **Dart vs hair / beard / cap**, player looks: 3 saves + every hair and facial-hair choice and the cap × 5 bases (73 figures), k 0.01, 6 places (`s3-dart-p70.js`) | **PASS**, 157,972 samples, 0 fails. Closest: Ray + full beard 14.7 mm, Tama + full beard 16.3, Mia 17.9 |
| **Clip test**, player looks: 3 saves + every build, the cap and the mullet/ponytail × 5 bases (38 figures × 19 clips, `s3-clip-p70.js`) | **PASS** after the Mia ×.3 damping: Mia's 7 figures re-run, 20.4 M checks, 0 fails. The other 31 figures passed in the first run (110.9 M checks); the Mia change can't touch them |
| Off-state | Every change sits behind `L._p70` (only set with `TOPS_DOC70` on) or the V3CAST default (only with the v3 flag on). `TOPS_DOC70=0` gives 8D |
| v2 | Untouched (everything needs `TOPS_V3FLAG`) |
| Cost | Same as the cast: per-look build work only |

**Run on your merge:** the full chain plus `s3-dart-p70` and `s3-clip-p70`. The looks list is in `looks.json`: 128 looks with ids, the 3 saves first.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc70/`:
- `r70_player_v3_game4.patch`
- `s3-dart-p70.js` (`LOOKS=<json>`)
- `s3-clip-p70.js` (`LOOKS=<json>`)
- `looks.json`
- this doc

Sheets: `s70_*.jpg`.

Local `director-wip`: `wip/director/70/`.

## Left for the switch-on (doc 69, updated)

- **Head cards:** done (eng-v3heads @ 57ec70b).
- **Cast skin:** done (8D `v3CastSkin8`).
- **Pro cards:** Engine render to the doc 67 spec, with the shipping flags.
- **Experience:** locker hero, level-up image.
- **Walk-on capture.**
- **"New look" copy:** with Hayden.
