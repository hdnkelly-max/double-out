# draws baked acting frames (tools/act/bake.js) with software GL: real textures, key + rim + fill in camera space as the venues give them, one shadow map, venue plate behind.
import sys, os, json, struct, io, subprocess, numpy as np, moderngl
from PIL import Image, ImageDraw
C = moderngl.create_context(standalone=True, backend='egl')
def rd(p): b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
TY = {5120: ('i1', 127), 5121: ('u1', 255), 5122: ('<i2', 32767), 5123: ('<u2', 65535), 5125: ('<u4', 1), 5126: ('<f4', 1)}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
def acc(j, b, i, raw=False):
    a = j['accessors'][i]; n = NC[a['type']]; t, mx = TY[a['componentType']]; sz = np.dtype(t).itemsize; out = np.zeros((a['count'], n), 'f4')
    if 'bufferView' in a:
        v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', n * sz); buf = np.frombuffer(b, 'u1', (a['count'] - 1) * st + n * sz, o); idx = np.arange(a['count'])[:, None] * st + np.arange(n * sz)[None]; out = buf[idx].tobytes(); out = np.frombuffer(out, t).reshape(-1, n)
        if not raw: out = out.astype('f4') / (mx if a.get('normalized') else 1)
    if 'sparse' in a:
        s = a['sparse']; out = np.array(out, 'f4'); vi = j['bufferViews'][s['indices']['bufferView']]; vv = j['bufferViews'][s['values']['bufferView']]; it = TY[s['indices']['componentType']][0]; ix = np.frombuffer(b, it, s['count'], vi.get('byteOffset', 0) + s['indices'].get('byteOffset', 0)); va = np.frombuffer(b, t, s['count'] * n, vv.get('byteOffset', 0) + s['values'].get('byteOffset', 0)).reshape(-1, n).astype('f4') / (mx if a.get('normalized') else 1); out[ix] = va
    return out
def tex(im, srgb=False):
    a = np.asarray(im.convert('RGBA' if im.mode == 'RGBA' else 'RGB')); t = C.texture((a.shape[1], a.shape[0]), a.shape[2], a.tobytes()); t.build_mipmaps(); t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR); t.anisotropy = 4; return t
NM = 25
VS = '''#version 330
in vec3 a;in vec3 n;in vec2 u;in vec4 ji;in vec4 jw;in float vid;uniform mat4 VP;uniform samplerBuffer_;
'''
VS = '''#version 330
in vec3 a;in vec3 n;in vec2 u;in vec4 ji;in vec4 jw;in vec3 vc;out vec3 vcol;uniform mat4 VP,LP;uniform mat4 B[72];uniform sampler2D M;uniform float mw[%d];uniform int nm;uniform float skin;uniform mat4 W;out vec3 p;out vec3 nn;out vec2 uv;out vec4 lp;
void main(){vec3 q=a,m=n;if(nm>0){for(int i=0;i<nm;i++)if(abs(mw[i])>.002){ivec2 t=ivec2(gl_VertexID%%2048,(gl_VertexID/2048)*2+i*HH*2);q+=mw[i]*texelFetch(M,t,0).xyz;m+=mw[i]*texelFetch(M,t+ivec2(0,1),0).xyz;}}
 mat4 S=skin>.5?(B[int(ji.x)]*jw.x+B[int(ji.y)]*jw.y+B[int(ji.z)]*jw.z+B[int(ji.w)]*jw.w):W;vec4 w=S*vec4(q,1);w/=w.w;p=w.xyz;nn=mat3(S)*m;uv=u;vcol=vc;lp=LP*w;gl_Position=VP*w;}''' % NM
