# Exterior compositor (view: outside). Plate states + repair jobs + customise slots.
# Fractions are of the 1296x800 exterior plate.
import json, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1296, 800
HERE = sys.path[0] if __name__ == '__main__' else '.'

STAGE3 = dict(
    view='outside', stage=3, name='villa', albedo=dict(house=(118, 136, 104), path=(205, 180, 160)),
    plates=dict(rundown='villa_rundown.webp', bare='villa_bare.webp', preview='../s4a/s4/house/home_ext_villa.webp'),
    jobs=[
        dict(id='ex_roof',    label='Fix the roof',              rects=[(.12, .15, .81, .345)]),
        dict(id='ex_paint',   label='Repaint the house',         rects=[(.13, .30, .78, .60), (.13, .58, .545, .628), (.39, .595, .535, .665)], minus=[(.555, .345, .71, .53)]),
        dict(id='ex_window',  label='Fix the cracked window',    rects=[(.555, .345, .71, .53)]),
        dict(id='ex_garden',  label='Mow the lawn and weed the beds', rects=[(0, .595, 1, .735)], minus=[(.37, .595, .56, .735), (.13, .58, .545, .628), (.69, .64, .92, .75)]),
        dict(id='ex_path',    label='Relay the path',            poly=[(.395, .655), (.535, .655), (.565, .74), (.37, .74)]),
        dict(id='ex_fence',   label='Fix the fence and letterbox', rects=[(0, .725, 1, .985), (.16, .615, .28, .73)]),
        dict(id='ex_rubbish', label='Clear the rubbish',         rects=[(.69, .64, .92, .75)]),
    ],
    slots=dict(
        colour=dict(region=(.148, .328, .768, .60), base_rgb=None),
        door=dict(rect=(.404, .352, .498, .594)),
        lights=dict(xs=(.389, .513), y=.42, h=.075),
        festoon=dict(x0=.175, x1=.53, y=.39, h=.055),
        porch=dict(x=.27, feet=.62, h=.135),
        garden=[dict(x0=.085, x1=.385, bottom=.672, h=.088), dict(x0=.535, x1=.79, bottom=.666, h=.088)],
        fence=dict(bottom=.958, gate_cx=.466),
        letterbox=dict(x=.30, feet=.975, h=.2),
        feature=dict(x=.64, feet=.80),
        feature_x=dict(ft_flag=.09),
        path=dict(poly=[(.395, .655), (.535, .655), (.585, .96), (.355, .96)]),
    ),
)
PAINTS = dict(heritage_sage=(118, 136, 104), cream=(236, 226, 200), navy=(46, 58, 86), charcoal=(62, 64, 68), terracotta=(176, 92, 62), duck_egg=(158, 184, 180))
PATHS = dict(concrete=None, brick=(168, 86, 62), charcoal=(118, 116, 116), sandstone=(214, 186, 140))

def feather_mask(job, f=10):
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    for r in job.get('rects', []): d.rectangle([r[0] * W, r[1] * H, r[2] * W, r[3] * H], fill=255)
    if 'poly' in job: d.polygon([(x * W, y * H) for x, y in job['poly']], fill=255)
    for pl in job.get('polys', []): d.polygon([(x * W, y * H) for x, y in pl], fill=255)
    for r in job.get('minus', []): d.rectangle([r[0] * W, r[1] * H, r[2] * W, r[3] * H], fill=0)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(f))).astype(float)[..., None] / 255

def load(p, size=(W, H)):
    return np.asarray(Image.open(p).convert('RGB').resize(size)).astype(float)

EXCL = [(.566, .357, .699, .518)]   # window glass only (the door sprite covers its own frame)
def house_mask(bare, region, excl=None):
    """weatherboards: the house body colour inside the region, minus white trim, timber, glass, shadows"""
    p = bare; x0, y0, x1, y1 = [int(v) for v in (region[0] * W, region[1] * H, region[2] * W, region[3] * H)]
    sub = p[y0:y1, x0:x1]; mx = sub.max(2); mn = sub.min(2); sat = (mx - mn) / np.maximum(mx, 1)
    ref = np.median(sub.reshape(-1, 3), 0)
    dist = np.sqrt(((sub - ref) ** 2).sum(2))
    rsat = (ref.max() - ref.min()) / max(ref.max(), 1); L = sub.mean(2); Lr = ref.mean()
    trim = (L > Lr * 1.3) & (sat < rsat * .9)            # white/cream trim, posts, fascia, frames
    wood = (sat > .5) & (sub[..., 0] > sub[..., 1] * 1.45) & (sub[..., 1] > sub[..., 2])   # timber deck, door
    m = np.zeros((H, W), np.uint8); m[y0:y1, x0:x1] = (~trim & ~wood).astype(np.uint8) * 255
    for r in (excl or EXCL): m[int(r[1] * H):int(r[3] * H), int(r[0] * W):int(r[2] * W)] = 0
    m = Image.fromarray(m).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1))
    return np.asarray(m).astype(float)[..., None] / 255, ref

