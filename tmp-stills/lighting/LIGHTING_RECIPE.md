# Lighting recipe for Engine (hub and match), Director 10 Dec

Stills: hub_lighting_before_after.png. The AFTER is a mock composite (contact shadow added on the hub screenshot), not a live render: my in-page test of light changes produced no visible change in the hub, so values below come from the scene probe on src 1c17571d (tops_rebrand=1, no flags), not from a verified in-game result. Engine verifies in game.

Scene probe (current): pub spots about f3c17c (about 3700K) at x +2.3, y 3.1 (right, front, above); fee9d2 spot at x +0.55; character rig: hemisphere fef0e6 0.36, key directional fee2c4 0.95, rim fed6d0 0.26, two red fe3a30 spots. No shadows anywhere.

1. Hub character looks pasted on the floor: add a soft contact shadow. Radial blob under the feet, about 0.95 m x 0.7 m, black at 0.55 centre to 0 at the edge, depthWrite off, offset about 0.1 m away from the nearest pub spot (spot is right and in front, so shadow falls left and slightly back). No shadow map needed, one textured plane per figure, parented to the figure root.
2. Match characters not lit like the room: key colour 3800K to 4200K (about ffd2a4 to ffdcb4, today fee2c4 is close), key from the same side as the pub spots (right, front, above), key intensity about 0.8 of today (x 0.84 in my test), rim kept warm (ffc080) from behind, keep hemisphere fill. Same shadow rule as the hub.
3. Skin roughness clamp 0.65 to 0.80 on head, neck, arms and hands. The hub character's forearm and hand look washed yellow-green: check the skin material (likely over-bright warm light on a low-roughness skin).
4. Creator: exposure down about 15 percent (face 192 to 176 of 255), see CREATOR_HERO.md on dir-portrait-rig.

## STATUS: AFTER IS A MOCK, UNVERIFIED
hub_lighting_before_after.png AFTER is a composite (contact shadow and warm grade drawn in PIL), not an in-game render. Engine to verify in game.
