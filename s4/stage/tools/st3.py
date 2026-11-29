# st3.py out a b : order two tiles by overlap match (tile1 row 0 == tile0 row 280)
import sys,subprocess,numpy as np
from PIL import Image
o,a,b=sys.argv[1:4]
L=lambda f:np.asarray(Image.open(f).convert('L')).astype(float)
A,B=L(a),L(b)
e1=((A[300:700,:1500]-B[20:420,:1500])**2).mean();e2=((B[300:700,:1500]-A[20:420,:1500])**2).mean()
if e2<e1:a,b=b,a
print('mse',round(e1),round(e2))
subprocess.run(['python3','c92/stitch.py',o,'1536','1024',a+':0',b+':280'],check=True)
