# TOPS title for a new player: the footpath outside the Kauri Arms at night, the door open, the board lit at the end of the bar. Same camera as title_palace.py.
# usage: title_kauri.py <bg|beama|phones|depth> <tall|wide> none <height px> <samples> [quick]    beama = the light through the door, phones = the bulbs under the verandah
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from title_hero import *
layer,frame,_,H,S=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); random.seed(11)
CAMZ=1.0; DIST=2.7; CAMX=.36; FR={'tall':(1.12,2.24,-.19,-.02),'wide':(3.45,2.06,.0,-.80)}
w,t,b,cx=FR[frame]; h=t-b; sc=reset(S,int(round(H*w/h/2)*2),H); world((.03,.05,.12),.35)
FY=3.3   # the pub's front wall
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
    if font: c.font=font
    o=link(bpy.data.objects.new('t',c)); o.location=p; o.rotation_euler=rot; return o
BEB=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../fonts/bebas.ttf'))
# ground: wet asphalt footpath and kerb, shallow puddles that hold the door
gm=bricky('paver',(.050,.047,.046),(.075,.070,.066),(.012,.012,.012),1,.24,.12,.006,.42,bump=.9,axes='xy'); N,L,B=nodes(gm); g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.95; n.inputs['Detail'].default_value=4; L.new(g.outputs['Position'],n.inputs['Vector']); rr_=N.new('ShaderNodeMapRange'); rr_.inputs[1].default_value=.50; rr_.inputs[2].default_value=.60; rr_.inputs[3].default_value=.07; rr_.inputs[4].default_value=.52; L.new(n.outputs[0],rr_.inputs[0]); L.new(rr_.outputs[0],B.inputs['Roughness'])
mesh('ground',[(-14,-6,0),(14,-6,0),(14,FY+.05,0),(-14,FY+.05,0)],[(0,1,2,3)],gm); wn=wood('walnut',(.030,.014,.007),(.085,.040,.019),.28,'x',3,coat=.8); box('base',(0,-.34,-.07),(28,.20,.20),wn,bev=.035); box('plate',(-1.05,-.445,-.055),(.62,.012,.10),mat('brassp',(.72,.48,.18),.22,1),bev=.006); text('THE KAURI ARMS',(-1.05,-.455,-.055),.062,mat('engr',(.05,.03,.01),.5),.0008,0,font=BEB)
# front: bottle-green glazed tile below, old painted brick above, a door 1.5 m wide standing open
DX=.40; DW=1.40; DH=2.12; tile=bricky('tile',(.012,.075,.045),(.016,.10,.058),(.30,.27,.21),1,.20,.10,.0045,.14,coat=1,bump=.5,off=.5); br=bricky('brick',(.30,.24,.16),(.36,.29,.20),(.14,.11,.08),1,.23,.076,.006,.75)
cap=mat('cap',(.02,.10,.06),.18,coat=1); jam=wood('jam',(.035,.018,.010),(.075,.036,.018),.3,coat=.5); brass=mat('brass',(.72,.48,.18),.24,1)
WN=[(-1.72,1.35),(2.65,1.4),(-4.0,1.9),(5.2,1.9)]   # windows: centre x, width
xs=sorted([(DX-DW/2-.09,DX+DW/2+.09,'d')]+[(x-w2/2,x+w2/2,'w') for x,w2 in WN]); cur=-9
def wall(x0,x1,z0,z1,m,th=.24,y=FY): 
    if x1-x0>.01: box('wall',((x0+x1)/2,y+th/2,(z0+z1)/2),(x1-x0,th,z1-z0),m)
for x0,x1,k in xs+[(9,9,'e')]:
    wall(cur,x0,0,1.05,tile); wall(cur,x0,1.05,3.3,br)
    if k=='w': wall(x0,x1,0,1.05,tile); wall(x0,x1,2.35,3.3,br)
    if k=='d': wall(x0,x1,DH+.38,3.3,br)
    cur=x1
