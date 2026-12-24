# The four smaller rooms of the walk-on studio, shot inside the venue teams' own sets (venues_a: the Kauri Arms and the RSA, venues_b: the Opens and the DPNZ Tour).
# adopt() puts their lamps and glowing materials under this studio's light groups, so every room goes through the same pack; what is added here is the way in (porch, jukebox,
# portal), the player's screen, and the lit lane his pattern lands on.
import sk, math, random, importlib
from sk import *
import st_sets as S
from mathutils import Euler
OWN = 'st_own'

def adopt(groups, hide=()):
    """groups: material or light tag -> base | wash | led | phone. Every strength goes through one multiplier the group switch drives."""
    for l in bpy.data.objects:
        if l.type != 'LIGHT' or 'g' in l.data: continue
        l.data['g'] = groups.get('L:' + (l.lightgroup or l.get('lg', 'rest') or 'rest'), 'base')
    for m in bpy.data.materials:
        if 'g' in m or not m.use_nodes: continue
        nt = m.node_tree; found = False
        for n in list(nt.nodes):
            i = n.inputs.get('Emission Strength') if n.type == 'BSDF_PRINCIPLED' else n.inputs.get('Strength') if n.type == 'EMISSION' else None
            if i is None: continue
            if n.type == 'BSDF_PRINCIPLED' and not i.is_linked and i.default_value <= 0: continue
            g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.name = 'StGain%d' % len(nt.nodes); g['st'] = 1; g.inputs[1].default_value = 1.
            if i.is_linked: nt.links.new(i.links[0].from_socket, g.inputs[0])
            else: g.inputs[0].default_value = i.default_value
            nt.links.new(g.outputs[0], i); found = True
        if found: m['stg'] = groups.get(m.name, groups.get('*', 'base'))
_sg = sk.set_group
def set_group(g):
    _sg(g); w = lambda k: sum(sk.GW[k][:3]) if g == 'full' else sk.GW[k][sk.GI[g]]
    for m in bpy.data.materials:
        if 'stg' in m:
            for n in m.node_tree.nodes:
                if n.get('st'): n.inputs[1].default_value = w(m['stg'])
    for o in bpy.data.objects:       # soft beams drawn as shapes belong to the moving light
        if o.get('beam') or o.name.startswith('shaft'): o.hide_render = g in 'csb' and g != 'base'
    b = bpy.context.scene.world.node_tree.nodes.get('Background')
    if b:
        if 'w0' not in bpy.context.scene: bpy.context.scene['w0'] = b.inputs[1].default_value
        b.inputs[1].default_value = bpy.context.scene['w0'] * (1 if g in ('base', 'full') else 0)
sk.set_group = set_group

def lane(cx, cy, along, half, near, far, z=0., led=False, tile=.5):
    """The strip his pattern lands on. along = unit vector away from the camera. led = real lit tiles laid on the floor, else light thrown on the boards or the carpet (their own colour stays)."""
    a = V((*along, 0)); r = V((a.y, -a.x, 0)); o = V((cx, cy, z)); q = [o + a * near - r * half, o + a * near + r * half, o + a * far + r * half, o + a * far - r * half]; POST['walk'] = [list(p) for p in q]; POST['floor'] = z
    if led:
        m, nt, b = sk._nt('ledtile'); b.inputs['Base Color'].default_value = (.014, .014, .016, 1); b.inputs['Roughness'].default_value = .16; b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 1.; m['g'] = 'walk'
        s = MB(); s.quad(*q); s.obj('ledlane', m); f = MB(); n = int((far - near) / tile); k = mat('blackmetal', (.02, .02, .022), .4, .6)
        for i in range(n + 1): p = o + a * (near + i * tile) + V((0, 0, .002)); f.tube(p - r * half, p + r * half, .004, 5)
        for sx in (-1, 0, 1): f.tube(o + a * near + r * half * sx + V((0, 0, .002)), o + a * far + r * half * sx + V((0, 0, .002)), .004 if sx == 0 else .018, 6)
        for sx in (-1, 1): L = far - near; c = o + a * (near + L / 2) + r * sx * (half + .06) - V((0, 0, z / 2)); f.box(c, (.12, L, max(z, .03)) if abs(a.y) > .5 else (L, .12, max(z, .03)), .01)
        f.obj('ledseam', k)
    else:
        L = far - near; c = o + a * (near + L / 2) + V((0, 0, .06)); d = bpy.data.lights.new('lane', 'AREA'); d['g'] = 'walk'; d.energy = 8.2 * L * 2 * half; d.shape = 'RECTANGLE'; e = link(bpy.data.objects.new('lane', d)); e.location = c; e.visible_camera = False; e.visible_glossy = False
        d.size, d.size_y = (2 * half, L) if abs(a.y) > .5 else (L, 2 * half)

