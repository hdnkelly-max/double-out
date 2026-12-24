# Fast playblasts: the figures' own meshes and pictures, skinned on software GL with the solver's bones. python3 tools/anim/view.py strip|mp4 ... (see main). The Blender version of the same thing is blender/lib/anim.py
import sys, os, json, subprocess, io, numpy as np, tempfile
R0 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path[:0] = [R0 + '/blender/lib', R0 + '/tools/anim']
import moderngl, glb, rigs; from PIL import Image, ImageDraw
SITE = os.environ.get('CHARS', '/tmp/anim/site/assets/chars'); C = moderngl.create_context(standalone=True, backend='egl'); FIG = {}; MAXB = 80
VS = '''#version 330
in vec3 a;in vec3 n;in vec2 u;in vec4 j;in vec4 w;uniform mat4 VP;uniform vec4 Q[%d];uniform vec3 T[%d];uniform vec3 RP[%d];uniform vec4 root;out vec3 p;out vec3 nn;out vec2 uv;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 P=vec3(0),N=vec3(0);for(int k=0;k<4;k++){int i=int(j[k]);P+=w[k]*(rot(Q[i],a-RP[i])+T[i]);N+=w[k]*rot(Q[i],n);}float c=cos(root.z),s=sin(root.z);P=vec3(c*P.x+s*P.z,P.y,-s*P.x+c*P.z)+vec3(root.x,root.w,root.y);N=vec3(c*N.x+s*N.z,N.y,-s*N.x+c*N.z);p=P;nn=N;uv=u;gl_Position=VP*vec4(P,1);}''' % (MAXB, MAXB, MAXB)
FS = '''#version 330
in vec3 p;in vec3 nn;in vec2 uv;out vec4 o;uniform sampler2D C;uniform sampler2DShadow S;uniform mat4 L;uniform vec3 E;uniform vec3 K;
void main(){vec3 al=pow(texture(C,uv).rgb,vec3(2.2));vec3 N=normalize(nn),V=normalize(E-p);if(!gl_FrontFacing)N=-N;vec4 q=L*vec4(p+N*.012,1);float sh=0.;for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++)sh+=texture(S,vec3(q.xy*.5+.5+vec2(i,k)/900.,q.z*.5+.5-.002))/9.;
float d=max(dot(N,K),0.)*sh;vec3 rk=normalize(vec3(-K.x*1.2,.7,-.9));float r=max(dot(N,rk),0.);vec3 c=al*(vec3(1.9,1.8,1.65)*d+mix(vec3(.20,.18,.17),vec3(.55,.58,.62),N.y*.5+.5)+vec3(.55,.6,.7)*r)+.05*pow(max(dot(N,normalize(K+V)),0.),24.)*sh;c=c/(c+.75)*1.35;o=vec4(pow(clamp(c,0,1),vec3(1/2.2)),1);}'''
SV = VS.replace('out vec3 p;out vec3 nn;out vec2 uv;', '').replace('p=P;nn=N;uv=u;', '')
GF = '''#version 330
in vec3 p;out vec4 o;uniform sampler2DShadow S;uniform mat4 L;uniform vec4 lk;void main(){vec4 q=L*vec4(p,1);float sh=0.;for(int i=-2;i<=2;i++)for(int k=-2;k<=2;k++)sh+=texture(S,vec3(q.xy*.5+.5+vec2(i,k)/700.,q.z*.5+.5-.002))/25.;vec2 g=abs(fract((p.xz-lk.xy)/.25)-.5);float ln=smoothstep(.485,.5,max(g.x,g.y));vec3 c=mix(vec3(.115,.12,.13),vec3(.155,.16,.17),ln);c*=mix(.42,1.,sh);float f=smoothstep(6.,1.5,length(p.xz-lk.xy));o=vec4(mix(vec3(.09,.092,.1),c*1.6,f),1);}'''
def fig(k):
    if k in FIG: return FIG[k]
    p = f'{SITE}/{k}.glb'; f = rigs.load(p); j, b = f['j'], f['b']; from collections import OrderedDict
    N = NAMES['n']; mp = []; par = f['par']
    for n in f['names']:
        q = n
        while q is not None and q not in N: q = par.get(q)
        mp.append(N.index(q or 'Hips'))
    J = np.array(mp)[f['J']]; w = f['w']; Nn = np.zeros_like(f['P']); fn = np.cross(f['P'][f['I'][:, 1]] - f['P'][f['I'][:, 0]], f['P'][f['I'][:, 2]] - f['P'][f['I'][:, 0]])
    _, wd = np.unique(np.round(f['P'] * 1e5).astype(np.int64), axis=0, return_inverse=True); wd = wd.ravel(); A = np.zeros((wd.max() + 1, 3)); [np.add.at(A, wd[f['I'][:, q]], fn) for q in range(3)]; Nn = A[wd]; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12
    vb = C.buffer(np.hstack([f['P'], Nn, f['U'], J, w]).astype('f4').tobytes()); parts = []; o = 0
    for i, pr in enumerate(j['meshes'][0]['primitives']):
        m = j['materials'][pr['material']]; t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture'); im = Image.new('RGB', (4, 4), (180, 150, 130))
        if t: tx = j['textures'][t['index']]; src = tx.get('source', tx.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); im = Image.open(io.BytesIO(glb.image(j, b, src))).convert('RGB').resize((1024, 1024))
        T = C.texture((1024, 1024), 3, im.tobytes()); T.build_mipmaps(); T.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR); ii = f['I'][f['prim'] == i]; parts.append((T, C.buffer(ii.astype('i4').tobytes()))); o += len(ii)
    FIG[k] = dict(vb=vb, parts=[(T, C.vertex_array(PG, [(vb, '3f 3f 2f 4f 4f', 'a', 'n', 'u', 'j', 'w')], ib), C.vertex_array(PS, [(vb, '3f 20x 4f 4f', 'a', 'j', 'w')] if 'n' not in PS else [(vb, '3f 3f 2f 4f 4f', 'a', 'n', 'u', 'j', 'w')], ib)) for T, ib in parts], f=f, J=J); return FIG[k]
