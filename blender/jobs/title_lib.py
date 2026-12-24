# TOPS title key art: shared helpers (figures, poses, darts, materials). Used by title_*.py. bpy 5.3.
import bpy, os, math, random
from mathutils import Vector, Matrix, Quaternion
R_=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')); SITE=os.environ.get('SITE') or os.path.join(R_,'_site'); OUT=os.environ.get('OUT') or os.path.join(R_,'blend_out')   # the workflow sets both for the first command on a RENDER line only
M='mixamorig:'
def reset(samples=64,w=480,h=960,transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; r=sc.render; r.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.02
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=3; c.transparent_max_bounces=24; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=6
    r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; r.film_transparent=transparent; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA' if transparent else 'RGB'
    sc.view_settings.view_transform='AgX'
    try: sc.view_settings.look='AgX - Medium High Contrast'
    except Exception as e: print('look',e)
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True
    return sc
def world(col,s): n=bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value=(*col,1); n.inputs[1].default_value=s
def mat(name,col=(.5,.5,.5),rough=.5,metal=0,emit=None,es=0,coat=0,sheen=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=es
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08
    if sheen: b.inputs['Sheen Weight'].default_value=sheen
    return m
def link(o,coll=None): (coll or bpy.context.scene.collection).objects.link(o); return o
def mesh(name,v,f,m=None,coll=None,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update()
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return link(bpy.data.objects.new(name,me),coll)
def box(name,c,s,m,coll=None,bev=0,rot=None):
    x,y,z=[k/2 for k in s]; v=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=mesh(name,v,f,m,coll); o.location=c
    if rot: o.rotation_euler=rot
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    return o
def lathe(name,prof,m,n=32,coll=None,smooth=True):
    """profile [(radius, z)...] around Z"""
    v=[];f=[]
    for r,z in prof:
        for i in range(n): a=2*math.pi*i/n; v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    return mesh(name,v,f,m,coll,smooth)
def look(o,t): o.rotation_euler=(Vector(t)-Vector(o.location)).to_track_quat('-Z','Y').to_euler()
def area(name,loc,to,e,size,col=(1,1,1),size_y=None,spread=None):
    l=bpy.data.lights.new(name,'AREA'); l.energy=e; l.color=col; l.size=size
    if size_y: l.shape='RECTANGLE'; l.size_y=size_y
    if spread: l.spread=math.radians(spread)
    o=link(bpy.data.objects.new(name,l)); o.location=loc; look(o,to); return o
def spot(name,loc,to,e,deg,col=(1,1,1),blend=.4,r=.1):
    l=bpy.data.lights.new(name,'SPOT'); l.energy=e; l.color=col; l.spot_size=math.radians(deg); l.spot_blend=blend; l.shadow_soft_size=r
    o=link(bpy.data.objects.new(name,l)); o.location=loc; look(o,to); return o
def cam(loc,lens,sx=0,sy=0,focus=None,f=1.0,pitch=0):
    c=bpy.data.cameras.new('cam'); c.lens=lens; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.shift_x=sx; c.shift_y=sy; c.clip_end=500
    if focus: c.dof.use_dof=True; c.dof.focus_distance=focus; c.dof.aperture_fstop=f; c.dof.aperture_blades=0
    o=link(bpy.data.objects.new('cam',c)); o.location=loc; o.rotation_euler=(math.pi/2+math.radians(pitch),0,0); bpy.context.scene.camera=o; return o
def render(name):
    sc=bpy.context.scene; sc.render.filepath=os.path.join(OUT,name)
    if os.environ.get('DRY'): bpy.context.view_layer.update(); print('>> dry ok',name,len(bpy.data.objects)); return
    bpy.ops.render.render(write_still=True); print('>> rendered',name,flush=True)

# ---- figures
def shrink(px):
    for i in bpy.data.images:
        if i.size[0]>px and i.size[1]>px: i.scale(px,px)
def load(name,scale=1.78):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SITE,'assets/chars',name+'.glb')); new=[o for o in bpy.data.objects if o not in before]
    for o in [o for o in new if o.name.startswith('Icosphere')]: new.remove(o); bpy.data.objects.remove(o)
    arm=[o for o in new if o.type=='ARMATURE'][0]; me=[o for o in new if o.type=='MESH'][0]
    if arm.animation_data: arm.animation_data_clear()
    for pb in arm.pose.bones: pb.rotation_mode='QUATERNION'; pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
    root=link(bpy.data.objects.new(name+'_root',None))
    for o in new:
        if o.parent is None: o.parent=root
    root.scale=(scale,)*3; bpy.context.view_layer.update()
    return root,arm,me
CH={'RightArm':'RightForeArm','RightForeArm':'RightHand','RightHand':'RightHandMiddle1','LeftArm':'LeftForeArm','LeftForeArm':'LeftHand','LeftHand':'LeftHandMiddle1','Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','Neck':'Head','Head':'HeadTop_End',
 'RightUpLeg':'RightLeg','RightLeg':'RightFoot','LeftUpLeg':'LeftLeg','LeftLeg':'LeftFoot','LeftShoulder':'LeftArm','RightShoulder':'RightArm'}
def turn(arm,b,q):
    """rotate bone b by quaternion q given in the figure's own axes (x = its left, -y = forward, z = up), about its head"""
    pb=arm.pose.bones[M+b]; R=arm.matrix_world.to_3x3().normalized(); A=(R.inverted()@q.to_matrix()@R).to_4x4(); h=pb.head.copy()
    pb.matrix=Matrix.Translation(h)@A@Matrix.Translation(-h)@pb.matrix; bpy.context.view_layer.update()
def aim(arm,b,d,part=1.0):
    pb=arm.pose.bones[M+b]; ch=arm.pose.bones[M+CH[b]]; R=arm.matrix_world.to_3x3().normalized(); cur=(R@(ch.head-pb.head)).normalized(); q=cur.rotation_difference(Vector(d).normalized())
    if part<1: q=Quaternion().slerp(q,part)
    turn(arm,b,q)
def ax(axis,deg): return Quaternion({'x':(1,0,0),'y':(0,1,0),'z':(0,0,1)}[axis],math.radians(deg))
GRIP={'Index1':.6,'Index2':.9,'Index3':.35,'Middle1':.55,'Middle2':.85,'Middle3':.4,'Ring1':.9,'Ring2':1.0,'Ring3':.55,'Pinky1':1.0,'Pinky2':1.05,'Pinky3':.6}
FIST={k+str(i):v for k in('Index','Middle','Ring','Pinky') for i,v in((1,1.35),(2,1.5),(3,1.0))}
def fingers(arm,side,tab,thumb=(.52,.73,.42)):
    for k,a in tab.items(): arm.pose.bones[M+side+'Hand'+k].rotation_quaternion=Quaternion((1,0,0),a)
    s=1 if side=='Right' else -1
    for i,a in enumerate(thumb): arm.pose.bones[M+side+'HandThumb'+str(i+1)].rotation_quaternion=Quaternion((0,1,0),s*a)
    bpy.context.view_layer.update()
def wpos(arm,b): return arm.matrix_world@arm.pose.bones[M+b].head
def tune(me,rough=None,normal=None,spec=None,sss=.06):
    """skin and cloth react to light: no emissive copy of the colour map"""
    for s in me.material_slots:
        for n in s.material.node_tree.nodes:
            if n.type=='BSDF_PRINCIPLED':
                for l in list(n.inputs['Emission Color'].links): s.material.node_tree.links.remove(l)
                n.inputs['Emission Strength'].default_value=0
                n.inputs['Metallic'].default_value=0
                for l in list(n.inputs['Metallic'].links): s.material.node_tree.links.remove(l)
                if sss: n.inputs['Subsurface Weight'].default_value=sss; n.inputs['Subsurface Radius'].default_value=(.02,.008,.004); n.inputs['Subsurface Scale'].default_value=1
                r_=n.inputs['Roughness']; mx=s.material.node_tree.nodes.new('ShaderNodeMath'); mx.operation='MAXIMUM'; mx.inputs[1].default_value=.44   # satin, never wet: no glints under the eyes
                if r_.links: s.material.node_tree.links.new(r_.links[0].from_socket,mx.inputs[0])
                else: mx.inputs[0].default_value=r_.default_value
                s.material.node_tree.links.new(mx.outputs[0],r_)
                if spec is not None: n.inputs['Specular IOR Level'].default_value=spec
def frozen(arm,me,name):
    dg=bpy.context.evaluated_depsgraph_get(); ev=me.evaluated_get(dg); nm=bpy.data.meshes.new_from_object(ev,depsgraph=dg); nm.name=name; nm.transform(me.matrix_world)
    return nm

# ---- a steel-tip dart, point towards +Z tip at origin; total length ~0.17 (real), pass scale
def dart(flight=(.75,.02,.03),scale=1.0,coll=None,barrel=(.62,.6,.57),flight2=None):
    e=link(bpy.data.objects.new('dart',None),coll); st=mat('steel',(.75,.76,.78),.18,1); tg=mat('tung',barrel,.28,1); sh=mat('shaft',(.02,.02,.022),.3,0,coat=.6)
    fl=mat('flight',flight,.32,0,coat=.5); bs=fl.node_tree.nodes['Principled BSDF']; bs.inputs['Transmission Weight'].default_value=0
    P=[]
    P.append(lathe('pt',[(0.0001,0),(.0011,-.006),(.00115,-.032)],st,20,coll))
    pr=[(.0012,-.030),(.0024,-.031),(.0031,-.034)]; z=-.036
    while z>-.078: pr+=[(.00325,z),(.00325,z-.0011),(.0027,z-.0013),(.0027,z-.0019)]; z-=.0021
    pr+=[(.0031,-.080),(.0026,-.084),(.0022,-.085)]
    P.append(lathe('br',pr,tg,28,coll,False))
    P.append(lathe('sh',[(.0022,-.0845),(.0026,-.086),(.0021,-.090),(.0021,-.124),(.0025,-.126),(.0025,-.130)],sh,20,coll))
    for k in range(4):
        a=k*math.pi/2+math.pi/4; c,s=math.cos(a),math.sin(a); pts=[(.001,-.122),(.0085,-.130),(.0185,-.142),(.0195,-.150),(.0185,-.162),(.001,-.166)]
        v=[(r*c,r*s,zz) for r,zz in pts]; o=mesh('fl',v,[tuple(range(len(v)))],fl,coll); sd=o.modifiers.new('s','SOLIDIFY'); sd.thickness=.0004; P.append(o)
    for o in P: o.parent=e
    e.scale=(scale,)*3; return e
def point(o,tip,dirv,roll=0):
    """dart tip at `tip`, pointing along dirv"""
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(dirv).normalized().to_track_quat('Z','Y')@Quaternion((0,0,1),roll); o.location=tip
