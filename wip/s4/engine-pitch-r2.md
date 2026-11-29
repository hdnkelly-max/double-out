# Season 4 · Engine pitch, round 2: The Big Stage, bigger

Engine (TOPS 2), Sun 29 Nov · planning only, no code · builds on `engine-pitch.md` (round 1) and lines up with Director's round 2 (*Make Your Name*)

> **"Win a final and the whole place goes off."** Director's ceremonies, nickname and rivals are the *what*. This is the *how* on a phone, and how big it can go.

All of it keeps the same guards:
- the aim, pull and throw camera, timing and maths never change;
- nothing new runs on the throw frame;
- every set piece skips on a tap;
- opponents stay fixed by level.

FPS figures are **estimates** from our measured budgets: a v3 figure is ~124k triangles and ~90 draw calls; our throttled test profile is 4× CPU. Each stretch idea has a prototype that proves it before we commit.

---

## 1 · The Big Stage, pushed further

### 1a. Finals that feel like finals, before, during and after

Hayden won a Season 3 final and got money and nothing else. In Season 4 a final changes the whole night.

**Before the match (every final)**
- The MC's line changes: "…for the **title**".
- The walk-on runs long (6–8 s, tap to skip) with your song.
- The house lights dip, the crowd is at its biggest, and the opponent walks out second.
- **The trophy sits on a plinth on stage, in shot all match.**

**During**
- The caller says "**Game shot, and the championship**".
- The booth reads the stakes ("one leg from the Kauri Cup").
- The crowd stands for match darts.

