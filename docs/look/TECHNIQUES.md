# Rendering recipe (24 Dec 2026). Hayden: "no limits, go hard, make it look incredible, so people comment on how great it looks." Extends BRIEF.md; where they differ this wins.

## The bar
A stranger sees one phone screenshot and asks what game it is. Spend as many rounds, samples and passes as it takes: 5 rounds is the floor, not the target. Stop only when a critic with fresh eyes cannot name a cheap-looking thing in the frame.

## 1. LIVING PLATES (venues-a/b/c, home, title render them; light and title play them)
A room is not one flat picture. Per view render from ONE Blender scene with Cycles LIGHT GROUPS and passes:
- `<key>_<view>.webp` BASE: everything lit except the animated groups, 1290 wide (pane 1290x1130). Up to 420 KB.
- `<key>_<view>_a.webp`, `_b.webp`: light-group layers on black (pub: lamps / window and telly; stages: moving beams and wash / crowd phones, LED wall and pyro), half resolution, up to 90 KB each. Runtime adds them: out = base + ka*A + kb*B, so lamps breathe, beams sweep, phones twinkle and the whole crowd lights up on a 180. Light is additive in linear space: decode sRGB, add, then tone map once. Export the groups scene-linear with the same exposure and a documented transform (json: `groups`), so base + A + B equals the full beauty render. Prove that with a difference image. If AgX cannot be split exactly, export with a simple filmic curve the shader can reproduce, and put the curve in the json.
- `<key>_<view>_d.webp`: 8-bit depth (near white, far black, smooth, half res, up to 40 KB) for a 6 to 12 px parallax shift driven by slow camera drift and aim movement. Clamp at silhouettes; no tearing.
- Foreground card with alpha where it helps (a blurred pint, chair back, crowd heads, barrier): `<key>_<view>_f.webp`.

## 2. FIGURES (light, chars)
- Skin: wrap diffuse max(0,(N.L+w)/(1+w)) with w about .2, plus a dark red scatter band at the terminator: smoothstep(0,s,x)*smoothstep(2s,s,x), s about .3, colour about (.15,0,0) as a start. Better: a small pre-integrated LUT, N.L by curvature, with curvature BAKED per vertex or in a texture (derivative-based curvature shows triangle edges on skinned meshes). Sample the normal map with a higher mip bias for red than green than blue so red light softens pores. Thin parts (ears, nostrils) need a separate baked thickness term: back light times thickness times warm red.
- A skin mask (texture channel) keeps cloth and hair out of all of that. Cloth: sheen at grazing angles, visible weave. Hair: tighter anisotropic-looking highlight. Eyes: roughness near .08, darkened top by a lid shadow, one crisp softbox catchlight.
- ONE real shadow map on the key light, tight to the single figure (1024, PCF soft), so chin shadows the neck and the arm shadows the chest. Self-shadow is the biggest step from toy to photo. Plus baked AO, plus a contact shadow and a soft coloured bounce from the floor.
- Room light from the venue's own equirect: diffuse from its low mips or SH, reflections from PMREM. Match exposure so white cloth on the figure equals white cloth in the plate.
- Edge integration: a hint of the plate's light wrapping over the silhouette (sample blurred plate behind the figure, add at fresnel edge, about 10%), identical grain and blur level, no hard aliased cut-out edge, no halo.

## 3. FINAL PASS (light)
One combined full-screen pass, not a chain: tone curve, 3D LUT per venue (16 or 32 cubed strip texture), vignette, fine grain, faint chromatic softness only at the corners. Colour maths merges into one shader and is nearly free; blurs are what cost, so bloom is the only blur, at quarter to half resolution with a high threshold (practical lights and wire glints only, never skin). Depth of field is baked into the plates, never computed on the phone. Measure; step quality down automatically (bloom, then shadow size, then render scale) before a frame is dropped.

## 4. BLENDER CYCLES (all art)
- AgX with Medium High Contrast look as the grading reference; expose for skin and practicals, never by cranking lamps until they clip. Black point near 0 but with detail.
- Light like a film set: practical lamps IN shot motivate everything; hidden area lights do the work; one key direction; negative fill (black cards) for shape; pools of light with real darkness between; a cool accent against warm. Use LIGHT LINKING to give the dartboard, bar bottles and trophy their own light without lifting the room.
- Haze: one bounded low-density homogeneous volume only where beams are; volume bounces 0; slight forward anisotropy (.3 to .6) so beams glow toward camera; equiangular sampling for spots inside the haze; switch volume scatter off on lights that should not light the haze. Render beams as their own pass and denoise separately.
- Finals 512 to 1024 samples, adaptive threshold .01, OIDN with albedo and normal passes. Clamp indirect about 5 to 10, not direct, so highlights survive.
- Real lens: 50 to 85 mm equivalent, focus on where the figure stands, aperture low enough to separate but not a toy tilt-shift blur across the figure. Rounded or 9-blade bokeh with real highlight discs.
- Materials: three layers of roughness (broad, mid, micro), edge wear from bevel/pointiness, dust in corners from AO, fingerprints and ring stains, slight colour variation between copies. Bevel every edge. Nothing perfectly straight, clean or repeated. Clear varnish over timber, not shiny timber.
- Story detail within 2 seconds of looking: half-finished pint, meat-raffle board, someone's jacket on a chair, chalk dust, gaffer tape on the stage, cable ramps.

## 5. THE PALACE IS NEW THIS YEAR
The World Championship moved this month from the West Hall to Alexandra Palace's much larger GREAT HALL: about 5,200 to 5,500 fans a session, and players walk on over an LED WALKWAY with personal animations. Build that: vast vaulted hall with the rose window and organ wall in shadow, long party tables of fancy dress, a runway of light down the middle carrying the player's name, colours and pattern (deliver the walkway surface as its own mask/UV layer so the game can animate the player's own name on it), stage as the one bright jewel at the end.

## 6. DARTBOARD MACRO (board)
Treat it as a product macro shot: real sisal fibre ends with parallax-scale normal detail, raking key light from upper left so every wire throws a thin shadow, ring light catch on the wires, dart tips pushing fibres aside, shallow falloff toward the edges, and the ring light's reflection running along a tungsten barrel as it rotates in flight.

## 7. MOTION SELLS LIGHT (light, feel, moments, title, ui)
Something in frame always moves a little: dust in a beam, lamp sway, beam sweep, crowd bob, specular travelling along a trophy or a card foil. Quiet by default, big on the big moments. Respect reduced motion.

## 8. CRITIC LOOP (everyone)
An independent art critic scores all out/look-* output. Before each round read `/home/claude/critique/<your name>.md` (it may not exist yet) and fix its P1s first. Pass mark 9/10 against commercial games.

Sources: GPU Gems ch.16 (wrap and scatter values); Penner and Borshukov, Pre-Integrated Skin Shading; MJP, An Introduction to Real-Time Subsurface Scattering; geturna.com volumetric guide for Blender 5; better-design.com three.js postprocessing reference; Sky Sports, SVG Europe and Yahoo Sports on the 2027 Worlds in the Great Hall.
