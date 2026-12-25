# TOPS title: the walk-on at Alexandra Palace's Great Hall. usage: title_palace.py <layer> <tall|wide> <who> <height px> <samples> [quick]
# layers: bg (beauty, no beams or phones) | beama beamb phones (light on black, linear->sRGB) | depth | hero rim (figure with alpha; its two stage rims alone) | group grim (the four mates)
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from title_hero import *
layer,frame,who,H,S=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); quick='quick' in sys.argv; random.seed(7)
CAMZ=1.0; DIST=2.7; CAMX=.36
# every frame shares one camera position, so layers register: (width, top z, bottom z, centre x) in metres on the hero's plane
FR={'tall':(1.12,2.24,-.19,.03),'wide':(3.45,2.06,.0,-.80),'hero':(1.20,1.95,-.05,-.06),'four':(2.6,1.98,-.05,.02)}
def camera(fr,focus=DIST,f=2.4):
    w,t,b,cx=FR[fr]; h=t-b; sc=bpy.context.scene; sc.render.resolution_y=H; sc.render.resolution_x=int(round(H*w/h/2)*2); return cam((CAMX,-DIST,CAMZ),36*DIST/h,(cx-CAMX)/h,((t+b)/2-CAMZ)/h,focus,f)
sc=reset(S,100,H,transparent=layer in('hero','rim','group','grim')); world((.05,.07,.12),.12)
def hidden(o): o.visible_camera=False; return o
def emat(name,col,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=s; o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); return m
def beam_mat(col,s):
    """additive light shaft: brightest at the lamp and through the middle, gone at the far end and at its edges"""
    m=bpy.data.materials.new('beam'); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); a=N.new('ShaderNodeAddShader'); tr=N.new('ShaderNodeBsdfTransparent'); e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1)
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; inv=N.new('ShaderNodeMath'); inv.operation='SUBTRACT'; inv.inputs[0].default_value=1; L.new(lw.outputs['Facing'],inv.inputs[1]); pw=N.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=2.6; L.new(inv.outputs[0],pw.inputs[0])
    tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sp.inputs[0]); f=N.new('ShaderNodeMath'); f.operation='SUBTRACT'; f.inputs[0].default_value=1; L.new(sp.outputs['Z'],f.inputs[1]); f2=N.new('ShaderNodeMath'); f2.operation='POWER'; f2.inputs[1].default_value=1.8; L.new(f.outputs[0],f2.inputs[0])
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.35; n.inputs['Detail'].default_value=3; ob=N.new('ShaderNodeNewGeometry'); L.new(ob.outputs['Position'],n.inputs['Vector']); nr=N.new('ShaderNodeMapRange'); nr.inputs[1].default_value=.3; nr.inputs[2].default_value=.75; nr.inputs[3].default_value=.45; nr.inputs[4].default_value=1.2; L.new(n.outputs[0],nr.inputs[0])
    m1=N.new('ShaderNodeMath'); m1.operation='MULTIPLY'; L.new(pw.outputs[0],m1.inputs[0]); L.new(f2.outputs[0],m1.inputs[1]); m2=N.new('ShaderNodeMath'); m2.operation='MULTIPLY'; L.new(m1.outputs[0],m2.inputs[0]); L.new(nr.outputs[0],m2.inputs[1]); m3=N.new('ShaderNodeMath'); m3.operation='MULTIPLY'; m3.inputs[1].default_value=s; L.new(m2.outputs[0],m3.inputs[0]); L.new(m3.outputs[0],e.inputs[1])
    L.new(tr.outputs[0],a.inputs[0]); L.new(e.outputs[0],a.inputs[1]); L.new(a.outputs[0],o.inputs[0]); return m
def beam(p,to,r0,r1,m):
    d=Vector(to)-Vector(p); o=lathe('beam',[(r0,0),(r0+(r1-r0)*.5,d.length*.5),(r1,d.length)],m,40); o.location=p; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False; return o
