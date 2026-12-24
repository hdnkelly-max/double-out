"""The whole range in the card studio, for casting: python jobs/cards.py cast=1"""
import os
from people import *
from studio import *
KEYS = sorted(f[:-4] for f in os.listdir(CHD) if f.endswith('.glb'))
def mk(k, i):
    def fn():
        W = K.World(3); K.simple('bk', '#2a2d31', .8); W.box('bk', (6, .1, 5), (0, 1.6, 1)); W.box('bk', (6, 6, .1), (0, 0, -.05)); W.build(); F = Fig(k, 0, 0, 0); F.stance()
        F.arm('R', .16, -.02, .26, elbow=(.8, -.6, -.3), axis=(0, 1, 0), curl=GRIP); F.arm('L', .24, -.42, .1); F.settle(); c = F.chest(); print('CASTINFO', k, 'chest', round(c.z, 3), 'hips', round(F.pos('Hips').z, 3), 'top', round(F.top() * 1.78, 3), 'eyez', round(F.eyez(), 3), 'shoulderhalf', round((F.pos('LeftArm') - c).length, 3), 'arm', round((F.pos('LeftForeArm') - F.pos('LeftArm')).length, 3), round((F.pos('LeftHand') - F.pos('LeftForeArm')).length, 3), 'leg', round(F.leglen(), 3), flush=True)
        rig('pub', (0, 0, 1.3), k=1.); shot((0, 0, 1.0), 2.1, lens=85, f=0)
    return (k, fn)
LIST = [mk(k, i) for i, k in enumerate(KEYS)]
def fit(k, name, kw, fn2):
    def fn():
        W = K.World(3); K.simple('bk', '#2a2d31', .8); W.box('bk', (6, .1, 5), (0, 1.6, 1)); W.box('bk', (6, 6, .1), (0, 0, -.05)); W.build(); F = Fig(k, 0, 0, 0, **kw); F.stance(); fn2(F); F.settle(); rig('pub', (0, 0, 1.3)); shot((0, 0, 1.0), 2.1, lens=85, f=0)
    return (name, fn)
two = lambda F: [F.arm(s, .20, .42, .06, elbow=(1, .1, .1), axis=(-1, 0, .2), curl=FIST) for s in 'LR']
LIST += [fit('tdave', 'closed+floral', dict(eyes='closed', shirt='#12151a', outfit=dict(kind='floral', c2='#c0252c', c3='#2f5a34'), shorts=True), two), fit('tgaz', 'wink+hivis', dict(eyes='wink', shirt='#e2520f', outfit=dict(kind='hivis')), lambda F: F.arm('L', .22, .10, .2, elbow=(1, -.4, 0), curl=POINT)),
    fit('thone', 'panel bolt', dict(shirt='#241238', outfit=dict(kind='panel', c2='#e2232a', c3='#e8b84a', pat='bolt')), two), fit('tbigmal', 'tux', dict(shirt='#0c0c0e', sleeves=True, outfit=dict(kind='tux', c2='#1c1c22')), Fig.fold), fit('tgraham', 'waistcoat', dict(shirt='#111114', sleeves='#d8d6d0', outfit=dict(kind='waistcoat')), two), fit('tmaree', 'knit greyhair', dict(shirt='#8a7a5e', sleeves='#8a7a5e', hair=('#b9b6b0', .9, 1.5), outfit=dict(kind='knit', c2='#3a2a20', c3='#e8dcc0')), Fig.fold)]