FS = '''#version 330
in vec3 p;in vec3 nn;in vec2 uv;in vec4 lp;in vec3 vcol;uniform float mouth;out vec4 o;uniform sampler2D C,R,Nm;uniform sampler2DShadow S;uniform vec3 E,K,Kc,Rm,Rc,F,Fc,Am,Ag;uniform vec4 flat_;uniform vec2 fm;uniform float pul;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 L(vec3 N,vec3 V,vec3 l,vec3 c,vec3 al,float r,vec3 f0,float wr,float sk){float d=dot(N,l),nl=max((d+wr)/(1.+wr),0.);vec3 h=normalize(l+V);float nh=max(dot(N,h),0.),vh=max(dot(V,h),0.),a=r*r,q=nh*nh*(a*a-1.)+1.,D=a*a/(3.14159*q*q);vec3 s=(f0+(1.-f0)*pow(1.-vh,5.))*D*.25/max(vh*vh,.12);vec3 k=al*nl/1.;k+=sk*vec3(.10,.012,.004)*smoothstep(0.,.3,nl)*smoothstep(.6,.3,nl);return c*(k*(1.-fm.x)+s*max(d,0.));}
void main(){if(mouth>.5){vec3 c=vcol*.92;o=vec4(pow(1.-exp(-c*1.15),vec3(.5)),1.);return;}vec3 N=normalize(nn);vec3 al;float r,ao=1.,sk=0.;vec3 V=normalize(E-p);if(flat_.a>.5){al=lin(flat_.rgb);r=fm.y;}else{al=lin(texture(C,uv,-.6).rgb);vec3 m=texture(R,uv).rgb;r=clamp(m.g,.08,1.);ao=m.r;vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 p2=cross(dp2,N),p1=cross(N,dp1);vec3 T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));vec3 t=texture(Nm,uv).rgb*2.-1.;N=normalize(T*iv*t.x+B*iv*t.y+N*t.z);sk=smoothstep(.72,.5,r);}
 if(flat_.a>.5&&dot(N,V)<0.)N=-N;vec3 f0=mix(vec3(.04),al,fm.x);vec3 q=lp.xyz/lp.w*.5+.5;float sh=0.;for(int i=-2;i<=2;i++)for(int k=-2;k<=2;k++)sh+=texture(S,vec3(q.xy+vec2(i,k)*1.3/1024.,q.z-.0035))/25.;
 vec3 c=L(N,V,K,Kc*sh,al,r,f0,.2*sk,sk)+L(N,V,F,Fc,al,r,f0,.3,0.)+L(N,V,Rm,Rc*(1.+pul),al,max(r,.3),f0,.0,0.);float up=N.y*.5+.5;vec3 hm=mix(Ag,Am,up);c+=hm*al*ao*(1.-fm.x);vec3 rf=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),5.);vec3 ev=mix(Ag,Am*1.6+vec3(1.4)*smoothstep(.45,.75,rf.y)*smoothstep(.0,.5,rf.x*sign(rf.x)),rf.y*.5+.5);c+=ev*(f0+fr*.35*(1.-r))*ao*(fm.x>.5?1.6:.7);
 c*=1.05;c=pow(1.-exp(-c*1.15),vec3(.5));c=mix(c,c*c*(3.-2.*c),.18);o=vec4(c,flat_.a>.5?1.:texture(C,uv).a);}'''
