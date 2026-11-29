# r6 (Producer 30 Nov 10:31): heads back inside a believable range; identity carried by hair, brows, beard, nose, ears and skin, not skull squash
import json,sys
p=sys.argv[1];P=json.load(open(p))
HS={'littler':[1.08,1.04],'vangerwen':[0.93,1.12],'humphries':[0.94,1.13],'price':[1.08,0.98],'anderson':[0.97,1.1],'barneveld':[0.95,1.08],
 'power':[1.07,0.98],'wright':[0.93,1.12],'smith':[1.06,1.0],'aspinall':[1.07,0.99],'cross':[0.92,1.15],'clayton':[0.95,1.07],'bunting':[1.08,0.99],
 'heta':[1.0,1.05],'noppert':[0.92,1.14],'dobey':[1.06,1.0]}
CAP={'wide':.25,'long':.6,'dchin':.8,'sq':1.0,'round':.8,'heart':.8}
for k,v in P.items():
  v['headS']=HS[k];f=v['facex'];h=f.get('hs')or{}
  for a,c in CAP.items():
    if a in h:h[a]=min(h[a],c)
  if f.get('cheek') and f['cheek']>1.9:f['cheek']=1.9
  if f.get('cheekW') and f['cheekW']>1.3:f['cheekW']=1.3
# identity moves off the skull and onto features
P['price']['facex'].update({'beardD':1.35,'stubA':.7});P['price']['facex']['b18']=dict(P['price']['facex'].get('b18',{}),T=30)
P['aspinall']['facex'].update({'beardD':1.4,'earK':1.1})
P['cross']['facex'].update({'earK':1.3,'earOut':.25,'mouth':1.25})
P['bunting']['facex'].update({'blush':.5})
P['dobey']['facex'].update({'stubA':.85,'nt':{'x':1.35,'y':1.0,'z':1.0}})
json.dump(P,open(p,'w'),indent=1);print('r6 ok')

# pass 2 (still read flat): lower squash further, no 'wide', cheekW <= 1.2
T={'price': ([1.04, 1.0], {'sq': 0.55}), 'aspinall': ([1.04, 1.0], {'round': 0.55}), 'bunting': ([1.05, 1.0], {'round': 0.6, 'dchin': 0.6}), 'dobey': ([1.04, 1.0], {'round': 0.5, 'dchin': 0.6}), 'smith': ([1.03, 1.01], {'sq': 0.55}), 'power': ([1.04, 1.0], {'round': 0.5, 'dchin': 0.6}), 'cross': ([0.94, 1.12], {'long': 0.5, 'heart': 0.3}), 'littler': ([1.06, 1.03], {'round': 0.7, 'dchin': 0.4})}
for k,(h,hs) in T.items():P[k]['headS']=h;P[k]['facex']['hs']=hs
for k in P:
  f=P[k]['facex']
  if f.get('cheekW') and f['cheekW']>1.2:f['cheekW']=1.2
json.dump(P,open(p,'w'),indent=1)
# pass 3 (ChatGPT r6: appeal 9.0, distinct 8.2): surgical feature moves on the 6 colliding heads
P['dobey']['facex'].update({'jaw':1.2});P['dobey']['facex']['hs']={'sq':.45,'dchin':.6}
P['clayton']['facex'].update({'jaw':.8});P['clayton']['facex']['hs']={'heart':1.0,'long':.3}
b=dict(P['smith']['facex'].get('b18',{}));b.update({'T':30,'A':0});P['smith']['facex'].update({'b18':b,'lidT':.4})
P['power']['facex'].update({'nt':{'x':1.3,'y':1.1,'z':1.2},'cheek':1.8})
P['noppert']['facex'].update({'earK':1.3,'earOut':.3})
P['aspinall']['facex'].update({'beardD':1.6})
json.dump(P,open(p,'w'),indent=1)
# pass 4: the two stubble + smirk + dark-hair heads split by expression and hair tone
P['dobey']['face']={'bU':4,'mouth':'grin','mw':0.9}
P['clayton']['look'].update({'hairC':0x6b5848,'brow':0x4a3a2c,'beardC':0x5a4a3c})
json.dump(P,open(p,'w'),indent=1)
