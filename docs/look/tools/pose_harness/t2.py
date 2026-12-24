import sys,os; sys.path.insert(0,'/tmp/lc')
from t1 import *; from PIL import ImageDraw
K="hayden taroha tbenrobb tbigmal tblair tcody tdave tdavid tfallon tgaz tgene tgraham thaupai thone tjonny tjosh tkane tkayden tlee tmaree tmatt tpete tpita tpriya trangi tscott tshazza ttama ttane".split()
def src(k):
    if k=='hayden': return part('/tmp/lc/src/hayden.glb')
    h='/tmp/lc/hq/%s.glb'%k
    if k in('tgene',) or not os.path.exists(h): return part('/tmp/lc/src/%s.glb'%k)
    return part('/tmp/lc/src/%s.glb'%k,h)
def heads(get,out,keys=K,W=260,cols=5,angs=(0,40),flat=False):
    im=[]
    for k in keys:
        q=get(k); y=q['bones']['Head'][1]; r=[]
        for a in angs:
            t=np.radians(a); cy=(y+1)/2+.0; d=2.4; at=np.array([0,cy,0]); e=at+np.array([-np.sin(t)*d,.03,np.cos(t)*d]); r.append(gl.draw([q],e,at,2*np.degrees(np.arctan((1-y)*.62/d)),W,W,flat=flat))
        I=Image.fromarray(np.hstack(r)); ImageDraw.Draw(I).text((4,4),k,fill=(255,255,0)); im.append(I)
    w,h=im[0].size; n=-(-len(im)//cols); S=Image.new('RGB',(w*cols,h*n))
    for i,x in enumerate(im): S.paste(x,(i%cols*w,i//cols*h))
    S.save(out,quality=90)
if __name__=='__main__': heads(src,'/tmp/lc/v1.jpg',K[:15],cols=3); heads(src,'/tmp/lc/v2.jpg',K[15:],cols=3)
