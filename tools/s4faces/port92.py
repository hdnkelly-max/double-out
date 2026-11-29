# dir-s4-faces: the doc 92 builder pieces src is missing (age lines, stubble density stubA, full-beard depth beardD), exactly as the lab build had them
import sys
f=sys.argv[1];blk=open(sys.argv[2]).read();s=open(f).read()
R=[
("\n  {/* doc 93b face kit: freckles, scar, cheek blush */","\n  "+blk+"\n  {/* doc 93b face kit: freckles, scar, cheek blush */"),
("const P=Object.assign({a:0.5,edge:0.2,grain:0.35},window.TOPS_CAST67P&&window.TOPS_CAST67P.stubble),sm=","const P=Object.assign({a:0.5,edge:0.2,grain:0.35},window.TOPS_CAST67P&&window.TOPS_CAST67P.stubble,(L.v3face&&L.v3face.stubA!=null)?{a:L.v3face.stubA}:{}),sm="),
("a*=P.a*(1-P.grain+P.grain*rn());","a=Math.min(.92,a*P.a*(1-P.grain+P.grain*rn()));"),
("function v3SkinPaint(x,W,H,L){if(V3H67()&&(L._cast||L._p70)&&L.face==='stubble')v3Stubble67(x,W,H,L);","function v3SkinPaint(x,W,H,L){if(((V3H67()&&(L._cast||L._p70))||(L.v3face&&L.v3face.stubA!=null))&&(L.face==='stubble'||(L.face==='full'&&L.v3face&&L.v3face.stubA!=null)))v3Stubble67(x,W,H,L);/* doc 92: per-face stubble density */"),
("grow(fullMask,.011,beardM)","grow(fullMask,.011*((L.v3face&&L.v3face.beardD)||1),beardM)"),
]
for a,b in R:
  c=s.count(a);assert c==1,(c,a[:60]);s=s.replace(a,b)
open(f,'w').write(s);print('ok')
