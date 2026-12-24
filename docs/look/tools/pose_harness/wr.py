import sys,json,subprocess; sys.path.insert(0,'/tmp/lc/pose')
from r import *
spec=[dict(key=k,clip=c,t=t) for k in sys.argv[1].split(',') for c,t in (x.split(':') for x in sys.argv[2].split(','))]
for s in spec: s['t']=float(s['t'])
r=subprocess.run(['node','/tmp/lc/pose/w.js','/tmp/lc/pose/wo.json',json.dumps(spec),'x']+(['0'] if len(sys.argv)>3 else []),capture_output=True,text=True); print(r.stdout[-600:],r.stderr[-1500:])
F=json.load(open('/tmp/lc/pose/wo.json')); n=len(sys.argv[2].split(',')); rows=[]
for i in range(0,len(F),n):
    r=[]
    for f in F[i:i+n]:
        q=model(f['key']); m=skin(q,f['J']); c=np.array([.3,1.0,-6]); at=np.array([0,.92,0]); r.append(gl.draw([m],c,at,18,300,380,key=np.array([-.5,.8,-.8]))); [q.__setitem__(k,m[k]) for k in('_tcol','_torm','_tnrm') if k in m]
    rows.append(np.hstack(r))
Image.fromarray(np.vstack(rows)).save('/tmp/lc/w.jpg',quality=90)
