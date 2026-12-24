# Software-GL helpers: UV-space bakes, ray-free ambient occlusion, a quick PBR preview (moderngl on EGL)
import moderngl, numpy as np
C = moderngl.create_context(standalone=True, backend='egl')
def tex(a, mips=True, rep=True):
    a = np.ascontiguousarray(a); f = 'f4' if a.dtype == np.float32 else 'f1'; t = C.texture((a.shape[1], a.shape[0]), a.shape[2] if a.ndim > 2 else 1, a.tobytes(), dtype=f); t.repeat_x = t.repeat_y = rep
    if mips: t.build_mipmaps(); t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR); t.anisotropy = 8
    else: t.filter = (moderngl.LINEAR, moderngl.LINEAR)
    return t
def uvbake(U, I, attrs, size):
    """rasterise per-vertex attributes (V x k float) into UV space; returns size x size x k and the coverage mask"""
    out = []; ms = None; idx = I.astype('i4').ravel()
    for s in range(0, attrs.shape[1], 3):
        a = attrs[:, s:s + 3]; k = a.shape[1]; a = np.pad(a, ((0, 0), (0, 3 - k))).astype('f4')
        p = C.program(vertex_shader='#version 330\nin vec2 u;in vec3 a;out vec3 v;void main(){v=a;gl_Position=vec4(u*2.-1.,0,1);}', fragment_shader='#version 330\nin vec3 v;out vec4 o;void main(){o=vec4(v,1.);}')
        vb = C.buffer(np.hstack([U.astype('f4'), a]).tobytes()); va = C.vertex_array(p, [(vb, '2f 3f', 'u', 'a')], C.buffer(idx.tobytes())); t = C.texture((size, size), 4, dtype='f4'); fb = C.framebuffer([t]); fb.use(); fb.clear(); C.disable(moderngl.CULL_FACE | moderngl.DEPTH_TEST)
        C.wireframe = False; va.render(); r = np.frombuffer(t.read(), 'f4').reshape(size, size, 4); out.append(r[..., :k].copy()); ms = r[..., 3] > .5
        for x in (vb, va, t, fb, p): x.release()
    return np.concatenate(out, 2), ms
def _lookdir(d):
    d = d / np.linalg.norm(d); up = np.array([0, 1, 0]) if abs(d[1]) < .9 else np.array([1, 0, 0]); r = np.cross(up, d); r /= np.linalg.norm(r); u = np.cross(d, r); return np.stack([r, u, d])
def vertex_ao(P, N, I, n=220, res=768, bias=.004, floor=False):
    """fraction of the cosine-weighted hemisphere that is open at each vertex, from n orthographic depth maps"""
    p = C.program(vertex_shader='#version 330\nin vec3 a;uniform mat3 R;uniform vec3 c;uniform float s;out float z;void main(){vec3 q=R*(a-c)*s;z=q.z;gl_Position=vec4(q.xy,-q.z*.5,1);}', fragment_shader='#version 330\nin float z;out float o;void main(){o=z;}')
    vb = C.buffer(P.astype('f4').tobytes()); va = C.vertex_array(p, [(vb, '3f', 'a')], C.buffer(I.astype('i4').tobytes())); t = C.texture((res, res), 1, dtype='f4'); fb = C.framebuffer([t], C.depth_renderbuffer((res, res)))
    c = (P.min(0) + P.max(0)) / 2; s = 1 / (np.linalg.norm(P - c, axis=1).max() * 1.02); g = (1 + 5 ** .5) / 2; occ = np.zeros(len(P)); tot = np.zeros(len(P)); Q = P + N * bias
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; r = np.sqrt(1 - y * y); a = 2 * np.pi * i / g; d = np.array([np.cos(a) * r, y, np.sin(a) * r]); w = np.clip(N @ d, 0, None); R = _lookdir(d); fb.use(); fb.clear(-9, depth=1); C.enable(moderngl.DEPTH_TEST)
        p['R'].write(R.T.astype('f4').tobytes()); p['c'].value = tuple(c); p['s'].value = s; va.render(); z = np.frombuffer(t.read(), 'f4').reshape(res, res); q = (Q - c) @ R.T * s; x = np.clip(((q[:, 0] + 1) / 2 * res).astype(int), 0, res - 1); yy = np.clip(((q[:, 1] + 1) / 2 * res).astype(int), 0, res - 1)
        vis = z[yy, x] <= q[:, 2] + .004; occ += w * vis; tot += w
    C.disable(moderngl.DEPTH_TEST); return occ / np.maximum(tot, 1e-6)
