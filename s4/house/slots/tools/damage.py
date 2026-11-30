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
 1:[dict(id='dm_floor',kind='carpet',y0=.738,tile='tile_carpet_beige',exclude=[(0,.45,.158,.895),(.19,.58,.285,.78),(.948,.58,1,.86)],shade=.9,label='Lift the stained carpet',extra=[dict(file='stain_ceil',x=.55,y=.90,w=.16,a='floor_flat',op=.45),dict(file='carpet_curl',x=.80,y=.95,w=.19,a='floor')]),
    dict(id='dm_grime',kind='grime',a=.65,label='Deep clean'),
    dict(id='dm_ceiling',kind='plate',label='Fix the ceiling',note='rusty tin and the missing panel swap to a finished ceiling'),
    dict(id='dm_walls',file='peel_big',x=.53,y=.55,w=.11,rot=-8,a='wall',tone=.45,label='Patch and paint the walls',note='also swaps the wall band to the stopped, painted finish',extra=[dict(file='peel_small',x=.70,y=.57,w=.07,rot=14,flip=1),dict(file='peel_small',x=.39,y=.61,w=.06,rot=-20)]),
    dict(id='dm_rubbish',file='rubbish',x=.50,y=.88,w=.19,a='floor',label='Clear the rubbish',extra=[dict(file='boxes',x=.80,y=.82,w=.10,a='floor')]),
    dict(id='dm_cobweb',file='cobweb_web',x=.338,y=.125,w=.07,a='corner_tr',label='Get rid of the cobwebs')],
 2:[dict(id='dm_walls',kind='wallpaper',label='Patch and paint the walls',extra=[dict(file='wallstrip',x=.77,y=.135,w=.05,a='hang'),dict(file='wallstrip',x=.93,y=.135,w=.042,a='hang',flip=1),dict(file='stain_ceil',x=.71,y=.05,w=.15,a='ceil',op=.55),dict(file='stain_wall',x=.715,y=.112,w=.075,a='hang',op=.5)]),
    dict(id='dm_grime',kind='grime',a=.6,label='Deep clean'),
    dict(id='dm_window',file='pane_taped',x=.284,y=.205,w=.068,a='hang',label='Re-glaze the sash windows',extra=[dict(file='pane_taped',x=.284,y=.205,w=.068,a='hang',op=.7),dict(file='pane_taped',x=.206,y=.345,w=.068,a='hang',flip=1),dict(file='pane_taped',x=.206,y=.345,w=.068,a='hang',op=.7,flip=1),dict(file='peel_small',x=.158,y=.42,w=.028,rot=80),dict(file='peel_small',x=.31,y=.18,w=.03,rot=-10,flip=1)]),
    dict(id='dm_floor',file='boards_lifted',x=.62,y=.90,w=.24,a='floor',label='Re-lay the lifted boards',extra=[dict(file='floorhole',x=.37,y=.935,w=.11,a='floor_flat')]),
    dict(id='dm_boxes',file='boxes',x=.80,y=.86,w=.11,a='floor',label='Unpack the boxes',extra=[dict(file='boxes',x=.92,y=.97,w=.085,a='floor',flip=1)])],
 3:[dict(id='dm_boxes',file='boxes',x=.905,y=.84,w=.10,a='floor',label='Unpack the boxes',extra=[dict(file='boxes',x=.66,y=.95,w=.075,a='floor',flip=1)]),
    dict(id='dm_mess',kind='scuffs',label='Clear the builders\u2019 mess',extra=[dict(file='mess',x=.50,y=.93,w=.30,a='floor')]),
    dict(id='dm_walls',file='peel_small',x=.64,y=.46,w=.055,rot=-12,a='wall',label='Touch up the paint',extra=[dict(file='peel_small',x=.88,y=.64,w=.05,rot=20,flip=1),dict(file='stain_wall_light',x=.80,y=.125,w=.08,a='hang',op=.6),dict(file='stain_ceil',x=.80,y=.06,w=.14,a='ceil',op=.8)]),
    dict(id='dm_power',file='cable_socket',x=.515,y=.005,w=.06,a='hang',erase=(.455,0,.575,.13),dim=1,label='Fit the light fittings',extra=[dict(file='ceilhole',x=.515,y=.035,w=.07,a='ceil'),dict(file='cable_socket',x=.515,y=.005,w=.06,a='hang'),dict(file='power_point',x=.60,y=.65,w=.075,a='wall'),dict(file='worklight',x=.335,y=.84,w=.15,a='floor')])]}
