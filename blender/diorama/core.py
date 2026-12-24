"""LIVING MINIATURES. Turns a venue team's room into a handmade diorama: saw the set out of the room, back it with plywood, stand it on a walnut plinth with a brass plate,
put it on the maker's bench under a lamp and photograph it. Works on the finished Blender scene, so the venue kits (kit/a, b, c, h: copied by sync.sh, never edited) keep their own look.

Set frame (what the game gets): origin = middle of the footprint at floor level, x right, y INTO the set, z up, front of the plinth faces -y. Everything here is built in that frame and moved by F."""
import bpy, bmesh, math, os, sys, json, glob, random
import numpy as np
from mathutils import Matrix, Vector, Euler, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, 'kit', 'a')]
import venues_a as K
from venues_a import World, Mat, MATS, reg, lin, kelvin, pi
V3 = Vector

# ------------------------------------------------------------------ the saw
def islands(n, E):
    l = np.arange(n)
    while len(E):
        a, b = l[E[:, 0]], l[E[:, 1]]; m = np.minimum(a, b)
        if (a == b).all(): break
        np.minimum.at(l, a, m); np.minimum.at(l, b, m); p = l[l]
        while (p != l).any(): l = p; p = l[l]
    return l

def cut(lo, hi, small=.42, keep=(), raw=None, nocap=(), body=2.4, slack=.12, lights=()):
    """Keep what is inside the box lo..hi (world). Whole pieces outside go; long pieces that cross it (boards, beams, walls, the bar) are sawn off and capped with raw timber; small ones stay or go by their middle."""
    lo, hi = np.array(lo, float), np.array(hi, float); bpy.context.view_layer.update(); saw = 0
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        if o.name.startswith(tuple(keep)) and keep: continue
        if any(m.type == 'ARMATURE' for m in o.modifiers): continue
        me = o.data; n = len(me.vertices)
        if not n: continue
        v = np.empty(n*3, 'f'); me.vertices.foreach_get('co', v); M = np.array(o.matrix_world); w = v.reshape(-1, 3) @ M[:3, :3].T+M[:3, 3]; e = 2e-3
        if (w.min(0) >= lo-e).all() and (w.max(0) <= hi+e).all(): continue
        if (w.max(0) <= lo).any() or (w.min(0) >= hi).any(): bpy.data.objects.remove(o); continue
        if np.ptp(w, axis=0).max() < body and len(o.name) and not o.name.startswith('V_'):      # a person, a chair, a barrier: all of it or none of it
            if (w.min(0) < lo-slack).any() or (w.max(0) > hi+slack).any(): bpy.data.objects.remove(o)
            continue
        E = np.empty(len(me.edges)*2, 'i'); me.edges.foreach_get('vertices', E); lab = islands(n, E.reshape(-1, 2)); u, inv = np.unique(lab, return_inverse=True); k = len(u); mn, mx = np.full((k, 3), 1e9), np.full((k, 3), -1e9)
        for a in range(3): np.minimum.at(mn[:, a], inv, w[:, a]); np.maximum.at(mx[:, a], inv, w[:, a])
        mid = (mn+mx)/2; inside = ((mn >= lo-e) & (mx <= hi+e)).all(1); out = ((mx <= lo+e) | (mn >= hi-e)).any(1); mc = ((mid > lo) & (mid < hi)).all(1); sm = (mx-mn).max(1) < small
        drop = out | (~inside & sm & ~mc); cross = ~inside & ~drop & ~sm
        if me.users > 1: me = o.data = me.copy()
        bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); vs = list(bm.verts)
        if cross.any():
            b2 = bm.copy(); b2.verts.ensure_lookup_table(); v2 = list(b2.verts); bmesh.ops.delete(b2, geom=[v2[i] for i in np.nonzero(~cross[inv])[0]], context='VERTS'); I = Matrix(M).inverted(); slot = len(me.materials)
            for a in range(3):
                for s, lim in ((-1, lo[a]), (1, hi[a])):
                    if abs(lim) > 1e3: continue
                    nw = V3([s if q == a else 0 for q in range(3)]); pw = V3([lim if q == a else 0 for q in range(3)]); nl = (Matrix(M).to_3x3().transposed() @ nw).normalized(); pl = I @ pw
                    r = bmesh.ops.bisect_plane(b2, geom=b2.verts[:]+b2.edges[:]+b2.faces[:], dist=1e-5, plane_co=pl, plane_no=nl, clear_outer=True)
                    ed = [x for x in r['geom_cut'] if isinstance(x, bmesh.types.BMEdge) and x.is_boundary]
                    if ed and not o.name.startswith(tuple(nocap) or ('~',)):
                        try:
                            for f in bmesh.ops.holes_fill(b2, edges=ed, sides=0)['faces']: f.material_index = slot; f.smooth = False
                        except Exception as x: print('cap', o.name, x)
            nm = bpy.data.meshes.new(o.name+'_sawn'); b2.to_mesh(nm); b2.free(); [nm.materials.append(m) for m in me.materials]; nm.materials.append(raw or me.materials[0])
            if 'custom_normal' in nm.attributes: nm.attributes.remove(nm.attributes['custom_normal'])
            nm.set_sharp_from_angle(angle=.6); q = bpy.data.objects.new(o.name+'_sawn', nm); q.matrix_world = o.matrix_world; q.lightgroup = o.lightgroup; q.visible_shadow = o.visible_shadow; (o.users_collection[0] if o.users_collection else bpy.context.scene.collection).objects.link(q); saw += 1
        bad = (drop | cross)[inv]
        if bad.all(): bm.free(); bpy.data.objects.remove(o); continue
        bmesh.ops.delete(bm, geom=[vs[i] for i in np.nonzero(bad)[0]], context='VERTS'); bm.to_mesh(me); bm.free()
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        p = np.array(o.matrix_world.translation)
        if ((p < lo-.6) | (p > hi+.6)).any() and not (lights and o.name.startswith(tuple(lights))): bpy.data.objects.remove(o)
    print('sawn', saw, 'objects left', len(bpy.data.objects), flush=True)

