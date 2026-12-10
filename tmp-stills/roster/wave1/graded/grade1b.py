import bpy,math,sys,random,numpy as np
from mathutils import Vector
from mathutils.interpolate import poly_3d_calc
sys.path.insert(0,'/home/claude/cast3')
R=512;H=1.78;span=0.42;dz=0.125
def setup(path):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
    before=set(bpy.data.objects.keys());bpy.ops.import_scene.gltf(filepath=path)
    new=[bpy.data.objects[k] for k in bpy.data.objects.keys() if k not in before]
    dg=bpy.context.evaluated_depsgraph_get();zs=[]
    for o in new:
        if o.type=='MESH':
            e=o.evaluated_get(dg);me=e.to_mesh();zs+=[(o.matrix_world@v.co).z for v in me.vertices]
    zmin,zmax=min(zs),max(zs);s=H/(zmax-zmin)
    root=bpy.data.objects.new('r',None);sc.collection.objects.link(root)
    for o in new:
        if o.parent is None:o.parent=root
    root.scale=(s,s,s);root.location=(0,0,-zmin*s);bpy.context.view_layer.update()
    fov=26;d=span/(2*math.tan(math.radians(fov/2)));cz=H-dz
    f=18/math.tan(math.radians(fov/2))
    cam=Vector((0,-d,cz))
    mesh=[o for o in new if o.type=='MESH' and len(o.data.vertices)>1000][0]
    return mesh,cam,f
def ray(mesh,cam,f,px,py):
    x=(px/R-0.5)*36;y=(0.5-py/R)*36
    dirw=Vector((x,f,y)).normalized()   # camera looks +y world; x right, y up
    inv=mesh.matrix_world.inverted()
    o=inv@cam;dl=(inv.to_3x3()@dirw).normalized()
    ok,loc,n,fi=mesh.ray_cast(o,dl)
    if not ok:return None
    me=mesh.data;poly=me.polygons[fi];uvl=me.uv_layers.active.data
    vs=[me.vertices[me.loops[i].vertex_index].co for i in poly.loop_indices]
    w=poly_3d_calc(vs,loc)
    u=sum(w[i]*uvl[li].uv[0] for i,li in enumerate(poly.loop_indices));v=sum(w[i]*uvl[li].uv[1] for i,li in enumerate(poly.loop_indices))
    return u,v,(mesh.matrix_world@loc)
def stamp(acc,u,v,rad,col,a):
    Hh,W=2048,2048;cx=u*W;cy=v*Hh
    x0,x1=int(max(0,cx-rad-1)),int(min(W,cx+rad+2));y0,y1=int(max(0,cy-rad-1)),int(min(Hh,cy+rad+2))
    yy,xx=np.mgrid[y0:y1,x0:x1];dd=np.sqrt((xx-cx)**2+(yy-cy)**2)
    m=np.clip(1-dd/rad,0,1)**0.7*a
    return (y0,y1,x0,x1,m,col)
def apply_layers(img_arr,layers):
    for (y0,y1,x0,x1,m,col) in layers:
        if y1<=y0 or x1<=x0: continue
        reg=img_arr[y0:y1,x0:x1,:3];mm=m[...,None]
        img_arr[y0:y1,x0:x1,:3]=reg*(1-mm)+np.array(col)*mm
def skinmask(srgb):
    r,g,b=srgb[...,0],srgb[...,1],srgb[...,2];mx=srgb.max(2);mn=srgb.min(2);sat=(mx-mn)/(mx+1e-4)
    return ((r>g)&(g>b)&(sat>.18)&(r>.30)&(mx>.35)).astype(np.float32)
def run(name,src,out,fn):
    mesh,cam,f=setup(src)
    mat=mesh.data.materials[0];img=None
    for n in mat.node_tree.nodes:
        if n.type=='TEX_IMAGE' and n.image and 'basecolor' in n.image.name: img=n.image
    W,Hh=img.size;arr=np.array(img.pixels[:],dtype=np.float32).reshape(Hh,W,4)
    srgb=np.clip(arr[...,:3],0,1)**(1/2.2)
    srgb=fn(mesh,cam,f,srgb,W,Hh)
    arr[...,:3]=np.clip(srgb,0,1)**2.2
    img.pixels=arr.ravel().tolist();img.pack()
    for o in bpy.data.objects:
        if o.name=='r': o.scale=(1,1,1);o.location=(0,0,0)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_skins=True,export_animations=False,export_yup=True,export_image_format='JPEG',export_jpeg_quality=90)
