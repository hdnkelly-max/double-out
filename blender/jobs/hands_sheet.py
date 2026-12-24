# Proof sheet of the new hand on fitted figures. usage: OUT=<dir with chars/ and hands/> python3 hands_sheet.py <key> <out.jpg> [px]
# Row 1 and 2: the shapes from the palm side and from the back; row 3: the arm at the set, at the release and in the follow-through, from his throwing side
import os, sys, json, numpy as np, cv2
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_ + '/../lib'); import gl, glb, handpose
from PIL import Image
k, out = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 250; O = os.environ['OUT']; info = json.load(open(f'{O}/hands/{k}.json'))['hands']; F = handpose.Fig(f'{O}/chars/{k}.glb', info); m = F.m; mm = 1 / 1780.; nz = handpose.nz
def flat(col): return np.tile(np.array(col, 'u1'), (4, 4, 1))
def solid(V, I, N, col, rough=90): return dict(P=V, N=N, U=np.zeros((len(V), 2)), I=I, T=np.tile([1., 0, 0, 1], (len(V), 1)), col=flat(col), orm=flat((255, rough, 0)), nrm=flat((128, 128, 255)))
def cyl(c, a, r0, r1, l0, l1, col, rough=90, n=18):
    a = nz(a); u = nz(np.cross(a, [.3, 1, .2])); w = np.cross(a, u); an = np.linspace(0, 2 * np.pi, n, endpoint=False); rg = np.outer(np.cos(an), u) + np.outer(np.sin(an), w); V = np.concatenate([c + a * l0 + rg * r0, c + a * l1 + rg * r1, [c + a * l0, c + a * l1]]); i = np.arange(n); j = (i + 1) % n; I = np.concatenate([np.c_[i, j, j + n], np.c_[i, j + n, i + n], np.c_[j, i, i * 0 + 2 * n], np.c_[i + n, j + n, i * 0 + 2 * n + 1]]); N = np.concatenate([rg, rg, [-a, a]]); return solid(V, I, N, col, rough)
def dart(c, a, s=1.4):
    a = nz(a); r = 5.2 * mm; o = [cyl(c, a, r * .8, r, -24 * mm * s, -14 * mm * s, (196, 160, 70), 60), cyl(c, a, r, r, -14 * mm * s, 18 * mm * s, (196, 160, 70), 55), cyl(c, a, r, r * .45, 18 * mm * s, 24 * mm * s, (196, 160, 70), 60), cyl(c, a, 1.1 * mm * s, .2 * mm, 24 * mm * s, 52 * mm * s, (190, 195, 205), 40), cyl(c, a, 2.2 * mm * s, 2.0 * mm * s, -62 * mm * s, -24 * mm * s, (30, 30, 34), 70)]
    u = nz(np.cross(a, [.2, 1, .1])); w = np.cross(a, u)
    for d in (u, w): q0 = c - a * 62 * mm * s; q1 = c - a * 96 * mm * s; e = d * 15 * mm * s; V = np.array([q0, q0 + e * .55 - a * 8 * mm * s, q1 + e, q1 - e, q0 - e * .55 - a * 8 * mm * s]); n = np.cross(a, d); V2 = np.concatenate([V + n * .2 * mm, V - n * .2 * mm]); I = np.array([[0, 1, 2], [0, 2, 3], [0, 3, 4], [5, 7, 6], [5, 8, 7], [5, 9, 8]]); o.append(solid(V2, I, np.concatenate([np.tile(n, (5, 1)), np.tile(-n, (5, 1))]), (150, 24, 30), 120))
    return o
def figpart(P, N, keep=None):
    I = m['I'] if keep is None else m['I'][keep]; return dict(P=P, N=N, U=m['U'], I=I, T=gl.tangents(P, N, m['U'], m['I']), col=F.ims[0], orm=F.ims[1], nrm=F.ims[2])
def things(sd, nm, s=1.4):
    h = info[sd]['hold']
    if nm == 'grip': return dart(*F.held(sd, h['grip']), s)
    if nm == 'spares': return [x for q in h['spares'] for x in dart(*F.held(sd, q), s)]
    if nm == 'glass': c, a = F.held(sd, h['glass']); a = a * (1 if a[1] > 0 else -1); return [cyl(c, a, 33 * mm, 41 * mm, -62 * mm, 88 * mm, (150, 105, 40), 30, 28), cyl(c, a, 41 * mm, 41 * mm, 88 * mm, 100 * mm, (236, 232, 220), 120, 28)]
    if nm == 'cup': c, a = F.held(sd, h['cup']); return [cyl(c, a, 11 * mm, 11 * mm, -95 * mm, 95 * mm, (212, 172, 70), 35)]
    return []