box('capr',(DX-DW/2-.12-4.4,FY-.02,1.08),(8.8,.09,.06),cap,bev=.015); box('capr',(DX+DW/2+.12+3.8,FY-.02,1.08),(7.6,.09,.06),cap,bev=.015); box('up',(0,FY+.12,4.6),(18,.24,2.6),br)
# frosted, gold-lettered windows with the bar's light behind them
wg=mat('glow',(.9,.6,.3),.5,emit=(1,.52,.18),es=1.0); N,L,B=nodes(wg); g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.6; L.new(g.outputs['Position'],n.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=.10; r.inputs[4].default_value=1.05; L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],B.inputs['Emission Strength'])
gold=mat('goldl',(.75,.50,.16),.3,1); sil=mat('silh',(.01,.008,.007),.9)
BG=[mat('bot'+str(i),c,.08,coat=1) for i,c in enumerate([(.02,.09,.03),(.16,.06,.01),(.3,.22,.12),(.25,.02,.02)])]
WARM=(1,.60,.27); wp=wood('panel',(.05,.024,.012),(.11,.05,.024),.32,'z',3,coat=.3); gold=mat('goldl',(.75,.50,.16),.3,1)
def figs(n):
    root,arm,me=load(n); shrink(512); tune(me,sss=0); aim(arm,'RightArm',(-.35,-.55,-.72)); aim(arm,'RightForeArm',(.25,-.75,.58)); aim(arm,'LeftArm',(.4,-.2,-.88)); aim(arm,'LeftForeArm',(.1,-.6,-.75)); fingers(arm,'Right',GRIP); m=frozen(arm,me,n); bpy.data.objects.remove(me); return m
CR=[figs(n) for n in('tbigmal','tshazza','ttama','tfallon')]
gls=mat('pane',(.9,.85,.75),.22); N,L,B=nodes(gls); B.inputs['Transmission Weight'].default_value=.92; B.inputs['IOR'].default_value=1.05; B.inputs['Alpha'].default_value=.55
rw=wood('rback',(.16,.075,.032),(.26,.125,.055),.5,'z',3); shade=emat('shade',(1,.50,.16),7); pin=mat('pint',(.75,.32,.05),.12,coat=1); foam=mat('foam',(.9,.85,.72),.8)
for i,(x,w2) in enumerate(WN):
    box('rb',(x,FY+1.75,1.7),(w2+1.2,.1,2.6),rw); box('rs',(x,FY+1.62,1.62),(w2+1,.16,.03),wp); box('rs',(x,FY+1.62,2.02),(w2+1,.16,.03),wp)
    for z in(1.64,2.04):
        for k in range(int((w2+.8)/.115)): lathe('bt',[(.0001,0),(.034,0),(.034,.16),(.013,.21),(.013,.27),(.0001,.27)],random.choice(BG),12).location=(x-(w2+.8)/2+k*.115,FY+1.62,z)
    for k,dx in enumerate((-.30,.28)): o=link(bpy.data.objects.new('dr',CR[(i*2+k)%4])); o.location=(x+dx*w2,FY+.92+.1*k,-.02); o.rotation_euler=(0,0,(.7 if k==0 else -.7)+random.uniform(-.2,.2))
    lathe('lamp',[(.012,.30),(.05,.27),(.19,.02),(.20,0)],shade,28).location=(x+.02,FY+.85,2.12); area('rl',(x,FY+.85,2.08),(x,FY+.8,1.0),26,.3,WARM)
    pt=lathe('pint',[(.0001,0),(.03,0),(.042,.14)],pin,20); pt.location=(x+.08*w2,FY+.42,1.075); lathe('fm',[(.042,.14),(.043,.16),(.0001,.165)],foam,20).location=pt.location
    box('gl',(x,FY+.17,1.70),(w2,.008,1.3),gls); box('fr',(x,FY+.165,1.33),(w2,.004,.50),mat('frost',(.62,.52,.36),.6,emit=(1,.55,.2),es=.10))
    for q in(-1,0,1): box('mul',(x+q*w2/2,FY+.08,1.7),(.055,.10,1.34),jam,bev=.008)
    for z in(1.08,1.98,2.34): box('mul',(x,FY+.08,z),(w2+.05,.10,.055),jam,bev=.008)
    text(['DARTS','BAR','LOUNGE','MEALS'][i],(x-w2/4,FY+.145,1.34),.26 if i<2 else .20,gold,.003,.001,font=BEB)
