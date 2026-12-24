# Rebuild figures on the farm. usage: chars_build.py <key,key,...>. Finds each figure's largest original in git, writes chars/<key>.glb, chars/m/<key>.glb, a preview and a round-trip report
import os, sys, subprocess, json, time, traceback
def sh(c): return subprocess.run(c, shell=True, capture_output=True, text=True)
if os.environ.get('GITHUB_ACTIONS'): sh('sudo apt-get install -y -qq libegl1 libegl-mesa0 libgl1-mesa-dri libglx-mesa0 libgles2'); sh(f'{sys.executable} -m pip install -q moderngl scipy opencv-python-headless pillow numpy')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../..'); sys.path.insert(0, HERE + '/../lib'); OUT = os.environ['OUT']; SITE = os.environ['SITE']; os.makedirs(OUT + '/chars/m', exist_ok=True)
W2, W1, RG = 'wave2-tripo-cast-11dec', 'tmp-stills-10dec-roster', 'dir-cast-rigs'; R = 'tmp-stills/roster/wave1/'
SRC = {**{k: (W2, f'tmp-stills/roster/wave2/{k}/{k}_rig.glb') for k in 'tbenrobb thaupai tkayden tjonny thone tblair tpita tscott trangi tjosh tcody tkane tfallon tmaree'.split()}, 'tbigmal': (W1, R + 'bigmal/07_bigmal_rig.glb'), 'tdave': (W1, R + 'dave/11_dave_rig.glb'), 'tgaz': (W1, R + 'gaz/12_gaz_rig.glb'), 'tpete': (W1, R + 'pete/09_pete_rig.glb'), 'ttama': (W1, R + 'tama/13_tama_rig.glb'), 'tshazza': (W1, R + 'shazza/v2/10_shazza_v2_rig.glb'),
       **{k: (RG, f's4/home/char/cast/{f}.glb') for k, f in dict(tmatt='01_matt', taroha='02_aroha', tgraham='03_graham', ttane='04_tane', tpriya='05_priya').items()}, 'hayden': ('eng-tripo-assets', 'assets/chars/hayden.glb')}   # tdavid, tlee, tgene: the shipped file is the largest there is
import numpy as np
from PIL import Image
import gl, glb, charbuild, charexport
LM = json.load(open(HERE + '/../data/chars_landmarks.json')); MV = json.load(open(HERE + '/../data/chars_view.json')); rep = {}
def view(q, W, a, c, z, flat=False):
    y = q['bones']['Head'][1]; hh = 1 - y; t = np.radians(a); cy = y + c * hh; d = 2.4; at = np.array([0, cy, 0]); e = at + np.array([-np.sin(t) * d, 0, np.cos(t) * d]); return gl.draw([q], e, at, 2 * np.degrees(np.arctan(hh * z / d)), W, W, flat=flat)
for k in sys.argv[1].split(','):
    try:
        t = time.time(); geo = f'{SITE}/assets/chars/{k}.glb'; tex = geo
        if k in SRC:
            br, p = SRC[k]; tex = f'{OUT}/src_{k}.glb'
            if not os.path.exists(tex) and sh(f'git -C {ROOT} show refs/remotes/origin/{br}:{p} > {tex}').returncode: sh(f'git -C {ROOT} fetch -q --depth=1 origin +refs/heads/{br}:refs/remotes/origin/{br}'); sh(f'git -C {ROOT} show refs/remotes/origin/{br}:{p} > {tex}')
        b = charbuild.Build(geo, tex, k, LM[k], MV[k]).run(); mate = charbuild.key_is_mate(k)
        if os.environ.get('CACHE'): os.makedirs(os.environ['CACHE'], exist_ok=True); [Image.fromarray(charexport.u8(v)).save(f"{os.environ['CACHE']}/{k}_{n}.png", compress_level=2) for n, v in (('color', b.color), ('nrm', b.nrm), ('orm', b.orm), ('mask', b.mask))]      # the finished pictures, lossless, for blender/jobs/hands_fit.py
        i1 = charexport.pack(geo, f'{OUT}/chars/{k}.glb', b.color, b.nrm, b.orm, b.mask, 2048, 2048, 1024, 1024, 88, 84); i2 = charexport.pack(geo, f'{OUT}/chars/m/{k}.glb', b.color, b.nrm, b.orm, b.mask, 1536, 1024, 1024, 512, 84, 86)
        u = charexport.u8; q = dict(b.m, T=b.T, col=u(b.color), orm=u(b.orm), nrm=u(b.nrm)); im = np.hstack([view(q, 420, 0, .5, .62), view(q, 420, 40, .5, .62), view(q, 420, 0, .3, .3), view(q, 420, 20, -.28, 1.35), view(q, 420, 180, -.28, 1.35), np.asarray(Image.fromarray(u(b.color)).resize((420, 420)))]); Image.fromarray(im).save(f'{OUT}/pv_{k}.jpg', quality=92)
        rep[k] = dict(slivers=b.nsliver, normals=b.nfix, desktop=os.path.getsize(f'{OUT}/chars/{k}.glb'), mobile=os.path.getsize(f'{OUT}/chars/m/{k}.glb'), img=i1, img_m=i2, tone=[np.round(x, 1).tolist() for x in b.tone], trip=charexport.compare(geo, f'{OUT}/chars/{k}.glb'), trip_m=charexport.compare(geo, f'{OUT}/chars/m/{k}.glb')['ok'], s=round(time.time() - t)); print(k, rep[k], flush=True)
        if tex != geo: os.remove(tex)
    except Exception: rep[k] = traceback.format_exc()[-900:]; print(k, rep[k], flush=True)
json.dump(rep, open(f'{OUT}/chars_{sys.argv[1].split(",")[0]}.json', 'w'), indent=1)
