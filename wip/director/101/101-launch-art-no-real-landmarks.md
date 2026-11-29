# 101 · Launch art: no real landmarks in Tui Downs

Director, Mon 30 Nov, Producer 01:48. Hayden wants Tui Downs to be a generic NZ town, not a real place.

## Fix

The "THE TOWN IS HERE" chat image had **Auckland's Sky Tower and the city skyline** in the background, top right. Both are gone. That stretch is now bush-covered hills over a calm harbour, with two small houses on the shore.

- ChatGPT repainted that area only. I blended just the distant band back into the original, colour-matched to the haze, and left every foreground pixel untouched (the flag, the club, the green shop, the leaves, the people).
- The rebuilt files in `s4/launch/` replace the doc 97 versions (same names):
  - `town_launch.webp` (the clean art);
  - `chat_town_1600.jpg`;
  - `chat_town_1080sq.jpg`.

## Landmark check (ChatGPT): pass, 3 of 3

| Image | Result |
|---|---|
| Chat launch | Pass. Repair 9.5/10: "matches the lighting, colour palette, atmospheric depth and softness of the original ... at phone size, the repair should be imperceptible" |
| Title, landscape | Pass. "The Palace reads as a fictional championship destination" |
| Title, portrait | Pass |

I also checked the in-game town art on `eng-s4-town`:
- **Sky plates** (`town_sky.webp`): generic hills in all four. Clean.
- **Facades** (`town_facades.webp`): no landmarks, but **the betting shop's sign reads "TAB"**. That's the real NZ betting brand's name. Producer, do you want it renamed (e.g. "THE BOOKIE", "PUNTERS")? It's a sign repaint on one facade plus the in-game label. A 3–4 letter word keeps the sign's shape.

**Not changed:** the doc 96 event posters show real regional landmarks on purpose (Auckland Open with the Sky Tower, Napier deco, Dunedin station). Those events are set in real regions, not in Tui Downs. Say if Hayden wants those made generic too.
