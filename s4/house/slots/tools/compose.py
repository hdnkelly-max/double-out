# House hub slot compositor: bare plate + library overlays placed by slots.json. Used for previews and as the
# reference implementation for Engine (same maths: fractions of the 3:2 plate, anchors, shadows, grade).
import json, sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1280, 853

def load(p): return Image.open(p).convert('RGBA')

def disc_of(sprite):
    """centre and radius (sprite px) of the empty charcoal board disc in a surround sprite"""
    a = np.asarray(sprite).astype(np.int16)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 200) & (abs(r - g) < 14) & (abs(g - b) < 14) & (r > 35) & (r < 95)
    from scipy import ndimage
    lab, n = ndimage.label(m)
    if not n: return None
    sz = ndimage.sum(m, lab, range(1, n + 1)); i = int(np.argmax(sz)) + 1
    ys, xs = np.nonzero(lab == i)
    return ((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + ys.max() - ys.min()) / 4)

def shadow(sprite, blur, alpha):
    a = sprite.split()[3].filter(ImageFilter.GaussianBlur(blur))
    sh = Image.new('RGBA', sprite.size, (20, 12, 6, 0)); sh.putalpha(a.point(lambda v: int(v * alpha)))
    return sh

def grade(sprite, g):
    if not g: return sprite
    r, gg, b, a = sprite.split()
    k = [min(1.6, max(0.4, x)) for x in g]
    r = r.point(lambda v: min(255, int(v * k[0]))); gg = gg.point(lambda v: min(255, int(v * k[1]))); b = b.point(lambda v: min(255, int(v * k[2])))
    return Image.merge('RGBA', (r, gg, b, a))

def place(canvas, sprite, x0, y0, sh=None, g=None):
    sprite = grade(sprite, g)
    if sh:
        s = shadow(sprite, sh['blur'] * W, sh['a'])
        pad = int(sh['blur'] * W * 3)
        big = Image.new('RGBA', (s.width + 2 * pad, s.height + 2 * pad), (0, 0, 0, 0)); big.paste(s, (pad, pad))
        big = big.filter(ImageFilter.GaussianBlur(sh['blur'] * W))
        canvas.alpha_composite(big, (int(x0 + sh['dx'] * W - pad), int(y0 + sh['dy'] * H - pad)))
    canvas.alpha_composite(sprite, (int(round(x0)), int(round(y0))))

def feet(canvas, spr, x0, y0, a=0.7):
    """small dark contact pads where an item's legs/base touch the floor (each leg's own lowest pixels), plate px"""
    al = np.asarray(spr)[..., 3] > 110; hh, ww = al.shape
    cols = al.any(0); bot = np.where(cols, hh - 1 - np.argmax(al[::-1], 0), -1)
    if cols.sum() < 4: return None
    med = np.median(bot[cols]); thr = med + 0.025 * hh
    leg = cols & (bot > thr)
    if leg.sum() < 3: leg = cols & (bot >= bot[cols].max() - 0.012 * hh)   # a flat base: one pad along the whole bottom
    runs, x = [], 0
    while x < ww:
        if leg[x]:
            x1 = x
            while x1 + 1 < ww and leg[x1 + 1] and abs(int(bot[x1 + 1]) - int(bot[x])) < 0.04 * hh: x1 += 1
            if x1 - x >= 1: runs.append((x, x1, int(bot[x:x1 + 1].max())))
            x = x1 + 1
        else: x += 1
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay); bl = 2
    for xa, xb, by in runs:
        cw = (xb - xa + 1) * 1.5; cx = x0 + (xa + xb) / 2; cy = y0 + by
        d.ellipse([cx - cw / 2, cy - cw * 0.12, cx + cw / 2, cy + cw * 0.14], fill=(12, 7, 3, int(255 * a))); bl = max(bl, cw * 0.12)
    canvas.alpha_composite(lay.filter(ImageFilter.GaussianBlur(min(bl, 6))))
    return (sum(r[2] for r in runs) / len(runs) + y0) if runs else None