JOBS[4]=[dict(id='dm_floor',kind='carpet',y0=.735,tile='tile_concrete_oil',shade=1.1,soft=7,warm=1,exclude=[(0,.47,.165,.895),(.185,.6,.305,.795),(.875,.52,1,.83),(.725,.6,.835,.795)],label='Polish the barn concrete'),
    dict(id='dm_barn',file='barn_clutter',x=.80,y=.93,w=.26,a='floor',label='Clear out the barn'),
    dict(id='dm_doors',file='barn_door',x=.62,y=.77,w=.13,a='floor',label='Rehang the barn doors'),
    dict(id='dm_power',file='wires',x=.64,y=.09,w=.055,a='hang',dim=1.4,kill_glow=(.5,.14,.04,215),label='Wire the barn',extra=[dict(file='power_point',x=.40,y=.62,w=.085,a='wall'),dict(file='wires',x=.36,y=.09,w=.045,a='hang',flip=1)])]
JOBS[5]=[dict(id='dm_floor',kind='carpet',y0=.75,tile='tile_raw_timber',soft=7,exclude=[(0,.5,.175,.9),(.175,.6,.315,.8),(.745,.7,.825,.785),(.855,.52,1,.845)],label='Lay the oiled hardwood floor',extra=[dict(file='sealer_tins',x=.62,y=.93,w=.13,a='floor')]),
    dict(id='dm_sand',file='sand_drift',x=.44,y=.96,w=.26,a='floor',label='Sweep out the sand',extra=[dict(file='sand_drift',x=.83,y=.86,w=.15,a='floor',flip=1),dict(file='sand_drift',x=.36,y=.80,w=.17,a='floor'),dict(file='sand_drift',x=.58,y=.79,w=.14,a='floor',flip=1),dict(file='sand_drift',x=.72,y=.80,w=.12,a='floor')]),
    dict(id='dm_glass',file='window_film',x=.228,y=.175,w=.15,a='hang',label='Fit the sea-view glazing',extra=[dict(file='window_film',x=.228,y=.34,w=.15,a='hang',flip=1)]),
    dict(id='dm_boxes',file='boxes',x=.92,y=.97,w=.1,a='floor',label='Unpack the boxes',extra=[dict(file='boxes',x=.56,y=.80,w=.07,a='floor',flip=1)])]
JOBS[6]=[dict(id='dm_grime',kind='grime',a=.4,label='Builders\u2019 clean',extra=[dict(file='dust_sheet',x=.085,y=.92,w=.2,a='floor')]),
    dict(id='dm_walls',file='plaster_patch',x=.835,y=.285,w=.235,h=.27,tm=.45,a='wall',label='Finish the feature walls',extra=[dict(file='plaster_patch',x=.41,y=.627,w=.185,h=.125,tm=.45,a='wall',flip=1),dict(file='plaster_patch',x=.058,y=.20,w=.075,h=.22,tm=.45,a='wall')]),
    dict(id='dm_power',file='wires',x=.50,y=.06,w=.04,a='hang',erase=(.33,.03,.67,.14),dim=1.8,kill_band=(0,0,1,.12,.55),label='Complete the architectural lighting',extra=[dict(file='wires',x=.40,y=.06,w=.03,a='hang',flip=1),dict(file='wires',x=.60,y=.06,w=.03,a='hang')]),
    dict(id='dm_boxes',file='boxes',x=.60,y=.95,w=.1,a='floor',label='Unpack the boxes',extra=[dict(file='boxes',x=.33,y=.97,w=.08,a='floor',flip=1)])]
