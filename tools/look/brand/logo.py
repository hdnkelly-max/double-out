#!/usr/bin/env python3
"""The one TOPS logo. Writes s4/look/brand/*.svg and blender/jobs/logo_paths.json (the same outlines, for the enamel and steel render).
The red bed is a dartboard double: concentric edges, ends cut on radii, wire gap under it. The letters are Bebas Neue, hand kerned, arched so their
tops run on the board's own circle and sit snug under the bed. usage: python3 tools/look/brand/logo.py"""
import json, math, os
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..')); F=TTFont(os.path.join(ROOT,'s3/fonts/bebas-neue-latin-400-normal.woff2')); GS=F.getGlyphSet(); CM=F.getBestCmap(); CAP=700
W=440.0; R=640.0; CX=W/2; BASE=214.0            # board circle: centre (CX, CY)
HMID=146.0                                       # letter height on the centre line
CY=BASE-HMID+R; GAP=9.0; BED=47.0; R1=R+GAP; R2=R1+BED; ENDPAD=3.0
KERN={'TO':-34,'OP':-6,'PS':-22}                 # font units, by eye at 40 px and 400 px
def glyph(ch):
    p=DecomposingRecordingPen(GS); GS[CM[ord(ch)]].draw(p); return p.value, GS[CM[ord(ch)]].width
def segs(val):
    """-> contours of cubic segments (p0,p1,p2,p3)"""
    out=[];cur=None;c=[];st=None
    for op,a in val:
        if op=='moveTo': st=cur=a[0]; c=[]
        elif op=='lineTo': q=a[0]; c.append((cur,lerp(cur,q,1/3),lerp(cur,q,2/3),q)); cur=q
        elif op=='curveTo': c.append((cur,*a)); cur=a[2]
        elif op=='qCurveTo':
            pts=list(a); 
            for i in range(len(pts)-1):
                q1=pts[i]; q2=pts[i+1] if i==len(pts)-2 else lerp(pts[i],pts[i+1],.5); c.append((cur,lerp(cur,q1,2/3),lerp(q2,q1,2/3),q2)); cur=q2
        elif op in('closePath','endPath'):
            if cur!=st: c.append((cur,lerp(cur,st,1/3),lerp(cur,st,2/3),st))
            out.append(c)
    return out
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
def split(s,n):
    r=[]
    for i in range(n,1,-1):
        t=1/i; a,b,c,d=s; ab=lerp(a,b,t); bc=lerp(b,c,t); cd=lerp(c,d,t); abc=lerp(ab,bc,t); bcd=lerp(bc,cd,t); m=lerp(abc,bcd,t); r.append((a,ab,abc,m)); s=(m,bcd,cd,d)
    r.append(s); return r
def word(txt,x0,x1,mapy,kern={}):
    adv=0; G=[]
    for i,ch in enumerate(txt):
        v,w=glyph(ch); G.append((segs(v),adv)); adv+=w+(kern.get(txt[i:i+2],0))
    xs=[p[0]+a for g,a in G for c in g for s in c for p in s]; lo,hi=min(xs),max(xs); k=(x1-x0)/(hi-lo); C=[]
    for g,a in G:
        for c in g:
            D=[]
            for s in c:
                L=math.dist(s[0],s[3]); D+=split(s,max(1,min(8,int(L/70))))
            C.append([tuple(mapy(x0+(p[0]+a-lo)*k,p[1]/CAP) for p in s) for s in D])
    return C,k
def d(C):
    f=lambda p:f'{p[0]:.1f} {p[1]:.1f}'; return ''.join('M'+f(c[0][0])+''.join('C'+' '.join(f(p) for p in s[1:]) for s in c)+'Z' for c in C)
top=lambda x:CY-math.sqrt(R*R-(x-CX)**2)
let,k=word('TOPS',7,W-7,lambda x,v:(x,BASE-(BASE-top(x))*v),KERN)
half=math.asin((W/2-ENDPAD)/R2)
def arc(r,a): return (CX+r*math.sin(a),CY-r*math.cos(a))
def bed(g=0):
    a=half-g/R2; A,B,C_,D=arc(R2-g,-a),arc(R2-g,a),arc(R1+g,a),arc(R1+g,-a); return f'M{A[0]:.1f} {A[1]:.1f}A{R2-g:.1f} {R2-g:.1f} 0 0 1 {B[0]:.1f} {B[1]:.1f}L{C_[0]:.1f} {C_[1]:.1f}A{R1+g:.1f} {R1+g:.1f} 0 0 0 {D[0]:.1f} {D[1]:.1f}Z'