def haze(y,w,h,z,col,s,sc_=.12):
    m=bpy.data.materials.new('haze'); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); a=N.new('ShaderNodeAddShader'); tr=N.new('ShaderNodeBsdfTransparent'); e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc_; n.inputs['Detail'].default_value=5; g=N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'],n.inputs['Vector'])
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(-1,-1,0); mp.inputs['Scale'].default_value=(2,2,1); L.new(tc.outputs['Generated'],mp.inputs[0]); gr=N.new('ShaderNodeTexGradient'); gr.gradient_type='QUADRATIC_SPHERE'; L.new(mp.outputs[0],gr.inputs[0]); mm=N.new('ShaderNodeMath'); mm.operation='MULTIPLY'; L.new(n.outputs[0],mm.inputs[0]); L.new(gr.outputs[0],mm.inputs[1]); m3=N.new('ShaderNodeMath'); m3.operation='MULTIPLY'; m3.inputs[1].default_value=s; L.new(mm.outputs[0],m3.inputs[0]); L.new(m3.outputs[0],e.inputs[1]); L.new(tr.outputs[0],a.inputs[0]); L.new(e.outputs[0],a.inputs[1]); L.new(a.outputs[0],o.inputs[0])
    q=mesh('haze',[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],m); q.location=(0,y,z); q.rotation_euler=(math.pi/2,0,0); q.visible_shadow=q.visible_diffuse=q.visible_glossy=False; return q

