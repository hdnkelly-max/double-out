from PIL import Image, ImageDraw, ImageFont
import os
order=[("tbenrobb","Ben Robb","m"),("thaupai","Haupai Puha","m"),("tkayden","Kayden Milne","m"),("tjonny","Jonny Tata","m"),("thone","Hone Rata","m"),("tblair","Blair Simmons","f"),("tpita","Pita Lelei","m"),("tscott","Scott Mabey","m"),("trangi","Rangi Meihana","f"),("tjosh","Josh Teddy","m"),("tcody","Cody Harwood","m"),("tkane","Kane Lister","m"),("tfallon","Fallon (pro)","f"),("tmaree","Maree Cooper","f")]
order=[o for o in order if os.path.exists(o[0]+".png")]
W,H=300,450; cols=7; rows=(len(order)+cols-1)//cols
S=Image.new("RGB",(cols*W,rows*(H+40)),(24,24,28))
d=ImageDraw.Draw(S)
try: f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",20)
except: f=None
for i,(k,n,s) in enumerate(order):
    im=Image.open(k+".png").convert("RGB"); im.thumbnail((W,H))
    x=(i%cols)*W; y=(i//cols)*(H+40)
    S.paste(im,(x+(W-im.width)//2,y))
    d.text((x+10,y+H+8),f"{k}  {n}",fill=(235,235,235),font=f)
S.save("lineup_casting.png"); print(S.size,len(order))