NAMES = {}; PG = C.program(vertex_shader=VS, fragment_shader=FS); PS = C.program(vertex_shader=SV, fragment_shader='#version 330\nvoid main(){}'); PF = C.program(vertex_shader='#version 330\nin vec3 a;uniform mat4 VP;out vec3 p;void main(){p=a;gl_Position=VP*vec4(a,1);}', fragment_shader=GF)
GV = C.vertex_array(PF, [(C.buffer(np.array([[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, -9], [9, 0, 9], [-9, 0, 9]], 'f4').tobytes()), '3f', 'a')]); SM = C.depth_texture((1024, 1024)); SM.compare_func = '<='; SM.filter = (moderngl.LINEAR, moderngl.LINEAR); SMF = C.framebuffer(depth_attachment=SM); TG = {}
def _dartmesh():
    V, I = [], []
    def lathe(pr, col, n=12):
        o = len(V)
        for z, r in pr:
            for k in range(n): a = 2 * np.pi * k / n; V.append([r * np.cos(a), r * np.sin(a), z, np.cos(a), np.sin(a), 0, *col])
        for i in range(len(pr) - 1):
            for k in range(n): a, b, c, d = o + i * n + k, o + i * n + (k + 1) % n, o + (i + 1) * n + k, o + (i + 1) * n + (k + 1) % n; I.extend([a, b, c, b, d, c])
    lathe([(.058, .0004), (.026, .0013)], (.75, .77, .8)); lathe([(.026, .0032), (.022, .0045), (-.02, .0045), (-.026, .0032)], (.72, .56, .25)); lathe([(-.026, .0022), (-.06, .0022)], (.08, .08, .09))
    for k in range(4): a = k * np.pi / 2; c, s_ = np.cos(a), np.sin(a); o = len(V); [V.append([c * r, s_ * r, z, -s_, c, .3, .85, .12, .14]) for r, z in ((.002, -.05), (.021, -.064), (.021, -.084), (.002, -.092))]; I.extend([o, o + 1, o + 2, o, o + 2, o + 3])
    return np.array(V, 'f4'), np.array(I, 'i4')
