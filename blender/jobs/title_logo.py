# The TOPS logo as an object: vitreous enamel in a brushed steel frame. usage: title_logo.py <width px> <samples> [logo|icon]
import sys, json; sys.path.insert(0,__file__.rsplit('/',1)[0])
from title_lib import *
W,S=int(sys.argv[1]),int(sys.argv[2]); J=json.load(open(__file__.rsplit('/',1)[0]+'/logo_paths.json')); U=.01
B=J['bed']; w=J['w']; top=J['top']; h=J['base']+4-top
sc=reset(S,W,int(W*(h+14)/(w+14)),True); world((.32,.36,.42),.55)
def P(p): return ((p[0]-w/2)*U,(J['base']-p[1])*U,0)
def curve(name,contours,extr,bev,off,m,z,res=3):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=extr; c.bevel_depth=bev; c.bevel_resolution=res; c.offset=off; c.resolution_u=10; c.materials.append(m)
    for s in contours:
        sp=c.splines.new('BEZIER'); sp.bezier_points.add(len(s)-1); sp.use_cyclic_u=True
        for i,b in enumerate(sp.bezier_points): b.handle_left_type=b.handle_right_type='FREE'; b.co=P(s[i][0]); b.handle_right=P(s[i][1]); b.handle_left=P(s[i-1][2])
    o=link(bpy.data.objects.new(name,c)); o.location=(0,0,z); return o
def poly(pts): 
    n=len(pts); L=lambda a,b,t:(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t); return [[pts[i],L(pts[i],pts[(i+1)%n],1/3),L(pts[i],pts[(i+1)%n],2/3),pts[(i+1)%n]] for i in range(n)]
def arc(r,a): return (B['cx']+r*math.sin(a),B['cy']-r*math.cos(a))
bed=[poly([arc(B['r2'],-B['half']+2*B['half']*i/60) for i in range(61)]+[arc(B['r1'],B['half']-2*B['half']*i/60) for i in range(61)])]
def noisy(m,sc_,r0,r1,stretch=(1,1,1),bump=0):
    t=m.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; L.new(tc.outputs['Object'],mp.inputs[0]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc_; n.inputs['Detail'].default_value=6; L.new(mp.outputs[0],n.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=r0; r.inputs[4].default_value=r1; L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness'])
    if bump: bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.004; L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    return m
st=noisy(mat('steel',(.62,.64,.67),.25,1),9,.16,.34,(1,14,1)); red=noisy(mat('red',(.56,.008,.014),.22,0,coat=1),3,.2,.34,bump=.05); cr=noisy(mat('cream',(.80,.72,.54),.26,0,coat=1),3,.24,.38,bump=.05)
curve('bs',bed,.13,.028,.012,st,0); curve('be',bed,.02,.03,-.045,red,.150)
curve('ls',J['letters'],.11,.026,.014,st,0); curve('le',J['letters'],.02,.028,-.036,cr,.128)
curve('ne',J['num'],.012,.012,.004,cr,.190)
# studio: long strip softboxes so the bevels catch a clean line, black cards for shape
area('strip',(-.6,3.6,4.2),(0,1.1,0),260,4.6,(1,.97,.92),.5); area('key',(-3.4,2.6,5.2),(0,1,0),210,1.6,(1,.95,.88)); area('rimr',(3.6,.2,2.2),(1,1,0),120,1.4,(1,.35,.25)); area('riml',(-3.8,-.4,2.0),(-1,1,0),110,1.4,(.72,.86,1)); area('low',(0,-2.4,3.0),(0,.9,0),36,3,(.8,.9,1))
c=bpy.data.cameras.new('c'); c.type='PERSP'; c.sensor_fit='HORIZONTAL'; D=16; c.lens=36*D/((w+14)*U); o=link(bpy.data.objects.new('c',c)); o.location=(0,(h/2-4)*U-.0,D); sc.camera=o
sc.view_settings.look='AgX - High Contrast'; sc.view_settings.exposure=.35; render('logo.png')
