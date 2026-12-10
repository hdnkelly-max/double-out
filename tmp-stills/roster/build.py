from PIL import Image,ImageDraw,ImageFont
import json,os,numpy as np
from collections import deque
names=json.loads(os.environ['NAMES'])
f=ImageFont.load_default()
BG=(28,29,33)
def clean(fn):
    a=np.array(Image.open(fn).convert('RGB')).astype(int);h,w,_=a.shape
    m=a.max(axis=2)<14;seen=np.zeros((h,w),bool);q=deque()
    for x in range(w):
        for y in (0,h-1):q.append((y,x))
    for y in range(h):
        for x in (0,w-1):q.append((y,x))
    while q:
        y,x=q.popleft()
        if y<0 or x<0 or y>=h or x>=w or seen[y,x] or not m[y,x]:continue
        seen[y,x]=1;q.extend([(y+1,x),(y-1,x),(y,x+1),(y,x-1)])
    a[seen]=BG;return Image.fromarray(a.astype('uint8'))
# live cast face id by visual inspection of live sheet
face={}
G=['Tukina Weko','Ben Robb','Kayden Milne','Jonny Tata','Dirk van Duijvenbode','Nathan Aspinall','Michael van Gerwen']
M=['Shazza','Old Trev','Kev Marsh','Lisa Tane','Shane Bell','Lance Odgers','Terry Jowett','Craig Caldwell','Ricky Evans','Luke Littler']
T=['Pete the Plumber','Mere Hohepa','Ian Makuch','Haupai Puha','Raymond Smith','Warren Parry','Simon Whitlock','Joe Cullen','Gerwyn Price','Luke Humphries']
for n in G:face[n]='Graham'
for n in M:face[n]='Matt'
for n in T:face[n]='Tane'
pending=['Big Mal','Dave Hurring','Gaz Tapsell','Sione Fifita','Tama Rewiri']
female=['Shazza','Lisa Tane','Mere Hohepa']
cols=8;cw=150;ch=200
def sheet(out,title,path):
    r=(len(names)+cols-1)//cols
    im=Image.new('RGB',(cols*cw+10,r*ch+34),(14,16,19));d=ImageDraw.Draw(im);d.text((8,8),title,fill=(242,193,78),font=f)
    for i,nm in enumerate(names):
        x=10+(i%cols)*cw;y=30+(i//cols)*ch
        fn=f"{'tri' if path=='live' else 'toy'}_{nm.replace(' ','_')}.png"
        im.paste(clean(fn).resize((140,140),Image.LANCZOS),(x,y))
        d.text((x,y+144),f"#{i+1} {nm[:20]}",fill=(230,220,200),font=f)
        if path=='live':
            if nm in pending: t,c='toy fallback, Tripo pending',(240,170,60)
            elif nm=='Hayden': t,c='master style',(120,210,140)
            else: t,c=f"= {face.get(nm,'?')} model",(235,90,90)
            if nm=='Hayden': t,c='master style',(120,210,140)
            d.text((x,y+158),t,fill=c,font=f)
            if nm in female and nm in face: d.text((x,y+172),'NAME READS FEMALE, FACE MALE',fill=(235,90,90),font=f)
        else:
            c=(235,90,90)
            if nm=='Hayden': d.text((x,y+158),'toy path of player',fill=(150,150,150),font=f)
            else: d.text((x,y+158),'vinyl + T-pose arms',fill=c,font=f)
    im.save(out)
sheet('roster_sheet_live.png','ROSTER A: live default path (Tripo cast by name hash). Red = same face reused.','live')
sheet('roster_sheet_toy.png','ROSTER B: vinyl toy path (flag off, and the fallback while Tripo loads). Red = style mismatch.','toy')
# top3 fix
rows=[('Big Mal','tane','Tane','heavy, dark skin, black beard'),('Shazza','aroha','Aroha','woman, spiky blonde'),('Pete the Plumber','matt','Matt','ginger hair + ginger beard, tiara')]
W=4*230+40;H=len(rows)*260+40
im=Image.new('RGB',(W,H),(14,16,19));d=ImageDraw.Draw(im)
for j,t in enumerate(['A. toy (vinyl) today','B. live today (Tripo by hash)','C. stand-in fix (named cast model)','C at 48 / 24 px']):d.text((10+j*230,8),t,fill=(242,193,78),font=f)
for i,(n,k,kn,desc) in enumerate(rows):
    y=26+i*260
    toy=clean(f"toy_{n.replace(' ','_')}.png");live=clean(f"tri_{n.replace(' ','_')}.png");fix=Image.open(f'master_{k}_256.png')
    for j,p in enumerate([toy,live,fix]):im.paste(p.resize((220,220),Image.LANCZOS),(10+j*230,y))
    for j,s in enumerate((48,24)):im.paste(fix.resize((s,s),Image.LANCZOS),(10+3*230+10+j*70,y))
    d.text((10,y+226),f"{n}: card = {desc}. stand-in = {kn}",fill=(230,220,200),font=f)
    fx=Image.open(f'master_{k}_256.png');fx.save(f'top3_{n.replace(" ","_")}_256.png')
im.save('top3_fix.png')
