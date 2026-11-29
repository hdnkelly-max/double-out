# 89 · S4 character builder spec: face shapes, resting expressions, kit branding

Director, Sun 29 Nov. For Engine, behind `?s4=1`.

- Branch: `dir-s4-art`, in `s4/builder/` and `s4/cast/`.
- Review sheets: Review Board `#builder-faces`, `#builder-kit` and `#cast-r4`.

## Why

- ChatGPT locked the circuit cast at 8.7 (doc 88).
- The last step to 9 can't come from recipes; it needs three builder features.
- I prototyped all three on the live v3 rig, and ChatGPT reviewed them.

| Piece | ChatGPT | Status |
|---|---|---|
| Face shape presets | 8.9 | Approved. "Full" was refined afterwards, as ChatGPT asked |
| Resting expressions | 8.5 | Approved. "Cheeky" was strengthened afterwards, as ChatGPT asked |
| Kit branding (shirt canvas) | 9.3 | **Locked** |
| Builder spec overall | **9.0** | **Approved**. Projected cast once shipped: 9.1 |

All three ride on systems the game already has, so there are no new meshes, garments or art files.

## 1. Face shapes (`faceShape`: base | round | narrow | square | full)

**One new knob: head scale on the head bone.**
- In the prototype I scaled the head bone (`x = z = w`, `y = h`) after `makeFigure`.
- Hair, glasses and caps follow it because they are children of that bone.
- Engine can do the same, or fold `w`/`h` into `v3Head`.

**Everything else is existing `v3face` knobs** (`jaw`, `cheekW`, `cheek`, `cheekUp`), merged after the character's own signature.

| Shape | head w × h | v3face | Read |
|---|---|---|---|
| base | 1 × 1 | n/a | Today's face |
| round | 1.08 × 0.95 | cheek 1.5, cheekW 1.4, jaw 0.8 | Circular, soft |
| narrow | 0.88 × 1.07 | cheekW 0.7, cheek 0.8, jaw 0.7 | Longer, slimmer (ChatGPT's strongest at 9.3; don't push it further) |
| square | 1.04 × 0.98 | jaw 2.0, cheekW 1.2, cheek 0.95 | Broad, structured jaw |
| full | 1 × 1 | cheek 1.95, cheekW 1.45, jaw 1.05, cheekUp −0.02 | Fuller lower cheeks, rounded chin, forehead standard |

**Knob ranges.** I tested `jaw` alone up to 2.2 and it barely shows. Shapes only read once head scale and cheeks move together, so keep the combos as listed.

**Prototype hook.** The hook in `builder-proto.diff` adds one line in `v3Cast`:
```js
L.v3face = Object.assign({...defaults}, sig.v3face || {}, FACEX[name] || {})
```
In the real build, read `L.faceShape` instead.

## 2. Resting expressions (`expression`: friendly | determined | cheeky | unflappable)

These are presets for the **existing expression layer** (the doc 60 card-pose `face` block: `mouth`, `mw`, `lid`, `bU`, `bL`, `bR`, `bI`, `side`). Use them as the idle and walk face, and in portraits and cards.

| Expression | face block | Note |
|---|---|---|
| friendly | `{mouth:'smile', mw:.72, lid:[.08,.08], bU:5}` | The default; 9.1 |
| determined | `{mouth:'flat', mw:.6, lid:[.28,.28], bU:-4, bI:10}` | Focused, not angry; 8.8 |
| cheeky | `{mouth:'smirk', side:1, mw:.82, bL:16, bR:-6, lid:[.04,.3]}` | One brow up, one eye narrowed, smirk. This is the stronger version after ChatGPT's 7.8 |
| unflappable | `{mouth:'flat', mw:.55, lid:[.42,.42], bU:1}` | **Don't close the lids further**; any more and it reads as sleepy |

**Rules**
- A resting expression is the base layer only. Match and celebration poses override it, as they already set their own `face`.
- The ChatGPT acceptance criteria say that override must keep working.
- The cast's expression comes from play style:

