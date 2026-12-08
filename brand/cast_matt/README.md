Matt grade A (rig out/01_matt_rig.glb with wrist fix as base).
- Base colour: gamma 0.80 lift, skin +12% saturation and warmth, grey shirt +10%
- Metallic 0 (was 0.16, read as wax), roughness floor 0.68
- Same rig, same UVs, same bone names, drop-in for the tmatt model file
Before / A / B comparison in matt_before_A_B.png (B washed out the trousers, rejected)
Hair saturation -8% (ChatGPT P2). ChatGPT 8.9/10 SHIP grade A.

dir-matt-pass2: moved out of s3/ (not in s3/manifest.json). Delivery QA copies matt_rig_graded.glb to
assets/chars/tmatt.glb and assets/m/chars/tmatt.glb.
Size: 2.14 MB -> 1.36 MB. Same mesh, rig, UVs. Normal map 2048->1024 (q80), roughness/metal map 2048->512 (q80,
roughness is floored at .68 so it carries little detail), base colour stays 2048 (q82). Script: slimglb.py.
Render diff full vs slim (same pub light): mean 0.01/255, max 8/255 (slim_full_vs_slim.png, left full, right slim).
