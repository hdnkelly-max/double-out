from PIL import Image,ImageFilter,ImageEnhance,ImageDraw,ImageFont
import sys
E='../eng421/'
def plate(v,cx):
  im=Image.open(E+f's3/img/{v}.jpg').convert('RGB');h=im.height;w=int(h*2/3);x0=max(0,min(im.width-w,cx-w//2))
  p=im.crop((x0,0,x0+w,h)).resize((700,1050),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
  p=ImageEnhance.Brightness(p).enhance(0.82);return p.convert('RGBA')
def card(fig,v,cx,rar,name,sub):
  p=plate(v,cx);f=Image.open(fig).resize((700,1035),Image.LANCZOS)
  # soft contact glow behind figure
  a=f.split()[3].filter(ImageFilter.GaussianBlur(28));glow=Image.new('RGBA',f.size,(255,240,220,0));glow.putalpha(a.point(lambda x:int(x*0.35)))
  p.alpha_composite(glow,(0,15));p.alpha_composite(f,(0,15))
  fr=Image.open(E+f'assets/cards/frame_{rar}.webp').convert('RGBA');p.alpha_composite(fr)
  d=ImageDraw.Draw(p)
  try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',40);F2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
  except: F=F2=None
  d.text((63,880),name.upper(),font=F,fill=(237,236,229));d.text((63,965),sub,font=F2,fill=(196,154,82))
  return p
if __name__=='__main__':
  pass
