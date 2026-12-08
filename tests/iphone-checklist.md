# iPhone release checklist (Quality)

Run on every change that touches a screen (layout, CSS, dock, overlay, prompt, camera framing):

    node tests/iphone-checklist.js            # about 3 minutes, one command, exit 1 on any FAIL
    PASS2=1 node tests/iphone-checklist.js    # the second pass, about 1.7 minutes: hub, title, penthouse, Customise, friends board (Mates)
    SIZES=390x844 node tests/iphone-checklist.js   # one size, about 1 minute
    TAPS=1 node tests/iphone-checklist.js     # also print every tap target found
    STRICT_TAPS=1 node tests/iphone-checklist.js   # tap targets under 44px become FAIL

Screenshots land in `/tmp/iphone-checklist` (override with `SHOTS=`). Look at them when anything fails.

## What it does

Three sizes, 390x844, 390x600 and 360x640, each with a real 34 px bottom safe-area inset (the game reads it as
`env(safe-area-inset-bottom)`). Five screens per size: Hub, Shop, match start, match intro card, match in play.
Each screen is checked twice: normal, then after an 86 px drop in viewport height (the Safari dynamic toolbar). In the toolbar
state the bottom inset is set to 0, because Safari's bar covers the home indicator (assumption, not yet confirmed on Hayden's phone).

| Check | Rule | Result |
|---|---|---|
| BAND | no near-black strip of 8+ rows at the top or bottom edge that sits against brighter content | FAIL |
| DOCK | in play, the scoreboard (#s4bug) ends on the last row of the screen | FAIL |
| INSET | no button or link centred inside the 34 px home-indicator zone | FAIL |
| OVERLAP | in play, no tutorial pill or toast over the scoreboard | FAIL |
| OVERLAP | in play, a pill reaching more than 12 px into the player pane | WARN |
| TAP | visible tap targets with a side under 44 px | WARN (FAIL with STRICT_TAPS=1) |
| IMG | a visible image that failed to load | WARN |

## Known limits (be honest about these)

- It cannot reproduce Safari's real 100vh/100dvh behaviour, the compositor, or the colour of the area behind the page.
  A PASS here is necessary, not sufficient. Hayden's phone stays the last check for any screen change.
- The walk-on picture is not rendered in the headless rig, so the "start" screen is the intro card. Walk-on framing
  needs the phone.
- The "TAP TO START" button on the intro card is behind the intro's tap trap and is not counted as a tap target.
- A band check measures darkness, so a dark UI that is dark on purpose (the header, the dimmed intro scrim) is not
  flagged: only a strip that is darker than the content next to it.

## Proof it catches the bug

Run against v6.26 (src b76ebc61), before the dock fix, it FAILs at 390x844 with `DOCK ends at 804 of 844`,
a 40 px bottom band, and the 76 px black cinematic bars at the match start. Against v6.27 it passes.

## Wiring into the release gate

Not done: the CI file (`ci.yml`) is not changed without Hayden's say. Until then Delivery QA runs the command by hand
on any screen change and pastes the last line (`iphone-checklist PASS (n warning(s))`) into the release note.
