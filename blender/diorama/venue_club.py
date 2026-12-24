"""The RSA: three boards on veneer, trophy cabinet, honours board, the flag, poppies, and that carpet."""
from core import *
import room_club as R, room_pub as RP
def build(show=False):
    R.people = lambda v: None; R.build('dio'); LID = 1.32
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT' and o.name.split('.')[0] in ('room', 'winl', 'servery'): bpy.data.objects.remove(o)
    X1, Y0, Y1, ZT = 3.58, -2.35, 4.20, 2.80; raw = wood_raw(); X = (-.03, X1); lid(LID, Y0, Y1); cut((-.03, Y0, -.06), (X1, Y1+.02, ZT+.03), raw=raw); tag_house()
    S = Set((0., Y0, X1, Y1), 0., '+x'); W = shell(S, [dict(side='back', a=-S.W/2, b=S.W/2+.15, z1=ZT), dict(side='right', a=-S.D/2, b=S.D/2, z1=ZT)]); plinth(S, W)
    ply('ply_lid', axis=2, t=.13, n=5); W.box('ply_lid', (S.W+.15, LID+.15, .13), (.075, S.D/2-LID/2+.075, ZT+.1), r=.006); W.build()
    W = World(5); R.trestle(W, 1.15, -1.62, pi/2); [R.stack_chair(W, 1.80, y, pi/2+a, 'v_burg') for y, a in ((-1.95, .1), (-1.2, -.15))]; R.jug(W, 1.1, -1.4, .735, .6, 'beer_lager')
    for x, y, f, b in ((1.25, -1.9, .7, 'beer_ale'), (1.02, -1.75, .3, 'beer_lager'), (1.28, -1.2, .8, 'beer_lager')): K.coaster(W, x, y, .735); K.pint(W, x, y, .737, f, b)
    W.build(); f = lambda k, x, y, yaw, **q: K.figure(k, (x, y, 0), yaw, **q)
    f('tdave', .75, .35, .95, arms=ONE); f('tmaree', 1.3, 2.05, .75, height=1.62, arms=UP); f('tblair', 2.0, 3.05, .45, arms=UP, height=1.7); f('tkane', 1.86, -1.55, pi/2+.5, pose='sit', seat=.47, arms=ONE); tag_new()
    K.light('AREA', (1.9, .8, 3.7), 90, kelvin(3900), 2.6, (1.6, .8, 0), name='room', grp='house', glossy=False); hero_light((2.55, -.5, 0), 0., 62, 3700, 34, (.5, .68, 1.), side=-1)
    S.figob = stand_in(S, (2.55, -.5, 0), pi/2-.30, show=show); occ_box(S, (.33, 3.75, 0), (2.03, 4.2, 2.05)); return S
def lid(L, Y0, Y1):
    """keep the first two rows of ceiling tiles over the boards"""
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or not o.name.startswith(('V_act', 'V_tbar', 'V_void', 'V_trof', 'V_tube')): continue
        me = o.data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 2.6 and v.co.x > L], context='VERTS'); bm.to_mesh(me); bm.free()
EV = .7
START = dict(d=3.1, vfov=37., el=1.5)