PV = '#version 330\nin vec3 a;in vec3 n;in vec2 u;in vec4 t;uniform mat4 M;out vec3 p;out vec3 nn;out vec2 uv;out vec3 tt;out vec3 bb;void main(){p=a;nn=n;uv=u;tt=t.xyz;bb=cross(n,t.xyz)*t.w;gl_Position=M*vec4(a,1);}'
PF = '''#version 330
in vec3 p;in vec3 nn;in vec2 uv;in vec3 tt;in vec3 bb;out vec4 o;uniform sampler2D C,R,B;uniform sampler2DShadow S;uniform mat4 L;uniform vec3 E;uniform float flat_;uniform float ns;uniform vec3 K,F2,F3;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(3.14159*d*d);}
vec3 light(vec3 N,vec3 V,vec3 l,vec3 c,vec3 al,float r){float nl=max(dot(N,l),0.);vec3 h=normalize(l+V);float nh=max(dot(N,h),0.),nv=max(dot(N,V),.05),vh=max(dot(V,h),0.);float a=r*r,k=a/2.;float g=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);float f=.04+.96*pow(1.-vh,5.);return c*nl*(al/3.14159+ggx(nh,a)*g*f);}
void main(){vec3 al=lin(texture(C,uv).rgb);vec3 orm=texture(R,uv).rgb;vec3 nm=texture(B,uv).rgb*2.-1.;nm.xy*=ns;vec3 N=normalize(nn);float r=orm.g,ao=orm.r;if(flat_>.5){r=.86;ao=1.;}
 if(dot(tt,tt)>.1)N=normalize(normalize(tt)*nm.x+normalize(bb)*nm.y+N*nm.z);vec3 V=normalize(E-p);if(dot(N,V)<0.)N=N;
 vec4 q=L*vec4(p+normalize(nn)*.006,1);float sh=0.;for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++)sh+=texture(S,vec3(q.xy*.5+.5+vec2(i,k)/1024.,q.z*.5+.5-.002))/9.;
 vec3 c=light(N,V,K,vec3(3.6,3.35,3.0)*sh,al,r)+light(N,V,F2,vec3(.55,.62,.72),al,r)+light(N,V,F3,vec3(2.2,2.35,2.6),al,r);
 vec3 hemi=mix(vec3(.10,.09,.085),vec3(.34,.36,.40),N.y*.5+.5);c+=hemi*al*ao;float fr=.04+.5*pow(1.-max(dot(N,V),0.),5.)*(1.-r);c+=hemi*fr*ao*1.5;
 c*=1.12;c=(c*(2.51*c*.6+.03))/(c*.6*(2.43*c*.6+.59)+.14)*.6;c=clamp(c,0.,1.);o=vec4(pow(c,vec3(1/2.2)),1);}'''
_pp = None
def persp(eye, at, fov, asp):
    f = at - eye; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); V = np.eye(4); V[0, :3] = r; V[1, :3] = u; V[2, :3] = -f; V[:3, 3] = -V[:3, :3] @ eye
    t = 1 / np.tan(np.radians(fov) / 2); n, fr = .05, 30; Pm = np.array([[t / asp, 0, 0, 0], [0, t, 0, 0], [0, 0, (fr + n) / (n - fr), 2 * fr * n / (n - fr)], [0, 0, -1, 0]]); return Pm @ V
