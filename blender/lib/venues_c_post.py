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

def beams(m, o, d, T, k=1.):
    out = np.zeros(d.shape, np.float32)
    for P, a, col, S, tan, r0, L in m['beams']:
        P = np.array(P, np.float32); a = np.array(a, np.float32); w0 = o - P; b = d @ a; dd = (d * w0).sum(-1); e = w0 @ a if w0.ndim == 1 else (w0 * a).sum(-1); den = np.maximum(1 - b * b, 1e-4)
        t = (b * e - dd) / den; s = np.clip((e - b * dd) / den, 0, L); q = P + s[..., None] * a; t2 = np.maximum(((q - o) * d).sum(-1), 0); h = np.linalg.norm(o + t2[..., None] * d - q, axis=-1); w = r0 + s * tan
        core = np.exp(-(h / w) ** 2 * 1.6) + .16 * np.exp(-(h / (w * 2.6)) ** 2)
        occ = np.clip((T - t2) / np.maximum(w, .1) + .5, 0, 1); fade = np.clip(1 - s / L, 0, 1) ** 1.3
        I = S * k * core * occ * fade * (r0 / w) ** .8 / np.maximum(np.sqrt(den), .22) * wisp(q)
        out += I[..., None] * np.array(col, np.float32)
    return out

def haze(m, o, d, T, k):
    out = np.zeros(d.shape, np.float32)
    for P, col, S in m['glow']:
        L = np.array(P, np.float32) - o; b = d @ L; h = np.sqrt(np.maximum(L @ L - b * b, .3)); I = S * k / h * (np.arctan((T - b) / h) + np.arctan(b / h)); out += I[..., None] * np.array(col, np.float32)
    return out

def disc(r, blades=9, rot=.3):
    n = int(math.ceil(r)) + 2; y, x = np.mgrid[-n:n + 1, -n:n + 1].astype(np.float32); R = np.hypot(x, y); a = np.arctan2(y, x) + rot; k = math.pi / blades; e = r * (math.cos(k) / np.cos((a % (2 * k)) - k) * .35 + .65)
    f = np.clip(e - R + .5, 0, 1); return f * (.78 + .3 * np.clip(R / max(r, 1), 0, 1) ** 4)

def glints(m, W, H, k, star=0.):
    acc = np.zeros((H, W, 3), np.float32); M = np.array(m['cam'], np.float64); inv = np.linalg.inv(M); f = m['lens']
    for P, col, S, r in m['glints']:
        c = inv @ np.array([*P, 1.]); z = -c[2]; dist = np.linalg.norm(c[:3])
        if m['pano']:
            x = (math.atan2(c[0], z) / (2 * math.pi) + .5) * W; y = (.5 - math.asin(c[1] / dist) / math.pi) * H; px = max(.8, r / dist / (2 * math.pi) * W); coc = 0
        else:
            if z < .1: continue
            ps = m['sensor'] / H; x = c[0] / z * f / ps + W / 2; y = H / 2 - (c[1] / z * f - m['shift'] * m['sensor']) / ps; px = r / z * f / ps; coc = 0
            if m['fstop']: fm = f / 1000; F = m['focus']; coc = abs(z - F) / z * fm * fm / (m['fstop'] * (F - fm)) * 1000 / ps / 2
        R = max(px, coc, .7); e = S * k * (1.0 if coc > 2 else 1.6) * min(1., (px * 3.2 + 4 * H / 1920.) / R) if coc > 2 else S * k * 2.2
        ker = disc(R) if R > 1.6 else np.exp(-(np.hypot(*np.mgrid[-3:4, -3:4]) / max(R, .9)) ** 2); n = ker.shape[0] // 2; xi, yi = int(round(x)), int(round(y))
        x0, x1, y0, y1 = max(0, xi - n), min(W, xi + n + 1), max(0, yi - n), min(H, yi + n + 1)
        if x0 >= x1 or y0 >= y1: continue
        acc[y0:y1, x0:x1] += (ker[y0 - yi + n:y1 - yi + n, x0 - xi + n:x1 - xi + n] * e)[..., None] * np.array(col, np.float32)
    return acc

