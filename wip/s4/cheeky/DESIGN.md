# Cheeky moments (Experience, S4, behind ?s4=1)

Hayden (via Producer 18:40): TOPS is a private game between adult mates; more cheeky, crude humour. Not a launch blocker.

## Hard lines (all three pieces)
- Nothing explicit, ever. A gag is implied: a censor bar, a spinning flight, steam or a well-placed object covers it. Cartoon, never graphic.
- Fictional characters only: Director's Boys' Trip crew (No. 145-156 set). Never a real mate's character, never a real pro.
- The drug gag is a sugar joke: a sugar bowl and spoon in shot, no notes, no cards, no powder elsewhere.
- No brands or logos. Tūī Downs and the Kauri Arms are fictional; no real local places.
- A **Cheeky mode** switch in Settings, ON by default, turns every piece off (for kids around or at work).

## 1. The default 180: "The Helicopter"
- When to show: on a 180 by you, when your Locker's 180 slot is empty (the default). Any other 180 celebration you equip plays instead. The Helicopter is listed in the Locker as an owned celebration, so you can pick it back.
- What happens (2.0 s, a tap skips it): it plays in the camera pane only (your half of the screen), never over the board. The chibi player turns to the crowd, hips swinging. A big spinning TOPS flight covers the area, with motion rings and a CENSORED tape strip across it. The caller's "ONE HUNDRED AND EIGHTY!" plays over it, and a crowd line by level (Pub: "Put it away, mate!"; Club: "Not in the club rooms!"; Palace: the referee's cough).
- Timing: after the third dart lands, so nobody is aiming. A tap is swallowed and never becomes a throw. Everything is disposed of after it plays.
- Art (Director): 3 frames on transparent PNG/WebP, 600x600: (a) wind-up, back to camera, shirt in the player's kit colour (left neutral for tinting); (b) mid-spin with the flight covering everything below the shirt; (c) the bow. Plus the flight sprite and the CENSORED tape as separate layers.

## 2. House moments (Home tab)
- When to show: about 1 in 8 Home opens. At most once a day, never two the same in a row, never in the first week or during the tutorial, never over a sheet, the welcome or a reward.
- What happens: a postcard-sized vignette drops over the house view with a one-line caption and one button ("Kick him out" or similar). A tap anywhere closes it. No money, items or stats change.
- Set (8; ChatGPT picks the best 6):
  1. Asleep on your couch in a road-cone hat, cans stacked into a pyramid.
  2. Legs sticking out of your fridge, a block of cheese in his mouth, the fridge light glowing.
  3. "Sugar": hunched over the coffee table with a sugar bowl, a spoon and sugar on his nose, looking guilty. Caption: "It's sugar. For his coffee. Which he doesn't drink."
  4. Darts in your telly and the wall around the board, the board itself untouched.
  5. Singing in your shower into a shampoo bottle, steam covering everything that matters.
  6. Mowing your lawn at 2am in jandals and a sombrero.
  7. Asleep in your bath, fully clothed, cuddling a kebab.
  8. On the deck, lighting the BBQ with a blowtorch, eyebrows gone.
- Art (Director): each 900x600 WebP in the house interior style, the crew member as a fictional Boys' Trip character.

## 3. Cheeky mode (Settings)
- A toggle in the game's Settings, ON by default. Off: no Helicopter (the 180 falls back to the plain 180 text), no house moments. Kept in the save so it follows the account.

## Decisions after the ChatGPT round (Helicopter 9/10 as default)
- The Helicopter stays the default 180. The risk is repetition, so the crowd line varies by level and the opponent's reaction varies at random. The player looks ridiculously proud throughout.
- Crowd lines: Pub "PUT IT AWAY, MATE!" · Club "We've got a bloody dress code!" · Regional Opens "That's not regulation equipment!" · DPNZ Tour "Someone check his flight dimensions!" · Trans-Tasman "Typical behaviour across the ditch!" · Pro Tour "That's coming out of your prize money." · Palace "Polite cough. We've gone to adverts."
- House moments, the six kept (caption / button):
  1. Kebab in the bath: "Apparently it's his emotional support kebab." / Leave him be
  2. Darts in the telly: "Not a single bloody dart in the board." / Confiscate darts
  3. Sugar bowl: "Three sugars. Still hasn't made a coffee." / Yeah, right
  4. Fridge raider: "Caught him halfway through a block of cheese." / Shut the fridge
  5. 2am lawn mowing: "Council noise complaint. Lawns look mint, though." / Bring him inside
  6. Road-cone hat: "Built a monument. Couldn't build a sentence." / Get the hose
  Cut: the shower (too predictable) and the BBQ (generic).
- Hard line (confirmed): never reveal anything. No anatomy outlines or slips in any frame of the animation. The censoring is the joke.

## Director art briefs (file names Experience's code loads; missing art = that piece doesn't play)
- assets/s4/cheeky/heli_1.webp, heli_2.webp, heli_3.webp (600x600, transparent): the chibi player from behind at the oche in a neutral grey shirt (tinted in code). Frame 1: turned three-quarters to the crowd, hands on hips, proud grin over the shoulder. Frame 2: the same pose with the hips swung left. Frame 3: hips swung right. Below the shirt hem, every frame is covered by the flight (next file). Draw nothing under it, not even an outline.
- assets/s4/cheeky/heli_flight.webp (420x420, transparent): a big TOPS dart flight in red, front-on, centred, made to spin in code, with its own motion ring.
- assets/s4/cheeky/heli_tape.webp (520x120, transparent): a yellow CENSORED tape strip, slightly crooked, with hand-lettered black text.
- assets/s4/cheeky/hm_kebab.webp, hm_telly.webp, hm_sugar.webp, hm_fridge.webp, hm_mow.webp, hm_cone.webp (900x600, opaque): each in the house interior style at the stage's lighting, with one fictional Boys' Trip crew member doing the gag above. No real mates or pros, no brands, no notes or powder beyond the sugar bowl and spoon.
