# Matt-style grade for Aroha, Graham, Tane, Priya (Director, 9 Dec)
Files: 02_aroha_graded.glb, 03_graham_graded.glb, 04_tane_graded.glb, 05_priya_graded.glb. Same mesh, rig and UVs as the cast3 rigs. Textures only. Delivery QA copies each to assets/chars/<taroha|tgraham|ttane|tpriya>.glb and assets/m/chars/ (same as tmatt). Same wiring as dir-matt-pass2. Not in s3/ on purpose (s3/manifest.json).

| File | Grade | Size |
|---|---|---|
| aroha | A: gamma 0.80, skin warmer, hair sat -8%, shirt +10%, metallic 0, roughness floor 0.68 | 1.33 MB |
| graham | gamma 0.86 (ChatGPT: forehead near washed out at 0.80), rest as A | 1.41 MB (0.01 over the 1.4 target) |
| tane | gamma 0.90, no warm shift, no skin lift. Grade A turned his deep skin pink and washed it out | 1.29 MB |
| priya | A | 1.38 MB |

Textures slimmed like Matt: base colour 2048 (q78 to q82), normal 1024, roughness 512. Original rigs were 2.6 to 2.9 MB.
ChatGPT 8.8 SHIP on before/after_four.png (top row before, bottom row after, neutral light at the match camera). Notes from it: Graham forehead (done), Priya glasses and hairline definition could use a touch more (not changed, check in the pub light), Tane stays at 0.90. ChatGPT also says validate under real match lighting. Not done yet: these stills use neutral studio light, not the game's lights. Engine can combine with the Hayden light recipe (dir-hayden-light).
Reminder: this does not change heights. Proposed height spread is in dir-cast-fit (on hold for Hayden).
Script: castgrade.py (usage: castgrade.py in.glb out.glb [A|G|T]), slimglb.py.
