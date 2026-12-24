# The title's three doors, each a handmade miniature on a walnut base. usage: title_tiles.py <mate|run|practice> <height px> <samples>
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from title_hero import *
from title_set import *
K,H,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); random.seed(5); sc=reset(S,int(H*1.28),H); world((.05,.06,.09),.35); WARM=(1,.62,.30)
wn=wood('walnut',(.028,.013,.006),(.080,.038,.018),.28,'x',3,coat=.8); brass=mat('brass',(.72,.48,.18),.22,1); wl=None
def base(w,d,label=None): box('base',(0,0,-.13),(w,d,.26),wn,bev=.05); box('slab',(0,0,.0),(w-.16,d-.16,.05),mat('sl',(.05,.045,.04),.8),bev=.01); q=box('pl',(0,-d/2-.004,-.13),(.9,.016,.13),brass,bev=.006)
def fig(n,p,rz,kind=None,f=None):
    root,arm,me=load(n); tune(me); 
    if kind: pose(arm,kind)
    if f: f(arm)
    root.location=p; root.rotation_euler=(0,0,rz); bpy.context.view_layer.update(); return arm
def held(arm,dv,hand='Right'):
    p=pinch(arm) if hand=='Right' else (wpos(arm,'LeftHandThumb4')+wpos(arm,'LeftHandIndex4'))/2; d=dart(scale=3.0); point(d,p+Vector(dv).normalized()*.175,dv,.4)
table=mat('floorc',(.02,.02,.022),.45); mesh('tbl',[(-14,-9,-.26),(14,-9,-.26),(14,14,-.26),(-14,14,-.26)],[(0,1,2,3)],table)
if K=='mate':      # two mates, one board, two pints
    base(4.4,3.4); fl=wood('floor',(.06,.027,.012),(.16,.072,.032),.32,'x',4,coat=.4); box('fl',(0,0,.03),(4.2,3.2,.03),fl)
    pn=wood('panel',(.05,.024,.012),(.12,.055,.026),.35,'z',3,coat=.3); gr=mat('wallg',(.022,.10,.062),.75); box('w1',(0,1.55,.55),(4.2,.14,1.1),pn,bev=.01); box('w2',(0,1.55,1.85),(4.2,.12,1.5),gr); box('cap',(0,1.47,1.11),(4.2,.09,.06),pn,bev=.01); box('top',(0,1.55,2.62),(4.24,.18,.07),wn,bev=.015)
    board((0,1.44,1.76),1.25); 
    for x in(-1.35,1.35): box('fr',(x,1.47,1.85),(.62,.04,.48),wn,bev=.01); box('ph',(x,1.445,1.85),(.52,.01,.38),mat('pic',(.55,.48,.36),.6))
    fig('tdavid',(-.95,-.05,.045),.62,'show'); a=fig('tgene',(1.0,-.05,.045),-.55,'hips')
    box('tt',(0,.10,.78),(.62,.62,.05),wn,bev=.02); lathe('leg',[(.20,.05),(.20,.08),(.04,.12),(.04,.76)],mat('iron',(.02,.02,.022),.4,.8),24).location=(0,.10,0)
    beer=mat('beer',(.85,.38,.05),.08,coat=1); foam=mat('foam',(.92,.88,.78),.8)
    for x in(-.16,.16): lathe('p',[(.0001,0),(.052,0),(.07,.24)],beer,24).location=(x,.05,.805); lathe('f',[(.07,.24),(.072,.28),(.0001,.29)],foam,24).location=(x,.05,.805)
    area('key',(-2.6,-3.0,3.6),(0,0,1.1),210,1.0,(1,.86,.68)); area('rl',(2.6,1.2,3.0),(.6,0,1.2),120,.6,(1,.5,.24)); spot('b',(0,-.1,2.9),(0,1.5,1.76),70,46,(1,.88,.70)); area('w',(0,.6,2.9),(0,1.0,0),50,1.6,WARM)
    C=((.0,-7.2,2.35),(0,.2,1.12),58)
