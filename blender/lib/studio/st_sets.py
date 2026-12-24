# TOPS look, walk-on studio: two cameras for every level's entrance.
#   gate = on the walkway, looking back at the entrance the player comes out of      ramp = the end of the walk, looking at the stage he turns round in front of
# Built on a snapshot of the venues-c kit (sk*.py). Group c holds ONLY the surfaces the game draws on (the lit floor and one screen) as plain white light,
# so the player's own pattern can be multiplied in at runtime, floor and screen each with its own spill (c = floor, s = screen).
import sk, math, random
from sk import *
import sk_palace as P

sk.GW['walk'] = (0, 0, 0, 1); sk.GW['screen'] = (0, 0, 0, 0)
sk.GI['s'] = 4
for k in sk.GW: sk.GW[k] = (*sk.GW[k], 1 if k == 'screen' else 0)

def screen(name, w, h, loc, rotz, s=1.35, seams=True):
    """The player's own screen: plain white here, group s. Records its corners (view left to right) for the game."""
    im = Image.new('RGB', (8, 8), (255, 255, 255)); m = led('scr' + name, bimg('white', im), s, (round(w / .5), round(h / .5)) if seams else None, grp='screen')
    panel('scr' + name, w, h, m, loc, rotz=rotz, depth=.12); M = Matrix.Translation(V(loc)) @ Matrix.Rotation(rotz, 4, 'Z')
    POST['wall'] = [list(M @ V(p)) for p in ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))]

def crowd(C, cam, tgt, xs, y0, y1, zf=lambda x: 0., seed=9, near=0., gap=(.56, .74), hands=1.4, keep=.95):
    """Rows either side of the walkway, everybody turned to the player's door (tgt)."""
    r = random.Random(seed); W = dict(up=4 * hands, wave=3 * hands, phone=2.6, pint=1.6, stand=1.2, point=1.4, sign=.4, chest=.6); lo, hi = min(y0, y1), max(y0, y1)
    for x0 in xs:
        for sx in (-1, 1):
            y = lo + r.uniform(0, .5)
            while y < hi:
                x = sx * (x0 + r.uniform(-.09, .09)); d = math.hypot(x - cam[0], y - cam[1])
                if r.random() < keep and d > 1.25: C.put((x, y, zf(x0)), math.atan2(tgt[0] - x, -(tgt[1] - y)) + r.gauss(0, .16), None, W, 'near' if d < near else 'far')
                y += r.uniform(*gap)

def gate(y, W=5.6, H=6.4, dw=2.5, dh=3.0, z=P.WZ, sw=4.9, sh=2.45, accent=None, wash=(1, .86, .66), deep=7.):
    """The entrance: a black portal with a lit doorway, light columns and the player's screen over the door. Faces +y (the camera)."""
    blk = mat('gateblk', (.012, .012, .013), .3, .1, .08, coat=.3); b = MB(); c = math.pi; accent = accent or P.TH['edge']
    for sx in (-1, 1): b.box((sx * (dw / 2 + (W - dw) / 4), y - .3, H / 2), ((W - dw) / 2, .5, H), .02)
    b.box((0, y - .3, (dh + H) / 2 + z / 2), (dw + .1, .5, H - dh - z), .02); b.obj('gate', blk); t = MB(); e = MB()
    for sx in (-1, 1):
        t.box((sx * (dw / 2 + .06), y + .0, z + dh / 2), (.07, .06, dh), .01)
        for k in range(3): e.box((sx * (dw / 2 + .42 + k * .40), y - .03, H / 2 - .1), (.05, .05, H - .5 - k * .9), .01)
    t.box((0, y, z + dh + .035), (dw + .19, .06, .07), .01); t.obj('gatetrim', emit('gatetrim', (1, .95, .86), 9., True, 'wash')); e.obj('gatebars', emit('gatebars', accent, 5., True, 'wash'))
    screen('gate', sw, sh, (0, y + .02, z + dh + .35 + sh / 2), math.pi)
    # the corridor behind the door: dark walls, hard white light from the far end, haze
    w = MB(); D = deep
    for sx in (-1, 1): w.box((sx * (dw / 2 + .25), y - D / 2 - .5, dh / 2 + z), (.1, D, dh + 1), .01)
    w.box((0, y - D / 2 - .5, z + dh + .3), (dw + .6, D, .1), .01); w.quad((-dw, y - D, 0), (dw, y - D, 0), (dw, y, z * .98), (-dw, y, z * .98)); w.obj('corr', mat('corr', (.03, .03, .032), .5))
    area('door', (0, y - D + .4, z + dh * .62), (0, y + 5, z + 1.0), wash, 260, dw * .8, dh * .8, 'wash'); spot('doork', (0, y - D + 1., z + dh + .0), (0, y + 6, z + .4), wash, 700, 40, .8, .2, 'wash')
    p = MB(); p.quad((-dw / 2, y - D + .3, z), (dw / 2, y - D + .3, z), (dw / 2, y - D + .3, z + dh), (-dw / 2, y - D + .3, z + dh)); p.obj('doorglow', emit('doorglow', wash, 5., False, 'wash'))
    glow((0, y - 2.2, z + dh * .55), wash, 2.6, 'wash'); glow((0, y + 1.5, z + 1.6), wash, .9, 'wash')
    for i in range(5): a = (i - 2) * .30; beam((0, y - 1.2, z + dh * .72), (math.sin(a) * 7, y + 12, z + 3.8 - abs(i - 2) * 1.0), wash, .55, 2.2, .22, 26, 'beam')

