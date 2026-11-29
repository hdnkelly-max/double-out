# assign105.py: face-kit recipes for the 30 cast players doc 94 left on defaults (Producer 02:51). Same vocabulary and caps as doc 94.
import json,copy,sys
S={s['id']:s for s in json.load(open('c93/cast92_specs.json'))}
R20=json.load(open('s4a/s4/cast/facekit/recipes20.json'))
HEAD={'round':({'hs':{'round':1}},[1.06,0.95]),'long':({'hs':{'long':.7}},[0.9,1.17]),'square':({'hs':{'sq':1}},None),'heart':({'hs':{'heart':1}},None),
      'wide':({'hs':{'wide':1.1,'sq':.5}},[1.07,0.98]),'double':({'hs':{'round':.6,'dchin':1},'cheek':1.5},[1.04,0.97])}
EYES={'big':{'eyeS':1.24,'eyeH':.85},'small':{'eyeS':.56},'wideset':{'eyeS':1.0,'eyeDx':1.14},'closeset':{'eyeS':.9,'eyeDx':.8},'almond':{'eyeH':.72,'eyeW':1.06,'lidT':.12}}
LIDS={'open':{},'sleepy':{'lidT':.42},'squint':{'lidT':.2,'lidB':.45},'wide':{'eyeH':1.08}}
NOSE={'button':{'x':.62,'y':.62,'z':.7},'broad':{'x':1.6,'y':.85,'z':.9},'long':{'x':.85,'y':1.5,'z':1.1,'dy':-.012},'hooked':{'x':.9,'y':1.3,'z':1.35,'rx':-.5,'dy':-.008,'bridge':1},'bulb':{'x':1.45,'y':1.4,'z':1.4}}
MOUTH={'grin':{'mouth':'grin'},'gap':{'mouth':'grin'},'bigsmile':{'mouth':'beam'},'smile':{'mouth':'smile','mw':.62},'smirk':{'mouth':'smirk','mw':.6},'flat':{'mouth':'flat','mw':.5},'frown':{'mouth':'frown','mw':.55}}
R={
 'bazza': dict(head='double',eyes='small',lids='sleepy',nose='bulb',mouth='flat',extra={},eye={'eyeStyle':'bead','iris':'dark','lidW':1.2}),
 'hemi':  dict(head='round',eyes='small',lids='open',nose='broad',mouth='smile',extra={'earK':1.2,'cheek':1.6},eye={'eyeStyle':'crescent','iris':'brown'}),
 'shane': dict(head='heart',eyes='closeset',lids='squint',nose='long',mouth='smirk',extra={},eye={'iris':'blue','eyeTilt':.2,'lidW':.9}),
 'kahu':  dict(head='square',eyes='almond',lids='sleepy',nose='broad',mouth='flat',extra={},eye={'iris':'dark','eyeTilt':-.15,'lidW':1.3}),
 'jo':    dict(head='heart',eyes='big',lids='open',nose='button',mouth='grin',extra={'freck':.6},eye={'iris':'green','lidW':1.2}),
 'frank': dict(head='long',eyes='small',lids='squint',nose='bulb',mouth='frown',extra={'earK':1.3,'headS':[0.9,1.17]},eye={'iris':'brown','eyeTilt':-.2}),
 'darcy': dict(head='square',eyes='almond',lids='open',nose='hooked',mouth='flat',extra={'scar':1},eye={'iris':'brown','eyeTilt':.1}),
 'ange':  dict(head='long',eyes='almond',lids='sleepy',nose='button',mouth='flat',extra={'headS':[0.9,1.2]},eye={'iris':'dark','eyeTilt':.25,'lidW':1.4}),
 'kurt':  dict(head='long',eyes='closeset',lids='open',nose='long',mouth='smile',extra={'freck':1.0,'gl':{'c':0x2f6b3a,'t':.9,'w':.95,'h':.85,'metal':1}},eye={'iris':'green','irisK':.82}),
 'pita':  dict(head='wide',eyes='small',lids='squint',nose='broad',mouth='flat',extra={},eye={'iris':'dark','eyeTilt':-.1}),
 'reena': dict(head='round',eyes='big',lids='open',nose='button',mouth='smile',extra={'cheek':1.4},eye={'iris':'dark','lidW':1.3}),
 'wiremu':dict(head='round',eyes='wideset',lids='open',nose='broad',mouth='gap',extra={'gap':1,'cheek':1.8},eye={'iris':'brown'}),
 'cole':  dict(head='square',eyes='small',lids='open',nose='long',mouth='smile',extra={'gl':{'c':0x9aa0a8,'t':.7,'sq':1,'w':1.05,'h':.75,'metal':1}},eye={'iris':'blue','lidW':.8}),
 'marama':dict(head='heart',eyes='almond',lids='open',nose='button',mouth='smirk',extra={'earK':.9},eye={'iris':'dark','eyeTilt':.2,'lidW':1.3}),
 'jake':  dict(head='long',eyes='wideset',lids='open',nose='button',mouth='grin',extra={'earK':1.2,'earOut':.5},eye={'iris':'brown'}),
 'owen':  dict(head='double',eyes='closeset',lids='open',nose='bulb',mouth='flat',extra={'freck':.8,'blush':.4},eye={'iris':'blue','irisK':.85}),
 'sefa':  dict(head='square',eyes='small',lids='sleepy',nose='broad',mouth='frown',extra={},eye={'eyeStyle':'bead','iris':'dark','eyeTilt':-.12}),
 'ellie': dict(head='round',eyes='big',lids='wide',nose='button',mouth='smile',extra={'freck':.5},eye={'iris':'blue','lidW':1.1}),
 'raj':   dict(head='long',eyes='almond',lids='open',nose='hooked',mouth='smile',extra={'headS':[0.9,1.17]},eye={'iris':'dark','lidW':1.2}),
 'trev':  dict(head='wide',eyes='small',lids='squint',nose='broad',mouth='frown',extra={'gl':{'c':0x111111,'t':1.8,'w':.85,'h':.8}},eye={'iris':'dark'}),
 'nikau': dict(head='heart',eyes='closeset',lids='open',nose='long',mouth='smile',extra={'gl':{'c':0xd6d2c8,'t':1.6,'w':1.1,'h':1.0}},eye={'iris':'brown','irisK':.82}),
 'greta': dict(head='square',eyes='almond',lids='open',nose='long',mouth='flat',extra={'gl':{'c':0x2a4f9a,'t':1.2,'w':1.05,'h':.95}},eye={'iris':'blue','eyeTilt':.12}),
 'bruce': dict(head='double',eyes='small',lids='sleepy',nose='bulb',mouth='flat',extra={},eye={'iris':'brown','eyeTilt':-.2}),
 'shaz_au':dict(head='long',eyes='wideset',lids='squint',nose='long',mouth='smirk',extra={},eye={'iris':'hazel','eyeTilt':.15,'lidW':1.3}),
 'macca': dict(head='square',eyes='closeset',lids='sleepy',nose='hooked',mouth='frown',extra={'earK':1.25,'earOut':.3},eye={'iris':'dark'}),
 'daz_au':dict(head='round',eyes='wideset',lids='open',nose='button',mouth='gap',extra={'gap':1,'earOut':.5,'earK':1.15},eye={'iris':'blue'}),
 'kylie': dict(head='heart',eyes='almond',lids='open',nose='button',mouth='smirk',extra={},eye={'iris':'dark','eyeTilt':.3,'lidW':1.4}),
 'nate':  dict(head='round',eyes='big',lids='open',nose='button',mouth='grin',extra={},eye={'iris':'hazel'}),
 'jarrah':dict(head='square',eyes='wideset',lids='open',nose='broad',mouth='grin',extra={},eye={'eyeStyle':'crescent','iris':'dark'}),
 'bluey': dict(head='long',eyes='small',lids='open',nose='bulb',mouth='smile',extra={'freck':1.1,'earK':1.3},eye={'iris':'blue'}),
}
def build(k,r):
  s=copy.deepcopy(S[k]);fx=dict(s.get('facex') or {})
  h,hsS=HEAD[r['head']];fx.update(copy.deepcopy(h));fx.update(EYES[r['eyes']])
  for a,b in LIDS[r['lids']].items():fx[a]=max(fx.get(a,0),b) if a.startswith('lid') else b
  fx['nt']=dict(NOSE[r['nose']]);ex=copy.deepcopy(r['extra']);ha=ex.pop('hs_add',None);hsx=ex.pop('headS',None);gl=ex.pop('gl',None)
  if ha:fx['hs']=dict(fx.get('hs',{}),**ha)
  fx.update(ex)
  if r['mouth'] in('bigsmile','grin','gap'):fx['mouth']=1.15
  if gl:fx['gl']=gl
  fx.update(r['eye'])
  s['facex']=fx;s['headS']=hsx or hsS or s.get('headS')
  f=dict(s.get('face') or {});f.pop('mouth',None);f.pop('mw',None);f.update(MOUTH[r['mouth']])
  if r['lids']!='sleepy':f.pop('lid',None)
  s['face']=f;return s