elif K=='run':     # seven steps, a trophy at the top, three lamps for three lives
    base(4.4,3.4); red=mat('carp',(.42,.010,.016),.9,sheen=.6); st=mat('stone',(.030,.030,.034),.45); ed=emat('edge',(1,.80,.50),4)
    for k in range(7): w=3.4-.18*k; box('s',(.35,-.85+.36*k,.14*(k+1)-.05),(w,.38,.28*(1)+.0),st,bev=.012); box('sf',(.35,-.85+.36*k,.07*(k+1)-.1),(w-.02,.36,.14*(k+1)),st); box('c',(.35,-.86+.36*k,.14*(k+1)+.096),(1.0,.40,.012),red); box('e',(.35,-1.045+.36*k,.14*(k+1)+.075),(w-.06,.008,.018),ed)
    gold=mat('gold',(.95,.62,.20),.16,1); lathe('cup',[(.0001,0),(.24,0),(.24,.06),(.09,.12),(.06,.30),(.10,.36),(.26,.52),(.30,.86),(.27,.86),(.0001,.60)],gold,48).location=(.35,1.35,1.10)
    for s in(-1,1): t=bpy.data.curves.new('h','CURVE'); t.dimensions='3D'; t.bevel_depth=.028; t.materials.append(gold); sp=t.splines.new('BEZIER'); sp.bezier_points.add(2); [setattr(b,'co',c) or setattr(b,'handle_left_type','AUTO') or setattr(b,'handle_right_type','AUTO') for b,c in zip(sp.bezier_points,((s*.27,0,.78),(s*.46,0,.70),(s*.16,0,.44)))]; link(bpy.data.objects.new('h',t)).location=(.35,1.35,1.10)
    for k in range(3): x=-.55+k*.9; lathe('l',[(.0001,.0),(.15,.0),(.13,.05),(.0001,.07)],emat('life'+str(k),(1,.05,.05),14),28).location=(x,1.62,2.72); box('lt',(x,1.62,2.9),(.05,.05,.3),st)
    box('beam',(.35,1.62,3.05),(3.4,.10,.10),st)
    for s in(-1,1): box('post',(.35+s*1.65,1.62,1.6),(.10,.10,3.0),st)
    def up(arm): aim(arm,'RightUpLeg',(-.06,-.75,-.66)); aim(arm,'RightLeg',(-.02,.25,-.97)); aim(arm,'RightArm',(-.45,-.35,-.80)); aim(arm,'RightForeArm',(.05,-.80,-.2)); aim(arm,'LeftArm',(.45,.45,-.75)); aim(arm,'LeftForeArm',(.15,.05,-.98)); fingers(arm,'Right',FIST); fingers(arm,'Left',FIST)
    fig('taroha',(.10,-1.22,.05),math.pi-.45,None,up)
    area('key',(-3.0,-3.2,3.4),(0,-.6,1.0),190,1.0,(1,.90,.78)); spot('cup',(.35,-.2,4.2),(.35,1.35,1.5),420,24,(1,.88,.62)); area('r',(3.0,.2,2.6),(0,-.8,1),110,.6,(1,.16,.10)); area('bl',(-2.6,2.4,3),(0,0,1.0),70,1,(.5,.65,1))
    C=((-.55,-7.4,2.5),(.25,.2,1.30),54)
else:              # the shed: one lamp, one board, chalk on the wall
    base(4.4,3.4); fl=mat('conc',(.10,.095,.09),.7); box('fl',(0,0,.03),(4.2,3.2,.03),fl); ply=wood('ply',(.20,.12,.055),(.34,.21,.10),.6,'z',2); 
    for k in range(9): box('w',(-1.87+.468*k,1.55,1.32),(.455,.07,2.6),ply,bev=.006)
    for x in(-2.02,2.02): box('stud',(x,1.45,1.32),(.10,.14,2.6),wood('stud',(.25,.15,.07),(.38,.24,.12),.6),bev=.01)
    box('top',(0,1.5,2.64),(4.2,.2,.08),wn,bev=.015); lathe('surr',[(.0001,0),(.43,0),(.43,.08)],mat('tyre',(.018,.018,.019),.8),64).rotation_euler=(math.pi/2,0,0); q=[o for o in bpy.data.objects if o.name.startswith('surr')][0]; q.location=(.2,1.50,1.76); board((.2,1.44,1.76),1.25,False)
    box('mat',(.2,-.15,.055),(.75,2.9,.02),mat('rub',(.02,.02,.022),.7)); box('oche',(.2,-1.05,.07),(.85,.05,.04),mat('ochr',(.55,.02,.03),.5),bev=.006)
    cb=mat('chalkb',(.012,.030,.022),.9); box('cb',(1.35,1.48,1.75),(.78,.03,1.0),cb); box('cbf',(1.35,1.49,1.75),(.86,.02,1.08),wn); ch=emat('chalk',(.8,.78,.72),.5)
    for t_,z in(('501',2.08),('441',1.86),('301',1.64),('40',1.42)): text(t_,(1.35,1.46,z),.20,ch,.0005,0,font=BEB)
    box('bench',(-1.45,1.05,.86),(1.1,.62,.07),ply,bev=.01); [box('bl',(-1.45+s*.48,1.05,.43),(.07,.5,.82),ply) for s in(-1,1)]
    for k,c in enumerate(((.55,.02,.02),(.02,.12,.40),(.70,.45,.05))): lathe('tin',[(.0001,0),(.085,0),(.085,.2),(.0001,.2)],mat('tin'+str(k),c,.35,.2),24).location=(-1.78+k*.23,1.1,.895)
    lathe('shade',[(.03,.24),(.07,.22),(.30,.0),(.31,.0)],mat('sh',(.02,.12,.07),.3,.4),40).location=(.2,.45,2.52); lathe('blb',[(.0001,-.02),(.06,.03),(.0001,.09)],emat('blb',(1,.72,.38),40),20).location=(.2,.45,2.53); box('cord',(.2,.45,2.95),(.012,.012,.5),mat('cord',(.01,.01,.01),.6))
    a=fig('tlee',(.05,-.95,.05),math.pi-.62,'aim'); held(a,Matrix.Rotation(math.pi-.62,3,'Z')@Vector((-.35,-1,.05)))
    spot('lamp',(.2,.45,2.45),(.2,.3,0),420,118,(1,.74,.42),.5,.12); area('key',(-3.0,-2.8,3.0),(0,-.6,1.1),90,1.0,(1,.86,.70)); spot('b',(.2,-.2,2.9),(.2,1.5,1.76),60,40,(1,.86,.66)); area('r',(3.0,1.4,2.4),(0,-.8,1.2),80,.6,(.45,.62,1))
    C=((-.4,-7.2,2.4),(.05,.2,1.18),56)
loc,to,lens=C; c=bpy.data.cameras.new('c'); c.lens=lens; c.sensor_width=36; c.dof.use_dof=True; c.dof.focus_distance=(Vector(loc)-Vector((0,-.2,1))).length; c.dof.aperture_fstop=1.4; o=link(bpy.data.objects.new('c',c)); o.location=loc; look(o,to); sc.camera=o; render(f'tile_{K}.png')
