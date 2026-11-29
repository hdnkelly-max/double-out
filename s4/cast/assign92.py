import json,hashlib
C=json.load(open('../s4a/s4/cast/cast.json'));S={s['id']:s for s in json.load(open('cast4_specs.json'))}
H=lambda s,n:int(hashlib.md5(s.encode()).hexdigest(),16)%n
AGE3={'aunty_rua','colonel','frank','hemi','nev','deano'}
AGE2={'bigmal','pete','gaz','mo','bruce','macca','owen','trev','raj','pita','shaz_au','bluey','bazza','cole','wiremu','dale','greta','shazza'}
AGE0={'jonno','kev','ellie','tia','jake','rangi','kylie','jo','jarrah','nikau','ricky','reena'}
BROW={'soft':{'T':12,'A':22,'tp':.85,'U':10},'straight':{'T':26,'A':-2,'tp':.25,'U':0,'I':6,'O':-2},'heavy':{'T':48,'A':8,'tp':.2,'U':-8,'I':8},'arched':{'T':16,'A':52,'tp':.9,'U':12,'O':10}}
PREF={'determined':['heavy','straight','soft','heavy','arched'],'cheeky':['arched','straight','heavy','soft','arched'],'unflappable':['straight','heavy','soft','arched','straight'],'friendly':['soft','straight','arched','heavy','soft']}
GREY={'#9a9690','#d8d4ce','#7d7a76'}
out=[];asg={};CNT={}
for c in C:
  s=json.loads(json.dumps(S[c['id']]));fem=c['look'].get('body')=='female'
  age=3 if c['id'] in AGE3 else 2 if c['id'] in AGE2 else 0 if c['id'] in AGE0 else 1
  bk=PREF[c['expression']][H(c['id']+'b',5)]
  if fem and bk=='heavy':bk='straight'
  b=dict(BROW[bk]);
  if fem:b['T']=round(b['T']*.78)
  if c['look'].get('hairC') in GREY and age>=2:b['C']='#8d8984'
  fx=dict(s.get('facex') or {});fx['age']=age;fx['b18']=b
  face=c['look'].get('face');dens=None
  if face=='stubble':dens=['light','medium','heavy'][CNT.setdefault('s',[0])[0]%3];CNT['s'][0]+=1;fx['stubA']={'light':.22,'medium':1.0,'heavy':2.0}[dens]
  if face=='full':dens=['trim','full','bushy'][CNT.setdefault('f',[0])[0]%3];CNT['f'][0]+=1;fx['beardD']={'trim':.5,'full':1.0,'bushy':1.85}[dens];fx['stubA']=.6
  s['facex']=fx;s['kit']=c.get('kit');s['id']=c['id'];out.append(s)
  asg[c['id']]={'age':age,'brows':bk,'facialHairDensity':dens}
json.dump(out,open('cast92_specs.json','w'));json.dump(asg,open('assign92.json','w'),indent=0)
from collections import Counter
print(Counter(v['age'] for v in asg.values()),Counter(v['brows'] for v in asg.values()),Counter(v['facialHairDensity'] for v in asg.values()))
