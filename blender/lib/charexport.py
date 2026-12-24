# Pack a rebuilt figure: same nodes, skin, bind matrices, clips and vertex values; textures replaced. Then prove it (compare()).
import json, struct, io, numpy as np, cv2, glb
from PIL import Image
def u8(a): return (np.clip(a, 0, 1) * 255 + .5).astype('u1')
def size(a, n): return a if a.shape[0] == n else np.clip(cv2.resize(a.astype('f4'), (a.shape[1] * n // a.shape[0], n), interpolation=cv2.INTER_AREA), 0, 1)
def jpg(a, q): b = io.BytesIO(); Image.fromarray(u8(a)).save(b, 'JPEG', quality=q, subsampling=0, optimize=True, progressive=False); return b.getvalue(), 'image/jpeg'
def webp(a, q): b = io.BytesIO(); Image.fromarray(u8(a)).save(b, 'WEBP', quality=q, method=6); return b.getvalue(), 'image/webp'
def renorm(n): v = n * 2 - 1; return v / (np.linalg.norm(v, axis=2, keepdims=True) + 1e-6) * .5 + .5
def pack(src, out, color, normal, orm, mask, cs, ns, os_, ms, cq, nq):
    for nme, a in (('colour', color), ('normal', normal), ('orm', orm), ('mask', mask)): assert np.isfinite(a).all(), nme + ' has holes'
    j, b = glb.read(src); j = json.loads(json.dumps(j)); chunks = []; views = []; accs = []; off = 0
    def view(d, target=None):
        nonlocal off
        d = bytes(d); pad = -len(d) % 4; v = dict(buffer=0, byteOffset=off, byteLength=len(d)); v.update({'target': target} if target else {}); views.append(v); chunks.append(d + b'\0' * pad); off += len(d) + pad; return len(views) - 1
    def acc(a, ct, tp, norm=False, target=None, mm=False):
        d = dict(bufferView=view(np.ascontiguousarray(a).tobytes(), target), componentType=ct, count=len(a), type=tp); d.update({'normalized': True} if norm else {}); d.update(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if mm else {}); accs.append(d); return len(accs) - 1
    old = lambda i: glb.acc(j0, b, i); j0 = glb.read(src)[0]
    _, Nf, _, cut = glb.allprims(j0, b); Nf = glb.fixnormals(*glb.allprims(j0, b)[:3])[0]; pi = 0
    for m in j['meshes']:
        for p in m['primitives']:
            A = p['attributes']; J = old(A['JOINTS_0']); W = old(A['WEIGHTS_0']).astype('f8'); W /= W.sum(1, keepdims=True); w = np.round(W * 65535).astype('i8'); w[np.arange(len(w)), W.argmax(1)] += 65535 - w.sum(1); N = Nf[cut[pi]:cut[pi + 1]]; pi += 1; N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
            q = dict(POSITION=acc(old(A['POSITION']).astype('f4'), 5126, 'VEC3', target=34962, mm=True), NORMAL=acc(np.c_[np.round(N * 32767).astype('i2'), np.zeros(len(N), 'i2')], 5122, 'VEC4', True, 34962), TEXCOORD_0=acc(old(A['TEXCOORD_0']).astype('f4'), 5126, 'VEC2', target=34962), JOINTS_0=acc(J.astype('u1'), 5121, 'VEC4', target=34962), WEIGHTS_0=acc(w.astype('u2'), 5123, 'VEC4', True, 34962))
            v = accs[q['NORMAL']]; v['type'] = 'VEC3'; views[v['bufferView']]['byteStride'] = 8     # vec3 int16 on an 8-byte stride (KHR_mesh_quantization)
            p['attributes'] = q; ix = old(p['indices']).ravel(); p['indices'] = acc(ix.astype('u2') if ix.max() < 65536 else ix.astype('u4'), 5123 if ix.max() < 65536 else 5125, 'SCALAR', target=34963)
    for s in j['skins']: s['inverseBindMatrices'] = acc(old(s['inverseBindMatrices']).astype('f4'), 5126, 'MAT4')
    for a in j.get('animations', []):
        for s in a['samplers']: s['input'] = acc(old(s['input']).astype('f4'), 5126, 'SCALAR', mm=True); o = old(s['output']).astype('f4'); s['output'] = acc(o, 5126, {4: 'VEC4', 3: 'VEC3', 1: 'SCALAR'}[o.shape[1]])
    ims = [('color',) + webp(size(color, cs), cq), ('orm',) + webp(size(orm, os_), 88), ('normal',) + jpg(renorm(size(normal, ns)), nq), ('mask',) + webp(size(mask, ms), 84)]
    j['images'] = [dict(name=n, bufferView=view(d), mimeType=mt) for n, d, mt in ims]; j['samplers'] = [dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)]
    j['textures'] = [dict(sampler=0, source=i) if ims[i][2] == 'image/jpeg' else dict(sampler=0, extensions={'EXT_texture_webp': {'source': i}}) for i in range(4)]
    j['materials'] = [dict(name=m.get('name', 'figure'), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=1), metallicFactor=0, roughnessFactor=1), occlusionTexture=dict(index=1, strength=1), normalTexture=dict(index=2, scale=1), emissiveTexture=dict(index=3), emissiveFactor=[0, 0, 0], **({'doubleSided': True} if m.get('doubleSided') else {})) for m in j['materials']]
    j['extensionsUsed'] = ['EXT_texture_webp', 'KHR_mesh_quantization']; j['extensionsRequired'] = ['EXT_texture_webp', 'KHR_mesh_quantization']; j['accessors'] = accs; j['bufferViews'] = views; j['buffers'] = [dict(byteLength=off)]; j['asset'] = dict(version='2.0', generator='TOPS look chars')
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bn = b''.join(chunks); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bn); return {n: len(d) // 1024 for n, d, _ in ims}
def compare(a, c):
    """round trip: skeleton, bind pose, weights, UVs, indices, clips and height of c against a. Returns the worst differences"""
    (ja, ba), (jc, bc) = glb.read(a), glb.read(c); r = {}; nn = lambda j: [(n.get('name'), n.get('children'), n.get('translation'), n.get('rotation'), n.get('scale'), n.get('matrix'), n.get('mesh'), n.get('skin')) for n in j['nodes']]; r['nodes'] = nn(ja) == nn(jc); r['joints'] = [s['joints'] for s in ja['skins']] == [s['joints'] for s in jc['skins']]
    r['bind'] = float(max(np.abs(glb.acc(ja, ba, s['inverseBindMatrices']) - glb.acc(jc, bc, t['inverseBindMatrices'])).max() for s, t in zip(ja['skins'], jc['skins']))); d = dict(pos=0, uv=0, weight=0, normal=0); same = True; PNI = glb.allprims(ja, ba); bad = glb.fixnormals(*PNI[:3])[1]; r['normals_repaired'] = int(bad.sum()); pi = 0
    for p, q in zip(ja['meshes'][0]['primitives'], jc['meshes'][0]['primitives']):
        g = lambda j, b, P, k: glb.acc(j, b, P['attributes'][k]).astype('f8'); wa = g(ja, ba, p, 'WEIGHTS_0'); wa /= wa.sum(1, keepdims=True); na = g(ja, ba, p, 'NORMAL'); na /= np.linalg.norm(na, axis=1, keepdims=True) + 1e-12; d['pos'] = max(d['pos'], np.abs(g(ja, ba, p, 'POSITION') - g(jc, bc, q, 'POSITION')).max()); d['uv'] = max(d['uv'], np.abs(g(ja, ba, p, 'TEXCOORD_0') - g(jc, bc, q, 'TEXCOORD_0')).max()); d['weight'] = max(d['weight'], np.abs(wa - g(jc, bc, q, 'WEIGHTS_0')).max()); d['normal'] = max(d['normal'], np.abs((na - g(jc, bc, q, 'NORMAL'))[~bad[PNI[3][pi]:PNI[3][pi + 1]]]).max()); pi += 1; same &= (g(ja, ba, p, 'JOINTS_0') == g(jc, bc, q, 'JOINTS_0')).all() and (glb.acc(ja, ba, p['indices']) == glb.acc(jc, bc, q['indices'])).all()
    r.update({k: float(v) for k, v in d.items()}); r['index_joint_equal'] = bool(same); r['materials'] = [m.get('name') for m in ja['materials']] == [m.get('name') for m in jc['materials']] or 'renamed'; an = lambda j, b: [(x['name'], [(c['target'], glb.acc(j, b, x['samplers'][c['sampler']]['output']).tolist()) for c in x['channels']]) for x in j.get('animations', [])]; r['clips'] = an(ja, ba) == an(jc, bc)
    r['ok'] = bool(r['nodes'] and r['joints'] and r['bind'] == 0 and d['pos'] == 0 and d['uv'] == 0 and d['weight'] < 4e-5 and d['normal'] < 1e-4 and same and r['clips']); return r
