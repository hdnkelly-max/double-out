import bpy,sys,math
src=open('/home/claude/cast3/portrait_rig.py').read().split("if __name__")[0]
src=src.replace("    dg=bpy.context.evaluated_depsgraph_get();zs=[]","    HOOK(new)\n    dg=bpy.context.evaluated_depsgraph_get();zs=[]",1)
exec(src)
P={}
def tint(mat,mult=None,bw=None,beard=None,hairreg=None):
    nt=mat.node_tree;p=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
    tex=p.inputs['Base Color'].links[0].from_node
    cur=tex.outputs['Color']
    if mult:
        m=nt.nodes.new('ShaderNodeMix');m.data_type='RGBA';m.blend_type='MULTIPLY';m.inputs[0].default_value=1
        nt.links.new(cur,m.inputs[6]);m.inputs[7].default_value=(*mult,1);cur=m.outputs[2]
    if bw:  # luminance * colour (re-hue)
        b=nt.nodes.new('ShaderNodeRGBToBW');nt.links.new(tex.outputs['Color'],b.inputs[0])
        m=nt.nodes.new('ShaderNodeMix');m.data_type='RGBA';m.blend_type='MULTIPLY';m.inputs[0].default_value=1
        nt.links.new(b.outputs[0],m.inputs[6]);m.inputs[7].default_value=(*bw,1);cur=m.outputs[2]
    if beard:
        col,strength=beard
        g=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(g.outputs['Object'],sp.inputs[0])
        def rng(src,a,b,c,d):
            r=nt.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=a;r.inputs[2].default_value=b;r.inputs[3].default_value=c;r.inputs[4].default_value=d;nt.links.new(src,r.inputs[0]);return r.outputs[0]
        mz=rng(sp.outputs['Z'],0.635,0.655,0,1);mz2=rng(sp.outputs['Z'],0.72,0.745,1,0)
        my=rng(sp.outputs['Y'],-0.02,-0.06,0,1)
        ax=nt.nodes.new('ShaderNodeMath');ax.operation='ABSOLUTE';nt.links.new(sp.outputs['X'],ax.inputs[0]);mx=rng(ax.outputs[0],0.09,0.105,1,0)
        mask=None
        for s in (mz,mz2,my,mx):
            if mask is None: mask=s;continue
            mm=nt.nodes.new('ShaderNodeMath');mm.operation='MULTIPLY';nt.links.new(mask,mm.inputs[0]);nt.links.new(s,mm.inputs[1]);mask=mm.outputs[0]
        b=nt.nodes.new('ShaderNodeRGBToBW');nt.links.new(tex.outputs['Color'],b.inputs[0])
        bm=nt.nodes.new('ShaderNodeMix');bm.data_type='RGBA';bm.blend_type='MULTIPLY';bm.inputs[0].default_value=1
        nt.links.new(b.outputs[0],bm.inputs[6]);bm.inputs[7].default_value=(*col,1)
        st=nt.nodes.new('ShaderNodeMath');st.operation='MULTIPLY';st.inputs[1].default_value=strength;nt.links.new(mask,st.inputs[0])
        mx2=nt.nodes.new('ShaderNodeMix');mx2.data_type='RGBA'
        nt.links.new(st.outputs[0],mx2.inputs[0]);nt.links.new(cur,mx2.inputs[6]);nt.links.new(bm.outputs[2],mx2.inputs[7]);cur=mx2.outputs[2]
    if hairreg:
        col,strength=hairreg
        g=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(g.outputs['Object'],sp.inputs[0])
        r=nt.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=0.905;r.inputs[2].default_value=0.93;nt.links.new(sp.outputs['Z'],r.inputs[0])
        b=nt.nodes.new('ShaderNodeRGBToBW');nt.links.new(tex.outputs['Color'],b.inputs[0])
        bm=nt.nodes.new('ShaderNodeMix');bm.data_type='RGBA';bm.blend_type='MULTIPLY';bm.inputs[0].default_value=1
        nt.links.new(b.outputs[0],bm.inputs[6]);bm.inputs[7].default_value=(*col,1)
        st=nt.nodes.new('ShaderNodeMath');st.operation='MULTIPLY';st.inputs[1].default_value=strength;nt.links.new(r.outputs[0],st.inputs[0])
        mx2=nt.nodes.new('ShaderNodeMix');mx2.data_type='RGBA'
        nt.links.new(st.outputs[0],mx2.inputs[0]);nt.links.new(cur,mx2.inputs[6]);nt.links.new(bm.outputs[2],mx2.inputs[7]);cur=mx2.outputs[2]
    nt.links.new(cur,p.inputs['Base Color'])
def belly(new,amt,sx=0.25):
    o=[o for o in new if o.type=='MESH' and len(o.data.vertices)>1000][0]
    for v in o.data.vertices:
        c=v.co
        if not(0.22<c.z<0.55) or abs(c.x)>0.16: continue
        w=math.exp(-((c.z-0.37)/0.075)**2)*max(0,1-(abs(c.x)/0.16)**3)
        c.x*=1+sx*w
        if c.y<0: c.y-=amt*w
    o.data.update()
def smile(new,s):
    o=[o for o in new if o.type=='MESH' and len(o.data.vertices)>1000][0]
    for v in o.data.vertices:
        c=v.co
        if c.y>-0.09 or not(0.645<c.z<0.74) or abs(c.x)>0.075: continue
        fz=math.cos(min(1,abs(c.z-0.69)/0.05)*math.pi/2)**2
        fx=math.sin(min(1,abs(c.x)/0.04)*math.pi/2)*(1 if abs(c.x)<0.05 else math.cos(min(1,(abs(c.x)-0.05)/0.025)*math.pi/2)**2)
        c.z+=s*0.018*fx*fz;c.x+=(1 if c.x>0 else -1)*s*0.006*fx*fz;c.y+=s*0.006*fx*fz
    o.data.update()
def HOOK(new):
    m={x.name:x for x in bpy.data.materials}
    if P.get('belly'): belly(new,*P['belly'])
    if P.get('smile'): smile(new,P['smile'])
    if P.get('skin'): tint(m['hayden_skin'],**P['skin'])
    if P.get('hair'): tint(m['hayden_hair'],**P['hair'])
    if P.get('cloth'): tint(m['hayden_cloth'],**P['cloth'])
