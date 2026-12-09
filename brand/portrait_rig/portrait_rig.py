import bpy,sys,math
from mathutils import Vector
G={'hayden':'/home/claude/rel642/assets/chars/hayden.glb','matt':'/home/claude/cast3/matt/01_matt_rig_B.glb','aroha':'/home/claude/cast3/cast_graded/02_aroha_graded.glb','tane':'/home/claude/cast3/cast_graded/04_tane_graded.glb','graham':'/home/claude/cast3/cast_graded/03_graham_graded.glb','priya':'/home/claude/cast3/cast_graded/05_priya_graded.glb'}
def portrait(name,out,res=512,H=1.78,span=0.42,dz=0.125):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    sc.render.resolution_x=sc.render.resolution_y=res;sc.eevee.taa_render_samples=24;sc.render.film_transparent=True
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.09,.085,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
    # rig: warm key 3800K upper left front, cool-neutral soft fill right, amber rim behind right
    for loc,col,e,sz in (((-1.1,-1.6,2.5),(1,.84,.68),220,1.6),((1.6,-1.4,1.7),(.80,.86,1),70,2.4),((1.3,1.4,2.1),(1,.72,.45),150,1.2)):
        l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=col;l.size=sz
        o=bpy.data.objects.new('l',l);o.location=loc;sc.collection.objects.link(o)
        o.rotation_euler=(Vector((0,0,1.6))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    before=set(bpy.data.objects.keys());bpy.ops.import_scene.gltf(filepath=G[name]);new=[bpy.data.objects[k] for k in bpy.data.objects.keys() if k not in before]
    dg=bpy.context.evaluated_depsgraph_get();zs=[]
    for o in new:
        if o.type=='MESH':
            e=o.evaluated_get(dg);me=e.to_mesh();zs+=[(o.matrix_world@v.co).z for v in me.vertices]
    zmin,zmax=min(zs),max(zs);s=H/(zmax-zmin)
    root=bpy.data.objects.new('r',None);sc.collection.objects.link(root)
    for o in new:
        if o.parent is None:o.parent=root
    root.scale=(s,s,s);root.location=(0,0,-zmin*s);bpy.context.view_layer.update()
    # head box: top = H; frame head to upper chest
    top=H;cz=top-dz;fov=26;d=span/ (2*math.tan(math.radians(fov/2)))
    cam=bpy.data.cameras.new('c');cam.sensor_fit='HORIZONTAL';cam.sensor_width=36;cam.lens=18/math.tan(math.radians(fov/2))
    co=bpy.data.objects.new('c',cam);co.location=(0,-d,cz);sc.collection.objects.link(co)
    co.rotation_euler=(Vector((0,0,cz))-Vector((0,-d,cz))).to_track_quat('-Z','Y').to_euler();sc.camera=co
    sc.render.filepath=out;bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    portrait(sys.argv[-2],sys.argv[-1]) if len(sys.argv)<5 else portrait(sys.argv[-4],sys.argv[-3],span=float(sys.argv[-2]),dz=float(sys.argv[-1]))

def hero(name,out,resx=780,resy=600,vis=1.10,cy=1.27,fov=30,bg=(.012,.013,.016),key=220):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    sc.render.resolution_x,sc.render.resolution_y=resx,resy;sc.eevee.taa_render_samples=24;sc.render.film_transparent=False;sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(bg[0],bg[1],bg[2],1);w.node_tree.nodes['Background'].inputs[1].default_value=1
    for loc,col,e,sz in (((-1.3,-1.9,2.6),(1,.84,.68),key,1.8),((1.8,-1.6,1.6),(.80,.86,1),70,2.6),((1.5,1.6,2.2),(1,.72,.45),300,1.4)):
        l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=col;l.size=sz
        o=bpy.data.objects.new('l',l);o.location=loc;sc.collection.objects.link(o)
        o.rotation_euler=(Vector((0,0,1.3))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    before=set(bpy.data.objects.keys());bpy.ops.import_scene.gltf(filepath=G[name]);new=[bpy.data.objects[k] for k in bpy.data.objects.keys() if k not in before]
    dg=bpy.context.evaluated_depsgraph_get();zs=[]
    for o in new:
        if o.type=='MESH':
            e=o.evaluated_get(dg);me=e.to_mesh();zs+=[(o.matrix_world@v.co).z for v in me.vertices]
    zmin,zmax=min(zs),max(zs);s=1.78/(zmax-zmin)
    root=bpy.data.objects.new('r',None);sc.collection.objects.link(root)
    for o in new:
        if o.parent is None:o.parent=root
    root.scale=(s,s,s);root.location=(0,0,-zmin*s);bpy.context.view_layer.update()
    # soft floor disc for a contact shadow
    bpy.ops.mesh.primitive_plane_add(size=6,location=(0,0,0));fl=bpy.context.object
    m=bpy.data.materials.new('f');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.06,.065,.075,1);m.node_tree.nodes['Principled BSDF'].inputs[2].default_value=.85;fl.data.materials.append(m)
    d=(vis/2)/math.tan(math.radians(fov/2))
    cam=bpy.data.cameras.new('c');cam.sensor_fit='VERTICAL';cam.sensor_height=24;cam.sensor_width=24;cam.lens=12/math.tan(math.radians(fov/2))
    co=bpy.data.objects.new('c',cam);co.location=(0,-d,cy);sc.collection.objects.link(co)
    co.rotation_euler=(Vector((0,0,cy))-Vector((0,-d,cy))).to_track_quat('-Z','Y').to_euler();sc.camera=co
    sc.render.filepath=out;bpy.ops.render.render(write_still=True)