# ------------------------------------------------------------------ the maker's materials. s = how much bigger than life the thing is in this scene (a bench plank next to a 1:24 room is 24 times a room's plank)
@reg
def bigwood(m, dark, mid, light, s=20., rough=(.2, .36), coat=.5, wear=.25, dust=.0, raw='#a5794a'):
    P = m.scale(m.gp(), 1./s); W = m.scale(m.pos(), 1./s); r = m.attr('rnd')
    a = m.noise(m.scale(P, (1.2, 9., 9.)), 1., 3., .5); y = m.math('ADD', m.xyz(P, 1), m.math('MULTIPLY', m.math('SUBTRACT', a, .5), .10)); z = m.math('ADD', m.xyz(P, 2), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(m.scale(P, (.8, 6., 6.)), 1., 2., .5), .5), .05))
    d = m.math('SQRT', m.math('ADD', m.math('MULTIPLY', y, y), m.math('MULTIPLY', z, z))); ring = m.rng(m.math('PINGPONG', m.math('FRACT', m.math('MULTIPLY', d, 95.)), .72), 0., .5)
    fib = m.noise(m.scale(P, (18., 900., 900.)), 1., 3., .65); stk = m.noise(m.scale(P, (3., 90., 90.)), 1., 5., .6); blot = m.noise(m.scale(P, (5., 14., 14.)), 1., 4., .6)
    f = m.math('ADD', m.math('MULTIPLY', ring, .20), m.math('ADD', m.math('MULTIPLY', stk, .55), m.math('MULTIPLY', blot, .40))); c = m.ramp(f, (.30, lin(dark)), (.56, lin(mid)), (.88, lin(light))); c = m.mix(m.rng(fib, .38, .6), m.mix(.45, c, lin(dark)), c)
    v = m.rng(r, 0., 1., .82, 1.18); c = m.mix(1., c, m.comb(v, v, v), 'MULTIPLY'); e = m.attr('edge'); ew = m.math('MULTIPLY', e, m.rng(m.noise(W, 60., 4., .65), .56, .66), clamp=True); c = m.mix(m.math('MULTIPLY', ew, wear), c, lin(raw))
    sm = m.noise(W, 14., 4., .6); ro = m.math('ADD', m.rng(sm, .3, .7, rough[0], rough[1]), m.math('MULTIPLY', m.math('SUBTRACT', 1., fib), .08))
    m.pbr(Base_Color=c, Roughness=ro, Normal=m.bump(m.math('ADD', m.math('MULTIPLY', fib, .5), m.math('MULTIPLY', stk, .5)), .0006*s, .5), Coat_Weight=coat, Coat_Roughness=.12)
@reg
def bench(m, s=22.):
    """the maker's bench: dark oiled planks, knife cuts, old paint drips and glue rings"""
    P = m.scale(m.gp(), 1./s); W = m.scale(m.pos(), 1./s); r = m.attr('rnd'); a = m.noise(m.scale(P, (1.2, 9., 9.)), 1., 3., .5); d = m.math('ADD', m.xyz(P, 1), m.math('MULTIPLY', a, .10)); ring = m.rng(m.math('PINGPONG', m.math('FRACT', m.math('MULTIPLY', d, 70.)), .72), 0., .5)
    stk = m.noise(m.scale(P, (3., 70., 70.)), 1., 5., .6); big = m.noise(W, 6., 5., .6); f = m.math('ADD', m.math('MULTIPLY', ring, .15), m.math('ADD', m.math('MULTIPLY', stk, .55), m.math('MULTIPLY', big, .42)))
    c = m.ramp(f, (.32, lin('#0c0704')), (.58, lin('#2a180c')), (.88, lin('#5b3a1f'))); v = m.rng(r, 0., 1., .7, 1.25); c = m.mix(1., c, m.comb(v, v, v), 'MULTIPLY')
    cuts = m.rng(m.noise(m.scale(W, (3., 260., 1.)), 1., 2., .5, 1.), .70, .73); cuts = m.math('MAXIMUM', cuts, m.rng(m.noise(m.scale(W, (210., 4., 1.)), 1., 2., .5, 1.3), .72, .75)); c = m.mix(m.math('MULTIPLY', cuts, .5), c, lin('#8d6b45'))
    dr = m.voro(W, 26.); spot = m.rng(dr, .055, .075, 1., 0.); hue = m.voro(W, 26., out=1); g = m.rng(m.noise(W, 7., 2.), .60, .66); hs = m.n('HueSaturation', 0, None, Hue=.5, Saturation=.8, Value=.5, Fac=1., Color=hue); c = m.mix(m.math('MULTIPLY', spot, g), c, hs)
    e = m.attr('edge'); c = m.mix(m.math('MULTIPLY', e, .6), c, (.006, .004, .003, 1)); ro = m.math('ADD', m.rng(big, .3, .7, .26, .5), m.math('MULTIPLY', cuts, .2))
    m.pbr(Base_Color=c, Roughness=ro, Normal=m.bump(m.math('SUBTRACT', stk, cuts), .0007*s, .5), Coat_Weight=.15, Coat_Roughness=.25)
