"""python jobs/diorama.py <venue> <what> [scale=1] [samples=96] [fig]     what: still | keys | reveal:a:b:n | turn:a:b:n
still = the finished object. keys = five frames of the pull-back on one sheet. reveal / turn = frames a..b-1 of n, written as webp plus <venue>.<what>.json (camera of every frame, for the live figure and the engraving)."""
import sys, os, time, json, math; T0 = time.time()
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'diorama')); import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *
import importlib; from PIL import Image
key, what = sys.argv[1], sys.argv[2]; sc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; sm = int(sys.argv[4]) if len(sys.argv) > 4 else 96; fig = 'fig' in sys.argv; OUT = os.environ.get('OUT', '/tmp/dio/out'); os.makedirs(OUT, exist_ok=True)
Q = importlib.import_module('venue_'+key); S = Q.build(show=fig); SET_ = set(bpy.data.objects); tag = getattr(Q, 'EV', .75); lamp = studio(S, getattr(Q, 'SK', 1.), getattr(Q, 'LAMPZ', None)); [setattr(o, 'lightgroup', 'studio') for o in bpy.data.objects if o.type in ('MESH', 'LIGHT') and o.lightgroup not in GR]
STUDIO = [o for o in bpy.data.objects if o not in SET_ and o.type == 'MESH']
setup(sm, thr=.05 if sm < 80 else .02); print('built', round(time.time()-T0), 's', flush=True)
U = S.U; f = V3(S.fig['pos']); E3 = lambda x: x*x*(3-2*x); mix = lambda a, b, t: a+(b-a)*t; mv = lambda a, b, t: [mix(p, q, t) for p, q in zip(a, b)]
END = dict(tgt=[0., .1*U, 1.65*U], az=24., el=21., d=26.*U, vfov=33., blur=.030); END.update(getattr(Q, 'END', {})); ST = dict(tgt=[f.x+.10, f.y, f.z+1.12], az=S.fig['yaw']*57.3*.55, el=3., d=3.0, vfov=44., blur=.045); ST.update({k: v for k, v in getattr(Q, 'START', {}).items() if v is not None})
def pull(t):
    """0 = in the room with him, 1 = the whole thing on the bench"""
    e = E3(min(1., t))*.55+.45*(1-(1-t)**2.4); q = mix(0, 1, e); d = math.exp(mix(math.log(ST['d']), math.log(END['d']), q)); g = (d-ST['d'])/(END['d']-ST['d']); g = g**.62; tgt = mv(ST['tgt'], END['tgt'], g); az, el = mix(ST['az'], END['az'], q), mix(ST['el'], END['el'], q**.8)
    fc = mv([f.x, f.y-.1, f.z+1.35], [f.x*.6, -S.D/2, .3*U], g); return dict(pos=orbit(tgt, az, el, d), tgt=tgt, vfov=mix(ST['vfov'], END['vfov'], q), focus=fc, blur=mix(ST['blur'], END['blur'], q), shift=0.), dict(house=mix(1., getattr(Q, 'HK', .80), g), st=mix(getattr(Q, 'S0', .06), 1., E3(min(1., g*1.35))))
def one(C, G, w, h, path=None, **k):
    cam_set(S, cam, C); L = shoot(); a = grade(L, ev=tag, **G, **k); im = Image.fromarray(a); print(path, round(time.time()-T0), 's', 'p5', np.percentile(a.reshape(-1, 3), 5, axis=0), flush=True); return im, L
def save(im, p, cap):
    q = 88
    while True:
        im.save(p, 'WEBP', quality=q, method=6)
        if os.path.getsize(p) <= cap*1024 or q < 40: break
        q -= 4
W0, H0 = int(720*sc)//2*2, int(1280*sc)//2*2; cam = cam_new(W0, H0)
if what == 'still': C, G = pull(1.); im, L = one(C, G, W0, H0, 'still'); im.save(f'{OUT}/{key}_still.jpg', quality=93); Image.fromarray(grade(L, house=0., st=1.15, ev=tag)).save(f'{OUT}/{key}_still_off.jpg', quality=90); Image.fromarray(grade(L, house=1., st=0., ev=tag)).save(f'{OUT}/{key}_still_house.jpg', quality=90)
elif what == 'keys':
    I = [one(*pull(t), W0, H0, 'key %.2f' % t)[0] for t in (0., .2, .42, .68, 1.)]; o = Image.new('RGB', (W0*5, H0)); [o.paste(i, (W0*n, 0)) for n, i in enumerate(I)]; o.save(f'{OUT}/{key}_keys.jpg', quality=90)
elif what == 'prev':
    for a in [a[4:] for a in sys.argv if a.startswith('ray=')]:      # what is at this spot of the finished picture? ray=x,y (0..1 from the top left)
        x, y = map(float, a.split(',')); C, _ = pull(1.); cam_set(S, cam, C); k = math.tan(math.radians(C['vfov'])/2); M = cam.matrix_world; o = M.translation.copy(); d = (M.to_3x3() @ V3(((2*x-1)*k*W0/H0, (1-2*y)*k, -1))).normalized(); dg = bpy.context.evaluated_depsgraph_get()
        for _ in range(3): h = bpy.context.scene.ray_cast(dg, o, d); print('ray', a, h[4].name if h[0] else None, [round(v, 2) for v in S.loc(h[1])] if h[0] else '', flush=True); o = h[1]+d*.01
    ts = [float(a[2:]) for a in sys.argv if a.startswith('t=')] or [1., 0., .3, .62]; I = [one(*pull(t), W0, H0, 'key %.2f' % t)[0] for t in ts]; o = Image.new('RGB', (W0*len(ts), H0)); [o.paste(i, (W0*n, 0)) for n, i in enumerate(I)]; o.save(f'{OUT}/{key}_prev.jpg', quality=92)