def label(im, t): im = im.copy(); cv2.putText(im, t, (8, 22), 0, .6, (255, 255, 255), 1, cv2.LINE_AA); return im
AW = {sd: (m['W'] / m['W'].sum(1, keepdims=True) * np.isin(m['J'], [i for i, n in enumerate(m['names']) if n.startswith(sd) and ('Arm' in n or 'Hand' in n)])).sum(1) for sd in ('Right', 'Left')}
RU = np.array([[0, 0, 1.], [1, 0, 0], [0, 1, 0]]); rows = [[], []]
for nm, sd in (('grip', 'Right'), ('release', 'Right'), ('follow', 'Right'), ('spares', 'Left'), ('loose', 'Right'), ('fist', 'Right'), ('open', 'Right'), ('point', 'Right'), ('clap', 'Right'), ('glass', 'Right'), ('cup', 'Right')):
    P, N = F.pose({sd: nm}); hi = F.ni[sd + 'Hand']; Hd = F.can(hi); x, y = np.array(info[sd]['restX']), np.array(info[sd]['restY']); Fp = np.stack([x, y, np.cross(x, y)], 1); T = lambda v: (v - Hd) @ Fp @ RU.T; L = info[sd]['length'] / 1.78; near = (np.linalg.norm(P[m['I']].mean(1) - Hd, axis=1) < 2.6 * L) & (AW[sd][m['I']].min(1) > .5); pts = [figpart(T(P), N @ Fp @ RU.T, near)]
    for q in things(sd, nm): q['P'] = T(q['P']); q['N'] = q['N'] @ Fp @ RU.T; pts.append(q)
    sg = 1 if sd == 'Right' else -1; at = np.array([.05 * sg, .40, .06]) * L
    for r, d in ((0, (.45 * sg, .15, 1)), (1, (-.75 * sg, .25, -.8))): e = at + nz(d) * 3.3 * L; rows[r].append(label(gl.draw(pts, e, at, 24, W, W, key=(-.4, .8, .6) if r == 0 else (.3, .8, -.6)), ('trophy handle' if nm == 'cup' else nm) + (' (left)' if sd == 'Left' else '') if r == 0 else ''))
sheet = [np.hstack(rows[0]), np.hstack(rows[1])]
# the arm from his throwing side
def scan(x, target, ax):
    best = None; x = nz(x); u = nz(np.cross(x, [0, 0, 1.])); v = np.cross(x, u)
    for t in np.radians(np.arange(0, 360, 2)): y = np.cos(t) * u + np.sin(t) * v; z = np.cross(x, y); d = (np.stack([x, y, z], 1) @ ax) @ nz(target); best = (d, y) if best is None or d > best[0] else best
    return best[1]
ax = np.array(info['Right']['hold']['grip']['axis']); B = m['bones']; w3 = (sheet[0].shape[1] // 3); ims = []
for nm, up, fo, hx, hy in (('grip', (-.22, .16, 1), (-.02, .90, .44), (0, .99, -.12), None), ('release', (-.20, .06, 1), (-.06, .80, .60), (-.03, .64, .77), (.55, -.25, .8)), ('follow', (-.16, .22, 1), (-.10, .10, 1), (-.06, -.36, .93), (.25, -.9, -.35))):
    hy = scan(hx, (0, .04, 1), ax) if hy is None else hy; P, N = F.pose({'Right': nm, 'Left': 'spares'}, [('RightArm', 'RightForeArm', up), ('RightForeArm', 'RightHand', fo)], {'Right': (hx, hy)}); pts = [figpart(P, N)] + (things('Right', 'grip') if nm == 'grip' else []) + things('Left', 'spares'); sh = B['RightArm']; at = np.array([sh[0], sh[1] + .03, sh[2] + .20]); e = at + nz((-1, .05, .28)) * 2.6; hh = sheet[0].shape[0] * 2
    ims.append(label(gl.draw(pts, e, at, 2 * np.degrees(np.arctan(.33 / 2.6)), w3, int(w3 * .8), key=(-.6, .7, .35)), {'grip': 'set', 'release': 'release', 'follow': 'follow-through'}[nm]))
r3 = np.hstack(ims); r3 = np.pad(r3, ((0, 0), (0, sheet[0].shape[1] - r3.shape[1]), (0, 0)))
Image.fromarray(np.vstack(sheet + [r3])).save(out, quality=90)
