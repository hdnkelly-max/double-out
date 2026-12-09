# glbz: meshopt copies of the uncompressed GLBs (ENG-GLBZ)

Copy the contents of this folder into `assets/` on main: `z/` (desktop: `z/chars/<key>.glb`, `z/anims.glb`, `z/hair.glb`) and `m/z/` (phones, which load from `assets/m/`: `m/z/chars/<key>.glb`, `m/z/hair.glb`). The originals stay where they are and are the fallback.
Made with `tools/packglb.mjs filter` (characters and hair) and `tools/packanim.mjs` (anims). Textures are untouched. Turn the copies off with `?glbz=0` or `window.TOPS_GLBZ=0`.
