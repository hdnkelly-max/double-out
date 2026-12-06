# Event trophy sprites (doc 104), Director, 5 Dec 2026

31 event sprites (tr_ev_<eventId>.webp), 1 World plinth (tr_plinth.webp), 1 spare promotion plaque (tr_promo_plaque.webp). Transparent webp, chroma-keyed from ChatGPT sheets (green #00FF00, flood-fill key, despilled).

Scale: all sprites come from the same sheet camera, so natural pixel heights are consistent per sheet. Anchor bottom-centre. Engine sets display height by class (Standard .06, Premier .08, Major .12, World .18 of plate height). Class per trophies.json (Overseer 5 Dec: pt_euro = Premier).

Sizes differ from doc 104's 256x384 / 320x400 / 512x640 / 1024x1600: sources are about 270 to 390 px wide and 380 to 510 px tall. At phone size (World 70 px tall, Major 47 px) that is 4x or more, so no upscale needed. WORLD is 374x511, not 1024x1600. If Hayden wants a hero view of the World trophy in the 3D cabinet, regenerate it larger.

Event map: see trophies.json. Dormant (no art wanted by Overseer): pub_killer, pub_cricket are included because ChatGPT made them on the same sheet; ignore them until the events are on.
Not yet made: Major bay glass case and trophy-wall unit (2 display units).
Known limits: wide sheet cells were screenshot-captured (about 1.2 px per source px), so edges are clean but not pixel-exact; level-title shields (tr_*) already exist and were not touched.
