# scene-linear layers -> what the game loads. out = curve(sum of layers); base = the full picture, _a and _b = one light group on black (same curve, same exposure).
# standalone: python lib/venues_b_grade.py <opens|dpnz> <shot> <dir with npz of any seeds> <out dir>
import sys, os, glob, json, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from venues_b import *

def finish(V, key, shot, L, out, tag, final=False):
    s = V.SHOTS.get(shot, {}); M = V.META; e = 2. ** s.get('exposure', M['exposure']); os.makedirs(out, exist_ok=True); d = L.get('depth'); G = [g for g in ('rest', 'a', 'b') if g in L]
    if shot == 'env':
        px = sum(L[g] for g in G) * e; px = down(px, px.shape[1] // 512); p = pil(px); webp(p, f'{out}/{tag}.webp', 40) if final else p.save(f'{out}/{tag}.jpg', quality=92); return
    o = {}
    for g in G:
        a = L[g].astype('f') * e; a = grade(a, d, haze=s.get('haze', .012), haze_col=np.array(M['haze_col']) if g == 'rest' else (0, 0, 0), haze_mix=s.get('haze_mix', .5), bloom=s.get('bloom', M.get('bloom', .05)), thr=1.6, vig=s.get('vig', .14), dark=s.get('dark')); o[g] = roll(satur(a, M.get('sat', 1))) * np.array(M.get('gain', (1, 1, 1)), 'f')
    H_, W_ = o['rest'].shape[:2]; yy, xx = np.mgrid[0:H_, 0:W_]; yy = 1 - yy / H_; xx = xx / W_
    for cx, cy, rx, ry, k_ in s.get('lift', []):
        m = np.clip(1.6 - np.maximum(np.abs(xx - cx) / rx, np.abs(yy - cy) / ry), 0, .6)[..., None] / .6; m = m * m * (3 - 2 * m)
        for g in o: o[g] = o[g] * (1 + (k_ - 1) * m)
    for w_, y0, y1, sx0, sx1, sy0, sy1 in s.get('heal', []):
        n_ = int(w_ * W_); m = (np.clip((yy - y0) / .02, 0, 1) * np.clip((y1 - yy) / .02, 0, 1))[:, :n_, None] * np.clip((n_ - np.arange(n_)) / (n_ * .25), 0, 1)[None, :, None]
        for g in o: src_ = np.median(o[g][int((1 - sy1) * H_):int((1 - sy0) * H_), int(sx0 * W_):int(sx1 * W_)], axis=(0, 1)); o[g][:, :n_] = o[g][:, :n_] * (1 - m) + src_ * m
    # black point: the darkest 5% of the frame lands on about 10 of 255 and neutral, with a soft toe (taken out of the layers themselves, so they still add up to the picture)
    for g in [g for g in ('rest', 'a', 'rest') if g in o]:
        bk = np.clip([np.percentile(sum(o[q][::3, ::3, c] for q in o), 5) - .0014 for c in range(3)], 0, .016).astype('f'); y_ = o[g] - bk; o[g] = (y_ + np.sqrt(y_ * y_ + 1e-6)) / 2 if g == 'rest' else np.maximum(y_, 0)
    full = sum(o.values()); base = pil(full, .006)
    if final and 'fig' not in tag and 'white' not in tag: base = base.filter(ImageFilter.UnsharpMask(1.1, 45, 1))
    a = np.asarray(base).astype('f'); print(tag, 'p5', np.percentile(a.reshape(-1, 3), 5, axis=0), 'mean', a.mean().round(1), 'under 25%', (a.mean(2) < 64).mean().round(2), flush=True)
    if not final: base.save(f'{out}/{tag}.jpg', quality=92)
    else: webp(base, f'{out}/{tag}.webp', s['kb'])
    if len(G) < 3: return full
    H, W = full.shape[:2]; hs = (W // 2, H // 2)
    for g in 'ab':
        p = pil(o[g]).resize(hs, Image.LANCZOS); webp(p, f'{out}/{tag}_{g}.webp', 90) if shot != 'card' else None
    if shot == 'card': return full
    z = d[::-1].astype('f') * 60; z = np.maximum(np.where(z < .05, 40, z), .3); near, far = np.percentile(z, .5), np.percentile(z, 99.5); q = np.clip((1 / z - 1 / far) / (1 / near - 1 / far), 0, 1); q = Image.fromarray((q * 255).astype('uint8')).resize(hs, Image.LANCZOS).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(5 * W / 1290 + 1)); webp(q, f'{out}/{tag}_d.webp', 40)
    # proof: what ships, with both groups taken away again, against the rest layer
    if final:
        rd = lambda x, sz=None: np.asarray((Image.open(f'{out}/{tag}{x}.webp').convert('RGB').resize(sz, Image.BICUBIC) if sz else Image.open(f'{out}/{tag}{x}.webp').convert('RGB'))).astype('f') / 255
        b = uncurve(rd('')); A, B = uncurve(rd('_a', (W, H))), uncurve(rd('_b', (W, H))); off = curve(b - A - B); tr = curve(o['rest'][::-1]); df = np.abs(off - tr); print('proof: groups off, mean error %.4f, p99 %.4f' % (df.mean(), np.percentile(df, 99)))
        boost = curve(b + A * .8 + B * 1.5); Image.fromarray((np.clip(np.concatenate([rd(''), off, tr, df * 4, boost], 1), 0, 1) * 255).astype('uint8')).resize((W * 5 // 4, H // 4)).save(f'{out}/{tag}_proof.jpg', quality=88)
    return full

if __name__ == '__main__':
    key, shot, src, dst = sys.argv[1:5]; V = importlib.import_module('venues_b_' + key); S = {}
    for f in glob.glob(f'{src}/**/{key}_{shot}_*s*.npz', recursive=True):
        if '_fig' in f or '_white' in f: continue
        for a, b in np.load(f).items(): S.setdefault(a, []).append(b.astype('f'))
    print({a: len(b) for a, b in S.items()}); S = {a: [sum(b) / len(b)] for a, b in S.items()}
    pf = f'{src}/{key}_{shot}_patch.npz'
    if os.path.exists(pf):
        z = np.load(pf); q = z['px'].astype('f'); x0, y0, x1, y1 = z['box']; H, W = q.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; yy = 1 - (yy + .5) / H; xx = (xx + .5) / W; fe = .012
        m = np.clip(np.minimum(np.minimum(xx - x0, x1 - xx), np.minimum(yy - y0, y1 - yy)) / fe - .15, 0, 1)[..., None]; S['rest'][0] = S['rest'][0] * (1 - m) + q * m; print('patched', z['box'])
    finish(V, key, shot, {a: sum(b) / len(b) for a, b in S.items()}, dst, f'{key}_{shot}', True)
