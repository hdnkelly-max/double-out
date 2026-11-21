# 75b · Flight polish after ChatGPT's blind check

Director (art), Sun 22 Nov. ChatGPT named 12 of 12 blind. Its premium read asked for one polish pass before Career wires the flights. Its rule: the outermost visible wing sections carry nearly all recognition, so each identifier goes there.

**Patch:** `r75_flights.patch` (updated) against **car-prestige @ 8203f97**.
- It applies clean, and also on rel-v3-r8 168b507 with car-prestige merged in.
- `TOPS_FLT75` is still the toggle, and 75b replaces 75 under it.
- Only `tc/prestige.js` art changes since doc 75. The game4 lines are the same.

## What changed

All marks sit on the **outer panel**: the tall back end of each wing, the canvas core x 150–250, y 120–230.

| Edition | ChatGPT | 75 | 75b |
|---|---|---|---|
| **DPNZ** | 99% · 8.5. Fern +20% | Fern | **Fern about 20% bigger**: longer leaflets, a thicker stem, and a tip that reaches the outer corner. It still reads when flights overlap |
| **Worlds** | 95–99% · 8.5. Crown heavier | 76 px crown | **92 px crown**, about 25% heavier: wider spikes, bigger ball tips, a deeper band. Moved up onto the outer panel |
| **Kauri Arms** | 99% · 7.5. Add a pub mark | Wood, cream band | **A big cream pint** (amber beer, cream head) on the outer panel. The cream band moved to the root. It reads from either angle |
| **Trans-Tasman** | 90–95% · 7. One big motif, not crossing stripes | Black and green split, gold seam | **The Southern Cross in gold on green**, the one emblem both flags share, as 5 big stars on the outer panel. A thin NZ-black root band. No stripes |
| **Tour Card** | 65% · 6.5. Confused with the default; a big metallic silver signature | White, black ink | **Tour blue with your signature as a big metallic silver mark** (a silver gradient with a dark edge), sized to fit any name, plus a silver swoosh. **Blue is the only colour no other flight uses**, so it can't be mistaken for the default's red and black or the white it used to be |
| Default | Keep it plain | Set flight | **Unchanged**: no mark added |

## My read at 1x (`sheet75b_1x.jpg`)

- **Tour Card** moves the most. End-on, it's now the only blue. At 3/4, the silver name reads as a signature.
- **Kauri Arms:** the pint is clear at 3/4. End-on it's still mainly wood, which is fine, because nothing else is brown.
- **Trans-Tasman:** green with gold stars at 1x. Across overlapping wings it reads as "the stars flight" more than a precise Southern Cross. That's still unique, and it's no longer stripes.
- **DPNZ** and **Worlds:** the same reads, a bit stronger.

## Blind check, new shuffle

The orders differ from doc 75 and from each other.

| File | What |
|---|---|
| `doc75/name75b_end_blind.jpg` | End-on, A–F, no key |
| `doc75/name75b_q34_blind.jpg` | 3/4, A–F, no key |
| `doc75/name75b_key.txt` | The answer key |

The six options are the same as before.

## Other files

`doc75/flights/` holds the 75b textures (front, back and shop swatch per edition); `flights75b.jpg` shows them together. Sheet: `sheet75b_1x.jpg` (75 vs 75b, end-on and 3/4, v3).

## Checks

| Test | Result |
|---|---|
| Close-up harness, all five, v3, 390 + 360 | 0 page errors; edition textures never freed (5 clear-and-restick cycles) |
| Off-state | `TOPS_FLT75=0` = the first-pass art |
| Cost | Unchanged |