def paint(img, mask, ref, rgb):
    col = np.array(rgb, float)[None, None] * (img / np.maximum(ref, 1))
    # same albedo model as the interior: observed = albedo x light; light = observed / base albedo
    return img * (1 - mask) + np.clip(col, 0, 255) * mask

def spr(name, h=None, w=None):
    s = Image.open('lib/' + name + '.png').convert('RGBA')
    if h: s = s.resize((max(1, int(s.width * h / s.height)), int(h)), Image.LANCZOS)
    if w: s = s.resize((int(w), max(1, int(s.height * w / s.width))), Image.LANCZOS)
    return s

def contact(base, cx, by, w, a=.45):
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(lay).ellipse([cx - w / 2, by - w * .08, cx + w / 2, by + w * .06], fill=(20, 14, 8, int(255 * a)))
    base.alpha_composite(lay.filter(ImageFilter.GaussianBlur(w * .07)))

def warm(im):
    r, g, b, a = im.split(); return Image.merge('RGBA', (r.point(lambda v: int(v * .97)), g.point(lambda v: int(v * .92)), b.point(lambda v: int(v * .82)), a))
def fence_strip(kind, x0, x1, top, bottom):
    """tile the keyed fence section between x0..x1 (plate px), height from top to bottom"""
    f = warm(spr('fence_' + kind)); h = int(bottom - top); f = f.resize((int(f.width * h / f.height), h), Image.LANCZOS)
    # one bay = a third of the section (posts at 0, 1/3, 2/3, 1)
    bay = f.width / 3; tile = f.crop((0, 0, int(bay) + 2, h))
    out = Image.new('RGBA', (int(x1 - x0), h), (0, 0, 0, 0)); x = 0
    while x < out.width: out.alpha_composite(tile, (int(x), 0)); x += bay
    return out

def weather_roof(B, r):
    x0, y0, x1, y1 = [int(v * s) for v, s in zip(r, (W, H, W, H))]
    sub = B[y0:y1, x0:x1]; g = sub.mean(2, keepdims=True); sub = (sub * .55 + g * .45) * np.array([.93, .9, .86])
    rng = np.random.default_rng(3); st = np.zeros(sub.shape[:2])
    for k in range(14): xx = rng.integers(0, sub.shape[1]); st[:, max(0, xx - 3):xx + 3] += rng.uniform(.04, .12)
    sub = sub * (1 - st[..., None]) + np.array([120, 84, 50]) * st[..., None]
    B[y0:y1, x0:x1] = sub; return B
PORCH_AT = dict(po_firepit=dict(x=.67, feet=.80, yard=1))
PATH_TEX = dict(gravel='path_gravel', board='path_board')
def warp_path(out, poly, name, fence_done):
    import cv2
    im = Image.open('lib/' + name + '.png').convert('RGBA'); im = im.crop(im.getbbox()); sp = np.asarray(im).astype(float); h, w = sp.shape[:2]
    row = np.where(sp[6, :, 3] > 128)[0]; a0, a1 = row.min() / w, row.max() / w
    (tlx, tly), (trx, try_), (brx, bry), (blx, bly) = [(x * W, y * H) for x, y in poly]
    k0 = a0 / (a1 - a0); k1 = (1 - a1) / (a1 - a0); tw = trx - tlx
    dst = np.float32([[tlx - k0 * tw, tly], [trx + k1 * tw, try_], [brx, bry], [blx, bly]])
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), dst)
    wp = cv2.warpPerspective(sp, M, (W, H)); a = wp[..., 3:4] / 255
    if not fence_done: a = a * (1 - feather_mask(dict(rects=[(0, .725, 1, .985)]), 6))
    return out * (1 - a) + wp[..., :3] * a