@reg
def ply(m, axis=1, t=.16, n=5, tone='#c39a63'):
    """birch ply: veneer on the faces, the glued layers on every sawn edge. axis = through the thickness, t = thickness, n = layers"""
    W = m.pos(); N = m.n('NewGeometry', 'Normal'); q = m.xyz(W, axis); face = m.rng(m.math('ABSOLUTE', m.xyz(N, axis)), .45, .75); k = [0, 1, 2]; k.remove(axis); st = [3., 3., 3.]; st[k[0]] = .55; st[axis] = .5; st2 = [40., 40., 40.]; st2[k[0]] = 2.2
    a = m.noise(m.scale(W, tuple(st)), 1., 5., .62, 1.4); b = m.noise(m.scale(W, tuple(st2)), 1., 3., .6); c = m.ramp(m.math('ADD', m.math('MULTIPLY', a, .6), m.math('MULTIPLY', b, .4)), (.32, lin(tone, .52)), (.55, lin(tone, .86)), (.75, lin(tone, 1.12)))
    ph = m.math('MULTIPLY', q, n/t); lay = m.math('FRACT', m.math('ADD', m.math('MULTIPLY', ph, .5), 100.)); L = m.rng(lay, .47, .53); L = m.math('ADD', L, m.rng(lay, .97, 1.)); glue = m.math('PINGPONG', ph, 1.); gl = m.rng(m.math('ABSOLUTE', m.math('SUBTRACT', m.math('FRACT', m.math('ADD', ph, 100.5)), .5)), .0, .07, 1., 0.)
    fz = m.noise(W, 90., 3., .7); ed = m.mix(L, lin(tone, .95), lin('#7a4f28', .9)); ed = m.mix(m.math('MULTIPLY', m.rng(fz, .4, .7), .35), ed, lin('#5a3a1e')); ed = m.mix(m.math('MULTIPLY', gl, .7), ed, lin('#2c190c'))
    m.pbr(Base_Color=m.mix(face, ed, c), Roughness=.62, Specular_IOR_Level=.3, Normal=m.bump(m.math('ADD', b, m.math('MULTIPLY', L, .5)), .004, .4))
@reg
def felt(m, col='#0d3a26', s=22.):
    W = m.scale(m.pos(), 1./s); a = m.noise(W, 900., 3., .7); m.pbr(Base_Color=m.mix(m.rng(a, .3, .7), lin(col, .55), lin(col, 1.2)), Roughness=.95, Sheen_Weight=.6, Normal=m.bump(a, .01, .7))
@reg
def plate_brass(m, s=22., axis=0):
    """satin brass, brushed along the plate, a little lacquer gone at the edges"""
    P = m.scale(m.gp(), 1./s); st = [900.]*3; st[axis] = 5.; br = m.noise(m.scale(P, tuple(st)), 1., 3., .6); a = m.noise(P, 26., 5., .62); e = m.attr('edge'); c = m.mix(m.math('MULTIPLY', m.rng(a, .5, .8), .30), lin('#cf9f4d'), lin('#7d5420')); c = m.mix(m.math('MULTIPLY', e, .5), c, lin('#ffe0a0'))
    m.pbr(Base_Color=c, Metallic=1., Roughness=m.rng(br, .3, .7, .24, .38), Anisotropic=.6, Normal=m.bump(br, .0004*s, .25))

# ------------------------------------------------------------------ building in the set frame
class Set:
    """box = (x0, y0, x1, y1) of the sawn room in the room's own coordinates, floor z, front = heading of the plate face ('+x', '-y' ...)"""
    def __init__(s, box, z, front, U=None):
        x0, y0, x1, y1 = box; s.rz = {'-y': 0., '+x': pi/2, '+y': pi, '-x': -pi/2}[front]; s.F = Matrix.Translation(((x0+x1)/2, (y0+y1)/2, z)) @ Matrix.Rotation(s.rz, 4, 'Z'); s.I = s.F.inverted(); a, b = x1-x0, y1-y0; s.W, s.D = (a, b) if front[1] == 'y' else (b, a); s.U = U or max(1., ((s.W+.79)*math.cos(math.radians(24))+(s.D+.79)*math.sin(math.radians(24)))/7.9); s.occ = []
    def world(s): W = World(77); W.st = [s.F.copy()]; return W
    def p(s, x, y, z): return s.F @ V3((x, y, z))
    def loc(s, p): return s.I @ V3(p)

def tag_new(g='house'):
    for o in bpy.data.objects:
        if o.type in ('MESH', 'LIGHT') and o.lightgroup not in GR: o.lightgroup = g
def drop(*names, boxes=()):
    """take whole objects out by name start, or by their middle being inside a box"""
    bpy.context.view_layer.update()
    for o in list(bpy.data.objects):
        c = o.matrix_world.translation
        if o.name.startswith(tuple(names) or ('~',)) or any(all(b[i] < c[i] < b[i+3] for i in range(3)) for b in boxes): bpy.data.objects.remove(o)
def tidy(S):
    """nothing loose outside the model: flakes the saw left, half a coaster on the bench"""
    a, b = S.p(-S.W/2-.22, -S.D/2-.22, -3), S.p(S.W/2+1.5, S.D/2+1.5, 30); lo = [min(a[i], b[i]) for i in range(3)]; hi = [max(a[i], b[i]) for i in range(3)]; n = sum(len(o.data.vertices) for o in bpy.data.objects if o.type == 'MESH'); L = {o.name for o in bpy.data.objects if o.type == 'LIGHT'}
    cut(lo, hi, small=99., body=0., lights=('',)); print('tidy took', n-sum(len(o.data.vertices) for o in bpy.data.objects if o.type == 'MESH'), 'points', 'lights', len(L), flush=True)
def wood_raw(): return MATS[K.wood('dio_raw', '#8a5f34', '#c39458', '#e0b981', rough=(.5, .7), coat=0., wear=0., dirt=.1)]
def hero_light(p, front, key=60, kk=4500, rim=36, rc=(.6, .75, 1.), side=-1):
    """key 45 round and 30 up, rim from behind on the other side; front = heading he faces"""
    f = V3((math.cos(front), math.sin(front), 0)); r = V3((-f.y, f.x, 0))*side; t = V3(p)+V3((0, 0, 1.3)); K.light('AREA', t+f*1.7+r*1.5+V3((0, 0, 1.7)), key, kelvin(kk), .5, t, name='key', grp='house'); K.light('AREA', t-f*1.5-r*1.3+V3((0, 0, 1.4)), rim, rc, .5, t, name='rim', grp='house'); K.light('AREA', t+f*2.2-r*1.6+V3((0, 0, .3)), key*.22, kelvin(kk), 1.2, t, name='fill', grp='house')
