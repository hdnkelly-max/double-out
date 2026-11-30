import sys, json, glob
import numpy as np
sys.path.insert(0,'../c109'); import compose as C
from PIL import Image, ImageDraw, ImageFilter
SL=json.load(open('../s4a/s4/house/slots/slots.json')); LIB=json.load(open('../c109/library.json'))
for st in SL['stages']: st['bare']=st['bare'].split('/')[-1]; st['paint_mask']=st['paint_mask'].split('/')[-1]
D='../c109/dmg/'
import plates as P
PAINT={0:SL['paints']['linen_white']}
# damage jobs per stage (plate fractions; x,y = anchor point; w = width fraction; a = anchor: floor = feet at y, wall/ceil = centre)
JOBS={0:[
 dict(id='dm_grime',  kind='grime', a=1.0, label='Deep clean'),
 dict(id='dm_window', file='boards',    x=.245,y=.32, w=.20, a='wall', label='Fix the broken window'),
 dict(id='dm_roof',   kind='plate', label='Fix the roof leak', note='ceiling band swaps to the finished plate; the stain, drip and bucket go'),
 dict(id='dm_line',   kind='plate', label='Line the walls', note='rusty iron and patchy ply swap to clean primed lining'),
 dict(id='dm_paint',  kind='plate', needs='dm_line', label='Paint the walls', note='pick a colour from the paint options; tints the lining mask'),
 dict(id='dm_floor',  file='floorhole', x=.30, y=.84, w=.22, a='floor_flat', label='Replace broken floorboards'),
 dict(id='dm_rubbish',file='rubbish',   x=.50, y=.86, w=.24, a='floor', label='Clear the rubbish', extra=[dict(file='boxes',x=.80,y=.75,w=.13,a='floor'),dict(file='rubbish',x=.70,y=.95,w=.14,a='floor',flip=1),dict(file='boxes',x=.13,y=.94,w=.09,a='floor',flip=1)]),
 dict(id='dm_cobweb', file='cobweb_web',x=.338,y=.104,w=.085,a='corner_tr', label='Get rid of the cobwebs'),
],
 1:[dict(id='dm_grime',kind='grime',a=.65,label='Deep clean'),
    dict(id='dm_ceiling',kind='plate',label='Fix the ceiling',note='rusty tin and the missing panel swap to a finished ceiling'),
    dict(id='dm_walls',file='peel_big',x=.53,y=.55,w=.11,rot=-8,a='wall',label='Patch and paint the walls',note='also swaps the wall band to the stopped, painted finish',extra=[dict(file='peel_small',x=.70,y=.57,w=.07,rot=14,flip=1),dict(file='peel_small',x=.39,y=.61,w=.06,rot=-20)]),
    dict(id='dm_rubbish',file='rubbish',x=.50,y=.88,w=.19,a='floor',label='Clear the rubbish',extra=[dict(file='boxes',x=.80,y=.82,w=.10,a='floor')]),
    dict(id='dm_cobweb',file='cobweb_web',x=.338,y=.125,w=.07,a='corner_tr',label='Get rid of the cobwebs')],
 2:[dict(id='dm_grime',kind='grime',a=.4,label='Deep clean'),
    dict(id='dm_walls',file='peel_small',x=.53,y=.56,w=.08,rot=10,a='wall',label='Patch and paint the walls',extra=[dict(file='peel_small',x=.70,y=.58,w=.06,rot=-15,flip=1)]),
    dict(id='dm_boxes',file='boxes',x=.78,y=.84,w=.11,a='floor',label='Unpack the boxes',extra=[dict(file='boxes',x=.45,y=.90,w=.09,a='floor',flip=1)])],
 3:[dict(id='dm_boxes',file='boxes',x=.78,y=.84,w=.11,a='floor',label='Unpack the boxes',extra=[dict(file='boxes',x=.46,y=.90,w=.09,a='floor',flip=1)]),
    dict(id='dm_walls',file='peel_small',x=.53,y=.57,w=.06,rot=-12,a='wall',label='Touch up the paint')]}