_dv, _di = _dartmesh(); PD = C.program(vertex_shader='#version 330\nin vec3 a;in vec3 n;in vec3 c;uniform mat4 VP;uniform mat4 M;out vec3 nn;out vec3 cc;void main(){nn=mat3(M)*n;cc=c;gl_Position=VP*M*vec4(a,1);}', fragment_shader='#version 330\nin vec3 nn;in vec3 cc;out vec4 o;uniform vec3 K;void main(){vec3 N=normalize(nn);float d=abs(dot(N,K));o=vec4(pow(cc*(.45+.8*d),vec3(1/1.6)),1);}')
DV = C.vertex_array(PD, [(C.buffer(_dv.tobytes()), '3f 3f 3f', 'a', 'n', 'c')], C.buffer(_di.tobytes()))
def dartM(p, d, r): d = d / np.linalg.norm(d); x = np.cross([0, 1, 0], d); x /= np.linalg.norm(x) + 1e-9; y = np.cross(d, x); m = np.eye(4); m[:3, :3] = np.stack([x, y, d], 1) * 1.4; m[:3, 3] = p; c, s = np.cos(r[2]), np.sin(r[2]); w = np.eye(4); w[0, 0] = w[2, 2] = c; w[0, 2] = s; w[2, 0] = -s; w[:3, 3] = [r[0], r[3], r[1]]; return w @ m
def look(eye, at, up=(0, 1, 0)): f = at - eye; f = f / np.linalg.norm(f); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f); V = np.eye(4); V[0, :3] = r; V[1, :3] = u; V[2, :3] = -f; V[:3, 3] = -V[:3, :3] @ eye; return V
def proj(fov, asp, n=.05, fr=40): t = 1 / np.tan(np.radians(fov) / 2); return np.array([[t / asp, 0, 0, 0], [0, t, 0, 0], [0, 0, (fr + n) / (n - fr), 2 * fr * n / (n - fr)], [0, 0, -1, 0]])
def bake(jobs, fps=30, times=None):
    tf = tempfile.mktemp('.bin'); a = ['node', R0 + '/tools/anim/bake.js', json.dumps(jobs), str(fps), tf] + ([json.dumps(times)] if times is not None else []); r = subprocess.run(a, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-3000:])
    m = json.loads(r.stdout.strip().split('\n')[-1]); raw = np.fromfile(tf, 'f4'); os.remove(tf); z = m['frames'] * len(jobs) * len(m['names']) * 7; d = raw[:z].reshape(m['frames'], len(jobs), len(m['names']), 7); m['darts'] = raw[z:].reshape(m['frames'], len(jobs), 3, 7); NAMES['n'] = m['names']; return m, d
