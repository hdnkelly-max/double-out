import sys,math,json;sys.path.insert(0,'.')
from outline import text_path,an,bc
R='#E02A2A';IV='#F4E6C8';CH='#0E1413';CH2='#16201e';GOLD='#C9A24A';DR='#6E1111';GRN='#35A36A';GOLD2='#A8832F';WH='#FFFFFF'
O='tiers2/'
def svg(w,h,body,defs=''): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{("<defs>"+defs+"</defs>") if defs else ""}{body}</svg>'
def w(n,s): open(O+n+'.svg','w').write(s)
# ---- GREEN micro variant (owned / success)
w('micro_toast_green',svg(320,64,f'<path d="M0 0 H312 L320 8 V56 L312 64 H0 Z" fill="{CH2}" stroke="#2c3a37" stroke-width="1.5"/><rect x="0" y="0" width="8" height="64" fill="{GRN}"/><rect x="20" y="52" width="280" height="2" fill="{IV}" opacity=".14"/>'))
# ---- TON BADGE 112x112: slanted-corner plate, red, ivory 100, TON label. never gold.
plate='M18 6 H106 L94 106 H6 Z'
t100=text_path(an,'100',50,56,66,ls=1,skew=14);tton=text_path(bc,'TON',17,50,92,ls=5,skew=0)
w('ton_badge_blank',svg(112,112,f'<path d="{plate}" fill="{R}"/><path d="M18 6 H106 L104 20 H16Z" fill="{CH}" opacity=".35"/><path d="M26 98 H88" stroke="{IV}" stroke-width="2" opacity=".35"/>'))
w('ton_badge',svg(112,112,f'<path d="{plate}" fill="{R}"/><path d="M18 6 H106 L104 20 H16Z" fill="{CH}" opacity=".35"/><path d="{t100}" fill="{IV}"/><path d="{tton}" fill="{IV}" opacity=".9"/>'))
# ---- RANK BADGE layers, 240x240 shared canvas. frame, laurel, number plate, gold rim (final only)
shield='M38 34 Q120 2 202 34 L198 150 Q198 192 120 230 Q42 192 42 150 Z'
w('rank_1_frame',svg(240,240,f'<path d="{shield}" fill="{CH2}"/><path d="M38 34 Q120 2 202 34 L200 56 Q120 26 40 56 Z" fill="{R}"/><path d="M52 66 Q120 40 188 66 L186 148 Q186 182 120 214 Q54 182 54 148 Z" fill="none" stroke="{IV}" stroke-width="2" opacity=".22"/>'))
def laurel(side):
    cx,cy,r=120,130,54;out=[];n=8
    stem=[]
    for i in range(n+1):
        th=math.radians(105+i*(95/n));stem.append((cx+r*math.cos(th),cy+r*math.sin(th)))
    d='M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in stem)
    out.append(f'<path d="{d}" fill="none" stroke="{IV}" stroke-width="2" stroke-linecap="round"/>')
    for i in range(1,n+1):
        th=math.radians(105+i*(95/n));x=cx+r*math.cos(th);y=cy+r*math.sin(th)
        dx,dy=-math.sin(th),math.cos(th);base=math.degrees(math.atan2(dy,dx))+90
        Lf=15-i*.4
        for off in(-42,42):
            out.append(f'<path d="M0 0 Q4.2 {-Lf/2:.1f} 0 {-Lf:.1f} Q-4.2 {-Lf/2:.1f} 0 0Z" transform="translate({x:.1f} {y:.1f}) rotate({base+off:.1f})"/>')
    return ''.join(out)
L=laurel(0)
w('rank_2_laurel',svg(240,240,f'<g fill="{IV}" opacity=".9">{L}</g><g fill="{IV}" opacity=".9" transform="translate(240 0) scale(-1 1)">{L}</g>'))
w('rank_3_number_plate',svg(240,240,f'<path d="M91 100 H155 L148 154 H84 Z" fill="{R}"/><path d="M91 100 H155 L154 109 H90Z" fill="{CH}" opacity=".35"/>'))
w('rank_4_gold_rim',svg(240,240,f'<path d="{shield}" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linejoin="round"/><path d="M92 176 Q120 188 148 176" fill="none" stroke="{GOLD}" stroke-width="3" stroke-linecap="round"/>'))
def rank_comp(n,gold=True):
    t=text_path(an,str(n),54,120,144,skew=14)
    parts=[open(O+f).read().split('>',1)[1].rsplit('</svg>',1)[0] for f in ('rank_1_frame.svg','rank_2_laurel.svg','rank_3_number_plate.svg')]
    if gold: parts.append(open(O+'rank_4_gold_rim.svg').read().split('>',1)[1].rsplit('</svg>',1)[0])
    parts.insert(3 if True else 0,f'<path d="{t}" fill="{IV}"/>')
    return svg(240,240,''.join(parts))
