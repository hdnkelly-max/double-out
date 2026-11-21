# 63 · Engine handoff · Mia hair P2: panels, not ropes (`TOPS_MIA63`, v3 only)

Director (art), Sun 22 Nov. ChatGPT round 7: Mia's side locks read as thick yellow ropes. Asked: fewer, broader, flowing locks; smoother crown-to-bun curves; less uniform highlights; the approved outline unchanged.

**Sheet:** `mia63.jpg`. Row 1 is today's r15c, row 2 is doc 63. Columns:
- the poster crop;
- front, left 3/4, side, back, right 3/4;
- the face cam;
- match framing.

All in-game on 4.21 (`origin/src` 1a89a88) + this patch, `?v3=1`.

**Patch:** `r63_mia_game4.patch` against 4.21. It touches `V2HAIRS.bunL` and adds two optional `V2GROOVE.groove` options.
- `TOPS_MIA63=0` gives today's hair exactly.
- The new groove options are off unless a style passes them, so no other hair changes.

## What changed (`bunL`, all behind `M63`)

| | r15c (today) | doc 63 |
|---|---|---|
| **Side waves** | 3 narrow locks per side (w .057–.062), each a tight zigzag S | **2 broad panels per side** (w .098–.108). One long gentle S each, soft-blended (`soft` .22) into its neighbour, tapering 15–18% to the tip |
| **Front-side locks by the cheeks** | 2 thin locks (w .044 / .042) on one side, 1 (w .04) on the other | **1 broad soft lock each side** (w .066 / .064, `soft` .2) |
| **Crown sweeps into the bun** | Stop at 88% of the way, w ×1, taper .5 | **Run on to 96%** so crown and bun read as one curve. w ×1.18, taper .62, softer root (.3), `soft` .2 |
| **All locks** | `wk` 1.0 | `wk` **1.15**: every lock 15% broader, so fewer, wider forms |
| **Valleys** | valley .021 / side .036 | **.016 / .021**: shallower, softer valleys on the long side hair |
| **Seams / floor** (bake) | .55 / .22 | **.74 / .30**: lighter seams, so lock edges stop drawing dark rope lines |
| **Highlight** | uniform: every crest equally bright, `hi` #F4C45A | **varies**: soft low-frequency noise over the head (`hiVar` .6), fading down the long side hair (`hiDrop` .45). `hi` a step deeper: #EDBA52, base #C9861F |

**Outline:** the envelope (`MIA_BLOCK`, `envMod`, `push`, scallop) is untouched. Measured against r15c at 5 angles, the silhouette moved **0.6–0.7% of its pixels**, a 1 px ring at the edge.

**New groove options** (generic, off unless set):
- `o.hiVar`: highlight strength noise, 0–1.
- `o.hiDrop`: highlight fade below θ 1.25, toward the tips.
- `o.seam` / `o.floor` already existed. Mia now passes them.

## Checks

| Test | Result |
|---|---|
| Dart vs Mia's hair, k 0.01, all 6 places (`s3-dart-hair` with `?v3=1`) | **PASS**: 2,164 samples, closest 10.9 mm (r15c was 10.7 mm in Engine's round 6 run) |
| Silhouette vs r15c, 5 angles | 0.58–0.73% px changed (edge ring only) |
| Cost | Same mesh resolution (U96 / V50), same texture. One more `sin` pair per texel at bake. No runtime change |

## For Engine

1. Port behind `TOPS_MIA63`. Re-run `s3-dart-hair` for Mia. The keep-out clip is unchanged, and the shell sits inside the same envelope.
2. Capture Mia at the face cam and match cam, Pub / Club / Arena, knob on and off, for round 8.
3. **Round 8A interplay:** your hair-highlight work (8A) sits on top of this. If you lift highlights globally, keep Mia's `hiVar` so her highlights stay uneven.

## Risk

LOW. Hair texture and lock layout only, inside the approved envelope, one switch.
