#!/usr/bin/env python3
"""Director's house exteriors (dir-s4-art s4/house/exterior) -> the game's files. usage: python3 tools/house/ext_build.py <exterior dir>
Pre-renders with Director's own compositor (tools/ext.py), so the page only places pictures, the same way as the inside damage:
  - base: the stage's bare plate (repaired, nothing customised; the shack's with Director's weathered roof)
  - one layer per repair job: the run-down plate through that job's feathered region (drawn while the job is open; exactly ext.render's
    blend, since render starts from the bare plate and blends the run-down in per open job)
  - one layer per customise option (house colour and path finish through Director's masks and albedo maths; door, lights, porch, garden,
    feature, fence + gate, letterbox with their contact and cast shadows), each on its own transparent canvas, cropped to its box
Writes tools/town/src/art/home/slots/ext/ + house_ext.json (tools/town/build.py ships them to s3/town/art/home/slots/)."""
import json, os, sys, shutil, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = os.path.abspath(sys.argv[1])
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'town', 'src', 'art', 'home', 'slots'))
sys.path.insert(0, os.path.join(SRC, 'tools')); os.chdir(SRC)
import ext as X   # Director's reference compositor
def spr(name, h=None, w=None):   # the library ships as webp
    s = Image.open('lib/' + name + '.webp').convert('RGBA')
    if h: s = s.resize((max(1, int(s.width * h / s.height)), int(h)), Image.LANCZOS)
    if w: s = s.resize((int(w), max(1, int(s.height * w / s.width))), Image.LANCZOS)
    return s
X.spr = spr
W, H = X.W, X.H
D = os.path.join(OUT, 'ext'); shutil.rmtree(D, ignore_errors=True); os.makedirs(D)

def save(im, name, box=True):
    if box:
        bb = im.getbbox()
        if not bb: return None
        bb = (max(0, bb[0] - 1), max(0, bb[1] - 1), min(W, bb[2] + 1), min(H, bb[3] + 1)); im = im.crop(bb)
    im.save(os.path.join(D, name), quality=86, method=6)
    r = {'file': 'ext/' + name}
    if box: r['box'] = [round(bb[0] / W, 5), round(bb[1] / H, 5), round(bb[2] / W, 5), round(bb[3] / H, 5)]
    return r

def rgba(arr, alpha):
    return Image.fromarray(np.dstack([np.clip(arr, 0, 255), np.clip(alpha * 255, 0, 255)]).astype('uint8'), 'RGBA')