def render(S, fixed, pick):
    P = S['plates']; R = load(P['rundown']); B = load(P['bare'])
    if S.get('weather_roof'):
        m = feather_mask(dict(poly=S.get('weather_poly')) if S.get('weather_poly') else dict(rects=[S['weather_roof']]), 4); B = B * (1 - m) + weather_roof(B.copy(), S['weather_roof']) * m
    out = B.copy()
    for j in S['jobs']:
        if j['id'] not in fixed:
            m = feather_mask(j); out = out * (1 - m) + R * m
    for sh in S.get('shared', []):   # a region two jobs share (the gate over the path): run-down while EITHER is undone
        if any(i not in fixed for i in sh['ids']): m = feather_mask(sh); out = out * (1 - m) + R * m
    if S.get('baked'): return Image.fromarray(out.clip(0, 255).astype('uint8')).convert('RGBA')   # stages 5-7: finished plate has its own fence/porch/door; job swaps only
    sl = S['slots']
    if 'ex_paint' in fixed and pick.get('colour'):
        hm, ref = house_mask(B, sl['colour']['region'], S.get('exclude')); alb = S['albedo']['house'] or ref; out = paint(out, hm, np.array(alb, float), PAINTS[pick['colour']])
    if 'ex_path' in fixed and pick.get('path') and PATHS.get(pick['path']):
        pm = feather_mask(dict(poly=sl['path']['poly']), 2)
        if 'ex_fence' not in fixed: pm = pm * (1 - feather_mask(dict(rects=[(0, .725, 1, .985)]), 6))
        sub = B[int(.66 * H):int(.95 * H), int(.42 * W):int(.52 * W)]; ref = np.median(sub.reshape(-1, 3), 0)
        out = paint(out, pm, np.array(S['albedo']['path'], float), PATHS[pick['path']])
    gj = S.get('garden_job', 'ex_lawn')
    if gj in fixed and pick.get('garden') == 'gd_lawn':   # striped lawn: alternating mown bands on the lawn only
        lm = feather_mask(dict(rects=[(0, .60, 1, .735)], minus=[(.36, .6, .58, .74)] + [(g['x0'], g['bottom'] - g['h'] - .01, g['x1'], g['bottom'] + .01) for g in sl['garden']]), 3)
        xx = np.arange(W)[None, :, None]; yy = np.arange(H)[:, None, None]; band = (((xx - W / 2) * (1 + (.74 * H - yy) / H * .8) / (W * .055)).astype(int) % 2)
        G = np.where(band == 1, np.array([1.065, 1.075, 1.015]), np.array([.925, .945, .925]))   # P2: softer stripes; out = out * (1 - lm) + (out * G) * lm
    if 'ex_path' in fixed and pick.get('path') in PATH_TEX:
        out = warp_path(out, sl['path']['poly'], PATH_TEX[pick['path']], 'ex_fence' in fixed)
    img = Image.fromarray(out.clip(0, 255).astype('uint8')).convert('RGBA')
    if 'ex_paint' in fixed:
        if pick.get('door'):
            x0, y0, x1, y1 = [v * s for v, s in zip(sl['door']['rect'], (W, H, W, H))]
            d = spr(pick['door']).resize((int(x1 - x0), int(y1 - y0)), Image.LANCZOS); img.alpha_composite(d, (int(x0), int(y0)))
        lt = pick.get('lights')
        if lt in ('lt_lantern', 'lt_brass'):
            L = sl['lights']; s = spr(lt + '_one', h=L['h'] * H)
            for k, x in enumerate(L['xs']):
                t = s if k == 0 else s.transpose(Image.FLIP_LEFT_RIGHT)
                glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([x * W - 40, L['y'] * H - 40, x * W + 40, L['y'] * H + 40], fill=(255, 190, 110, 70)); img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(18)))
                img.alpha_composite(t, (int(x * W - t.width / 2), int(L['y'] * H - t.height / 2)))
        elif lt == 'lt_facade':
            f = sl['festoon']; s = spr(lt).resize((int((f['x1'] - f['x0']) * W), int(.032 * H)), Image.LANCZOS); s.putalpha(s.split()[3].point(lambda v: int(v * .68))); img.alpha_composite(s, (int(f['x0'] * W), int((f['y'] - .03) * H)))
        elif lt == 'lt_festoon':
            f = sl['festoon']; s = spr(lt).resize((int((f['x1'] - f['x0']) * W), int(f['h'] * H)), Image.LANCZOS); img.alpha_composite(s, (int(f['x0'] * W), int(f['y'] * H)))
        if pick.get('porch'):
            p = sl['porch']; p = dict(p, **PORCH_AT.get(pick['porch'], {})); s = spr(pick['porch'], h=dict(porch_wicker=.155, porch_bench=.15, porch_sofa=.175, porch_deck=.16, po_chilly=.13, po_bbq=.213, po_firepit=.17).get(pick['porch'], .16) * H); contact(img, p['x'] * W, p['feet'] * H, s.width * .95, .6); contact(img, p['x'] * W, p['feet'] * H - 2, s.width * .7, .35)
            px, py = int(p['x'] * W - s.width / 2), int(p['feet'] * H - s.height)
            sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sil = Image.new('RGBA', s.size, (18, 14, 10, 0)); sil.putalpha(s.split()[3].point(lambda v: int(v * .42)))
            if not p.get('yard'): sh.alpha_composite(sil, (px + 10, py - 6)); img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7)))   # cast onto the weatherboards behind
            img.alpha_composite(s, (px, py))
    if gj in fixed:
        if pick.get('garden') in ('gd_pohutu', 'gd_nikau'):
            s = spr(pick['garden'], h=(.34 if pick['garden'] == 'gd_pohutu' else .3) * H)
            for x, fl in ((.075, 0), (.93, 1)):
                t = s.transpose(Image.FLIP_LEFT_RIGHT) if fl else s; contact(img, x * W, .74 * H, t.width * .85, .55); contact(img, x * W, .742 * H, t.width * .28, .6); img.alpha_composite(t, (int(x * W - t.width / 2), int(.74 * H - t.height)))
        elif pick.get('garden') == 'gd_vege':
            for g in sl['garden']:
                s = spr('gd_vege', h=g['h'] * H * 1.6); n = max(1, round((g['x1'] - g['x0']) * W / s.width)); s = s.resize((int((g['x1'] - g['x0']) * W / n), s.height), Image.LANCZOS)
                for k in range(n): img.alpha_composite(s, (int(g['x0'] * W + k * s.width), int(g['bottom'] * H - s.height)))
        elif pick.get('garden') and pick.get('garden') != 'gd_lawn':
            for g in sl['garden']:
                s = spr(pick['garden']); s = s.resize((int((g['x1'] - g['x0']) * W), int(g['h'] * H)), Image.LANCZOS)
                s2 = s.transpose(Image.FLIP_LEFT_RIGHT).resize((int(s.width * .9), int(s.height * .88)), Image.LANCZOS)
                img.alpha_composite(s2, (int(g['x0'] * W + s.width * .06), int(g['bottom'] * H - s2.height - 4)))
                img.alpha_composite(s, (int(g['x0'] * W), int(g['bottom'] * H - s.height)))
        if pick.get('lights') == 'lt_spots':
            s = spr('lt_spots', h=.1 * H)
            for x in (.12, .80): contact(img, x * W, .735 * H, s.width * .6, .35); img.alpha_composite(s, (int(x * W - s.width / 2), int(.735 * H - s.height)))
        if pick.get('lights') == 'lt_solar':
            s = spr('lt_solar', h=.055 * H)
            for x, fy in ((.375, .725), (.552, .725)): img.alpha_composite(s, (int(x * W - s.width / 2), int(fy * H - s.height)))
        if pick.get('feature') == 'ft_neon':
            s = spr('ft_neon', h=.085 * H); x, y = .30, .40
            gl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(gl).ellipse([x * W - s.width * .7, y * H - s.height * .8, x * W + s.width * .7, y * H + s.height * .8], fill=(255, 150, 90, 70)); img.alpha_composite(gl.filter(ImageFilter.GaussianBlur(16)))
            img.alpha_composite(s, (int(x * W - s.width / 2), int(y * H - s.height / 2)))
        elif pick.get('feature'):
            f = dict(sl['feature']); f['x'] = sl['feature_x'].get(pick['feature'], f['x']); fh = dict(ft_flag=.42, ft_sign=.15, ft_bunting=.13, ft_lamp=.28).get(pick['feature'], .2)
            s = spr(pick['feature'], h=fh * H); contact(img, f['x'] * W, f['feet'] * H, max(s.width * .6, 40), .5)
            img.alpha_composite(s, (int(f['x'] * W - s.width / 2), int(f['feet'] * H - s.height)))
    if 'ex_fence' in fixed:
        fz = sl['fence']; kind = pick.get('fence', 'picket')
        bot = fz['bottom'] * H; top = bot - dict(picket=.19, slat=.17, brick=.15, alu=.165, rail=.15, wire=.13, paling=.2, gates=.17)[kind] * H
        gs = warm(spr('gate_' + kind)); gw = max(gs.width * (bot - top) / gs.height, (.32 if kind == 'gates' else .17) * W); cx = fz['gate_cx'] * W; g0, g1 = cx - gw / 2, cx + gw / 2
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle([0, bot - 6, W, bot + 4], fill=(20, 14, 8, 90)); img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
        img.alpha_composite(fence_strip(kind, 0, g0 + 4, top, bot), (0, int(top)))
        right = fence_strip(kind, 0, W - g1 + 4, top, bot); img.alpha_composite(right, (int(g1 - 4), int(top)))
        gs = gs.resize((int(g1 - g0), int(bot - top)), Image.LANCZOS); img.alpha_composite(gs, (int(g0), int(top)))
        # paling gate: posts, Z-brace and latch are baked into gate_paling (P2: the gate read as more fence)
        if pick.get('letterbox'):
            l = sl['letterbox']; s = spr(pick['letterbox'], h=l['h'] * H); contact(img, l['x'] * W, l['feet'] * H, s.width * 1.1, .5)
            img.alpha_composite(s, (int(l['x'] * W - s.width / 2), int(l['feet'] * H - s.height)))
    return img.convert('RGB')

