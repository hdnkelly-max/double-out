# lid against cheek, in the game's own stills:  python3 tools/act/lid_check.py <dir with cast_points.json, cast.json and stills>   pass: every colour channel within 8% once overall brightness is set aside, and brightness within 15%
import sys, json, os, numpy as np; from PIL import Image
d = sys.argv[1]; P = json.load(open(d + '/cast_points.json')); F = {l: f for f, l in json.load(open([d + '/' + f for f in os.listdir(d) if f.startswith('cast') and f.endswith('.json') and 'points' not in f][0]))['frames']}; bad = 0
for r in P:
    im = np.asarray(Image.open(os.path.join(d, F[r['lab']])).convert('RGB')).astype(float); k = im.shape[1] / 390
    for i, e in enumerate(r['eyes']):
        g = lambda q: im[int(q[1] * k) - 5:int(q[1] * k) + 6, int(q[0] * k) - 8:int(q[0] * k) + 9].reshape(-1, 3).mean(0); a, b = g(e['lid']), g(e['cheek']); q = a / np.maximum(b, 1); hue = q / q.mean() - 1; ok = np.abs(hue).max() < .08 and abs(q.mean() - 1) < .15; bad += not ok; print('ok  ' if ok else 'FAIL', r['lab'], 'eye', i, 'lid', a.round().astype(int), 'cheek', b.round().astype(int), 'per channel %', ((q - 1) * 100).round(1), 'hue off %', (hue * 100).round(1))
sys.exit(1 if bad else 0)
