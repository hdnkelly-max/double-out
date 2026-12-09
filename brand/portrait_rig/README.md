# Portrait rig (Director, 10 Dec, doc item 1)

Finding: Hayden and the Tripo cast (Matt, Aroha, Graham, Tane, Priya) render as realistic bobbleheads on a grey ground, while generic opponents (Big Mal, Tama, Shazza, Dave, Pete) are the older toy models on a black ground with a face-filling crop. Same function (V.portrait / headshot()), three looks.
Before captures: src 1c17571d (rel-6.42), tops_rebrand=1, no URL flags. See portraits_before.png, hub_before.png, creator_before.png.

Rig v2 (ChatGPT 8.5/10 SHIP WITH CHANGES, changes applied):
- Camera: FOV 26, straight on, head height at 1.78 m.
- Crop A (256 and 48 px, intro card, picker): span 0.42 m, centre 0.125 m below head top.
- Crop B (24 px HUD chip): span 0.29 m, centre 0.095 m below head top, face first.
- Key: area light upper left front, 4200K (1, .84, .68), 220 W; fill cool-neutral right 70 W; amber rim behind right 150 W.
- Background: matte charcoal #1C1D21, no gradient or border.
- Run: python3 portrait_rig.py <matt|aroha|tane|graham|priya> out.png [span dz]
Stills: portraits_before_after.png (round 1), portraits_rig_v2.png (final), portrait_A_*_256.png, portrait_B_*_128.png.
Open decision (needs TOPS 0 / Hayden): legacy toy opponents. ChatGPT: lighting alone will not fix them, rebuild them in the bobblehead style keeping hair, face and build. That is a new-character job per opponent.
Cast heights stay at today's 1.78 m; dir-cast-fit stays held.
