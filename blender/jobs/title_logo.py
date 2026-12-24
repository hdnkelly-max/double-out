# The TOPS logo as an object: vitreous enamel in a brushed steel frame. usage: title_logo.py <width px> <samples> [logo|icon]
import sys, json; sys.path.insert(0,__file__.rsplit('/',1)[0])
from title_lib import *
W,S=int(sys.argv[1]),int(sys.argv[2]); J=json.load(open(__file__.rsplit('/',1)[0]+'/logo_paths.json')); U=.01
B=J['bed']; w=J['w']; top=J['top']; h=J['base']+4-top
sc=reset(S,W,int(W*(h+14)/(w+14)),True); world((.32,.34,.38),.34)
def P(p): return ((p[0]-w/2)*U,(J['base']-p[1])*U,0)
def curve(name,glyphs,extr,bev,m,z,res=4):
    """one filled, bevelled solid per glyph; the bevel grows the outline by `bev`, so the outlines in the json are already drawn in by that much"""
    for g in glyphs:
        c=bpy.data.curves.new(name,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=extr; c.bevel_depth=bev; c.bevel_resolution=res; c.materials.append(m)
        for r in g:
            sp=c.splines.new('POLY'); sp.points.add(len(r)-1); sp.use_cyclic_u=True
            for q,p in zip(sp.points,r): q.co=(*P(p),1)
        o=link(bpy.data.objects.new(name,c)); o.location=(0,0,z)
def noisy(m,sc_,r0,r1,stretch=(1,1,1),bump=0):
    t=m.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; L.new(tc.outputs['Object'],mp.inputs[0]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc_; n.inputs['Detail'].default_value=6; L.new(mp.outputs[0],n.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=r0; r.inputs[4].default_value=r1; L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness'])
    if bump: bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.004; L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    return m
st=noisy(mat('steel',(.62,.64,.67),.25,1),9,.16,.34,(1,14,1)); red=noisy(mat('red',(.76,.017,.024),.22,0,coat=1),3,.2,.34,bump=.05); cr=noisy(mat('cream',(.80,.72,.54),.26,0,coat=1),3,.24,.38,bump=.05)
curve('bs',J['bsteel'],.13,.024,st,0); curve('be',J['benamel'],.02,.026,red,.150)
curve('ls',J['steel'],.11,.022,st,0); curve('le',J['enamel'],.02,.024,cr,.128)
curve('ne',J['num'],.012,.010,cr,.190)
# studio: long strip softboxes so the bevels catch a clean line, black cards for shape
area('strip',(-.6,3.6,4.2),(0,1.1,0),260,4.6,(1,.97,.92),.5).data.energy*=.55; area('key',(-3.4,2.6,5.2),(0,1,0),92,1.6,(1,.97,.93)); area('rimr',(3.6,.2,2.2),(1,1,0),60,1.4,(1,.42,.30)); area('riml',(-3.8,-.4,2.0),(-1,1,0),60,1.4,(.76,.88,1)); area('low',(0,-2.4,3.0),(0,.9,0),36,3,(.8,.9,1))
ICON=len(sys.argv)>3 and sys.argv[3]=='icon'
if ICON:   # the badge sits on the board itself: black sisal, the wires running on the badge's own circle, a warm lamp from upper left
    sc.render.film_transparent=False; sc.render.resolution_x=sc.render.resolution_y=W; sc.render.image_settings.color_mode='RGB'; world((.05,.06,.08),.25)
    si=mat('sisal',(.013,.012,.012),.8); t=si.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry')
    v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=60; L.new(g.outputs['Position'],v.inputs['Vector']); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=14; n.inputs['Detail'].default_value=8; L.new(g.outputs['Position'],n.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.0015,.0015,.0015,1); r.color_ramp.elements[1].color=(.016,.0145,.013,1); L.new(v.outputs['Color'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color']); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.012; L.new(v.outputs['Distance'],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    mesh('face',[(-8,-8,-.16),(8,-8,-.16),(8,10,-.16),(-8,10,-.16)],[(0,1,2,3)],si)
    cy=(J['base']-B['cy'])*U; ccx=(B['cx']-w/2)*U
    for rr in(B['r2']+26,B['r1']-190):
        cu=bpy.data.curves.new('wr','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.022; cu.bevel_resolution=4; cu.materials.append(st); sp=cu.splines.new('POLY'); sp.points.add(80)
        for q in range(81): a=-.75+1.5*q/80; sp.points[q].co=(ccx+rr*U*math.sin(a),cy+rr*U*math.cos(a),-.12,1)
        link(bpy.data.objects.new('wr',cu))
    for a in(-.47,.47):
        cu=bpy.data.curves.new('wr','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.022; cu.bevel_resolution=4; cu.materials.append(st); sp=cu.splines.new('POLY'); sp.points.add(1)
        for q,rr in enumerate((B['r1']-420,B['r2']+26)): sp.points[q].co=(ccx+rr*U*math.sin(a),cy+rr*U*math.cos(a),-.12,1)
        link(bpy.data.objects.new('wr',cu))
    spot('lamp',(-4.5,6,7),(-.2,1.1,0),900,34,(1,.86,.68),.8,.5); h=w*1.02-14
c=bpy.data.cameras.new('c'); c.type='PERSP'; c.sensor_fit='HORIZONTAL'; D=16; c.lens=36*D/((w+14)*U); o=link(bpy.data.objects.new('c',c)); o.location=(0,((J['base']+4-top)/2-4)*U,D); sc.camera=o
sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=0;   # brand colour must survive: no film curve on the mark
render('icon.png' if ICON else 'logo.png')
