# Turns the light-group renders into shipped files: base, a, b, c (walkway spill), depth, masks, cards, env and <key>.json. Runs without bpy.
import sys, os, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from venues_c_post import *
from venues_c_post import _mean

LOOK = dict(
    palace=dict(ev=-1.1, hz=.0012, bk=.7, gk=1.6, bl=.05, refl=.25, sat=1.05, wb=(.96, 1, 1.07)),
    tt=dict(ev=-1.1, hz=.0012, bk=.7, gk=1.6, bl=.05, refl=.25, sat=1.04, wb=(.97, 1, 1.04)),
    tc=dict(ev=-.6, hz=.002, bk=1., gk=1., bl=.05, refl=.0, sat=1.0, wb=(1, 1, 1), vig=.12))
SHIP = {(1290, 2294): (976, 1735), (1920, 1080): (1736, 976)}      # at most 1.7 megapixels each, the phone budget
CAPS = dict(base=420, a=90, b=90, c=60, d=40, f=90)

def find(d, n): g = glob.glob(f'{d}/**/{n}.npz', recursive=True); return os.path.dirname(g[0]) if g else None
def fit(a, W, H): return a if a.shape[:2] == (H, W) else cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA if a.shape[1] > W else cv2.INTER_CUBIC)

def depth(T, W, H):
    """Smooth inverse depth, near white. Silhouettes grow outward a little so the parallax pulls soft background, never a torn edge."""
    v = 1 / np.clip(T, 1.2, 90); lo, hi = np.percentile(v, 1), np.percentile(v, 99.5); v = np.clip((v - lo) / (hi - lo), 0, 1) ** .6; v = cv2.resize(v, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    k = max(3, W // 160 | 1); v = cv2.dilate(v, np.ones((k, k), np.uint8)); return cv2.GaussianBlur(v, (0, 0), W / 160)

def groups(rd, name, look, extra=None):
    """Graded scene-linear groups. a, b, c were rendered at half size."""
    L = dict(look); L.update(extra or {}); out = {}; metas = None
    for g in ('base', 'full', 'a', 'b', 'c'):
        d = find(rd, f'{name}_{g}')
        if d: out['base' if g == 'full' else g], m, z = group(d, name, g, **L); metas = metas or (m, z)
    return out, metas[0], metas[1]

def pack_view(key, view, rd, od, extra=None, tex=None, wg=1.5, flat=None):
    """flat = size cap in KB: one finished picture (card, title, wide). Otherwise the living layers."""
    look = LOOK[key]; name = f'{key}_{view}'; G, m, z = groups(rd, name, look, extra); H, W = z['dep'].shape; J = {}; gain = wg * 2 ** look['ev']
    beauty = G['base'] + sum(fit(G[g], W, H) for g in 'ab' if g in G); full = with_walk(beauty, G, m, z, tex, gain, W, H)
    W, H = SHIP.get((W, H), (W, H)); full = fit(full, W, H); beauty = fit(beauty, W, H)
    l = full.mean(-1); lo = full[l <= np.percentile(l, 5)].mean(0) * (.7 if key != 'tc' else .5); full = np.maximum(full - lo, 0); beauty = np.maximum(beauty - lo, 0)      # neutral black point: the darkest 5% lands at 6 to 14
    if flat: webp(T_(full), f'{od}/{name}.webp', flat); return {}, T_(full)
    # rest = full: the base picture is the finished one (default runway content included); a and b are what the game may push up or pull down
    webp(T_(full), f'{od}/{name}.webp', CAPS['base'])
    for g in 'ab':
        if g in G: webp(T_(fit(G[g], W // 2, H // 2)), f'{od}/{name}_{g}.webp', CAPS[g])
    webp(np.repeat(depth(z['dep'], W, H)[..., None], 3, -1), f'{od}/{name}_d.webp', CAPS['d'])
    # proof that the layers add up: base without a and b, plus the shipped a and b, against the shipped base
    rd_ = lambda p: Ti(np.asarray(Image.open(p).convert('RGB'), np.float32) / 255); rest = full - sum(fit(G[g], W, H) for g in 'ab' if g in G); s = rest + sum(fit(rd_(f'{od}/{name}_{g}.webp'), W, H) for g in 'ab' if g in G); e = np.abs(T_(s) - np.asarray(Image.open(f'{od}/{name}.webp').convert('RGB'), np.float32) / 255) * 255; J['sum_error'] = dict(mean=round(float(e.mean()), 2), p99=round(float(np.percentile(e, 99)), 1)); print(name, 'rest + a + b v base, 8-bit levels:', J['sum_error'])
    if m.get('walk') and view == 'walk': a, u, v, Hm = walk_mask(m, z); a = fit(a, W, H); webp(T_(fit(full - beauty, W // 2, H // 2)), f'{od}/{name}_c.webp', CAPS['c']); J['walkway'] = walkway(m, W, H, Hm, a, od, name, gain)
    J['camera'] = cam(m, W, H, 0 if key == 'tc' else .16 if view == 'walk' else 1.6); return J, T_(full)

def with_walk(x, G, m, z, tex, gain, W, H):
    if tex is None or not m.get('walk'): return x
    c, a, mean = walk_content(m, z, tex, gain); x = x + c
    if 'c' in G: x = x + fit(G['c'], W, H) * (1 - a[..., None]) * mean * gain
    return x

def walkway(m, W, H, Hm, a, od, name, gain):
    webp(np.repeat(cv2.resize(a, (W // 2, H // 2), interpolation=cv2.INTER_AREA)[..., None], 3, -1), f'{od}/{name}_m.webp', 40); w = np.array(m['walk']); q = np.linalg.inv(Hm); pts = []
    for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)): p = q @ np.array([u, v, 1.]); pts.append([round(p[0] / p[2], 5), round(p[1] / p[2], 5)])
    M = np.array(m['cam']); R = M[:3, :3].T; cs = [[round(float(c), 4) for c in R @ (np.array(p) - M[:3, 3])] for p in m['walk']]
    return dict(mask=f'{name}_m.webp', default_light=f'{name}_c.webp', default_content=f'{name.split("_")[0]}_walkway.webp', gain=round(float(gain), 4), size_m=[round(float(w[1][0] - w[0][0]), 2), round(float(w[3][1] - w[0][1]), 2)], H=[[float('%.7g' % c) for c in r] for r in Hm], corners_cam=cs,
                how='p = H * (x, y, 1), x and y the picture position 0..1 (y down); u = p.x/p.z across the walkway left to right, v = p.y/p.z from the hall end (0) to the stage steps (1). The base picture already carries default_light (default content plus the light it throws). To run your own: lin = lin(base) - lin(default_light) + mask*gain*lin(content(u, v)) + the same spill tinted, then the curve once. corners_cam are the walkway corners in camera space (metres), order hall-left, hall-right, steps-right, steps-left.')

def cam(m, W, H, floor=0.):
    vf = 2 * math.degrees(math.atan(m['sensor'] / 2 / m['lens'])); M = np.array(m['cam']); n, f = .1, 200.; t = n * math.tan(math.radians(vf) / 2); r = t * W / H; P = [[n / r, 0, 0, 0], [0, n / t, 2 * m['shift'], 0], [0, 0, -(f + n) / (f - n), -2 * f * n / (f - n)], [0, 0, -1, 0]]
    return dict(vfov=round(vf, 2), aspect=round(W / H, 4), height=round(float(M[2, 3]) - floor, 3), lensEq=round(12 / math.tan(math.radians(vf) / 2) * 1.5), shiftY=round(m['shift'], 4), pitch=0, horizon=round(.5 + m['shift'], 4), focus=round(m['focus'], 2), fstop=round(m['fstop'], 2), projection=[[float('%.6g' % c) for c in q] for q in P], note='camera is level; the horizon is moved by lens shift. projection is a row-major OpenGL matrix, near .1, far 200')

# figure lights, the same numbers the preview figure is lit with (pane-camera space, from the figure to the light)
_F = lambda rim, rim2, key=(1, .86, .70), fill=(1, .90, .80): dict(key=dict(dir=(-.61, .50, .61), color=key, intensity=1.), fill=dict(dir=(.55, .10, .83), color=fill, intensity=.35), rim=dict(dir=(.70, .42, -.58), color=rim, intensity=.65), rim2=dict(dir=(-.68, .50, -.54), color=rim2, intensity=.5))
FIGS = dict(palace=_F((1, .14, .08), (1, .96, .90)), tt=_F((1, .66, .16), (.20, 1, .42)), tc=_F((.90, .96, 1), (.90, .96, 1), (.95, .98, 1), (.92, .96, 1)))

def env(key, rd, od, tex=None):
    """Equirect room light: scene-linear, all groups, no figure lights. Stored with the shared curve; envGain says how much to scale it."""
    G, m, z = groups(rd, f'{key}_env', dict(LOOK[key], vig=0, bl=.02)); H, W = z['dep'].shape; x = with_walk(G['base'] + sum(fit(G[g], W, H) for g in 'ab' if g in G), {k: v for k, v in G.items() if k == 'c'}, m, z, None, 1., W, H); x = x + (G['c'] * _mean(tex) * 1.5 * 2 ** LOOK[key]['ev'] if 'c' in G and tex is not None else 0); webp(T_(x), f'{od}/{key}_env.webp', 40); y = (np.arange(H) + .5) / H * math.pi; w = np.sin(y)[:, None, None]; return (x * w).sum((0, 1)) / (w.sum() * W), T_(x)

def white(key, rd, tex=None):
    G, m, z = groups(rd, f'{key}_white', dict(LOOK[key], vig=0)); x = G['base'] + sum(fit(G[g], *z['dep'].shape[::-1]) for g in 'ab' if g in G); x = x + (G['c'] * _mean(tex) * 1.5 * 2 ** LOOK[key]['ev'] if 'c' in G and tex is not None else 0); d, zz = z['dep'], z['z']; z0 = m['cam'][2][3]; s = (np.abs(d - m['focus']) < .55) & (zz > z0 - .55) & (zz < z0 - .25); return round(float(T_(x)[s].mean()), 4)

def pack_key(key, rd, od, tex=None):
    os.makedirs(od, exist_ok=True); views = {}; shots = {}
    for v in ('walk', 'oche', 'pane'):
        if find(rd, f'{key}_{v}_base'): views[v], shots[v] = pack_view(key, v, rd, od, PANE.get(key) if v == 'pane' else dict(dark=(.5, .14, .14, .08, .22)) if (key, v) == ('palace', 'walk') else None, tex)
    for v, c in (('card', 160), ('wide', 300), ('title', 300)):
        if find(rd, f'{key}_{v}_full') or find(rd, f'{key}_{v}_base'): _, shots[v] = pack_view(key, v, rd, od, None, tex, flat=c)
    if find(rd, f'{key}_heads_f'): heads(key, rd, od)
    mean, e = env(key, rd, od, tex) if find(rd, f'{key}_env_base') else (np.zeros(3), None); F = FIGS[key]
    J = dict(venue=key, season=5, curve=dict(type='exp', p=CURVE), groups=dict(rest='full', a=dict(name='beams' if key != 'tc' else 'lamps', rate=.30), b=dict(name='crowd' if key != 'tc' else 'screens', rate=1.4)),
             envGain=1., env=dict(file=f'{key}_env.webp', encoding='curve', mean_linear=[round(float(a), 4) for a in mean]), **{k: dict(dir=[round(float(a), 4) for a in np.array(l['dir']) / np.linalg.norm(l['dir'])], color=list(l['color']), intensity=round(l['intensity'] * 2.7, 2)) for k, l in F.items()},
             shadow=dict(color=[.012, .010, .012] if key != 'tc' else [.05, .07, .09], opacity=.62 if key != 'tc' else .42), exposure=1., key_to_fill=.35, key_kelvin=dict(palace=4500, tt=4500, tc=5600)[key], stand=dict(walk=dict(from_camera_m=2.9 if key != 'tc' else 3.4)), walk_lights=dict(key=dict(dir=[-.6, .42, .68], color=[1, .90, .78], intensity=4.), rim=dict(dir=[.75, .48, -.45], color=[1, .64, .22] if key != 'tc' else [.9, .96, 1], intensity=4.), rim2=dict(dir=[-.75, .48, -.45], color=[1, .64, .22] if key != 'tc' else [.9, .96, 1], intensity=4.)), haze=dict(color=dict(palace=[.050, .034, .030], tt=[.034, .044, .026], tc=[.20, .23, .26])[key], amount=dict(palace=.10, tt=.10, tc=.05)[key]), white=white(key, rd, tex) if find(rd, f'{key}_white_base') else None, camera={v: j['camera'] for v, j in views.items() if 'camera' in j}, walkway={v: j['walkway'] for v, j in views.items() if 'walkway' in j}, sum_error={v: j['sum_error'] for v, j in views.items() if 'sum_error' in j})
    json.dump(J, open(f'{od}/{key}.json', 'w'), indent=1); return shots
PANE = dict(palace=dict(gk=2.2, bk=.55, hz=.001, bl=.06, dark=(.5, .42, .26, .34, .30)), tt=dict(gk=2.2, bk=.55, hz=.001, bl=.06, dark=(.5, .42, .26, .34, .30)), tc=dict(dark=(.5, .42, .26, .34, .16)))

def heads(key, rd, od):
    """Foreground card with alpha (straight), blurred like something 40 cm from the lens."""
    m, z = load(find(rd, f'{key}_heads_f'), f'{key}_heads_f'); H, W = z['dep'].shape; a = z['a'][..., None]; im = np.concatenate([z['rgb'][..., :3] * 2 ** LOOK[key]['ev'], a], -1); im = cv2.GaussianBlur(im, (0, 0), W / 110); al = im[..., 3:]; c = T_(im[..., :3] / np.maximum(al, 1e-3)); v = np.concatenate([c, al], -1); p = Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS)
    # shrink each side into its own corner so the card frames the player and never covers him
    w, h = p.size; s = .44; o = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = p.point([min(255, int(i * .62)) for i in range(256)] * 3 + list(range(256)))
    for x0, x1 in ((0, w // 2), (w // 2, w)): c = d.crop((x0, 0, x1, h)).resize((round((x1 - x0) * s), round(h * s)), Image.LANCZOS); o.paste(c, (0 if x0 == 0 else w - c.width, h - c.height))
    p = o
    for q in (80, 60, 40): p.save(f'{od}/{key}_walk_f.webp', quality=q, method=6); 
    print('heads', os.path.getsize(f'{od}/{key}_walk_f.webp') // 1000, 'KB')

def quick(key, name, d, tex, gs, wg=1.5):
    """JPG next to the raw files: every group that was rendered, beams, runway content, curve."""
    L = dict(LOOK[key]); view = name.split('_')[1]; L.update(PANE.get(key, {}) if view == 'pane' else {}); G = {g: group(d, name, g, **L) for g in gs if g != 'f'}
    if not G: return
    m, z = next(iter(G.values()))[1:]; H, W = z['dep'].shape; x = sum(fit(G[g][0], W, H) for g in G if g != 'c'); x = with_walk(x, {'c': G['c'][0]} if 'c' in G else {}, m, z, tex, wg * 2 ** L['ev'], W, H); Image.fromarray((np.clip(T_(x), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{d}/{name}_preview.jpg', quality=92)

if __name__ == '__main__':
    k, rd, od = sys.argv[1:4]; os.makedirs(od, exist_ok=True); tx = f'{od}/{k}_walkway.webp'; S = pack_key(k, rd, od, np.array(Image.open(tx).convert('RGB')) if os.path.exists(tx) else None); pv = sys.argv[4] if len(sys.argv) > 4 else None
    for v, im in S.items():
        if pv: os.makedirs(pv, exist_ok=True); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{pv}/{k}_{v}.jpg', quality=92)
