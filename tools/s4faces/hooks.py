# dir-s4-faces: wire the doc 94 face kit + docs 99/102 recipes into the game's head builder (behind ?s4=1 via TOPS_FACEKIT)
import sys
f=sys.argv[1];s=open(f).read()
R=[
# the eye getters read the figure being drawn, not a global the lab set
('Fp=v3FaceOf(L),E=V3EYE;','Fp=v3FaceOf(L),E=(window.__FK=Fp,V3EYE);'),
('function v3Head(head,L,skin,hairM){const R=V3P.head.r,mesh=v2mesh,ell=v2ell,FP=v3FaceOf(L);','function v3Head(head,L,skin,hairM){const R=V3P.head.r,mesh=v2mesh,ell=v2ell,FP=v3FaceOf(L);window.__FK=FP;'),
('function v3EyeOnHead(s,FP){','function v3EyeOnHead(s,FP){if(FP)window.__FK=FP;'),
# registry lookup (s4 only: TOPS_FACEKIT is only set when ?s4=1 is on)
('function v3Cast(L,name){','/* dir-s4-faces (Director docs 99/102): the S4 face-kit recipe for this name, or null. TOPS_FACEKIT comes from tc/s4faces.js and only exists with ?s4=1 */\nfunction s4FK(n){const K=window.TOPS_FACEKIT;return (K&&n&&K.cast&&K.cast[n])||null;}\nfunction v3Cast(L,name){'),
('squint:.05},sig.v3face||{});','squint:.05},sig.v3face||{},(s4FK(name)||{}).facex||{});{const K=s4FK(name);if(K&&K.face&&!L.v3ex)L.v3ex=K.face;}/* dir-s4-faces: recipe on top of the signature; its rest expression is the face the blind test scored */'),
# looks: the cast recipe's look by name (not the player), the r5 pro look by pro key
("else if(!mine&&S3PROS_ON&&s3ProKey(name)){const P=S3PRO[s3ProKey(name)];","else if(!mine&&S3PROS_ON&&s3ProKey(name)){const P=(window.TOPS_FACEKIT&&TOPS_FACEKIT.pros&&TOPS_FACEKIT.pros[s3ProKey(name)])||S3PRO[s3ProKey(name)];"),
("const o=s3Norm((mine&&save.vlook)||look.s3||null);","const o=s3Norm((mine&&save.vlook)||look.s3||(!mine&&!(S3PROS_ON&&s3ProKey(name))&&(s4FK(name)||{}).look)||null);/* dir-s4-faces: an S4 cast name with no look of its own takes its recipe look (as the lab built it) */"),
# head scale after the head is built
("try{s3Dress(fig,B,L);}catch(e){console.warn('s3 dress',e);}","try{s3Dress(fig,B,L);}catch(e){console.warn('s3 dress',e);}try{const K=window.TOPS_FACEKIT&&(L.pro?TOPS_FACEKIT.prosHS&&TOPS_FACEKIT.prosHS[L.pro]:(s4FK(L._nm)||{}).headScale);if(K&&B.Head)B.Head.scale.set(K[0],K[1],K[0]);}catch(e){}/* dir-s4-faces: head width/height per recipe (the lab scaled the Head bone the same way) */"),
]
for a,b in R:
  c=s.count(a);assert c==1,(c,a[:70]);s=s.replace(a,b)
open(f,'w').write(s);print('ok',len(R))
