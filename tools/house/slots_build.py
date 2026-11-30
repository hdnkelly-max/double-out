#!/usr/bin/env python3
"""Director's house slot kit (dir-s4-art s4/house/slots) -> the game's files. usage: python3 tools/house/slots_build.py <slots dir>
Copies bare plates, paint masks and library sprites into tools/town/src/art/home/slots/ (tools/town/build.py ships them to
s3/town/art/home/slots/) and writes one manifest, house_slots.json: Director's slots.json (stages, anchors, z, shadows, grade, paints,
defaults) + library.json, with each sprite's pixel size and, for surrounds, the board disc (centre and radius as fractions of the
sprite) that tools/compose.py finds at run time, so the page can place them with the same maths and no image analysis."""
import json, os, sys, shutil
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'town', 'src', 'art', 'home', 'slots')
OUT = os.path.normpath(OUT)
slots = json.load(open(os.path.join(SRC, 'slots.json'))); lib = json.load(open(os.path.join(SRC, 'library.json')))

def disc_of(im):
    a = np.asarray(im.convert('RGBA')).astype(np.int16); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 200) & (abs(r - g) < 14) & (abs(g - b) < 14) & (r > 35) & (r < 95)
    lab, n = ndimage.label(m)
    if not n: return None
    sz = ndimage.sum(m, lab, range(1, n + 1)); i = int(np.argmax(sz)) + 1; ys, xs = np.nonzero(lab == i)
    cx, cy, rr = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + ys.max() - ys.min()) / 4
    return [round(cx / im.width, 5), round(cy / im.height, 5), round(rr / im.width, 5)]

if os.path.isdir(OUT): shutil.rmtree(OUT)
for d in ('bare', 'paint', 'lib', 'lib/prints'): os.makedirs(os.path.join(OUT, d))
for st in slots['stages']:
    shutil.copy2(os.path.join(SRC, st['bare']), os.path.join(OUT, st['bare']))
    # the paint mask as an 8-bit webp (lossless): the page reads its pixels on a canvas
    Image.open(os.path.join(SRC, st['paint_mask'])).convert('L').save(os.path.join(OUT, st['paint_mask'].replace('.png', '.webp')), lossless=True)
    st['paint_mask'] = st['paint_mask'].replace('.png', '.webp')
for k, v in lib.items():
    p = os.path.join(SRC, v['file']); im = Image.open(p); shutil.copy2(p, os.path.join(OUT, v['file']))
    v['size'] = [im.width, im.height]
    if v['slot'] == 'surround': v['disc'] = disc_of(im)
# the starter prints for empty card frames (slots['prints'], paths under lib/): copied and sized like the library sprites
prints = []
for f in slots.get('prints', []):
    p = os.path.join(SRC, 'lib', f); im = Image.open(p); shutil.copy2(p, os.path.join(OUT, 'lib', f)); prints.append({'file': 'lib/' + f, 'size': [im.width, im.height]})