UP = dict(A=dict(L=(.75, .2, .55), R=(.75, .2, .55)), F=dict(L=(.1, .1, .98), R=(.1, .1, .98))); ONE = dict(A=dict(R=(.7, .25, .6)), F=dict(R=(.1, .15, .97)))
def occ_box(S, a, b):
    p, q = S.loc(a), S.loc(b); S.occ.append([min(p.x, q.x), min(p.y, q.y), min(p.z, q.z), max(p.x, q.x), max(p.y, q.y), max(p.z, q.z)])

def tag_house():
    for o in bpy.data.objects:
        if o.type in ('MESH', 'LIGHT'): o.lightgroup = 'house'
    s = bpy.context.scene
    if s.world: s.world.lightgroup = 'studio'

def shell(S, walls, T=.15, zt=2.72, floor_t=.12):
    """plywood carcass. walls: list of dict(side='back'|'left'|'right', a, b along the side in set coordinates, z1, holes=[(c, z, w, h)]) ; every wall gets its thickness, its sawn top edge and light boxes behind the windows"""
    U = S.U; W = S.world(); X, Y = S.W/2, S.D/2; ax = lambda q: 0 if (abs(math.sin(S.rz)) > .5) == (q == 'y') else 1
    pn = lambda side: ply('ply_%s' % side, axis=ax('y' if side == 'back' else 'x'), t=T, n=5); ply('ply_floor', axis=2, t=floor_t, n=5)
    simple = K.simple; simple('dio_box', '#a98253', .7, var=.25, bump=.4); simple('dio_blk', '#0b0b0c', .5, bump=.2)
    W.box('ply_floor', (S.W+(T if any(w['side'] == 'left' for w in walls) else 0)+(T if any(w['side'] == 'right' for w in walls) else 0), S.D+T, floor_t), (((T if any(w['side'] == 'right' for w in walls) else 0)-(T if any(w['side'] == 'left' for w in walls) else 0))/2, T/2, -.05-floor_t/2), r=.006)
    for w in walls:
        m = pn(w['side']); a, b, z1 = w['a'], w['b'], w.get('z1', zt); g = w.get('gap', .004); th = w.get('T', T)
        def slab(u0, u1, z0, z2):
            if u1-u0 < .01 or z2-z0 < .01: return
            if w['side'] == 'back': W.box(m, (u1-u0, th, z2-z0), ((u0+u1)/2, Y+g+th/2, (z0+z2)/2), r=.005)
            else: sx = -1 if w['side'] == 'left' else 1; W.box(m, (th, u1-u0, z2-z0), (sx*(X+g+th/2), (u0+u1)/2, (z0+z2)/2), r=.005)
        hs = w.get('holes', []); xs = sorted({a, b}|{c-q/2 for c, z, q, h in hs}|{c+q/2 for c, z, q, h in hs})
        for u, v in zip(xs, xs[1:]):
            H = [q for q in hs if q[0]-q[2]/2 < (u+v)/2 < q[0]+q[2]/2]
            if not H: slab(u, v, -.05, z1)
            else: slab(u, v, -.05, H[0][1]-H[0][3]/2); slab(u, v, H[0][1]+H[0][3]/2, z1)
        for c, z, q, h in hs:      # the light box behind a window: black card, taped, with its lead
            d = w.get('box', .80)
            if w['side'] == 'back': W.box('dio_box', (q*1.7, .02, h*1.7), (c, Y+g+th+d, z), r=.004); [W.box('dio_box', (.02, d, h*1.7), (c+sx*q*.85, Y+g+th+d/2, z), r=.004) for sx in (-1, 1)]; [W.box('dio_box', (q*1.7, d, .02), (c, Y+g+th+d/2, z+sz*h*.85), r=.004) for sz in (-1, 1)]
            else: sx = 1 if w['side'] == 'right' else -1; X0 = sx*(X+g+th); W.box('dio_box', (.02, q*1.7, h*1.7), (X0+sx*d, c, z), r=.004); [W.box('dio_box', (d, .02, h*1.7), (X0+sx*d/2, c+t*q*.85, z), r=.004) for t in (-1, 1)]; [W.box('dio_box', (d, q*1.7, .02), (X0+sx*d/2, c, z+t*h*.85), r=.004) for t in (-1, 1)]
        # the wall as something the live figure can stand behind
        S.occ.append([a, Y+g, -.05, b, Y+g+th, z1] if w['side'] == 'back' else ([-X-g-th, a, -.05, -X-g, b, z1] if w['side'] == 'left' else [X+g, a, -.05, X+g+th, b, z1]))
    return W

def prism(W, m, prof, x0, x1, r=0., sc=1.):
    """a moulding: profile (y, z) points, counter-clockwise seen from +x, run along x with flat ends"""
    n = len(prof); P = np.array(prof, float); V, N, F, E = [], [], [], []
    for i in range(n):
        a, b = P[i], P[(i+1) % n]; d = b-a; nn = np.array([d[1], -d[0]])/max(1e-9, np.linalg.norm(d)); k = len(V); V += [(x0, *a), (x1, *a), (x1, *b), (x0, *b)]; N += [(0, *nn)]*4; F.append([k, k+1, k+2, k+3])
    for x, s_ in ((x0, -1), (x1, 1)): k = len(V); V += [(x, *q) for q in P]; N += [(s_, 0, 0)]*n; F.append(list(range(k, k+n)))
    W._put(m, V, N, F, np.array(V)+np.array([W.rs.uniform(-20, 20), W.rs.uniform(-1, 1), .8*sc]))

