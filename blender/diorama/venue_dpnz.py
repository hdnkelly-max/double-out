"""DPNZ: the first real stage. LED walls and red blades, the board tower with its ring light, truss legs, steps, the front row."""
from core import *
sys.path.insert(0, os.path.join(HERE, 'kit', 'b')); import venues_b as B, venues_b_dpnz as D
def build(show=False):
    D.build(False, 2600); drop('house', 'dr', 'ds', 'exit', 'decks', 'rake', 'curtain', 'phones', 'signs', 'crowdlight', 'tone', 'crowdrim', 'spill', 'stand')
    drop(boxes=[(-9, 5.6, 0, 9, 7.9, 9)])      # the pit in front of the steps stays clear
    XW, Y0, Y1, ZT = 3.45, 4.75, 12.98, 6.02; raw = wood_raw()
    cut((-XW, Y0, -.06), (XW, Y1, 7.2), raw=raw, nocap=('beam', 'truss'), lights=('profile', 'uplight', 'setfill', 'trophy'))
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT' and o.name.split('.')[0] in ('key', 'rim', 'fill', 'bounceL', 'bounceR'): bpy.data.objects.remove(o)
    tr = B.MB(); [B.truss(tr, (s*(XW-.2), D.YS+.55, .02), (s*(XW-.2), D.YS+.55, 6.6), B.MATS['alu'], .30, .024) for s in (-1, 1)]; tr.obj('legs'); tag_house()
    S = Set((-XW, Y0, XW, Y1), 0., '-y'); K.simple('blackply', '#0a0a0b', .55, var=.2, bump=.3); W = shell(S, [dict(side='back', a=-S.W/2, b=S.W/2, z1=ZT)]); W.box('blackply', (S.W, .01, ZT-.02), (0, S.D/2-.002, ZT/2), r=.002); plinth(S, W); W.build(); H = D.SH
    f = lambda k, x, y, yaw, z=0., **q: K.figure(k, (x, y, z), yaw, **q)
    for i, (k, x, y, a) in enumerate((('tblair', -2.75, 5.55, 2.7), ('tshazza', -1.95, 5.35, 2.85), ('ttama', 2.05, 5.4, -2.85), ('tpriya', 2.85, 5.65, -2.7), ('tcody', -2.4, 6.45, 2.6), ('tjosh', 2.5, 6.5, -2.6))): f(k, x, y, a, height=1.58+.05*(i % 4), arms=UP if i % 2 else ONE)
    tag_new(); P = (0, D.OCHE-.45, H); hero_light(P, -pi/2, 85, 4500, 80, (1., .06, .06), side=1); K.light('AREA', (0, 6.6, 6.4), 160, kelvin(5200), 3., (0, 10, 1), size_y=1., name='room', grp='house', glossy=False)
    S.figob = stand_in(S, P, .12, show=show); occ_box(S, (-1.25, 12.4, .9), (1.25, 12.98, 4.9)); occ_box(S, (-XW, D.YS, 0), (XW, Y1, H-.01)); return S
EV = .55
START = dict(d=3.3, vfov=36., el=2., az=9.)
