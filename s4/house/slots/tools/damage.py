import sys, json, glob
import numpy as np
sys.path.insert(0,'../c109'); import compose as C
from PIL import Image, ImageDraw, ImageFilter
SL=json.load(open('../s4a/s4/house/slots/slots.json')); LIB=json.load(open('../c109/library.json'))
for st in SL['stages']: st['bare']=st['bare'].split('/')[-1]; st['paint_mask']=st['paint_mask'].split('/')[-1]
D='../c109/dmg/'
# damage jobs per stage (plate fractions; x,y = anchor point; w = width fraction; a = anchor: floor = feet at y, wall/ceil = centre)
JOBS={0:[
 dict(id='dm_grime',  kind='grime', a=1.0, label='Deep clean'),
 dict(id='dm_window', file='boards',    x=.245,y=.32, w=.20, a='wall', label='Fix the broken window'),
 dict(id='dm_walls',  file='peel_big',  x=.53,y=.53, w=.15, a='wall', label='Patch and paint the walls', extra=[dict(file='peel_big',x=.70,y=.56,w=.09),dict(file='peel_small',x=.38,y=.60,w=.08),dict(file='peel_small',x=.18,y=.58,w=.07),dict(file='peel_small',x=.50,y=.15,w=.06)]),
 dict(id='dm_roof',   file='ceilhole',  x=.62, y=.065,w=.10, a='ceil', label='Fix the roof leak', extra=[dict(file='bucket',x=.62,y=.745,w=.06,a='floor')]),
 dict(id='dm_floor',  file='floorhole', x=.30, y=.84, w=.22, a='floor_flat', label='Replace broken floorboards'),
 dict(id='dm_rubbish',file='rubbish',   x=.50, y=.86, w=.24, a='floor', label='Clear the rubbish', extra=[dict(file='boxes',x=.80,y=.75,w=.13,a='floor'),dict(file='rubbish',x=.70,y=.95,w=.16,a='floor'),dict(file='boxes',x=.13,y=.94,w=.11,a='floor')]),
 dict(id='dm_cobweb', file='cobweb',    x=.33,y=.225,w=.11,a='wall', label='Get rid of the cobwebs'),
]}
def grime(W,H,amt):
    rng=np.random.default_rng(7); n=rng.random((H//8,W//8)); n=np.asarray(Image.fromarray((n*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(float)/255
    yy,xx=np.mgrid[0:H,0:W]; v=np.clip(((xx/W-.5)**2+(yy/H-.45)**2)*2.2,0,1)
    al=np.clip((.25+.35*n+.55*v)*amt*.62,0,.7)
    col=np.zeros((H,W,4),np.uint8); col[...,0]=58; col[...,1]=44; col[...,2]=30; col[...,3]=(al*255).astype('uint8')
    return Image.fromarray(col)
def draw(base, job):
    W,H=base.size
    if job.get('kind')=='grime':
        g=grime(W,H,job['a']); base.alpha_composite(g)
        # desaturate + darken slightly underneath the grime
        return
    for it in [job]+job.get('extra',[]):
        s=Image.open(D+it['file']+'.png').convert('RGBA'); w=int(it['w']*W); s=s.resize((w,int(w*s.height/s.width)),Image.LANCZOS)
        a=it.get('a',job.get('a','wall')); x=it['x']*W-s.width/2
        if a in ('floor',): y=it['y']*H-s.height; C.contact(base,it['x']*W,it['y']*H,s.width*.55,.55)
        elif a=='floor_flat': y=it['y']*H-s.height/2
        elif a=='ceil': y=it['y']*H-s.height/2
        else: y=it['y']*H-s.height/2
        if a=='wall':  # sit the patch into the wall: slight multiply tint
            sh=s.copy(); 
        base.alpha_composite(s,(int(x),int(y)))
def room(si, fixed, furnished=False):
    st=SL['stages'][si]; pick=dict(st['default'])
    if furnished: pick.update(cards='frame_solid_oak',trophy='trophy_walnut_case',deco='deco_neon_wall',feature='ft_jukebox',rug='ru_jute' if 'ru_jute' in LIB else 'rug_kilim',plant_floor='plant_monstera',_cards=sorted(glob.glob('../s4a/s4/cards/ids/*.webp'))[:6],_trophies=['cup_bronze','cup_gold_cup'])
    else: pick.update(cards='frame_matte_black',_cards=sorted(glob.glob('../s4a/s4/house/slots/lib/prints/*.webp')))
    pick={k:v for k,v in pick.items() if k.startswith('_') or v in LIB}
    b=C.compose(si,pick,SL,LIB)
    for j in JOBS[si]:
        if j['id'] not in fixed: draw(b,j)
    return b.convert('RGB')
if __name__=='__main__':
    si=0; ids=[j['id'] for j in JOBS[si]]
    steps=[('Run-down (move-in day)',[]),('Half fixed: rubbish, roof, window',['dm_rubbish','dm_roof','dm_window']),('Fully fixed',ids),('Furnished',ids)]
    T=[room(si,f,furn) for (lab,f),furn in zip(steps,[0,0,0,1])]
    S=Image.new('RGB',(2*650+10,2*437+70),(20,20,24)); Dd=ImageDraw.Draw(S)
    for i,(t,(lab,_)) in enumerate(zip(T,steps)):
        x=10+(i%2)*650; y=35+(i//2)*452; S.paste(t.resize((640,427)),(x,y)); Dd.text((x,y-18),f'{i+1}. {lab}',fill=(255,255,255))
    S.save(sys.argv[1],quality=85)
    json.dump(JOBS,open('dmg_jobs.json','w'),indent=1)