TILT = 15.; SOIL = .34
def plinth(S, W, m=.32, h=.98, T=.15):
    """walnut plinth: felt, foot, body whose front leans back like a trophy base, lip; brass plate with four screws and an engraved border. Records the plate's text area in the set frame."""
    U = S.U; m, h = m*U, h*U; X, Y0, Y1 = S.W/2+m, -S.D/2-m, S.D/2+T+m; D = Y1-Y0; cy = (Y0+Y1)/2; z0 = -.17-SOIL*U; tl = math.radians(TILT)
    bigwood('walnut', '#1a0d06', '#4a2a15', '#8a5830', s=22.*U); felt('felt_ug', s=22.*U); plate_brass('plate', s=22.*U); K.metal('screw', '#d9b36a', .22, amt=.2); K.simple('engrave', '#120b05', .6, bump=.1)
    K.paint('soil', '#7d5c3f', .95, .5, 1.2, .8, scale=2.); K.paint('soil_d', '#5b412c', .95, .5, 1.2, .8, scale=2.); [K.paint('stone%d' % i, c, .8, .3, .8, .4) for i, c in enumerate(('#8a8378', '#6b645a', '#a39b8c'))]; r = W.rs; sx_, sy0, sy1 = S.W/2+.10*U, -S.D/2-.10*U, S.D/2+T+.10*U; h1 = SOIL*U; zz = -.165
    W.box('soil', (2*sx_, sy1-sy0, h1*.62), (0, (sy0+sy1)/2, zz-h1*.31), r=.03*U, seg=3); W.box('soil_d', (2*sx_-.03*U, sy1-sy0-.03*U, h1*.5), (0, (sy0+sy1)/2, zz-h1*.75), r=.02*U, seg=2)
    for i in range(110):
        q = r.uniform(.025, .075)*U; z = zz-r.uniform(.12, .9)*h1; sd = r.choice((0, 0, 0, 1, 2)); P = (r.uniform(-sx_+.1, sx_-.1), sy0+.012*U, z) if sd == 0 else ((1 if sd == 1 else -1)*(sx_-.012*U), r.uniform(sy0+.1, sy1-.1), z)
        W.lathe('stone%d' % (i % 3), [(q*math.sin(t)*r.uniform(.92, 1.05), -q*.62*math.cos(t)) for t in np.linspace(0, pi, 7)], P, (W.jit(.4), W.jit(.4), 0), 10, sx=r.uniform(.9, 1.6))
    lip, foot = .15*U, .19*U; zt, zf = z0-lip+.03*U, z0-h+foot-.05*U; run = (zt-zf)*math.tan(tl); ye = Y0+.06*U; yb = ye-run
    W.box('walnut', (2*X, D, lip), (0, cy, z0-lip/2+.02), r=.05*U, seg=5, pith=2.5*U)
    bigwood('walnut_f', '#2a150a', '#6b3f20', '#a87043', s=22.*U, rough=(.42, .55), coat=.0, wear=.1); MATS['walnut_f'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .22
    prism(W, 'walnut_f', [(ye, zt), (yb, zf), (Y1-.06*U, zf), (Y1-.06*U, zt)], -X+.06*U, X-.06*U, sc=U)
    fy = yb-.07*U; W.box('walnut', (2*X+.06*U, Y1+.03*U-fy, foot), (0, (Y1+.03*U+fy)/2, z0-h+foot/2-.02*U), r=.07*U, seg=6, pith=2.5*U)
    W.box('felt_ug', (2*X-.04*U, Y1-fy-.06*U, .06*U), (0, (Y1+fy)/2, z0-h-.045*U), r=.02*U); zb = z0-h-.075*U
    pw, ph = min(4.3*U, 2*X-.9*U), (zt-zf)/math.cos(tl)-.13*U; c = V3((0, (ye+yb)/2, (zt+zf)/2)); st = W.st[-1]; W.st.append(st @ Matrix.Translation(c) @ Matrix.Rotation(-tl, 4, 'X'))      # plate space: face -y, up z
    W.box('plate', (pw, .03*U, ph), (0, -.014*U, 0), r=.011*U, seg=3)
    for sx in (-1, 1): W.lathe('screw', [(0, .018*U), (.016*U, .017*U), (.030*U, .010*U), (.034*U, .0)][::-1], (sx*(pw/2-.085*U), -.029*U, 0), (pi/2, 0, 0), 28); W.box('engrave', (.046*U, .004*U, .007*U), (sx*(pw/2-.085*U), -.046*U, 0), (0, .5*sx, 0), r=.001)
    for q in ((0, ph/2-.035*U, pw-.07*U, .006*U), (0, -ph/2+.035*U, pw-.07*U, .006*U), (-pw/2+.035*U, 0, .006*U, ph-.07*U), (pw/2-.035*U, 0, .006*U, ph-.07*U)): W.box('engrave', (q[2], .003*U, q[3]), (q[0], -.0295*U, q[1]), r=.0005)
    W.st.pop(); S.bench = zb; n = V3((0, -math.cos(tl), math.sin(tl))); S.plate = dict(c=list(c+n*.031*U), tilt=TILT, w=pw-.34*U, h=ph-.12*U); S.occ.append([-X, ye, z0-h, X, Y1, -.05]); return S.plate

def studio(S, k=1., lampz=None):
    """bench, big soft key from a real lamp in shot, a cool window behind, a card for the brass"""
    U = S.U; W = S.world(); zb = S.bench; bench('bench', s=22.*U); L = lambda *a, **q: K.light(*a, **dict(dict(grp='studio'), **q))
    y = -34*U
    while y < 24*U: w = 3.4*U; W.box('bench', (110*U, w-.05*U, .8*U), (W.jit(4), y+w/2, zb-.4*U+W.jit(.012*U)), (0, 0, W.jit(.0015)), r=.05*U, seg=3, pith=3.); y += w
    # things a model maker leaves out, at their real size next to a 1:24 room
    K.simple('jar_g', '#e8efe9', .1, coat=.3); K.glass('gl_big', '#eef6f2', .0, 1.47, smudge=.3)
    def pot(x, yy, col, lid='#e9e6de', r=.42*U, h=.66*U, open_=False):
        n = 'pot'+col[1:]; K.simple(n, col, .28, coat=.5, var=.1, bump=.05); K.simple('lid'+lid[1:], lid, .4, var=.1, bump=.1); W.lathe('gl_big', [(0, 0), (r*.96, 0), (r, .04*U), (r, h*.8), (r*.86, h*.9), (r*.86, h), (r*.80, h), (r*.80, h*.9), (r*.93, h*.8), (r*.93, .06*U), (0, .06*U)], (x, yy, zb), seg=40); W.lathe(n, [(0, .065*U), (r*.92, .065*U), (r*.92, h*.72), (0, h*.72)], (x, yy, zb), seg=40)
        W.lathe('lid'+lid[1:], [(0, h*.88), (r*.9, h*.88), (r*.92, h*.9), (r*.92, h*1.1), (r*.88, h*1.13), (0, h*1.13)], (x, yy, zb), seg=40) if not open_ else None; W.lathe(n, [(r*.6, h*1.132), (0, h*1.133)], (x, yy, zb), seg=24) if not open_ else None
    H = S.W/2; E = S.D/2
    for x, yy, c in ((-H-2.6*U, E+3.4*U, '#123f2a'), (-H-3.7*U, E+2.6*U, '#a3231f'), (-H-1.7*U, E+4.6*U, '#c79a3a'), (H+3.2*U, E+3.6*U, '#d9d2c0'), (H+4.4*U, E+4.8*U, '#1c3a5e')): pot(x, yy, c)
    # brushes in a jar, far right
    bx, by = H+2.2*U, E+5.4*U; W.lathe('gl_big', [(0, 0), (.8*U, 0), (.85*U, .06*U), (.85*U, 2.2*U), (.80*U, 2.2*U), (.80*U, .1*U), (0, .1*U)], (bx, by, zb), seg=48)
    for i, c in enumerate(('#8f1a18', '#14233f', '#c79a3a', '#0d3b22', '#d8d2c2')):
        n = 'br'+c[1:]; K.simple(n, c, .25, coat=.8, var=.1); a = i*1.3; b = V3((bx+.45*U*math.cos(a), by+.45*U*math.sin(a), zb+.15*U)); d = V3((-.16*math.cos(a), -.16*math.sin(a), 1)).normalized(); q = [b+d*t*U for t in (0, 1.2, 2.4, 3.3, 3.5, 4.1)]
        W.tube(n, q[:4], [.05*U, .075*U, .09*U, .055*U], 14); W.tube('screw', q[3:5]+[q[4]+d*.3*U], [.062*U, .066*U, .07*U], 14); W.tube('dio_blk', [q[4]+d*.25*U, q[4]+d*.45*U, q[4]+d*.7*U], [.066*U, .075*U, .012*U], 12)
    # his pint, and the wall of the workshop: boards, a shelf of finished sets' boxes, tins and jars, all thrown out of focus
    with W.at(-H-4.6*U, E+7.*U, zb, .4, 0, 0, 23*U): K.pint(W, 0, 0, 0, .62, 'beer_ale')
    K.simple('ws_wall', '#20283a', .75, var=.05, bump=0.); v = [(6, 0)]+[(6+9*math.sin(q), 9*(1-math.cos(q))) for q in np.linspace(.08, pi/2, 14)]+[(15, 44)]; v = [((y+14)*U, zb+z*U+.02) for y, z in v]     # home's sweep: the bench runs out into night blue
    for (y0, z0), (y1, z1) in zip(v, v[1:]): d = V3((0, -(z1-z0), y1-y0)).normalized(); W._put('ws_wall', [(-90*U, y0, z0), (90*U, y0, z0), (90*U, y1, z1), (-90*U, y1, z1)], [d[:]]*4, [[0, 1, 2, 3]])
    L('AREA', S.p(-3*U, 17*U, zb+13*U), 1500*k*U*U, (.24, .36, .78), 12*U, S.p(1*U, 29*U, zb+6*U), name='st_shelf', size_y=5*U)
    # a real dart, put down by the maker: the scale gives the game away
    with W.at(-H*.25, -E-3.3*U, zb+.085*U*1.0, .33, 0, 0): dart_big(W, 23*U)
    W.build()
    # lamp: enamel shade in shot, its light a real disc inside it
    lz = lampz or 7.9*U; lp = V3((.1*U, 1.2*U, lz)); W = S.world(); K.enamel('lamp_sh', '#101512', .16, amt=.15); K.enamel('lamp_in', '#efe8d8', .3, amt=.0); r = 1.9*U
    prof = [(r, 0), (r*1.02, .03*U), (r*.96, .30*U), (r*.74, .95*U), (r*.40, 1.45*U), (r*.27, 1.6*U), (r*.27, 2.3*U), (.02, 2.45*U)]
    with W.at(lp.x, lp.y, lp.z, 0, -.30, -.04): W.lathe('lamp_sh', prof, seg=96); W.lathe('lamp_in', [(q[0]-.03*U, q[1]+.01*U) for q in prof[:5]][::-1]+[(r, 0)], seg=96); W.lathe('screw', [(r*.275, 1.62*U), (r*.30, 1.66*U), (r*.30, 1.78*U), (r*.275, 1.82*U)], seg=48)
    K.emit('lampbulb', kelvin(3400), 0., 9.*k); W.lathe('lampbulb', [(0, .28*U), (.3*U, .34*U), (.42*U, .62*U), (.3*U, .95*U), (.14*U, 1.3*U)], tuple(lp), seg=32); o = W.build(); [setattr(q, 'lightgroup', 'studio') for q in o.values()]; o['lampbulb'].visible_shadow = False
    # the rest of the workshop: a few warm bulbs and jars far behind, only ever seen as soft discs
    W = S.world(); r = W.rs
    for i, (x, z, c, st) in enumerate(((-6.2, 3.0, 2300, 3.), (-5.2, 2.6, 2500, 2.), (-4.1, 2.8, 2200, 3.), (4.4, 3.0, 2300, 2.5), (5.4, 2.6, 2600, 3.))): n = 'bk%d' % i; K.emit(n, kelvin(c), 0., st*.35*k); W.lathe(n, [(.16*U*math.sin(t), -.16*U*math.cos(t)) for t in np.linspace(0, pi, 9)], (x*1.5*U, (24+r.uniform(-2, 2))*U, z*1.25*U), seg=14)
    for q in W.build().values(): q.lightgroup = 'studio'; q.visible_shadow = q.visible_diffuse = False
    A = U*U; tgt = S.p(0, 0, 0)
    L('SPOT', S.p(lp.x, lp.y, lp.z+.35*U), 5200*k*A, kelvin(3500), .42*U, S.p(lp.x*.4, lp.y*.4, 0), spot=118, blend=.55, name='st_lamp')
    L('AREA', S.p(-11*U, 9*U, 8*U), 900*k*A, (.50, .68, 1.), 7*U, S.p(0, .5*U, .8*U), name='st_window')
    L('AREA', S.p(-9*U, -13*U, 9*U), 620*k*A, kelvin(4000), 9*U, S.p(0, 0, .3*U), name='st_fill')
    L('AREA', S.p(15*U, -5*U, 7*U), 420*k*A, kelvin(4600), 6*U, S.p(S.W/2, 0, .5*U), name='st_side')
    card = L('AREA', S.p(-6*U, -17*U, zb+3.2*U), 330*k*A, kelvin(3500), 19*U, S.p(0, -E, zb+.7*U), size_y=3.6*U, name='st_card')      # what the brass and the walnut see
    return lp

def dart_big(W, sc):
    """steel tip dart lying on its barrel and flight, point to -x"""
    K.metal('dt_tung', '#8d8b88', .26, '#2b2a29', .35); K.metal('dt_steel', '#c9ccd0', .16, '#444444', .2); K.simple('dt_shaft', '#0e0e10', .3, coat=.6, bump=.05); K.simple('dt_fl', '#8c0d14', .38, coat=.25, var=.12, bump=.05); K.simple('dt_flw', '#a3121a', .38, coat=.25, var=.05, bump=.05)
    s = sc; W.lathe('dt_steel', [(0, 0), (.0004*s, .002*s), (.00115*s, .012*s), (.00115*s, .032*s)], (0, 0, 0), (0, pi/2, 0), 20)
    pr = [(.0012*s, .031*s), (.0024*s, .034*s), (.0032*s, .040*s)]
    for i in range(16): z = .042+i*.0019; pr += [(.0033*s, z*s), (.0033*s, (z+.0011)*s), (.0028*s, (z+.0013)*s), (.0028*s, (z+.0017)*s)]
    pr += [(.0033*s, .073*s), (.0030*s, .080*s), (.0022*s, .083*s)]; W.lathe('dt_tung', pr, (0, 0, 0), (0, pi/2, 0), 40, sharp=20); W.lathe('dt_shaft', [(.0020*s, .083*s), (.0020*s, .086*s), (.0015*s, .09*s), (.0018*s, .12*s), (.0015*s, .124*s)], (0, 0, 0), (0, pi/2, 0), 24)
    for i in range(4):
        a = pi/4+i*pi/2; c, d = math.cos(a), math.sin(a); q = [(.108, 0), (.114, .012), (.122, .0185), (.140, .0190), (.150, .0165), (.150, 0)]
        for sd in (-1, 1): n = (0, -d*sd, c*sd); W._put('dt_fl' if i % 2 else 'dt_flw', [(x*s, r*s*c-d*sd*.0003*s, r*s*d+c*sd*.0003*s) for x, r in q], [n]*6, [list(range(6))])

# ------------------------------------------------------------------ the winner: same bones, same directions in Blender (his shadow) and in the game (him)
POSE = dict(A=dict(L=(.72, .10, .68), R=(.76, .18, .60)), F=dict(L=(.30, .08, .95), R=(.34, .20, .90)))
FIST = (.95, 1.35, .9)
def fist(arm, side, k=1.):
    """curl the fingers about the line across the knuckles, toward the thumb. Same sums in tc/look/66diorama.js"""
    H = lambda n: (lambda b: arm.matrix_world @ arm.pose.bones[b].head if b in arm.pose.bones else None)('mixamorig:%sHand%s' % (side, n))
    bpy.context.view_layer.update(); a, b, w, t, md = H('Index1'), H('Pinky1'), H(''), H('Thumb3') or H('Thumb2'), H('Middle1')
    if None in (a, b, w, t, md): print('no fingers', side); return
    ax = (b-a).normalized(); d = (md-w).normalized(); n = ax.cross(d); sg = 1. if n.dot(t-md) > 0 else -1.
    for f in ('Index', 'Middle', 'Ring', 'Pinky'):
        for i, q in enumerate(FIST): K._turn(arm, '%sHand%s%d' % (side, f, i+1), ax, sg*q*k)
def stand_in(S, loc, yaw, key='hayden', show=False):
    root, arm, _ = K.figure(key, loc, yaw, 'stand', 1.78, arms=POSE, nod=-.05); [fist(arm, q) for q in ('Left', 'Right')]; ob = [o for o in root.children_recursive if o.type == 'MESH']
    for o in ob: o.visible_camera = show; o.lightgroup = 'house'
    q = S.loc(loc); f = S.I.to_3x3() @ V3((math.sin(yaw), -math.cos(yaw), 0)); S.fig = dict(pos=list(q), yaw=math.atan2(f.x, -f.y), h=1.78); return ob

# ------------------------------------------------------------------ camera, render, grade
def cam_new(w, h):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); s = bpy.context.scene; s.collection.objects.link(o); c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.clip_start = .05; c.clip_end = 400; s.camera = o; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; return o
def cam_set(S, o, C):
    """C: pos, tgt in the set frame, vfov, focus point, blur (circle of confusion for a point at infinity, as a share of picture height)"""
    p, t = S.p(*C['pos']), S.p(*C['tgt']); o.location = p; o.rotation_euler = (t-p).to_track_quat('-Z', 'Y').to_euler(); c = o.data; c.lens = 12/math.tan(math.radians(C['vfov'])/2); c.shift_y = C.get('shift', 0.); f = (S.p(*C.get('focus', C['tgt']))-p).length
    c.dof.use_dof = True; c.dof.focus_distance = f; A = C.get('blur', .02)*2*f*math.tan(math.radians(C['vfov'])/2); c.dof.aperture_fstop = max(.0005, c.lens/1000/A); c.dof.aperture_blades = 9; c.dof.aperture_rotation = .3; bpy.context.view_layer.update()
