# builds a figure's face file and proves the game's replay gives the same mesh as the sculpt tool:  python3 tools/act/face_check.py <key> [glb out]
import sys, os, json, subprocess, tempfile, numpy as np
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, R + '/blender/lib'); import faceshape as F
k = sys.argv[1]; s = F.Face(k, tune=F.TUNE.get(k)).build() if hasattr(F, 'TUNE') else F.Face(k).build(); b = s.pack(f'{R}/s4/look/faces/{k}.bin'); err = s.glb(sys.argv[2]) if len(sys.argv) > 2 else 0
if len(sys.argv) > 2: s.pack(f'{R}/s4/look/faces/{k}.bin')
js = f"""const F=require('{R}/tc/look/44face.js'),z=require('zlib'),fs=require('fs'),g=require('{R}/tools/act/fig.js');const q=z.gunzipSync(fs.readFileSync('{R}/s4/look/faces/{k}.bin'));const H=F.open(q.buffer.slice(q.byteOffset,q.byteOffset+q.length));const f=g.load('{k}','{R}/s4/look/chars/{k}.glb');const r=F.replay(H,f.meshes.map(m=>({{n:m.geometry.attributes.position.count,index:m.geometry.index.array}})));fs.writeFileSync(process.argv[2],JSON.stringify({{I:r.I,add:r.add,n:r.n,lid:r.lid}}));"""
d = tempfile.mkdtemp(); open(d + '/a.js', 'w').write(js); subprocess.run(['node', d + '/a.js', d + '/o.json'], check=True); o = json.load(open(d + '/o.json')); same = np.array_equal(np.array(o['I']).reshape(-1, 3), s.I); P0 = s.P[:s.n0]; e = max(np.linalg.norm(sum(P0[i] * w for i, w in m) - s.P[s.n0 + j]) for j, m in enumerate(o['add'][:s.lid0 - s.n0]))
print(f'{k}: file {b / 1024:.0f} KB, points {s.n0} -> {len(s.P)}, triangles {len(s.f["I"])} -> {len(s.I)}, mouth {len(s.mV)}; replay same triangles: {same}, worst point {e * 1000:.4f} mm')
sys.exit(0 if same and e < 1e-4 else 1)
