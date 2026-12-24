#!/usr/bin/env python3
"""Stop-gap until the figures with the modelled hands are rendered: title and sign-in figures built from the hands-free cast busts, and Hayden's grey beard brought to the brown of his match model.
tools/look/nohands.py beard | title"""
import sys, os, numpy as np, cv2
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); C = R + '/s4/look/cast/'; T = R + '/s4/look/title/'
load = lambda f: np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255
def save(a, f, q=88): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f, quality=q, method=6, alpha_quality=92)
def ss(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def beard():      # where his beard is in each picture (share of the frame: centre x, centre y, half width, half height), measured on the stills
    for k, (cx, cy, rx, ry) in dict(bust=(.455, .555, .19, .135), face=(.475, .66, .235, .17), hero=(.503, .305, .125, .065), win=(.475, .30, .115, .062)).items():
        f = C + 'hayden_%s.webp' % k; a = load(f); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; c = a[..., :3]; mx, mn = c.max(2), c.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3); L = c @ [.2126, .7152, .0722]
        zone = ss(1 - ((x / w - cx) / rx) ** 2 - ((y / h - cy) / ry) ** 2, 0, .25); low = ss(y / h, cy - ry * .55, cy - ry * .15); m = zone * low * (1 - ss(sat, .22, .40)) * a[..., 3]; m = cv2.GaussianBlur(m, (0, 0), max(1, w / 700)) * a[..., 3]
        tgt = np.stack([L * .95 + .02, L * .70, L * .50], 2) * .86; c = c + (tgt - c) * (m * .9)[..., None]; save(np.dstack([c, a[..., 3]]), f, 92)
def put(cv, k, cx, top, size, ppm, x0, z1):      # a bust into a title frame: metres on the figure's plane
    a = load(C + k + '_bust.webp'); n = int(round(size * ppm)); p = np.asarray(Image.fromarray((np.dstack([a[..., :3] * a[..., 3:], a[..., 3:]]) * 255).astype(np.uint8), 'RGBA').resize((n, n), Image.LANCZOS)).astype(np.float32) / 255
    v = np.linspace(0, 1, n)[:, None, None]; u = np.linspace(0, 1, n)[None, :, None]; g = np.array([.93, .84, .76]) * (1 - .55 * ss(v, .60, 1.)); g = g * (1 - .18 * ss(u, .45, .8)); p = np.dstack([p[..., :3] * g, p[..., 3]])
    X, Y = int(round((cx - x0) * ppm - n / 2)), int(round((z1 - top) * ppm)); H, W = cv.shape[:2]; a0, b0, a1, b1 = max(0, X), max(0, Y), min(W, X + n), min(H, Y + n); s = p[b0 - Y:b1 - Y, a0 - X:a1 - X]; cv[b0:b1, a0:a1] = s + cv[b0:b1, a0:a1] * (1 - s[..., 3:])
def out(cv, f): al = np.maximum(cv[..., 3:], 1e-4); save(np.dstack([np.where(cv[..., 3:] > .003, cv[..., :3] / al, 0), cv[..., 3]]), T + f)
def title():
    for k in ('hayden', 'tdavid', 'tlee', 'tgene', 'taroha', 'tmatt', 'tpriya', 'ttane', 'tgraham'):
        cv = np.zeros((1500, 900, 4), np.float32); put(cv, k, .04, 1.85, 1.41, 750, -.66, 1.95); out(cv, 'hero_%s.webp' % k); r = Image.open(T + 'hero_%s_rim.webp' % k); Image.new(r.mode, r.size, 0).save(T + 'hero_%s_rim.webp' % k, quality=60)
    ppm = 1408 / 2.6; cv = np.zeros((1100, 1408, 4), np.float32)
    for k, x, t in (('tdavid', -.68, 1.86), ('tlee', .74, 1.82), ('tgene', .30, 1.93), ('hayden', -.20, 1.92)): put(cv, k, x, t, 1.72, ppm, .02 - 1.3, 1.98)
    cv *= (1 - ss(np.linspace(0, 1, 1100), .80, .93))[:, None, None]; out(cv, 'hero_group.webp'); r = Image.open(T + 'hero_group_rim.webp'); Image.new(r.mode, r.size, 0).save(T + 'hero_group_rim.webp', quality=60)
for a in sys.argv[1:]: globals()[a]()