def orbit(tgt, az, el, d): a, e = math.radians(az), math.radians(el); return [tgt[0]+d*math.cos(e)*math.sin(a), tgt[1]-d*math.cos(e)*math.cos(a), tgt[2]+d*math.sin(e)]
def cam_json(S, C, w, h):
    f = (V3(C['tgt'])-V3(C['pos'])).to_track_quat('-Z', 'Y'); return dict(p=[round(v, 4) for v in C['pos']], q=[round(v, 6) for v in (f.x, f.y, f.z, f.w)], fov=round(C['vfov'], 3), shift=C.get('shift', 0.))

GR = ('house', 'studio')
def light_json(S, amb=None):
    """the same lights for the live figure: direction from him to the lamp (set frame), colour, and the strength a white cloth would see (a three.js directional light of that intensity)"""
    t = S.p(*S.fig['pos'])+V3((0, 0, 1.2)); R = S.I.to_3x3(); out = dict(house={}, st={})
    for o in bpy.data.objects:
        if o.type != 'LIGHT': continue
        n = o.name.split('.')[0]; k = dict(key=('house', 'key'), rim=('house', 'rim'), fill=('house', 'fill'), st_lamp=('st', 'key'), st_window=('st', 'rim'), st_fill=('st', 'fill')).get(n)
        if not k: continue
        v = o.matrix_world.translation-t; d2 = v.length_squared; E = o.data.energy/((4*pi if o.data.type in ('SPOT', 'POINT') else pi)*d2); d = R @ v.normalized(); out[k[0]][k[1]] = dict(d=[round(q, 4) for q in d], c=[round(q, 4) for q in o.data.color], i=round(E/pi, 4))
    out['house']['amb'] = (amb or {}).get('house', [[.16, .12, .08], [.07, .04, .02]]); out['st']['amb'] = (amb or {}).get('st', [[.07, .08, .10], [.05, .035, .02]]); return out
