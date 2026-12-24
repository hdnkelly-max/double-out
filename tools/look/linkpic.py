#!/usr/bin/env python3
"""The picture a chat shows for a TOPS link (s4/look/share/link.jpg, 1200x630): the logo and the board, nobody's face. Run from anywhere; needs PIL, numpy, rsvg-convert."""
from PIL import Image, ImageFilter, ImageDraw, ImageFont
import numpy as np, subprocess, math, os, tempfile
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/'; W, H, S, N = 1200, 630, 2, 2048; c = N / 2; k = .752 * c / 170; BEB = R + 'blender/lib/bebas.ttf'
f = Image.open(R + 's4/look/board/face.webp').convert('RGB'); F = ImageFont.truetype(BEB, 190)
for i, n in enumerate((20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5)):
    a = math.radians(-90 + 18 * i); t = Image.new('L', (320, 260), 0); ImageDraw.Draw(t).text((160, 130), str(n), font=F, fill=255, anchor='mm'); f.paste((226, 221, 208), (int(c + math.cos(a) * c * .875 - 160), int(c + math.sin(a) * c * .875 - 130)), t)
w = Image.new('L', (N, N), 0); d = ImageDraw.Draw(w); [d.ellipse((c - r * k, c - r * k, c + r * k, c + r * k), outline=255, width=5) for r in (6.35, 15.9, 99, 107, 162, 170)]
for i in range(20): a = math.radians(-81 + 18 * i); d.line([c + math.cos(a) * 15.9 * k, c + math.sin(a) * 15.9 * k, c + math.cos(a) * 172 * k, c + math.sin(a) * 172 * k], fill=255, width=5)
sh = Image.new('L', (N, N), 0); sh.paste(w, (5, 8)); f.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(v * .8))); f.paste((196, 200, 204), (0, 0), w)
m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).ellipse((3, 3, N - 3, N - 3), fill=255); f.putalpha(m); D = 1060 * S; f = f.resize((D, D), Image.LANCZOS); bx, by = 490 * S, -8 * S
y, x = np.mgrid[0:H * S, 0:W * S]; g = np.exp(-(((x - 1000 * S) / (620 * S)) ** 2 + ((y - 120 * S) / (520 * S)) ** 2)); im = Image.fromarray((np.array([11, 12, 14.]) + g[..., None] * np.array([40, 26, 20.])).astype(np.uint8)).convert('RGBA')
s = Image.new('RGBA', im.size); s.paste((0, 0, 0, 230), (bx - 10 * S, by + 26 * S), f.split()[3]); im = Image.alpha_composite(im, s.filter(ImageFilter.GaussianBlur(26 * S))); t = Image.new('RGBA', im.size); t.paste(f, (bx, by), f); im = Image.alpha_composite(im, t).convert('RGB')
L = np.clip(1.22 - np.hypot((x - 980 * S) / (760 * S), (y - 170 * S) / (620 * S)) * .95, .12, 1.15); q = np.clip((x / S - 500) / 240, 0, 1); a = np.asarray(im).astype(float) * (L * (.10 + .90 * q))[..., None] * np.array([1.03, 1, .95]) + np.array([11, 12, 14]) * (1 - q)[..., None] * .95
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS).convert('RGBA'); p = tempfile.mktemp('.png'); subprocess.run(['rsvg-convert', '-w', '1400', R + 's4/look/brand/tops_logo.svg', '-o', p], check=True); l = Image.open(p).convert('RGBA'); os.remove(p); l = l.crop(l.getbbox()); l = l.resize((440, int(l.height * 440 / l.width)), Image.LANCZOS)
im.alpha_composite(l, (56, 180)); ImageDraw.Draw(im).text((58, 180 + l.height + 26), 'From the Kauri to the Palace', font=ImageFont.truetype(BEB, 42), fill='#F4F0E8'); im.convert('RGB').save(R + 's4/look/share/link.jpg', quality=88, optimize=True)