def led_floor():
    # black glass LED tiles: half metre panels with fine seams, slightly uneven gloss, scuffed
    m=mat('ledf',(.010,.010,.012),.16,0,coat=.4); t=m.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry'); k=N.new('ShaderNodeTexBrick'); k.offset=0; k.inputs['Color1'].default_value=(.012,.012,.014,1); k.inputs['Color2'].default_value=(.018,.018,.021,1); k.inputs['Mortar'].default_value=(.0,.0,.0,1); k.inputs['Scale'].default_value=1; k.inputs['Mortar Size'].default_value=.006; k.inputs['Brick Width'].default_value=.51; k.inputs['Row Height'].default_value=.51; L.new(g.outputs['Position'],k.inputs['Vector']); L.new(k.outputs[0],b.inputs['Base Color'])
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=6; L.new(g.outputs['Position'],n.inputs['Vector']); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.35; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.12; mr.inputs[4].default_value=.34; L.new(n.outputs[0],mr.inputs[0]); L.new(mr.outputs[0],b.inputs['Roughness']); return m
SET=layer=='bg'
STAGEY=19; back=STAGEY+6
def build_set():
    fl=mat('floor',(.018,.018,.02),.32); red=mat('carpet',(.20,.006,.01),.95,sheen=.6); blk=mat('blk',(.012,.012,.014),.55); steel=mat('rail',(.6,.62,.65),.25,1); led=emat('led',(1,.96,.9),3.2); ledr=emat('ledr',(1,.012,.012),3.0); ledg=emat('ledg',(1,.55,.14),4.5); iron=mat('iron',(.05,.055,.07),.5,.6)
    mesh('floor',[(-30,-6,0),(30,-6,0),(30,40,0),(-30,40,0)],[(0,1,2,3)],fl); 
    box('walk',(0,(STAGEY-6)/2-.4,.02),(2.04,STAGEY+5.2,.04),led_floor())
    for s in(-1,1):
        box('bar',(s*1.18,8.6,.27),(.07,18.6,.54),blk,bev=.01); box('rail',(s*1.18,8.6,.56),(.08,18.6,.04),steel,bev=.015); box('ledb',(s*1.138,8.6,.50),(.012,18.6,.018),led); box('ledf',(s*1.045,8.6,.045),(.030,18.6,.02),led)
    rib=bpy.data.materials.new('ribbon'); rib.use_nodes=True; t_=rib.node_tree; t_.nodes.clear(); e_=t_.nodes.new('ShaderNodeEmission'); g_=t_.nodes.new('ShaderNodeNewGeometry'); w_=t_.nodes.new('ShaderNodeTexWave'); w_.bands_direction='Y'; w_.inputs['Scale'].default_value=.16; w_.wave_profile='SAW'; t_.links.new(g_.outputs['Position'],w_.inputs['Vector']); c_=t_.nodes.new('ShaderNodeValToRGB'); c_.color_ramp.elements[0].color=(.10,.001,.002,1); c_.color_ramp.elements[1].color=(.75,.012,.016,1); t_.links.new(w_.outputs[0],c_.inputs[0]); t_.links.new(c_.outputs[0],e_.inputs[0]); e_.inputs[1].default_value=.85; o_=t_.nodes.new('ShaderNodeOutputMaterial'); t_.links.new(e_.outputs[0],o_.inputs[0])
    cw_=emat('ribt',(1,.93,.80),1.5); bf=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../fonts/bebas.ttf'))
    for s in(-1,1):
        box('rb',(s*1.142,8.6,.28),(.006,18.6,.33),rib)
        for k in range(9):
            cu=bpy.data.curves.new('rt','FONT'); cu.body='TOPS' if k%2==0 else 'SEASON 5'; cu.font=bf; cu.size=.30; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.materials.append(cw_); q=link(bpy.data.objects.new('rt',cu)); q.location=(s*1.136,.6+k*2.1,.28); q.rotation_euler=(math.pi/2,0,-s*math.pi/2)
    sk=[emat('spark',(1,.62,.22),14),emat('spark2',(1,.85,.55),24)]
    for sx in(-5.2,-3.3,3.3,5.2):
        for k in range(230):
            a=random.gauss(0,.16); v=random.uniform(3.2,7.4); tt=random.random()**.8*1.05; x_=sx+math.sin(a)*v*tt; z_=1.3+math.cos(a)*v*tt-4.9*tt*tt*.8
            if z_<1.25: continue
            box('sp',(x_,STAGEY+.4+random.uniform(-.2,.2),z_),(.018,.018,.09*random.uniform(.5,1.8)),random.choice(sk),rot=(0,a+.9*tt*(1 if a>0 else -1),0))
    # stage: black deck with a red lit lip, gold fins, a big lit board in the middle, two side screens
    box('deck',(0,STAGEY+5,.6),(20,10,1.2),blk); box('lip',(0,STAGEY-.02,1.16),(20,.05,.07),ledr); box('lip2',(0,STAGEY-.02,.1),(20,.05,.03),ledg)
    for i in range(4): box('step',(0,STAGEY-.35*(i+1)+.2,.6-.12*i-.1),(2.4,.36,1.0-.24*i),blk)
    box('wall',(0,back+.4,5),(22,.4,10),mat('drape',(.012,.01,.014),.9))
    for k in range(-6,7):
        if abs(k)<2: continue
        x=k*1.45; hh=6.6-abs(abs(k)-2)*.45; box('fin',(x,back,1.2+hh/2),(.5,.22,hh),mat('fin',(.05,.006,.008),.35,.2)); box('finl',(x+.29*(1 if k<0 else -1),back-.12,1.2+hh/2),(.055,.05,hh),ledg if k%2 else ledr)
    box('arch',(0,back-.05,4.6),(3.9,.3,6.6),mat('arch',(.010,.002,.003),.55)); 
    for s in(-1,1): box('al',(s*1.98,back-.25,4.6),(.09,.08,6.7),ledg)
    bigtext('THE GREAT HALL',(0,back-.30,7.1),.74,emat('hallt',(1,.66,.26),3.4)); bigtext('SEASON 5',(0,back-.30,6.45),.40,emat('hallt2',(1,.93,.80),2.2))
    box('at',(0,back-.25,7.95),(4.05,.08,.09),ledg)
    bw=mat('bw',(.72,.66,.52),.8); bk=mat('bk',(.012,.012,.012),.8); br=mat('brd',(.55,.012,.016),.7); bg=mat('bgn',(.01,.22,.07),.7); q=lathe('surr',[(.0001,0),(1.02,0),(1.02,.10)],mat('sur',(.02,.02,.022),.5),64); q.rotation_euler=(math.pi/2,0,0); q.location=(0,back-.24,3.7)
    for k in range(20):
        a0=2*math.pi*(k-.5)/20; a1=2*math.pi*(k+.5)/20
        for r0,r1,m in((.05,.42,bk if k%2==0 else bw),(.42,.46,br if k%2==0 else bg),(.46,.70,bk if k%2==0 else bw),(.70,.74,br if k%2==0 else bg)):
            v=[(r*math.sin(a0+(a1-a0)*u/3),0,r*math.cos(a0+(a1-a0)*u/3)) for r in(r0,r1) for u in range(4)]; mesh('bs',v,[(u,u+1,u+5,u+4) for u in range(3)],m).location=(0,back-.40,3.7)
    q=lathe('hal',[(.99,0),(1.015,0)],emat('hal',(1,.93,.80),5),64); q.rotation_euler=(math.pi/2,0,0); q.location=(0,back-.3,3.7)
    for s in(-1,1):
        box('scr',(s*7.6,STAGEY+1.5,6.1),(5.2,.2,3.2),emat('scr',(.50,.006,.010),1.5)); bigtext('TOPS',(s*7.6,STAGEY+1.36,5.85),1.75,emat('scrg',(1,.86,.62),2.4)); box('scr3',(s*7.6,STAGEY+1.37,7.05),(3.1,.02,.34),emat('scrr',(1,.03,.04),3.2)); box('scf',(s*7.6,STAGEY+1.6,6.1),(5.5,.2,3.5),blk)
    # truss with lamps
    for z,y in((9.2,STAGEY-.5),(10.6,STAGEY+3)):
        for dy,dz in((0,0),(.5,0),(0,.5),(.5,.5)): box('tr',(0,y+dy,z+dz),(24,.07,.07),iron)
        for k in range(-24,25): box('tw',(k*.5,y,z+.25),(.035,.035,.62),iron,rot=(0,.75*(1 if k%2 else -1),0))
    # the hall: iron ribs and the rose window on the end wall
    for i in range(9):
        y=1+i*4.2; R=15; pts=[(R*math.cos(a),R*math.sin(a)*.92+6.5) for a in [math.pi*j/36 for j in range(37)]]
        v=[];f=[]
        for x,z in pts:
            n=Vector((x,0,z-6.5)).normalized()
            for dr,dy in((0,-.16),(0,.16),(.42,.16),(.42,-.16)): v.append((x-n.x*dr,y+dy,z-n.z*dr))
        for j in range(36):
            for q in range(4): f.append((j*4+q,j*4+(q+1)%4,j*4+4+(q+1)%4,j*4+4+q))
        mesh('rib',v,f,iron)
    roof=[];rf=[]
    for j in range(37):
        a=math.pi*j/36; roof+=[(15.2*math.cos(a),-4,15.2*math.sin(a)*.92+6.6),(15.2*math.cos(a),37,15.2*math.sin(a)*.92+6.6)]
    for j in range(36): rf.append((2*j,2*j+1,2*j+3,2*j+2))
    mesh('roof',roof,rf,mat('roof',(.03,.035,.05),.8)); box('end',(0,37,10),(34,.4,26),mat('end',(.035,.035,.045),.9))
    # the organ under the rose window, and the hall's columns down both sides
    pm=mat('pipe',(.35,.27,.14),.35,.8)
    for k in range(-26,27):
        x=k*.36; hh=6.5+2.8*math.cos(k/26*math.pi*2.5)**2; lathe('pipe',[(.15,0),(.15,hh),(.0001,hh+.1)],pm,12).location=(x,35.8,4.2)
    box('case',(0,36,2.6),(20,1.2,4.2),mat('case',(.05,.03,.02),.6))
    for i in range(9):
        for s in(-1,1): box('col',(s*13.6,1+i*4.2,5),(.7,.7,10),iron,bev=.05); area('up',(s*12.9,1+i*4.2,.6),(s*13.6,1+i*4.2,9),45,.4,(.25,.42,1),spread=70)
    RW=emat('rose',(.08,.14,.42),.30); 
    for rr0,rr1,n in((.0,.75,8),(.95,2.1,12),(2.3,3.2,24)):
        for k in range(n):
            a0=2*math.pi*(k+.1)/n; a1=2*math.pi*(k+.9)/n; v=[(r*math.cos(a0+(a1-a0)*u/5),0,r*math.sin(a0+(a1-a0)*u/5)) for r in(max(rr0,.12),rr1) for u in range(6)]; mesh('rs',v,[(u,u+1,u+7,u+6) for u in range(5)],RW).location=(0,36.6,17.0)
    # light shafts: white fans over the crowd, two tight ones crossing behind the hero's head
    if layer not in('beama','beamb'): return finish_set()
    A=layer=='beama'
    W=beam_mat((1,1,1),1.7); W2=beam_mat((1,1,1),1.2); RD=beam_mat((1,1,1),1.0)
    for i,(x,tx,tz) in enumerate([(-7,-3.2,.2),(-5.4,-11,5),(-3.8,-7.5,1.5),(-2.2,2.6,.2),(2.2,-2.6,.2),(3.8,7.5,1.5),(5.4,11,5),(7,3.2,.2)]):
        if (i%2==0)==A: beam((x,STAGEY-.6,9.0),(tx,5,tz),.09,1.05,W)
    for i,(x,tx,tz) in enumerate([(-8,-16,11),(-6,-4,16),(6,4,16),(8,16,11)]):
        if (i in(0,2))==A: beam((x,STAGEY-.6,9.0),(tx,3,tz),.10,1.1,W2)
    for x,tx in((-9,-1),(9,1)):
        if (x<0)==A: beam((x,STAGEY+2.6,10.4),(tx*9,4,8),.10,1.3,RD)