def cam_floor(cam, tgt_y, vf, hz, size, focus, fstop=4.):
    camera(cam, (0, tgt_y, cam[2]), vf, *size, horizon=hz, fstop=fstop, focus=focus)

SIZE = (1080, 1920)

# ---------- the big rooms ----------
P.WW = 1.0          # 2 m of walkway: on a phone a wider one hides the crowd
VF = 50
def bank(C, xs, y0, y1, tgt, cam, near=0., z0=0., rake=.30, first=1.72, seed=9, **k):
    """Crowd rising away from the barrier on both sides: flat at the rail, then steps."""
    zf = lambda x: z0 + (0. if x < first + .5 else rake * (1 + int((x - first - .5) / .8))); b = MB()
    for x in xs:
        z = zf(x)
        if z > .05:
            for sx in (-1, 1): b.box((sx * (x + .05), (y0 + y1) / 2, z / 2), (.86, abs(y1 - y0) + 1., z), .02)
    b.obj('bank', mat('blackmetal', (.02, .02, .022), .4, .6)); crowd(C, cam, tgt, xs, y0, y1, zf, seed, near, **k)
def endwall(C, GY, half=16., n=16, hole=3.4, cam=(0, -40), z0=1.1, dz=.52):
    """The stand behind and above the gate."""
    b = MB()
    for i in range(n):
        y = GY - 1.2 - i * .85; z = z0 + dz * i; h = hole if z < 7.4 else 0.
        for sx in (-1, 1): b.box((sx * (half + h) / 2, y - .42, z / 2), (half - h, .85, z), .02)
        x = -half + .3
        while x < half:
            if abs(x) > hole + .3 or z >= 7.4: C.put((x, y - .4, z), math.atan2(-x, -(cam[1] - y)) + RNG.gauss(0, .2), None, dict(up=4, wave=3, phone=2.6, stand=1.5, pint=1, sign=.3))
            x += RNG.uniform(.56, .74)
    b.obj('stands', mat('blackmetal', (.02, .02, .022), .4, .6))
def rim(ys, col=(.62, .72, 1), w=420):
    for y in ys: area('rim', (0, y - 8, 9), (0, y + 6, 1.), col, w, 26, .8, 'base')
def movers(GY, c1, c2, z=8.6, n=5):
    for sx in (-1, 1):
        for k in range(n): mover((sx * (3.7 + 1.5 * k), GY - .5, z + .2 * k), (sx * (2.2 - 1.5 * k), GY + 15 + 2 * k, .8), P.wht if k % 2 == 0 else (c1 if sx < 0 else c2), .85, 260, 1.3, 26, 24, 1.1)
        spot('crowdw', (sx * 9, GY + 17, 10), (sx * 5, GY + 6, 1), c1 if sx < 0 else c2, 2000, 64, 1., grp='wash'); spot('crowdw', (sx * 3, GY + 1, 7.5), (sx * 5, GY + 12, 1), (1, .95, .9), 900, 70, 1., grp='wash')

