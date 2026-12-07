import bpy,numpy as np,sys
G={'hayden_skin':.97,'hayden_hair':.90,'hayden_cloth':.84}
def run(out,grade=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath='/home/claude/char/hayden_v4_grip.glb')
    if grade:
        for m in bpy.data.materials:
            g=G.get(m.name)
            if not g or not m.use_nodes: continue
            bsdf=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
            for l in bsdf.inputs['Base Color'].links:
                n=l.from_node
                if n.type=='TEX_IMAGE':
                    img=n.image;arr=np.array(img.pixels[:],dtype=np.float32).reshape(img.size[1],img.size[0],4)
                    rgb=np.clip(arr[...,:3],0,1)**(1/2.2)          # to display space
                    rgb=rgb**g                                       # lift
                    if m.name=='hayden_skin':
                        l2=rgb.mean(2,keepdims=True);rgb=np.clip(l2+(rgb-l2)*1.04,0,1)
                    arr[...,:3]=rgb**2.2;img.pixels=arr.ravel().tolist();img.pack()
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_skins=True,export_animations=False,export_yup=True,export_image_format='JPEG',export_jpeg_quality=88)
run('/home/claude/cast3/matt/hayden_v4_grip_lit.glb')
