# Post pass for the venue renders: analytic haze, beams, light glints with real bokeh, bloom, AgX, webp under a size cap. numpy + cv2 only.
import json, os, sys, math, io
import numpy as np, cv2
from PIL import Image

def rays(m, w, h):
    M = np.array(m['cam'], np.float32); y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    if m['pano']:
        lon = ((x + .5) / w - .5) * 2 * math.pi; lat = (.5 - (y + .5) / h) * math.pi; d = np.stack([np.sin(lon) * np.cos(lat), np.sin(lat), -np.cos(lon) * np.cos(lat)], -1)
    else:
        ps = m['sensor'] / h; d = np.stack([(x + .5 - w / 2) * ps, -(y + .5 - h / 2) * ps + m['shift'] * m['sensor'], np.full_like(x, -m['lens'])], -1)
        d /= np.linalg.norm(d, axis=-1, keepdims=True)
    return M[:3, 3], d @ M[:3, :3].T

def wisp(p, t=0.):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = 0
    for f, k in ((.55, .5), (1.3, .3), (2.9, .2)): a = a + k * np.sin(f * x + 1.7 * np.sin(f * .7 * z + t) + 4 * f) * np.sin(f * .8 * y + 1.3 * np.sin(f * .9 * x) + t) * np.sin(f * 1.1 * z + f)
    return np.clip(1 + .9 * a, .25, 2)

def gw(e, g):  # share of an entry in group g ('full' = everything)
    return sum(e[-1][:3]) if g == 'full' else e[-1][dict(base=0, a=1, b=2, c=3)[g]]
def beams(m, o, d, T, k=1., g='full'):
    out = np.zeros(d.shape, np.float32)
    for e_ in m['beams']:
        P, a, col, S, tan, r0, L = e_[:7]; S = S * gw(e_, g)
        if S <= 0: continue
        P = np.array(P, np.float32); a = np.array(a, np.float32); w0 = o - P; b = d @ a; dd = (d * w0).sum(-1); e = w0 @ a if w0.ndim == 1 else (w0 * a).sum(-1); den = np.maximum(1 - b * b, 1e-4)
        t = (b * e - dd) / den; s = np.clip((e - b * dd) / den, 0, L); q = P + s[..., None] * a; t2 = np.maximum(((q - o) * d).sum(-1), 0); h = np.linalg.norm(o + t2[..., None] * d - q, axis=-1); w = r0 + s * tan
        core = np.exp(-(h / (w * 1.25)) ** 2 * 1.3) * .85 + .20 * np.exp(-(h / (w * 3.2)) ** 2)
        occ = np.clip((T - t2) / np.maximum(w, .1) + .5, 0, 1); fade = np.clip(1 - s / L, 0, 1) ** 1.8 * (.22 + 1.05 * np.exp(-s / (L * .22)))
        I = S * k * core * occ * fade * (r0 / w) ** .8 / np.maximum(np.sqrt(den), .22) * wisp(q)
        out += I[..., None] * np.array(col, np.float32)
    return out

def haze(m, o, d, T, k, g='full'):
    out = np.zeros(d.shape, np.float32)
    for e_ in m['glow']:
        P, col, S = e_[:3]; S = S * gw(e_, g)
        if S <= 0: continue
       
        L = np.array(P, np.float32) - o; b = d @ L; h = np.sqrt(np.maximum(L @ L - b * b, .3)); I = S * k / h * (np.arctan((T - b) / h) + np.arctan(b / h)); out += I[..., None] * np.array(col, np.float32)
    return out

def disc(r, blades=9, rot=.3):
    n = int(math.ceil(r)) + 2; y, x = np.mgrid[-n:n + 1, -n:n + 1].astype(np.float32); R = np.hypot(x, y); a = np.arctan2(y, x) + rot; k = math.pi / blades; e = r * (math.cos(k) / np.cos((a % (2 * k)) - k) * .35 + .65)
    f = np.clip(e - R + .5, 0, 1); return f * (.78 + .3 * np.clip(R / max(r, 1), 0, 1) ** 4)

