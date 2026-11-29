// doc 92 builder prototype: the three changes made to the v3 rig (build of src 4.35) for the cast mock-up.
// 1) In v3FaceSheet(L,sk), after the brows are painted and before the mouth (search 'const M17='), insert:
/* S4 builder (doc 92): facial hair density, a speckled jaw band on the face sheet (front-facing, so it reads at card size) */
  {const SA=Fp.stubA;if(SA!=null&&SA>0&&(L.face==='stubble'||L.face==='full'||L.face==='goatee')){const bc=new T.Color(L.beardC||L.hairC||0x3a2010);const R=bc.r*255|0,G=bc.g*255|0,B=bc.b*255|0;
   const myy=H*0.728,cx=W/2,cy=myy+20;let sd=777;const rn=()=>{sd=(sd*1103515245+12345)>>>0;return sd/4294967296;};x.save();
   const N=Math.round(4200*Math.min(2,SA));for(let k=0;k<N;k++){const ang=Math.PI*(0.02+0.96*rn()),r=Math.sqrt(rn());const side=rn()<.5?-1:1,px=cx+side*(120+rn()*200)*(0.55+0.45*r),py=myy-150+rn()*230;
     const dm=Math.hypot((px-cx)/160,(py-(myy+18))/52),dn=Math.hypot((px-cx)/120,(py-(myy-110))/70);if(dm<1||dn<1)continue;const ox=Math.abs(px-cx);if(py<myy-60&&ox<200)continue;const edge=Math.min(1,(330-ox)/60)*Math.min(1,(py-(myy-160))/40);if(edge<=0)continue;const al=Math.min(.55,(.12+.18*Math.min(1.5,SA))*edge*(.5+rn()*.5));
     x.fillStyle=`rgba(${R},${G},${B},${al.toFixed(3)})`;x.fillRect(px,py,2+rn()*2,2+rn()*2);}
   x.restore();}}
  /* S4 builder (doc 92): age lines painted on the face sheet. Fp.age 0 none, 1 thirties, 2 forties-fifties, 3 veteran */
  {const AG=+(Fp.age||0);if(AG>0){const dk=new T.Color(sk!=null?sk:0xd9a07a).multiplyScalar(.5),col=`rgba(${dk.r*255|0},${dk.g*255|0},${dk.b*255|0},`,A=k=>col+(Math.min(1,k)).toFixed(3)+')';x.save();x.lineCap='round';
   const lw=6+AG*1.8+(AG>=3?3:0);
   ex.forEach((cx,i)=>{const s=i?1:-1;/* crow's feet: 2-3 short rays off the outer eye corner */const ox=cx+s*(E.rx*1.18),oy=ey+4;const n=AG>=2?3:2;const cfA=AG===1?.2:.26+.1*AG;for(let r=0;r<n;r++){const ang=(-.38+r*.36)*s;x.strokeStyle=A(cfA+(AG>=3?.12:0));x.lineWidth=lw*.8;x.beginPath();x.moveTo(ox,oy+r*10-8);x.quadraticCurveTo(ox+s*22,oy+r*12-10+ang*10,ox+s*(40+AG*6),oy+r*16-14+ang*30);x.stroke();}
     /* under-eye crease */if(AG>=2){x.strokeStyle=A(.18+.1*AG);x.lineWidth=lw;x.beginPath();x.moveTo(cx-s*E.rx*.55,ey+E.ry*1.25+12);x.quadraticCurveTo(cx+s*E.rx*.25,ey+E.ry*1.55+16,cx+s*E.rx*.95,ey+E.ry*1.1+8);x.stroke();}});
   /* nasolabial folds: nose wing to just outside the mouth corners */const myy=H*0.728;if(AG>=2)for(const s of[-1,1]){x.strokeStyle=A(.2+.11*AG+(AG>=3?.12:0));x.lineWidth=lw*1.25;x.beginPath();x.moveTo(W/2+s*86,myy-150);x.quadraticCurveTo(W/2+s*150,myy-80,W/2+s*(158+AG*4),myy+6+AG*6);x.stroke();}
   /* forehead lines from 2 up */if(AG>=2){for(let r=0;r<AG-0;r++){const yy=ey-232-r*30;x.strokeStyle=A(.16+.07*AG+(AG>=3?.1:0));x.lineWidth=lw*.9;x.beginPath();x.moveTo(W/2-150+r*14,yy+8);x.quadraticCurveTo(W/2,yy-10,W/2+150-r*14,yy+8);x.stroke();}}
   /* veteran: a frown pair between the brows */if(AG>=3){for(const s of[-1,1]){x.strokeStyle=A(.32);x.lineWidth=lw*.8;x.beginPath();x.moveTo(W/2+s*16,ey-150);x.lineTo(W/2+s*20,ey-108);x.stroke();}}
   x.restore();}}

// 2) v3Stubble67: per-face density and a clamp (was: Object.assign({a:0.5,...},TOPS_CAST67P.stubble) and a*=P.a*(...))
const P=Object.assign({a:0.5,edge:0.2,grain:0.35},window.TOPS_CAST67P&&window.TOPS_CAST67P.stubble,(L.v3face&&L.v3face.stubA!=null)?{a:L.v3face.stubA}:{});
a=Math.min(.92,a*P.a*(1-P.grain+P.grain*rn()));

// 3) v3SkinPaint: paint stubble for any face with a density set; full beard shell thickness scales with beardD
if(((V3H67()&&(L._cast||L._p70))||(L.v3face&&L.v3face.stubA!=null))&&(L.face==='stubble'||(L.face==='full'&&L.v3face&&L.v3face.stubA!=null)))v3Stubble67(x,W,H,L);
if(L.face==='full')grow(fullMask,.011*((L.v3face&&L.v3face.beardD)||1),beardM);

// Brows ride the existing r18 brow block: set v3face.b18 = {T,A,U,I,O,tp,C} from builder_presets.json brows.
// Inputs per face (merged into v3face like faceShape): age 0-3, b18, stubA, beardD.