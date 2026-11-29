# pros99.py: face-kit recipes for the 16 real pros (Hayden via Producer 21:27: rebuild pros with the kit). Caricature level: public build/hair/beard/age traits only.
import json,re,copy
g=open('../s4p/game4.js').read();S3=json.loads(re.search(r'let S3PRO=(\{.*?\});\n',g).group(1))
S3['littler'].update(json.load(open('../s4a/s4/pros/littler_s4.json'))['littler'])
HEAD={'round':({'hs':{'round':1}},[1.06,0.95]),'long':({'hs':{'long':.7}},[0.9,1.17]),'square':({'hs':{'sq':1}},None),'heart':({'hs':{'heart':1}},None),
      'wide':({'hs':{'wide':1.1,'sq':.5}},[1.07,0.98]),'double':({'hs':{'round':.6,'dchin':1},'cheek':1.5},[1.04,0.97])}
NOSE={'button':{'x':.62,'y':.62,'z':.7},'broad':{'x':1.6,'y':.85,'z':.9},'long':{'x':.85,'y':1.5,'z':1.1,'dy':-.012},'hooked':{'x':.9,'y':1.3,'z':1.35,'rx':-.5,'dy':-.008,'bridge':1},'bulb':{'x':1.45,'y':1.4,'z':1.4},'mid':{'x':1,'y':1,'z':1}}
MOUTH={'grin':{'mouth':'grin'},'bigsmile':{'mouth':'beam'},'smile':{'mouth':'smile','mw':.62},'smirk':{'mouth':'smirk','mw':.6},'flat':{'mouth':'flat','mw':.5},'frown':{'mouth':'frown','mw':.55}}
B=lambda T=20,A=0,I=4:{'T':T,'A':A,'tp':.25,'U':0,'I':I,'O':-2}
# id: head, nose, mouth, facex extras, look overrides, face extras
R={
'littler':  ('round','button','grin',  dict(age=0,cheek=1.9,cheekW=1.42,eyeS=.86,eyeDx=.9,lidT=.12,iris='dark',stubA=.38,b18=B(17,3,3),mouth=1.2,earK=1.05,jaw=1.25,headS=[1.05,1.1],hs={'round':.8,'dchin':.35}),{'hair':'swept','face':'stubble'},{}),
'vangerwen':('long','long','grin',     dict(age=1,eyeS=.7,eyeH=.8,iris='hazel',earK=1.25,earOut=.45,b18=B(14,4,2),mouth=1.22,cheekW=.95),{'hair':'bald'},{}),
'humphries':('long','mid','smile',    dict(age=1,eyeS=.85,eyeDx=1.06,iris='brown',lidW=1.1,b18=B(18,0,3),beardD=.7,cheek=1.1,hs={'long':.4,'round':.3},headS=[0.96,1.1]),{},{}),
'price':    ('square','broad','frown', dict(age=1,eyeS=.62,lidT=.3,lidB=.3,iris='dark',eyeTilt=-.08,b18=B(30,-6,10),beardD=.9,stubA=.9),{},{'lid':[.3,.3]}),
'anderson': ('long','mid','smirk',     dict(age=2,eyeS=.6,lidT=.36,iris='blue',eyeTilt=-.12,b18=B(16,2,4),earK=1.1,cheek=1.35,hs={'long':.3,'round':.45},headS=[0.98,1.08]),{'hair':'swept'},{}),
'barneveld':('long','bulb','smile',   dict(age=2,eyeS=.72,iris='blue',b18=B(14,0,2),cheek=1.3,gl={'c':'#3a3a3e','t':1.35,'w':1.12,'h':.95,'metal':1},earK=1.15,hs={'long':.3,'round':.4},headS=[0.94,1.12]),{},{}),
'power':    ('double','bulb','smirk',  dict(age=2,eyeS=.58,lidT=.3,iris='blue',b18=B(18,-2,6),earK=1.2),{},{}),
'wright':   ('long','hooked','grin',   dict(age=2,eyeS=.82,eyeDx=1.1,iris='blue',eyeTilt=.1,b18=B(12,6,0),mouth=1.2,cheekW=.92),{'hair':'spiky','hairC':3843669},{}),
'smith':    ('square','broad','frown', dict(age=1,eyeS=.64,lidT=.24,iris='dark',b18=B(33,-7,11),beardD=.85,jaw=1.22,hs={'sq':1,'wide':.35},headS=[1.04,1.02]),{},{}),
'aspinall': ('round','button','smile', dict(age=1,eyeS=.78,iris='brown',lidT=.16,b18=B(20,2,4),beardD=.7),{},{}),
'cross':    ('long','mid','smile',     dict(age=1,eyeH=.72,eyeW=1.06,lidT=.12,iris='hazel',b18=B(14,2,2),earK=1.3,earOut=.55,hs={'long':.85,'heart':.5},headS=[0.9,1.2],cheekW=.9),{'hair':'buzz'},{}),
'clayton':  ('heart','hooked','smirk', dict(age=1,eyeS=.7,eyeDx=.86,iris='brown',b18=B(20,0,4),stubA=.7,earK=1.2,earOut=.4,cheek=1.4,nt={'x':.9,'y':1.05,'z':1.2,'rx':-.5,'dy':-.006,'bridge':1}),{'hair':'buzz'},{}),
'bunting':  ('double','button','bigsmile',dict(age=1,eyeStyle='crescent',iris='brown',lidW=1.1,b18=B(16,4,2),cheek=1.8,mouth=1.15,blush=.4),{},{}),
'heta':     ('square','broad','grin',  dict(age=1,eyeS=.74,iris='dark',eyeStyle='bead',b18=B(24,-2,6),mouth=1.05,cheekW=1.0,headS=[1.0,1.08]),{},{}),
'noppert':  ('long','mid','flat',      dict(age=1,eyeS=.66,eyeDx=.86,iris='blue',irisK=.82,b18=B(12,0,2),earK=1.3,earOut=.5,cheekW=1.02,nt={'x':.9,'y':1.2,'z':1.0,'dy':-.008}),{},{}),
'dobey':    ('round','mid','smile',    dict(age=1,eyeS=.7,iris='dark',b18=B(22,0,4),stubA=.95,cheek=1.5,cheekW=1.0),{'face':'stubble'},{}),
}
out=[]
for k,(hd,no,mo,ex,lk,fe) in R.items():
  L=dict(S3[k]);L.update(lk);h,hS=HEAD[hd];fx=copy.deepcopy(h);fx['nt']=dict(NOSE[no]);fx.update(ex)
  if mo in('grin','bigsmile'):fx.setdefault('mouth',1.2)
  f={'bU':ex['b18']['A']};f.update(MOUTH[mo]);f.update(fe)
  s={'id':k,'name':L['name'],'look':L,'facex':fx,'face':f,'kit':None}
  if hS:s['headS']=hS
  if 'headS' in fx:s['headS']=fx.pop('headS')
  out.append(s)
json.dump(out,open('pros99.json','w'));print(len(out))
