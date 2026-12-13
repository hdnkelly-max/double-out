#!/usr/bin/env python3
"""Composite the MASTER BOARD into every venue plate (backlog 11, gap 5 of the painted-boards audit).

  python3 tools/masterboard/bake.py [--preview DIR]

Reads  s3/plates/<name>.webp (the painted originals, never touched), tools/masterboard/master_board.png (the playable board's own texture,
see render-master.js) and tools/masterboard/boards.json (where each painted board sits). Writes s3/plates/mb/<name>.webp (same pixel size)
and tools/masterboard/placed.json (the final placement the test reads; not shipped). The playable 3D board and its hit detection are not involved.

Per board: perspective-warp the master (homography from its circumscribing square to the painted board's quad), match its lighting to the
painted board it replaces (tint, level, a gentle low-frequency gradient), soften it to the plate's own resolution, feather the edge, and
keep anything standing in front of the board (keep-out polygons) on top.
"""
import json, os, sys, math, shutil
import numpy as np, cv2
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 's3', 'plates'); OUT = os.path.join(SRC, 'mb')
SCORE = 170.0 / 225.0          # the double wire radius as a fraction of the master disc radius (R.dOut / board edge, engine.js)
K = 1.0 / SCORE                # master disc radius = K x the painted scoring radius
SS = 4                         # supersampling for the warp

def srgb2lin(a): return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def lin2srgb(a): a = np.clip(a, 0, 1); return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)

def quad_for(b):
    cx, cy = b['c']; rx, ry = b['r']; sk = b.get('sk', 0.0); near = b.get('near', 'L')
    hl, hr = (1 + sk, 1 - sk) if near == 'L' else (1 - sk, 1 + sk)
    # circumscribing square of the MASTER disc, in plate pixels: TL, TR, BR, BL
    return np.float32([[cx - rx * K, cy - ry * K * hl], [cx + rx * K, cy - ry * K * hr], [cx + rx * K, cy + ry * K * hr], [cx - rx * K, cy + ry * K * hl]])

def lum(a): return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722

