# 85 · Locker hero re-check against doc 82: exp-v3-newlook-430 @ 6dfc77f

Director (art), Sun 22 Nov.

**Build:** 6dfc77f, on 4.30, CI green.

**Compared with:** the doc 82 baseline (22f4dd9).

**Looks:** under `?v3=1` at 390 and 360:
- Hayden's save (Ray, cap, glasses);
- Mia (bun);
- Tama and Dazza.

0 page errors.

**Big Mal** is an opponent, so he never appears in the player's Locker. Tama and Dazza cover the heavy builds instead.

I also read Experience's own sheet (`exp-review-0722: wip/review/lkshadow82_6dfc77f.jpg`). It agrees with mine.

**Sheet:** `lk85sheet.jpg`.

| Doc 82 ask | Verdict |
|---|---|
| **Cast shadow on the locker, down and right, 25–35%** | **Met.** The figure's own silhouette now darkens the locker door and the towel to its right, soft-edged and clearly visible at both widths (code: 32%, offset 7% / 3.5%, blur 4 px). The figure sits against the locker instead of floating over it |
| **AO band low on the figure** | **Met.** The lower body and the off hand darken toward the card bottom, so the figure reads as standing in the space |
| **Warm lamp rim, top left** | **Not met (close).** It's in the code, but at 1x I can't see it on any look. The mask offset is only 2 × 1.5 css px, so the rim is about a pixel wide |
| **Hero shows the closed grip** | **Met.** A closed fist round the dart on every look. The open V pinch is gone |
| **New look card hero is the v3 figure** | **Met.** The card shows the v3 render (Experience's `s3-v3newlook`, 390 and 360), not the grey stand-in. 6dfc77f's "never the stand-in" fix and `s3-slowrig-hero` cover the slow-rig case |

## Exact numbers for the rim (Experience, `rb/s3.css`, `.rb-lkrim`)

| | Now | Change to |
|---|---|---|
| Mask offset (both prefixes) | `2px 1.5px` | **`4px 3px`** |
| Gradient stops | `rgba(255,196,130,.5) 0, rgba(255,184,112,.26) 38%` | **`rgba(255,196,130,.7) 0, rgba(255,184,112,.38) 40%`**. The rest is unchanged |

That gives a 2–3 px warm edge on the cap, hair and raised arm, facing the lamp, at 1x. Re-check after, especially that it doesn't halo the bun.

Everything else is approved as is.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc85/`. Sheet: `lk85sheet.jpg`. Local `director-wip`: `wip/director/85/`.