# doorway, two leaves swung in, brass kickplates, the bar beyond
for s_ in(-1,1): box('jamb',(DX+s_*(DW/2+.05),FY+.06,DH/2+.15),(.10,.30,DH+.3),jam,bev=.012)
box('trans',(DX,FY+.06,DH+.02),(DW+.2,.26,.07),jam,bev=.01); box('fan',(DX,FY+.14,DH+.20),(DW,.012,.30),wg); box('lintel',(DX,FY+.06,DH+.38),(DW+.24,.32,.09),jam,bev=.015)
for s_ in(-1,1):
    e=link(bpy.data.objects.new('leaf',None)); e.location=(DX+s_*DW/2,FY+.2,0); e.rotation_euler=(0,0,s_*-1.32)
    for p,sz,m in(((-s_*DW/4,0,DH/2),(DW/2,.05,DH-.04),jam),((-s_*DW/4,-.03,.17),(DW/2-.08,.008,.24),brass),((-s_*(DW/2-.09),-.05,1.1),(.035,.05,.42),brass)): o=box('lf',p,sz,m,bev=.005); o.parent=e
RY=FY+6.6; fl=wood('floor',(.05,.022,.010),(.13,.058,.026),.28,'y',4,coat=.4); mesh('inf',[(-2.6,FY+.1,.012),(4.6,FY+.1,.012),(4.6,RY,.012),(-2.6,RY,.012)],[(0,1,2,3)],fl)
up=mat('wallg',(.05,.13,.075),.8); box('ib',(1,RY+.1,.6),(8,.2,1.2),wp); box('ib2',(1,RY+.1,2.2),(8,.2,2.0),up); box('isl',(-1.4,(FY+RY)/2,1.6),(.2,6.6,3.2),up); box('isr',(3.9,(FY+RY)/2,1.6),(.2,6.6,3.2),wp); box('ic',(1,(FY+RY)/2,3.2),(8,6.8,.1),mat('ceil',(.22,.17,.11),.9))
BX=.98; BZ=1.73; cream=mat('bcr',(.68,.60,.44),.85); bk=mat('bbk',(.012,.011,.010),.85); rd=mat('brd',(.40,.012,.018),.8); gn=mat('bgn',(.008,.16,.055),.8); cab=wood('cab',(.03,.014,.008),(.06,.028,.014),.35,coat=.4)
box('surr',(BX,RY-.02,BZ),(.78,.05,.78),cab,bev=.02); q=lathe('bdk',[(.0001,0),(.228,0),(.228,.035)],bk,64); q.rotation_euler=(math.pi/2,0,0); q.location=(BX,RY-.085,BZ)
for k in range(20):
    a0=2*math.pi*(k-.5)/20; a1=2*math.pi*(k+.5)/20
    for r0,r1,m in((.016,.099,bk if k%2==0 else cream),(.099,.107,rd if k%2==0 else gn),(.107,.162,bk if k%2==0 else cream),(.162,.170,rd if k%2==0 else gn)):
        v=[(x_*math.sin(a0+(a1-a0)*u/3),0,x_*math.cos(a0+(a1-a0)*u/3)) for x_ in(r0,r1) for u in range(4)]; mesh('bs',v,[(u,u+1,u+5,u+4) for u in range(3)],m).location=(BX,RY-.088,BZ)
q=lathe('bl',[(.0001,0),(.016,0)],rd,24); q.rotation_euler=(math.pi/2,0,0); q.location=(BX,RY-.089,BZ)
q=lathe('rl',[(.36,0),(.375,.0),(.375,.05),(.36,.05)],mat('rlm',(.02,.02,.02),.4),64); q.rotation_euler=(math.pi/2,0,0); q.location=(BX,RY-.30,BZ); q=lathe('rle',[(.345,0),(.358,0)],emat('ringl',(1,.90,.74),16),64); q.rotation_euler=(math.pi/2,0,0); q.location=(BX,RY-.29,BZ)
# bar counter down the left with taps and bottles, stools, two regulars
box('bar',(-.55,FY+3.9,.55),(.7,4.6,1.1),wp,bev=.02); box('bart',(-.53,FY+3.9,1.13),(.82,4.7,.06),wood('bt',(.10,.045,.02),(.22,.10,.045),.16,'y',4,coat=1),bev=.02)
for k in range(5): q=lathe('tap',[(.0001,0),(.035,0),(.03,.02),(.018,.24),(.03,.26),(.028,.42),(.0001,.44)],brass,20); q.location=(-.45,FY+2.4+k*.42,1.16)

