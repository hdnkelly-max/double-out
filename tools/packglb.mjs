// ENG-GLB: meshopt-compress a GLB (filter mode: octahedral normals, quaternion/exp filters; textures untouched). usage (needs @gltf-transform/core+extensions and meshoptimizer installed): node tools/packglb.mjs filter in.glb out.glb
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {quantize} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import fs from 'fs';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const [,,mode,inf,outf]=process.argv;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(inf);
const E=EXTMeshoptCompression.EncoderMethod;
if(mode==='filter'){doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:E.FILTER});}
else if(mode==='anim'){doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:E.FILTER});}
else if(mode==='lossless'){doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:E.QUANTIZE});}
await io.write(outf,doc);
console.log(inf.split('/').pop(),fs.statSync(inf).size,'->',fs.statSync(outf).size,mode);
