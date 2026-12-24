# python3 tools/anim/shot.py strip|mp4 <figs> out [json: aspect, hid, W, frames, slow] : films tools/anim/shot.js
import sys, os, json, subprocess, tempfile, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import view as v
from PIL import Image
def run(k, asp=1.14, hid=0, mood=''):
    f = tempfile.mktemp(); r = subprocess.run(['node', v.R0 + '/tools/anim/shot.js', k, f, str(asp), str(hid), mood], capture_output=True, text=True); assert r.returncode == 0, r.stderr[-2000:]; m = json.loads(r.stdout.strip().split('\n')[-1]); d = np.fromfile(f, 'f4').reshape(m['n'], -1); os.remove(f); v.NAMES['n'] = m['names']; return m, d[:, :m['bones'] * 7].reshape(m['n'], m['bones'], 7), d[:, m['bones'] * 7:].reshape(m['n'], 3, 7)
def draw(k, m, d, q, i, W, H, face=None):
    c = m['cams'][i]; e, f = np.array(c[:3]), np.array(c[3:6]); at = e + f * 3; dist = 3; yaw = np.degrees(np.arctan2(-f[0], -f[2])); return v.frame([k], d[i][None], [tuple(m['root'])], [m['rest']], W, H, yaw, pitch=np.degrees(np.arcsin(-f[1])), at=tuple(at), dist=dist, fov=c[6], darts=q[i][None])
if __name__ == '__main__':
    mode, figs, out = sys.argv[1], sys.argv[2].split(','), sys.argv[3]; o = dict(aspect=1.14, hid=0, W=300, mood=''); o.update(json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}); W = o['W']; H = int(W / o['aspect']) // 2 * 2; R = {k: run(k, o['aspect'], o['hid'], o['mood']) for k in figs}
    if mode == 'strip':
        rows = []
        for k in figs:
            m, d, q = R[k]; ph = [x[0] for x in m['info']]; r = ph.index('throw'); fr = o.get('frames') or [20, r - 26, r - 12, r - 1, r + 3, r + 5, r + 9, r + 22, r + 44, r + 72, r + 88]; rows.append(np.concatenate([v.label(draw(k, m, d, q, i, W, H), f'{k} {ph[i]} {i}') for i in fr], 1))
        Image.fromarray(np.concatenate(rows, 0)).save(out, quality=90)
    else:
        n = min(R[k][0]['n'] for k in figs); sl = o.get('slow', 1); rng = o.get('range') or [0, n]; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W * len(figs)}x{H}', '-r', str(60 / sl), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        for i in range(rng[0], min(n, rng[1])): p.stdin.write(np.concatenate([v.label(draw(k, *R[k], i, W, H), k) for k in figs], 1).tobytes())
        p.stdin.close(); p.wait()
