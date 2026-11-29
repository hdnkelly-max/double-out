import sys,json
from PIL import Image,ImageDraw,ImageFont
d,out,mode=sys.argv[1],sys.argv[2],sys.argv[3]
order=json.load(open('c103/blind_key.json'))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
px=128;w=int(px*480/520);cols=8;pad=10;lh=20
S=Image.new('RGB',(cols*(w+pad)+pad,2*(px+lh+pad)+pad),(24,24,28));D=ImageDraw.Draw(S)
for i,k in enumerate(order):
  im=Image.open(f'{d}/{k}.png' if not d.endswith('heads') else f'{d}/{k}.webp').convert('RGBA')
  bg=Image.new('RGBA',im.size,(40,40,48,255));bg.alpha_composite(im)
  t=bg.convert('RGB').resize((w,px),Image.LANCZOS)
  x=pad+(i%cols)*(w+pad);y=pad+(i//cols)*(px+lh+pad)
  S.paste(t,(x,y));D.text((x,y+px+2),str(i+1) if mode=='blind' else k,fill=(230,230,230),font=f)
S.save(out,quality=93);print(out)
