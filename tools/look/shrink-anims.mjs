// Clips for the match, small: rotations only, extra keys out (0.25 degrees at worst), 16-bit, meshopt. How s4/look/perf/anims.glb was made:
//   npm i --no-save @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer
//   node tools/look/shrink-anims.mjs assets/anims.glb s4/look/perf/anims.glb sittalk,talk
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {resample,prune,dedup} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const [,,src,out,drop='']=process.argv;const d=await io.read(src);const r=d.getRoot();const D=new Set(drop.split(',').filter(Boolean));
for(const a of r.listAnimations()){if(D.has(a.getName())){a.dispose();continue;}for(const c of a.listChannels())if(c.getTargetPath()!=='rotation'){const s=c.getSampler();c.dispose();if(s&&!a.listChannels().some(x=>x.getSampler()===s))s.dispose();}}
await d.transform(resample({tolerance:2e-4}),dedup(),prune({keepLeaves:true,keepAttributes:true}));
for(const a of r.listAnimations())for(const s of a.listSamplers()){const o=s.getOutput(),f=o.getArray();if(o.getComponentSize()===4){const q=new Int16Array(f.length);for(let i=0;i<f.length;i++)q[i]=Math.round(Math.max(-1,Math.min(1,f[i]))*32767);const n=d.createAccessor().setType('VEC4').setArray(q).setNormalized(true).setBuffer(o.getBuffer());s.setOutput(n);}}
await d.transform(dedup(),prune({keepLeaves:true}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
await io.write(out,d);console.log(fs.statSync(src).size,'->',fs.statSync(out).size,r.listAnimations().length,'clips');
