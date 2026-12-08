import bpy,json,sys
from mathutils import Vector
files={'matt':'/home/claude/cast3/slim/m_e.glb','aroha':'out/02_aroha_rig.glb','graham':'out/03_graham_rig.glb','tane':'out/04_tane_rig.glb','priya':'out/05_priya_rig.glb','gene':'out/06_gene_rig65.glb'}
res={}
for n,f in files.items():
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f)
    dg=bpy.context.evaluated_depsgraph_get();vs=[]
    for o in bpy.data.objects:
        if o.type=='MESH':
            e=o.evaluated_get(dg);m=e.to_mesh();vs+=[o.matrix_world@v.co for v in m.vertices]
    zmin=min(v.z for v in vs);zmax=max(v.z for v in vs);H=zmax-zmin
    def width(lo,hi):
        s=[v for v in vs if zmin+lo*H<=v.z<=zmin+hi*H];return max(v.x for v in s)-min(v.x for v in s)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    def bz(name):
        b=arm.pose.bones.get('mixamorig:'+name);return ((arm.matrix_world@b.head).z-zmin) if b else None
    head=bz('Head');neck=bz('Neck');hips=bz('Hips')
    res[n]=dict(H=round(H,3),shoulderW=round(width(.78,.84),3),hipW=round(width(.5,.56),3),chestW=round(width(.7,.76),3),depth=round(max(v.y for v in vs)-min(v.y for v in vs),3),neckZ=round(neck,3) if neck else None,headZ=round(head,3) if head else None,hipsZ=round(hips,3) if hips else None,headFrac=round((H-neck)/H,3) if neck else None)
print(json.dumps(res,indent=1))
json.dump(res,open('measure.json','w'))