def reflect(canvas, spr, x0, fy, a=0.12, frac=0.22):
    """faint polished-floor reflection: the sprite flipped under its foot line, fading out over `frac` of its height"""
    r = spr.transpose(Image.FLIP_TOP_BOTTOM); ra = np.asarray(r).astype(np.float32)
    fade = np.clip(1 - np.arange(r.height) / (frac * r.height), 0, 1)[:, None] * a
    ra[..., 3] *= fade; canvas.alpha_composite(Image.fromarray(ra.astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(1.5)), (int(x0), int(fy) - 2))

def contact(canvas, cx, by, w, a=0.45):
    """soft floor contact shadow ellipse centred under a floor item, plate px"""
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([cx - w / 2, by - w * 0.07, cx + w / 2, by + w * 0.07], fill=(15, 8, 4, int(255 * a)))
    canvas.alpha_composite(lay.filter(ImageFilter.GaussianBlur(w * 0.06)))

def compose(stage_id, pick, slots, lib, paint=None):
    st = slots['stages'][stage_id]
    base = Image.open(os.path.join(HERE, st['bare'])).convert('RGBA').resize((W, H))
    if paint and paint != 'original':
        base = apply_paint(base, os.path.join(HERE, st['paint_mask']), slots['paints'][paint], st['wall_ref_luma'])
    g = st.get('grade')
    S = slots['shadow']
    # floor layer first (rug, oche), then wall items, then floor plant
    order = sorted([kv for kv in pick.items() if not kv[0].startswith('_')], key=lambda kv: slots['z'][kv[0]])
    for slot, item in order:
        if not item: continue
        info = lib[item]; spr = load(os.path.join(HERE, info['file']))
        if slot == 'board':
            c = st['board']; d = c['d'] * W
            s = spr.resize((int(d), int(d * spr.height / spr.width)), Image.LANCZOS)
            place(base, s, c['x'] * W - s.width / 2, c['y'] * H - s.height / 2, S['wall_small'], g)
        elif slot == 'surround':
            c = st['board']; dc = disc_of(spr); k = (c['d'] * W * 1.04) / (2 * dc[2])
            s = spr.resize((int(spr.width * k), int(spr.height * k)), Image.LANCZOS)
            x0s, y0s = c['x'] * W - dc[0] * k, c['y'] * H - dc[1] * k
            place(base, shadow(s, 1.2, .55), x0s + 2, y0s + 3)          # tight contact shadow
            place(base, s, x0s, y0s, S['wall'], g)
        elif slot == 'light':
            kind = info['mount']; a = st['light'].get(kind)
            w = info.get('w', 0.1) * W; s = spr.resize((int(w), int(w * spr.height / spr.width)), Image.LANCZOS)
            if kind == 'floor':   # standing lamp left of the oche, feet on the floor line, glow at the shade
                pf = st['plant_floor']; h = min(info['h_m'] * slots['px_per_m_H'], 0.42) * H
                s = spr.resize((int(h * spr.width / spr.height), int(h)), Image.LANCZOS)
                lx = st.get('lamp_x', 0.31) * W
                contact(base, lx, pf['y'] * H, s.width * 0.6, 0.55)
                place(base, s, lx - s.width / 2, pf['y'] * H - s.height, None, None)
                glow(base, {'x': lx / W, 'y': (pf['y'] * H - s.height * 0.86) / H, 'd': 0.06}, info.get('glow', 0.6))
                continue
            if kind == 'ring': place(base, s, a['x'] * W - s.width / 2, a['y'] * H - s.height / 2, S['wall_small'], None)
            elif kind == 'ceiling': place(base, s, a['x'] * W - s.width / 2, a['y'] * H, None, g)
            else: place(base, s, a['x'] * W - s.width / 2, a['y'] * H - s.height, S['wall_small'], g)
            glow(base, st['board'], info.get('glow', 0.5) * 0.6)
            fx = {'x': a['x'], 'y': (a['y'] - 0.02) if kind != 'ceiling' else a['y'] + 0.05, 'd': 0.05}
            if kind != 'ring': glow(base, fx, 0.45)
        elif slot in ('oche', 'rug'):
            a = st[slot]; w = a['w'] * W * info.get('w_scale', 1); s = spr.resize((int(w), int(w * spr.height / spr.width)), Image.LANCZOS)
            if info.get('desat'):
                from PIL import ImageEnhance
                al = s.split()[3]; s = ImageEnhance.Color(s.convert('RGB')).enhance(1 - info['desat']); s = ImageEnhance.Brightness(s).enhance(0.88).convert('RGBA'); s.putalpha(al)
            if slot == 'rug':   # soften the cut edge by ~1px and lay a thin perimeter shadow
                al = s.split()[3].filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)); s.putalpha(al)
                place(base, shadow(s, 2.5, .45), a['x'] * W - s.width / 2 + 1, a['y'] * H - s.height / 2 + 3)
            contact(base, a['x'] * W, a['y'] * H + s.height / 2, w * 1.02, 0.35)
            place(base, s, a['x'] * W - s.width / 2, a['y'] * H - s.height / 2, None, g)
        elif slot == 'cards':
            a = st['cards']; fw = a['w'] * W
            arts = pick.get('_cards') or []
            wx0, wy0, wx1, wy1 = info['window']
            fs = spr.resize((int(fw), int(fw * spr.height / spr.width)), Image.LANCZOS)
            n = 0
            for cy in a['rows']:
                for cx in a['cols']:
                    x0, y0 = cx * W - fs.width / 2, cy * H - fs.height / 2
                    if info.get('art_on_top'): place(base, fs, x0, y0, S['wall_small'], g)
                    if n < len(arts):
                        art = Image.open(arts[n]).convert('RGBA'); n += 1
                        ww, wh = int((wx1 - wx0) * fs.width) + 2, int((wy1 - wy0) * fs.height) + 2
                        k2 = max(ww / art.width, wh / art.height); art = art.resize((int(art.width * k2) + 1, int(art.height * k2) + 1), Image.LANCZOS)
                        art = art.crop(((art.width - ww) // 2, (art.height - wh) // 2, (art.width - ww) // 2 + ww, (art.height - wh) // 2 + wh))
                        place(base, art, x0 + wx0 * fs.width - 1, y0 + wy0 * fs.height - 1, None, g)
                    if not info.get('art_on_top'): place(base, fs, x0, y0, S['wall_small'], g)
        elif slot in ('deco', 'trophy'):
            # wall items centred on the slot point; trophies sit on info['shelf_lines'] (fractions of sprite height)
            a = st[slot]; w = min(info.get('w', a['w']), info.get('w_max', a.get('w_max', 9))) * W   # w_max: the stage's cap (phone-safe wall space)
            s = spr.resize((int(w), int(w * spr.height / spr.width)), Image.LANCZOS)
            x0, y0 = a['x'] * W - s.width / 2, a['y'] * H - s.height / 2
            if info.get('floor'):   # floor-standing display: feet on the floor line, at the stage's floor_x (clear of the player on a phone)
                fx = a.get('floor_x', a['x']) * W; x0 = fx - s.width / 2
                y0 = st['plant_floor']['y'] * H - s.height; contact(base, fx, st['plant_floor']['y'] * H, s.width * 0.9, 0.5)
            if slot == 'trophy': place(base, shadow(s, 1.2, .5), x0 + 2, y0 + 3)
            place(base, s, x0, y0, S['wall'] if slot == 'trophy' else S['wall_small'], None if info.get('glow') else g)
            if info.get('glow'): glow(base, {'x': a['x'], 'y': a['y'], 'd': info['w'] * 1.6}, info['glow'], info.get('glow_rgb', (255, 214, 150)))
            if slot == 'trophy':   # stand the player's trophies on the shelf lines, left to right, spread over 76% of the width
                cups = pick.get('_trophies') or []; nl = len(info['shelf_lines'])
                for li, (ly, ty) in enumerate(zip(info['shelf_lines'], info['shelf_tops'])):
                    row = cups[li::nl]
                    for j, cid in enumerate(row):
                        ci = lib[cid]; cs = load(os.path.join(HERE, ci['file']))
                        ch = min(ci['h'] * s.width, (ly - ty) * s.height * 0.92)
                        cs = cs.resize((max(1, int(ch * cs.width / cs.height)), int(ch)), Image.LANCZOS)
                        cx = x0 + s.width * (0.12 + 0.76 * (j + 0.5) / len(row))
                        place(base, cs, cx - cs.width / 2, y0 + ly * s.height - cs.height + 1, S['wall_small'], g)
        elif slot == 'feature':   # big-ticket floor item against the left wall, beside the board (phone-safe: clear of the player and inside the 390 crop)
            a = st['feature']; fy = (a['y'] + info.get('fwd', 0)) * H; sc = info.get('scale', 1); h = info['h_m'] * a.get('ppm', 0.33) * sc * H; w = h * spr.width / spr.height
            if info.get('h_max'): h = min(h, info['h_max'] * H); w = h * spr.width / spr.height
            wm = info.get('w_max', a['w_max'])
            if w > wm * W: k = wm * W / w; w *= k; h *= k
            s = spr.resize((int(w), int(h)), Image.LANCZOS); cx = info.get('x', a['x']) * W
            fyc = feet(base, s, cx - s.width / 2, fy - s.height) or fy   # r4: each leg grounded (pool table read as floating on pale floors)
            contact(base, cx, fyc, s.width * 0.62, 0.5); contact(base, cx, (fyc + fy) / 2, s.width * 0.42, 0.42)   # body shadow centred between back and front legs
            if st.get('glossy_floor'): reflect(base, grade(s, g), cx - s.width / 2, fy)   # mansion marble (QA P2)
            place(base, s, cx - s.width / 2, fy - s.height, S['wall_contact'] if info.get('wall') else None, g)
            if info.get('glow'): glow(base, {'x': cx / W, 'y': (fy - s.height * 0.55) / H, 'd': 0.07}, info['glow'], tuple(info.get('glow_rgb', (255, 214, 150))))
        elif slot in ('plant_floor', 'plant_shelf'):
            a = dict(st[slot])
            if slot == 'plant_floor' and pick.get('feature') and lib.get(pick['feature'], {}).get('corner'): a['x'] = st.get('plant_floor_alt_x', 0.37)   # a corner feature takes the plant's spot
            h = min(info['h_m'] * slots['px_per_m_H'], a['max_h']) * H
            s = spr.resize((int(h * spr.width / spr.height), int(h)), Image.LANCZOS)
            if slot == 'plant_floor':
                contact(base, a['x'] * W, a['y'] * H, s.width * 0.42, 0.62); contact(base, a['x'] * W, a['y'] * H + 2, s.width * 0.25, 0.5)
            place(base, s, a['x'] * W - s.width / 2, a['y'] * H - s.height, S['wall_small'] if slot == 'plant_shelf' else None, g)
    return base

def glow(canvas, c, strength, rgb=(255, 214, 150)):
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    r = c['d'] * W * 0.95; x = c['x'] * W; y = c['y'] * H
    d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(rgb) + (int(90 * strength),))
    lay = lay.filter(ImageFilter.GaussianBlur(r * 0.45))
    canvas.alpha_composite(lay)

def apply_paint(base, mask_path, rgb, ref):
    """tint the paintable wall: keep the plate's own light and grain (luminance ratio), swap the hue"""
    m = np.asarray(Image.open(mask_path).convert('L').resize((W, H))).astype(np.float32) / 255
    p = np.asarray(base).astype(np.float32)
    L = (0.299 * p[..., 0] + 0.587 * p[..., 1] + 0.114 * p[..., 2])
    rel = (L / max(ref, 1))[..., None]
    col = np.array(rgb, np.float32)[None, None, :] * rel
    out = p.copy(); out[..., :3] = p[..., :3] * (1 - m[..., None]) + np.clip(col, 0, 255) * m[..., None]
    return Image.fromarray(out.astype(np.uint8), 'RGBA')

if __name__ == '__main__':
    slots = json.load(open(os.path.join(HERE, 'slots.json'))); lib = json.load(open(os.path.join(HERE, 'library.json')))
    sid = int(sys.argv[1]); pick = json.loads(sys.argv[2]); out = sys.argv[3]; paint = sys.argv[4] if len(sys.argv) > 4 else None
    compose(sid, pick, slots, lib, paint).convert('RGB').save(out, quality=88)