| Play style | Expression |
|---|---|
| steady, nervy | friendly |
| power, grinder | determined |
| showman, streaky | cheeky |
| finisher | unflappable |

## 3. Kit branding (`kit`), shared with sponsor cosmetics

The shirt is already a canvas built from data (`v2ShirtTex`: base colour, sweeps, TOPS mark). The kit adds three things on the same canvas, so a player costs no extra draw calls.

| Field | Effect |
|---|---|
| `accent` | Recolours the sweeps (replaces the TOPS red) |
| `panel`, `panelV` | Shoulder yoke: fills `v > panelV` (around .84–.88) in the panel colour |
| `chest` `{text, fg, bg?, px, u, v, italic?, w?, h?}` | Sponsor mark on the wearer's right chest, opposite TOPS |
| `side` | Optional colour for the side seams |
| `belly` `{text, …}` | Optional big front print, reserved for Tour-level deals |

- Use `u .43, v .80` for the chest. At `u .38` the mark clips into the sleeve.
- The prototype block is in `builder-proto.diff`, under `if(KIT){…}`.

**One system for the cast and the player.** The sponsor cosmetics in doc 88 `sponsors.json` write the same `kit`:

| Tier | Kit |
|---|---|
| Pub | Plain TOPS shirt |
| Club | Chest patch: sponsor word on a dark tab |
| Opens | Personal colourway (accent and yoke) |
| DPNZ and above | Full kit (accent, yoke, chest sponsor) |

- The player's kit comes from their active sponsors.
- When a sponsor drops the player, that piece reverts.

**Cache.** Build the texture once per figure, keyed by `shirt + kit` JSON. This is a ChatGPT P1: never regenerate it per frame.

## 4. Data: `s4/cast/cast.json` now carries all three

- `assign.py` adds `faceShape`, `expression` and `kit` to every cast member.
- Shapes are spread inside each tier, independent of style, gender and heritage.
- Counts:

| Shapes | Count |
|---|---|
| base | 11 |
| full | 10 |
| square | 10 |
| narrow | 10 |
| round | 9 |

| Expressions | Count |
|---|---|
| determined | 15 |
| friendly | 14 |
| unflappable | 11 |
| cheeky | 10 |

- Kits by tier follow the table above. Sponsor words come from each player's `sponsor` field.
- Presets: `s4/builder/builder_presets.json`. The renderer with all three hooks is `s4/builder/liftx.js`.

**Player creator.** Add Face shape (5) and Resting look (4) rows next to hair and facial hair. Both are free, with no unlock.

## 5. Real pros keep the shared-face rule (P1)

- `faceShape` and `expression` are **never applied to real-name pros**. They stay on the recipe-only rule from doc 59: hair, beard, build, skin, colours, jaw and nose.
- Kit branding for pros uses colours only. No real sponsor marks.

**Vinyl Littler (also delivered here): ChatGPT 8.5, with the jaw +7% fix applied.**
- Recipe in `s4/pros/littler_s4.json`. It replaces `S3PRO.littler` (or ships in `s3/pros/pros.json`).

| Property | Value |
|---|---|
| Hair | swept, medium-dark brown (#3a2416) |
| Facial hair | stubble |
| Build | heavy |
| Jaw | 1.16 |
| Shirt | purple #4b2a8a |
| `stripe` (sweeps) | yellow #f2c230 |

- Renders: `littler_head.png` and `littler_lift.png` (with the Sid Waddell trophy).
- Pro look-alikes are still behind `?s3pros=1` (Hayden 10:32: a patch after launch).

## 6. Acceptance criteria (ChatGPT's list)

**P1**
1. The default face and expression reproduce today's rig exactly: `faceShape: 'base'`, no expression set, no kit.
2. Real pros keep the shared-face rule.
3. Head scale causes no clipping of hair, glasses, caps or the dart in the throw. Check `narrow` and `round` through the throw.
4. Resting expressions yield to match and celebration faces.
5. Shirt textures are cached.

**P2**
6. Run an integrated 64 px cast check: shuffled, with no names or tier colours, including 3/4 views.
7. Validate all 50 at native size.
