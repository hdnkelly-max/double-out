#!/usr/bin/env python3
"""Tūī Downs into the game (Engine, S4). Builds tc/town.js and s3/town/ from the team's sources.

    python3 tools/town/build.py            (from the repo root)

Sources (vendored in tools/town/src/, refresh them from the branches when the art or the behaviour changes):
  town-art.html     Director's town art build (dir-s4-art s4/town/ref/town-art.html)
  patch_hud.py      Experience's HUD restyle (wip/s4/town-experience wip/s4/town-hud/patch_hud.py)
  patch_town.py     Experience's town layer: markers, dock, coach mark, venue cards, walk-in (wip/s4/town-experience)
  town_assets.json  Experience's card art, faces and trophies (data URIs; written out as files here)
  art/              Director's texture packs (dir-s4-art s4/town/art, s4/home/art)

Steps:
  1. pre:  two fixes so Experience's patches apply to Director's newest file (his debug home-tier button goes; the tier
           comes from the save. His `HOME` tier number is renamed HTIER: Experience's patch has its own HOME table)
  2. Experience's patch_hud.py, then patch_town.py, unchanged
  3. patch_engine.py: the game mount (shadow root, its own canvas, freed on close), real data and actions, asset URLs
  4. write tc/town.js and s3/town/ (art + the card images as files, hashed by build.js like the S3 plates)
"""
import os, re, sys, json, base64, shutil, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SRC = os.path.join(HERE, 'src')
OUT_JS = os.path.join(ROOT, 'tc', 'town.js')
OUT_ASSETS = os.path.join(ROOT, 's3', 'town')


def pre(h):
    def R(a, b, n=1):
        nonlocal h
        c = h.count(a)
        if c != n: raise SystemExit(f'pre: anchor count {c} != {n}: {a[:80]!r}')
        h = h.replace(a, b)
    R('<button id="home" class="pill" aria-label="Change home tier">Home</button>', '')
    R("$('home').textContent='Home '+HOME+'/7: '+HOMES[HOME-1].n;$('home').addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.set('home',HOME%7+1);u.searchParams.set('tod',tod);location.href=u.href});", '')
    # Director's tier number (1..7) is HTIER; it comes from the save in the game (patch_engine)
    n0 = len(re.findall(r'\bHOME\b', h))
    h = re.sub(r'\bHOME\b', 'HTIER', h)
    if n0 != 7: raise SystemExit(f"pre: expected 7 uses of Director HOME, found {n0}")
    return h


def run_patch(script, src_html, *extra):
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as f:
        out = f.name
    subprocess.run([sys.executable, os.path.join(SRC, script), src_html, out, *extra], check=True, stdout=subprocess.DEVNULL)
    return out


def combined():
    h = pre(open(os.path.join(SRC, 'town-art.html'), encoding='utf-8').read())
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as f:
        f.write(h); p0 = f.name
    p1 = run_patch('patch_hud.py', p0)
    p2 = run_patch('patch_town.py', p1, os.path.join(SRC, 'town_assets.json'))
    return open(p2, encoding='utf-8').read()


if __name__ == '__main__':
    h = combined()
    if len(sys.argv) > 1 and sys.argv[1] == '--combined':
        open(sys.argv[2], 'w', encoding='utf-8').write(h); print('combined', len(h) // 1000, 'KB'); sys.exit(0)
    sys.dont_write_bytecode = True; sys.path.insert(0, HERE)
    import patch_engine
    js, files = patch_engine.make(h, json.load(open(os.path.join(SRC, 'town_assets.json'))))
    os.makedirs(os.path.dirname(OUT_JS), exist_ok=True)
    open(OUT_JS, 'w', encoding='utf-8').write(js)
    # assets: Director's packs + the card images
    if os.path.isdir(OUT_ASSETS): shutil.rmtree(OUT_ASSETS)
    # what the street and the home card draw: the town packs, the props sheet, every home's exterior and interior (the page loads only
    # the one you live in and the one you're saving for). Director's pack JSON is baked into the script.
    keep = lambda rel: re.fullmatch(r'town_[a-z_]+\.webp|home/home_(props|ext_[a-z]+|out_[a-z]+|int_[a-z]+)\.webp|home/home_int_[a-z]+\.hot\.json|home/slots/(bare|bare/fixed|paint|lib|lib/prints|dmg|styles)/[a-z0-9_]+\.webp|home/slots/house_slots\.json', rel)
    for d, _, fs in os.walk(os.path.join(SRC, 'art')):
        for f in fs:
            rel = os.path.relpath(os.path.join(d, f), os.path.join(SRC, 'art')).replace(os.sep, '/')
            if keep(rel): q = os.path.join(OUT_ASSETS, 'art', rel); os.makedirs(os.path.dirname(q), exist_ok=True); shutil.copy2(os.path.join(d, f), q)
    for rel, data in files.items():
        p = os.path.join(OUT_ASSETS, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(data)
    # s3/manifest.json is the one list of shipped S3 files (tests/asset-refs.js): the town's entries follow what was written
    mp = os.path.join(ROOT, 's3', 'manifest.json'); man = json.load(open(mp))
    man['files'] = sorted([f for f in man['files'] if not f.startswith('s3/town/')] +
                          [os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/') for d, _, fs in os.walk(OUT_ASSETS) for f in fs])
    open(mp, 'w').write(json.dumps(man, indent=1) + '\n')
    n = sum(len(fs) for _, _, fs in os.walk(OUT_ASSETS))
    print(f'tc/town.js {len(js) // 1000} KB · s3/town {n} files')