if __name__=='__main__':
  order=[s['id'] for s in json.load(open('c93/cast92_specs.json'))]
  out=[]
  for k in order:
    if k in R:s=build(k,R[k])
    else:
      s=copy.deepcopy(S[k]);r=R20[k];s['facex']=r['facex'];s['face']=r['face']
      if r.get('headScale'):s['headS']=r['headScale']
    out.append(s)
  json.dump(out,open('c105/after.json','w'))
  g=copy.deepcopy(out)
  for s in g:s['look']=dict(s['look'],shirt='#3a3d44')
  json.dump(g,open('c105/after_g.json','w'))
  json.dump({k:{a:v for a,v in r.items()} for k,r in R.items()},open('c105/recipes30.json','w'),indent=1)
  # cap checks
  big=[k for k in order if (R.get(k,{}).get('eyes')=='big') or (k in R20 and R20[k]['recipe']['eyes']=='big')]
  wide=[k for k in order if (R.get(k,{}).get('head')=='wide') or (k in R20 and (R20[k]['recipe']['head']=='wide' or 'wide' in (R20[k]['recipe'].get('extra',{}).get('hs_add') or {})))]
  st=[k for s,k in zip(out,order) if s['facex'].get('eyeStyle') in('bead','crescent')]
  bad=[k for s,k in zip(out,order) if s['facex'].get('eyeStyle')=='crescent' and s['face'].get('mouth')=='frown']
  print('big',len(big),'wide',len(wide),'bead+crescent',len(st),'crescent+frown',bad)
