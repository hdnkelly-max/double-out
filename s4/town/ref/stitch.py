import sys
from PIL import Image
# stitch.py out.png W H tile:y tile:y ...  (tiles are 1568x744 screenshots showing image px 1:1 starting at x=0,y)
out,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); o=Image.new('RGB',(W,H))
for a in sys.argv[4:]:
  f,y=a.rsplit(':',1); y=int(y); t=Image.open(f).convert('RGB'); o.paste(t.crop((0,0,min(W,t.width),min(t.height,H-y))),(0,y))
o.save(out); print(out,o.size)
