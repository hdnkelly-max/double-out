# Creator hero: framing and exposure (Director, for Experience)

Recommendation: remove the "Start from" row of five toy avatars entirely, no portrait chips. ChatGPT agrees: chips would imply a choice that is not there. The base model lives in the Character row; customisation is real, presets are not. If Hayden wants a quick start later, add a Randomise button, not a second row of faces.

Still: creator_hero_still.png (780x600 = 390x300 @2x), creator_before_after.png. ChatGPT 8.8/10 SHIP WITH CHANGES, changes applied (camera 12% back, 16 px above hair, rim light added). Verify in the real 390x300 pane before shipping.

## Framing (stands for the player's own model, 1.78 m)
- Pane aspect 1.3 (390x300). Straight on, level, no side offset, relaxed stand pose (no dart, no fist).
- Visible height 1.39 m: top of frame at 1.856 m, bottom at 0.466 m (head top sits 16 px, about 5.5%, below the top edge; frame ends at the waist/hip).
- Frame centre height 1.16 m. For a vertical FOV of 30 deg the camera is about 2.6 m from the figure; scale the distance if you use another FOV.
- Figure horizontally centred, hands and arms inside the frame.
- Stage: flat matte charcoal #1C1D21 behind the figure. No pub background, no gradient, no floor texture, no props.

## Exposure and light (the creator was overexposed)
- Measured mean luma of the face: before 192/255 (forehead blown), after 176/255. Target: face mean at or under 180, no clipped forehead.
- Key: warm 4200K (about 1.00, .84, .68), upper left front, about 35 deg to the left and 45 deg up. Fill: cool-neutral from the right at about 0.3 of the key. Rim: amber from behind right at about 1.4 x the key, so the black polo separates from the ground.
- Key about 40 percent lower than the render default I used for the cast, same as portrait rig v2.
- Skin roughness 0.65 to 0.80 as in the lighting recipe (item 2).
- Blender source: portrait_rig.py hero() (sizes are empirical, see the still). In engine these are directional light ratios, not watts.