class Face:
    """The venue kit's crowd, turned to the door he comes out of instead of the stage."""
    def __init__(s, C, tgt, cam): s.C, s.t, s.cam, s.r = C, tgt, cam, random.Random(5)
    def put(s, p, yaw, *a, **k):
        if math.hypot(p[0] - s.cam[0], p[1] - s.cam[1]) < 2.6: return
        return s.C.put(p, math.atan2(s.t[0] - p[0], -(s.t[1] - p[1])) + s.r.gauss(0, .30), *a, **k)
    def __getattr__(s, k): return getattr(s.C, k)

def portal(y, z, W=6.2, H=6.6, dw=2.0, dh=2.9, sw=4.7, sh=1.55):
    """The way in at the Palace: a black arch edged in gold, ivory light behind it, fog to come through. The player's banner hangs over it. Faces +y."""
    blk = mat('portalblk', (.010, .010, .011), .22, 0, .08, coat=.5); gold = mat('portalgold', (.80, .55, .20), .26, 1., .08); iv = emit('ivory', (1, .93, .80), 7., True, 'wash'); r = dw / 2; n = 28; spring = dh - r; b = MB(); g = MB(); l = MB()
    for sx in (-1, 1): b.box((sx * (r + (W / 2 - r) / 2), y - .35, H / 2), (W / 2 - r, .6, H), .02)
    b.box((0, y - .35, (z + dh + .02 + H) / 2), (dw + .02, .6, H - z - dh - .02), .01); A = np.linspace(0, math.pi, n + 1)
    for p, q in zip(A[:-1], A[1:]):    # the corners of the arch, filled
        for k in (0, 1): yy = y - .05 - .6 * k; P_ = [V((r * math.cos(p), yy, z + spring + r * math.sin(p))), V((r * math.cos(q), yy, z + spring + r * math.sin(q))), V((r * math.cos(q), yy, z + dh + .02)), V((r * math.cos(p), yy, z + dh + .02))]; b.quad(*P_)
    b.obj('portal', blk)
    for k, (o, th, mb) in enumerate(((.05, .030, l), (.16, .05, g), (.30, .022, g), (.42, .022, l))):
        R = r + o; pts = [V((-R, y + .0, z))] + [V((R * math.cos(a), y, z + spring + R * math.sin(a))) for a in A[::-1]] + [V((R, y, z))]
        for p, q in zip(pts[:-1], pts[1:]): mb.tube(p, q, th, 10)
    for sx in (-1, 1):
        for k in range(3): x = sx * (r + .85 + .42 * k); g.box((x, y - .02, (H - .5 - k * .7) / 2 + .2), (.05, .06, H - .5 - k * .7), .012); l.box((x + sx * .06, y - .01, (H - .9 - k * .7) / 2 + .2), (.018, .03, H - .9 - k * .7), .004)
    g.obj('portalgold', gold); l.obj('portallight', iv); screen('gate', sw, sh, (0, y + .16, z + dh + .62 + sh / 2), math.pi, 1.2); f = MB(); [f.box((sx * (sw / 2 + .04), y + .12, z + dh + .62 + sh / 2), (.07, .16, sh + .14), .012) for sx in (-1, 1)]; [f.box((0, y + .12, z + dh + .62 + sh / 2 + q * (sh / 2 + .04)), (sw + .14, .16, .07), .012) for q in (-1, 1)]; f.obj('scrframe', gold)
    # behind it: a short tunnel that glows from the middle and falls to black at the edges
    im = Image.new('RGB', (256, 384)); yy, xx = np.mgrid[0:384, 0:256].astype(np.float32); d = np.hypot((xx - 128) / 128, (yy - 210) / 230); v = np.clip(1.15 - d, 0, 1) ** 1.6; im = Image.fromarray((np.clip(np.stack([v, v * .93, v * .80], -1), 0, 1) * 255).astype('uint8')); D = 5.; p = MB(); p.quad((r + .5, y - D, z - .1), (-r - .5, y - D, z - .1), (-r - .5, y - D, z + dh + .3), (r + .5, y - D, z + dh + .3)); m = led('doorstar', bimg('doorstar', im), 9., None, 0, light=False, grp='wash'); p.obj('doorstar', m)
    w = MB(); [w.box((sx * (r + .55), y - D / 2 - .6, z + dh / 2), (.1, D, dh + 1), .01) for sx in (-1, 1)]; w.box((0, y - D / 2 - .6, z + dh + .4), (dw + 1.2, D, .1), .01); w.quad((-r - .5, y - D, z - .02), (r + .5, y - D, z - .02), (r + .5, y, z - .02), (-r - .5, y, z - .02)); w.obj('tunnel', mat('tunnel', (.02, .02, .021), .28))
    spot('doork', (0, y - D + .3, z + dh * .75), (0, y + 7, z), (1, .92, .78), 1500, 46, .5, .3, 'wash'); area('doors', (0, y - 1.4, z + dh * .6), (0, y + 5, z + .6), (1, .92, .78), 240, dw * .8, dh * .7, 'wash')
    glow((0, y - 1.5, z + dh * .5), (1, .90, .74), 1.5, 'wash')
    for i in range(7): a = (i - 3) * .20; beam((0, y - 2.2, z + dh * .55), (math.sin(a) * 6, y + 10, z + 2.6 - abs(i - 3) * .55), (1, .92, .78), .40, 2.0, .16, 18, 'beam')