QV = '#version 330\nin vec2 a;out vec2 q;uniform vec4 crop;void main(){q=crop.xy+a*crop.zw;gl_Position=vec4(a,.9999,1);}'
QF = '#version 330\nin vec2 q;out vec4 o;uniform sampler2D C;uniform float dim,bl,pul;void main(){vec3 c=textureLod(C,vec2(q.x,1.-q.y),bl).rgb;float l=max(c.r,max(c.g,c.b));c+=c*smoothstep(.45,.95,l)*pul;o=vec4(c*dim*(1.+.25*pul),1);}'
BV = '#version 330\nin vec2 a;out vec2 q;uniform mat4 VP;uniform vec4 b;uniform float y;void main(){q=a;gl_Position=VP*vec4(b.x+a.x*b.z,y,b.y+a.y*b.w,1);}'
BF = '#version 330\nin vec2 q;out vec4 o;uniform float k;uniform vec3 c;void main(){float r=length(q);o=vec4(c,k*pow(max(0.,1.-r),1.6));}'
PV = '#version 330\nin vec3 a;in vec4 c;uniform mat4 VP;uniform float px;out vec4 cc;void main(){cc=c;gl_Position=VP*vec4(a,1);gl_PointSize=clamp(px*abs(c.a)/gl_Position.w,1.,60.);}'
PF = '#version 330\nin vec4 cc;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float s=smoothstep(1.,.2,r);vec3 n=vec3(q.x,-q.y,sqrt(max(0.,1.-r*r)));float h=pow(max(dot(n,normalize(vec3(-.4,.6,.7))),0.),14.);o=vec4(cc.rgb*(.55+.45*n.y)+h*.9,s*.85);}'
class Fig:
    def __init__(s, path):
        j, b = rd(path); s.parts = []; tx = {}
        def T(i):
            if i not in tx:
                t = j['textures'][i]; src = t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); im = j['images'][src]; v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); q_ = Image.open(io.BytesIO(b[o:o + v['byteLength']])); tx[i] = tex(q_ if q_.mode == 'RGBA' and q_.width < 400 else q_.convert('RGB').resize((1024, 1024), Image.LANCZOS))
            return tx[i]
        for me in j['meshes']:
            for pr in me['primitives']:
                A = pr['attributes']; P = acc(j, b, A['POSITION']); N = acc(j, b, A['NORMAL']); U = acc(j, b, A['TEXCOORD_0']) if 'TEXCOORD_0' in A else np.zeros((len(P), 2), 'f4'); vc = acc(j, b, A['COLOR_0']) if 'COLOR_0' in A else np.zeros((len(P), 3), 'f4'); J = acc(j, b, A['JOINTS_0'], True).astype('f4'); W = acc(j, b, A['WEIGHTS_0']); W = W / W.sum(1, keepdims=True); I = acc(j, b, pr['indices'], True).astype('u4').ravel(); m = j['materials'][pr['material']]; pb = m['pbrMetallicRoughness']; hh = (len(P) + 2047) // 2048; tg = pr.get('targets', []); nm = min(len(tg), NM); mt = None
                if nm:
                    a = np.zeros((hh * 2 * nm, 2048, 3), 'f4')
                    for i, t in enumerate(tg[:nm]):
                        for k, q in enumerate(('POSITION', 'NORMAL')):
                            if q in t:
                                z = acc(j, b, t[q]); 
                                for r in range(hh): row = z[r * 2048:(r + 1) * 2048]; a[i * hh * 2 + r * 2 + k, :len(row)] = row
                    mt = C.texture((2048, a.shape[0]), 3, a.tobytes(), dtype='f4'); mt.filter = (moderngl.NEAREST, moderngl.NEAREST)
                pg = C.program(vertex_shader=VS.replace('HH', str(hh)), fragment_shader=FS); sp = C.program(vertex_shader=VS.replace('HH', str(hh)), fragment_shader='#version 330\nvoid main(){}')
                vb = C.buffer(np.hstack([P, N, U, J, W, vc]).astype('f4').tobytes()); ib = C.buffer(I.tobytes()); d = dict(a=(3, 0), n=(3, 12), u=(2, 24), ji=(4, 32), jw=(4, 48), vc=(3, 64))
                mk = lambda g: C.vertex_array(g, [(vb, fmt(g, d, 76), *[n for n in d if n in g])], ib)
                s.parts.append(dict(pg=pg, sp=sp, va=mk(pg), vs=mk(sp), nm=nm, mt=mt, mouth='COLOR_0' in A, tx=[T(pb['baseColorTexture']['index']), T(pb['metallicRoughnessTexture']['index']) if 'metallicRoughnessTexture' in pb else None, T(m['normalTexture']['index'])] if 'baseColorTexture' in pb else None))
def fmt(g, d, st):
    out = []; pos = 0
    for n, (c, o) in d.items():
        if n in g:
            if o > pos: out.append(f'{o - pos}x')
            out.append(f'{c}f'); pos = o + c * 4
    if st > pos: out.append(f'{st - pos}x')
    return ' '.join(out)
def setu(g, n, v):
    if n in g:
        u = g[n]
        if isinstance(v, np.ndarray): u.write(v.astype('f4').tobytes())
        else: u.value = v
