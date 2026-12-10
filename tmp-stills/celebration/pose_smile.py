import bpy,sys,math
from mathutils import Matrix,Vector,Euler
sys.path.insert(0,'/home/claude/char27')
import r27
def pose_load():
    bpy.ops.import_scene.gltf(filepath=r27.HG)
    hg=[o for o in bpy.data.objects]
    if SMILE: smile(hg)
    arm=[o for o in hg if o.type=='ARMATURE'][0]
    return hg,arm
SMILE=0
def smile(hg):
    import math as m
    o=[o for o in hg if o.type=='MESH' and len(o.data.vertices)>1000][0]
    for v in o.data.vertices:
        c=v.co
        if c.y>-0.09 or not (0.645<c.z<0.74) or abs(c.x)>0.075: continue
        fz=m.cos(min(1,abs(c.z-0.69)/0.05)*m.pi/2)**2
        fx=m.sin(min(1,abs(c.x)/0.04)*m.pi/2)*(1 if abs(c.x)<0.05 else m.cos(min(1,(abs(c.x)-0.05)/0.025)*m.pi/2)**2)
        c.z+=SMILE*0.018*fx*fz
        c.x+=(1 if c.x>0 else -1)*SMILE*0.006*fx*fz
        c.y+=SMILE*0.006*fx*fz
    o.data.update()
def rot_world(arm,bn,axis,deg):
    pb=arm.pose.bones['mixamorig:'+bn]
    M=Matrix.Rotation(math.radians(deg),4,axis)
    # rotate about the bone head, in armature space
    h=pb.head.copy()
    T=Matrix.Translation(h);Ti=Matrix.Translation(-h)
    pb.matrix=T@M@Ti@pb.matrix
    bpy.context.view_layer.update()
def render_pose(spec,mode,out,res=(780,1040),H=1.80,fov=28,az=1.0):
    sc=r27.setup(res);r27.lights(sc,az=az,key=KEYV)
    hg,arm=pose_load()
    arm.rotation_mode='XYZ'
    bpy.context.view_layer.objects.active=arm
    for bn,axis,deg in spec:rot_world(arm,bn,axis,deg)
    dg=bpy.context.evaluated_depsgraph_get()
    # scale to H using head-top bone and the lowest foot vertex
    ztop=max((o.evaluated_get(dg).to_mesh() and 0) for o in []) if False else None
    return sc,hg,arm
def frame_and_render(sc,hg,arm,mode,out,res,H=1.80,fov=28):
    dg=bpy.context.evaluated_depsgraph_get();zs=[]
    for o in hg:
        if o.type=='MESH':
            e=o.evaluated_get(dg);me=e.to_mesh();zs+=[(o.matrix_world@v.co).z for v in me.vertices]
    zmin=min(zs)
    s=H/(REST[1]-REST[0]);zmin=REST[0]
    root=bpy.data.objects.new('r',None);sc.collection.objects.link(root)
    for o in hg:
        if o.parent is None:o.parent=root
    root.scale=(s,s,s);root.location=(0,0,-zmin*s);bpy.context.view_layer.update()
    if mode=='full': vis=H*1.22;cz=H*0.56
    elif mode=='waist': vis=H*0.74;cz=H-vis*0.40
    else: vis=H*0.27;cz=H-vis*0.50-0.015
    d=vis/(2*math.tan(math.radians(fov/2)))
    cam=bpy.data.cameras.new('c');cam.sensor_fit='VERTICAL';cam.sensor_height=24;cam.lens=12/math.tan(math.radians(fov/2))
    co=bpy.data.objects.new('c',cam);co.location=(0,-d,cz);sc.collection.objects.link(co)
    co.rotation_euler=(Vector((0,0,cz))-co.location).to_track_quat('-Z','Y').to_euler();sc.camera=co
    sc.render.filepath=out;bpy.ops.render.render(write_still=True)
def go(spec,mode,out,res=(520,700)):
    sc,hg,arm=render_pose(spec,mode,out,res)
    frame_and_render(sc,hg,arm,mode,out,res)

def fist(arm,side):
    for f in ('Index','Middle','Ring','Pinky'):
        for k,a in ((1,75),(2,85),(3,60)):
            pb=arm.pose.bones[f'mixamorig:{side}Hand{f}{k}'];pb.rotation_mode='XYZ';pb.rotation_euler=(math.radians(a*FS),0,0)
    for k,a in ((1,25),(2,35)):
        pb=arm.pose.bones[f'mixamorig:{side}HandThumb{k}'];pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,math.radians(a*FS*TH))
FS=1
KEYV=260
TH=1.0
REST=(0,1)
def go2(spec,mode,out,res,fists=True,fs=1):
    global FS,REST;FS=fs
    sc,hg,arm=render_pose([],mode,out,res)
    dg0=bpy.context.evaluated_depsgraph_get();z0=[]
    for o in hg:
        if o.type=='MESH':
            e=o.evaluated_get(dg0);me=e.to_mesh();z0+=[(o.matrix_world@v.co).z for v in me.vertices]
    REST=(min(z0),max(z0))
    if fists:
        fist(arm,'Left');fist(arm,'Right');bpy.context.view_layer.update()
    for bn,axis,deg in spec:rot_world(arm,bn,axis,deg)
    frame_and_render(sc,hg,arm,mode,out,res)