def finish_set():
    if layer=='phones':   # the banked seats up both sides: hundreds of small lights
        ph=emat('phone',(1,1,1),22)
        for k in range(520):
            x=random.uniform(2.2,13.2)*random.choice((-1,1)); y=random.uniform(4.5,18.2); box('ph',(x,y,1.75+max(0,abs(x)-3.5)*.42+random.uniform(-.12,.2)),(.07,.012,.045),ph)
    lens=emat('lens',(1,.98,.95),26)
    for x in(-7,-5.4,-3.8,-2.2,2.2,3.8,5.4,7): q=lathe('ln',[(.0001,0),(.095,0)],lens,16); q.location=(x,STAGEY-.7,9.0); q.rotation_euler=(math.pi/2,0,0)
    haze(17.5,26,8,2.6,(1,.42,.22),.16); haze(30,34,24,12,(.25,.36,.7),.05)
    # stage light on everything
    area('back1',(-6,STAGEY-1,8.6),(-3,4,1),800,3,(1,.93,.85),spread=110); area('back2',(6,STAGEY-1,8.6),(3,4,1),800,3,(1,.93,.85),spread=110)
    area('backR',(-9,10,7),(-4,6,1.2),700,2.5,(1,.20,.14)); area('backG',(9,10,7),(4,6,1.2),700,2.5,(1,.66,.34)); area('house',(0,-1,12),(0,8,0),160,14,(.35,.5,1))
    area('roofl',(0,20,7),(0,26,20),1500,10,(.35,.5,1)); area('deckl',(0,STAGEY+2,8.8),(0,back,3),900,5,(1,.85,.7)); spot('brd',(0,STAGEY+1,8.5),(0,back,3.7),2200,17)