out = {'w': W, 'h': H, 'stages': {}}
for f in sorted(glob.glob('exterior_stage*.json')):
    S = json.load(open(f)); n = S['stage']; name = S['name']; sl = S['slots']
    R = X.load(S['plates']['rundown']); B = X.load(S['plates']['bare'])
    if S.get('weather_roof'):
        m = X.feather_mask(dict(poly=S['weather_poly']) if S.get('weather_poly') else dict(rects=[S['weather_roof']]), 4); B = B * (1 - m) + X.weather_roof(B.copy(), S['weather_roof']) * m
    st = {'name': name, 'base': save(Image.fromarray(B.clip(0, 255).astype('uint8')), f'{name}_base.webp', box=False)['file'], 'jobs': [], 'opts': {},
          'unlock': S.get('unlock', {}), 'defaults': S.get('defaults', {}), 'options': S.get('options', {})}
    for j in S['jobs']:
        e = save(rgba(R, X.feather_mask(j)[..., 0]), f'{name}_{j["id"]}.webp'); e.update(id=j['id'], label=j.get('label')); st['jobs'].append(e)
    def canvas(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
    O = S.get('options', {}); P = S.get('paints', X.PAINTS); PF = S.get('path_finishes', X.PATHS)
    hm, ref = X.house_mask(B, sl['colour']['region'], S.get('mask_exclude') or S.get('exclude')); alb = np.array(S['albedo']['house'] or ref, float)
    for c in O.get('colour', []):
        col = np.array(P[c], float)[None, None] * (B / np.maximum(alb, 1)); st['opts'][f'colour/{c}'] = save(rgba(col, hm[..., 0]), f'{name}_colour_{c}.webp')
    pm = X.feather_mask(dict(poly=sl['path']['poly']), 2)
    for c in O.get('path', []):
        if not PF.get(c): continue
        col = np.array(PF[c], float)[None, None] * (B / np.array(S['albedo']['path'], float)); st['opts'][f'path/{c}'] = save(rgba(col, pm[..., 0]), f'{name}_path_{c}.webp')
    for c in O.get('door', []):
        img = canvas(); x0, y0, x1, y1 = [v * s for v, s in zip(sl['door']['rect'], (W, H, W, H))]
        img.alpha_composite(spr(c).resize((int(x1 - x0), int(y1 - y0)), Image.LANCZOS), (int(x0), int(y0))); st['opts'][f'door/{c}'] = save(img, f'{name}_door_{c}.webp')
    for c in O.get('lights', []):
        img = canvas()
        if c in ('lt_lantern', 'lt_brass'):
            L = sl['lights']; s = spr(c + '_one', h=L['h'] * H)
            for k, x in enumerate(L['xs']):
                t = s if k == 0 else s.transpose(Image.FLIP_LEFT_RIGHT); glow = canvas()
                ImageDraw.Draw(glow).ellipse([x * W - 40, L['y'] * H - 40, x * W + 40, L['y'] * H + 40], fill=(255, 190, 110, 70)); img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(18)))
                img.alpha_composite(t, (int(x * W - t.width / 2), int(L['y'] * H - t.height / 2)))
        elif c == 'lt_festoon':
            fz = sl['festoon']; s = spr(c).resize((int((fz['x1'] - fz['x0']) * W), int(fz['h'] * H)), Image.LANCZOS); img.alpha_composite(s, (int(fz['x0'] * W), int(fz['y'] * H)))
        elif c == 'lt_solar':
            s = spr('lt_solar', h=.055 * H)
            for x, fy in ((.375, .725), (.552, .725)): img.alpha_composite(s, (int(x * W - s.width / 2), int(fy * H - s.height)))
        st['opts'][f'lights/{c}'] = save(img, f'{name}_lights_{c}.webp')
    for c in O.get('porch', []):
        img = canvas(); p = sl['porch']; s = spr(c, h=dict(porch_wicker=.155, porch_bench=.15, porch_sofa=.175, porch_deck=.16).get(c, .16) * H)
        X.contact(img, p['x'] * W, p['feet'] * H, s.width * .95, .6); X.contact(img, p['x'] * W, p['feet'] * H - 2, s.width * .7, .35)
        px, py = int(p['x'] * W - s.width / 2), int(p['feet'] * H - s.height); sh = canvas(); sil = Image.new('RGBA', s.size, (18, 14, 10, 0)); sil.putalpha(s.split()[3].point(lambda v: int(v * .42)))
        sh.alpha_composite(sil, (px + 10, py - 6)); img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7))); img.alpha_composite(s, (px, py)); st['opts'][f'porch/{c}'] = save(img, f'{name}_porch_{c}.webp')
    for c in O.get('garden', []):
        img = canvas()
        for g in sl['garden']:
            s = spr(c).resize((int((g['x1'] - g['x0']) * W), int(g['h'] * H)), Image.LANCZOS); s2 = s.transpose(Image.FLIP_LEFT_RIGHT).resize((int(s.width * .9), int(s.height * .88)), Image.LANCZOS)
            img.alpha_composite(s2, (int(g['x0'] * W + s.width * .06), int(g['bottom'] * H - s2.height - 4))); img.alpha_composite(s, (int(g['x0'] * W), int(g['bottom'] * H - s.height)))
        st['opts'][f'garden/{c}'] = save(img, f'{name}_garden_{c}.webp')
    for c in O.get('feature', []):
        img = canvas(); fz = dict(sl['feature']); fz['x'] = sl.get('feature_x', {}).get(c, fz['x']); fh = dict(ft_flag=.42, ft_sign=.15, ft_bunting=.13, ft_lamp=.28).get(c, .2)
        s = spr(c, h=fh * H); X.contact(img, fz['x'] * W, fz['feet'] * H, max(s.width * .6, 40), .5); img.alpha_composite(s, (int(fz['x'] * W - s.width / 2), int(fz['feet'] * H - s.height)))
        st['opts'][f'feature/{c}'] = save(img, f'{name}_feature_{c}.webp')
    for c in O.get('fence', []):
        img = canvas(); fz = sl['fence']; bot = fz['bottom'] * H; top = bot - dict(picket=.19, slat=.17, brick=.15, alu=.165, rail=.15, wire=.13)[c] * H
        gs = X.warm(spr('gate_' + c)); gw = max(gs.width * (bot - top) / gs.height, .17 * W); cx = fz['gate_cx'] * W; g0, g1 = cx - gw / 2, cx + gw / 2
        sh = canvas(); ImageDraw.Draw(sh).rectangle([0, bot - 6, W, bot + 4], fill=(20, 14, 8, 90)); img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
        img.alpha_composite(X.fence_strip(c, 0, g0 + 4, top, bot), (0, int(top))); img.alpha_composite(X.fence_strip(c, 0, W - g1 + 4, top, bot), (int(g1 - 4), int(top)))
        img.alpha_composite(gs.resize((int(g1 - g0), int(bot - top)), Image.LANCZOS), (int(g0), int(top))); st['opts'][f'fence/{c}'] = save(img, f'{name}_fence_{c}.webp')
    for c in O.get('letterbox', []):
        img = canvas(); l = sl['letterbox']; s = spr(c, h=l['h'] * H); X.contact(img, l['x'] * W, l['feet'] * H, s.width * 1.1, .5)
        img.alpha_composite(s, (int(l['x'] * W - s.width / 2), int(l['feet'] * H - s.height))); st['opts'][f'letterbox/{c}'] = save(img, f'{name}_letterbox_{c}.webp')
    out['stages'][name] = st
    print(name, 'jobs', len(st['jobs']), 'options', len(st['opts']))
out['order'] = ['colour', 'path', 'door', 'lights', 'porch', 'garden', 'feature', 'fence', 'letterbox']   # Director's draw order
out['_built'] = 'tools/house/ext_build.py from Director dir-s4-art s4/house/exterior (do not edit by hand)'
json.dump(out, open(os.path.join(OUT, 'house_ext.json'), 'w'), separators=(',', ':'))
