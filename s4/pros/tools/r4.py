import json,copy
R=json.load(open('c103/pros_r3.json'))
def up(k,look=None,fx=None,headS=None):
  e=R[k]
  if look:e['look'].update(look)
  if fx:e['facex'].update(fx)
  if headS is not None:e['headS']=headS
up('clayton',fx={'hs':{'heart':1.4,'long':.3},'cheek':1.0,'cheekW':.88,'jaw':.85},headS=[0.94,1.1])
up('dobey',fx={'hs':{'round':.9,'dchin':1.5,'wide':.5},'cheek':2.4,'cheekW':1.45},headS=[1.14,0.95])
up('power',fx={'hs':{'round':.6,'dchin':1.3,'wide':.6}},headS=[1.15,0.9])
up('anderson',fx={'hs':{'long':.6,'round':.3}},headS=[0.98,1.16])
up('cross',look={'hairC':0x7a5a3a,'brow':0x6b4a2e})
up('noppert',look={'hair':'short','hairC':0xead9a0})
json.dump(R,open('c103/pros_r4.json','w'),indent=1)
def specs(D,grey=False,only=None):
  out=[]
  for k,e in D.items():
    if only and k not in only:continue
    s={'id':k,'name':e['name'],'look':copy.deepcopy(e['look']),'facex':e['facex'],'face':e['face']}
    if e.get('headS'):s['headS']=e['headS']
    if grey:s['look'].update({'shirt':0x3a3d44,'trim':0x55585f,'stripe':0x55585f})
    out.append(s)
  return out
ch=['clayton','dobey','power','anderson','cross','noppert']
json.dump(specs(R,True,ch),open('c103/specs_r4g.json','w'));json.dump(specs(R,False,ch),open('c103/specs_r4.json','w'))
