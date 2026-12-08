import bpy,numpy as np,sys,os
from PIL import Image
src=sys.argv[1]
def grade_base(path,outp,var):
    im=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)/255
    r,g,b=im[...,0],im[...,1],im[...,2]
    mx=im.max(2);mn=im.min(2);sat=(mx-mn)/(mx+1e-4)
    skin=((r>g)&(g>b)&(sat>.18)&(r>.35)).astype(np.float32)           # warm, saturated, bright = skin/hair
    hair=skin*((r-b)>.35)*(mx<.8)
    gm={'A':.80,'B':.72,'T':.90,'G':.86}[var]
    out=im**gm                                                         # lift all (dark read)
    # skin: warmer, slightly more saturated, a touch of lift, less flat
    lum=out.mean(2,keepdims=True)
    warm=np.stack([out[...,0]*(1.03 if var!='T' else 1.0),out[...,1]*1.0,out[...,2]*(.97 if var!='T' else 1.0)],2)
    sk=np.clip(lum+(warm-lum)*1.12,0,1)
    sk=sk*(1.04 if var!='T' else 1.0)
    k=skin[...,None]
    out=out*(1-k)+sk*k
    hk=hair[...,None];l2=out.mean(2,keepdims=True);out=out*(1-hk)+(l2+(out-l2)*0.92)*hk
    # shirt grey (low sat, mid-dark) -> a bit brighter and cooler for readable separation; trousers lifted separately
    low=((sat<.12)&(mx>.2)).astype(np.float32)[...,None]
    out=out*(1-low)+np.clip(out*1.10,0,1)*low
    Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(outp)
def run(var):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        bsdf=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
        # base colour
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE' and n.image:
                nm=n.image.name
                if bsdf.inputs['Base Color'].links and bsdf.inputs['Base Color'].links[0].from_node==n:
                    p='/tmp/mb_in.jpg';n.image.save_render(p) if False else None
                    img=n.image
                    arr=np.array(img.pixels[:],dtype=np.float32).reshape(img.size[1],img.size[0],4)[::-1]
                    # operate in linear->keep as stored: do grading in gamma space via PIL path
                    Image.fromarray((np.clip(arr[...,:3],0,1)**(1/2.2)*255).astype(np.uint8)).save('/tmp/mb_in.png')
                    grade_base('/tmp/mb_in.png','/tmp/mb_out.png',var)
                    g=(np.asarray(Image.open('/tmp/mb_out.png')).astype(np.float32)/255)**2.2
                    a=np.dstack([g,np.ones(g.shape[:2],np.float32)])[::-1]
                    img.pixels=a.ravel().tolist();img.pack()
        # waxy: kill metallic, rougher
        bsdf.inputs['Metallic'].default_value=0
        for l in list(bsdf.inputs['Metallic'].links): m.node_tree.links.remove(l)
        rl=bsdf.inputs['Roughness'].links
        if rl:
            # clamp roughness range to >=0.62 via math node
            mn=m.node_tree.nodes.new('ShaderNodeMath');mn.operation='MAXIMUM';mn.inputs[1].default_value=0.68
            src_s=rl[0].from_socket;m.node_tree.links.remove(rl[0]);m.node_tree.links.new(src_s,mn.inputs[0]);m.node_tree.links.new(mn.outputs[0],bsdf.inputs['Roughness'])
    bpy.ops.export_scene.gltf(filepath=sys.argv[2],export_format='GLB',export_skins=True,export_animations=False,export_yup=True,export_image_format='JPEG',export_jpeg_quality=88)
run(sys.argv[3] if len(sys.argv)>3 else 'A')
