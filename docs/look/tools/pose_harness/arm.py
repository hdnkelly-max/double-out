import sys; sys.path.insert(0,'/home/claude/lc-chars/pose'); sys.path.insert(0,'/home/claude/lc-chars')
from r import *
def arm(fr,W=420,side='Right',el=-20,az=40,half=.13):
    q=model(fr['key']); m=skin(q,fr['J']); M=np.array(fr['J']).reshape(-1,4,4); a=M[q['names'].index(side+'Arm')][3][:3]; e=M[q['names'].index(side+'ForeArm')][3][:3]; c=a*.4+e*.6; A=np.radians(az); E=np.radians(el); d=np.array([-np.cos(A)*np.cos(E),np.sin(E),-np.sin(A)*np.cos(E)]); eye=c+d*2; vd=d; rr=np.cross([0,1,0],vd); r=gl.draw([m],eye,c,2*np.degrees(np.arctan(half/2)),W,W,key=rr*-.5+np.array([0,.5,0])+vd); return r
if __name__=='__main__':
    ks=sys.argv[1].split(','); st=[('pull',1.),('follow',.4)]; json.dump(dict(mods=['/home/claude/wt-look-chars/tc/look/20charpose.js'],frames=[dict(key=k,label='',run=run(s)) for k in ks for s in st]),open(L_+'/pose/s.json','w')); p=subprocess.run(['node',L_+'/pose/h.js',L_+'/pose/o.json',L_+'/pose/s.json'],capture_output=True,text=True); print(p.stderr[-500:]); F=json.load(open(L_+'/pose/o.json')); R=[]
    for i in range(0,len(F),2): R.append(np.hstack([arm(F[i]),arm(F[i],el=-45),arm(F[i+1]),arm(F[i+1],el=-50,az=70)]))
    Image.fromarray(np.vstack(R)).save('/home/claude/lc-chars/p.jpg',quality=90)