def bloom(im, k, thr=.9, streak=0.):
    H, W = im.shape[:2]; b = np.maximum(im - thr, 0); b = b / (1 + b.max(-1, keepdims=True) * .06); out = 0; s = cv2.resize(b, (max(1, W // 4), max(1, H // 4)), interpolation=cv2.INTER_AREA)
    for sg, wt in ((H / 640, .5), (H / 160, .28), (H / 45, .15), (H / 16, .07)): out = out + wt * cv2.GaussianBlur(s, (0, 0), max(sg / 4 * 1.6, .6))
    if streak: out = out + streak * cv2.GaussianBlur(s, (0, 0), sigmaX=W / 60, sigmaY=.7)
    return im + k * cv2.resize(out, (W, H), interpolation=cv2.INTER_LINEAR)

A1 = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]], np.float32)
A2 = np.linalg.inv(A1)
def agx(x, power=1.12, sat=1.12):
    x = np.maximum(x, 0) @ A1.T; x = np.clip(np.log2(np.maximum(x, 1e-10)), -12.47393, 4.026069); x = (x + 12.47393) / 16.499999
    x2 = x * x; x4 = x2 * x2; x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232
    x = np.maximum(x, 0) ** power; l = (x @ np.array([.2126, .7152, .0722], np.float32))[..., None]; x = l + (x - l) * sat; x = x @ A2.T; return np.clip(x, 0, 1)   # display-referred (2.2 encoded)
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)

def post(dirn, name, out, size=None, cap=260, ev=0., hz=.02, bk=1., gk=1., bl=.55, thr=1., streak=0., power=1.12, sat=1.12, vig=.25, refl=0., wb=(1, 1, 1), lin=False, grain=.006, dark=None, fogc=(0, 0, 0), fogd=.0, sharpen=.0, floor=None):
    m = json.load(open(os.path.join(dirn, name + '.meta.json'))); z = np.load(os.path.join(dirn, name + '.npz')); im = z['rgb'].astype(np.float32); T = z['dep'].astype(np.float32); H, W = T.shape
    w, h = max(64, W // 2), max(64, H // 2); o, d = rays(m, w, h); t = cv2.resize(T, (w, h), interpolation=cv2.INTER_NEAREST); up = lambda a: cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)
    if fogd: f = 1 - np.exp(-T * fogd)[..., None]; im = im * (1 - f) + f * np.array(fogc, np.float32)
    air = beams(m, o, d, t, bk) if m['beams'] else 0
    if m['glow']: air = air + haze(m, o, d, t, hz)
    if m['fstop']: air = cv2.GaussianBlur(np.asarray(air, np.float32), (0, 0), h / 260) if np.ndim(air) else air
    if np.ndim(air): im = im + up(air.astype(np.float32))
    if refl and m['beams']:
        F = m['floor'] if floor is None else floor; zf = cv2.resize(z['z'].astype(np.float32), (w, h), interpolation=cv2.INTER_NEAREST); k = (np.abs(zf - F) < .012).astype(np.float32) * (d[..., 2] < -.001); P = o + d * t[..., None]; r = d * np.array([1, 1, -1], np.float32)
        b = beams(m, P, r, np.full_like(t, 60.), bk); fr = .06 + .94 * (1 - np.clip(-d[..., 2], 0, 1)) ** 5; b = cv2.GaussianBlur(b, (0, 0), sigmaX=h / 300, sigmaY=h / 60) * (k * fr)[..., None]; im = im + up(b.astype(np.float32)) * refl
    if m['glints']: im = im + glints(m, W, H, gk)
    im = im * 2 ** ev * np.array(wb, np.float32); im = bloom(im, bl, thr, streak)
    if vig: y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; im = im * (1 - vig * np.clip((x * x + y * y) / 2, 0, 1) ** 1.2)[..., None].astype(np.float32)
    if dark:  # soft darker, simpler patch behind the head: (x, y, rx, ry, amount)
        y, x = np.mgrid[0:1:H * 1j, 0:1:W * 1j]; q = np.exp(-(((x - dark[0]) / dark[2]) ** 2 + ((y - dark[1]) / dark[3]) ** 2)); im = im * (1 - dark[4] * q)[..., None].astype(np.float32)
    v = srgb(im) if lin else agx(im, power, sat)
    if size and tuple(size) != (W, H): v = cv2.resize(v, tuple(size), interpolation=cv2.INTER_AREA if size[0] < W else cv2.INTER_CUBIC)
    if sharpen: v = np.clip(v + sharpen * (v - cv2.GaussianBlur(v, (0, 0), 1.1)), 0, 1)
    if grain: v = v + np.random.default_rng(1).normal(0, grain, v.shape[:2] + (1,))
    p = Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)); os.makedirs(os.path.dirname(out), exist_ok=True)
    if out.endswith('.webp'):
        lo, hi, best = 30, 95, None
        while lo <= hi:
            q = (lo + hi) // 2; b = io.BytesIO(); p.save(b, 'WEBP', quality=q, method=6)
            if b.tell() <= cap * 1000: best = b.getvalue(); lo = q + 1; bq = q
            else: hi = q - 1
        open(out, 'wb').write(best); print(out, p.size, len(best) // 1000, 'KB q', bq)
    else: p.save(out, quality=92)
    return p
