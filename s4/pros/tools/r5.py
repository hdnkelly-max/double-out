import json,copy
R=json.load(open('c103/pros_r4.json'))
def up(k,look=None,fx=None,headS=None,face=None):
  e=R[k]
  if look:e['look'].update(look)
  if fx:e['facex'].update(fx)
  if headS is not None:e['headS']=headS
  if face:e['face'].update(face)
# Price: widest square head, narrowed glare, frown, heavy black beard
up('price',fx={'hs':{'sq':1.4,'wide':.8},'eyeS':.5,'lidT':.45,'lidB':.3,'eyeTilt':-.14,'eyeDx':1.1,'b18':{'T':38,'A':-9,'tp':.25,'U':0,'I':13,'O':-2},'beardD':1.0},headS=[1.18,0.9],face={'mouth':'frown','mw':.5,'bU':-9,'lid':[.45,.3]})
# Cross: tallest narrow head, big round eyes close-set, open toothy grin, clean
up('cross',look={'face':'clean'},fx={'hs':{'long':1.3,'heart':.3},'eyeS':1.05,'eyeDx':.84,'lidT':.0,'mouth':1.25,'b18':{'T':10,'A':6,'tp':.25,'U':0,'I':0,'O':-2}},headS=[0.82,1.36],face={'mouth':'grin','bU':6})
# Bunting: round wide head, double chin, crescent eyes, beaming smile, darker short hair
up('bunting',look={'hair':'short','hairC':0x5a3a22},fx={'hs':{'round':1,'dchin':1.4,'wide':.6},'cheek':2.3,'cheekW':1.5,'mouth':1.3},headS=[1.18,0.92],face={'mouth':'beam','bU':5})
json.dump(R,open('c103/pros_r5.json','w'),indent=1)
out=[];outg=[]
for k in ['price','cross','bunting']:
  e=R[k];s={'id':k,'name':e['name'],'look':copy.deepcopy(e['look']),'facex':e['facex'],'face':e['face'],'headS':e['headS']}
  out.append(s);g=copy.deepcopy(s);g['look'].update({'shirt':0x3a3d44,'trim':0x55585f,'stripe':0x55585f});outg.append(g)
json.dump(out,open('c103/specs_r5.json','w'));json.dump(outg,open('c103/specs_r5g.json','w'))
