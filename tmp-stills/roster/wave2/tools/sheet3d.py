from PIL import Image, ImageDraw, ImageFont
import os
order=[("tbenrobb","Ben Robb"),("thaupai","Haupai Puha"),("tkayden","Kayden Milne"),("tjonny","Jonny Tata"),("thone","Hone Rata"),("tblair","Blair Simmons"),("tpita","Pita Lelei"),("tscott","Scott Mabey"),("trangi","Rangi Meihana"),("tjosh","Josh Teddy"),("tcody","Cody Harwood"),("tkane","Kane Lister"),("tfallon","Fallon (pro)"),("tmaree","Maree Cooper")]
order=[o for o in order if os.path.exists(o[0]+"_3d.png")]
W,H=300,450;cols=7;rows=(len(order)+cols-1)//cols
S=Image.new("RGB",(cols*W,rows*(H+40)),(24,24,28));d=ImageDraw.Draw(S)
f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",20)
for i,(k,n) in enumerate(order):
    im=Image.open(k+"_3d.png").convert("RGB").resize((W,H),Image.LANCZOS)
    x=(i%cols)*W;y=(i//cols)*(H+40);S.paste(im,(x,y));d.text((x+10,y+H+8),f"{k}  {n}",fill=(235,235,235),font=f)
S.save("../out/lineup_3d.png");print(S.size,len(order))