elif what.startswith('reveal'):
    _, a, b, n = what.split(':'); a, b, n = int(a), int(b), int(n); J = {}
    for i in range(a, min(b, n)): C, G = pull(i/(n-1)); im, _ = one(C, G, W0, H0, 'reveal %d' % i, seed=i); save(im, f'{OUT}/{key}_r{i:03d}.webp', 44); J[i] = dict(cam_json(S, C, W0, H0), **{k: round(v, 3) for k, v in G.items()}); json.dump(J, open(f'{OUT}/{key}.r{a:03d}.json', 'w'))
elif what.startswith('turn'):
    _, a, b, n = what.split(':'); a, b, n = int(a), int(b), int(n); J = {}; W0, H0 = int(640*sc)//2*2, int(800*sc)//2*2; bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = W0, H0
    for i in range(a, min(b, n)):
        tz = getattr(Q, 'TURN', (.75, 25.)); t = [0, .1*U, tz[0]*U]; C = dict(pos=orbit(t, 24+360*i/n, 19, tz[1]*U), tgt=t, vfov=26, focus=[0, 0, .6*U], blur=.022); im, L = one(C, dict(house=.85, st=1.), W0, H0, 'turn %d' % i, seed=1); save(im, f'{OUT}/{key}_t{i:03d}.webp', 36); save(Image.fromarray(grade(L, house=0., st=1.1, ev=tag, seed=1)), f'{OUT}/{key}_o{i:03d}.webp', 26); J[i] = cam_json(S, C, W0, H0); json.dump(J, open(f'{OUT}/{key}.t{a:03d}.json', 'w'))
elif what == 'extras':
    X = {}; END_C, END_G = pull(1.)
    # the picture for his mates: closer, the plate readable
    sz = getattr(Q, 'SHARE', (1.0, 21.)); C = dict(pos=orbit([0, 0, sz[0]*U], 20, 17, sz[1]*U), tgt=[0, 0, sz[0]*U], vfov=26.5, focus=[f.x*.6, -S.D/2, .3*U], blur=.024); W1, H1 = 1080, 1350; bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = int(W1*sc), int(H1*sc); im, L = one(C, dict(house=.85, st=1.), 0, 0, 'share'); save(im, f'{OUT}/{key}_share.webp', 260); X['share'] = dict(w=1080, h=1350, cam=cam_json(S, C, 1, 1), house=.85, st=1.)
    # the object cut out of the bench, lights on and off, for the drop and the shelf
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = W0, H0; hid = list(STUDIO)
    cam_set(S, cam, dict(END_C, blur=.004)); st_ = bpy.context.scene; [setattr(o, 'visible_camera', False) for o in hid]; st_.render.film_transparent = True; st_.render.image_settings.color_mode = 'RGBA'; L = shoot(); al = alpha_png(); ys, xs = np.nonzero(al > .5); X['cut'] = dict(x0=int(xs.min()), x1=int(xs.max()), y0=int(ys.min()), y1=int(ys.max())); pr = lambda x, y, z: (lambda q: [round(q.x*720, 1), round((1-q.y)*1280, 1)])(__import__('bpy_extras.object_utils', fromlist=['x']).world_to_camera_view(st_, cam, S.p(x, y, z))); m = .32*U; X['cut']['foot'] = [pr(-S.W/2-m, S.D/2+m, S.bench), pr(-S.W/2-m, -S.D/2-m-.2*U, S.bench), pr(S.W/2+m, -S.D/2-m-.2*U, S.bench), pr(S.W/2+m, S.D/2+m, S.bench)]
    for nm, G in (('cut', dict(house=.85, st=1.)), ('cut_off', dict(house=0., st=1.05))): a = grade(L, ev=tag, glow=.04, vig=0., grain=0., lift=False, **G); q = Image.fromarray(np.dstack([a, np.uint8(np.clip(al, 0, 1)*255+.5)]), 'RGBA'); q.save(f'{OUT}/{key}_{nm}.webp', 'WEBP', quality=86, method=6, alpha_quality=90)
    a = Image.open(f'{OUT}/{key}_cut.webp').convert('RGBA'); a = a.crop(a.getbbox()); z = 480/max(a.size); a.resize((round(a.width*z), round(a.height*z)), Image.LANCZOS).save(f'{OUT}/{key}_thumb.webp', 'WEBP', quality=88, method=6)
    [setattr(o, 'visible_camera', True) for o in hid]; st_.render.film_transparent = False; st_.render.image_settings.color_mode = 'RGB'; im, _ = one(END_C, END_G, W0, H0, 'still'); save(im, f'{OUT}/{key}_still.webp', 90)
    if 'bench' in sys.argv: [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o not in hid and o.type == 'MESH']; L = shoot(); Image.fromarray(grade(L, house=0., ev=tag)).save(f'{OUT}/bench.webp', 'WEBP', quality=88, method=6)
    json.dump(X, open(f'{OUT}/{key}.x.json', 'w'))
json.dump(dict(fig=S.fig, plate=S.plate, occ=S.occ, U=U, W=S.W, D=S.D, bench=S.bench, pose=POSE, fist=FIST, ev=tag, light=light_json(S, getattr(Q, 'AMB', None))), open(f'{OUT}/{key}.set.json', 'w')); print('done', round(time.time()-T0), 's')
