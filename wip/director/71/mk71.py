import sys,json
sys.path.insert(0,'.')
from mkcard import card
from PIL import Image
pre=sys.argv[1];out=sys.argv[2]
R={'nuke':'legendary','green':'epic','price':'epic','humphries':'legendary','wright':'epic','smith':'epic','barneveld':'epic','anderson':'legendary','power':'legendary'}
NM={'nuke':'Luke Littler','green':'Michael van Gerwen','price':'Gerwyn Price','humphries':'Luke Humphries','wright':'Peter Wright','smith':'Michael Smith','barneveld':'Raymond van Barneveld','anderson':'Gary Anderson','power':'Phil Taylor'}
CX=json.loads(sys.argv[3]) if len(sys.argv)>3 else {}
ids=list(R)
W=Image.new('RGB',(9*280,420))
for i,k in enumerate(ids):
  c=card(f'r/{pre}_{k}_card.png','v6',CX.get(k,1000),R[k],NM[k] if len(NM[k])<16 else NM[k].split()[-1],'LEGENDS · '+R[k].upper()).convert('RGB')
  c.save(f'card_{pre}_{k}.jpg',quality=90);W.paste(c.resize((280,420)),(i*280,0))
W.save(out,quality=88)
