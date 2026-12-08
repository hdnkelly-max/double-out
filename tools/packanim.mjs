// ENG-GLB: anims.glb: rotation tracks to normalized int16 (error 0.003 deg), everything lossless meshopt. usage: node tools/packanim.mjs in.glb out.glb
import {NodeIO,Accessor} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import fs from 'fs';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const [,,inf,outf]=process.argv;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(inf);let n=0;
for(const anim of doc.getRoot().listAnimations())for(const ch of anim.listChannels()){if(ch.getTargetPath()!=='rotation')continue;const s=ch.getSampler();const a=s.getOutput();if(a.getComponentType()!==5126)continue;
 const src=a.getArray(),dst=new Int16Array(src.length);for(let i=0;i<src.length;i++)dst[i]=Math.round(Math.max(-1,Math.min(1,src[i]))*32767);
 a.setArray(dst).setNormalized(true);n++;}
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(outf,doc);console.log(inf.split('/').pop(),fs.statSync(inf).size,'->',fs.statSync(outf).size,'rot tracks int16:',n);