rm=(R1+R2)/2; H20=31.0; ww=39.0
def on(x,v): a=(x-CX)/rm; return arc(rm-H20/2+H20*v,a)
num,_=word('20',CX-ww/2,CX+ww/2,on,{'20':14})
TOP=CY-R2-4; VB=f'0 {TOP:.1f} {W:.0f} {BASE+4-TOP:.1f}'
RED='#E2232A'; CR='#F4EAD2'; INK='#0B0C0E'
defs=f'''<defs><linearGradient id="tlS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6F8FA"/><stop offset=".45" stop-color="#9AA0A8"/><stop offset=".55" stop-color="#5B6068"/><stop offset="1" stop-color="#C4C9CF"/></linearGradient><linearGradient id="tlR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0383C"/><stop offset="1" stop-color="#BE1219"/></linearGradient><linearGradient id="tlC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9EA"/><stop offset="1" stop-color="#E5D7B6"/></linearGradient></defs>'''
S=os.path.join(ROOT,'s4/look/brand'); os.makedirs(S,exist_ok=True); L=d(let); N=d(num)
w=lambda n,b:open(os.path.join(S,n),'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" role="img" aria-label="TOPS">{b}</svg>\n')
w('tops_logo.svg',f'{defs}<g stroke-linejoin="round"><path d="{bed()}" fill="{INK}" stroke="{INK}" stroke-width="7"/><path d="{L}" fill="{INK}" stroke="{INK}" stroke-width="7"/><path d="{bed()}" fill="url(#tlR)" stroke="url(#tlS)" stroke-width="2.6"/><path d="{L}" fill="url(#tlC)" stroke="url(#tlC)" stroke-width="1.6"/><path d="{N}" fill="url(#tlC)"/></g>')
w('tops_logo_flat.svg',f'<path d="{bed()}" fill="{RED}"/><path d="{L}" fill="{CR}" stroke="{CR}" stroke-width="1.6"/><path d="{N}" fill="{CR}"/>')
w('tops_logo_mono.svg',f'<path fill="currentColor" fill-rule="evenodd" d="{bed()}{N}"/><path d="{L}" fill="currentColor"/>')
# outlines for the solid logo, grown and shrunk as real shapes (one glyph at a time, holes kept), so no curve in Blender ever offsets itself inside out
from shapely.geometry import Polygon
from shapely.ops import unary_union
def flat(c,n=14):
    P=[]
    for a,b,c2,e in c:
        for i in range(n): t=i/n; u=1-t; P.append((u**3*a[0]+3*u*u*t*b[0]+3*u*t*t*c2[0]+t**3*e[0],u**3*a[1]+3*u*u*t*b[1]+3*u*t*t*c2[1]+t**3*e[1]))
    return P
def shapes(C):
    g=[Polygon(flat(c)).buffer(0) for c in C]; g.sort(key=lambda x:-x.area); out=[]
    for x in g:
        for k,o in enumerate(out):
            if o.contains(x.representative_point()): out[k]=o.difference(x); break
        else: out.append(x)
    return sorted(out,key=lambda x:x.centroid.x)
def rings(g): return [[[round(x,3),round(y,3)] for x,y in r.coords[:-1]] for q in(g.geoms if g.geom_type=='MultiPolygon' else [g]) for r in[q.exterior,*q.interiors]]
off=lambda gs,d_:[rings(x.buffer(d_,quad_segs=12,join_style=('round' if d_>0 else 'mitre'),mitre_limit=2).simplify(.03)) for x in gs]
bp=[arc(R2,-half+2*half*i/90) for i in range(91)]+[arc(R1,half-2*half*i/90) for i in range(91)]; bs=[Polygon(bp)]; ls=shapes(let); ns=shapes(num); assert len(ls)==4 and [len(x.interiors) for x in ls]==[0,1,1,0],'TOPS: four letters, holes in the O and the P'; assert len(ns)==2
json.dump({'steel':off(ls,0),'enamel':off(ls,-5.4),'num':off(ns,-.4),'bsteel':off(bs,0),'benamel':off(bs,-5.6),'bed':dict(cx=CX,cy=CY,r1=R1,r2=R2,half=half),'base':BASE,'w':W,'top':TOP},open(os.path.join(ROOT,'blender/jobs/logo_paths.json'),'w'))
for n in os.listdir(S): print(n,os.path.getsize(os.path.join(S,n)))
