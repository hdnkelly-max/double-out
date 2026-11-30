
## Starter items (Career's 10 cheap items, one per slot; prices need the Producer's OK)
library.json `st_*`, all `starter: true`, sprites in `lib/st_*.webp`:
| Id | Slot | Name |
|---|---|---|
| st_board_garage | board | Garage-Sale Board |
| st_su_ply | surround | Painted Ply Surround |
| st_oc_tape | oche | Duct-Tape Oche |
| st_pl_pothos | plant_shelf | Paint-Tin Pothos |
| st_ru_bathmat | rug | Faded Blue Mat |
| st_dc_flight | deco | Painted Flight Sign |
| st_li_clamp | light (wall_above, glow .75) | Clamp Work Lamp |
| st_fr_clip | cards | Clip Frames (empty glass, art shows through) |
| st_tr_winecrate | trophy (one shelf) | Wine-Crate Shelf |
| paint | paint (colour, not a sprite) | Career picks a cheap "leftover tin" colour; `lib/st_pt_tin_icon.png` is its shop icon |
Same compose rules as the other items (no new code). Sheets: `sheets/starter-items-kit.jpg` (all 9 in the shack and flat), `sheets/starter-items-sprites.jpg`.
- r2 (ChatGPT 8.6 KEEP, P1s fixed): mat 24% narrower with a finer weave (new library key `w_scale` .76 on oche/rug items; compose.py reads it); flight sign recut to a real dart-flight silhouette with a centre fold and shaft stub. Renamed 'Painted Dart Flight'.
- r3 polish: clip-frame glass glare at 45% so empty frames read as glass, not metal panels (QA P2).
