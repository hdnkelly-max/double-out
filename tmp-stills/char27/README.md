# Character scale and framing art (10 Dec), Hayden, Tui Shed light
Transparent PNGs rendered from hayden.glb (idle rest pose) through the Tui Shed light rig (values in director/27):
- A_full.png: full body, 1.8 m, 674 px wide source at 4000 px tall render.
- B_waist.png: head top to hip, 946x997, for the hub-less foreground use and match-won header.
- C_bust.png: head to mid chest, 520x548, for frames and chips.
- hub_ABC_mock.png and won_ABC_mock.png: MOCKS, unverified (PIL composites). Engine to verify in game.
Pose: rest pose only. The animation clips (victory, pump, idle) did not bind to the rig in Blender, so a celebration pose has to come from the in-game rig.
Shirt is the grey polo of the hub figure. Recommend the TOPS kit (see doc 27).
Rebuild: blender -b -P r27.py -- idle 0.5 full out.png 3000 4000, then crop by alpha bbox (B = head top to 56% of height, C = to 30%).