def setup(samples, world=(.35, .5, 1.), wk=.006, thr=.02):
    K.setup(samples, 0., world=world, wk=wk); s = bpy.context.scene; c = s.cycles; c.adaptive_threshold = thr; c.diffuse_bounces = 3; c.max_bounces = 7; c.transparent_max_bounces = 12; s.render.use_persistent_data = True; s.render.image_settings.file_format = 'PNG'; vl = bpy.context.view_layer; vl.cycles.denoising_store_passes = True
    for g in GR: vl.lightgroups.add(name=g)
    s.world.lightgroup = 'studio'; t = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); s.compositing_node_group = t; s.render.use_compositing = True; t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); rl = t.nodes.new('CompositorNodeRLayers'); go = t.nodes.new('NodeGroupOutput'); t.links.new(rl.outputs['Image'], go.inputs[0]); fo = t.nodes.new('CompositorNodeOutputFile'); s['exr'] = d = os.path.join(K.TMP, 'exr'); os.makedirs(d, exist_ok=True); fo.directory = d; fo.file_name = ''
    fo.format.media_type = 'IMAGE'; fo.format.file_format = 'OPEN_EXR'; fo.format.color_mode = 'RGB'; fo.format.color_depth = '16'; fo.format.exr_codec = 'ZIP'
    for g in GR:
        n = t.nodes.new('CompositorNodeDenoise'); t.links.new(rl.outputs['Combined_'+g], n.inputs['Image']); t.links.new(rl.outputs['Denoising Albedo'], n.inputs['Albedo']); t.links.new(rl.outputs['Denoising Normal'], n.inputs['Normal']); fo.file_output_items.new('RGBA', g); t.links.new(n.outputs[0], fo.inputs[g])
