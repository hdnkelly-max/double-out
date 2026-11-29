/* TOPS_LIFT2H (Director doc 100): two-hand overhead trophy lift for any v3/S3 figure and any TOPS_TROPHY.
   Both fists clamp the two ends of the trophy plinth; the trophy sits centred above the head with a visible gap above the hair.
   Vinyl heads are taller than the arms are long (shoulder 1.05 m, arm 0.37 m, head top 1.62 m), so for THIS POSE ONLY the
   forearm and hand bones are pushed out along the arm (armK): the smallest k that clears head + hair is chosen per figure.
   Needs: THREE as T, TOPS_V3CARDPOSE, TOPS_TROPHY, the figure's userData.B bones. Call after the figure is built and added.
   Returns {trophy, k, clear}. Undo the stretch with res.reset() before re-using the figure in any other pose. */
window.TOPS_LIFT2H=function(T,f,trophyId,o){o=o||{};const CP=window.TOPS_V3CARDPOSE,B=f.userData.B;
  const spec=TOPS_TROPHY.spec(trophyId)||{h:.3};const KS=Math.min(2.1,Math.max(1.3,.58/spec.h));
  const tr=TOPS_TROPHY.build(T,trophyId,{name:o.plate||'PLAYER'});tr.scale.setScalar(KS);
  const half=(o.half!=null?o.half:(TOPS_LIFT2H.HALF[trophyId]||.1))*KS, want=2*(half+.022);   // fist centres just outside the plinth ends
  const hairPad=(TOPS_LIFT2H.HAIR[o.hair]!=null?TOPS_LIFT2H.HAIR[o.hair]:.03)+.07;              // ChatGPT r1: a visible strip of air above the hair
  const gripY=.035*spec.h*KS;                                                                     // fists on the plinth, 3.5% up the trophy
  const w=n=>B[n].getWorldPosition(new T.Vector3()),gr=s=>w(s+'Hand').lerp(w(s+'HandMiddle1'),.7);
  const ORIG={};['Right','Left'].forEach(sd=>{ORIG[sd+'F']=B[sd+'ForeArm'].position.clone();ORIG[sd+'H']=B[sd+'Hand'].position.clone();});
  const setK=k=>{['Right','Left'].forEach(sd=>{B[sd+'ForeArm'].position.copy(ORIG[sd+'F']).multiplyScalar(k);B[sd+'Hand'].position.copy(ORIG[sd+'H']).multiplyScalar(k);});f.updateMatrixWorld(true);};
  const base=TOPS_LIFT2H.POSE,s3v2=f.userData.s3v2;
  const mk=(fu,a,b,el)=>{const P=JSON.parse(JSON.stringify(base));if(o.face)P.face=o.face;P.R.u=[fu,a,el];P.L.u=[fu,-a,el];P.R.f=[.1,-b,1];P.L.f=[.1,b,1];P.R.h=[.1,-b*1.4,1];P.L.h=[.1,b*1.4,1];return P;};
  const apply=P=>{CP.table.s4lift2h={pose:P};f.userData.s3v2=false;CP.apply(f,'s4lift2h');f.userData.s3v2=s3v2;f.updateMatrixWorld(true);};
  const zT=w('HeadTop_End').z-.15;   // hands come forward of the face plane (camera looks along -z), so the arms show beside the face
  let best,kUsed=1;
  for(const k of [1.6,1.75,1.9,2.05,2.2,2.35,2.5,2.65]){setK(k);best=null;
    for(const fu of [.6,.8,1,1.3])for(const el of [1,1.6,2.4,3.5])for(const a of [0,.1,.2,.3,.4])for(const b of [0,.15,.3,.4,.5,.6]){apply(mk(fu,a,b,el));
      const R=gr('Right'),L=gr('Left'),sep=R.distanceTo(L),y=Math.min(R.y,L.y),z=R.clone().lerp(L,.5).z;
      const sc=-Math.abs(sep-want)*6+y-Math.abs(R.y-L.y)*3-Math.max(0,z-zT)*8;if(!best||sc>best.sc)best={sc,fu,a,b,el,sep};}
    apply(mk(best.fu,best.a,best.b,best.el));kUsed=k;const m=gr('Right').lerp(gr('Left'),.5);
    if(m.y-gripY-w('HeadTop_End').y>=hairPad&&Math.abs(best.sep-want)<.03)break;}
  const m=gr('Right').lerp(gr('Left'),.5);tr.rotation.set(0,Math.PI,0);tr.position.copy(m).add(new T.Vector3(0,-gripY,0));
  return {trophy:tr,k:kUsed,clear:+(m.y-gripY-w('HeadTop_End').y).toFixed(3),pose:mk(best.fu,best.a,best.b,best.el),reset:()=>setK(1)};};
TOPS_LIFT2H.HAIR={quiff:.06,spiky:.09,mohawk:.09,swept:.04,short:.03,curly:.05,buzz:.015,bald:.01,horseshoe:.01};
TOPS_LIFT2H.HALF={"kauri_league": 0.108, "kauri_cup": 0.088, "rsa_shield": 0.128, "interclub": 0.092, "waitakere_open": 0.083, "opens": 0.089, "opens_akl": 0.107, "dpnz": 0.102, "dpnz_oom": 0.103, "tt_shield": 0.154, "tour_card": 0.118, "players_champ": 0.098, "sid_waddell": 0.167};
TOPS_LIFT2H.POSE={"clip": "breathe", "at": 0.3, "spine": [-5, 0, 0], "head": [10, 0, 0], "R": {"u": [0.3, 0.5, 0.8], "f": [0.25, 0.3, 0.92], "h": [0.25, 0.3, 0.92], "c": "fist"}, "L": {"u": [0.2, -0.75, 0.4], "f": [0.25, -0.15, 0.95], "h": [0.2, 0, 0.95], "c": "fist"}, "dart": {"g": "none"}, "face": {"mouth": "shout", "md": 1.5, "mw": 1, "sm": 0.8, "bU": 10}};
