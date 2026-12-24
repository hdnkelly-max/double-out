"""Every TOPS card, one shoot.
  python jobs/cards.py ids=all|<id,id>|<set id> [shard=i/n] [w=750] [samples=320] [sheet=1] [cast=1]
Out: $OUT/cards/<id>.webp (750 x 1050, up to 90 KB), $OUT/cards/t/<id>.webp (300 x 420 thumb), $OUT/cards/d/<id>.webp (nearness in alpha, 150 x 210), $OUT/sheet_<shard>.jpg
Pictures: blender/cards/shots_*.py (one function per card). Camera grade per card: blender/cards/cards.json."""
import os, sys, json, time, traceback, glob, importlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'cards')); os.environ.setdefault('OUT', '/tmp/cards/out'); os.environ.setdefault('SITE', '/tmp/cards/site')
import numpy as np
from PIL import Image, ImageDraw, ImageFont
A = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); W = int(A.get('w', 750)); SP = int(A.get('samples', 320)); OUT = os.environ['OUT']
def rebuilt():
    """the improved figures live on the characters branch until it lands: take them from s4/look/chars here, else from that branch, else the shipped ones"""
    root = os.path.abspath(os.path.join(HERE, '..', '..')); d = os.path.join(root, 's4/look/chars')
    if os.path.exists(os.path.join(d, 'tcody.glb')): return d
    import subprocess
    for ref in ('look-chars', 'look-chars-wip'):
        if subprocess.run(['git', '-C', root, 'fetch', '-q', '--depth=1', 'origin', ref], capture_output=True).returncode: continue
        q = '/tmp/chars_new'; os.makedirs(q, exist_ok=True); r = subprocess.run('git -C "%s" archive FETCH_HEAD s4/look/chars | tar -x -C %s' % (root, q), shell=True)
        if os.path.exists(q + '/s4/look/chars/tcody.glb'): print('figures from', ref, flush=True); return q + '/s4/look/chars'
    return ''
os.environ.setdefault('CHARS', rebuilt())
J = json.load(open(os.path.join(HERE, '..', 'cards', 'cards.json')))
import base as K, people as P, studio as S
import faces_cast
RAR = {c['id']: c['rarity'] for c in J['cards']}; SH = {}; SETS = {c['id']: c['set'] for c in J['cards']}
for f in sorted(glob.glob(os.path.join(HERE, '..', 'cards', 'shots_*.py'))):
    try: m = importlib.import_module(os.path.basename(f)[:-3]); SH.update(m.SHOTS)
    except Exception: traceback.print_exc()

def q_all(A): return A.get('ids', 'all') == 'all' and not A.get('cast')
def sheet(done, name, w=300, cols=6):
    h = round(w * S.AR); rows = -(-len(done) // cols); im = Image.new('RGB', (cols * (w + 6), rows * (h + 26)), (11, 12, 14)); d = ImageDraw.Draw(im); f = ImageFont.truetype(K.FONT('BarlowCondensed-SemiBold.ttf'), 18)
    for i, (c, p) in enumerate(done): x, y = i % cols * (w + 6), i // cols * (h + 26); im.paste(p.resize((w, h), Image.LANCZOS), (x, y)); d.text((x + 4, y + h + 2), c, font=f, fill=(230, 226, 216))
    im.save(os.path.join(OUT, name), quality=86)

def one(cid, fn, conf):
    t = time.time(); S.reset(); K.random.seed(sum(map(ord, cid))); P.CARD.update(id=cid, set=SETS.get(cid, '') if not A.get('cast') else 'regulars'); fn(); A.get('box') and RAR.get(cid) in ('epic', 'legendary') and S.boxfront(RAR[cid]); tb = time.time() - t; a, z = S.render(cid, W, SP, conf); p = Image.fromarray((S.develop(a, cid) * 255 + .5).astype('uint8')); print('CARD', cid, 'build', round(tb), 'render', round(time.time() - t - tb), flush=True); return p, z

if __name__ == '__main__':
    done = []; os.makedirs(os.path.join(OUT, 'cards/t'), exist_ok=True); os.makedirs(os.path.join(OUT, 'cards/d'), exist_ok=True); os.makedirs(os.path.join(OUT, 'cards/r'), exist_ok=True); err = []
    if A.get('cast'):
        import castsheet; L = castsheet.LIST
    else:
        q = A.get('ids', 'all').split(','); L = [(c['id'], SH.get(c['id'])) for c in J['cards'] if q == ['all'] or c['id'] in q or c['set'] in q]
        if 'rewards' in q: L = L + [(k, f) for k, f in SH.items() if k.startswith('wear_')]
    if A.get('back') or q_all(A): L = [('back', SH.get('back'))] + L
    if 'shard' in A: i, n = map(int, A['shard'].split('/')); L = L[i::n]
    conf = {c['id']: c.get('grade', {}) for c in J['cards']}
    for cid, fn in L:
        if fn is None: err.append(cid + ': no shot'); continue
        try: p, z = one(cid, fn, conf.get(cid, {}))
        except Exception: traceback.print_exc(); err.append(cid + ': ' + traceback.format_exc().strip().split('\n')[-1]); continue
        done.append((cid, p))
        if cid.startswith('wear_') and W >= 300: h = p.height; K.webp(p.crop((0, (h - W) // 2, W, (h - W) // 2 + W)).resize((min(W, 360),) * 2, Image.LANCZOS), os.path.join(OUT, 'cards/r', cid + '.webp'), 22, 84); continue
        if not A.get('cast') and W >= 600:
            K.webp(p, os.path.join(OUT, 'cards', cid + '.webp'), 90, 90); K.webp(p.resize((300, 420), Image.LANCZOS), os.path.join(OUT, 'cards/t', cid + '.webp'), 18, 84)
            q = np.asarray(Image.fromarray((S.depth8(z) * 255).astype('uint8')).resize((150, 210), Image.BOX)); Image.fromarray(np.dstack([np.full_like(q, 255)] * 3 + [q]), 'RGBA').save(os.path.join(OUT, 'cards/d', cid + '.webp'), quality=50, method=6, alpha_quality=70)
        elif not A.get('cast') and W >= 300: K.webp(p.resize((300, 420), Image.LANCZOS), os.path.join(OUT, 'cards/t', cid + '.webp'), 18, 86)
        if A.get('sheet', '1') == '1': sheet(done, 'sheet_%s.jpg' % (A.get('tag') or A.get('shard', 'a').replace('/', 'of')), min(W, 300))
    open(os.path.join(OUT, 'errors_%s.txt' % (A.get('tag') or A.get('shard', 'a').replace('/', 'of'))), 'w').write('\n'.join(err)); print('DONE', len(done), 'errors', err, flush=True)