for z in(1.55,1.95,2.35):
    box('sh',(-1.22,FY+3.9,z-.03),(.22,4.4,.03),wp)
    for k in range(26): q=lathe('bt',[(.0001,0),(.036,0),(.036,.17),(.014,.22),(.014,.29),(.0001,.29)],random.choice(BG),12); q.location=(-1.2,FY+1.8+k*.165,z)
root,arm,me=load('trangi' if os.path.exists(os.path.join(SITE,'assets/chars/trangi.glb')) else 'tmatt'); tune(me); aim(arm,'RightArm',(-.4,-.5,-.75)); aim(arm,'RightForeArm',(.2,-.8,.4)); root.location=(1.32,FY+2.6,0); root.rotation_euler=(0,0,2.5)
root,arm,me=load('tshazza'); tune(me); aim(arm,'LeftArm',(.4,-.5,-.7)); aim(arm,'LeftForeArm',(-.2,-.8,.45)); root.location=(1.62,FY+3.5,0); root.rotation_euler=(0,0,-1.0)
# verandah: corrugated roof edge, posts, fascia with the name, bulbs strung under it
fa=wood('fascia',(.012,.055,.034),(.018,.075,.046),.35,'x',3,coat=.4); box('fas',(0,FY-.98,2.62),(18,.06,.40),fa,bev=.01); box('fas2',(0,FY-1.02,2.83),(18,.08,.03),gold); box('fas3',(0,FY-1.02,2.41),(18,.08,.03),gold)
text('THE KAURI ARMS',(-.25,FY-1.03,2.615),.335,mat('goldlet',(.92,.62,.22),.28,1,emit=(1,.55,.16),es=.35),.012,.004,font=BEB); text('EST. 1908',(-2.6,FY-1.03,2.615),.22,gold,.008,.003,font=BEB); text('PUBLIC BAR',(2.6,FY-1.03,2.615),.22,gold,.008,.003,font=BEB)
rf=[];ff=[]; n=360
for i in range(n+1): x=-9+18*i/n; z=.018*math.sin(x*2*math.pi/.076*.5); rf+=[(x,FY-1.05,2.87+z),(x,FY+.1,3.30+z)]
for i in range(n): ff.append((2*i,2*i+2,2*i+3,2*i+1))
mesh('iron',rf,ff,mat('iron',(.20,.21,.22),.45,.8),smooth=True); mesh('sof',[(-9,FY-.95,2.80),(9,FY-.95,2.80),(9,FY,3.1),(-9,FY,3.1)],[(0,1,2,3)],mat('soff',(.30,.25,.17),.8))
for x in(-2.62,2.05,5.2): q=lathe('post',[(.0,0),(.09,0),(.09,.25),(.06,.30),(.055,2.2),(.085,2.3),(.085,2.42)],cap,24); q.location=(x,FY-.95,0)
bulb=emat('bulb',(1,.55,.20),11); wire=mat('wire',(.01,.01,.01),.6)
for x in[-6+.42*k for k in range(34)]: q=lathe('bulb',[(.0001,-.045),(.02,-.035),(.026,-.012),(.018,.012),(.012,.03),(.0001,.03)],bulb,14); q.location=(x,FY-.86,2.33-.05*abs(math.sin(x*1.496))); lathe('cap',[(.013,.02),(.013,.055)],wire,10).location=q.location
# street furniture: the chalk board, a keg with geraniums, a poster, a bike against the wall is too much: keep three things
ab=link(bpy.data.objects.new('ab',None)); ab.location=(-.84,1.95,0); ab.rotation_euler=(0,0,-.16); ch=mat('chalkb',(.018,.02,.019),.9); cw=emat('chalk',(.80,.78,.72),.34)
for p,sz,m in(((0,0,.46),(.56,.03,.86),wood('abw',(.12,.06,.03),(.22,.11,.05),.5)),((0,-.02,.47),(.48,.012,.76),ch)): o=box('abp',p,sz,m,bev=.006,rot=(-.13,0,0)); o.parent=ab
for s_,z,sz in(('DARTS',.72,.19),('TONIGHT',.545,.145),('ONE SHORT',.37,.10),('ASK FOR JONNO',.255,.076)): o=text(s_,(0,-.03+(z-.46)*.131,z),sz,cw,.0005,0,rot=(math.pi/2-.13,0,0),font=BEB); o.parent=ab
q=lathe('keg',[(.0001,0),(.19,0),(.20,.03),(.185,.06),(.20,.20),(.205,.30),(.20,.40),(.185,.54),(.20,.57),(.19,.60),(.0001,.60)],mat('kegm',(.55,.56,.58),.32,1),40); q.location=(1.55,FY-.35,0)
leaf=mat('leaf',(.03,.10,.03),.6); pet=mat('pet',(.6,.02,.03),.6)
for k in range(120): a=random.random()*6.28; rr=random.random()**.5*.24; zz=.62+random.random()*.24; m=pet if k%4==0 else leaf; s_=.03; v=[(-s_,0,0),(0,-s_*.6,.01),(s_,0,0),(0,s_*.6,.01)]; o=mesh('lf',v,[(0,1,2,3)],m); o.location=(1.55+rr*math.cos(a),FY-.35+rr*math.sin(a),zz); o.rotation_euler=[random.uniform(-1,1) for _ in range(3)]
box('post1',(-.72,FY-.012,1.60),(.44,.006,.60),mat('paper',(.70,.62,.46),.8)); text('LEAGUE NIGHT',(-.72,FY-.02,1.78),.082,mat('ink',(.45,.01,.015),.7),.0005,0,font=BEB); text('501 KNOCKOUT',(-.72,FY-.02,1.62),.072,ch,.0005,0,font=BEB); text('THURSDAY 7PM',(-.72,FY-.02,1.48),.068,ch,.0005,0,font=BEB)
# you, about to go in: back to us, dart case in hand, lit only by the door
root,arm,me=load('tmatt'); tune(me,sss=0)
for s_ in me.material_slots:      # his own hair and clothes, turned down to night
    t_=s_.material.node_tree
    for nd in list(t_.nodes):
        if nd.type=='BSDF_PRINCIPLED':
            l=nd.inputs['Base Color'].links; mx=t_.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(.80,.76,.74,1)
            if l: src=l[0].from_socket; t_.links.new(src,mx.inputs[6])
            else: mx.inputs[6].default_value=nd.inputs['Base Color'].default_value
            sv=t_.nodes.new('ShaderNodeSeparateColor'); sv.mode='HSV'; t_.links.new(mx.outputs[2],sv.inputs[0]); mr=t_.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.10; mr.inputs[2].default_value=.24; mr.inputs[3].default_value=1; mr.inputs[4].default_value=0; t_.links.new(sv.outputs[1],mr.inputs[0])
            gz=t_.nodes.new('ShaderNodeNewGeometry'); sz=t_.nodes.new('ShaderNodeSeparateXYZ'); t_.links.new(gz.outputs['Position'],sz.inputs[0]); mz=t_.nodes.new('ShaderNodeMath'); mz.operation='GREATER_THAN'; mz.inputs[1].default_value=.80; t_.links.new(sz.outputs[2],mz.inputs[0]); mu=t_.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; t_.links.new(mr.outputs[0],mu.inputs[0]); t_.links.new(mz.outputs[0],mu.inputs[1])
            gr=t_.nodes.new('ShaderNodeMix'); gr.data_type='RGBA'; gr.blend_type='MULTIPLY'; gr.inputs[7].default_value=(.10,.42,.24,1); t_.links.new(mu.outputs[0],gr.inputs[0]); t_.links.new(mx.outputs[2],gr.inputs[6]); mx=gr
            t_.links.new(mx.outputs[2],nd.inputs['Base Color']); nd.inputs['Sheen Weight'].default_value=.3
