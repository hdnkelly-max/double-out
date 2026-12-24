"""The framed pictures on the walls: little staged photographs of the game's own figures, printed as old prints. OUT/<name>.jpg goes in blender/lib/tex_a/"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import bpy, numpy as np, random
from PIL import Image, ImageFilter
import venues_a as K
from venues_a import *
OUT = os.environ.get('OUT', '/tmp/va/ph'); os.makedirs(OUT, exist_ok=True); want = sys.argv[1:] or ['team', 'scrum', 'fish', 'boat', 'lake', 'bowls', 'parade', 'darts']
SP = 64
def ground(col, y=60, wat=False):
    W = World(3)
    if wat:
        m = Mat('water'); P = m.pos(); h = m.math('ADD', m.noise(m.scale(P, (.35, 2.2, 1.)), 1., 4., .55), m.math('MULTIPLY', m.noise(m.scale(P, (2., 9., 1.)), 1., 3., .5), .25)); m.pbr(Base_Color=(.03, .05, .06, 1), Roughness=.06, Normal=m.bump(h, .25, .6)); MATS['water'] = m.m; W.grid('water', lambda u, v: ((u-.5)*500, -10+500*v, 0), 2, 2)
    else: simple('grass', col, .95, bs=30., var=.5, bump=1.); W.grid('grass', lambda u, v: ((u-.5)*120, -12+130*v, .05*math.sin(u*50)*math.sin(v*70)), 60, 60)
    return W
def hills(W, y, h, amp, seed, col):
    r = np.random.default_rng(seed); c = [(r.uniform(.6, 9), r.uniform(0, 6), r.uniform(.4, 1)) for _ in range(14)]; simple('hill%d' % seed, col, .95, bs=.15, bump=1., var=.7)
    def f(u, v): x = (u-.5)*400; a = sum(k[2]/k[0]*math.sin(x*.035*k[0]+k[1]) for k in c)/2; b = sum(k[2]/k[0]*math.sin(x*.06*k[0]+k[1]+v*9*k[0]*.4) for k in c)/3; return (x, y+v*60, max(0, (h+amp*a)*math.sin(min(1, v*1.0)*pi/2)+b*amp*.35*v))
    W.grid('hill%d' % seed, f, 160, 40)
def shoot(name, cam, look, vf, w, h, tone='sepia', fst=4., sun=(3, -4, 5), sk=1.):
    setup(SP, 0.); s = bpy.context.scene; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.62, .68, .75, 1); s.world.node_tree.nodes['Background'].inputs[1].default_value = .9*sk
    l = light('SUN', sun, 3.2, (1, .95, .88), .03, (0, 0, 0)); camera(cam, look, vf, w, h, (0, 0), False, 0., (Vector(look)-Vector(cam)).length, fst); s.render.filepath = os.path.join(TMP, name+'.png'); s.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(s.render.filepath).convert('RGB')).astype('f')/255; g = np.random.default_rng(5); n = g.normal(0, 1, a.shape[:2])
    if tone == 'sepia': L = a@np.array([.35, .5, .15]); L = np.clip((L-.08)*1.12, 0, 1)**.95+n*.022; a = np.stack([.10+.80*L, .085+.72*L, .06+.56*L], 2)
    elif tone == 'bw': L = a@np.array([.3, .55, .15])+n*.02; a = np.stack([.06+.84*L]*3, 2)*np.array([1, .985, .94])
    else: a = np.clip(a*np.array([1.04, .96, .80])+np.array([.05, .04, .05]), 0, 1)+n[..., None]*.014      # faded 1980s colour print
    yy, xx = np.mgrid[-1:1:h*1j, -1:1:w*1j]; a = a*(1-.25*np.clip(xx**2+yy**2-.5, 0, 1))[..., None]; im = Image.fromarray(np.uint8(np.clip(a, 0, 1)*255)); im.save(os.path.join(OUT, name+'.jpg'), quality=88); print('photo', name)
def ball(W, x, y, z, rot=0.): simple('leather_b', '#5a3018', .6); W.lathe('leather_b', [(.10*math.sin(t), -.15*math.cos(t)) for t in np.linspace(0, pi, 14)], (x, y, z), (0, pi/2, rot), 20)
def team(front, back, extra=None):
    W = ground('#4c5a2e'); hills(W, 45, 7, 5, 4, '#39452f'); wood('stand', '#2a1c10', '#6a5236', '#9c8058')
    for i in range(6): W.box('stand', (13, .5, .05), (0, 3.5+i*.6, .4+i*.42)); W.box('stand', (13, .04, .38), (0, 3.25+i*.6, .2+i*.42))
    for sx in (-1, 1): W.box('stand', (.2, .2, 5), (sx*6.3, 6.8, 2.5))
    W.box('stand', (14, 5, .1), (0, 5.5, 4.6), (.12, 0, 0)); n = len(front); W.box('stand', (n*.72+.3, .32, .05), (0, .02, .43)); W.box('stand', (n*.72+.2, .28, .4), (0, .05, .2))
    for i, k in enumerate(front): figure(k, ((i-(n-1)/2)*.72, 0, 0), W.jit(.12), 'sit', seat=.44, nod=W.jit(.08), look=W.jit(.2), arms=dict(F=dict(L=(-.1, .8, -.5), R=(-.1, .8, -.5))))
    n = len(back)
    for i, k in enumerate(back): figure(k, ((i-(n-1)/2)*.66, .72, .12), W.jit(.1), 'stand', 1.72+W.jit(.06), look=W.jit(.15), arms=dict(A=dict(L=(.1, .0, -1), R=(.1, .0, -1)), F=dict(L=(-.3, -.5, -.7), R=(-.3, -.5, -.7))))
    ball(W, 0, -.62, .11); W.build()
A = ['tpita', 'tbigmal', 'tmaree', 'tmatt', 'trangi', 'tgraham', 'ttane', 'tgaz', 'taroha', 'tshazza', 'tpriya']
for name in want:
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    if name == 'team': team(['tpita', 'tbigmal', 'tgraham', 'tgaz'], ['ttane', 'trangi', 'tmatt', 'tpita', 'tbigmal']); shoot(name, (0, -6.6, 1.35), (0, 0, 1.0), 25, 560, 380)
    if name == 'bowls': team(['tmaree', 'tshazza', 'taroha', 'tpriya'], ['tgraham', 'tmatt', 'tgaz', 'ttane']); shoot(name, (.4, -6.2, 1.4), (0, 0, 1.0), 25, 560, 380, 'colour')
    if name == 'scrum':
        W = ground('#4c5a2e'); hills(W, 60, 8, 5, 6, '#39452f'); ball(W, .35, -.3, 1.05, .4)
        figure('tpita', (-.1, 0, 0), .5, lean=.35, arms=dict(A=dict(L=(.5, .6, -.5), R=(.3, .5, -.6)), F=dict(L=(-.3, .9, .1), R=(-.1, .95, .1)))); figure('ttane', (1.0, .55, 0), -.7, lean=.55, arms=dict(A=dict(L=(.5, .8, .2), R=(.5, .8, .1)), F=dict(L=(-.2, 1, 0), R=(-.2, 1, 0)))); figure('tbigmal', (-1.2, .9, 0), .9, lean=.4, arms=dict(A=dict(L=(.5, .8, .1), R=(.5, .8, .1)), F=dict(L=(0, 1, 0), R=(0, 1, 0)))); figure('trangi', (.4, 2.2, 0), -.1); figure('tgaz', (2.1, 3., 0), -.5); simple('post', '#e0ddd4', .5)
        for x in (-1.6, 3.4): W.tube('post', [(x, 9, 0), (x, 9, 9)], .07, 10)
        W.tube('post', [(-1.6, 9, 3), (3.4, 9, 3)], .06, 10); W.build(); shoot(name, (.1, -5.4, 1.0), (.1, 0, .92), 28, 560, 380, 'bw', 2.)
    if name == 'fish':
        W = ground('#6a6252'); W2 = ground('', wat=True); W2.g = {}; hills(W, 80, 14, 9, 5, '#3a4a40'); figure('tgraham', (0, 0, 0), .05, arms=dict(A=dict(L=(.55, .45, -.5), R=(.55, .45, -.5)), F=dict(L=(-.15, .95, .25), R=(-.15, .95, .25)))); simple('snapper', '#b8705a', .3, coat=.6, var=.5, bs=120.)
        with W.at(0, -.46, .93, 0, .1, .06):   # a very big snapper
            W.grid('snapper', lambda u, v: ((u-.5)*.86, -.075*math.sin(pi*u**.62)**.8*math.cos(2*pi*v), .165*math.sin(pi*u**.62)**.9*math.sin(2*pi*v)+.02), 40, 24)
            W._put('snapper', [(.36, 0, .02), (.58, 0, .19), (.50, 0, .02), (.58, 0, -.14)], [(0, -1, 0)]*4, [[0, 1, 2, 3]]); W._put('snapper', [(-.18, 0, .16), (-.05, 0, .25), (.2, 0, .19), (.25, 0, .08)], [(0, -1, 0)]*4, [[0, 1, 2, 3]]); simple('eye', '#0a0a0a', .1); W.lathe('eye', [(0, 0), (.016, .002), (0, .010)], (-.29, -.052, .055), (pi/2, 0, 0))
        W.build(); shoot(name, (.15, -4.6, 1.2), (0, 0, 1.02), 21, 380, 480, 'colour', 2.8)
    if name in ('lake', 'boat'):
        W = ground('', wat=True); hills(W, 150, 30, 26, 7, '#4a5648'); hills(W, 90, 9, 7, 8, '#2c3a2c')
        if name == 'boat':
            enamel('hull', '#d8d4c6', .3); wood('thw', '#3a2412', '#7a5630', '#a98350')
            def hull(u, v): x = (u-.5)*3.6; b = .78*(1-abs(2*u-1)**2.6)**.7*(1 if u > .5 else 1); t = (v-.5)*pi; return (x, b*math.sin(t)*.9, .52+.18*abs(2*u-1)**2-.62*math.cos(t)*(1-abs(2*u-1)**4)**.6)
            with W.at(0, 0, 0, .55): W.grid('hull', hull, 50, 24); W.grid('hull', hull, 50, 24, True); W.box('thw', (.3, 1.3, .04), (-.5, 0, .38)); W.box('thw', (.3, 1.3, .04), (.7, 0, .38))
            figure('tmatt', (-.42, -.27, 0), .55-pi/2+.6, 'sit', seat=.40); figure('trangi', (.6, .37, 0), .55-pi/2-.2, 'sit', seat=.40); simple('rod', '#1a1512', .4); W.tube('rod', [(-.55, -.6, .8), (-1.1, -1.9, 1.75), (-1.35, -2.6, 1.95)], [.012, .006, .003], 6)
        W.build(); shoot(name, (0, -7.5, 1.7), (0, 0, .9) if name == 'boat' else (0, 60, 9), 27 if name == 'boat' else 34, 560, 400, 'colour' if name == 'boat' else 'sepia', 5.6)
    if name == 'parade':
        W = ground('#55603a'); hills(W, 50, 8, 5, 9, '#39452f'); simple('stone', '#b7b0a2', .8, var=.4); W.box('stone', (3, 3, .3), (0, 0, .15), r=.02); W.box('stone', (2.2, 2.2, .3), (0, 0, .45), r=.02); W.box('stone', (1.3, 1.3, 1.1), (0, 0, 1.1), r=.03)
        W.grid('stone', lambda u, v: ((.45-.14*u)*[1, 1, -1, -1, 1][int(round(v*4))], (.45-.14*u)*[1, -1, -1, 1, 1][int(round(v*4))], 1.6+3.4*u), 8, 5); W.box('stone', (.72, .72, .12), (0, 0, 5.05), r=.02); W.box('stone', (.5, .5, .3), (0, 0, 5.25), r=.05); simple('wr', '#1f3320', .8); simple('pop', '#a81218', .6)
        for x in (-.5, .1, .65): W.tube('wr', [(x+.2*math.cos(t), -1.35, .62+.2*math.sin(t)) for t in np.linspace(0, 2*pi, 20)[:-1]], .045, 8, True); [W.lathe('pop', [(0, 0), (.035, .004), (0, .01)], (x+.2*math.cos(t), -1.40, .62+.2*math.sin(t)), (pi/2, 0, 0), 10) for t in np.linspace(0, 6.28, 9)[:-1]]
        W.build(); shoot(name, (2.2, -9.5, 1.5), (0, 0, 2.7), 36, 400, 520, 'bw', 8)
    if name == 'darts':
        W = ground('#4a3a2c'); wood('pnl', '#2a1a10', '#5d4026', '#8d683e'); W.box('pnl', (8, .1, 4), (0, 1.2, 2)); [W.box('pnl', (.04, .03, 4), (-3+i*.5, 1.14, 2)) for i in range(13)]
        with W.at(-.95, 1.13, 1.75): dartboard(W, .1)
        for i, k in enumerate(('tgaz', 'tmaree', 'tbigmal')): figure(k, (.0+i*.62-.1, .3, 0), W.jit(.2), look=W.jit(.2), arms=dict(A=dict(L=(.2, .2, -1), R=(.2, .2, -1)), F=dict(L=(-.5, .8, .1), R=(-.5, .8, .1))))
        metal('cup', '#d8dadc', .1); W.lathe('cup', [(0, 0), (.07, 0), (.06, .02), (.018, .05), (.018, .09), (.06, .14), (.09, .24), (.092, .30), (.085, .30), (.07, .16), (0, .14)], (.52, -.08, .82)); W.build(); shoot(name, (.0, -4.6, 1.4), (.0, 0, 1.12), 26, 560, 400, 'colour', 4., (2, -5, 4), .7)
