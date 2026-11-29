import json,copy
exec(open('c105/r2.py').read().split("CH=[")[0].replace("R2=copy.deepcopy(R)","R2=json.load(open('c105/recipes30_r2.json'))").replace("up('sefa'","NOOP=0\nif 0:up('sefa'"))
exec("def build2"+open('c105/r2.py').read().split("def build2")[1].split("A={s['id']")[0])
up('kahu',lids='open',extra={'eyeH':.8,'eyeW':1.15})
up('ellie',head='heart')
up('daz_au',lids='sleepy')
up('shane',extra={'headS':[0.88,1.18],'eyeDx':1.15})
up('shaz_au',extra={'hs_add':{'sq':.7}})
up('nate',head='square',extra={'headS':[0.92,1.12]})
up('jo',eyes='wideset',extra={'freck':.6,'eyeS':.95})
up('marama',extra={'earK':.9,'cheek':1.9})
CH=['kahu','ellie','daz_au','shane','shaz_au','nate','jo','marama']
A={s['id']:s for s in json.load(open('c105/after2.json'))}
for k in CH:A[k]=build2(k,R2[k]);A[k]['kit']=None
order=[s['id'] for s in json.load(open('c93/cast92_specs.json'))]
json.dump([A[k] for k in order],open('c105/after3.json','w'))
json.dump([dict(copy.deepcopy(A[k]),look=dict(A[k]['look'],shirt='#3a3d44'),kit=None) for k in CH],open('c105/r3_g.json','w'))
json.dump(R2,open('c105/recipes30_r3.json','w'),indent=1)
print('ok',len(CH))