STAGE1 = dict(
    view='outside', stage=1, name='shack', exclude=[(.565, .36, .68, .5)],
    albedo=dict(house=None, path=(205, 180, 160)),
    plates=dict(rundown='shack_rundown.webp', bare='shack_bare_r2.webp'),   # r2 (Hayden 30 Nov): modest fixed shack, old posts painted, plain tin, no trim
    jobs=[
        dict(id='ex_roof',   label='Fix the roof (tarp off, new iron)', poly=[(.11, .335), (.11, .295), (.20, .15), (.72, .15), (.80, .295), (.80, .335)]),
        dict(id='ex_paint',  label='Patch and paint the weatherboards', rects=[(.135, .30, .76, .60), (.135, .58, .76, .64), (.39, .60, .535, .675)], minus=[(.553, .345, .69, .52)]),
        dict(id='ex_window', label='Fix the window',             rects=[(.553, .345, .69, .52)]),
        dict(id='ex_garden', label='Mow the lawn and dig the beds', rects=[(0, .60, 1, .735)], minus=[(.37, .60, .56, .735), (.135, .58, .76, .64)]),
        dict(id='ex_path',   label='Relay the path',            poly=[(.395, .66), (.535, .66), (.565, .74), (.37, .74)]),
        dict(id='ex_fence',  label='Fix the fence and letterbox', rects=[(0, .725, 1, .985), (.17, .6, .31, .73)]),
    ],
    slots=dict(
        colour=dict(region=(.143, .338, .748, .60)),
        door=dict(rect=(.405, .355, .497, .612)),
        lights=dict(xs=(.389, .513), y=.43, h=.07),
        festoon=dict(x0=.16, x1=.53, y=.335, h=.05),
        porch=dict(x=.26, feet=.638, h=.135),
        garden=[dict(x0=.16, x1=.39, bottom=.678, h=.07), dict(x0=.54, x1=.735, bottom=.678, h=.07)],
        fence=dict(bottom=.958, gate_cx=.466),
        letterbox=dict(x=.30, feet=.975, h=.2),
        feature=dict(x=.64, feet=.80),
        feature_x=dict(ft_flag=.09),
        path=dict(poly=[(.40, .66), (.535, .66), (.585, .96), (.355, .96)]),
    ),
)

