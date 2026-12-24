"""The designed darts shirts of the cast, per texel: the same drawing blender/jobs/cast.py uses for the stills, so a live figure can wear the shirt its portrait wears.
kit(key, X, Y, Z, warm, W, neck, detail) -> rgb (scene linear, H x W x 3) or None
  X, Y, Z: rest position in figure heights, feet at Z 0, X the figure's left, Y front negative; warm: summed weight of Arm/ForeArm/Hand bones; W: torso half width at the chest (97th percentile of |X| for
  Z .50-.60, warm < .25); neck: height of the Neck bone; detail: cloth shading around 1 (.62..1.25). Lay the result over the cloth mask only."""
import os, re, ast, numpy as np
from PIL import Image, ImageDraw, ImageFont
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); _s = open(os.path.join(R, 'blender/jobs/cast.py')).read()
KIT = eval(re.search(r'^KIT = (dict\(.*?\)\))$', _s, re.M | re.S).group(1)); HEM = eval(re.search(r'^HEM = (dict\(.*?\))', _s, re.M).group(1))
import json; HEMC = json.load(open(os.path.join(R, 'blender/data/cast_hem.json')))
lin = lambda h: np.array([(lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)])
def ss(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def band(v, a, b, w=.0009): return ss(v, a - w, a + w) * (1 - ss(v, b - w, b + w))
def word(text):
    f = ImageFont.truetype(os.path.join(R, 's3/fonts/bebas-neue-latin-400-normal.woff2'), 200); w = text.split(); L = [text] if len(text) < 13 else [' '.join(w[:len(w) // 2]), ' '.join(w[len(w) // 2:])]
    bx = [f.getbbox(l) for l in L]; W = max(b[2] - b[0] for b in bx) + 40; H = 170 * len(L) + 30; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for i, (l, b) in enumerate(zip(L, bx)): d.text(((W - (b[2] - b[0])) / 2 - b[0], 90 + 170 * i - (b[1] + b[3]) / 2), l, font=f, fill=255)
    return np.asarray(im).astype(np.float32) / 255
def kit(key, X, Y, Z, warm, W, neck, detail=1.):
    if key not in KIT: return None
    b, s2, t3, pat, name = KIT[key]; C = [lin(b), lin(s2), lin(t3)]; q = HEMC[key]; hem = q[0] + q[1] + q[3]; zz = lambda f: hem + (neck - hem) * f; ang = np.abs(np.arctan2(X, -Y)) / (np.pi / 2); u = X / W; a = np.abs(u); sl = ss(warm, .48, .52); ns = 1 - sl; e = .0009
    if pat == 'sides': v = ang - np.abs(Z - zz(.62)) * .9; P = np.maximum(ss(v, .555, .565), sl); T = band(v, .520, .560, .004) * ns
    elif pat == 'yoke': v = Z - a * .016; P = np.maximum(ss(v, zz(.8) - e, zz(.8) + e), sl); T = band(v, zz(.8) - .0075, zz(.8)) * ns
    elif pat == 'chevron': v = Z - a * .052; P = np.maximum(band(v, zz(.14), zz(.31)) * ns, sl); T = (band(v, zz(.10), zz(.13)) + band(v, zz(.32), zz(.35))) * ns
    elif pat == 'hoops': P = np.maximum((band(Z, zz(.30), zz(.42)) + band(Z, zz(.10), zz(.22))) * ns, sl); T = (band(Z, zz(.435), zz(.455)) + band(Z, zz(.235), zz(.255))) * ns
    elif pat == 'diag': v = Z + u * .085; P = 1 - ss(v, zz(.86) - e, zz(.86) + e); T = band(v, zz(.88), zz(.91)) + band(v, zz(.94), zz(.955))
    else: P = np.maximum(ss(X, -e, e) * ns, sl * (1 - ss(X, -e, e))); T = band(np.abs(X), -1., .0028) * ns * (1 - band(Z, zz(.65), zz(.82)))
    mix = lambda A, B, k: A + (B - A) * np.clip(k, 0, 1)[..., None]
    c = mix(np.broadcast_to(C[0], X.shape + (3,)), C[1], P); c = mix(c, C[2], T)
    im = word(name); H, L = im.shape; w = min(1.3 * W, (.046 if len(name) < 13 else .078) * L / H); h = w * H / L; cz = zz({'yoke': .60, 'chevron': .66, 'diag': .50}.get(pat, .735)); px = (X + w / 2) / w * L; py = (1 - (Z - cz + h / 2) / h) * H; ok = (px >= 0) & (px < L) & (py >= 0) & (py < H) & (Y < 0)
    la = np.where(ok, im[np.clip(py, 0, H - 1).astype(int), np.clip(px, 0, L - 1).astype(int)], 0) * ns
    rl = lambda q: float(q @ [.2126, .7152, .0722]); under = {'diag': C[1:2], 'split': C[:2]}.get(pat, C[:1]); ink = max([(C[2], 1.25), (np.array([.86, .83, .77]), 1.), (np.array([.008, .008, .009]), 1.)], key=lambda q: min((max(rl(q[0]), rl(z)) + .05) / (min(rl(q[0]), rl(z)) + .05) for z in under) * q[1])[0]
    return mix(c, ink, la) * np.asarray(detail)[..., None] if np.ndim(detail) else mix(c, ink, la) * detail
