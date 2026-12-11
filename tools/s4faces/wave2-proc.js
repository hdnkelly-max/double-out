// TOPS wave 2 cast processor: raw Tripo GLB -> the shipped format of the wave 1c models (tgaz, tpete, ...):
// base colour + normal map as 512 px JPEG, no metal/rough map (matte, metallicFactor 0), no extensions, uint8 joints, no orphan data.
// usage: node wave2-proc.js <raw.glb> <out.glb>
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { prune, dedup } = require('@gltf-transform/functions');
const sharp = require('sharp');
const SZ = 512, QB = 90, QN = 90;
(async () => {
  const [inp, outp] = process.argv.slice(2);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(inp), root = doc.getRoot();
  root.listExtensionsUsed().forEach(e => e.dispose());
  for (const m of root.listMaterials()) {
    m.setMetallicFactor(0).setMetallicRoughnessTexture(null).setRoughnessFactor(1);
    const info = m.getMetallicRoughnessTextureInfo && m.getMetallicRoughnessTextureInfo(); 
    const tx = [[m.getBaseColorTexture(), QB], [m.getNormalTexture(), QN]];
    for (const [t, q] of tx) {
      if (!t) continue;
      const buf = await sharp(Buffer.from(t.getImage())).resize(SZ, SZ, { kernel: 'lanczos3' }).jpeg({ quality: q, mozjpeg: true, chromaSubsampling: q === QB ? '4:2:0' : '4:4:4' }).toBuffer();
      t.setImage(new Uint8Array(buf)).setMimeType('image/jpeg');
    }
  }
  for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
    const j = p.getAttribute('JOINTS_0'); if (j) { const a = j.getArray(); let mx = 0; for (const v of a) if (v > mx) mx = v; if (mx < 256) { j.setArray(Uint8Array.from(a)); } }
  }
  await doc.transform(prune(), dedup());
  root.getAsset().generator = 'TOPS wave2-proc (gltf-transform)';
  await io.write(outp, doc);
})().catch(e => { console.error(e); process.exit(1); });