import copy as _copy
STAGE2 = _copy.deepcopy(STAGE1); STAGE2.update(stage=2, name='flat', plates=dict(rundown='flat_rundown.webp', bare='flat_bare.webp')); STAGE2.pop('weather_roof', None)
STAGE2['jobs'] = [dict(j) for j in STAGE1['jobs']]
STAGE2['jobs'][0]['label'] = 'Fix the roof'; STAGE2['jobs'][1]['label'] = 'Repaint the house'
STAGE2['jobs'][3] = dict(STAGE2['jobs'][3], minus=STAGE2['jobs'][3]['minus'] + [(.64, .58, .9, .735)])
STAGE2['jobs'].append(dict(id='ex_rubbish', label='Clear the rubbish', rects=[(.64, .58, .9, .735)]))
STAGE4 = _copy.deepcopy(STAGE3); STAGE4.update(stage=4, name='bungalow', albedo=dict(house=None, path=(205, 180, 160)), plates=dict(rundown='bungalow_rundown.webp', bare='bungalow_bare.webp'))
for j in STAGE4['jobs']:
    if j['id'] == 'ex_rubbish': j['rects'] = [(.69, .55, .93, .76)]
    if j['id'] == 'ex_garden': j['minus'] = [(.37, .595, .56, .735), (.13, .58, .545, .628), (.69, .55, .93, .76)]
