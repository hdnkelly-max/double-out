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