def fans(me):
    """grey club polos become fancy dress and team shirts: every copy takes its own colour, on the cloth only"""
    for s in me.material_slots:
        t=s.material.node_tree; N=t.nodes; L=t.links
        for b in [n for n in N if n.type=='BSDF_PRINCIPLED']:
            l=b.inputs['Base Color'].links
            if not l: continue
            src=l[0].from_socket; hs=N.new('ShaderNodeSeparateColor'); hs.mode='HSV'; L.new(src,hs.inputs[0]); m=N.new('ShaderNodeMapRange'); m.inputs[1].default_value=.14; m.inputs[2].default_value=.30; m.inputs[3].default_value=1; m.inputs[4].default_value=0; L.new(hs.outputs[1],m.inputs[0])
            oi=N.new('ShaderNodeObjectInfo'); r=N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; E=r.color_ramp.elements; cs=[(1.6,.05,.06),(.08,.08,.10),(1.7,1.15,.18),(1.5,1.45,1.3),(.10,.75,.28),(1.6,.04,.05),(.10,.22,1.1),(1.7,.5,.06),(.75,.72,.70)]
            while len(E)<len(cs): E.new(len(E)/len(cs))
            for k,c in enumerate(cs): E[k].position=k/len(cs); E[k].color=(*c,1)
            L.new(oi.outputs['Random'],r.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.clamp_result=False; L.new(m.outputs[0],x.inputs[0]); L.new(src,x.inputs[6]); L.new(r.outputs[0],x.inputs[7]); L.new(x.outputs[2],b.inputs['Base Color'])
def bigtext(t,p,size,m):
    f=[x for x in bpy.data.fonts if 'ebas' in x.name]; cu=bpy.data.curves.new('bt','FONT'); cu.body=t; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.font=f[0] if f else bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../fonts/bebas.ttf')); cu.materials.append(m); o=link(bpy.data.objects.new('bt',cu)); o.location=p; o.rotation_euler=(math.pi/2,0,0); return o
def crowd():
    names=['tshazza','tbigmal','ttama','tfallon'] if quick else ['tshazza','tbigmal','ttama','tfallon','tbenrobb','tblair','tcody','tgaz','thaupai','thone','tjonny','tjosh','tkane','tkayden','tmaree','tpita','trangi','tscott','tpete']
    poses=[((-.35,-.25,.9),(-.1,-.3,.95),(.35,-.25,.9),(.1,-.3,.95)),((-.45,-.5,.74),(.12,-.35,.93),(.45,.05,-.88),(.2,-.4,-.85)),((-.4,.05,-.9),(-.1,-.7,-.2),(.4,-.5,.76),(-.1,-.3,.94)),((-.6,-.5,.3),(.55,-.6,.6),(.6,-.5,.3),(-.55,-.6,.6))]
    M_=[]; ph=emat('phone',(.85,.93,1),26); tops=[]
    hr=mat('hatr',(.55,.01,.015),.8,sheen=.5); hw=mat('hatw',(.8,.8,.78),.9,sheen=.5); ho=mat('hato',(.9,.22,.02),.5); hy=mat('haty',(.9,.62,.05),.6); hg=mat('hatg',(.02,.35,.10),.6); hb=mat('hatb',(.02,.10,.55),.6); card=mat('card',(.85,.85,.82),.6); cr=mat('cardr',(.6,.01,.015),.5)
    def hat(p,rz):
        k=random.random(); q=[]
        if k<.34: q=[lathe('h',[(.235,0),(.245,.05),(.215,.06)],hw,20),lathe('h',[(.21,.05),(.13,.2),(.05,.34),(.0001,.38)],hr,20),lathe('h',[(.0001,.34),(.05,.37),(.05,.41),(.0001,.44)],hw,12)]
        elif k<.48: q=[lathe('h',[(.27,0),(.27,.03),(.17,.03),(.07,.48),(.0001,.48)],ho,20),lathe('h',[(.146,.16),(.111,.32)],hw,20)]
        elif k<.62: c=random.choice([hg,hy,hb]); q=[lathe('h',[(.36,.0),(.36,.02),(.2,.03),(.19,.26),(.0001,.27)],c,20)]
        elif k<.72: q=[lathe('h',[(.21,.0),(.22,.12),(.0001,.20)],random.choice([hy,hb,hg]),20)]
        for o in q: o.location=p; o.rotation_euler=(random.uniform(-.1,.12),random.uniform(-.1,.1),rz)
    def sign(p):
        c=box('sg',p,(.62,.02,.36),card,rot=(0,random.uniform(-.12,.12),0)); cu=bpy.data.curves.new('t','FONT'); cu.body='180'; cu.size=.36; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.002; cu.materials.append(cr); o=link(bpy.data.objects.new('t',cu)); o.location=(p[0],p[1]-.014,p[2]); o.rotation_euler=(math.pi/2,c.rotation_euler[1],0)
    for n in names:
        root,arm,me=load(n); shrink(256); tune(me,sss=0); fans(me)
        for k,(a,b,c,d) in enumerate(poses if not quick else poses[:3]):
            for pb in arm.pose.bones: pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
            bpy.context.view_layer.update(); aim(arm,'RightArm',a); aim(arm,'RightForeArm',b); aim(arm,'LeftArm',c); aim(arm,'LeftForeArm',d); fingers(arm,'Right',FIST); hp=wpos(arm,'RightHandMiddle1' if k<2 else 'LeftHandMiddle1'); fm=frozen(arm,me,f'{n}{k}'); hz=max(v.co.z for v in fm.vertices); hd=wpos(arm,'Head'); M_.append((fm,Vector(hp),Vector((hd.x,hd.y,hz-.12)),k))
        for o in [me,arm]: bpy.data.objects.remove(o)
    row=0; y=.15
    while y<STAGEY-2.5:
        x=1.46+(row%2)*.26
        while x<9.5:
            for s in(-1,1):
                if y<2.2 and x>5: continue
                m,hp,ht,pk=random.choice(M_); o=link(bpy.data.objects.new('fan',m)); g=random.uniform(.93,1.06); o.scale=(g,)*3; r=random.uniform(-.35,.35)-s*.35; o.rotation_euler=(0,0,r); o.location=(s*x+random.uniform(-.1,.1),y+random.uniform(-.15,.15),random.uniform(-.04,.05))
                RZ=Matrix.Rotation(r,3,'Z'); hat(Vector(o.location)+RZ@(ht*g),r)
                if pk==0 and random.random()<.22: sign(Vector(o.location)+RZ@Vector((0,-.3*g,1.95*g)))
                elif random.random()<(.55 if y>5 else .15):
                    p=Vector(o.location)+Matrix.Rotation(r,3,'Z')@(hp*g)+Vector((0,-.06,.09)); q=box('ph',p,(.085,.012,.045) if y<6 else (.075,.012,.05),ph)
            x+=.54
        y+=.72; row+=1
def hero_lights(k=1.0):
    # warm key from high camera left, soft fill low right, two hard rims off the stage: white left, red-gold right
    area('key',(-1.7,-2.5,2.75),(-.05,0,1.42),66*k,1.1,(1,.94,.86)); area('fill',(1.9,-2.6,.9),(0,0,1.2),13*k,1.6,(.62,.76,1))
    area('floor',(0,-.35,.06),(0,-.1,1.4),3.2*k,1.1,(1,.80,.66)); area('rimL',(-1.55,1.7,2.5),(0,0,1.35),190*k,.55,(.84,.92,1)); area('rimR',(1.5,1.5,2.1),(0,0,1.25),170*k,.55,(1,.28,.12)); area('hair',(.1,1.3,3.1),(0,0,1.7),70*k,.6,(1,.95,.9))
def hero(n,x=0,y=0,rz=0,kind='aim',darts=True,scale=1.78):
    root,arm,me=load(n,scale); tune(me); dress(n,me); pose(arm,kind)
    for s in me.material_slots:
        for nd in s.material.node_tree.nodes:
            if nd.type=='BSDF_PRINCIPLED': nd.inputs['Sheen Weight'].default_value=.12; nd.inputs['Sheen Roughness'].default_value=.4
    root.location=(x,y,0); root.rotation_euler=(0,0,rz); bpy.context.view_layer.update()
    if darts and kind=='aim': d=dart(scale=3.0); dv=Matrix.Rotation(rz,3,'Z')@Vector((-.72,-.80,.07)); p=pinch(arm); point(d,p+dv.normalized()*.175,dv,.4)
    if darts and kind=='show':
        p=(wpos(arm,'LeftHandMiddle2')+wpos(arm,'LeftHandThumb2'))/2
        for k,(a_,b_) in enumerate(((-.30,.06),(.02,-.10),(.32,.10))): dv=Vector((a_,b_-.25,-1)); d=dart(scale=2.7); point(d,p+dv.normalized()*.16,dv,.3+k)
    return root,arm,me
def black_all(keep):
    k=mat('void',(0,0,0),1); k.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
    for me in bpy.data.meshes:
        for i,m in enumerate(me.materials):
            if m and not m.name.startswith(keep): me.materials[i]=k
    for c in bpy.data.curves:
        for i,m in enumerate(c.materials): c.materials[i]=k
    for l in bpy.data.lights: l.energy=0
    world((0,0,0),0); sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
if layer in('bg','beama','beamb','phones','depth'):
    build_set(); crowd()
    if layer=='bg':
        r,a,m=hero('hayden' if who=='none' else who); hidden(m); hero_lights(.45)
        for o in bpy.data.objects:
            if o.name.split('.')[0] in('pt','br','sh','fl'): hidden(o)
        for o in list(bpy.data.objects):
            if o.name.startswith('ph') and o.type=='MESH': bpy.data.objects.remove(o)
    elif layer=='phones': black_all('phone')
    elif layer=='depth':
        black_all('none'); m=bpy.data.materials.new('dep'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); cd=t.nodes.new('ShaderNodeCameraData'); mt=t.nodes.new('ShaderNodeMath'); mt.operation='DIVIDE'; mt.inputs[0].default_value=2.2; t.links.new(cd.outputs['View Z Depth'],mt.inputs[1]); e=t.nodes.new('ShaderNodeEmission'); t.links.new(mt.outputs[0],e.inputs[1]); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); bpy.context.view_layer.material_override=m; sc.view_settings.view_transform='Raw'
    else: black_all('beam')
    camera(frame); render(f'palace_{frame}_{layer}.png')
