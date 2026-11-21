# 72 · Engine handoff · Mia's face-framing curls (`TOPS_MIA72`, opt-in)

Director (art), Sun 22 Nov. Producer: do the scoped front-of-ear curl job (the chase to 9), against the poster's face-framing curls, keeping the dart margin.

**Patch:** `r72_mia_curls_game4.patch` against **`rel-v3-r8` @ 9e34736**. It applies clean and adds 14 lines.

**Sheet:** `mia72.jpg`. The poster, then r8 (off) vs doc 72 (on) at front, 3/4, side, front close-up and the 390 face cam.

## What it adds

One S-curl strand in front of each ear: from the temple, down past the cheek, ending in a curl that turns out at the jaw. That's the shape the poster has and the shell doesn't.

**The shape:**
- **The strand:** a tapered, slightly flattened tube (4.6 cm → 2.5 cm wide, 1.6 cm deep).
- **Where it lies:** on the shaped v3 face (`v3HeadPoint`), so it never cuts the cheek. It stands off 6 mm at the temple and 30 mm at the jaw, so it hangs free.
- **The wave:** an S in φ (2.6 half-waves, ±.085 rad), flaring out 0.05 rad toward the end, with a gentle twist through the S so it reads as a curling lock, not a band.
- **The end:** turns out and up (3.5 cm).
- **Colour:** her hair colours (`K.done`, r20 gloss .36 / .3).
- **One mesh per curl:** +2 draw calls when on. One mesh for both made the dart test's inside/outside sign flip (a false −98 mm); one closed tube per mesh keeps it right.

**The throwing side** (head-space x<0) is clamped inside the dart keep-out (`V2MIALIM`) with doc 64's 2 mm margin. It still reads as an S-curl from the front; it just sits closer to the face than her left one.

**Knobs:** `TOPS_MIA72P = {w, t, off0, off1, amp, fq, tw, th0, th1, ph0, flare, curl, m}`.

**Switches:** `TOPS_MIA72=1`, or `?mia72=1` (sticky; `?mia72=0` off). v3 only. **Off by default.**

## Checks (r8 + this patch, `?v3=1`)

| Test | Result |
|---|---|
| `s3-dart-hair-g`, Mia, `TOPS_MIA72=1`, k 0.01, 6 places | **PASS**, 2,164 samples, **17.9 mm**, the same as r8. The curls are never the closest hair |
| Same, off | PASS, 17.9 mm (= r8) |
| Off-state | All behind `V3MIA72()`; off = r8 exactly |

## Honest read

- **Front and close-up:** the face is now framed by two wavy locks, the poster's read. It's the clearest gain.
- **3/4** (the match, the opponent, the creator): the near curl reads as a real S-lock down the cheek.
- **390 face cam:** **subtle**. The curls are there at the face edge but small at that size.
- **Asymmetry:** her throwing-side curl sits tighter to the face (the keep-out). Most people won't clock it, but the poster's are symmetric.

**My call:** a modest win, not a sure 9. **Ship it opt-in for ChatGPT's A/B.** If ChatGPT wants more at 390, the next turn is `w` 0.055 and `off1` 0.036 on her left side only (the throwing side can't grow).

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc72/`:
- `r72_mia_curls_game4.patch`
- this doc

Sheet: `mia72.jpg`.

Local `director-wip`: `wip/director/72/`.
