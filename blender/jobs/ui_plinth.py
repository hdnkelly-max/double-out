"""The shop's walnut plinth (brass rod to hold a dart, blank plate for its name) and the trophy shelf. usage: ui_plinth.py [prev] [plinth,base,shelf]"""
import sys, os; os.system(sys.executable + ' -m pip install -q scipy') if os.environ.get('GITHUB_ACTIONS') else 0
if 'prev' in sys.argv: os.environ['PREV'] = '1'; sys.argv.remove('prev')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'props'))
from trophylib import *
def objs(): return [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('sb')]
def walnut(rough=(.20, .38)):
    """long figure along the board: broad wandering bands, thin dark streaks, open pores as fine dashes"""
    m = mat('walnut', (.1, .05, .02), 0, .3, coat=.45, coatr=.08); nt = m.node_tree; N = nt.nodes; lk = nt.links.new; tc = N.new('ShaderNodeTexCoord')
    def noise(sc, scale, det, dis=0.): mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc; lk(tc.outputs['Object'], mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det; n.inputs['Distortion'].default_value = dis; lk(mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
    def ramp(f, *st):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = st[0][0], (*st[0][1], 1); e[1].position, e[1].color = st[-1][0], (*st[-1][1], 1)
        for p_, c_ in st[1:-1]: x = e.new(p_); x.color = (*c_, 1)
        lk(f, r.inputs[0]); return r.outputs[0]
    def mul(a, b): q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; lk(a, q.inputs[6]); lk(b, q.inputs[7]); return q.outputs[2]
    band = ramp(noise((.045, .8, .8), 1.5, 4, 1.4), (.30, (.050, .020, .008)), (.46, (.120, .050, .020)), (.56, (.200, .092, .040)), (.72, (.090, .036, .014)))
    streak = ramp(noise((.018, 3.4, 3.4), 2.2, 6, .5), (.38, (.42, .38, .36)), (.50, (1, 1, 1)), (.75, (1.0, .92, .85))); pore = ramp(noise((.05, 16, 16), 3.2, 3), (.34, (.45, .42, .40)), (.44, (1, 1, 1)), (1, (1, 1, 1)))
    lk(mul(mul(band, streak), pore), bs(m).inputs['Base Color']); rough_noise(m, *rough, 2.2); return m
def light(k=1.):
    sb = lambda p, w, h, P, c, **kw: softbox(p, (0, 0, 2), w, h, P * k, c, **kw)
    sb((-22, -26, 30), 22, 20, 5.0, (1, .90, .76), edge=.7); sb((-34, -8, 8), 6, 30, 6, (1, .90, .74), edge=.6); sb((34, 6, 12), 9, 30, 7, (.62, .78, 1), edge=.5)
    sb((0, 24, 26), 60, 12, 6, (1, .84, .62), edge=.7); sb((-6, -6, 40), 30, 20, 3.4, (1, .92, .8), edge=.95); sb((-10, -46, 12), 34, 26, 2.6, (1, .90, .78), edge=.95)
    pl = [o for o in objs() if o.name.startswith(('plate', 'pe', 'pin'))]
    if pl: only([softbox((x, -30, 14), (0, -4, 2.4), 30, 16, 1.5 * k, (1, .93, .80), edge=.5) for x in (-22, 14)], pl, 'plates')
    world((.040, .040, .044), (.016, .012, .010))
def shot(name, w, h, fill, kb, tilt=9, spp=512):
    light(); a = math.radians(tilt); d = 150; camera((0, -d * math.cos(a), 5 + d * math.sin(a)), (0, 0, 5), 85); bpy.context.scene.view_settings.exposure = .15; return a, d
def plinth(rod=True):
    reset(1040, 520 if rod else 290, 512); w = walnut()
    for n, sx, sy, sz, z, bv in (('foot', 27, 9.6, 1.0, .5, .32), ('body', 25.4, 8.4, 3.6, 2.8, .10), ('neck', 25.0, 8.0, .28, 4.72, .04), ('lip', 26.2, 9.0, .8, 5.2, .30)): setm(box(n, sx, sy, sz, (0, 0, z), bv), w)
    g = metal('g', BRASS, .17, turned=False); setm(box('inlay', 25.62, 8.62, .10, (0, 0, 4.62), .02), g)
    plate('', 16.6, 2.5, 0, 2.8, flat_y=-4.2, col=(.80, .56, .24), f='Bebas', cr=.18)
    if rod: setm(lathe_z('coll', [(.01, 5.6), (.95, 5.6), (.95, 5.75), (.55, 5.95), (.30, 6.3), (.01, 6.3)], 64), g)
    if rod: setm(sweep('rod', np.array([(0, 0, z) for z in np.linspace(5.6, 11.4, 12)]), .17, 20), g)
    for s in (-1, 1) if rod else (): setm(sweep('fork', catmull([(0, 0, 11.2), (s * .55 * .9, 0, 11.35), (s * .85, 0, 11.75), (s * .92, 0, 12.35)], 8), .13, 14), g)
    shot('plinth', 1040, 520, None, 70); fit(objs(), (.98, .97), (.5, 0)); print('bounds', bounds2d(objs())); render(f'{OUT}/ui/{"plinth" if rod else "base"}.webp', 60)
def shelf():
    reset(1290, 150, 512); w = walnut()
    setm(box('board', 90, 10, 2.0, (0, 0, 1.6), .28), w); setm(box('under', 90, 8.6, .7, (0, .5, .35), .12), w); g = metal('g', BRASS, .2, turned=False); setm(box('strip', 90, .10, .16, (0, -5.0, .95), .02), g)
    light(.9); a = math.radians(13); d = 150; camera((0, -d * math.cos(a), 1.4 + d * math.sin(a)), (0, 0, 1.4), 85); bpy.context.scene.view_settings.exposure = .1
    cam = bpy.context.scene.camera; obs = objs(); x0, y0, x1, y1 = bounds2d(obs); print(x0, y0, x1, y1)
    for _ in range(4): x0, y0, x1, y1 = bounds2d(obs); cam.data.lens *= .97 / (y1 - y0); x0, y0, x1, y1 = bounds2d(obs); cam.data.shift_y += ((y0 + y1) / 2 - .5) * 150 / 1290
    render(f'{OUT}/ui/shelf.webp', 40)
T = dict(plinth=plinth, base=lambda: plinth(False), shelf=shelf); A = sys.argv[1].split(',') if len(sys.argv) > 1 else list(T); [T[k]() for k in A]