def palace_gate(full):
    P.WY1 = GY = -58.; reset(); P.hall(); P.rig(); P.walkway(); P.crowdlight(); P.farend(); C0 = P.crowdlib(full, 'fans', .22); cam = (0, -41.6, P.WZ + 1.16); C = Face(C0, (0, GY + 1), cam); portal(GY, P.WZ)
    for o in bpy.data.objects:      # the far rose window: up out of the way, a night blue, never brighter than the door
        if o.name.startswith('rose2'): o.location.z += 6.
    m = bpy.data.materials.get('rosewin2')
    if m:
        for q in m.node_tree.nodes:
            for k in ('Emission Strength', 'Strength'):
                if k in q.inputs and not q.inputs[k].is_linked: q.inputs[k].default_value *= .14
                elif k in q.inputs and q.type in ('EMISSION', 'BSDF_PRINCIPLED'):
                    f = q.inputs[k].links[0].from_node
                    if f.type == 'MATH' and f.operation == 'MULTIPLY': f.inputs[1].default_value *= .14
    P.people(C, cam, 9 if full else 0, y0=-40.4, y1=GY + 1.2, clear=lambda x, y: abs(x) < P.WW + .2 or y < GY + .9); endwall(C, GY, half=17., n=14, hole=3.3, cam=cam, z0=1.4, dz=.55); movers(GY, P.TH['c1'], P.gld, 7.4, 4)
    cam_floor(cam, GY, 57, .47, SIZE, 9., 5.6); return C0
def palace_hall(full):
    """The Palace as the venue team shoots it (their walk-on camera), with his content on the walkway and on the stage wall."""
    P.WY1 = -64.; reset(); P.hall(); P.rig(); P.walkway(); P.crowdlight(); stage_own(); C = P.crowdlib(full, 'fans', .3); cam = P.WALKCAM; P.people(C, cam, 9 if full else 0); P.tiers(C); cam_floor(cam, 5, 57, .485, SIZE, 9., 5.6); return C
def palace_ramp(full):
    P.WY1 = -64.; reset(); P.hall(); P.rig(); P.walkway(); P.crowdlight(); stage_own(); C = P.crowdlib(full, 'fans', .3); cam = (0, -10.6, P.WZ + 1.30); P.people(C, cam, 9 if full else 0, y1=-12.); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('header')]
    cam_floor(cam, 5, 50, .52, SIZE, 5.2, 3.2); return C
def stage_own():
    """The kit's stage, with the middle set wall as the player's own screen (the board hangs on it)."""
    P.stage(True); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('centre') and not o.name.startswith('centre_c')]
    BY = 5.0; w, h = 5.4, 4.7; screen('stage', w, h, (0, BY - .03, P.SZ + .25 + h / 2), 0.)

def tt_mod(): import sk_tt as TT; P.HALL[0] = TT.hall; return TT
def tt_gate(full):
    TT = tt_mod(); P.WY1 = GY = -46.; reset(); TT.hall(); P.rig(); P.walkway(); C = P.crowdlib(full, 'tasman', .16); gate(GY, 5.2, 6.4, 1.9, 2.7, sw=4.2, sh=2.1, wash=(1, .95, .84), deep=6.); cam = (0, -28.2, P.WZ + 1.46)
    bank(C, [1.72, 2.25, 2.85, 3.6, 4.4, 5.2, 6., 6.8, 7.6, 8.5, 9.4, 10.4], -29.2, GY + .8, (0, GY + 1), cam, 7 if full else 0, rake=.26); TT.tiers(C); rim((-32, -38, -44), (.8, .9, 1)); movers(GY, P.TH['c1'], P.TH['c2'], 8.)
    cam_floor(cam, GY, VF, .50, SIZE, 7., 3.2); return C
