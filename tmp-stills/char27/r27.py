import bpy,sys,math,json
from mathutils import Vector
HG='/home/claude/rel642/assets/chars/hayden.glb';AN='/home/claude/rel642/assets/anims.glb'
def setup(res):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    sc.render.resolution_x,sc.render.resolution_y=res;sc.eevee.taa_render_samples=48;sc.render.film_transparent=True
    sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.16,.09,.05,1);w.node_tree.nodes['Background'].inputs[1].default_value=.35
    return sc
def lights(sc,key=260,fill=45,rim=190,bounce=28,az=1.0):
    # Tui Shed plate: warm bulb above (2900K), teal dado/window fill from the left, amber rim from behind, rug bounce from below
    for loc,col,e,sz in (((1.3*az,-1.7,2.9),(1,.71,.42),key,1.5),((-1.9,-1.4,1.0),(.45,.62,.66),fill,2.6),((-1.3,1.6,2.3),(1,.63,.29),rim,1.2),((0,-.9,.08),(1,.50,.28),bounce,1.8)):
        l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=col;l.size=sz
        o=bpy.data.objects.new('l',l);o.location=loc;sc.collection.objects.link(o)
        o.rotation_euler=(Vector((0,0,1.0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def load(action,frame):
    bpy.ops.import_scene.gltf(filepath=HG)
    hg=[o for o in bpy.data.objects]
    bpy.ops.import_scene.gltf(filepath=AN)
    arms=[o for o in bpy.data.objects if o.type=='ARMATURE']
    mine=arms[0]
    # remove second import's objects except actions
    for o in list(bpy.data.objects):
        if o not in hg:bpy.data.objects.remove(o,do_unlink=True)
    ac=bpy.data.actions.get(action)
    if not mine.animation_data:mine.animation_data_create()
    mine.animation_data.action=ac
    try:
        mine.animation_data.action_slot=ac.slots[0]
    except Exception as e: print('SLOT',e)
    return hg,mine,ac
def render(action,frame,mode,out,res=(780,1040),H=1.80,fov=28,camh=None,az=1.0):
    sc=setup(res);lights(sc,az=az)
    hg,arm,ac=load(action,frame)
    fr=ac.frame_range
    f=fr[0]+(fr[1]-fr[0])*frame if isinstance(frame,float) and frame<=1 else frame
    sc.frame_set(int(f));bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get();zs=[]
    for o in hg:
        if o.type=='MESH':
            e=o.evaluated_get(dg);me=e.to_mesh();zs+=[(o.matrix_world@v.co).z for v in me.vertices]
    zmin,zmax=min(zs),max(zs);s=H/(zmax-zmin)
    root=bpy.data.objects.new('r',None);sc.collection.objects.link(root)
    for o in hg:
        if o.parent is None:o.parent=root
    root.scale=(s,s,s);root.location=(0,0,-zmin*s);bpy.context.view_layer.update()
    top=H
    if mode=='full': vis=H*1.06;cz=H*0.50
    elif mode=='waist': vis=H*0.56;cz=H-vis*0.50-0.02   # head top near frame top, cut at hip
    else: vis=H*0.27;cz=H-vis*0.50-0.015              # bust
    asp=res[0]/res[1]
    d=vis/(2*math.tan(math.radians(fov/2)))
    cam=bpy.data.cameras.new('c');cam.sensor_fit='VERTICAL';cam.sensor_height=24;cam.lens=12/math.tan(math.radians(fov/2))
    co=bpy.data.objects.new('c',cam);co.location=(0,-d,cz if camh is None else camh);sc.collection.objects.link(co)
    co.rotation_euler=(Vector((0,0,cz))-co.location).to_track_quat('-Z','Y').to_euler();sc.camera=co
    sc.render.filepath=out;bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:]
    render(a[0],float(a[1]),a[2],a[3],res=(int(a[4]),int(a[5])) if len(a)>5 else (780,1040))