def bake_plate(name, spec, master, preview):
    im = np.asarray(Image.open(os.path.join(SRC, name + '.webp')).convert('RGB'), dtype=np.float32) / 255.0
    H, W = im.shape[:2]; assert [W, H] == spec['size'], (name, W, H, spec['size'])
    lin = srgb2lin(im); out = lin.copy(); info = []
    for bi, b in enumerate(spec['boards']):
        q = quad_for(b); x0 = int(max(0, math.floor(q[:, 0].min()) - 4)); x1 = int(min(W, math.ceil(q[:, 0].max()) + 4))
        y0 = int(max(0, math.floor(q[:, 1].min()) - 4)); y1 = int(min(H, math.ceil(q[:, 1].max()) + 4)); bw, bh = x1 - x0, y1 - y0
        # master pre-shrunk (area filter) to about the size it will be drawn at, so far boards do not alias
        tgt = max(8, int(max(q[:, 0].max() - q[:, 0].min(), q[:, 1].max() - q[:, 1].min()) * SS))
        m = cv2.resize(master, (min(2048, tgt), min(2048, tgt)), interpolation=cv2.INTER_AREA)
        ms = m.shape[0]; src = np.float32([[0, 0], [ms, 0], [ms, ms], [0, ms]])
        dst = (q - np.float32([x0, y0])) * SS
        Hm = cv2.getPerspectiveTransform(src, dst)
        # premultiplied warp
        pm = m.copy(); pm[..., :3] *= pm[..., 3:4]
        w = cv2.warpPerspective(pm, Hm, (bw * SS, bh * SS), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        # scoring-disc mask (ellipse through the double wire) at SS, for lighting stats
        sc = np.zeros((bh * SS, bw * SS), np.float32)
        Hs = Hm
        circ = np.zeros((ms, ms), np.float32); cv2.circle(circ, (ms // 2, ms // 2), int(ms / 2 * SCORE * 0.97), 1.0, -1)
        sc = cv2.warpPerspective(circ, Hs, (bw * SS, bh * SS), flags=cv2.INTER_LINEAR)
        a = w[..., 3]; col = np.where(a[..., None] > 1e-4, w[..., :3] / np.maximum(a[..., None], 1e-4), 0)
        col = srgb2lin(np.clip(col, 0, 1))
        # downsample to plate resolution (area), premultiplied in linear light
        colp = col * a[..., None]
        colp = cv2.resize(colp, (bw, bh), interpolation=cv2.INTER_AREA); ap = cv2.resize(a, (bw, bh), interpolation=cv2.INTER_AREA); scd = cv2.resize(sc, (bw, bh), interpolation=cv2.INTER_AREA)
        # soften to the plate's own softness (the painted plates are soft, about 0.8 px at plate size; bigger boards are closer to sharp)
        sig = 0.55 + 0.55 * min(1.0, 14.0 / max(b['r'][0], 2.0)) * 0.5
        colp = cv2.GaussianBlur(colp, (0, 0), sig); ap = cv2.GaussianBlur(ap, (0, 0), sig * 0.8)
        mcol = np.where(ap[..., None] > 1e-4, colp / np.maximum(ap[..., None], 1e-4), 0)
        # ---- lighting match against the painted board being replaced (scoring disc only: wedges, rings, no surround)
        plate_patch = lin[y0:y1, x0:x1]; wgt = np.clip(scd, 0, 1) * (ap > 0.5)
        if wgt.sum() > 3:
            sel = wgt > 0.9
            pp, mp_ = plate_patch[sel], mcol[sel]
            if len(pp) < 12: pp, mp_ = plate_patch[wgt > 0.3], mcol[wgt > 0.3]
            # the cream wedges carry the room's light; the painted reds and greens are not the master's, so match on the bright pixels
            def bright(a): l = lum(a); t = np.percentile(l, 70); return a[l >= t].mean(0)
            pm_rgb, mm_rgb = bright(pp), bright(mp_)
            pl, ml = lum(pm_rgb), max(lum(mm_rgb), 1e-5)
            gain_l = float(np.clip(pl / ml, 0.5, 1.6))
            tint = (pm_rgb / max(pl, 1e-5)) / (mm_rgb / ml); tint = np.clip(tint, 0.6, 1.7); tint = tint / lum(tint)
            tint = tint
            lit = mcol * gain_l * tint[None, None, :]
            # the painted blacks are lifted by the room (ambient + bounce); a true black wedge would read as a hole in the plate
            pix = plate_patch[wgt > 0.9]
            if len(pix) > 6:
                floor = np.percentile(pix, 6, axis=0) * 0.85; fl = float(lum(floor))
                lit = floor[None, None, :] + lit * (1 - fl)
            # low-frequency gradient across the board (the painted board's light falls off or glows across it)
            if b['r'][0] >= 9:
                s2 = max(3.0, b['r'][0] * 0.9)
                pl_f = cv2.GaussianBlur(lum(plate_patch) * wgt, (0, 0), s2) / np.maximum(cv2.GaussianBlur(wgt, (0, 0), s2), 1e-4)
                ml_f = cv2.GaussianBlur(lum(lit) * wgt, (0, 0), s2) / np.maximum(cv2.GaussianBlur(wgt, (0, 0), s2), 1e-4)
                grad = np.clip(pl_f / np.maximum(ml_f, 1e-5), 0.72, 1.3); grad = 1 + (grad - 1) * 0.6
                lit = lit * grad[..., None]
            info.append(dict(gain=round(gain_l, 3), tint=[round(float(t), 3) for t in tint]))
        else:
            lit = mcol; info.append(dict(gain=1.0, tint=[1, 1, 1]))
        # ---- alpha, with keep-outs
        alpha = np.clip(ap, 0, 1)
        for poly in b.get('ko', []):
            km = np.zeros((H, W), np.uint8); cv2.fillPoly(km, [np.int32(poly)], 255); km = cv2.GaussianBlur(km.astype(np.float32) / 255, (0, 0), 0.7)[y0:y1, x0:x1]
            alpha = alpha * (1 - km)
        if b.get('under'):
            # a painted surround that reaches past the master's (its ring is a different shape): lay the cabinet's own dark backing under
            # the master first, colour taken from the plate just outside the painted ring
            us = float(b['under']); cx, cy = b['c']; rx, ry = b['r']
            ring = np.zeros((H, W), np.uint8); cv2.ellipse(ring, (int(round(cx)), int(round(cy))), (int(rx * us * 1.12), int(ry * us * 1.06)), 0, 0, 360, 255, -1)
            cv2.ellipse(ring, (int(round(cx)), int(round(cy))), (int(rx * us * 1.02), int(ry * us * 0.98)), 0, 0, 360, 0, -1)
            for poly in b.get('ko', []): cv2.fillPoly(ring, [np.int32(poly)], 0)
            bc = np.median(lin[ring > 0], axis=0)
            um = np.zeros((H, W), np.uint8); cv2.ellipse(um, (int(round(cx)), int(round(cy))), (int(rx * us), int(ry * us)), 0, 0, 360, 255, -1)
            for poly in b.get('ko', []): cv2.fillPoly(um, [np.int32(poly)], 0)
            um = cv2.GaussianBlur(um.astype(np.float32) / 255, (0, 0), 2.6)[y0:y1, x0:x1]
            out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - um[..., None]) + bc[None, None, :] * um[..., None]
        region = out[y0:y1, x0:x1]
        out[y0:y1, x0:x1] = region * (1 - alpha[..., None]) + lit * alpha[..., None]
        b['_bbox'] = [x0, y0, x1, y1]; b['_quad'] = [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in q]
    res = (np.clip(lin2srgb(out), 0, 1) * 255 + 0.5).astype(np.uint8)
    return res, info

def main():
    prev = None
    if '--preview' in sys.argv: prev = sys.argv[sys.argv.index('--preview') + 1]; os.makedirs(prev, exist_ok=True)
    cfg = json.load(open(os.path.join(os.path.dirname(__file__), 'boards.json')))
    mp = cv2.imread(os.path.join(os.path.dirname(__file__), 'master_board.png'), cv2.IMREAD_UNCHANGED)
    if mp.shape[2] == 3: mp = np.dstack([mp, np.full(mp.shape[:2], 255, np.uint8)])
    master = np.dstack([mp[..., 2], mp[..., 1], mp[..., 0], mp[..., 3]]).astype(np.float32) / 255.0   # RGBA, sRGB, straight alpha
    os.makedirs(OUT, exist_ok=True); man = {'master': 'tools/masterboard/master_board.png', 'score': SCORE, 'plates': {}}
    for name, spec in cfg['plates'].items():
        entry = {'size': spec['size'], 'boards': []}
        if not spec['boards']:
            entry['none'] = spec.get('none', 'no board'); man['plates'][name] = entry
            # a plate with no board is still published under mb/ unchanged, so the loader never has to know which plates have boards
            shutil.copyfile(os.path.join(SRC, name + '.webp'), os.path.join(OUT, name + '.webp'))
            continue
        res, info = bake_plate(name, spec, master, prev)
        Image.fromarray(res).save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, method=6)
        for b, inf in zip(spec['boards'], info):
            entry['boards'].append(dict(c=b['c'], r=b['r'], sk=b.get('sk', 0), near=b.get('near', 'L'), quad=b['_quad'], bbox=b['_bbox'], light=inf))
        man['plates'][name] = entry; print(name, len(entry['boards']), 'boards')
    json.dump(man, open(os.path.join(os.path.dirname(__file__), 'placed.json'), 'w'), indent=1)

if __name__ == '__main__': main()
