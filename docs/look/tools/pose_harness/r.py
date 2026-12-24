import sys,json,subprocess; sys.path.insert(0,'/tmp/lc')
from t2 import *
import os
def boxes():
    o={}
    for k in K:
        m=glb.mesh('/tmp/lc/src/%s.glb'%k); j=m['j']
        # raw bounds as three sees them (geometry box through node transforms)
        W=glb.worlds(j); n=[i for i,x in enumerate(j['nodes']) if 'mesh' in x][0]; V=m['raw'][0]; P=(np.c_[V,np.ones(len(V))]@W[n].T)[:,:3]
        o[k]=dict(y0=float(P[:,1].min()),y1=float(P[:,1].max()))
    json.dump(o,open('/tmp/lc/pose/boxes.json','w'))
if not os.path.exists('/tmp/lc/pose/boxes.json'): boxes()
_m={}
def model(k,built=True):
    if k not in _m:
        c='/tmp/lc/built/%s.npz'%k; q=src(k); j=q['j']; b=q['b']; sk=j['skins'][0]; q['IB']=glb.acc(j,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype('f8')
        if built and os.path.exists(c): z=np.load(c); q['col'],q['orm'],q['nrm']=z['col'],z['orm'],z['nrm']
        _m[k]=q
    return _m[k]
def cyl(a,b,r0,r1,n=10):
    a,b=np.array(a),np.array(b); d=b-a; d/=np.linalg.norm(d); R=gl._lookdir(d); t=np.linspace(0,2*np.pi,n+1)[:-1]; ring=np.outer(np.cos(t),R[0])+np.outer(np.sin(t),R[1]); P=np.r_[a+ring*r0,b+ring*r1]; I=[[i,(i+1)%n,n+i] for i in range(n)]+[[(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]; return P,np.r_[ring,ring],np.array(I)
def dart(M,k=1.):
    M=np.array(M).reshape(4,4).T@np.diag([k,k,k,1]); T=lambda v:(M@np.r_[v,1])[:3]; A=[(cyl(T([0,0,-.06]),T([0,0,-.025]),.0006,.0013),(200,205,210)),(cyl(T([0,0,-.025]),T([0,0,.025]),.0039,.0041),(90,95,100)),(cyl(T([0,0,.025]),T([0,0,.071]),.0022,.0022),(190,30,35))]
    for s in(0,1):
        w=[T([.0145 if s==0 else 0,0 if s==0 else .0145,.055]),T([-.0145 if s==0 else 0,0 if s==0 else -.0145,.055]),T([.0145 if s==0 else 0,0 if s==0 else .0145,.078]),T([-.0145 if s==0 else 0,0 if s==0 else -.0145,.078]),T([0,0,.043])]; n=np.cross(w[1]-w[0],w[2]-w[0]); n/=np.linalg.norm(n); A.append(((np.array(w),np.tile(n,(5,1)),np.array([[0,1,2],[1,3,2],[0,1,4]])),(225,50,45)))
    out=[]
    for (P,N,I),c in A: out.append(dict(P=P,N=N,U=np.zeros((len(P),2)),I=I,T=np.zeros((len(P),4)),col=np.full((4,4,3),c,'u1'),orm=np.full((4,4,3),(255,110,0),'u1'),nrm=np.full((4,4,3),(128,128,255),'u1')))
    return out
def skin(q,J):
    M=np.array(J).reshape(-1,4,4).transpose(0,2,1)@q['IB']; S=np.einsum('vk,vkab->vab',q['W']/q['W'].sum(1,keepdims=True),M[q['J']]); V,N=q['raw']; P=np.einsum('vab,vb->va',S[:,:3,:3],V)+S[:,:3,3]; n=np.einsum('vab,vb->va',S[:,:3,:3],N); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    return dict(P=P,N=n,U=q['U'],I=q['I'],T=gl.tangents(P,n,q['U'],q['I']),col=q['col'],orm=q['orm'],nrm=q['nrm'],**{k:q[k] for k in('_tcol','_torm','_tnrm') if k in q})
def shot(fr,W=390,H=316,cam='pane',z=1.):
    q=model(fr['key']); m=skin(q,fr['J']); parts=[m]
    if fr['dt']: parts+=dart(fr['dt'],1.4)
    for s in fr['sp']: parts+=dart(s)
    P=m['P']; hd=np.array(fr['head']); top=max(P[:,1].max(),hd[1]+.24) if 0 else hd[1]+np.clip((P[q['P'][:,1]>.97][:,1].max()-hd[1]),.24,.7); hp=fr['hips'][1]; sp=max(.4,top-hp); yH=top+.07*sp; yL=hp-.06*sp; cy=(yH+yL)/2; fov=21
    if cam=='pane': a=np.radians(40); Dn=(yH-yL)/2/np.tan(np.radians(fov/2)); c=np.array([hd[0]-Dn*np.cos(a),cy,hd[2]+.1-Dn*np.sin(a)]); at=np.array([hd[0]+.1,cy,hd[2]+.02])
    elif cam=='side': Dn=6; fov=19; c=np.array([hd[0]-Dn,.95,hd[2]-.25]); at=np.array([hd[0],.95,hd[2]-.25])
    elif cam=='full': a=np.radians(40); Dn=6; fov=19; c=np.array([hd[0]-Dn*np.cos(a),.95,hd[2]-Dn*np.sin(a)]); at=np.array([hd[0],.95,hd[2]])
    elif cam=='hand': g=np.array(fr['J'])[0]*0; M=np.array(fr['J']).reshape(-1,4,4); i=q['names'].index('RightHandMiddle1'); g=M[i][3][:3]; a=np.radians(40); c=g+np.array([-np.cos(a),.0,-np.sin(a)])*1.6; at=g; fov=13
    elif cam=='lhand': M=np.array(fr['J']).reshape(-1,4,4); i=q['names'].index('LeftHandMiddle1'); g=M[i][3][:3]; a=np.radians(40); c=g+np.array([-np.cos(a),.0,-np.sin(a)])*1.6; at=g; fov=13
    vd=(c-at)/np.linalg.norm(c-at); rr=np.cross([0,1,0],vd); r=gl.draw(parts,c,at,fov,W,H,key=rr*-.55+np.array([0,.8,0])+vd*.7); [q.__setitem__(k,m[k]) for k in('_tcol','_torm','_tnrm') if k in m]; return r
SEQ=[(0,'pull')]
def run(until):
    """list of oa frames at 60 fps: 700 ms idle, then the sequence; until = (phase,k)"""
    Tm=dict(pull=620,throw=140,follow=460,reset=380); t=0; r=[]
    if until[0]=='stand': return [dict(t=0,phase='stand')]
    if until[0] in('celebrate','sig','miss','defeated'):
        for i in range(40): r.append(dict(t=t,phase='idle',pull=0,k=0)); t+=16.7
        t0=t
        while t-t0<=until[1]*1000: r.append(dict(t=t,phase='idle',pers=until[0],t0=t0)); t+=16.7
        return r
    n=0 if until[0]=='rest' else 60
    for i in range(n): r.append(dict(t=t,phase='idle',pull=0,k=0)); t+=16.7
    if until[0]=='rest': r.append(dict(t=0,phase='idle',pull=0,k=0)); return r
    if until[0]=='idle': return r
    for ph in('pull','throw','follow','reset'):
        N=max(2,int(Tm[ph]/16.7))
        for i in range(N+1):
            k=i/N
            if ph==until[0] and k>until[1]: r.append(dict(t=t,phase=ph,pull=until[1] if ph=='pull' else 1,k=until[1])); return r
            r.append(dict(t=t,phase=ph,pull=k if ph=='pull' else 1,k=k)); t+=16.7
        if ph==until[0]: return r
    return r
def go(keys,states,cams,out='/tmp/lc/p.jpg',W=390,H=316,mods=('/home/claude/wt-look-chars/tc/look/20charpose.js',)):
    spec=dict(mods=list(mods),frames=[dict(key=k,label=str(s),run=run(s)) for k in keys for s in states]); json.dump(spec,open('/tmp/lc/pose/s.json','w')); r=subprocess.run(['node','/tmp/lc/pose/h.js','/tmp/lc/pose/o.json','/tmp/lc/pose/s.json'],capture_output=True,text=True); print(r.stdout[-1500:],r.stderr[-2500:]); F=json.load(open('/tmp/lc/pose/o.json')); rows=[]
    for i in range(0,len(F),len(states)):
        for cam in cams: rows.append(np.hstack([shot(f,W,H,cam) for f in F[i:i+len(states)]]))
    I=Image.fromarray(np.vstack(rows)); d=ImageDraw.Draw(I)
    for i,s in enumerate(states): d.text((i*W+5,4),str(s),fill=(255,255,0))
    I.save(out,quality=90); return F
if __name__=='__main__':
    st=[('rest',0),('idle',0),('pull',.5),('pull',1),('throw',.6),('throw',1),('follow',.12),('follow',1),('reset',.5)]
    if len(sys.argv)>3: st=[tuple([x.split(':')[0],float(x.split(':')[1])]) for x in sys.argv[3].split(',')]
    go(sys.argv[1].split(','),st,sys.argv[2].split(','),W=int(sys.argv[4]) if len(sys.argv)>4 else 300,H=int(int(sys.argv[4])*.81) if len(sys.argv)>4 else 243)
