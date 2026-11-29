# Experience builds: exp-s4-polish (behind ?s4=1)

Branch `exp-s4-polish` = `eng-s4-screens` (6847b7c) + merges of `eng-s4-match` (score bug) and `eng-s4-walksong` (walk-ons).

| Piece | ChatGPT | Old v new | Q&D test |
|---|---|---|---|
| A · design-QA punch list (16 items + Best leg offline) | 9.1, ship | `sheet_polish.jpg` | `tests/s4-polish.js` |
| B · TV-bug walk-on (`tc/walkon.js`) | 9.2, ship | `sheet_walkon_built.jpg` | `tests/s4-walkon.js` (updated) |

**Where the code is:**
- `tc/s4polish.js` and `tc/s4polish.css`: all the punch-list fixes that sit on Engine's screens. The town door cards are styled inside `#s4Town`'s shadow root.
- `tc/polish/v_dairy.jpg`: the dairy header, inlined by `build.js`.
- Small edits to Engine's files:
  - `tc/s4bug.js`: `short()` and the Tūī Downs RSA name in the strip.
  - `tc/s4set1.js`: Season 4 footer, tile catch, testers fold.
  - `rb/s4hub.js`: empty ring.
  - `tc/walkon.js`: the TV-bug entrance.

**Release gates still open (ChatGPT, Q&D):**
- Real-device YouTube playback at 360.
- Skip input safety: a skip tap never starts a throw.
- Throw frame time with the walk-on up.

## First open (Hayden priority, 30 Nov): ChatGPT 9.1, ship
`sheet_firstopen.jpg`, old (what a phone showed) v new. Test: `tests/s4-firstopen.js`.

**Cause:**
- The Season 4 dress came from the last scripts on a 4.6 MB page. On a phone the old static loader, sign-in and Season 3 welcome painted first.
- The S3 welcome, made mid-page, was never dressed at all.
- Under `?s4=1`, if storage was blocked, the S4 files read their flag as off.

**Fix:**
- `tc/s4boot.html`, injected into the head by `build.js`:
  - reads the flag before the first paint, URL first;
  - gives the loader its Season 4 look from frame one;
  - keeps any undressed screen under the S4 loader (`html.s4-wait`), with a safety release at 6 s.
- Every S4 file's flag also honours `TOPS_S4BOOT`. Engine: `tools/town/patch_engine.py` writes the town flag; please add the same there.
- Dressing now happens whenever a screen appears, not only through the wrappers:
  - `s4set1` dresses `#login`;
  - `s4set4` dresses an existing `#s3Wel`.
- The sign-in is lighter.
- Inside an app's own browser, the sign-in shows an Open in Safari card. The same card appears after a 7 s stall.

**Not fixed, for Engine:**
- Google's `redirectTo` is `origin + pathname`, so `?s4=1` is dropped on the way back from Google. The stored flag covers it unless storage is blocked.
- Keep `?s4=1` on the redirect, if Supabase's redirect allow-list permits a query string.

## C · Set 5 redesign, built (exp-s4-polish 2e66e85, 7229a26)

Sheets: `sheet_set5_built.jpg` (8 pairs, old v new) and `sheet_set5_review.jpg` (review build v fixed). ChatGPT scored the build 8.9 and the fixes below are in. Test: `node tests/s4-set5.js .` passes at 390x844 and 360x740, and `?s4=0` is unchanged.

Files: `tc/s4set5.js`, `tc/s4set5.css`. They only dress the game's own screens and keep its buttons and handlers.

1. **Money match offer.** `moneyMatch()` now shows an offer before it starts anything:
   - the purse (`MM_PAY[tier]`), you v a regular (silhouette) with an average range from `TIERS`;
   - win and lose lines with the real bank maths, no entry fee;
   - Play money match, or Not tonight.
2. **Money match in play.** The strip reads "Money match · back room" with a purse chip. The bug tab reads "$30 to the winner".
3. **Dart compare.** When you look at a dart that isn't yours:
   - the hero shrinks to a strip;
   - next comes yours v this at the same scale, with a Maker, Weight, About and Price table;
   - then Buy & equip, "Leaves $X in the bank";
   - all of it fits in the first view at 390 and 360.
4. **Promotion card.** Full-bleed venue plate, ladder, and cells for grant, field average and format. It uses the game's own See what's on button.
5. **Trans-Tasman post.** A gold "Once a year · Brisbane" tag, "Reach the semis. Go to the Palace." and its own green-and-gold oche art (`s3/plates/tt_oche`).
6. **Q-School wait.** A poster card:
   - week and weeks to go;
   - cells for Tour Card, your level and the trip cost, $3,700 (entry plus travel, from the event);
   - the tour budget against the cost;
   - the game's button, in the first view.
   - On short phones the Tour Card rule line steps aside while you wait.
7. **Exhibition invite.** The nickname is the hero, then his average, the cells and Accept / Not tonight. There is no photoreal mini card.

Brisbane and Leicester are the game's own event data (`tc/circuit.js`). They are international host cities, not local suburbs, so I kept them.

Open: the locked-dart compare. The game's lock card is kept as it is.