def glints(m, W, H, k, g='full', T=None):
    far = None if T is None else cv2.dilate(np.nan_to_num(T, nan=300., posinf=300.), np.ones((3, 3), np.uint8))      # nearest opening around the point
    acc = np.zeros((H, W, 3), np.float32); M = np.array(m['cam'], np.float64); inv = np.linalg.inv(M); f = m['lens']
    for e_ in m['glints']:
        P, col, S, r = e_[:4]; S = S * gw(e_, g)
        if S <= 0: continue
        c = inv @ np.array([*P, 1.]); z = -c[2]; dist = np.linalg.norm(c[:3])
        if m['pano']:
            x = (math.atan2(c[0], z) / (2 * math.pi) + .5) * W; y = (.5 - math.asin(c[1] / dist) / math.pi) * H; px = max(.8, r / dist / (2 * math.pi) * W); coc = 0
        else:
            if z < .1: continue
            ps = m['sensor'] / H; x = c[0] / z * f / ps + W / 2; y = H / 2 - (c[1] / z * f - m['shift'] * m['sensor']) / ps; px = r / z * f / ps; coc = 0
            if m['fstop']: fm = f / 1000; F = m['focus']; coc = abs(z - F) / z * fm * fm / (m['fstop'] * (F - fm)) * 1000 / ps / 2
        if far is not None:
            xi, yi = int(x), int(y)
            if not (0 <= xi < W and 0 <= yi < H) and (coc < 2 or xi < -coc or yi < -coc or xi > W + coc or yi > H + coc): continue
            if far[min(max(yi, 0), H - 1), min(max(xi, 0), W - 1)] < dist - .22 - .004 * dist: continue
        R = max(px, coc, .7); e = S * k * (1.0 if coc > 2 else 1.6) * min(1., (px * 3.2 + 4 * H / 1920.) / R) if coc > 2 else S * k * 2.2
        ker = disc(R) if R > 1.6 else np.exp(-(np.hypot(*np.mgrid[-3:4, -3:4]) / max(R, .9)) ** 2); n = ker.shape[0] // 2; xi, yi = int(round(x)), int(round(y))
        x0, x1, y0, y1 = max(0, xi - n), min(W, xi + n + 1), max(0, yi - n), min(H, yi + n + 1)
        if x0 >= x1 or y0 >= y1: continue
        acc[y0:y1, x0:x1] += (ker[y0 - yi + n:y1 - yi + n, x0 - xi + n:x1 - xi + n] * e)[..., None] * np.array(col, np.float32)
    return acc