def tangents(P, N, U, I):
    e1 = P[I[:, 1]] - P[I[:, 0]]; e2 = P[I[:, 2]] - P[I[:, 0]]; d1 = U[I[:, 1]] - U[I[:, 0]]; d2 = U[I[:, 2]] - U[I[:, 0]]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; r = np.where(abs(r) < 1e-14, 1e-14, r)[:, None]
    t = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / r; b = (e2 * d1[:, :1] - e1 * d2[:, :1]) / r; t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; b /= np.linalg.norm(b, axis=1, keepdims=True) + 1e-12; Tn = np.zeros_like(P); Bn = np.zeros_like(P)
    for k in range(3): np.add.at(Tn, I[:, k], t); np.add.at(Bn, I[:, k], b)
    Tn -= N * (Tn * N).sum(1, keepdims=True); Tn /= np.linalg.norm(Tn, axis=1, keepdims=True) + 1e-12; w = -np.sign((np.cross(N, Tn) * Bn).sum(1)); return np.hstack([Tn, np.where(w == 0, 1, w)[:, None]])
def draw(parts, eye, at, fov, W, H, bg=(.16, .165, .175), flat=False, ns=1., ss=2, key=(-.55, .75, .75)):
    """parts: list of dict(P,N,U,I,T, col, orm, nrm) with uint8 textures; returns H x W x 3 uint8. Shadowed key, fill, rim, hemisphere x AO, filmic"""
    global _pp
    if _pp is None: _pp = (C.program(vertex_shader=PV, fragment_shader=PF), C.program(vertex_shader='#version 330\nin vec3 a;uniform mat4 L;void main(){gl_Position=L*vec4(a,1);}', fragment_shader='#version 330\nvoid main(){}'))
    pg, sp = _pp; allP = np.concatenate([q['P'] for q in parts]); c = (allP.min(0) + allP.max(0)) / 2; rad = np.linalg.norm(allP - c, axis=1).max() * 1.05; kd = np.array(key, float); kd /= np.linalg.norm(kd); R = _lookdir(kd); L = np.eye(4); L[:3, :3] = R / rad; L[2] *= -1; L[:3, 3] = -L[:3, :3] @ c
    dt = C.depth_texture((2048, 2048)); dt.compare_func = '<='; dt.filter = (moderngl.LINEAR, moderngl.LINEAR); sf = C.framebuffer(depth_attachment=dt); sf.use(); sf.clear(depth=1); C.enable(moderngl.DEPTH_TEST); G = []
    if 'L' in sp: sp['L'].write(L.T.astype('f4').tobytes())
    for q in parts:
        vb = C.buffer(np.hstack([q['P'], q['N'], q['U'], q['T']]).astype('f4').tobytes()); ib = C.buffer(q['I'].astype('i4').tobytes()); C.vertex_array(sp, [(vb, '3f 32x', 'a')] if 0 else [(vb, '3f 36x', 'a')], ib).render(); G.append((vb, ib))
    fb = C.framebuffer([C.texture((W * ss, H * ss), 4)], C.depth_renderbuffer((W * ss, H * ss))); fb.use(); fb.clear(*bg, 1, depth=1); M = persp(np.array(eye, 'f8'), np.array(at, 'f8'), fov, W / H); pg['M'].write(M.T.astype('f4').tobytes()); pg['L'].write(L.T.astype('f4').tobytes()); pg['E'].value = tuple(eye); pg['flat_'].value = float(flat); pg['ns'].value = ns; vd = np.array(eye, float) - np.array(at, float); vd /= np.linalg.norm(vd); rr = np.cross([0, 1, 0], vd); rr /= np.linalg.norm(rr); W3 = lambda x, y, z: tuple((rr * x + np.array([0, 1, 0]) * y + vd * z) / np.linalg.norm([x, y, z])); pg['K'].value = tuple(kd); pg['F2'].value = W3(.9, .2, .6); pg['F3'].value = W3(.6, .7, -.9); dt.use(3); pg['S'].value = 3
    for q, (vb, ib) in zip(parts, G):
        for i, nme in enumerate(('col', 'orm', 'nrm')):
            k = '_t' + nme
            if k not in q: q[k] = tex(q[nme])
            q[k].use(i); pg['CRB'[i]].value = i
        C.vertex_array(pg, [(vb, '3f 3f 2f 4f', 'a', 'n', 'u', 't')], ib).render()
    im = np.frombuffer(fb.read(components=3), 'u1').reshape(H * ss, W * ss, 3)[::-1].reshape(H, ss, W, ss, 3).mean((1, 3)).astype('u1'); C.disable(moderngl.DEPTH_TEST); return im