w('rank_composite_7',rank_comp(7))
# ---- CUP SPOTLIGHT, 400x600 shared canvas
defs=f'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{IV}" stop-opacity=".0"/><stop offset=".25" stop-color="{IV}" stop-opacity=".22"/><stop offset="1" stop-color="{IV}" stop-opacity=".05"/></linearGradient><radialGradient id="f"><stop offset="0" stop-color="{IV}" stop-opacity=".35"/><stop offset="1" stop-color="{IV}" stop-opacity="0"/></radialGradient>'
w('cup_1_spotlight',svg(400,600,'<path d="M170 0 H230 L392 520 H8 Z" fill="url(#g)"/><ellipse cx="200" cy="520" rx="190" ry="34" fill="url(#f)"/>',defs))
def cup(fill,rim,hi=None):
    h=''.join(f'<path d="{d}" fill="none" stroke="{fill}" stroke-width="11" stroke-linecap="round"/>' for d in('M132 176 C84 170 70 214 100 240 C112 250 128 252 150 244','M268 176 C316 170 330 214 300 240 C288 250 272 252 250 244'))
    body=f'<path d="M126 150 H274 C274 236 250 286 200 300 C150 286 126 236 126 150 Z" fill="{fill}"/><rect x="116" y="138" width="168" height="18" rx="3" fill="{fill}"/><path d="M186 296 H214 L218 352 H182 Z" fill="{fill}"/><ellipse cx="200" cy="330" rx="26" ry="9" fill="{fill}"/><path d="M150 362 H250 L262 392 H138 Z" fill="{fill}"/><rect x="124" y="392" width="152" height="30" rx="2" fill="{fill}"/>'
    extra=''
    if hi: extra=f'<path d="M200 150 H274 C274 236 250 286 200 300Z" fill="#000" opacity=".16"/><path d="M200 140 H284 V156 H200Z" fill="#000" opacity=".12"/><path d="M200 362 H250 L262 392 H200Z" fill="#000" opacity=".16"/><rect x="200" y="392" width="76" height="30" fill="#000" opacity=".2"/><path d="M200 296 H214 L218 352 H200Z" fill="#000" opacity=".18"/><path d="M142 160 C142 226 158 262 184 282 C160 258 150 224 150 160Z" fill="{hi}" opacity=".5"/><rect x="124" y="396" width="152" height="6" fill="{hi}" opacity=".35"/>'
    if rim: extra=f'<g fill="none" stroke="{rim}" stroke-width="1.5" opacity=".5"><path d="M126 150 C126 236 150 286 200 300"/><path d="M116 138 H284"/><path d="M124 392 H276"/></g>'
    return h+body+extra
w('cup_2_silhouette_dark',svg(400,600,cup('#0A0F0E',IV)))
w('cup_3_gold_reveal',svg(400,600,cup(GOLD,None,'#F1D48A')))
w('cup_plate_engraving_blank',svg(400,600,f'<path d="M140 432 H260 V470 H140 Z" fill="{CH2}" stroke="{GOLD}" stroke-width="1.5"/>'))
# ---- CONFETTI: 3 sizes x 4 shapes; cells 48px. long edge S8 M14 L22
def piece(shape,L,fill,dark):
    a=L/2
    if shape=='strip': return f'<rect x="{-a}" y="{-a/2.4}" width="{L}" height="{L/2.4}" fill="{fill}"/><rect x="{-a}" y="{-a/2.4}" width="{L/2}" height="{L/2.4}" fill="{dark}" opacity=".28"/>'
    if shape=='square': s=L*.72;return f'<rect x="{-s/2}" y="{-s/2}" width="{s}" height="{s}" fill="{fill}"/><path d="M{-s/2} {s/2} L{s/2} {-s/2} V{s/2}Z" fill="{dark}" opacity=".28"/>'
    if shape=='tri': return f'<path d="M0 {-a} L{a*.9} {a*.7} H{-a*.9}Z" fill="{fill}"/><path d="M0 {-a} L{a*.9} {a*.7} H0Z" fill="{dark}" opacity=".28"/>'
    return f'<path d="M{-a} {a*.2} Q{-a/2} {-a*.7} 0 0 T{a} {-a*.2} V{a*.2} Q{a/2} {a*.9} 0 {a*.2} T{-a} {a*.6}Z" fill="{fill}"/>'
def sheet(name,cols,tint=False):
    rows=[('s',8),('m',14),('l',22)];shapes=['strip','square','tri','ribbon'];cs=48
    body='';frames={}
    for ri,(sz,L) in enumerate(rows):
        for ci,sh in enumerate(shapes):
            c=cols[(ri+ci)%len(cols)];x=ci*cs+cs/2;y=ri*cs+cs/2
            rot=(ci*23+ri*11)%60-30
            body+=f'<g transform="translate({x} {y}) rotate({rot})">{piece(sh,L,c,"#000" if not tint else "#000")}</g>'
            frames[f'{sh}_{sz}']=[ci*cs,ri*cs,cs,cs]
    open(O+name+'.svg','w').write(svg(cs*4,cs*3,body));return frames
fr=sheet('confetti_default',[R,IV,'#FFFFFF'])
sheet('confetti_major_gold',[R,IV,GOLD,'#FFFFFF'])
sheet('confetti_white_tint',['#FFFFFF'],tint=True)
json.dump({'cell':48,'cols':['strip','square','tri','ribbon'],'rows':['s','m','l'],'longEdgePx':{'s':8,'m':14,'l':22},'frames':fr,'note':'default = red/ivory/white (Medium and Major). major_gold adds gold (Major only). white_tint is for the player shirt colour: multiply-tint in code. Rotation baked in is a start pose; rotate in code.'},open(O+'confetti.json','w'),indent=1)

# MAJOR v2: same shape as major_banner, gold rule moved down under the text zone (v1 rule crossed the sub line at 390 px)
major2=svg(560,200,f'<path d="M50 28 Q280 -22 510 28 L556 176 Q280 124 4 176 Z" fill="{DR}"/><path d="M50 28 Q280 -22 510 28 L514 44 Q280 -4 46 44 Z" fill="{R}"/><path d="M34 166 Q280 116 526 166" fill="none" stroke="{GOLD}" stroke-width="3"/><path d="M4 176 Q280 124 556 176 L556 190 Q280 138 4 190 Z" fill="{CH}" opacity=".5"/>')
w('major_banner_v2',major2)

# plain major (routine promotion): ivory rule, gold held back for championship/trophy/nine-dart
w('major_banner_v2_plain',major2.replace(GOLD,IV).replace('stroke-width="3"','stroke-width="2" opacity=".5"'))