def grime(W,H,amt):
    rng=np.random.default_rng(7); n=rng.random((H//8,W//8)); n=np.asarray(Image.fromarray((n*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(float)/255
    yy,xx=np.mgrid[0:H,0:W]; v=np.clip(((xx/W-.5)**2+(yy/H-.45)**2)*2.2,0,1)
    v2=np.clip(v*1.6-.25,0,1); al=np.clip((.35*n*v2+.75*v2)*amt*.7,0,.72)
    col=np.zeros((H,W,4),np.uint8); col[...,0]=58; col[...,1]=44; col[...,2]=30; col[...,3]=(al*255).astype('uint8')
    return Image.fromarray(col)
def draw(base, job):
    W,H=base.size
    if job.get('kind')=='plate': return
    if job.get('kind') in ('wallpaper','carpet','scuffs'):
        texjob(base, job)
        for it in job.get('extra',[]): draw(base, dict(it, id='x'))
        return
    if job.get('erase'):
        import cv2
        x0,y0,x1,y1=[int(v*s_) for v,s_ in zip(job['erase'],(base.width,base.height,base.width,base.height))]
        a=np.asarray(base.convert('RGB')).copy(); sub=a[y0:y1,x0:x1]; m=np.zeros(a.shape[:2],np.uint8)
        m[y0:y1,x0:x1]=255   # the whole lamp and its glow; refill the ceiling boards row by row from both sides
        for yy in range(y0,y1):
            l=a[yy,max(0,x0-14):x0].mean(0); r=a[yy,x1:x1+14].mean(0)
            t=np.linspace(0,1,x1-x0)[:,None]; a[yy,x0:x1]=(l*(1-t)+r*t).astype(np.uint8)
        a[y0:y1,x0:x1]=cv2.GaussianBlur(a[y0:y1,x0:x1],(0,0),1.2)
        base.paste(Image.fromarray(a).convert('RGBA'))
    if job.get('kill_glow'):
        gx,gy,gr=job['kill_glow'][:3]; ka=job['kill_glow'][3] if len(job['kill_glow'])>3 else 120; lay=Image.new('RGBA',base.size,(0,0,0,0)); ImageDraw.Draw(lay).ellipse([(gx-gr)*base.width,(gy-gr)*base.height,(gx+gr)*base.width,(gy+gr)*base.height],fill=(40,30,22,ka)); base.alpha_composite(lay.filter(ImageFilter.GaussianBlur(14)))
    if job.get('kill_band'):
        x0,y0,x1,y1,k=job['kill_band']; lay=Image.new('RGBA',base.size,(0,0,0,0)); ImageDraw.Draw(lay).rectangle([x0*base.width,y0*base.height,x1*base.width,y1*base.height],fill=(14,10,8,int(255*k))); base.alpha_composite(lay.filter(ImageFilter.GaussianBlur(10)))
    if job.get('dim'):   # no working lights: the room drops a stop, cooler
        a=np.asarray(base).astype(float); a[...,:3]*=np.clip(np.array([.80,.82,.88])**job['dim'],0,1); base.paste(Image.fromarray(a.clip(0,255).astype('uint8')))
    if job.get('kind')=='grime':
        g=grime(W,H,job['a']); base.alpha_composite(g)
        for it in job.get('extra',[]): draw(base, dict(it, id='x'))
        return
    for it in [job]+job.get('extra',[]):
        s=Image.open(D+it['file']+'.png').convert('RGBA'); w=int(it['w']*W); s=s.resize((w,int(it['h']*H) if it.get('h') else int(w*s.height/s.width)),Image.LANCZOS)
        if it.get('flip'): s=s.transpose(Image.FLIP_LEFT_RIGHT)
        if it.get('rot'): s=s.rotate(it['rot'],resample=Image.BICUBIC,expand=True)
        if it['file'].startswith('peel') or it.get('tm'):   # sit the patch into the wall: tone-match to the wall under it, darker, soft edge
            import numpy as _n
            x0=int(it['x']*W-s.width/2); y0=int(it['y']*H-s.height/2)
            under=_n.asarray(base.crop((x0,y0,x0+s.width,y0+s.height)).convert('RGB')).astype(float)
            sa=_n.asarray(s).astype(float); rgb=sa[...,:3]; L=rgb.mean(2,keepdims=True)/255
            tone=under.mean((0,1))
            # under the paint: stained plaster, a shade darker than the wall, keeping the sprite's own flake shading
            tm=it.get('tm',it.get('tone',job.get('tone',.85))); rgb=(tone*(0.5+0.45*L))*tm+rgb*(1-tm)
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
        elif a=='hang': y=it['y']*H
        else: y=it['y']*H-s.height/2
        if a=='wall':  # sit the patch into the wall: slight multiply tint
            sh=s.copy(); 
        if it.get('op',job.get('op')): s.putalpha(s.split()[3].point(lambda v,o=it.get('op',job.get('op')):int(v*o)))
        base.alpha_composite(s,(int(x),int(y)))
_STAGE=[0]
def texjob(base, job):
    import cv2
    W,H=base.size; p=np.asarray(base).astype(float); rgb=p[...,:3]
    if job['kind']=='wallpaper':
        st=SL['stages'][_STAGE[0]]; m=np.asarray(Image.open('../s4a/s4/house/slots/paint/'+st['paint_mask'].split('/')[-1]).convert('L').resize((W,H))).astype(float)[...,None]/255
        t=Image.open(D+'tile_wallpaper.png').convert('RGB'); ts=int(W*.16); t=t.resize((ts,ts),Image.LANCZOS)
        big=Image.new('RGB',(W,H))
        for yy in range(0,H,ts):
            for xx in range(0,W,ts): big.paste(t,(xx,yy))
        tex=np.asarray(big).astype(float); ref=np.median(rgb[m[...,0]>.5],axis=0)
        out=tex*(rgb/np.maximum(ref,1))*.92
        rgb=rgb*(1-m)+np.clip(out,0,255)*m
    elif job['kind']=='carpet':
        y0=int(job['y0']*H); t=np.asarray(Image.open(D+job.get('tile','tile_carpet')+'.png').convert('RGB').resize((256,256)))
        if job.get('tint'): L=t.astype(float).mean(2,keepdims=True); L=.75+.5*(L/L.mean()-1)*.5; t=np.clip(L*np.array(job['tint']),0,255).astype('uint8')
        big=np.tile(t,(6,10,1))
        src=np.float32([[0,0],[big.shape[1],0],[big.shape[1],big.shape[0]],[0,big.shape[0]]])
        dst=np.float32([[-.55*W,y0],[1.55*W,y0],[1.15*W,H+.25*H],[-.15*W,H+.25*H]])
        warp=cv2.warpPerspective(big,cv2.getPerspectiveTransform(src,dst),(W,H)).astype(float)
        m=np.zeros((H,W)); m[y0:,:]=1
        for (a,b,c,d) in job.get('exclude',[]): m[int(b*H):int(d*H),int(a*W):int(c*W)]=0
        m=cv2.GaussianBlur(m,(0,0),job.get('soft',1.5))[...,None]
        L=rgb.mean(2,keepdims=True); ref=np.median(L[y0:]); light=np.clip(L/ref,.55,1.7)
        if job.get('tile'): light=np.clip(cv2.GaussianBlur(light[...,0],(0,0),18)[...,None],.6,1.5)*job.get('shade',1)
        if job.get('warm'): light=light*np.array([1.12,1.0,.84])
        out=warp*light*.95
        rgb=rgb*(1-m)+np.clip(out,0,255)*m
    elif job['kind']=='scuffs':
        y0=int(job.get('y0',.745)*H); m=np.zeros((H,W,1)); m[y0:]=1
        for (a,b,c,d) in job.get('exclude',[]): m[int(b*H):int(d*H),int(a*W):int(c*W)]=0
        m=cv2.GaussianBlur(m,(0,0),2)[...,None]
        g=rgb.mean(2,keepdims=True); rgb=rgb*(1-m)+((rgb*.75+g*.25)*.9)*m
        base.paste(Image.fromarray(np.dstack([np.clip(rgb,0,255),p[...,3]]).astype('uint8')))
        rng=np.random.default_rng(4)
        for k in range(5):
            s=Image.open(D+'scuffs.png').convert('RGBA'); w=int(W*rng.uniform(.12,.2)); s=s.resize((w,int(w*s.height/s.width)),Image.LANCZOS)
            if k%2: s=s.transpose(Image.FLIP_LEFT_RIGHT)
            s.putalpha(s.split()[3].point(lambda v:int(v*.7)))
            base.alpha_composite(s,(int(rng.uniform(.25,.85)*W-w/2),int(rng.uniform(.78,.93)*H)))
        return
    base.paste(Image.fromarray(np.dstack([np.clip(rgb,0,255),p[...,3]]).astype('uint8')))
def room(si, fixed, furnished=False):
    _STAGE[0]=si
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