def grime(W,H,amt):
    rng=np.random.default_rng(7); n=rng.random((H//8,W//8)); n=np.asarray(Image.fromarray((n*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(float)/255
    yy,xx=np.mgrid[0:H,0:W]; v=np.clip(((xx/W-.5)**2+(yy/H-.45)**2)*2.2,0,1)
    v2=np.clip(v*1.6-.25,0,1); al=np.clip((.35*n*v2+.75*v2)*amt*.7,0,.72)
    col=np.zeros((H,W,4),np.uint8); col[...,0]=58; col[...,1]=44; col[...,2]=30; col[...,3]=(al*255).astype('uint8')
    return Image.fromarray(col)
def draw(base, job):
    W,H=base.size
    if job.get('kind')=='plate': return
    if job.get('kind')=='grime':
        g=grime(W,H,job['a']); base.alpha_composite(g)
        # desaturate + darken slightly underneath the grime
        return
    for it in [job]+job.get('extra',[]):
        s=Image.open(D+it['file']+'.png').convert('RGBA'); w=int(it['w']*W); s=s.resize((w,int(w*s.height/s.width)),Image.LANCZOS)
        if it.get('flip'): s=s.transpose(Image.FLIP_LEFT_RIGHT)
        if it.get('rot'): s=s.rotate(it['rot'],resample=Image.BICUBIC,expand=True)
        if it['file'].startswith('peel'):   # sit the patch into the wall: tone-match to the wall under it, darker, soft edge
            import numpy as _n
            x0=int(it['x']*W-s.width/2); y0=int(it['y']*H-s.height/2)
            under=_n.asarray(base.crop((x0,y0,x0+s.width,y0+s.height)).convert('RGB')).astype(float)
            sa=_n.asarray(s).astype(float); rgb=sa[...,:3]; L=rgb.mean(2,keepdims=True)/255
            tone=under.mean((0,1))
            # under the paint: stained plaster, a shade darker than the wall, keeping the sprite's own flake shading
            rgb=(tone*(0.5+0.45*L))*0.85+rgb*0.15
            a0=sa[...,3].astype('uint8')
            al=_n.asarray(Image.fromarray(a0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2.2))).astype(float)*.82
            s=Image.fromarray(_n.dstack([_n.clip(rgb,0,255),al]).astype('uint8'))
            # contact shadow under the lifted paint edge, plus a damp halo that fades into the wall
            hal=Image.fromarray(a0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.28))
            base.alpha_composite(Image.merge('RGBA',(Image.new('L',s.size,70),Image.new('L',s.size,52),Image.new('L',s.size,34),hal)),(x0,y0))
            sh=Image.fromarray(a0).filter(ImageFilter.GaussianBlur(3)).point(lambda v:int(v*.32))
            base.alpha_composite(Image.merge('RGBA',(Image.new('L',s.size,25),Image.new('L',s.size,18),Image.new('L',s.size,10),sh)),(x0+2,y0+3))
        if it['file']=='boards':
            sh=Image.new('RGBA',s.size,(0,0,0,0)); sh.putalpha(s.split()[3].point(lambda v:int(v*.55))); sh=Image.merge('RGBA',(Image.new('L',s.size,15),Image.new('L',s.size,10),Image.new('L',s.size,5),sh.split()[3])).filter(ImageFilter.GaussianBlur(5))
            base.alpha_composite(sh,(int(it['x']*W-s.width/2+6),int(it['y']*H-s.height/2+9)))
        a=it.get('a',job.get('a','wall')); x=it['x']*W-s.width/2
        if a in ('floor',): y=it['y']*H-s.height; C.contact(base,it['x']*W,it['y']*H,s.width*.55,.55)
        elif a=='floor_flat': y=it['y']*H-s.height/2
        elif a=='ceil': y=it['y']*H-s.height/2
        elif a=='corner_tr': x=it['x']*W-s.width; y=it['y']*H
        else: y=it['y']*H-s.height/2
        if a=='wall':  # sit the patch into the wall: slight multiply tint
            sh=s.copy(); 
        base.alpha_composite(s,(int(x),int(y)))