aim(arm,'RightArm',(-.28,.05,-.95)); aim(arm,'RightForeArm',(-.10,-.22,-.97)); aim(arm,'LeftArm',(.30,.08,-.95)); aim(arm,'LeftForeArm',(.12,-.25,-.96)); fingers(arm,'Right',FIST); fingers(arm,'Left',FIST); aim(arm,'RightUpLeg',(-.06,-.22,-.97)); aim(arm,'LeftUpLeg',(.08,.16,-.98)); turn(arm,'Head',ax('z',12))
root.location=(-.13,.72,0); root.rotation_euler=(0,0,math.pi-.22); bpy.context.view_layer.update()
tm=text('FILL-IN',(0,0,0),.105,mat('flock',(.85,.80,.66),.7),0,0,font=BEB); bpy.context.view_layer.update(); tm2=bpy.data.meshes.new_from_object(tm.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(tm); tx=link(bpy.data.objects.new('name',tm2)); sb=tx.modifiers.new('s','SUBSURF'); sb.subdivision_type='SIMPLE'; sb.levels=sb.render_levels=3
nk=wpos(arm,'Spine2'); fw=Matrix.Rotation(-.22,3,'Z')@Vector((0,-1,0)); tx.rotation_euler=(math.pi/2,0,-.22); tx.location=Vector(nk)+fw*.6+Vector((0,0,.055)); sw=tx.modifiers.new('w','SHRINKWRAP'); sw.target=me; sw.wrap_method='PROJECT'; sw.use_project_z=True; sw.use_negative_direction=True; sw.use_positive_direction=True; sw.offset=.004
hp=wpos(arm,'LeftHandMiddle1'); box('case',(hp.x,hp.y,hp.z-.10),(.09,.20,.13),mat('casem',(.05,.012,.012),.35,coat=.5),bev=.02)
# edge: one hard warm kicker each side of him, from the doorway
# light: the door is the key. Lamps inside, bulbs under the verandah, a cool street far left, everything else dark
WARM=(1,.60,.27)
area('in1',(1.0,FY+2.2,3.05),(1.0,FY+2.2,0),60,1.0,WARM); area('in2',(1.4,FY+4.6,3.05),(1.4,FY+4.8,0),75,1.0,WARM); spot('brdl',(BX,RY-1.7,2.9),(BX,RY,BZ),95,34,(1,.86,.68)); area('spill',(DX,FY+.9,2.05),(DX-.45,-1.0,.0),95,1.1,WARM,1.4,spread=100)
for x in(-2.4,-.6,.9,2.6): area('ver',(x,FY-.8,2.55),(x,FY-.7,0),7,.5,WARM)
area('edgeR',(1.25,2.3,1.9),(-.17,.72,1.2),34,.35,WARM); area('edgeL',(-1.35,2.2,1.9),(-.17,.72,1.2),16,.35,(1,.66,.36)); area('sign',(-.2,FY-2.0,3.3),(-.2,FY-1,2.6),13,.5,(1,.78,.5),2.4); area('street',(-6.5,-4.5,5.0),(-.5,1.5,.5),110,1.2,(.38,.56,1)); area('moon',(6,-7,8),(0,2,1),45,3,(.40,.55,1))
def black_all(keep):
    k=mat('void',(0,0,0),1); k.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
    for col in(bpy.data.meshes,bpy.data.curves):
        for me in col:
            for i,m in enumerate(me.materials):
                if m and not m.name.startswith(keep): me.materials[i]=k
    for l in bpy.data.lights: l.energy=0
    world((0,0,0),0); sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
if layer=='beama':    # only what the door throws out
    for l in bpy.data.lights:
        if l.name!='spill': l.energy=0
    for m in bpy.data.materials:
        for n in(m.node_tree.nodes if m.use_nodes else []):
            if n.type=='EMISSION': n.inputs[1].default_value=0
            if n.type=='BSDF_PRINCIPLED':
                for q in list(n.inputs['Emission Strength'].links): m.node_tree.links.remove(q)
                n.inputs['Emission Strength'].default_value=0
    world((0,0,0),0); sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
elif layer=='phones': black_all('bulb')
elif layer=='depth':
    black_all('none'); m=bpy.data.materials.new('dep'); m.use_nodes=True; q=m.node_tree; q.nodes.clear(); cd=q.nodes.new('ShaderNodeCameraData'); mt=q.nodes.new('ShaderNodeMath'); mt.operation='DIVIDE'; mt.inputs[0].default_value=2.2; q.links.new(cd.outputs['View Z Depth'],mt.inputs[1]); e=q.nodes.new('ShaderNodeEmission'); q.links.new(mt.outputs[0],e.inputs[1]); o=q.nodes.new('ShaderNodeOutputMaterial'); q.links.new(e.outputs[0],o.inputs[0]); bpy.context.view_layer.material_override=m; sc.view_settings.view_transform='Raw'
else: sc.view_settings.exposure=.25
cam((CAMX,-DIST,CAMZ),36*DIST/h,(cx-CAMX)/h,((t+b)/2-CAMZ)/h,DIST+1.4,2.4); render(f'kauri_{frame}_{layer}.png')