def shoot(alpha=False):
    s = bpy.context.scene; d = s['exr']; [os.remove(f) for f in glob.glob(d+'/*')]; s.render.filepath = os.path.join(K.TMP, 'd.png'); bpy.ops.render.render(write_still=True); return {g: K.load_exr(sorted(glob.glob(d+'/*%s*.exr' % g))[0]) for g in GR}
def alpha_png():
    im = bpy.data.images.load(os.path.join(K.TMP, 'd.png')); w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1, :, 3].copy()
def grade(L, house=1., st=1., ev=.75, glow=.10, vig=.22, grain=.004, seed=7, lift=True):
    a = (L['house']*house+L['studio']*st)*2.**ev; h, w = a.shape[:2]; a = K.lens(a, glow, h/1280.); yy, xx = np.mgrid[-1:1:h*1j, -1:1:w*1j]; a = a*(1-vig*np.clip((xx**2*.8+yy**2-.3)/1.5, 0, 1)**1.2)[..., None]; y = K.film(a, False)
    if lift: y = np.array([.026, .027, .030])+(1-np.array([.026, .027, .030]))*y      # darkest parts land at 7 to 8 of 255, neutral
    if grain: y = y+np.random.default_rng(seed).normal(0, grain, (h, w, 1))*(1-.5*y.mean(2, keepdims=True))
    return (np.clip(y, 0, 1)*255+.5).astype('uint8')
