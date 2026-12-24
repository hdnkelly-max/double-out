import sys,io,time; sys.path.insert(0,'/home/claude/wt-look-chars/blender/lib')
import glb,gl,numpy as np; from PIL import Image
def part(p,cp=None):
    m=glb.mesh(p); q=glb.mesh(cp) if cp else m; j=q['j']; mt=j['materials'][0]; g=lambda i: np.array(Image.open(io.BytesIO(glb.image(j,q['b'],j['textures'][i]['source']))).convert('RGB'))
    c=g(mt['pbrMetallicRoughness']['baseColorTexture']['index']); n=g(mt['normalTexture']['index']); r=mt['pbrMetallicRoughness'].get('metallicRoughnessTexture'); r=g(r['index']) if r else np.full((4,4,3),(255,220,0),'u1')
    r=r.copy(); r[...,0]=255
    return dict(m,T=gl.tangents(m['P'],m['N'],m['U'],m['I']),col=c,orm=r,nrm=n)
def sheet(parts,W=300,H=300,head=True,flat=False,out='/tmp/lc/v.jpg',angs=(0,40,90)):
    rows=[]
    for q in parts:
        y=q['bones']['Head'][1]; r=[]
        for a in angs:
            t=np.radians(a); cy=(y+1)/2+.01 if head else .5; d=2.2 if head else 4.; at=np.array([0,cy,0]); e=at+np.array([-np.sin(t)*d,.03,np.cos(t)*d]); f=2*np.degrees(np.arctan((1-y)*.68/d)) if head else 2*np.degrees(np.arctan(.54/d))
            r.append(gl.draw([q],e,at,f,W,H,flat=flat))
        rows.append(np.hstack(r))
    Image.fromarray(np.vstack(rows)).save(out,quality=92)
if __name__=='__main__':
    t=time.time(); S='/tmp/lc/src/';H='/tmp/lc/hq/'
    sheet([part(S+'hayden.glb'),part(S+'tpita.glb'),part(S+'tpita.glb',H+'tpita.glb')],420,420); print(time.time()-t)
