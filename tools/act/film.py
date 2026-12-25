# film.py <seq> <fig,fig,..> <out.mp4> [w h scale fps foe]: one directed moment on several bodies side by side
import sys, os, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import draw
n, figs, out = sys.argv[1], sys.argv[2].split(','), sys.argv[3]; a = sys.argv[4:]; W, H, sc, fps = int(a[0]) if a else 390, int(a[1]) if len(a) > 1 else 300, float(a[2]) if len(a) > 2 else 1.5, int(a[3]) if len(a) > 3 else 60; foe = a[4] if len(a) > 4 else None
S = []; tmp = os.environ.get('TMPD', '/tmp/acting/o')
for f in figs:
    p = f'{tmp}/f_{n}_{f}'; subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bake.js'), n, f + (',' + foe if foe else ''), p, str(W), str(H), str(fps)], check=True); S.append(draw.Shot(p, W, H, sc))
w = S[0].W // 2 * 2; h = S[0].H // 2 * 2; os.makedirs(os.path.dirname(out), exist_ok=True)
p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w * len(S)}x{h}', '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '19', '-preset', 'medium', '-movflags', '+faststart', out + '.part.mp4'], stdin=subprocess.PIPE)
for i in range(S[0].h['n']): p.stdin.write(np.hstack([draw.finish(s.frame(i), i)[:h, :w] for s in S]).tobytes())
p.stdin.close()
if p.wait(): sys.exit('ffmpeg failed')
os.replace(out + '.part.mp4', out)   # only a finished film ever has the real name
for f in figs:
    for e in ('.bin', '.json'): os.remove(f'{tmp}/f_{n}_{f}{e}')
print(out, os.path.getsize(out) // 1024, 'KB')
