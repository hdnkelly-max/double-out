# sheets from tests/s4-faces-64.js output: old-vs-new (named, for Hayden) and the 64 px blind sheet (shuffled, numbered)
import json,sys,random
from PIL import Image,ImageDraw,ImageFont
d=sys.argv[1];R=json.load(open(d+'/result.json'));H=R['heads']
try:F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15);Fs=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13);Fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
except: F=Fs=Fb=ImageFont.load_default()
def head(p,w,h,bg):
  im=Image.open(p).convert('RGBA');im=im.resize((w,h),Image.LANCZOS);b=Image.new('RGBA',(w,h),bg);b.alpha_composite(im);return b.convert('RGB')
def oldnew(ids,title,out,cols=10):
  cw,ch=150,162;rows=(len(ids)+cols-1)//cols;HH=60;im=Image.new('RGB',(cols*cw,HH+rows*(ch*2+26)),(24,26,32));dr=ImageDraw.Draw(im)
  dr.text((14,14),title,font=Fb,fill=(240,240,240))
  for i,h in enumerate(ids):
    x=(i%cols)*cw;y=HH+(i//cols)*(ch*2+26)
    im.paste(head(f"{d}/{h['id']}_old.png",cw-6,ch-6,(70,72,80,255)),(x+3,y+3));im.paste(head(f"{d}/{h['id']}_new.png",cw-6,ch-6,(200,205,212,255)),(x+3,y+ch+3))
    dr.text((x+6,y+5),'OLD',font=Fs,fill=(255,255,255));dr.text((x+6,y+ch+5),'NEW',font=Fs,fill=(20,20,20))
    nm=h['name'];nm=nm if len(nm)<19 else nm[:18]+'.';dr.text((x+6,y+2*ch+4),nm,font=Fs,fill=(230,230,230))
  im.save(out,quality=90);print(out,im.size)
cast=[h for h in H if not h['pro']];pros=[h for h in H if h['pro']]
oldnew(cast,'S4 cast, in the game: OLD (top, dark) vs NEW face kit (bottom, light)  ·  grey test shirt',d+'/sheet-cast-old-new.jpg')
oldnew(pros,'Pros, in the game: OLD (top) vs NEW r5 (bottom)  ·  grey test shirt',d+'/sheet-pros-old-new.jpg',cols=8)
# blind 64: shuffled, numbered, 64 px heads (shown at 2x pixels, nearest so the 64 px detail is what you see)
for grp,nm in ((cast,'cast'),(pros,'pros')):
  random.seed(7 if nm=='cast' else 9);ids=grp[:];random.shuffle(ids);cols=10 if nm=='cast' else 8;S=64;Z=2
  im=Image.new('RGB',(cols*(S*Z+8),((len(ids)+cols-1)//cols)*(S*Z+30)),(210,212,216));dr=ImageDraw.Draw(im);key={}
  for i,h in enumerate(ids):
    x=(i%cols)*(S*Z+8);y=(i//cols)*(S*Z+30);t=head(f"{d}/{h['id']}_new.png",S,int(S*520/480),(210,212,216,255)).crop((0,0,S,S)).resize((S*Z,S*Z),Image.NEAREST)
    im.paste(t,(x+4,y+4));dr.text((x+S*Z//2-8,y+S*Z+6),str(i+1),font=F,fill=(20,20,20));key[i+1]=h['id']
  im.save(f'{d}/blind64-{nm}.png');json.dump(key,open(f'{d}/blind64-{nm}-key.json','w'));print(nm,im.size)
