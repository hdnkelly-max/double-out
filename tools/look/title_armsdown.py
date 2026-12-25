#!/usr/bin/env python3
"""Stopgap until the cast's new hands are rendered (critic, 25 Dec: the dart hand reads as a stump). Works on the title renders only: the raised arm and dart come off, the free arm from the same
picture is mirrored into its place with the lit side's own skin tone, and the four mates are put together again from the four single figures. usage: title_armsdown.py <in dir> <out dir>"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
I,O=sys.argv[1:3]; WHO='hayden tdavid tlee tgene taroha tmatt tpriya ttane tgraham'.split()
def cols(a): c=np.where(a>128)[0]; return (c.min(),c.max()) if len(c) else None
def lum(c): return c@np.array([.3,.59,.11])
def fix(who):
    im=np.asarray(Image.open(f'{I}/hero_{who}.png').convert('RGBA')).astype('float32'); rm=np.asarray(Image.open(f'{I}/rim_{who}.png').convert('RGBA').resize((im.shape[1],im.shape[0]),3)).astype('float32'); H,W=im.shape[:2]; al=im[...,3]
    # belt centre from the legs (no arms there), head centre from the forehead rows (no hand there)
    legs=[cols(al[y]) for y in range(int(H*.74),int(H*.86),6)]; cb=np.mean([sum(c)/2 for c in legs]); top=np.where((al>128).any(1))[0][0]
    head=[cols(al[y]) for y in range(top+int(H*.05),top+int(H*.12),4)]; ch=np.mean([sum(c)/2 for c in head]); 
    # the neck: narrowest run through the head centre between mouth and shoulders, dart ignored by measuring the free side only
    right=np.array([ (lambda r: r[0] if len(r) else W-int(ch))(np.where(al[y,int(ch):]<128)[0]) for y in range(H)]); a,b=top+int(H*.20),top+int(H*.40); yn=a+int(np.argmin(right[a:b]))+int(H*.012); 
    hemw=np.median([cols(al[y])[1]-cb for y in range(int(H*.70),int(H*.73),4)]); out=im.copy(); ro=rm.copy(); xs=np.arange(W)
    def flip(src,y,c): q=np.clip(2*c-xs,0,W-1); q0=np.floor(q).astype(int); f=(q-q0)[:,None]; q1=np.minimum(q0+1,W-1); return src[y,q0]*(1-f)+src[y,q1]*f
    isred=lambda px:(px[...,0]>58)&(px[...,0]>3.1*px[...,1])&(px[...,0]>3.1*px[...,2])      # the flight and nothing else: warm skin never gets this red
    rd=isred(im)&(al>90); z=np.zeros_like(rd); z[top+int(H*.10):yn+int(H*.09),:int(ch-W*.075)]=True; rd&=z      # one flight: the biggest red patch on the raised side, never a lip or an ear
    k=3; q=rd[::k,::k]; dens=np.asarray(Image.fromarray((q*255).astype('uint8')).filter(ImageFilter.BoxBlur(11))).astype(float); py,px=np.unravel_index(dens.argmax(),dens.shape); fm=np.zeros_like(rd); cx_,cy_=int(px)*k,int(py)*k; fm[max(0,cy_-int(H*.055)):cy_+int(H*.055),max(0,cx_-int(W*.15)):cx_+int(W*.15)]=True; rd&=fm
    rd=np.asarray(Image.fromarray((rd*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(13)))>0
    y0=top+int(H*.10); LX=np.full(H,-1.); hit=np.zeros(H,bool)
    for y in range(y0,yn):      # his own outline on the raised side: walk out from the middle of the face to the first gap, or to the flight
        x=int(ch)
        while x>16 and not rd[y,x]:
            if al[y,x]<=60 and (y>top+H*.215 or not (al[y,x-16:x]>60).any()): break      # a notch behind the ear is not the end of him
            x-=1
        LX[y]=x+1; hit[y]=rd[y,x]
    good=[y for y in range(y0,yn) if not hit[y]]; mir=np.array([ch-right[y] for y in range(H)])
    if good:
        d_=np.interp(np.arange(H),good,[LX[y]-mir[y] for y in good]); LL=np.where(hit,np.minimum(LX,mir+d_),LX)
    else: LL=LX
    for y in range(H):
        if y<y0: continue
        c=ch if y<yn else ch+(cb-ch)*min(1,(y-yn)/(H*.10))
        if y<yn:
            L=LL[y]; m=np.clip((L-xs)/2+.5,0,1); out[y,:,3]*=1-m; ro[y,:,3]*=1-m
            if hit[y]:      # the flight lay over his jaw: carry the skin beside it out to the outline
                a,b=int(max(0,L)),int(LX[y])+2; k_=min(W-1,b+4); 
                if b>a: src=im[max(y0,y-2):y+3,b:b+14,:].mean((0,1)); n=np.linspace(.62,1,b-a)[:,None]; out[y,a:b,:3]=src[:3]*n; out[y,a:b,3]=255*np.clip((np.arange(a,b)-L)/2+.5,0,1); ro[y,a:b]=[0,0,0,255]
        else:           # neck, collar, placket and legs stay as rendered; outside the collar on the raised side is the free side mirrored, down to the belt
            F=flip(im,y,c); R=flip(rm,y,c)[:,[1,0,2,3]]; dn=1-np.clip((y-H*.715)/(H*.02),0,1); sx=c-hemw*.50; w=(np.clip((sx-xs)/22+.5,0,1)*dn)[:,None]; r_=rd[y]&(xs<c)
            q=im[y].copy(); q[r_]=F[r_]; q2=rm[y].copy(); q2[r_]=R[r_]; out[y]=q*(1-w)+F*w; ro[y]=q2*(1-w)+R*w
    # nothing may float: keep only what is joined to the body
    k=4; m=Image.fromarray(((out[...,3]>90)*255).astype('uint8')).resize((W//k,H//k),0); ImageDraw.floodfill(m,(int(cb/k),int(H*.55/k)),128); keep=Image.fromarray(((np.asarray(m)==128)*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).resize((W,H),2); kp=np.asarray(keep).astype('float32')/255; out[...,3]*=np.minimum(1,kp*1.6); ro[...,3]*=np.minimum(1,kp*1.6)
    # the mirrored skin takes the lit side's tone: match it to the cheek on the key side
    fy=slice(top+int(H*.13),top+int(H*.19)); fx=slice(int(ch-W*.10),int(ch-W*.03)); ck=np.median(im[fy,fx,:3].reshape(-1,3),0)
    hsv=out[...,:3]; mx=hsv.max(-1); mn=hsv.min(-1); skin=(mx>48)&((mx-mn)/(mx+1)>.24)&(hsv[...,0]>hsv[...,2]*1.22)&(out[...,3]>40); Y,X=np.indices(skin.shape); hang=skin&(Y>yn+H*.06)&(Y<H*.72)&(X<cb-W*.10)
    # arms only: the shirt colour of these five players can be skin-like, so stay outside the torso (the shirt hem's half width)
    hem=np.median([cols(al[y])[1]-cb for y in range(int(H*.70),int(H*.73),4)]); hang&=X<cb-hem*.86
    if hang.sum()>400:
        s=np.median(out[hang][:,:3],0); g=np.clip(ck*.80/np.maximum(s,1),.6,1.9); M=np.asarray(Image.fromarray((hang*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3))).astype('float32')[...,None]/255; x=out[...,:3]*g; x=255*(1-np.exp(-x/255*1.25))/(1-np.exp(-1.25)); out[...,:3]=out[...,:3]*(1-M)+x*M
    A=Image.fromarray(np.clip(out,0,255).astype('uint8')); B=Image.fromarray(np.clip(ro,0,255).astype('uint8')); A.save(f'{O}/hero_{who}.png'); B.resize((512,640),3).save(f'{O}/rim_{who}.png'); return A,B
P={w:fix(w) for w in WHO}
HF=(1.20,1.95,-.05,-.06); GF=(2.6,1.98,-.05,.02); GH=1100; s=GH/(GF[1]-GF[2]); GW=round(GF[0]*s); CX,CZ,D=.36,1.0,2.7; g=Image.new('RGBA',(GW,GH)); r=Image.new('RGBA',(GW,GH))
for w,x,y in(('tdavid',-.86,.44),('tlee',.82,.38),('tgene',.34,.12),('hayden',-.24,0)):
    k=D/(D+y); L=HF[3]-HF[0]/2+x; T=HF[1]; X=CX+(L-CX)*k; Z=CZ+(T-CZ)*k; wd,hg=round(HF[0]*k*s),round((HF[1]-HF[2])*k*s); at=(round((X-(GF[3]-GF[0]/2))*s),round((GF[1]-Z)*s))
    for tgt,src in((g,P[w][0]),(r,P[w][1])): q=Image.new('RGBA',tgt.size); q.paste(src.resize((wd,hg),3),at); tgt.alpha_composite(q)
g.save(f'{O}/group.png'); r.save(f'{O}/grim.png')