def frame(figs, X, roots, rest, W, H, yaw=0, pitch=4, dist=4.6, at=(0, .92, 0), fov=26, ss=2, marks=None, darts=None):
    y, pt = np.radians(yaw), np.radians(pitch); at = np.array(at, float); eye = at + dist * np.array([np.sin(y) * np.cos(pt), np.sin(pt), np.cos(y) * np.cos(pt)]); VP = proj(fov, W / H) @ look(eye, at); ky = y + np.radians(-38); K = np.array([np.sin(ky) * .75, .85, np.cos(ky) * .75]); K /= np.linalg.norm(K); Lc = np.array([at[0], .9, at[2]]); s = 1 / 1.9; Lm = np.diag([s, s, -1 / 6, 1]) @ look(Lc + K * 3, Lc); Lm[2, 3] -= .5
    def bones(P, x, r, rt): Q = np.zeros((MAXB, 4), 'f4'); T = np.zeros((MAXB, 3), 'f4'); RP = np.zeros((MAXB, 3), 'f4'); n = len(x); Q[:n] = x[:, :4]; T[:n] = x[:, 4:]; RP[:n] = np.array(rt).reshape(-1, 3); P['Q'].write(Q.tobytes()); P['T'].write(T.tobytes()); P['RP'].write(RP.tobytes()); P['root'].value = tuple(r)
    SMF.use(); SMF.clear(depth=1); C.enable(moderngl.DEPTH_TEST); C.disable(moderngl.CULL_FACE); PS['VP'].write(Lm.T.astype('f4').tobytes())
    for i, k in enumerate(figs): bones(PS, X[i], roots[i], rest[i]); [v.render() for _, _, v in fig(k)['parts']]
    key = (W * ss, H * ss)
    if key not in TG: TG[key] = C.framebuffer([C.texture(key, 4)], C.depth_renderbuffer(key))
    fb = TG[key]; fb.use(); fb.clear(.09, .092, .1, 1, depth=1); SM.use(3)
    for P in (PG, PF): P['S'].value = 3; P['L'].write(Lm.T.astype('f4').tobytes()); P['VP'].write(VP.T.astype('f4').tobytes())
    PF['lk'].value = (at[0], at[2], 0, 0); GV.render(); PG['E'].value = tuple(eye); PG['K'].value = tuple(K); PG['C'].value = 0
    for i, k in enumerate(figs):
        bones(PG, X[i], roots[i], rest[i])
        for T, v, _ in fig(k)['parts']: T.use(0); v.render()
    if darts is not None:
        PD['VP'].write(VP.T.astype('f4').tobytes()); PD['K'].value = tuple(K)
        for i in range(len(figs)):
            for q in darts[i]:
                if q[0] > .5: PD['M'].write(dartM(q[1:4], q[4:7], roots[i]).T.astype('f4').tobytes()); DV.render()
    im = np.frombuffer(fb.read(components=3), 'u1').reshape(H * ss, W * ss, 3)[::-1]; return im.reshape(H, ss, W, ss, 3).mean((1, 3)).astype('u1') if ss > 1 else im
def label(im, t): I = Image.fromarray(im); ImageDraw.Draw(I).text((5, 3), t, fill=(240, 235, 220)); return np.asarray(I)
def strip(clip, figs, out, n=10, W=150, H=230, yaw=0, times=None, **kw):
    dur = json.loads(subprocess.run(['node', '-e', f'console.log(require("{R0}/tools/anim/lib.js").clip("{clip}").dur)'], capture_output=True, text=True).stdout or 0)
    ts = times or [dur * i / n for i in range(n)]; rows = []
    for k in figs:
        m, d = bake([dict(fig=k, clip=clip)], 30, ts); rows.append(np.concatenate([label(frame([k], d[i], [(0, 0, 0, 0)], m['rest'], W, H, yaw, darts=m['darts'][i], **kw), f'{k} {ts[i]:.2f}' if i == 0 else f'{ts[i]:.2f}') for i in range(len(ts))], 1))
    Image.fromarray(np.concatenate(rows, 0)).save(out, quality=90)
def mp4(jobs, out, fps=30, W=540, H=720, dur=None, loops=1, cam=None, **kw):
    if dur: jobs = [dict(j, dur=dur) for j in jobs]
    m, d = bake(jobs, fps); figs = [j['fig'] for j in jobs]; roots = [tuple(j.get('root', [0, 0, 0])) + (0,) for j in jobs]; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    fr = [frame(figs, d[i], roots, m['rest'], W, H, darts=m['darts'][i], **(dict(kw, **cam(i / fps)) if cam else kw)).tobytes() for i in range(len(d))]
    for _ in range(loops): [p.stdin.write(x) for x in fr]
    p.stdin.close(); p.wait()
if __name__ == '__main__':
    a = sys.argv; kw = json.loads(a[5]) if len(a) > 5 else {}
    if a[1] == 'strip': strip(a[2], a[3].split(','), a[4], **kw)
    elif a[1] == 'mp4': figs = a[3].split(','); sp = kw.pop('gap', 1.15); mp4([dict(fig=f, clip=a[2], root=[(i - (len(figs) - 1) / 2) * sp, 0, 0]) for i, f in enumerate(figs)], a[4], **kw)
