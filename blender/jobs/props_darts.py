"""Dart product shots. usage: props_darts.py [part/parts | id,id] ; PREV=1 for a small preview. Writes darts/<id>.webp (900x500) and darts/<id>_set.webp (1000x750)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'props'))
from dartlib import *
from dartspecs import SPECS
def single(i, sp):
    reset(900, 500, 192, look='AgX - Medium High Contrast', exposure=.15); e, obs = dart(sp); M, x, v, u = frame(27, sp.get('dl', 42), sp.get('roll', 24)); e.matrix_world = M; studio(x, v, u)
    camera((0, -27, 0), (0, 0, 0), 90, fstop=11, focus=(x * -2.5)); bs_ = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('sb')]; fit(bs_, (.96, .95)); render(f'{OUT}/darts/{i}.webp', 45)
def trio(i, sp):
    reset(1000, 750, 192, look='AgX - Medium High Contrast', exposure=.15); e, obs = dart(sp); piv = -8.6
    for k, (al, dy, rl) in enumerate(((16, -2.2, 24), (33, 0, 21), (50, 2.2, 27))):
        E = e if k == 0 else copy_dart(obs)[0]; M, x, v, u = frame(al, 30, sp.get('roll', 24) + rl - 24); P = Vector((-6, 0, -5)); E.matrix_world = Matrix.Translation(P + Vector((0, dy, 0)) - x * piv) @ M
    M, x, v, u = frame(33, 30, 0); studio(x, v, u, 1.0, 80)
    camera((0, -52, 0), (0, 0, 0), 90, fstop=16, focus=(-1, 0, 0)); bs_ = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('sb')]; fit(bs_, (.96, .95)); render(f'{OUT}/darts/{i}_set.webp', 70)
if __name__ == '__main__':
    ids = list(SPECS); a = sys.argv[1] if len(sys.argv) > 1 else ''; what = sys.argv[2] if len(sys.argv) > 2 else 'both'
    if '/' in a: n, m = map(int, a.split('/')); ids = ids[n::m]
    elif a: ids = a.split(',')
    for i in ids:
        if what in ('both', 'one'): single(i, SPECS[i])
        if what in ('both', 'set'): trio(i, SPECS[i])
