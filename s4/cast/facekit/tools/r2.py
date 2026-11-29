# r2: targeted fixes from blind round 2 (7.8). Only the named players change.
import json,copy,sys
sys.argv=['x'];exec(open('c105/assign105.py').read().split("if __name__=='__main__':")[0])
R2=copy.deepcopy(R)
def up(k,**kw):
  r=R2[k]
  for a,v in kw.items():
    if a in('extra','eye'):r[a]=dict(r[a],**v)
    else:r[a]=v
up('sefa',nose='bulb',extra={'nt_scale':1.15})
up('jarrah',head='long',extra={'headS':[0.88,1.2]})
up('hemi',eye={'eyeStyle':'normal','iris':'brown'},lids='sleepy',extra={'eyeS':.9,'earK':1.2,'cheek':1.6})
up('reena',extra={'cheek':1.4,'eyeDx':1.18})
up('nate',head='heart',extra={'headS':[0.92,1.12]})
up('kylie',eyes='small',extra={'eyeH':.65})
up('daz_au',nose='hooked',extra={'gap':1,'earOut':.5,'earK':1.15})
up('ellie',head='square')
up('darcy',extra={'scar':1,'earK':1.4,'earOut':.6})
up('macca',head='long',extra={'earK':1.25,'earOut':.3,'hs_add':{'sq':.6},'headS':[0.86,1.22]})
up('marama',head='double',extra={'earK':.9})
up('ange',head='heart',extra={'headS':[0.88,1.18],'hs_add':{'long':.5}})
up('trev',nose='long',extra={'gl':{'c':0x111111,'t':1.8,'w':.85,'h':.8},'nt_k':{'y':1.75,'x':1.1}})
up('pita',mouth='grin')
up('bruce',head='heart',extra={'hs_add':{'dchin':.4}})
up('wiremu',extra={'gap':1,'cheek':1.8,'nt_k':{'x':1.95,'y':1.0}})
up('bazza',extra={'gl':{'c':0x8a8f96,'t':.7,'w':.7,'h':.65,'metal':1}})
up('shane',head='long',extra={'headS':[0.88,1.18]})
up('cole',head='double',extra={'gl':{'c':0x9aa0a8,'t':.7,'sq':1,'w':1.05,'h':.75,'metal':1},'headS':[0.96,1.15]})
up('jake',nose='long',extra={'earK':1.2,'earOut':.5})
up('owen',eyes='wideset',extra={'freck':.8,'blush':.4,'eyeS':1.1})
up('bluey',extra={'freck':1.1,'earK':1.3,'hs_add':{'sq':.6}})
CH=['sefa','jarrah','hemi','reena','nate','kylie','daz_au','ellie','darcy','macca','marama','ange','trev','pita','bruce','wiremu','bazza','shane','cole','jake','owen','bluey']
def build2(k,r):
  ex=r['extra'];ntk=ex.get('nt_k');nsc=ex.get('nt_scale')
  r2=copy.deepcopy(r);r2['extra']={a:v for a,v in ex.items() if a not in('nt_k','nt_scale')}
  s=build(k,r2)
  if ntk:s['facex']['nt'].update(ntk)
  if nsc:
    for a in('x','y','z'):s['facex']['nt'][a]*=nsc
  if r['eye'].get('eyeStyle')=='normal':s['facex'].pop('eyeStyle',None)
  return s
A={s['id']:s for s in json.load(open('c105/after.json'))}
for k in CH:A[k]=build2(k,R2[k]);A[k]['kit']=None
order=[s['id'] for s in json.load(open('c93/cast92_specs.json'))]
out=[A[k] for k in order];json.dump(out,open('c105/after2.json','w'))
g=[dict(copy.deepcopy(A[k]),look=dict(A[k]['look'],shirt='#3a3d44'),kit=None) for k in CH]
json.dump(g,open('c105/r2_g.json','w'));json.dump(R2,open('c105/recipes30_r2.json','w'),indent=1)
big=[k for k in R2 if R2[k]['eyes']=='big']+[k for k in R20 if R20[k]['recipe']['eyes']=='big']
print(len(g),'big',len(big))
