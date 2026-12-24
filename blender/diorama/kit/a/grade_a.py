"""Light-group EXR data -> plates. python lib/grade_a.py <key> <view> <in dir> <out dir>
The base is the full picture at rest, graded with film(). The player only knows the shared curve out = sqrt(1-exp(-x)), so each layer is worked out in that space:
A = inv(graded full) - inv(graded picture without the lamps). At rest the base shows untouched, and with the lamps off the player lands on the true graded lamps-off picture (groups.rest = "full")."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image

def join(key, view, src):
    """bands with overlap -> one frame"""
    import glob
    fs = sorted(glob.glob(os.path.join(src, '**', '%s_%s_p*of*.npz' % (key, view)), recursive=True)); D = [np.load(f) for f in fs]; out = {}
    for k in D[0].files:
        A = [d[k].astype('f') for d in D]; a = A[0]
        for b in A[1:]: o = 80; t = np.linspace(0, 1, o)[:, None] if a.ndim == 2 else np.linspace(0, 1, o)[:, None, None]; m = a[-o:]*(1-t)+b[:o]*t if k != 'depth' else b[:o]; a = np.concatenate([a[:-o], m, b[o:]])
        out[k] = a.astype('float16'); print(k, a.shape)
    np.savez(os.path.join(src, '%s_%s.npz' % (key, view)), **out)

def fgcard(key, view, a, e, dst):
    from venues_a import film
    from PIL import Image
    al = np.clip(a[..., 3:], 0, 1); rgb = film(a[..., :3]/np.maximum(al, 1e-3)*e*(al > .003)); h, w = al.shape[:2]; im = Image.fromarray(np.uint8(np.concatenate([np.clip(rgb, 0, 1), al], 2)*255+.5), 'RGBA').resize((w//2, h//2), Image.LANCZOS); p = os.path.join(dst, '%s_%s_f.webp' % (key, view)); im.save(p, 'WEBP', quality=86, method=6); print('wrote', p, os.path.getsize(p)//1024, 'KB')

def run(key, view, src, dst, over=None):
    from venues_a import film, unfilm, refilm, lens, webp, blur, GROUPS
    d = np.load(os.path.join(src, '%s_%s.npz' % (key, view))); G = json.load(open(os.path.join(src, '%s_%s.grade.json' % (key, view)))); G.update(over or {}); nm = 'pane' if view == 'fig' else view; os.makedirs(dst, exist_ok=True)
    e = 2.**G['exposure']; L = {g: d[g].astype('f')*e*G.get('gain', {}).get(g, 1.) for g in GROUPS}; h, w = L['rest'].shape[:2]; s = w/1290
    if nm == 'env':
        full = sum(L.values()); webp(film(full, False), os.path.join(dst, key+'_env.webp'), 40, size=(512, 256)); hdr = np.asarray(Image.fromarray(np.uint8(np.clip(film(full, False), 0, 1)*255)).convert('RGB')); return
    L = {g: lens(v, G['glow'], s) for g, v in L.items()}
    z = d['depth'].astype('f'); veil = 1-np.exp(-np.maximum(z-2.5, 0)/14.); veil[z > 1e3] = 0
    if any(G['veil']): L['rest'] = L['rest']*(1-.25*veil[..., None])+veil[..., None]*np.array(G['veil'], 'f')
    yy, xx = np.mgrid[-1:1:h*1j, -1:1:w*1j]; v = (1-G['vig']*np.clip((xx**2+yy**2-.35)/1.65, 0, 1)**1.2)[..., None]; L = {g: a*v for g, a in L.items()}
    full = sum(L.values()); out = film(full); n = np.random.default_rng(7).normal(0, 1, (h, w, 1)); lum = out.mean(2, keepdims=True); out = out+n*(.0065*(1-.6*lum)); base = np.clip(out, 0, 1)
    p = lambda sfx: os.path.join(dst, '%s_%s%s.webp' % (key, view, sfx)); webp(base, p(''), dict(card=160, fig=300).get(view, 420))
    if view in ('card', 'fig'): return
    hs = (w//2, h//2)
    inv = lambda y: -np.log(1-np.clip(y, 0, .9985)**2); enc = lambda x: np.sqrt(1-np.exp(-np.maximum(x, 0))); clean = film(full); Lx = {g: np.maximum(inv(clean)-inv(film(full-L[g])), 0) for g in 'ab'}
    for g in 'ab': webp(enc(Lx[g]), p('_'+g), 90, size=hs)
    zz = np.where(z > 1e3, z[z < 1e3].max(), z); near = np.percentile(zz, .5); far = np.percentile(zz, 99.5); dd = np.clip((1/zz-1/far)/(1/near-1/far), 0, 1)
    q = Image.fromarray(np.uint8(dd*255)).resize(hs, Image.LANCZOS); from PIL import ImageFilter; q = q.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(4*s+1)); webp(q, p('_d'), 40)
    # proof: rebuild the picture from what ships
    b = np.asarray(Image.open(p('')).convert('RGB')).astype('f')/255; up = lambda sfx: inv(np.asarray(Image.open(p(sfx)).convert('RGB').resize((w, h), Image.BICUBIC)).astype('f')/255); row = [b]
    for g in 'ab': off = enc(inv(b)-up('_'+g)); true = film(full-L[g]); df = np.abs(off-true); row += [off, true]; print('%s off, rebuilt from the shipped files against the real render: mean error %.4f, 99th pct %.4f' % (g, df.mean(), np.percentile(df, 99)))
    Image.fromarray(np.uint8(np.clip(np.concatenate(row, 1), 0, 1)*255)).resize((w*5//3, h//3)).save(os.path.join(dst, '%s_%s_proof.jpg' % (key, view)), quality=85)
    print('lum: under 25%%: %.2f  p5 %s' % ((base.mean(2) < .25).mean(), np.percentile(base.reshape(-1, 3), 5, axis=0)*255))
def white(key, src):
    from venues_a import film, GROUPS
    d = np.load(os.path.join(src, key+'_white.npz')); G = json.load(open(os.path.join(src, key+'_white.grade.json'))); a = film(sum(d[g].astype('f') for g in GROUPS)*2.**G['exposure']); z = d['depth'].astype('f'); m = (z > 3.0) & (z < 3.56)
    v = float(a[m].mean()); print('white polo: mean display %.3f, %d px, rgb %s, p95 %.3f' % (v, m.sum(), a[m].mean(0).round(3), np.percentile(a[m], 95))); json.dump(dict(white=round(v, 3), whiteRGB=[round(float(q), 3) for q in a[m].mean(0)]), open(os.path.join(src, key+'_white.json'), 'w'))

def pack(key, src, dst):
    """<key>.json as the room contract wants it"""
    J = json.load(open(os.path.join(src, key+'.raw.json'))); n = J.pop('groupNames', dict(a='lamps', b='window and telly')); J['curve'] = dict(type='exp', p=.5)
    J['groups'] = dict(rest='full', a=dict(name=n['a'], idle=.05, rate=.35), b=dict(name=n['b'], idle=.10, rate=1.1)); J.update(json.load(open(os.path.join(src, key+'_white.json')))); J.setdefault('envGain', 1.); json.dump(J, open(os.path.join(dst, key+'.json'), 'w'), indent=1); print(json.dumps(J))

if __name__ == '__main__' and sys.argv[1] == 'join': join(*sys.argv[2:5])
elif __name__ == '__main__' and sys.argv[1] == 'pack': pack(*sys.argv[2:5])
elif __name__ == '__main__':
    k, v, a, b = sys.argv[1:5]; run(k, v, a, b, json.loads(sys.argv[5]) if len(sys.argv) > 5 else None)
