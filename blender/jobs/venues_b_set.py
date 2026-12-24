# several shots in one job: python jobs/venues_b_set.py "opens env 1 256" "opens f 1 256" ...
import sys, os, subprocess
bad = 0
for a in sys.argv[1:]: bad |= subprocess.call([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'venues_b.py'), *a.split()])
sys.exit(bad)
