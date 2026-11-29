from PIL import Image, ImageDraw, ImageFont
import glob,os,json
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
FR=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
BGc=(24,12,14);os.makedirs('sheets',exist_ok=True)
def title(im,t,sub=None):
  d=ImageDraw.Draw(im);d.text((24,18),t,font=F(30),fill=(245,236,236))
  if sub:d.text((24,58),sub,font=FR(18),fill=(190,160,166))
# 1 crowd sets
SETS=[('pub','1 Pub (Kauri Arms): regulars, pints, claps, cheers'),('club','2 Club (RSA): blank signs, scarves, blazer, jug'),('regional','3 Regionals / DPNZ: plain flags, supporter colours'),
      ('tasman','4 Trans-Tasman: NZ black v AUS green and gold, boos'),('tour','5 Tour: blank A3 cards, glow sticks, foam hand'),('palace','6 Palace / Worlds: fancy dress, cards, linked sway row')]
cw,ch=150,150;W=24*2+12*cw+11*8;rowH=ch+50;H=100+len(SETS)*rowH
im=Image.new('RGB',(W,H),BGc);title(im,'Crowd sprites: 6 sets x 12, keyed and split','Each set is one 1024 x 512 atlas (about 100 KB). Waist-up, so the barrier or seat row hides the cut.')
d=ImageDraw.Draw(im)
for r,(k,lab) in enumerate(SETS):
  y=100+r*rowH;d.text((24,y),lab,font=F(18),fill=(240,200,120))
  fs=sorted(glob.glob(f'out/{k}/*.png'))
  x=24
  for f in fs:
    s=Image.open(f);
    if 'row' in f: s.thumbnail((cw*4+24,ch-6))
    else: s.thumbnail((cw-6,ch-6))
    im.paste(s,(x+(cw-s.width)//2 if 'row' not in f else x,y+26+ch-s.height),s);x+=(cw+8) if 'row' not in f else s.width+8
im.save('sheets/stage-crowd.jpg',quality=86);print(im.size)
# 2 density ladder
L=json.load(open('pack/crowd_art.json'))['levels']
pw,ph=520,280;W=24*2+3*pw+2*16;H=100+2*(ph+50)
im=Image.new('RGB',(W,H),BGc);title(im,'Crowd density ladder: what sits behind the player','Same sprites, more rows and more people per level. Back rows smaller and tinted to the venue light.')
d=ImageDraw.Draw(im)
for i,l in enumerate(L):
  x=24+(i%3)*(pw+16);y=100+(i//3)*(ph+50)
  d.text((x,y),f"{i+1} {l['venue']}  ·  {l['visible'][0]}–{l['visible'][1]} figures, {l['rows']} row{'s' if l['rows']>1 else ''}",font=F(16),fill=(240,200,120))
  p=Image.open(f"mock/crowd_{l['id']}.jpg").resize((pw,ph));im.paste(p,(x,y+26))
im.save('sheets/stage-ladder.jpg',quality=86);print(im.size)
# 3 heroes + MC
hw=760;hh=int(hw*1024/1536);W=24*2+2*hw+16;H=100+2*(hh+44)
im=Image.new('RGB',(W,H),BGc);title(im,'Walk-ons and the MC','Plates are empty; crowd sprites, the player and the MC are composited live. MC is an original character.')
d=ImageDraw.Draw(im)
items=[('mock/hero_pub_walkon.jpg','Kauri Arms walk-on: a handful of regulars'),('mock/hero_palace_walkway.jpg','Palace walkway: tunnel, flames, confetti, cards up'),
       ('mock/hero_palace_stage.jpg','Palace stage: MC introduces, fancy-dress front rows'),(None,'The MC: four poses, keyed')]
for i,(f,lab) in enumerate(items):
  x=24+(i%2)*(hw+16);y=100+(i//2)*(hh+44);d.text((x,y),lab,font=F(17),fill=(240,200,120))
  if f: im.paste(Image.open(f).resize((hw,hh)),(x,y+24))
  else:
    pan=Image.new('RGB',(hw,hh),(44,26,30));xx=14
    for n in ['mc_announce','mc_introduce','mc_card','mc_celebrate']:
      s=Image.open(f'out/mc/{n}.png');k=284/s.height;s=s.resize((int(s.width*k),int(s.height*k)));s.thumbnail((999,hh-40));pan.paste(s,(xx,hh-14-s.height),s);xx+=s.width+6
    im.paste(pan,(x,y+24))
im.save('sheets/stage-walkon-mc.jpg',quality=86);print(im.size)
# 4 bug
b=Image.open('shots/bug_full.png');b=b.resize((b.width//2*1,b.height//2*1));b.save('sheets/stage-scorebug.jpg',quality=88);print(b.size)