def room(si, fixed, furnished=False):
    st=SL['stages'][si]; pick=dict(st['default'])
    if furnished: pick.update(cards='frame_solid_oak',trophy='trophy_walnut_case',deco='deco_neon_wall',feature='ft_jukebox',rug='ru_jute' if 'ru_jute' in LIB else 'rug_kilim',plant_floor='plant_monstera',_cards=sorted(glob.glob('../s4a/s4/cards/ids/*.webp'))[:6],_trophies=['cup_bronze','cup_gold_cup'])
    else: pick.update(cards='frame_matte_black',_cards=sorted(glob.glob('../s4a/s4/house/slots/lib/prints/*.webp')))
    pick={k:v for k,v in pick.items() if k.startswith('_') or v in LIB}
    bare=st['bare']
    if si in P.REG:
        f2=list(fixed)+(['dm_line'] if si==1 and 'dm_walls' in fixed else [])
        P.plate(si,f2,paint_rgb=PAINT.get(si)).save('../c109/_plate_tmp.webp',quality=95); st['bare']='_plate_tmp.webp'
    b=C.compose(si,pick,SL,LIB); st['bare']=bare
    for j in JOBS[si]:
        if j['id'] not in fixed: draw(b,j)
    return b.convert('RGB')
if __name__=='__main__':
    si=0; ids=[j['id'] for j in JOBS[si]]
    steps=[('Run-down (move-in day)',[]),('Half fixed: rubbish, roof leak, window, walls lined',['dm_rubbish','dm_roof','dm_window','dm_line']),('Fully fixed: painted (Linen White default), floor, clean',ids),('Furnished',ids)]
    T=[room(si,f,furn) for (lab,f),furn in zip(steps,[0,0,0,1])]
    PC=['linen_white','heritage_sage','midnight_navy','graphite','feature_terracotta']
    S=Image.new('RGB',(2*650+10,2*437+70+215),(20,20,24)); Dd=ImageDraw.Draw(S)
    for i,(t,(lab,_)) in enumerate(zip(T,steps)):
        x=10+(i%2)*650; y=35+(i//2)*452; S.paste(t.resize((640,427)),(x,y)); Dd.text((x,y-18),f'{i+1}. {lab}',fill=(255,255,255))
    y=35+2*452; Dd.text((10,y-14),'"Paint the walls" job: the player picks the colour (paint options)',fill=(255,255,255))
    keep=PAINT[0]
    for k,pc in enumerate(PC):
        PAINT[0]=SL['paints'][pc]; t=room(si,ids); S.paste(t.resize((252,168)),(10+k*260,y+4)); Dd.text((10+k*260,y+176),pc.replace('_',' '),fill=(200,200,200))
    PAINT[0]=keep
    S.save(sys.argv[1],quality=85)
    json.dump(JOBS,open('dmg_jobs.json','w'),indent=1)
    T=[room(i,[]) for i in range(4)]+[room(i,[j['id'] for j in JOBS[i]]) for i in range(4)]
    S=Image.new('RGB',(4*490+10,2*350+20),(20,20,24)); Dd=ImageDraw.Draw(S)
    for i,t in enumerate(T): S.paste(t.resize((480,320)),(10+(i%4)*490,30+(i//4)*350)); Dd.text((10+(i%4)*490,10+(i//4)*350),f'Stage {i%4+1} '+('move-in day' if i<4 else 'all jobs done')+f' ({len(JOBS[i%4])} jobs)',fill=(255,255,255))
    S.save('dmg_stages.jpg',quality=84)

def each_job(si=0,out='dmg_each.jpg'):
    """QA: every job left undone on its own (all others bought), to check each band swap and overlay independently"""
    ids=[j['id'] for j in JOBS[si]]; n=len(ids); cols=4; rows=(n+cols-1)//cols
    S=Image.new('RGB',(cols*330+10,rows*240+10),(20,20,24)); Dd=ImageDraw.Draw(S)
    for k,jid in enumerate(ids):
        f=[i for i in ids if i!=jid and not (jid=='dm_line' and i=='dm_paint')]
        t=room(si,f).resize((320,213)); x=10+(k%cols)*330; y=24+(k//cols)*240; S.paste(t,(x,y)); Dd.text((x,y-16),'only undone: '+[j['label'] for j in JOBS[si] if j['id']==jid][0],fill=(255,255,255))
    S.save(out,quality=85)