doc = dict(slots); doc['lib'] = lib; doc['prints'] = prints
# ---------- move-in damage (Director H1, s4/house/slots/DAMAGE.md + damage_jobs.json; reference code tools/plates.py + tools/damage.py) ----------
# Pre-rendered here so the page only places pictures: every sprite job becomes ONE transparent layer (sprites, flips, rotation, the board
# drop shadow, floor contact shadows, peel patches tone-matched to the wall under them with their damp halo), cropped to its box. Plate jobs
# swap a band of the finished plate in at run time. The shack's roof leak is the run-down plate minus the no-leak plate, two ways: as it
# is (walls still iron) and over new lining (stain + bucket + Director's drip line and damp streak).
from PIL import ImageDraw, ImageFilter
def _director_damage():
    """Director's tools/damage.py runs against its studio layout (../c109, ../s4a): build that layout in a temp folder from this checkout"""
    import tempfile, importlib, glob as G
    R = tempfile.mkdtemp(prefix='dmg_'); c109 = os.path.join(R, 'c109'); os.makedirs(os.path.join(c109, 'dmg')); s4a = os.path.join(R, 's4a', 's4', 'house', 'slots'); os.makedirs(os.path.join(s4a, 'paint'))
    shutil.copy2(os.path.join(SRC, 'tools', 'compose.py'), c109); shutil.copy2(os.path.join(SRC, 'library.json'), c109); shutil.copy2(os.path.join(SRC, 'slots.json'), s4a)
    for f in G.glob(os.path.join(SRC, 'paint', '*')): shutil.copy2(f, os.path.join(s4a, 'paint'))
    for f in G.glob(os.path.join(SRC, 'lib', 'damage', '*.webp')): Image.open(f).save(os.path.join(c109, 'dmg', os.path.basename(f)[:-5] + '.png'))
    os.makedirs(os.path.join(R, 'work')); cwd = os.getcwd(); os.chdir(os.path.join(R, 'work')); sys.path.insert(0, os.path.join(SRC, 'tools'))
    try: import damage as DD; importlib.reload(DD)
    finally: os.chdir(cwd)
    DD.D = os.path.join(c109, 'dmg') + '/'; DD._WORK = os.path.join(R, 'work'); return DD
