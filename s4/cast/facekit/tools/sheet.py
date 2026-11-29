import sys,json,random
from PIL import Image,ImageDraw,ImageFont
d,out,mode,seed=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4])
ids=[s['id'] for s in json.load(open('c93/cast92_specs.json'))]
o=ids[:];random.seed(seed);random.shuffle(o)
if mode=='blind':json.dump(o,open(f'c105/key_{seed}.json','w'))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12)
px=104;w=int(px*480/520);cols=10;pad=8
S=Image.new('RGB',(cols*(w+pad)+pad,5*(px+18+pad)+pad),(24,24,28));D=ImageDraw.Draw(S)
for i,k in enumerate(o if mode=='blind' else ids):
  im=Image.open(f'{d}/{k}.png').convert('RGBA');bg=Image.new('RGBA',im.size,(40,40,48,255));bg.alpha_composite(im)
  x=pad+(i%cols)*(w+pad);y=pad+(i//cols)*(px+18+pad);S.paste(bg.convert('RGB').resize((w,px),Image.LANCZOS),(x,y))
  D.text((x,y+px+2),str(i+1) if mode=='blind' else k,fill=(230,230,230),font=f)
S.save(out,quality=93);print(out,S.size)
