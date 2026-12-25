# Two phones, one career: what changes

For the release after Season 5's look. Not in the first one.

## Today
Opening the game writes to the cloud save, even when you do nothing:
- it copies your card list from the server into the save, on every open
- it puts your first name where a career still says "You"
- the pub screen fills in small things the first time (your next opponent, your place)

Each write moves the cloud save on by one. If you are in a match on another phone, that phone's save no longer fits when the match ends. It says "Your other device was ahead", goes back to the cloud save, and the match is put aside. It is kept, on the phone and on the server, but it is not in your career until a person puts it back.

## After
| You do this | Before | After |
|---|---|---|
| Open the game on a second phone and only look | The cloud save moves | Nothing is sent |
| Finish a match on the first phone meanwhile | The match could be put aside | It counts |
| Play or buy something on both phones at the same time | One wins, the other is put aside and kept | The same |
| Open the pub for the first time in a new career | Sent | Sent, once |

Cards, name and the rest still reach the server, with your next match or purchase.

## What did not change
- Two real changes at the same moment: one wins, the other is kept aside. Nothing is merged.
- A save that can't be sent stays marked on the phone and is sent again.

Tests: `s4-name-adopt` (two phones), `s4-quiet-save` (nothing a player does is taken for nothing), `s4-v3-recovery` part 11 (the game never marks a clean save by itself).