def jukebox(M):
    """A 1950s arch-top: walnut body, bubbling tubes, lit title cards. Faces local -y."""
    O = set(bpy.data.objects); w = .82; body = mat('walnut', (.11, .042, .016), .28, 0, .1, 5., coat=.6, aniso=(8, 8, .8)); chr_ = mat('jchrome', (.8, .8, .82), .12, 1., .04); b = MB(); b.box((0, .30, .52), (w, .56, 1.04), .03); b.box((0, .30, .06), (w + .04, .60, .12), .02)
    n = 24; T_ = [math.pi * i / n for i in range(n + 1)]
    for a, c in zip(T_[:-1], T_[1:]): b.quad(*[V(p) for p in ((0, .02, 1.04), (w / 2 * math.cos(a), .02, 1.04 + .46 * math.sin(a)), (w / 2 * math.cos(c), .02, 1.04 + .46 * math.sin(c)), (0, .02, 1.04))]); b.quad(*[V(p) for p in ((w / 2 * math.cos(a), .02, 1.04 + .46 * math.sin(a)), (w / 2 * math.cos(a), .58, 1.04 + .46 * math.sin(a)), (w / 2 * math.cos(c), .58, 1.04 + .46 * math.sin(c)), (w / 2 * math.cos(c), .02, 1.04 + .46 * math.sin(c)))])
    b.obj('juke', body)
    for k, (r, col, s) in enumerate(((.385, (1, .42, .06), 5.), (.335, (1, .05, .16), 4.), (.285, (.10, .55, 1), 3.4))):
        t = MB(); P = [V((-r, -.03, .16)), V((-r, -.03, 1.04))] + [V((-r * math.cos(a), -.03, 1.04 + (r + .055) * 1.08 * math.sin(a))) for a in T_[1:-1]] + [V((r, -.03, 1.04)), V((r, -.03, .16))]
        for p, q in zip(P[:-1], P[1:]): t.tube(p, q, .018, 10)
        t.obj('jtube', emit('jtube%d' % k, col, s, True, 'led'))
    g = Image.new('RGB', (460, 300), (240, 214, 160)); d = ImageDraw.Draw(g)
    for i in range(6):
        for j in range(3): x, y = 14 + j * 150, 12 + i * 48; d.rectangle([x, y, x + 134, y + 38], fill=(252, 244, 224)); d.rectangle([x, y + 15, x + 134, y + 23], fill=(196, 30, 30)); d.line([(x + 16, y + 8), (x + 118, y + 8)], fill=(60, 40, 30), width=3); d.line([(x + 22, y + 30), (x + 108, y + 30)], fill=(60, 40, 30), width=3)
    t = MB(); t.quad(*[V(p) for p in ((-.24, -.012, .86), (.24, -.012, .86), (.24, -.012, 1.20), (-.24, -.012, 1.20))]); t.obj('jcards', led('jcards', bimg('jcards', g), 2.2, None, .15)); c = MB(); c.box((0, -.03, .80), (.56, .05, .06), .01); [c.box((-.22 + i * .0489, -.05, .80), (.03, .03, .03), .005) for i in range(10)]
    for i in range(9): c.box((-.24 + i * .06, -.014, .46), (.012, .02, .46), .004)
    c.obj('jgrill', chr_); bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o not in O]: o.matrix_world = M @ o.matrix_world
    p = M @ V((0, -.5, .9)); area('juke', p, p + (M.to_3x3() @ V((0, -1, -.35))), (1, .42, .20), 16, .6, .9, 'led')