def regrade_skin(srgb,target,strength=0.9,mesh=None,cam=None,f=None,pts=((255,200),(190,330),(325,330),(255,310)),pw=0.75,tol=0.16):
    W,Hh=srgb.shape[1],srgb.shape[0];refs=[]
    for (px,py) in pts:
        h=ray(mesh,cam,f,px,py)
        if h:
            ix=int(h[0]*W)%W;iy=int(h[1]*Hh)%Hh;refs.append(srgb[max(0,iy-2):iy+3,max(0,ix-2):ix+3].reshape(-1,3).mean(0))
    ref=np.median(np.array(refs),0)
    dist=np.sqrt(((srgb-ref)**2).sum(2));k=np.clip(1.25-dist/tol,0,1);k=np.minimum(k,1.0)
    from PIL import Image as _I,ImageFilter as _F
    k=np.asarray(_I.fromarray((k*255).astype(np.uint8)).filter(_F.GaussianBlur(5))).astype(np.float32)[...,None]/255
    gain=(np.array(target)/np.maximum(ref,1e-3))**pw
    out=srgb*(1-k*strength)+np.clip(srgb*gain,0,1)*k*strength
    print('skin ref',ref,'target',target,'gain',gain,'mask frac',float(k.mean()));return out
def lisa(mesh,cam,f,s,W,Hh):
    return regrade_skin(s,hexn('#a8693f'),0.92,mesh,cam,f,pts=((240,215),(150,425),(340,415),(235,385)),pw=0.85,tol=0.34)
def hexn(h):return np.array([int(h[i:i+2],16)/255 for i in (1,3,5)])
def tama(mesh,cam,f,s,W,Hh):
    s=regrade_skin(s,hexn('#8a5634'),0.92,mesh,cam,f)
    lay=[]
    p0=(344,238);p1=(327,284);n=22
    for i in range(n+1):
        t=i/n;px=p0[0]+(p1[0]-p0[0])*t;py=p0[1]+(p1[1]-p0[1])*t
        h=ray(mesh,cam,f,px,py)
        if h: lay.append(stamp(None,h[0],h[1],2.6,(0.80,0.58,0.46),0.85))
    apply_layers(s,lay);return s
def dave(mesh,cam,f,s,W,Hh):
    s=regrade_skin(s,hexn('#b97a4b'),0.85,mesh,cam,f,pw=0.5625)
    lay=[]
    for ex in (200,310):
        for dx in range(-20,21,3):
            for dy,(a) in ((-9,.9),(-6,.95),(-3,.9),(0,.75)):
                h=ray(mesh,cam,f,ex+dx,293+dy)
                if h:
                    # lid colour: skin
                    ix=int(h[0]*W)%W;iy=int(h[1]*Hh)%Hh;col=s[iy,ix]*0.0+hexn('#a8704a')
                    lay.append(stamp(None,h[0],h[1],3.2,col,a))
        # dark lash line along lid edge
        for dx in range(-19,20,2):
            h=ray(mesh,cam,f,ex+dx,293+ (0 if abs(dx)<14 else -1))
            if h: lay.append(stamp(None,h[0],h[1],1.7,(0.10,0.07,0.06),0.75))
    apply_layers(s,lay);return s
def gaz(mesh,cam,f,s,W,Hh):
    random.seed(7);lay=[]
    zones=[((135,215,240,335),130),((300,385,240,335),130),((228,285,258,318),80),((175,335,175,212),40),((200,310,330,350),0)]
    for (x0,x1,y0,y1),cnt in zones:
        for _ in range(cnt):
            px=random.uniform(x0,x1);py=random.uniform(y0,y1)
            h=ray(mesh,cam,f,px,py)
            if not h:continue
            ix=int(h[0]*W)%W;iy=int(h[1]*Hh)%Hh
            if skinmask(s[iy:iy+1,ix:ix+1])[0,0]<0.5: continue
            c=np.array([0.70,0.42,0.28])*random.uniform(.85,1.1)
            lay.append(stamp(None,h[0],h[1],random.uniform(1.8,3.0),c,random.uniform(.40,.62)))
    apply_layers(s,lay);return s
def shazza(mesh,cam,f,s,W,Hh):
    lay=[];hairline=190
    for py in range(100,hairline+8,3):
        for px in range(120,392,3):
            h=ray(mesh,cam,f,px,py)
            if not h:continue
            ix=int(h[0]*W)%W;iy=int(h[1]*Hh)%Hh
            c=s[iy,ix]
            if skinmask(s[iy:iy+1,ix:ix+1])[0,0]>0.5 and py>hairline-25: continue
            t=np.clip((hairline+8-py)/70.0,0,1)      # 1 at hairline, 0 at 70px above
            a=0.62*(1-t)**0.0*np.clip(1.1-t*1.15,0,1)
            if a<=0.05:continue
            col=np.array([0.36,0.27,0.17])
            lay.append(stamp(None,h[0],h[1],4.2,col,a))
    apply_layers(s,lay);return s
if __name__=='__main__':
    which=sys.argv[-1]
    cfg={'tama':('13_tama_rig',tama),'dave':('11_dave_rig',dave),'gaz':('12_gaz_rig',gaz),'shazza2':('10_shazza_v2_rig',shazza),'lisa':('lisa/14_lisa_rig',lisa)}[which]
    import os;os.makedirs('/home/claude/wave1/graded',exist_ok=True)
    run(which,'/home/claude/wave1/%s.glb'%cfg[0],'/home/claude/wave1/graded/%s_g.glb'%cfg[0],cfg[1]);print('DONE')