def bloom(im, k):
    """Linear lens glare (a wide point-spread), so light groups still add up exactly."""
    H, W = im.shape[:2]; s = cv2.resize(im, (max(1, W // 4), max(1, H // 4)), interpolation=cv2.INTER_AREA); out = 0
    for sg, wt in ((H / 700, .42), (H / 170, .30), (H / 45, .18), (H / 14, .10)): out = out + wt * cv2.GaussianBlur(s, (0, 0), max(sg / 4 * 1.6, .6))
    return im * (1 - k) + k * cv2.resize(out, (W, H), interpolation=cv2.INTER_LINEAR)

# The one tone curve, invertible in a shader:  out = pow(1 - exp(-x), P)   x = -log(1 - pow(out, 1/P))
CURVE = .5
def T_(x, p=CURVE): return (1 - np.exp(-np.maximum(x, 0))) ** p
def Ti(v, p=CURVE): return -np.log(np.maximum(1 - np.clip(v, 0, 1) ** (1 / p), 1 / 1024.))

def homography(m, W, H):
    """image uv (0..1, y down) -> walkway uv (u left to right, v 0 at the hall end to 1 at the steps)."""
    if not m.get('walk'): return None
    M = np.array(m['cam'], np.float64); q = np.array(m['walk'], np.float64); C, X, Y = q[0], q[1] - q[0], q[3] - q[0]   # plane point = C + u X + v Y
    f, ps, sh = m['lens'], m['sensor'] / m['h'], m['shift'] * m['sensor']; R = M[:3, :3].T; t = -R @ M[:3, 3]
    K = np.array([[f / ps / m['w'], 0, -.5], [0, -f / ps / m['h'], -(.5 + sh / ps / m['h'])], [0, 0, -1.]]); A = K @ np.column_stack([R @ X, R @ Y, R @ C + t]); Hm = np.linalg.inv(A); return Hm / Hm[2, 2]

def load(dirn, name):
    m = json.load(open(os.path.join(dirn, name + '.meta.json'))); z = np.load(os.path.join(dirn, name + '.npz')); return m, {k: z[k].astype(np.float32) for k in z.files}

def grade(im, sat, wb):
    im = im * np.array(wb, np.float32); l = (im @ np.array([.2126, .7152, .0722], np.float32))[..., None]; return np.maximum(l + (im - l) * sat, 0)

def group(dirn, name, g, ev=0., hz=.02, bk=1., gk=1., bl=.10, refl=.8, sat=1., wb=(1, 1, 1), vig=.22, fogd=0., src=None, dark=None, hzg=None):
    """One light group of a view as graded scene-linear RGB (before the tone curve)."""
    m, z = load(dirn, src or f'{name}_{g}'); im = z['rgb'][..., :3]; T = z['dep']; H, W = T.shape
    w, h = max(64, W // 2), max(64, H // 2); o, d = rays(m, w, h); t = cv2.resize(T, (w, h), interpolation=cv2.INTER_NEAREST); up = lambda a: cv2.resize(a.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
    if fogd: im = im * np.exp(-np.minimum(T, 200) * fogd)[..., None]
    air = beams(m, o, d, t, bk, g) + haze(m, o, d, t, hz, g)
    if m['fstop']: air = cv2.GaussianBlur(air, (0, 0), h / 300)
    im = im + up(air)
    if refl:
        zf = cv2.resize(z['z'], (w, h), interpolation=cv2.INTER_NEAREST); k = (np.abs(zf - m['floor']) < .02).astype(np.float32) * (d[..., 2] < -.001); P = o + d * t[..., None]; r = d * np.array([1, 1, -1], np.float32)
        b = beams(m, P, r, np.full_like(t, 60.), bk, g); fr = .05 + .95 * (1 - np.clip(-d[..., 2], 0, 1)) ** 5; b = cv2.GaussianBlur(b, (0, 0), sigmaX=h / 300, sigmaY=h / 60) * (k * fr)[..., None]; im = im + up(b) * refl
    im = im + glints(m, W, H, gk, g, T if m.get('allg') else None); im = grade(im * 2 ** ev, sat, wb); im = bloom(im, bl)
    y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j].astype(np.float32); im = im * (1 - vig * np.clip((x * x + y * y) / 2, 0, 1) ** 1.2)[..., None]
    if dark: y, x = np.mgrid[0:1:H * 1j, 0:1:W * 1j].astype(np.float32); im = im * (1 - dark[4] * np.exp(-(((x - dark[0]) / dark[2]) ** 2 + ((y - dark[1]) / dark[3]) ** 2)))[..., None]
    return im.astype(np.float32), m, z

def walk_mask(m, z):
    H, W = z['dep'].shape; Hm = homography(m, W, H); y, x = np.mgrid[0:H, 0:W].astype(np.float32); p = np.stack([(x + .5) / W, (y + .5) / H, np.ones_like(x)], -1) @ Hm.T.astype(np.float32); u, v = p[..., 0] / p[..., 2], p[..., 1] / p[..., 2]
    ok = (np.abs(z['z'] - m['floor']) < .009) & (u > 0) & (u < 1) & (v > 0) & (v < 1); a = cv2.medianBlur((ok * 255).astype(np.uint8), 3); return cv2.GaussianBlur(a, (0, 0), .7).astype(np.float32) / 255, u, v, Hm

def walk_content(m, z, tex, gain=.55):
    H, W = z['dep'].shape; a, u, v, Hm = walk_mask(m, z); th, tw = tex.shape[:2]; t = Ti(tex.astype(np.float32) / 255 * .985); lv = t; acc = 0
    # manual anisotropic mip: average samples along v by the pixel footprint
    dv = np.abs(np.gradient(v, axis=0)); n = 9
    for i in range(n): acc = acc + cv2.remap(lv, (u * tw).astype(np.float32), np.clip((1 - (v + (i / (n - 1) - .5) * dv)) * th, 0, th - 1).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    c = acc / n * a[..., None] * gain
    if m['fstop']:   # the runway is out of focus where the lens says so
        fm = m['lens'] / 1000; F = m['focus']; T = np.minimum(z['dep'], 80); q = np.abs(T - F) / np.maximum(T, .1) * fm * fm / (m['fstop'] * (F - fm)) * 1000 / (m['sensor'] / H) / 2 * .55; R = float(q[a > .5].mean()) if (a > .5).any() else 0
        if R > .8: c = cv2.GaussianBlur(c, (0, 0), R)
    return c, a, t.mean((0, 1))

def webp(v, path, cap, qmax=94, lossless=False):
    a = np.clip(v, 0, 1) * 255; a = a + np.random.default_rng(1).uniform(-.5, .5, a.shape); p = Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8)); lo, hi, best, bq = 20, qmax, None, 0; os.makedirs(os.path.dirname(path), exist_ok=True)
    while lo <= hi:
        q = (lo + hi) // 2; b = io.BytesIO(); p.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= cap * 1000: best = b.getvalue(); lo = q + 1; bq = q
        else: hi = q - 1
    if best is None: b = io.BytesIO(); p.save(b, 'WEBP', quality=15, method=6); best = b.getvalue()
    open(path, 'wb').write(best); print(os.path.basename(path), p.size, len(best) // 1000, 'KB q', bq, flush=True)

def _mean(tex): return Ti(tex.astype(np.float32) / 255 * .985).mean((0, 1))
def preview(dirn, name, out, size=None, tex=None, wg=.55, **kw):
    """Quick look at a 'full' render with walkway content on top."""
    im, m, z = group(dirn, name, 'full', src=name, **kw)
    if m.get('walk') and tex is not None: c, a, _ = walk_content(m, z, tex, wg); im = im + c * 2 ** kw.get('ev', 0)
    sp = name.replace('_full', '_c')
    if m.get('walk') and tex is not None and os.path.exists(os.path.join(dirn, sp + '.npz')): g, _, _ = group(dirn, sp[:-2], 'c', **kw); im = im + cv2.resize(g, (im.shape[1], im.shape[0])) * (1 - a[..., None]) * _mean(tex) * wg
    v = T_(im); v = cv2.resize(v, size, interpolation=cv2.INTER_CUBIC) if size else v; Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).save(out, quality=92); return v
