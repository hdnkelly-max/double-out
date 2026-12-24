"""Regional Opens: a school hall with a stage at the end, four boards on stands, bunting bulbs and a sausage sizzle budget."""
from core import *
sys.path.insert(0, os.path.join(HERE, 'kit', 'b')); import venues_b as B, venues_b_opens as D
def build(show=False):
    D.build(False, 2600); drop('roof', 'wallL', 'wallR', 'back', 'wallclutter', 'hatch', 'truss', 'batten', 'house', 'crowdlight', 'stageflash', 'festoon', 'kitchen', 'cable', 'pt')
    XW, Y0, Y1, ZT = 3.12, 2.95, 10.45, 4.95; raw = wood_raw(); bpy.context.view_layer.update()
    for o in list(bpy.data.objects):      # everyone on the floor goes; our own cheer him
        c = o.matrix_world.translation
        if o.type == 'MESH' and len(o.data.vertices) > 1500 and .0 <= c.z < .05 and c.y < 7.2 and max(o.dimensions) < 2.3: bpy.data.objects.remove(o)
        elif o.type == 'LIGHT' and o.name.split('.')[0] in ('key', 'rim', 'fill', 'bounceL', 'bounceR'): bpy.data.objects.remove(o)
    cut((-XW, Y0, -.06), (XW, Y1, 5.5), raw=raw, lights=('spot',)); tag_house()
    S = Set((-XW, Y0, XW, Y1), 0., '-y'); W = shell(S, [dict(side='back', a=-S.W/2, b=S.W/2, z1=ZT)]); plinth(S, W)
    K.simple('sm_post', '#d8d2c2', .45, var=.2); K.simple('flex', '#1a1512', .8); K.emit('fest', kelvin(2700), 26., 24.)
    for sx in (-1, 1): W.box('sm_post', (.16, .16, 4.6), (sx*(S.W/2-.10), -.25, 2.3), r=.012, seg=3)
    for y0, y1, z0, z1, n in ((-.25, -.25, 4.45, 4.45, 13), (-.25, S.D/2-.75, 4.45, 4.7, 9)):      # bulbs from post to post, and back to the stage
        for sx in ((0,) if y0 == y1 else (-1, 1)):
            a = V3((-S.W/2+.1, y0, z0)) if not sx else V3((sx*(S.W/2-.1), y0, z0)); b = V3((S.W/2-.1, y1, z1)) if not sx else V3((sx*1.2, y1, z1)); P = [a.lerp(b, i/n)-V3((0, 0, .55*(1-(2*i/n-1)**2))) for i in range(n+1)]; W.tube('flex', [p[:] for p in P], .006, 6)
            for p in P[1:-1]: W.lathe('flex', [(.012, .0), (.014, -.035), (0, -.035)][::-1], tuple(p), seg=10); W.lathe('fest', [(0, -.095), (.018, -.088), (.026, -.068), (.016, -.04), (.010, -.032)], tuple(p), seg=14)
    W.build(); K.light('AREA', S.p(0, -.6, 4.1), 150, kelvin(3100), S.W*.8, S.p(0, .3, 0), size_y=2., name='room', grp='house', glossy=False)
    f = lambda k, x, y, yaw, z=0., **q: K.figure(k, (x, y, z), yaw, **q)
    f('tgraham', -2.45, 5.0, 2.3, arms=UP); f('tpriya', -1.85, 6.15, 1.2, height=1.6, arms=ONE); f('ttane', 2.45, 5.35, -1.4, arms=UP); f('tshazza', 2.55, 3.9, -2.2, height=1.6, arms=ONE); f('tcody', -2.5, 3.8, 2.4, height=1.7, arms=ONE); tag_new()
    P = (.78-.35, D.OCHE-.55, 0); hero_light(P, -pi/2, 80, 3900, 55, (.5, .68, 1.), side=1); S.figob = stand_in(S, P, .10, show=show); occ_box(S, (-XW, D.YS, 0), (XW, Y1, 1.)); [occ_box(S, (x-.36, D.YB-.05, 0), (x+.36, D.YB+.2, 2.3)) for x in D.BX if abs(x) < 3]; return S
EV = .75
START = dict(d=3.2, vfov=36., el=2., az=9.)
