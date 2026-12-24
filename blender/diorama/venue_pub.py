"""Kauri Arms: the board wall behind, the bar down the right hand side, seen through the missing walls."""
from core import *
import room_pub as R
LID = 1.25
def build(show=False):
    P0, F0 = R.pendant, R.people; R.pendant = lambda W, x, y, *a, **k: P0(W, x, y, *a, **k) if y > 1.2 else None; R.people = lambda v: None
    b0 = World.beam          # the roof is off: keep the tie over the bar and stubs, so the lamps have something to hang from
    def beam(s, m, size, loc, rot=(0, 0, 0), wob=.008, r=.014):
        if m == 'wd_beam' and loc[2] > 2.3 and loc[1] < 1.2 and loc[0] > 1.: return
        return b0(s, m, size, loc, rot, wob, r)
    World.beam = beam; bx0 = World.box
    def box(s, m, size, loc, *a, **k):       # a strip of ceiling stays over the board wall, like a cut-away model
        if m == 'wd_ceil': size, loc = (LID, size[1], .02), (LID/2, loc[1], loc[2])
        return bx0(s, m, size, loc, *a, **k)
    World.box = box; R.build('dio'); World.beam = b0; World.box = bx0
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT' and o.name.split('.')[0] in ('room', 'wine', 'wins'): bpy.data.objects.remove(o)
    X1, Y0, Y1, ZT = 4.30, -2.15, 3.60, 2.72; raw = MATS[K.wood('dio_raw', '#8a5f34', '#c39458', '#e0b981', rough=(.5, .7), coat=0., wear=0., dirt=.1)]
    cut((-.03, Y0, -.06), (X1, Y1+1.4, ZT+.02), raw=raw); tag_house()
    S = Set((0., Y0, X1, Y1), 0., '+x'); W = shell(S, [dict(side='back', a=-S.W/2, b=S.W/2+.15, z1=ZT), dict(side='right', a=-S.D/2, b=S.D/2, z1=ZT, holes=[(S.loc((1.0, Y1, 0)).y, 1.56, .80, .94)])]); plinth(S, W)
    ply('ply_lid', axis=2, t=.13, n=5); W.box('ply_lid', (S.W+.15, LID+.15, .13), (.075, S.D/2-LID/2+.075, ZT+.02+.067), r=.006); W.build()
    # one more table under the frames, so the left side has a story
    W = World(5); R.table(W, .85, -1.55, .3, r=.34); K.candle = None; R.candle(W, .80, -1.50, .75); K.coaster(W, 1.0, -1.66, .75); K.pint(W, 1.0, -1.66, .753, .7, 'beer_ale'); K.coaster(W, .72, -1.72, .75); K.pint(W, .72, -1.72, .753, .3, 'beer_lager'); R.pub_chair(W, 1.42, -1.72, pi/2+.35); R.pub_chair(W, .55, -1.02, .5); W.build(); tag_new('house')
    up = dict(A=dict(L=(.75, .2, .55), R=(.75, .2, .55)), F=dict(L=(.1, .1, .98), R=(.1, .1, .98))); one = dict(A=dict(R=(.7, .25, .6)), F=dict(R=(.1, .15, .97)))
    f = lambda k, x, y, yaw, **q: K.figure(k, (x, y, 0), yaw, **q); BY = R.BARY
    f('ttane', 2.72, BY-.42, .25, pose='stool', seat=.74, look=-.2, arms=up); f('tgraham', 3.35, 2.72, -.1, look=-.1, arms=one); f('tshazza', 1.42, .72, .55, height=1.62, arms=up, look=-.1); f('tpita', .62, -.98, 1.0, height=1.72, arms=one); tag_new('house')
    # his light: the oche lamp and a cool edge from the street side, both hidden
    fx = V3((2.55, -.5, 1.3)); K.light('AREA', (3.7, -1.5, 3.1), 60, kelvin(3100), .5, fx, name='key', grp='house'); K.light('AREA', (1.2, -1.7, 2.6), 34, (.45, .65, 1.), .5, fx, name='rim', grp='house'); K.light('AREA', (2.4, .9, 3.6), 60, kelvin(3000), 2.2, (2.2, .4, 0), name='room', grp='house', glossy=False)
    S.figob = stand_in(S, (2.55, -.5, 0), pi/2-.30, show=show); S.occ.append(list(S.loc((1.62, 1.75, 0)))[:2]+[0]+[0]*3)
    a, b = S.loc((1.60, 1.60, 0)), S.loc((4.30, 2.20, 1.06)); S.occ[-1] = [min(a.x, b.x), min(a.y, b.y), 0, max(a.x, b.x), max(a.y, b.y), 1.06]
    return S
def tag_new(g):
    for o in bpy.data.objects:
        if o.type in ('MESH', 'LIGHT') and o.lightgroup not in GR: o.lightgroup = g
EV = .75
END = dict(tgt=[0., .1, 1.65], az=18., el=17., d=26.)
START = dict(d=3.2, vfov=36., el=1.5, tgt=None)
