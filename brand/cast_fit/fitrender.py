import bpy,sys,math,json
from mathutils import Vector
C={'matt':'/home/claude/cast3/slim/m_e.glb','aroha':'out/02_aroha_rig.glb','graham':'out/03_graham_rig.glb','tane':'out/04_tane_rig.glb','priya':'out/05_priya_rig.glb','gene':'out/06_gene_rig65.glb'}
def scene(res,fov,cam_loc,cam_target,chars,heights,xs,yaw,out,lens_fov_h=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    sc.render.resolution_x,sc.render.resolution_y=res;sc.eevee.taa_render_samples=12;sc.render.film_transparent=False
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.07,.09,.085,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
    # floor
    bpy.ops.mesh.primitive_plane_add(size=30,location=(0,0,0));fl=bpy.context.object
    m=bpy.data.materials.new('f');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.05,.06,.055,1);m.node_tree.nodes['Principled BSDF'].inputs[2].default_value=.9;fl.data.materials.append(m)
    for loc,col,e in (((2.5,-3,3.2),(1,.85,.65),700),((-3,-2,1.8),(.7,.8,1),220),((0,-2.5,.6),(1,.9,.8),120)):
        l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=col;l.size=2.5
        o=bpy.data.objects.new('l',l);o.location=loc;sc.collection.objects.link(o)
        o.rotation_euler=(Vector((0,0,1.2))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    for n,h,x in zip(chars,heights,xs):
        before=set(bpy.data.objects.keys());bpy.ops.import_scene.gltf(filepath=C[n]);new=[bpy.data.objects[k] for k in bpy.data.objects.keys() if k not in before]
        arm=[o for o in new if o.type=='ARMATURE'][0]
        dg=bpy.context.evaluated_depsgraph_get();zs=[]
        for o in new:
            if o.type=='MESH':
                e=o.evaluated_get(dg);me=e.to_mesh();zs+=[(o.matrix_world@v.co).z for v in me.vertices]
        zmin,zmax=min(zs),max(zs);s=h/(zmax-zmin)
        root=bpy.data.objects.new('r',None);sc.collection.objects.link(root)
        for o in new:
            if o.parent is None: o.parent=root
        root.scale=(s,s,s);root.location=(x,0,-zmin*s);root.rotation_euler=(0,0,math.radians(yaw))
    cam=bpy.data.cameras.new('c');cam.sensor_fit='HORIZONTAL';cam.sensor_width=36;cam.lens=18/math.tan(math.radians(fov/2));co=bpy.data.objects.new('c',cam);co.location=cam_loc;sc.collection.objects.link(co)
    co.rotation_euler=(Vector(cam_target)-Vector(cam_loc)).to_track_quat('-Z','Y').to_euler();sc.camera=co
    sc.render.filepath=out;bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    mode=sys.argv[-1]
    names=list(C)
    cur={n:1.78 for n in names}
    prop={'matt':1.80,'aroha':1.70,'graham':1.72,'tane':1.86,'priya':1.68,'gene':1.78}
    if mode=='match':
        for tag,H in(('current',cur),):
            for n in names:
                # match pane 390x326 @2x, FOV 50 horizontal, 3/4 side-on, framing B (mid-thigh up), camera at 1.36 m height
                scene((780,652),50,(0.5,-1.2,1.3),(0,0,1.3),[n],[H[n]],[0],55,f'/home/claude/cast3/fit/{tag}_{n}.png')
    else:
        for tag,H in(('current',cur),('proposed',prop)):
            xs=[(i-2.5)*0.85 for i in range(6)]
            scene((1800,700),55,(0,-5.0,1.05),(0,0,1.0),names,[H[n] for n in names],xs,0,f'/home/claude/cast3/fit/lineup_{tag}.png')
