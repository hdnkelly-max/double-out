"""Bakes the raw Tripo renders (render.js) into the home stills: crop to the figure, scale to FIG_H px tall, soft contact shadow under the feet in a bottom pad
(PAD of the figure height, same convention as the old homeShot still: the hub lifts the image by the pad so the FEET sit on the plate's floor line), webp.
usage: python3 tools/town/home_char/bake.py [rawDir=tools/town/home_char/out] [outDir=s3/town/art/home]   (reads home_char_<pose>_raw.png, writes home_char_<pose>.webp and home_char.json)"""
import sys, json, os
from PIL import Image, ImageFilter, ImageDraw
rd = sys.argv[1] if len(sys.argv) > 1 else 'tools/town/home_char/out'; d = sys.argv[2] if len(sys.argv) > 2 else 's3/town/art/home'
FIG_H, PAD, Q = 760, .05, int(os.environ.get('HC_Q', 84))
meta = {}
import glob, re
files = sorted(glob.glob(os.path.join(rd, 'home_char_*_raw.png')))
for src in files:
    nm = re.match(r'home_char_(.+)_raw\.png', os.path.basename(src)).group(1); pose = nm
    im = Image.open(src).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); im = im.crop(bb)
    k = FIG_H / im.height; im = im.resize((round(im.width * k), FIG_H), Image.LANCZOS)
    # feet centre = middle of the lowest 4% of opaque pixels
    a = im.getchannel('A'); foot = a.crop((0, int(FIG_H * .96), im.width, FIG_H)).point(lambda v: 255 if v > 40 else 0).getbbox(); fx = (foot[0] + foot[2]) / 2 if foot else im.width / 2
    pad = round(FIG_H * PAD); W, H = im.width + 80, FIG_H + pad; shift = 40
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(sh); cx = fx + shift; cy = FIG_H - 4; fw = (foot[2] - foot[0]) if foot else im.width * .6
    g.ellipse((cx - fw * .62, cy - FIG_H * .02, cx + fw * .62, cy + FIG_H * .026), fill=(12, 7, 4, 150)); g.ellipse((cx - fw * .38, cy - FIG_H * .01, cx + fw * .38, cy + FIG_H * .014), fill=(12, 7, 4, 200))
    sh = sh.filter(ImageFilter.GaussianBlur(FIG_H * .008)); out.alpha_composite(sh); out.alpha_composite(im, (shift, 0))
    # crop the side margin we do not use
    ab = out.getchannel('A').getbbox()
    if nm.split('_')[0] in ('relaxed', 'walkon'):   # centred frames: feet centre in the middle of the file, so the engine can plant them by one number (.5)
        half = max(cx - ab[0], ab[2] - cx); out = out.crop((0, 0, W, H)); canvas = Image.new('RGBA', (int(2 * half) + 2, H), (0, 0, 0, 0)); canvas.paste(out, (int(half - cx) + 1, 0), out); out = canvas; fxc = out.width / 2
    else:
        out = out.crop((ab[0], 0, ab[2], H)); fxc = cx - ab[0]
    o = os.path.join(d, f'home_char_{pose}.webp'); out.save(o, 'WEBP', quality=Q, method=6)
    meta[pose] = {'file': f'home_char_{pose}.webp', 'w': out.width, 'h': FIG_H, 'pad': round(pad / FIG_H, 4), 'ar': round(out.width / FIG_H, 4), 'feet_x': round(fxc / out.width, 4), 'bytes': os.path.getsize(o)}
    print(pose, meta[pose])
json.dump(meta, open(os.path.join(rd, 'home_char.json'), 'w'), indent=1)
