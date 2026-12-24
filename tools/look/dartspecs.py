# The darts in the match ARE the darts in the shop: writes tc/look/19dartspecs.js (props' barrel, grip, stem and flight numbers) and s4/look/board/flights.webp (props' flight prints)
# from blender/props/dartspecs.py + dartlib.py. Run after props change a set: python3 tools/look/dartspecs.py
import sys, os, json
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); sys.path.insert(0, os.path.join(ROOT, 'blender', 'props')); os.chdir(os.path.join(ROOT, 'blender', 'props'))
import dartlib as D; from dartspecs import SPECS; from PIL import Image
enc = lambda c: '#' + ''.join('%02x' % round(255 * (12.92 * v if v < .0031308 else 1.055 * min(1, v) ** (1 / 2.4) - .055)) for v in c[:3])
met = lambda n: [enc(D.M4(n)[0]), D.M4(n)[1], round(D.M4(n)[2], 2)]
CW, CH, COLS = 160, 64, 8; ids = list(SPECS); rows = -(-len(ids) * 2 // COLS); A = Image.new('RGB', (CW * COLS, CH * rows)); out = {}
for i, k in enumerate(ids):
    s = SPECS[k]; f = s['fl']; sh = f.get('sh', 'std')
    for j in range(2):   # print, then the same sheet with the type taken off and the pattern halved: what a dart in the board wears
        im = D.flight_art(dict(f, tx=f['tx'] if j == 0 else ' ', halo=0 if j else f.get('halo', 0)), sh, False).resize((CW, CH), Image.LANCZOS)
        if j: im = Image.blend(im, Image.new('RGB', im.size, D.rgb8(f['bg'])), .45)
        if j and sum(D.rgb8(f['bg'])) < 150: im = Image.blend(im, Image.new('RGB', im.size, (96, 98, 106)), .30)   # black plastic under a lamp is dark grey, not a hole in the picture
        c = i * 2 + j; A.paste(im, (c % COLS * CW, c // COLS * CH))
    g = []
    for q in s['g']:
        o = dict(q[3]) if len(q) > 3 else {}; fill = o.pop('fill', s.get('fill', D.DEEP.get(s['base']))); g.append([q[0], q[1], q[2], o, met(fill)[0] if fill else None])
    reg = [[a, b, *met(m)[:1]] for a, b, m in s.get('reg', [])] + ([[*s['vial'], '#b8e040']] if s.get('vial') else [])
    pt = s.get('pt', {}); out[k] = dict(L=s['L'], D=s['D'], sh=s.get('shape', 'straight'), n=list(s.get('nose', ('cone', 8))), b=met(s['base']), g=g, r=reg, l=s.get('lines', []), lc=met(s.get('linec', 'pblack'))[0], st=s['stem']['c'], ty=s['stem'].get('ty', 'nylon'), pm=met(pt['m'])[0] if 'm' in pt else None, f=sh, bg=f['bg'], c=i * 2)
A.save(os.path.join(ROOT, 's4', 'look', 'board', 'flights.webp'), 'WEBP', quality=84, method=6); W = {k: [list(map(float, p)) for p in v] for k, v in D.SHAPES.items()}
js = '/* TOPS LOOK 19: every dart set as built by props for the shop (blender/props/dartspecs.py). Written by tools/look/dartspecs.py, do not edit. mm; c = cell in s4/look/board/flights.webp */\nwindow.TOPS_DARTSPECS = ' + json.dumps(dict(sets=out, wings=W, cols=COLS, rows=rows), separators=(',', ':')) + ';\n'
open(os.path.join(ROOT, 'tc', 'look', '19dartspecs.js'), 'w').write(js); print(len(ids), 'sets', len(js) // 1024, 'KB js', os.path.getsize(os.path.join(ROOT, 's4', 'look', 'board', 'flights.webp')) // 1024, 'KB flights', A.size); A.save('/tmp/bk/flights.png')
