# Hayden dark render: lighting recipe (Director, 8 Dec)

Finding (hayden_v4_grip.glb, neutral studio render, sRGB means):
- Face 186,155,138 is fine. Skin is not the problem.
- Polo 64,58,51 and trousers 58,51,42 are the problem. Charcoal cloth sits near black before the pub lights touch it, so the body loses its silhouette against dark venue walls.
- Base-colour textures: skin 95,78,66, cloth very dark. Roughness map G about 0.83 so cloth and skin are matte, not shiny. Materials: hayden_skin, hayden_hair, hayden_cloth. Metallic is about 0.04, no issue.

Recipe (ChatGPT 8/10 SHIP WITH CHANGES, a first draft of mine was too strong and is corrected here):
1. Textures: use hayden_v4_grip_lit.glb (skin gamma 0.97, hair 0.90, cloth 0.84). Polo reads dark grey, not black, shirt about 90, trousers about 75.
2. Front fill: one soft DirectionalLight, near-neutral white 0xfff8f0, intensity 0.45, from camera-left and above, no shadows. Same rig for every character, do not tune per player.
3. Hemisphere ground colour: lift 0x3a2a1a to about 0x4a3a2a (modest).
4. Emissive lift (TOPS_TRLIT): do not raise. Start at 0.15 for cloth and 0.05 to 0.10 for skin and hair, test before going higher. Too much makes him look self-lit and flat.
5. Exposure compensation for venues under 0.9: off for now. Add only if a pub render still reads dark after 1 to 4.
6. Check texture colour space (sRGB) and tone mapping before adding anything else.

Gate: view real pub renders at aim, release and follow-through before shipping. The neutral render supports the diagnosis but does not prove the in-game fix.
Same method for the cast: mattgrade.py in cast_matt (dir-matt-pass).