def porch(M, dw=1.36, dh=2.04, W=2.3, H=2.66, dep=.72, mt=None, sw=1.42, sh=.52, sg=1.1, exit_=True, night=True):
    """A lobby box in front of the far wall with its double doors standing open: street light and rain-blue behind, the telly over the top. Faces local -y."""
    O = set(bpy.data.objects); wd = mt or mat('porch', (.075, .032, .014), .34, 0, .1, 4., coat=.45, aniso=(9, 9, .7), colvar=.3); b = MB()
    for sx in (-1, 1): b.box((sx * (dw / 2 + (W - dw) / 4), dep / 2, H / 2), ((W - dw) / 2, dep, H), .015); [b.box((sx * (dw / 2 + (W - dw) / 4), -.008, z), ((W - dw) / 2 - .14, .03, h), .02) for z, h in ((.52, .74), (1.48, .92))]
    b.box((0, dep / 2, (H + dh) / 2), (dw + .02, dep, H - dh), .01); b.box((0, -.02, dh + .03), (dw + .18, .06, .09), .012); [b.box((sx * (dw / 2 + .05), -.02, dh / 2), (.09, .06, dh), .012) for sx in (-1, 1)]; b.obj('porch', wd)
    # the leaves, folded back against the wall either side
    lf = MB(); gl = MB()
    for sx in (-1, 1):
        q = Matrix.Rotation(-sx * 1.95, 3, 'Z'); hx = V((sx * dw / 2, -.03, 0)); c = lambda x, y, z: hx + q @ V((-sx * x, y, z)); w = dw / 2
        for p, s_ in ((c(w / 2, 0, .45), (w, .045, .86)), (c(.045, 0, dh / 2), (.09, .05, dh - .02)), (c(w - .045, 0, dh / 2), (.09, .05, dh - .02)), (c(w / 2, 0, dh - .07), (w, .05, .12))): lf.box(p, s_, .008, q)
        gl.quad(c(.09, 0, .9), c(w - .09, 0, .9), c(w - .09, 0, dh - .12), c(.09, 0, dh - .12))
    lf.obj('leaf', wd); gl.obj('pane', mat('doorglass', (.10, .12, .13), .22, 0, .1, 30., coat=.5))
    if night: # the street: wet blue dark, one sodium lamp, a car's tail lights, all out of focus
        im = Image.new('RGB', (400, 640), (5, 9, 20)); d = ImageDraw.Draw(im); [d.rectangle([0, y, 400, y + 4], fill=(6 + y // 40, 12 + y // 26, 30 + y // 12)) for y in range(0, 420, 4)]; d.rectangle([0, 420, 400, 640], fill=(14, 18, 28)); [d.ellipse([x - r_, y - r_, x + r_, y + r_], fill=c_) for x, y, r_, c_ in ((96, 150, 34, (255, 178, 88)), (300, 210, 20, (255, 208, 150)), (250, 392, 13, (255, 40, 24)), (318, 392, 13, (255, 40, 24)), (96, 520, 40, (120, 78, 40)), (285, 500, 26, (96, 20, 16)))]; im = im.filter(ImageFilter.GaussianBlur(9)); e = MB(); e.quad(*[V(p) for p in ((-dw / 2, dep - .03, 0), (dw / 2, dep - .03, 0), (dw / 2, dep - .03, dh), (-dw / 2, dep - .03, dh))]); e.obj('street', led('street', bimg('street', im), 1.6, None, .5))
    else: e = MB(); e.quad(*[V(p) for p in ((-dw / 2, dep - .03, 0), (dw / 2, dep - .03, 0), (dw / 2, dep - .03, dh), (-dw / 2, dep - .03, dh))]); e.obj('foyerlit', emit('foyerlit', (1, .74, .46), 1.5, False, 'wash'))
    if exit_:
        im = Image.new('RGB', (300, 110), (8, 120, 58)); ctext(ImageDraw.Draw(im), (150, 60), 'EXIT', 96, (240, 255, 244), 8); bimg('exit_', im); x = MB(); z = dh + .16 if sh < .1 else H + .10; x.quad(*[V(p) for p in ((dw / 2 + .10, -.03, dh - .30), (dw / 2 + .42, -.03, dh - .30), (dw / 2 + .42, -.03, dh - .18), (dw / 2 + .10, -.03, dh - .18))]); x.obj('exit_', led('exit_', bpy.data.images['exit_'], 2.2, None, .4))
    bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o not in O]: o.matrix_world = M @ o.matrix_world
    R = M.to_3x3(); p = M @ V((0, dep - .12, 1.7)); area('street', p, M @ V((0, -3.2, .5)), (.62, .76, 1) if night else (1, .80, .55), 34 if night else 60, dw * .8, 1.2, 'wash'); spot('back', M @ V((0, dep - .1, dh - .1)), M @ V((0, -3.5, .2)), (1, .80, .54), 140, 62, .8, .12, 'wash')
    if sh > .1:  # the telly or pull-down screen above the door
        c = M @ V((0, -.05, dh + .10 + sh / 2)); S.screen('door', sw, sh, c, math.atan2(R[1][0], R[0][0]), sg, False)

def cam(loc, tgt, vf, hz, focus, fstop, clip=.3): o = camera(loc, tgt, vf, *S.SIZE, horizon=hz, fstop=fstop, focus=focus); o.data.clip_start = clip; return o
def fresh(): sk.POST.update(beams=[], glints=[], glow=[], walk=None, wall=None, floor=0.); sk._M.clear(); [bpy.context.scene.pop(k, None) for k in ('w0',)]

A_ = {'L:a': 'wash', 'L:b': 'led', 'L:rest': 'base', 'bulb': 'wash', 'fest': 'wash', 'telly': 'led', 'win_dusk0.png': 'led', 'win_dusk1.png': 'led', 'backlit': 'base', 'till': 'led'}
def room_a(key, view='walk'):
    bpy.ops.wm.read_factory_settings(use_empty=True); fresh(); import venues_a as K; R = importlib.import_module('room_' + key); K.TMP = K.TMP; r = R.build(view); K.setup(64, 0., world=r.get('world', (.01, .012, .02)), wk=1.); adopt(A_); return R, r
def pub_gate(full):
    R, r = room_a('pub'); y = R.YB; M = Matrix.Translation((11.70, y, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'); porch(M); jukebox(Matrix.Translation((11.62, y + 1.72, 0)) @ Matrix.Rotation(-math.pi / 2 + .12, 4, 'Z'))
    for o in bpy.data.objects:
        if o.name.startswith(('V_wd_cue',)): o.hide_render = True
    lane(4.3, y, (1, 0), .82, .9, 7.35); cam((4.3, y, 1.42), (12, y, 1.42), 52, .47, 5.2, 2.8, .4); return None
def pub_ramp(full):
    R, r = room_a('pub'); y = R.YB; b = MB(); fr = mat('chfr', (.10, .042, .018), .4, 0, .1, 5., coat=.3)
    w, h, x, zc = 1.34, .50, .16, 2.42; S.screen('chalk', w, h, (x, y, zc), math.pi / 2, 1.0, False)
    for sz in (-1, 1): b.box((x - .0, y, zc + sz * (h / 2 + .025)), (.05, w + .1, .05), .008)
    for sy in (-1, 1): b.box((x - .0, y + sy * (w / 2 + .025), zc), (.05, .05, h), .008)
    b.obj('chalkfr', fr); spot('chalkl', (1.5, y, 2.60), (x, y, zc - .05), (1, .80, .58), 26, 60, .9, .08, 'wash'); lane(7.9, y, (-1, 0), .82, .9, 7.0); cam((7.9, y, 1.46), (0, y, 1.46), 52, .47, 5.0, 2.2, .4); return None
def club_gate(full):
    R, r = room_a('club'); y = R.YB; M = Matrix.Translation((R.X1 - .62, y, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'); porch(M, 1.5, 2.04, 2.7, 2.74, .6, mat('porchv', (.20, .105, .042), .3, 0, .08, 4., coat=.5, aniso=(9, 9, .6), colvar=.2), 1.7, .56, 1.0, True, False)
    for sy in (-1, 1):     # two hired disco lamps on stands
        st = MB(); p = V((R.X1 - 1.5, y + sy * 1.75, 0)); st.tube(p, p + V((0, 0, 1.95)), .018, 8); [st.tube(p + V((0, 0, .42)), p + V((.36 * math.cos(a), .36 * math.sin(a), 0)), .012, 6) for a in (0, 2.1, 4.2)]; st.box(p + V((0, 0, 1.98)), (.04, .62, .04), .006); st.obj('lstand', mat('blackmetal', (.02, .02, .022), .4, .6))
        for k in (-1, 1): mover(tuple(p + V((0, k * .22, 1.86))), (R.X1 - 6.5, y - sy * .3 + k * .4, .4), (1, .30, .12) if k * sy > 0 else (.25, .55, 1), .5, 34, 3.2, 9, 14, .55, False, 26)
    lane(R.X1 - 9.2, y, (1, 0), .85, .9, 8.45); cam((R.X1 - 9.2, y, 1.42), (R.X1, y, 1.42), 52, .47, 5.4, 2.8, .4); return None
def club_ramp(full):
    R, r = room_a('club'); y = R.YB; w, h = 1.5, .56; S.screen('pull', w, h, (.10, y, 2.44), math.pi / 2, 1.0, False); b = MB(); b.tube((.10, y - w / 2 - .06, 2.75), (.10, y + w / 2 + .06, 2.75), .035, 12); b.tube((.10, y - w / 2, 2.15), (.10, y + w / 2, 2.15), .014, 8); b.obj('pullc', mat('pullc', (.7, .7, .7), .3, .4)); lane(8.0, y, (-1, 0), .85, .9, 7.1); cam((8.0, y, 1.46), (0, y, 1.46), 52, .47, 5.0, 2.2, .4); return None

B_ = {'L:a': 'wash', 'L:b': 'led', 'L:rest': 'base', '*': 'base'}
def room_b(key):
    fresh(); R = importlib.import_module('venues_b_' + key); info = R.build(near=2600); import venues_b as K; mp = dict(B_); mp.update({k: {'a': 'wash', 'b': 'led'}.get(v, 'base') for k, v in K.GROUP.items()}); adopt(mp)
    for o in list(bpy.data.objects):
        if o.get('veil'): bpy.data.objects.remove(o)
    return R, K
def opens_gate(full):
    R, K = room_b('opens'); Y = R.Y0; w, h = 2.6, 1.3; S.screen('hire', w, h, (0, Y + .55, 3.05), math.pi, 1.2); b = MB()
    for sx in (-1, 1): truss(b, (sx * 1.55, Y + .62, 0), (sx * 1.55, Y + .62, 3.95), .22, .018, .3)
    truss(b, (-1.7, Y + .62, 3.95), (1.7, Y + .62, 3.95), .22, .018, .3); b.obj('hiretruss', ALU())
    for sx in (-1, 1):
        for k in (0, 1): mover((sx * (.55 + .7 * k), Y + .62, 3.72), (sx * (.3 + .6 * k), Y + 9, .5), (1, .96, .9) if k else (.35, .6, 1), .7, 190, 2., 16, 18, .7)
    area('foyer', (0, Y + .12, 1.4), (0, Y + 6, .4), (1, .80, .56), 120, 1.7, 1.8, 'wash'); C = Crowd('fans', tris=3000 if full else 1200, near=0, tex=512 if full else 256, keys=CROWD[::1 if full else 4], hats=.05)
    S.crowd(C, (0, -3.6), (0, Y), [1.55, 2.2, 2.9, 3.6, 4.4], -4.7, Y + 1.2, near=0, gap=(.62, .9), hands=.8, keep=.86); lane(0, -3.4, (0, -1), .95, 1., 9.3, .06, True); cam((0, -3.4, 1.52), (0, Y, 1.52), 50, .48, 5.6, 2.8, .4); return C
def opens_ramp(full):
    R, K = room_b('opens'); w, h = 3.4, 1.7; y = R.YB + .62; S.screen('stage', w, h, (0, R.YS + .02, 3.05), 0., 1.2); C = Crowd('fans', tris=3000 if full else 1200, near=0, tex=512 if full else 256, keys=CROWD[::1 if full else 4], hats=.05); S.crowd(C, (0, -1), (0, 2), [1.6, 2.3, 3.0, 3.7, 4.4], -.4, 5.2, near=0, gap=(.62, .9), hands=.8, keep=.84)
    lane(0, -1.2, (0, 1), .95, 1., 7.6, .06, True); cam((0, -1.2, 1.56), (0, 9, 1.56), 50, .48, 5.0, 2.2, .4); return C
def dpnz_gate(full):
    R, K = room_b('dpnz'); Y = -11.6; S.gate(Y, 5.0, 5.6, 1.9, 2.7, .02, 4.0, 2.0, (1, .10, .09), (1, .95, .90), 4.); C = Crowd('fans', tris=3000 if full else 1200, near=0, tex=512 if full else 256, keys=CROWD[::1 if full else 4], hats=.08); S.crowd(C, (0, 2.6), (0, Y), [1.95, 2.55, 3.2, 3.9, 4.7, 5.6], 1.4, Y + 1.0, near=0, hands=1.1)
    S.movers(Y, (1, .05, .05), (.8, .9, 1), 5.6, 3); lane(0, 3.2, (0, -1), 1.0, 1., 14.6, .06, True); cam((0, 3.2, 1.52), (0, Y, 1.52), 50, .49, 6., 2.8, .4); return C
def dpnz_ramp(full):
    R, K = room_b('dpnz'); w, h = 4.6, 3.86; S.screen('stage', w, h, (0, R.YW - .05, R.SH + .06 + h / 2), 0., 1.2); C = Crowd('fans', tris=3000 if full else 1200, near=0, tex=512 if full else 256, keys=CROWD[::1 if full else 4], hats=.08); S.crowd(C, (0, -2), (0, 2), [1.95, 2.55, 3.2, 3.9, 4.7], -1.2, 5.4, near=0, hands=1.1)
    lane(0, -2.3, (0, 1), 1.0, 1., 8.9, .06, True); cam((0, -2.3, 1.60), (0, 9, 1.60), 50, .49, 5.2, 2.2, .4); return C
S.BUILD.update({k: v for k, v in globals().items() if k.endswith(('_gate', '_ramp')) and callable(v)})