def _damage():
    dj_p = os.path.join(SRC, 'damage_jobs.json')
    if not os.path.exists(dj_p): return None
    dj = json.load(open(dj_p)); W, H = 1280, 853; os.makedirs(os.path.join(OUT, 'dmg'))
    def save(im, name, box=True):
        if box:
            bb = im.getbbox(); bb = bb and (max(0, bb[0] - 1), max(0, bb[1] - 1), min(W, bb[2] + 1), min(H, bb[3] + 1))
            if not bb: return None
            im = im.crop(bb)
        im.save(os.path.join(OUT, 'dmg', name), quality=88, method=6)
        return {'file': 'dmg/' + name, 'box': [round(bb[0] / W, 5), round(bb[1] / H, 5), round(bb[2] / W, 5), round(bb[3] / H, 5)]} if box else {'file': 'dmg/' + name}
    def contact(lay, cx, by, w, a):
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([cx - w / 2, by - w * .07, cx + w / 2, by + w * .07], fill=(15, 8, 4, int(255 * a)))
        lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(w * .06)))
    def layer(si, job):
        base = Image.open(os.path.join(SRC, slots['stages'][si]['bare'])).convert('RGB').resize((W, H)); lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for it in [job] + job.get('extra', []):
            s = Image.open(os.path.join(SRC, 'lib', 'damage', it['file'] + '.webp')).convert('RGBA'); w = int(it['w'] * W); s = s.resize((w, int(w * s.height / s.width)), Image.LANCZOS)
            if it.get('flip'): s = s.transpose(Image.FLIP_LEFT_RIGHT)
            if it.get('rot'): s = s.rotate(it['rot'], resample=Image.BICUBIC, expand=True)
            a = it.get('a', job.get('a', 'wall')); x = it['x'] * W - s.width / 2
            if a == 'floor': y = it['y'] * H - s.height; contact(lay, it['x'] * W, it['y'] * H, s.width * .55, .55)
            elif a == 'corner_tr': x = it['x'] * W - s.width; y = it['y'] * H
            else: y = it['y'] * H - s.height / 2
            if it['file'].startswith('peel'):
                x0, y0 = int(it['x'] * W - s.width / 2), int(it['y'] * H - s.height / 2); x, y = x0, y0
                under = np.asarray(base.crop((x0, y0, x0 + s.width, y0 + s.height))).astype(float); sa = np.asarray(s).astype(float); L = sa[..., :3].mean(2, keepdims=True) / 255
                rgb = (under.mean((0, 1)) * (.5 + .45 * L)) * .85 + sa[..., :3] * .15; a0 = sa[..., 3].astype('uint8')
                al = np.asarray(Image.fromarray(a0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2.2))).astype(float) * .82
                s = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype('uint8'))
                hal = Image.fromarray(a0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .28))
                lay.alpha_composite(Image.merge('RGBA', (Image.new('L', s.size, 70), Image.new('L', s.size, 52), Image.new('L', s.size, 34), hal)), (x0, y0))
                sh = Image.fromarray(a0).filter(ImageFilter.GaussianBlur(3)).point(lambda v: int(v * .32))
                lay.alpha_composite(Image.merge('RGBA', (Image.new('L', s.size, 25), Image.new('L', s.size, 18), Image.new('L', s.size, 10), sh)), (x0 + 2, y0 + 3))
            if it['file'] == 'boards':
                al = s.split()[3].point(lambda v: int(v * .55))
                sh = Image.merge('RGBA', (Image.new('L', s.size, 15), Image.new('L', s.size, 10), Image.new('L', s.size, 5), al)).filter(ImageFilter.GaussianBlur(5))
                pad = Image.new('RGBA', (W, H), (0, 0, 0, 0)); pad.paste(sh, (int(x + 6), int(y + 9))); lay.alpha_composite(pad)
            pad = Image.new('RGBA', (W, H), (0, 0, 0, 0)); pad.paste(s, (int(x), int(y)), s); lay.alpha_composite(pad)
        return lay
    # stages 2+ and the texture kinds (wallpaper, carpet, scuffs; hang/op/erase/kill_glow/...) are drawn by Director's own tools/damage.py:
    # each job on a copy of the stage's plate, and the layer is every pixel it changed (exact over that plate; those stages have no band swaps)
    DD = _director_damage()
    def dlayer(si, job):
        base = Image.open(os.path.join(SRC, slots['stages'][si]['bare'])).convert('RGBA').resize((W, H)); o = base.copy()
        DD._STAGE[0] = si; cwd = os.getcwd(); os.chdir(DD._WORK)
        try: DD.draw(o, dict(job))
        finally: os.chdir(cwd)
        a = np.asarray(o).astype(np.int16); b = np.asarray(base).astype(np.int16); ch = (np.abs(a[..., :3] - b[..., :3]).max(2) > 1)
        if not ch.any(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
        lay = np.zeros((H, W, 4), np.uint8); lay[..., :3] = a[..., :3]; lay[..., 3] = ch * 255; return Image.fromarray(lay, 'RGBA')
    TEX = ('wallpaper', 'carpet', 'scuffs')
    out = {'plates': {}, 'jobs': {}, 'w': W, 'h': H}
    # the grime layer at full strength (corners and edges), half size: the page scales its opacity by each stage's amount
    rng = np.random.default_rng(7); n = rng.random((H // 8, W // 8)); n = np.asarray(Image.fromarray((n * 255).astype('uint8')).resize((W, H), Image.BICUBIC)).astype(float) / 255
    yy, xx = np.mgrid[0:H, 0:W]; v = np.clip(((xx / W - .5) ** 2 + (yy / H - .45) ** 2) * 2.2, 0, 1); v2 = np.clip(v * 1.6 - .25, 0, 1); al = np.clip((.35 * n * v2 + .75 * v2) * .7, 0, .72)
    g = np.zeros((H, W, 4), np.uint8); g[..., 0], g[..., 1], g[..., 2], g[..., 3] = 58, 44, 30, (al * 255).astype('uint8')
    out['grime'] = save(Image.fromarray(g).resize((W // 2, H // 2), Image.LANCZOS), 'grime.webp', box=False)
    for k, L in dj['jobs'].items():
        si = int(k); out['jobs'][k] = []
        for j in L:
            e = {'id': j['id'], 'label': j.get('label')}
            if j.get('kind') == 'plate': e['kind'] = 'plate'
            elif j.get('kind') == 'grime': e['kind'] = 'grime'; e['a'] = j['a']
            elif si >= 2 or j.get('kind') in TEX: e.update(save(dlayer(si, j), f'{si}_{j["id"]}.webp') or {})
            else: e.update(save(layer(si, j), f'{si}_{j["id"]}.webp') or {})
            if j.get('needs'): e['needs'] = j['needs']
            out['jobs'][k].append(e)
    for k, p in dj['plates'].items():
        si = int(k); e = {'swap': p['swap']}
        fin = Image.open(os.path.join(SRC, p['finished'])).convert('RGB').resize((W, H)); e.update(save(fin, f'{si}_finished.webp', box=False)); e['finished'] = e.pop('file')
        noleak = os.path.join(SRC, 'bare', 'fixed', os.path.basename(slots['stages'][si]['bare']).replace('.webp', '_noleak.webp'))
        if os.path.exists(noleak):   # the base is the no-leak run-down plate; the leak goes on top while the roof job is open
            A = Image.open(noleak).convert('RGB').resize((W, H)); Lk = Image.open(os.path.join(SRC, p['rundown'])).convert('RGB').resize((W, H))
            e['base'] = save(A, f'{si}_base.webp', box=False)['file']
            d = np.abs(np.asarray(Lk).astype(int) - np.asarray(A).astype(int)).max(2); m = (d > 12); m[:, :int(.8 * W)] = False
            ma = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
            op = Lk.convert('RGBA'); op.putalpha(ma); e['leak'] = save(op, f'{si}_leak.webp')
            mk = np.asarray(ma).copy(); mk[int(.11 * H):int(.56 * H)] = 0; ln = Lk.convert('RGBA'); ln.putalpha(Image.fromarray(mk))
            x = int(.8945 * W); dr = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dd = ImageDraw.Draw(dr)
            st = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(st).rectangle([x - 9, int(.11 * H), x + 9, int(.62 * H)], fill=(120, 85, 50, 38)); ln.alpha_composite(st.filter(ImageFilter.GaussianBlur(5)))
            dd.line([(x, int(.09 * H)), (x, int(.60 * H))], fill=(210, 225, 235, 120), width=2)
            for yv in range(int(.13 * H), int(.58 * H), 37): dd.ellipse([x - 2, yv, x + 2, yv + 6], fill=(225, 235, 245, 170))
            ln.alpha_composite(dr.filter(ImageFilter.GaussianBlur(.6))); e['leak_lined'] = save(ln, f'{si}_leak_lined.webp')
        if p.get('paint_mask_after_line'):
            Image.open(os.path.join(SRC, p['paint_mask_after_line'])).convert('L').save(os.path.join(OUT, 'dmg', f'{si}_lining.webp'), lossless=True)
            e['lining'] = f'dmg/{si}_lining.webp'; e['primer'] = p.get('primer_rgb', [236, 228, 214])
        out['plates'][k] = e
    return out
doc['damage'] = _damage()
# room styles (Director H6, styles/styles.json): per stage (1-based) a list of {id, label, plate, paintable}; the plates ship under styles/
_sty_p = os.path.join(SRC, 'styles', 'styles.json')
if os.path.exists(_sty_p):
    sty = json.load(open(_sty_p)); os.makedirs(os.path.join(OUT, 'styles'), exist_ok=True)
    for L in sty.values():
        for x in L:
            if x['plate'].startswith('styles/'): shutil.copy2(os.path.join(SRC, x['plate']), os.path.join(OUT, x['plate']))
            elif not os.path.exists(os.path.join(OUT, x['plate'])):   # a default that's a fixed plate (shipped under dmg/ as <t>_finished) or the stage's bare plate
                os.makedirs(os.path.dirname(os.path.join(OUT, x['plate'])), exist_ok=True); shutil.copy2(os.path.join(SRC, x['plate']), os.path.join(OUT, x['plate']))
    doc['styles'] = sty
doc['_built'] = 'tools/house/slots_build.py from Director dir-s4-art s4/house/slots (do not edit by hand)'
json.dump(doc, open(os.path.join(OUT, 'house_slots.json'), 'w'), separators=(',', ':'))
print('stages', len(slots['stages']), 'lib', len(lib), 'surround discs', {k: v.get('disc') for k, v in lib.items() if v['slot'] == 'surround'})