def tt_ramp(full):
    TT = tt_mod(); P.WY1 = -20.; P.SZ = 1.0; reset(); TT.hall(); P.rig(); P.walkway(); P.crowdlight(); stage_own(); TT.arcs(); C = P.crowdlib(full, 'tasman', .16); cam = (0, -10.2, P.WZ + 1.62)
    bank(C, [1.72, 2.25, 2.85, 3.6, 4.4, 5.2, 6.1, 7.], -3.2, -11.4, (0, -4), cam, 7 if full else 0); cam_floor(cam, 5, VF, .50, SIZE, 5.2, 2.4); return C

def tc_mod():
    import sk_tc as TC; reset(); TC.hall(); return TC
def tc_folk(TC, full, cam, tgt, y0, y1, clear):
    C = Crowd('pros', poses=('throw', 'point', 'stand', 'fold', 'chest'), tris=3000 if full else 1200, near=0, tex=512 if full else 256, keys=CROWD[::1 if full else 4]); TC.folk(C, clear); C = Crowd('fans', tris=3000 if full else 1200, near=0, tex=512 if full else 256, keys=CROWD[::1 if full else 4], hats=.03); crowd(C, cam, tgt, [1.62, 2.12], y0, y1, near=0, gap=(.72, 1.25), hands=.5, keep=.8); return C
def tc_gate(full):
    TC = tc_mod(); GY = -21.; acc = (.16, .45, 1); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH' and o.name.startswith('endscreen2')]; gate(GY, 4.6, 5.3, 1.8, 2.6, .06, 3.8, 1.9, acc, (.90, .95, 1), 4.); cam = (0, -5.4, 1.52)
    C = tc_folk(TC, full, cam, (0, GY + 1), -6.6, GY + 1., lambda sx, y: y > -7 or y < GY + .5); movers(GY, acc, (.8, .9, 1), 5.4, 2); st_lane(0, -5.4, -1, 1., 1., 15.5); cam_floor(cam, GY, VF, .49, SIZE, 6., 3.2); return C
def tc_ramp(full):
    TC = tc_mod(); Y = 7.2; O = set(bpy.data.objects); TC.bay(Matrix.Translation((0, Y, .36)), 1, random.Random(4)); r = MB(); r.box((0, Y - 1.2, .16), (5.2, 3.6, .32), .02); r.box((0, Y - 3.2, .08), (2.6, .5, .16), .02); r.obj('riser', mat('blackmetal', (.02, .02, .022), .4, .6)); e = MB(); e.box((0, Y - 3.02, .30), (5.2, .02, .03), .004); e.box((0, Y - 3.46, .14), (2.6, .02, .025), .004); e.obj('riserled', emit('riserled', (.16, .45, 1), 7., True, 'wash'))
    b = MB()
    for sx in (-1, 1): truss(b, (sx * 2.2, Y + .5, 0), (sx * 2.2, Y + .5, 5.6), .26, .02, .32); b.box((sx * 1.95, Y + .2, 1.7), (1.0, .08, 2.7), .02)
    truss(b, (-2.3, Y + .5, 5.6), (2.3, Y + .5, 5.6), .26, .02, .32); b.obj('stagetruss', ALU()); screen('stage', 3.7, 1.85, (0, Y + .28, 4.42), 0., 1.2); spot('stk', (-1.4, Y - 4.5, 5.6), (0, Y - 2.4, 1.2), (.95, .97, 1), 700, 40, .9, .2, 'wash'); spot('stk', (1.6, Y - 1., 5.7), (0, Y, 1.8), (.95, .97, 1), 420, 40, .9, .2, 'wash')
    cam = (0, -4.4, 1.60); C = tc_folk(TC, full, cam, (0, 1.4), -3.4, 2.6, lambda sx, y: y < -3 or y > Y - 3); st_lane(0, -4.4, 1, 1., 1., 7.9); cam_floor(cam, 9, VF, .49, SIZE, 5.2, 2.6); return C
def st_lane(x, y, d, half, near, far):
    import st_rooms as Q; Q.lane(x, y, (0, d), half, near, far, .06, True)

BUILD = {k: v for k, v in globals().items() if k.endswith(('_gate', '_ramp', '_hall'))}

def put_hero(loc, yaw, p='stand', key='hayden', h=1.78): return P.put_hero(loc, yaw, p, h, True, key)
