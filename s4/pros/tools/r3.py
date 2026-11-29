# r3: 64pt distinctiveness pass. Each collision group gets a different silhouette (hair shape, beard type, head shape), from public caricature traits only.
import json,copy,sys
P=json.load(open('s4a/s4/pros/pros_s4.json'))
R=copy.deepcopy(P)
def up(k,look=None,fx=None,headS=None,face=None,drop=()):
  e=R[k]
  if look:e['look'].update(look)
  if fx:e['facex'].update(fx)
  for d in drop:e['facex'].pop(d,None)
  if headS is not None:e['headS']=headS
  if face:e['face'].update(face)
# Group A
up('littler',look={'hair':'quiff','face':'clean'},fx={'age':0,'cheek':2.3,'cheekW':1.55,'eyeS':.95,'eyeDx':.86,'lidT':.06,'hs':{'round':1,'dchin':.5},'mouth':1.3},headS=[1.13,1.06],face={'mouth':'grin','bU':4},drop=('stubA',))
up('humphries',look={'hair':'swept','hairC':0x7a5230,'beardC':0x6b4628},fx={'hs':{'long':.8},'eyeS':.8,'eyeDx':1.12,'beardD':.55},headS=[0.92,1.2])
up('aspinall',look={'hair':'buzz','hairC':0x3b2a1c,'beardC':0x3b2a1c},fx={'hs':{'round':1,'wide':.6},'eyeS':.66,'eyeDx':.92,'lidT':.22,'beardD':1.0},headS=[1.14,0.92],face={'mouth':'flat','mw':.5,'bU':0})
# Group B
up('price',look={'hair':'bald','beardC':0x111111},fx={'beardD':1.0,'eyeS':.58},headS=[1.04,1.0])
up('smith',look={'hair':'short','hairC':0x2a1d14},fx={'hs':{'sq':1,'wide':.6},'eyeS':.6,'b18':{'T':36,'A':-8,'tp':.25,'U':0,'I':12,'O':-2}},headS=[1.1,0.98])
up('heta',look={'face':'goatee','hair':'buzz'},fx={'eyeS':.8,'mouth':1.3,'cheek':1.6},face={'mouth':'beam','bU':2})
up('dobey',look={'face':'stubble','hair':'short','hairC':0x24180f,'body':'heavy'},fx={'hs':{'round':.7,'dchin':1},'cheek':2.0,'cheekW':1.25,'eyeS':.6,'stubA':.7},headS=[1.1,0.97],face={'mouth':'smirk','mw':.6})
# Group C
up('clayton',look={'hair':'short','hairC':0x2a1d14},fx={'stubA':1.0,'age':2,'eyeS':.64},face={'mouth':'smirk'})
up('cross',look={'hairC':0xb08a5a,'brow':0x9a7a50},fx={'hs':{'long':1,'heart':.4},'earK':1.45,'earOut':.65,'eyeS':.9,'eyeDx':.94},headS=[0.86,1.28])
# Group D
up('noppert',look={'hair':'buzz'},fx={'hs':{'long':1},'earK':1.4,'earOut':.6,'eyeS':.6},headS=[0.86,1.24])
up('anderson',look={'hair':'swept','hairC':0xe6d7a8},fx={'hs':{'round':.6,'long':.2},'cheek':1.6,'eyeS':.55,'lidT':.42},headS=[1.04,1.04])
up('power',look={'hair':'short'},fx={'hs':{'round':.7,'dchin':1.1,'wide':.4},'cheek':1.7},headS=[1.12,0.96])
json.dump(R,open('c103/pros_r3.json','w'),indent=1)
def specs(D,grey=False):
  out=[]
  for k,e in D.items():
    s={'id':k,'name':e['name'],'look':copy.deepcopy(e['look']),'facex':e['facex'],'face':e['face']}
    if e.get('headS'):s['headS']=e['headS']
    if grey:s['look'].update({'shirt':0x3a3d44,'trim':0x55585f,'stripe':0x55585f})
    out.append(s)
  return out
json.dump(specs(R),open('c103/specs_r3.json','w'));json.dump(specs(R,True),open('c103/specs_r3g.json','w'));json.dump(specs(P,True),open('c103/specs_r2g.json','w'))
print('ok')
