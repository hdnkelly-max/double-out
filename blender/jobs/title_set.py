# small set-building helpers shared by the title tiles (lifted from title_kauri.py)
from title_lib import *
def nodes(m): return m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
def bricky(name,c1,c2,mortar,scale,bw,rh,ms,rough,coat=0,bump=.6,axes='xz',off=.5):
    m=mat(name,c1,rough,0,coat=coat); N,L,B=nodes(m); g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); c=N.new('ShaderNodeCombineXYZ'); L.new(g.outputs['Position'],s.inputs[0]); L.new(s.outputs[axes[0].upper()],c.inputs[0]); L.new(s.outputs[axes[1].upper()],c.inputs[1])
    k=N.new('ShaderNodeTexBrick'); k.offset=off; k.inputs['Color1'].default_value=(*c1,1); k.inputs['Color2'].default_value=(*c2,1); k.inputs['Mortar'].default_value=(*mortar,1); k.inputs['Scale'].default_value=scale; k.inputs['Brick Width'].default_value=bw; k.inputs['Row Height'].default_value=rh; k.inputs['Mortar Size'].default_value=ms; L.new(c.outputs[0],k.inputs['Vector'])
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9; n.inputs['Detail'].default_value=8; L.new(g.outputs['Position'],n.inputs['Vector']); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.55; L.new(k.outputs['Color'],mx.inputs[6]); L.new(n.outputs['Color'],mx.inputs[7]); L.new(mx.outputs[2],B.inputs['Base Color'])
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.008; bp.invert=True; L.new(k.outputs['Fac'],bp.inputs['Height']); b2=N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.25; b2.inputs['Distance'].default_value=.004; L.new(n.outputs[0],b2.inputs['Height']); L.new(bp.outputs[0],b2.inputs['Normal']); L.new(b2.outputs[0],B.inputs['Normal'])
    r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=rough*.6; r.inputs[4].default_value=min(1,rough*1.5); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],B.inputs['Roughness']); return m
def wood(name,c1,c2,rough,axis='z',scale=6,coat=0):
    m=mat(name,c1,rough,0,coat=coat); N,L,B=nodes(m); tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); st=[18,18,18]; st['xyz'.index(axis)]=.9; mp.inputs['Scale'].default_value=st; L.new(tc.outputs['Object'],mp.inputs[0]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=9; n.inputs['Distortion'].default_value=1.2; L.new(mp.outputs[0],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[0].color=(*c1,1); r.color_ramp.elements[1].position=.68; r.color_ramp.elements[1].color=(*c2,1); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],B.inputs['Base Color']); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.3; bp.inputs['Distance'].default_value=.003; L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],B.inputs['Normal']); return m
def emat(name,col,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=s; o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); return m
def text(s,p,size,m,ext=.012,bev=.003,rot=(math.pi/2,0,0),align='CENTER',font=None):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.align_x=align; c.align_y='CENTER'; c.extrude=ext; c.bevel_depth=bev; c.materials.append(m); c.space_character=1.05
    if font: c.font=bebas()
    o=link(bpy.data.objects.new('t',c)); o.location=p; o.rotation_euler=rot; return o
BEB='bebas'   # loaded on first use: reset() clears every font
def bebas(): return bpy.data.fonts.get('bebas') or bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../fonts/bebas.ttf'))
def board(p,scale=1,ring=True,face=0):
    """a real board, face to -Y, at p; returns nothing"""
    cream=mat('bcr',(.68,.60,.44),.85); bk=mat('bbk',(.012,.011,.010),.85); rd=mat('brd',(.55,.014,.020),.8); gn=mat('bgn',(.008,.20,.065),.8); X,Y,Z=p
    def disc(pr,m,y): q=lathe('bd',pr,m,64); q.rotation_euler=(math.pi/2,0,0); q.location=(X,Y-y,Z); return q
    disc([(.0001,0),(.228*scale,0),(.228*scale,.035*scale)],bk,.036*scale)
    for k in range(20):
        a0=2*math.pi*(k-.5)/20; a1=2*math.pi*(k+.5)/20
        for r0,r1,m in((.016,.099,bk if k%2==0 else cream),(.099,.107,rd if k%2==0 else gn),(.107,.162,bk if k%2==0 else cream),(.162,.170,rd if k%2==0 else gn)):
            v=[(r*scale*math.sin(a0+(a1-a0)*u/3),0,r*scale*math.cos(a0+(a1-a0)*u/3)) for r in(r0,r1) for u in range(4)]; mesh('bs',v,[(u,u+1,u+5,u+4) for u in range(3)],m).location=(X,Y-.039*scale,Z)
    disc([(.0001,0),(.016*scale,0)],rd,.040*scale)
    if ring: disc([(.335*scale,0),(.352*scale,0)],emat('ringl',(1,.90,.74),12),.20*scale); disc([(.355*scale,0),(.372*scale,0),(.372*scale,.05*scale),(.355*scale,.05*scale)],mat('rlm',(.02,.02,.02),.4),.21*scale)