STAGE4['slots']['door'] = dict(rect=(.413, .360, .487, .603))   # the door only; the plate's side light stays
STAGE4['slots']['lights'] = dict(xs=(.352, .505), y=.42, h=.075)


# ---- v2c: job ids follow Career's table (wip/s4/house-repairs.md, Producer 20:03). One id per Career job; rects merged. ----
def _J(S, i): return [dict(j) for j in S['jobs'] if j['id'] == i][0]
def _merge(id_, label, *parts, minus=()):
    rects, polys, mn = [], [], list(minus)
    for p in parts:
        rects += p.get('rects', []); mn += p.get('minus', [])
        if 'poly' in p: polys.append(p['poly'])
    d = dict(id=id_, label=label, rects=rects, minus=mn)
    if polys: d['polys'] = polys
    return d
_old = {n: _copy.deepcopy(globals()['STAGE%d' % n]) for n in (1, 2, 3, 4)}
S1o, S2o, S3o, S4o = _old[1], _old[2], _old[3], _old[4]
SHACK_RUB = (.15, .45, .40, .625)   # busted couch + chilly bin on the porch
STAGE1['jobs'] = [
    dict(_J(S1o, 'ex_garden'), id='ex_lawn', label='Mow the overgrown lawn'),
    dict(id='ex_rubbish', label='Clear the yard rubbish', rects=[SHACK_RUB]),
    dict(_J(S1o, 'ex_path'), label='Fix the cracked path'),
    dict(_J(S1o, 'ex_fence'), label='Fix the broken fence'),
    dict(_merge('ex_paint', 'Scrape the peeling paint', dict(_J(S1o, 'ex_paint'), minus=[]), _J(S1o, 'ex_window')), minus=[SHACK_RUB]),
    dict(_J(S1o, 'ex_roof'), label='Treat the rusty roof'),
]
STAGE2['garden_job'] = 'ex_rubbish'
STAGE2['jobs'] = [
    _merge('ex_rubbish', 'Clear the bins and junk', _J(S2o, 'ex_rubbish'), dict(_J(S2o, 'ex_garden'), minus=[(.37, .60, .56, .735), (.135, .58, .76, .64)])),
    dict(_J(S2o, 'ex_path'), label='Fix the front steps'),
    dict(_J(S2o, 'ex_fence'), label='Fix the side gate'),
    _merge('ex_paint', 'Scrape and prime the front', dict(_J(S2o, 'ex_paint'), minus=[]), _J(S2o, 'ex_window'), _J(S2o, 'ex_roof')),
]
STAGE3['jobs'] = [
    dict(_J(S3o, 'ex_rubbish'), label='Clear the yard rubbish'),
    dict(_J(S3o, 'ex_garden'), id='ex_lawn', label='Tame the overgrown garden'),
    dict(_J(S3o, 'ex_path'), label='Fix the cracked path'),
    dict(_J(S3o, 'ex_fence'), label='Rebuild the picket fence'),
    _merge('ex_paint', 'Strip the peeling weatherboards', dict(_J(S3o, 'ex_paint'), minus=[]), _J(S3o, 'ex_window'), _J(S3o, 'ex_roof')),
]
STAGE4['jobs'] = [
    _merge('ex_lawn', 'Re-sow the patchy lawn', dict(_J(S4o, 'ex_garden'), minus=[m for m in _J(S4o, 'ex_garden').get('minus', []) if m != (.69, .64, .92, .75)]), _J(S4o, 'ex_rubbish')),
    dict(_J(S4o, 'ex_path'), label='Finish the path'),
    dict(_J(S4o, 'ex_fence'), label='Finish the fence'),
    _merge('ex_paint', 'Prep the cladding', dict(_J(S4o, 'ex_paint'), minus=[]), _J(S4o, 'ex_window'), _J(S4o, 'ex_roof')),
]
# the letterbox belongs to ex_fence: keep it out of the lawn/yard swaps
for _S, _lb in ((STAGE1, (.17, .6, .31, .73)), (STAGE2, (.17, .6, .31, .73)), (STAGE3, (.16, .615, .28, .73)), (STAGE4, (.16, .615, .28, .73))):
    for _j in _S['jobs']:
        if _j['id'] in ('ex_lawn',) or (_j['id'] == 'ex_rubbish' and _S is STAGE2): _j['minus'] = list(_j.get('minus', [])) + [_lb]