_figs = {}; _pl = {}; ident = np.eye(4, dtype='f4')
def hexl(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2
class Shot:
    def __init__(s, path, W=390, H=300, scale=2):
        s.h = json.load(open(path + '.json')); s.d = np.fromfile(path + '.bin', '<f4').reshape(s.h['n'], -1); s.W, s.H = int(W * scale), int(H * scale)
        for f in s.h['figs']:
            if f['glb'] not in _figs: _figs[f['glb']] = Fig(f['glb'])
        s.fb = C.framebuffer([C.renderbuffer((s.W, s.H), 4, samples=4)], C.depth_renderbuffer((s.W, s.H), samples=4)); s.out = C.framebuffer([C.texture((s.W, s.H), 4)]); s.dt = C.depth_texture((1024, 1024)); s.dt.compare_func = '<='; s.sf = C.framebuffer(depth_attachment=s.dt)
        s.q = C.program(vertex_shader=QV, fragment_shader=QF); s.qv = C.vertex_array(s.q, [(C.buffer(np.array([-1, -1, 1, -1, -1, 1, 1, 1], 'f4').tobytes()), '2f', 'a')]); s.b = C.program(vertex_shader=BV, fragment_shader=BF); s.bv = C.vertex_array(s.b, [(C.buffer(np.array([-1, -1, 1, -1, -1, 1, 1, 1], 'f4').tobytes()), '2f', 'a')])
        s.pp = C.program(vertex_shader=PV, fragment_shader=PF); s.pb = C.buffer(reserve=7 * 4 * 400); s.pv = C.vertex_array(s.pp, [(s.pb, '3f 4f', 'a', 'c')]); s.pr = []
        for p in s.h['props']:
            pg = C.program(vertex_shader=VS.replace('HH', '1'), fragment_shader=FS); sp = C.program(vertex_shader=VS.replace('HH', '1'), fragment_shader='#version 330\nvoid main(){}'); P = np.array(p['P'], 'f4').reshape(-1, 3); N = np.array(p['N'], 'f4').reshape(-1, 3); vb = C.buffer(np.hstack([P, N]).tobytes()); ib = C.buffer(np.array(p['I'], 'u4').tobytes()); d = dict(a=(3, 0), n=(3, 12)); mk = lambda g: C.vertex_array(g, [(vb, fmt(g, d, 24), *[n for n in d if n in g])], ib); s.pr.append((pg, sp, mk(pg), mk(sp), p))
    def frame(s, i, plate=True):
        h, r = s.h, s.d[i]; o = 0
        def tk(n):
            nonlocal o; v = r[o:o + n]; o += n; return v
        V = tk(16).reshape(4, 4).T; Pm = tk(16).reshape(4, 4).T; ex = tk(8); figs = []; props = []
        for f in h['figs']: figs.append((tk(16 * f['nj']), tk(NM), tk(4)))
        for p in s.pr: props.append((tk(16).reshape(4, 4), tk(1)[0]))
        ptn = int(tk(1)[0]); pts = tk(7 * h.get('np', 0)); VP = (Pm @ V).T; Vi = np.linalg.inv(V); E = Vi[:3, 3]; R = Vi[:3, :3]; L = h['light']; cd = lambda d: tuple((R @ (np.array(d) / np.linalg.norm(d))).tolist()); shot = int(ex[0]); pul = float(ex[1]) * .38
        # shadow camera on the key, round the first figure
        c = np.array([figs[0][2][0], .95, figs[0][2][2]]) if figs else np.zeros(3); kd = np.array(cd(L['key'][0])); up = np.array([0, 1, 0]); x = np.cross(up, kd); x /= np.linalg.norm(x); y = np.cross(kd, x); lv = np.eye(4); lv[0, :3], lv[1, :3], lv[2, :3] = x, y, kd; lv[:3, 3] = -lv[:3, :3] @ c; ss = 1.25; LP = np.diag([1 / ss, 1 / ss, -1 / 3, 1]) @ lv; LPt = LP.T.astype('f4')
        s.sf.use(); s.sf.viewport = (0, 0, 1024, 1024); s.sf.clear(depth=1); C.enable(moderngl.DEPTH_TEST); C.disable(moderngl.BLEND)
        def body(pas):
            for f, (J, M, pos) in zip(h['figs'], figs):
                if pos[3] < .5: continue
                for q in _figs[f['glb']].parts:
                    g = q['sp'] if pas == 0 else q['pg']; B = np.zeros((72, 16), 'f4'); B[:f['nj']] = J.reshape(-1, 16); setu(g, 'B', B); setu(g, 'skin', 1.); setu(g, 'nm', q['nm']); setu(g, 'VP', LPt if pas == 0 else VP)
                    if q['nm']: setu(g, 'mw', np.pad(M, (0, 0))); q['mt'].use(5); setu(g, 'M', 5)
                    setu(g, 'mouth', 1. if q['mouth'] else 0.)
                    if q['mouth'] and pas == 0: continue
                    if pas and q['mouth']: q['va'].render(); continue
                    if pas: com(g); setu(g, 'flat_', (0., 0., 0., 0.)); setu(g, 'fm', (0., .5)); q['tx'][0].use(0); (q['tx'][1] or q['tx'][0]).use(1); q['tx'][2].use(2); setu(g, 'C', 0); setu(g, 'R', 1); setu(g, 'Nm', 2)
                    (q['vs'] if pas == 0 else q['va']).render()
            for (pg, sp, va, vs, p), (Mx, vis) in zip(s.pr, props):
                if vis < .01 or (pas == 1 and p.get('alpha', 1) < 1) or (pas == 2 and p.get('alpha', 1) >= 1): continue
                g = sp if pas == 0 else pg; setu(g, 'skin', 0.); setu(g, 'nm', 0); setu(g, 'W', Mx); setu(g, 'VP', LPt if pas == 0 else VP)
                if pas: com(g); c_ = p['color']; setu(g, 'flat_', (c_[0], c_[1], c_[2], 1.)); setu(g, 'fm', (p.get('metal', 0.), p.get('rough', .4)))
                (vs if pas == 0 else va).render()
        def com(g):
            setu(g, 'LP', LPt); s.dt.use(4); setu(g, 'S', 4); setu(g, 'E', tuple(E.tolist())); k = L['key']; setu(g, 'K', cd(k[0])); setu(g, 'Kc', tuple((hexl(k[1]) * k[2]).tolist())); k = L['rim']; setu(g, 'Rm', cd(k[0])); setu(g, 'Rc', tuple((hexl(k[1]) * k[2]).tolist())); k = L['fill']; setu(g, 'F', cd(k[0])); setu(g, 'Fc', tuple((hexl(k[1]) * k[2]).tolist())); setu(g, 'Am', tuple(L['sky'])); setu(g, 'Ag', tuple(L['floor'])); setu(g, 'pul', pul)
        body(0); s.fb.use(); s.fb.viewport = (0, 0, s.W, s.H); s.fb.clear(.05, .05, .055, 1, depth=1); C.enable(moderngl.BLEND); C.blend_func = moderngl.SRC_ALPHA, moderngl.ONE_MINUS_SRC_ALPHA
        pn = h['plates'][int(ex[2])] if h['plates'] else None
        if pn and plate:
            if pn not in _pl: _pl[pn] = tex(Image.open(pn))
            t = _pl[pn]; t.use(0); pa = t.width / t.height; va = s.W / s.H; z = max(1.03, ex[3]); sx = (va / pa if pa > va else 1) / z / 2; sy = (1 if pa > va else pa / va) / z / 2; cx = np.clip(.5 + ex[4], sx, 1 - sx); cy = np.clip(.5 - ex[5], sy, 1 - sy); s.q['crop'].value = (cx, cy, sx, sy); s.q['dim'].value = float(ex[6]); s.q['bl'].value = float(ex[7]); s.q['pul'].value = pul; C.disable(moderngl.DEPTH_TEST); s.qv.render(moderngl.TRIANGLE_STRIP); C.enable(moderngl.DEPTH_TEST)
        C.enable(moderngl.BLEND); s.fb.depth_mask = False; s.b['VP'].write(VP.astype('f4').tobytes()); s.b['y'].value = .004; s.b['c'].value = (.01, .008, .006)
        for f, (J, M, pos) in zip(h['figs'], figs):
            if pos[3] > .5:
                for (w, d, k) in ((.62, .46, .5), (.34, .24, .55)): s.b['b'].value = (float(pos[0]), float(pos[2]), w, d); s.b['k'].value = k * float(np.clip(1 - pos[1] * 1.6, .2, 1)); s.bv.render(moderngl.TRIANGLE_STRIP)
        s.fb.depth_mask = True; body(1); C.enable(moderngl.BLEND); s.fb.depth_mask = False; C.blend_func = moderngl.SRC_ALPHA, moderngl.ONE_MINUS_SRC_ALPHA
        for q in s.pr:
            if q[4].get('alpha', 1) < 1: pass
        if any(q[4].get('alpha', 1) < 1 for q in s.pr): C.blend_func = moderngl.CONSTANT_ALPHA if hasattr(moderngl, 'CONSTANT_ALPHA') else moderngl.SRC_ALPHA, moderngl.ONE; body(2); C.blend_func = moderngl.SRC_ALPHA, moderngl.ONE_MINUS_SRC_ALPHA
        if ptn: s.pb.write(pts[:ptn * 7].astype('f4').tobytes()); C.enable(moderngl.PROGRAM_POINT_SIZE); s.pp['VP'].write(VP.astype('f4').tobytes()); s.pp['px'].value = s.H * float(Pm[1, 1]); s.pv.render(moderngl.POINTS, vertices=ptn)
        s.fb.depth_mask = True; C.disable(moderngl.BLEND); C.copy_framebuffer(s.out, s.fb); a = np.frombuffer(s.out.read(components=3), 'u1').reshape(s.H, s.W, 3)[::-1]; return a
_gr = {}
def finish(a, k=0):
    H, W = a.shape[:2]
    if (H, W) not in _gr: y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; rr = np.random.default_rng(3); _gr[(H, W)] = ((1 - .30 * np.clip((x * x + y * y) * .62 - .18, 0, 1))[..., None].astype('f4'), [rr.normal(0, 2.2, (H, W, 1)).astype('f4') for _ in range(4)])
    v, g = _gr[(H, W)]; return np.clip(a * v + g[k % 4], 0, 255).astype('u1')
def mp4(sh, path, fps=30, crf=20, label=None, sub=1):
    p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{sh.W}x{sh.H}', '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', str(crf), '-preset', 'fast', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
    for i in range(sh.h['n']): p.stdin.write(finish(sh.frame(i), i).tobytes())
    p.stdin.close(); p.wait()
def strip(sh, path, cols=8, idx=None, tw=240, every=None):
    n = sh.h['n']; idx = idx or [int(x) for x in np.linspace(0, n - 1, cols * 2)] if not every else list(range(0, n, every)); th = int(tw * sh.H / sh.W); rows = -(-len(idx) // cols); I = Image.new('RGB', (cols * tw, rows * th)); d = ImageDraw.Draw(I)
    for k, i in enumerate(idx): x, y = k % cols * tw, k // cols * th; I.paste(Image.fromarray(finish(sh.frame(i), i)).resize((tw, th), Image.LANCZOS), (x, y)); d.text((x + 4, y + 3), '%.2f' % (i / sh.h['fps']), fill=(255, 230, 90))
    I.save(path, quality=88)
if __name__ == '__main__':
    import argparse; ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('--mp4'); ap.add_argument('--strip'); ap.add_argument('--w', type=int, default=390); ap.add_argument('--h', type=int, default=300); ap.add_argument('--scale', type=float, default=2); ap.add_argument('--every', type=int); ap.add_argument('--cols', type=int, default=8); ap.add_argument('--tw', type=int, default=240); a = ap.parse_args(); s = Shot(a.src, a.w, a.h, a.scale)
    if a.strip: strip(s, a.strip, a.cols, None, a.tw, a.every)
    if a.mp4: mp4(s, a.mp4, s.h['fps'])
