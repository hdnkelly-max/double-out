# several shots in one job: python jobs/venues_b_set.py "opens env 1 256" "opens f 1 256" ...
import sys, os, subprocess
bad = 0
for a in sys.argv[1:]: bad |= subprocess.call([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'venues_b.py'), *a.split()])
# previews: put the foreground cards over the pictures so a reviewer sees what the player sees
from PIL import Image
O = os.environ.get('OUT', '/tmp/vb/out')
for k in ('opens', 'dpnz'):
    for v in ('walk', 'pane'):
        a, f = f'{O}/{k}_{v}_fig.jpg', f'{O}/{k}_{v}_f.png'
        if os.path.exists(a) and os.path.exists(f): b = Image.open(a).convert('RGB'); c = Image.open(f).resize(b.size); b.paste(c, (0, 0), c); b.save(f'{O}/{k}_{v}_comp.jpg', quality=92)
sys.exit(bad)