# ---- stages 5-7 (Producer 22:03 item 5): outside repair art on Career's v2c ids. The finished plate is the whole done house
# (its own fence, porch, door, garden), so these stages are job swaps only: `baked: true`, no customise overlays at launch.
STAGE5 = dict(view='outside', stage=5, name='lifestyle', baked=True, shared=[dict(ids=['ex_fence', 'ex_path'], rects=[(.385, .70, .565, .96)])], plates=dict(rundown='lifestyle_rundown.webp', bare='lifestyle_bare.webp'), slots={}, jobs=[
    dict(id='ex_lawn',  label='Top the paddock',           rects=[(0, .55, 1, .712)], minus=[(.36, .62, .60, .80), (.185, .575, .315, .75)]),
    dict(id='ex_path',  label='Grade the driveway',        poly=[(.425, .625), (.535, .625), (.585, .955), (.375, .955)]),
    dict(id='ex_paint', label='Prep the barn cladding',    rects=[(.03, .0, .77, .615)], minus=[(.23, .12, .70, .315), (.17, .47, .42, .60)]),
    dict(id='ex_fence', label='Fix the farm fence',        rects=[(0, .715, 1, .955), (.195, .585, .305, .74)], minus=[(.385, .70, .565, .96)]),
])
STAGE6 = dict(view='outside', stage=6, name='beach', baked=True, shared=[dict(ids=['ex_fence', 'ex_path'], rects=[(.385, .785, .565, .96)])], plates=dict(rundown='beach_rundown.webp', bare='beach_bare.webp'), slots={}, jobs=[
    dict(id='ex_rubbish', label='Clear the driftwood',     rects=[(0, .56, 1, .80)], minus=[(.40, .60, .58, .80)]),
    dict(id='ex_fence',   label='Fix the dune fence',      rects=[(0, .725, 1, .96), (.185, .59, .29, .76)], minus=[(.385, .70, .565, .96)]),
    dict(id='ex_path',    label='Rebuild the boardwalk',   poly=[(.425, .605), (.545, .605), (.565, .785), (.405, .785)]),
    dict(id='ex_paint',   label='Wash and seal the salt-worn cladding', rects=[(0, .0, .79, .625)]),
])
STAGE7 = dict(view='outside', stage=7, name='mansion', baked=True, shared=[dict(ids=['ex_fence', 'ex_path'], rects=[(.37, .80, .60, .985)])], plates=dict(rundown='mansion_rundown.webp', bare='mansion_bare.webp'), slots={}, jobs=[
    dict(id='ex_lawn',  label='Finish the landscaped grounds', rects=[(0, .555, 1, .74), (.72, .53, .97, .62)], minus=[(.27, .60, .62, .80)]),
    dict(id='ex_fence', label='Install the gated entrance',    rects=[(0, .74, 1, .985)], minus=[(.37, .74, .60, .985)]),
    dict(id='ex_path',  label='Lay the sealed drive',          poly=[(.30, .595), (.585, .595), (.62, .80), (.26, .80)]),
    dict(id='ex_paint', label='Restore the stone frontage',    rects=[(0, .0, .99, .62)], minus=[(.72, .53, .97, .62)]),
])