elif layer in('hero','rim','group','grim'):
    if layer in('hero','rim'): hero(who); k=1; fr='hero'; nm=f'{layer}_{who}'
    else:
        for n,x,y,rz,kd in(('tdavid',-.78,.44,.12,'stand'),('tlee',.76,.38,-.14,'hips'),('hayden',-.17,0,.03,'aim'),('tgene',.30,.12,-.05,'stand')): hero(n,x,y,rz,kd)
        k=1.25; fr='four'; nm=layer
    hero_lights(k)
    if layer in('rim','grim'):   # the two stage rims alone: left in red, right in green, packed to grey tiles by title_pack.py
        for l in bpy.data.lights:
            if l.name.startswith('rimL'): l.color=(1,0,0); l.energy*=1.6
            elif l.name.startswith('rimR'): l.color=(0,1,0); l.energy*=1.6
            else: l.energy=0
        world((0,0,0),0); sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
        for m in bpy.data.materials:
            if m.use_nodes:
                for n in m.node_tree.nodes:
                    if n.type=='BSDF_PRINCIPLED':
                        for q in list(n.inputs['Base Color'].links): m.node_tree.links.remove(q)
                        n.inputs['Base Color'].default_value=(.35,.35,.35,1)
    camera(fr,f=8); render(nm+'.png')