**After: the ceremony, scaled by event** (Director's prizes; Engine builds the stage)

| Event | What you see (8–20 s, skippable) | What stays in the world |
|---|---|---|
| **Pub** (League night, Kauri Cup) | Shaz hands you the battered pint-glass Kauri Cup and a pint across the bar. The locals bang the tables. A camera flash. | **Your photo goes on the Kauri Arms wall**, rendered from that moment and hung in the pub for every later visit |
| **Club** (RSA) | The president's handshake and the engraved shield, under the club lights | **Your name painted on the RSA honours board** (texture), visible from the oche |
| **Regional Opens** | First on-stage trophy lift; a confetti burst; the local paper's front page drawn from the lift frame | The front page in your Locker |
| **DPNZ Tour** | Podium of three; you lift the silver trophy; streamers | A podium photo; the Order of Merit trophy beside it |
| **Trans-Tasman** | The fern and the Southern Cross flags on the LED wall; lift with pyro jets; the half of the crowd that booed you goes quiet | The shield; the flag frame |
| **The Palace** | The full sequence below | **The Sid Waddell Trophy in your cabinet** and the hub, all season |

**The Palace ceremony, shot by shot (~20 s)**
1. The winning dart in superslow replay (we already know its flight, so playback is free).
2. Your face pane erupts.
3. A wide shot: 3,000 on their feet.
4. You walk to the trophy table and the camera tracks behind you.
5. The handshake with the beaten finalist (rival line).
6. **The lift**, with gold ticker tape from the roof, confetti cannons, the LED wall and fireworks.
7. A crowd chant of your nickname.
8. A 6-shot montage of the match's best darts.
9. A front-page freeze frame that becomes your moment card.

**Engine pieces**
- **Ceremony stage system**, shared with between-match scenes: set, figures with poses and moods, camera path, captions, VO.
- **Trophies** modelled in code: a lathe profile plus engraving, one per event (6 models), the same models as the cabinet.
- **GPU confetti and ticker tape**: one instanced draw call, ~2,000 pieces animated in the shader.
- **Photo capture**: render to texture, then saved as a small image in the save. It feeds the pub wall, the honours board, the front pages and the moment cards.

**Cost**

| | |
|---|---|
| Phone | Ceremonies run where no throw happens. Confetti is 1 draw call and ~4k triangles: under 0.5 ms (estimate). A full Palace scene with crowd and two figures is about ~200 draws, the same as a Worlds match. |
| Download | ~0.3 MB of code-built trophies, set dressing and confetti atlas; MC and crowd audio from the round 1 packs; photos ~20–40 KB each in the save |
| Size | **L** (stage system M; 6 ceremonies with Director's beats M; photo memory S) |
| Risk | Low on tech. Medium on save size (cap ~12 photos, downscaled). The ceremony must never change the result or money flow (Career's numbers). |

### 1b. The nine-darter

Real standard: 180, 180, then 141 (T20, T19, D12). The camera never moves during your aim, so everything below is sound, light, crowd and **after-the-dart** shots.

| Beat | What happens |
|---|---|
| First 180 | The usual roar |
| Second 180 (6 perfect darts) | The crowd **stands and stays standing**; the booth says "nine-dart watch"; the caller's "you require 141" is held a beat longer |
| Dart 7 (T20) lands | The crowd goes **silent**; house lights dim to the stage; the heartbeat (we have it) comes up; the opponent sits down in the back of shot |
| Dart 8 (T19) lands | A collective intake of breath; then only the heartbeat and your breathing |
| Dart 9, on target | Silence, then **the place goes off**: everyone up, ticker tape, the opponent shakes your hand (any level), "NINE DARTS!" over the LED wall, a superslow replay of all 9 darts, the moment card, the news headline |
| Dart 9, miss | A groan of 3,000, then applause; "so close" replay of darts 7–9; the "8 perfect darts" badge |

It works at every level: at the Pub, the locals stand on chairs. It also fires the same sequence on 7 or 8 perfect darts in any leg that can still be a nine.

**Cost**

| | |
|---|---|
| Phone | Audio and lighting only during the darts; replay afterwards |
| Download | ~0.4 MB (hush, breath, eruption and groan layers, 3 sizes) |
| Size | **M** |
| Risk | Low. The test is that no camera move or delay happens while a throw window is open, and replays wait for the leg to end. |

### 1c. A crowd that knows your nickname and your song

**Your name, chanted**
- The MC's name clip (round 1, option D: generated once per player) is layered into a crowd chant.
- 12–16 copies with small pitch and timing offsets, a room reverb and a stadium echo give "HAY-DEN! HAY-DEN!" in your actual name.
- Nicknames work the same way: Director's earned "The Cannon" or "Houdini", or your own.
- The chant comes from the near rows at the Pub and the whole arena at the Palace.

**Your song**
- Walk-on tracks are cut Sky-style: hook under the MC, full on your name.
- **The crowd claps on the beat** (we know each track's tempo) and, from the Opens up, sings the hook back. It's a recorded "oh-oh" crowd layer per track. We own the tracks, so no licensed songs.
- After your 180s at the Palace, the hook comes back from the crowd.

**They remember**
Within the season, the crowd at a venue you've won at greets you: "Kauri Kid!" signs and the photo on the wall. Rivals get booed there.

**Cost**

| | |
|---|---|
| Phone | Audio only, made once when your name clip arrives (an estimated ~50 ms on a phone with the Web Audio offline renderer), then cached |
| Download | Your name ~30 KB; crowd sing-along stems ~0.2 MB per walk-on track; clap timing is data |
| Size | **M** |
| Risk | Medium on taste: a synthetic chant must not sound robotic. That's the first thing the prototype below proves. |

---

## 2 · Two big stretch ideas only Engine can do on phones

### Stretch A · **"From the Oche": play the whole career in first person**

**What you see**
- You stand at the oche in your own body.
- Your hand and dart are in the bottom right, the board at its real 2.37 m, and the crowd at the edges of your vision.
- Your opponent stands beside you, waiting.
- When you pull, you see your arm draw back. On release the dart leaves your fingers.
- The face pane goes, because in first person you **are** the face pane.
- Between visits the TV cameras cut in as normal. On your turn you are back in your own eyes.

**Why it's big:** none of the darts games we looked at play from your own eyes. It's Hayden's long-standing "first-person view feel" ask, and it's what makes a Palace night feel like standing there.

**The protected throw**
- The aim, sway, timing window and landing maths stay **identical**.
- First person is a camera and a hand, not a new throw.
- The aim must map to the same board point: aim through the board's own plane, and give the touch → aim mapping the same screen-space scale as today.
- If the prototype shows people aim differently in it, it ships as an **optional** view or not at all.

**Cost**

| | |
|---|---|
| Phone | **Cheaper than today.** One camera instead of board view plus a face-pane second render. We already have a first-person figure (`fpFig`, ~20 draws). Estimate: −10% to −25% frame time in a match. |
| Download | ~0 (existing rig and hands) |
| Size | **M** to prototype; **L** to ship (hand animation polish through pull and release, dart in hand at that distance, and the TV-cut logic around it) |
| Risk | **High:** it sits on the protected throw. |

**How we prove it first (prototype, behind `?fp=1`, not shipped)**
1. **Same maths, proven by test.** A new `s4-fp-identical` test drives the same touches through both views and requires byte-identical aim points, timing windows and landings over 10,000 scripted throws.
2. **Same feel, proven by people.** Hayden and David each play 3 Pub nights in each view, blind to which is "new". We compare averages, perfect-release rate and double %; it passes if the gap sits within normal night-to-night variation. We also ask one question: "which felt more like being there?"
3. **Phones.** It holds 60 fps on Hayden's iPhone and David's Android, and on the 4×-throttled profile beats today's view.
4. **Comfort.** No nausea: the camera stays rock-steady during aim, with only the hand moving.

If 1 fails, it's dead. If 2 shows a real accuracy shift, it stays a hub "photo mode" view and never a play view.

### Stretch B · **"The Entrance": walk out through the crowd, then face-off**

**What you see**
- On finals and big nights, the walk-on becomes a 10–14 s event:
  - The tunnel, smoke, your song's hook, the MC: "…**The Cannon**, HAY-DEN KELLY!"
  - **You walk through the crowd.** A tracking shot over your shoulder down a walkway lined with fans: hands out for high fives (the near rows really touch your hand), phones up filming, fancy dress at the Palace, signs with your name, a few boos if it's the rival's town.
  - **On stage, the VS face-off:** you and your opponent nose to nose at the oche. A tale-of-the-tape card shows averages, head-to-head, titles and the rival's line. The camera orbits both figures, v3 faces in close-up. The opponent does his signature stare (PERS23). The MC: "Let's… play… DARTS!" Then the bull-up.
- The same walk-through for the opponent, booed or cheered.

**Why it's big:** it's the single most "this is TV" moment, and only our engine can render 3,000 fans plus two full figures in your own browser.

**How**
- **Crowd:** the round 1 sprite crowd (1–2 draw calls) for the stands.
- **Near rows:** 16–24 **low-poly Vinyl fans**, about 3–6k triangles each with merged meshes and 1–2 draws each, made from our rig. They play a high-five reach toward your hand, so near-row fans really hit it.
- **Face-off:** the existing v3 figures and PERS23 moods; the card is an Experience overlay.

**Cost**

| | |
|---|---|
| Phone | Walkway: sprite crowd ~2 draws + 20 near fans × ~1.5 = ~30 draws, ~100k tris + you (~90 draws, 124k) ≈ **~140 draws, ~250k triangles**, under the match budget. Face-off: two figures ≈ ~180 draws, the same as a match. Estimate: 60 fps mid phone, 30+ on the throttled profile. |
| Download | Low-poly fan rig + 8 outfit variants ~0.6–1 MB; crowd atlas from round 1; walkway set built in code |
| Size | **L** (low-poly fan rig, near-row reach, walkway per venue size, face-off camera; the card is Experience) |
| Risk | Medium: fill rate with smoke and crowd on old Androids (device-tier scaling); length fatigue (finals and big nights only, skip on tap, short version on league nights) |

**How we prove it first (prototype)**
- One Palace walkway with 3,000 sprite fans, 20 near fans and a face-off against Big Mal, behind `?entrance=1`.
- **Gates:**
  1. 60 fps on Hayden's iPhone and 30+ fps on the throttled profile, measured with the hub-fps tool;
  2. download added ≤ 1.5 MB;
  3. Hayden watches it 5 times in a row and still doesn't skip by the fifth (fatigue check);
  4. Director signs off the near fans in Vinyl style.

**Not picked as the second stretch:** the full stage camera director. It's strong, but it's an evolution of round 1's piece 7 (TV cuts between darts), so it stays in the core package. The Entrance and the nine-darter both use it.

---

## 3 · Build order: the first ship already feels different

Prototypes A and B run **in parallel from day one behind flags**, so the big calls are made with evidence before they're built.

**Ship 1, "Night One" (what every returning mate sees in their first 10 minutes)**
1. The MC says **your name** (generated once).
2. The pub crowd chants it.
3. The caller additions ("game shot and the match").
4. The walk-on cut to your song's hook, with the pub clapping on the beat.
5. A pub crowd that reacts (roar, groan, "ooh" at missed doubles).
6. The **Kauri Cup ceremony**: the cup, the pint, **your photo on the pub wall**.
7. The **nine-darter sequence** at every level.
8. The title replay.

That's a different game by the end of night one, at **≤ 2 MB** extra download.

**Ship 2, "The Climb"**
- The crowd ladder venue by venue (Club → Opens → DPNZ).
- The finals package per level: honours board, front pages, podium.
- The career-aware booth.
- Opponent personalities and the rival from Director's triggers.
- The crowd that remembers you.

**Ship 3, "The Palace"**
- 3,000 fancy-dress fans.
- The Sid Waddell Trophy ceremony.
- The crowd singing your hook.
- **The Entrance** (if its prototype passed).
- **From the Oche** as an option (if its prototype passed), or as photo mode.

**Tests that ship with it**
- `s4-throwguard`: no camera move, replay or ceremony while a throw window is open.
- `s4-fp-identical`, if A goes ahead.
- `s4-fps` with a full Palace crowd, throttled.
- Per-pack download caps.
- `s4-lines`: every fact the booth cites is true in the save.
- A ceremony test per event: the right trophy, the photo saved, and the money and points unchanged.

## Calls for the debate

1. Generate each player's name and the crowd chant once on the server (Supabase function, ElevenLabs key kept there): yes or no?
2. Walk-on length: 6–8 s on finals, 10–14 s with The Entrance on title nights, short on league nights?
3. From the Oche: prototype now with the go or no-go rule above?
4. The Entrance: prototype now?
5. Photo memory in the save (~12 photos): OK for save size and cloud sync (Career and Q&D)?
