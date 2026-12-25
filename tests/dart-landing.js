// Dart landing, deterministic grid. node tests/dart-landing.js [dir]  -> PASS / FAIL
// For >= 100 forced throws over every bed type (single in/out, treble, double, bull, 25, wire cases 0.2 mm either side of every wedge
// border and of the ring borders on the 20/1/5 area, misses) it checks, against an INDEPENDENT dartboard oracle (not the game's scoreAt):
//  1. the scored bed (game scoreAt at the throw point) equals the bed the oracle gives for the throw point;
//  2. the VISIBLE tip of the stuck dart, projected to board mm, is inside that bed (same oracle) and within 0.05 mm of the throw point;
//  3. the bed-flash mesh (when one is drawn) geometrically contains the visible tip; no flash for a miss;
//  4. no snap: the stuck pose at the handoff equals the last airborne pose (<= 0.05 mm tip, <= 0.1 deg orientation);
//  5. no per-frame snap at the end of flight: the last step's shaft-direction speed (deg/ms) and tip speed (mm/ms) are <= 3x the median
//     of the second half of the flight (speeds, so a slow frame rate does not matter), and the last airborne tip is on the board point.
// TIME IS VIRTUAL: performance.now and requestAnimationFrame are replaced by a fixed 16 ms clock that this test steps itself, and the GL draw calls are
// skipped (the checks read geometry, not pixels), so every real-length flight (380 ms, as in a match) yields 24 frames on any runner, fast or slow.
// Every throw must be continuity-checked (>= MINFR frames); the run FAILS if fewer than 90% of throws were (in practice any short one fails on its own).
// Thresholds are printed. Nothing is loosened to pass: a mismatch is reported and fails the run.
const {chromium}=require('playwright');(async()=>{const dir=process.argv[2]||require('path').resolve(__dirname,'..');
const TIP_MM=.05,POSE_DEG=.1,SPEED_X=3,MINFR=12,DT=16,FLY_MS=380;
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:390,height:844}});await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.addInitScript(()=>{const rn=performance.now.bind(performance);const C=window.__vc={on:false,t:0,q:[]};performance.now=()=>C.on?C.t:rn();
 for(const K of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(K)for(const m of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const o=K.prototype[m];if(o)K.prototype[m]=function(...a){return C.on?undefined:o.apply(this,a);};}
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>C.on?C.q.push(cb):raf(cb);});
await p.goto('file://'+dir+'/index.html');
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof beginMatch==='function'&&typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&V._qa.darts,null,{timeout:180000});
await p.evaluate(()=>{save.authSeen=true;save.name='Lee';save.lessonDone=true;$('login').hidden=true;newCareer();save.tcIntro=1;save.tcWelcomed=1;document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());V.walkOn=()=>{};
 beginMatch({mode:'career',tier:1,p0:'Lee',oppKey:'deano',oppName:'Deano',oppAvg:60,legs:3,start:501});window.__clear=V.clearDarts;});
for(let i=0;i<20;i++){await p.evaluate(()=>{try{if(window.TOPS_S4INTRO&&TOPS_S4INTRO.active())TOPS_S4INTRO.close('qa');}catch(e){}document.querySelectorAll('#s4Intro').forEach(e=>e.remove());});await p.waitForTimeout(300);}
await p.waitForTimeout(2500);
await p.evaluate(async()=>{const C=window.__vc;C.t=performance.now();C.on=true;
 window.__vstep=async(cond,max,dt)=>{let i=0;for(;i<max&&!cond();i++){C.t+=dt;const q=C.q;C.q=[];for(const cb of q)cb(C.t);await Promise.resolve();}return i;};
 await new Promise(r=>{const w=()=>C.q.length?r():setTimeout(w,5);w();});});
// hooks: capture the airborne dart (added to the Scene while a throw is active), its per-step pose, and any bed-flash mesh
await p.evaluate(()=>{const R=window.__rec={on:false,dart:null,steps:[],flash:null,t0:0,dur:0};
 const add=THREE.Object3D.prototype.add;THREE.Object3D.prototype.add=function(...c){if(R.on)for(const o of c){if(this.type==='Scene'&&!R.dart&&o.isObject3D)R.dart=o;if(o.material&&o.material.blending===THREE.AdditiveBlending&&o.geometry&&o.geometry.parameters)R.flash={type:o.geometry.type,par:Object.assign({},o.geometry.parameters)};}return add.apply(this,c);};
 const rz=THREE.Object3D.prototype.rotateZ;THREE.Object3D.prototype.rotateZ=function(a){const r=rz.call(this,a);if(R.on&&this===R.dart){const st={t:Math.min(performance.now(),R.t0+R.dur),q:this.quaternion.clone()};R.steps.push(st);queueMicrotask(()=>{const tz=this.userData.tipZ||-.07;const tp=new THREE.Vector3(0,0,tz).applyQuaternion(st.q).add(this.position);st.tip=[tp.x*1000,(1.73-tp.y)*1000];st.ax=new THREE.Vector3(0,0,-1).applyQuaternion(st.q).toArray();});}return r;};});
// independent oracle
const ORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const oracle=(x,y)=>{const r=Math.hypot(x,y);if(r<=6.35)return 'BULL';if(r<=15.9)return '25';if(r>170)return 'MISS';let a=Math.atan2(-y,x)*180/Math.PI;let k=Math.round((90-a)/18);k=((k%20)+20)%20;const n=ORD[k];const m=(r>=99&&r<=107)?'T':(r>=162)?'D':'S';return m+n;};
const pol=(r,deg)=>{const t=deg*Math.PI/180;return [r*Math.cos(t),-r*Math.sin(t)];};
const grid=[];
for(let i=0;i<20;i++){const c=90-i*18;grid.push(['T'+ORD[i]+' ctr',...pol(103,c)],['D'+ORD[i]+' ctr',...pol(166,c)],['S'+ORD[i]+' out',...pol(135,c)]);}
for(const i of [0,1,19])grid.push(['S'+ORD[i]+' in',...pol(60,90-i*18)]);
for(let i=0;i<20;i++){const bd=90-i*18-9;for(const sd of [-1,1]){const r=135;grid.push(['wire '+ORD[i]+'|'+ORD[(i+1)%20]+' '+(sd<0?'-':'+'),...pol(r,bd+sd*(.2/r)*180/Math.PI)]);}}
for(const i of [0,1,19])for(const rr of [6.35,15.9,99,107,162,170])for(const sd of [-.2,.2])grid.push(['ring '+ORD[i]+' r'+rr+(sd<0?'-':'+'),...pol(rr+sd,90-i*18)]);
grid.push(['bull ctr',0,0],['25 ring',0,-11],['miss',0,-195]);
const FEEL=await p.evaluate(()=>!!window.TOPS_FEEL);
const slow=[['slow D20',...pol(166,90)],['slow T20',...pol(103,90)],['slow bull',0,0]];
const fails=[],res=[];let n=0,skipped=0,checked=0;const quick=process.argv[3]==='quick';
async function run(lab,x,y,dur){
 const r=await p.evaluate(([x,y,dur,DT])=>new Promise(res=>{S.boNext=false;S.aiBo=false;const R=window.__rec;R.dart=null;R.steps=[];R.flash=null;R.t0=performance.now();R.dur=dur;R.on=true;let fin=false;
  V.fly(V.handWorld(),x,y,0,dur,.05,()=>{fin=true;const st=V.stuck[V.stuck.length-1];const dd=st.children[0];st.updateWorldMatrix(true,true);const q=new THREE.Quaternion();dd.getWorldQuaternion(q);const tz=dd.userData.tipZ||-.07;const tip=new THREE.Vector3(0,0,tz).applyMatrix4(dd.matrixWorld);
   const sc=scoreAt(x,y);const flash=R.flash;R.on=false;
   setTimeout(()=>{const last=R.steps[R.steps.length-1];const out={tipMm:[tip.x*1000,(1.73-tip.y)*1000],scored:sc&&sc.label,scoredN:sc&&sc.n,scoredM:sc&&sc.m,flash,steps:R.steps.map(s=>({t:s.t,tip:s.tip,ax:s.ax})),lastQ:last?last.q.toArray():null,stuckQ:q.toArray()};try{window.__clear();}catch(e){}res(out);},30);});
  window.__vstep(()=>fin,Math.ceil(dur/DT)+20,DT).then(()=>{if(!fin){R.on=false;res({err:'flight did not land in '+Math.ceil(dur/DT)+20+' virtual frames'});}});}),[x,y,dur,DT]);
 n++;
 if(r.err){fails.push(lab+': '+r.err);return;}
 const orc=oracle(x,y);
 // oracle label forms: S/D/T+n, BULL, 25, MISS. Game label forms are read through n,m: compare structurally
 let gm=r.scored==='BULL'?'BULL':r.scored==='25'?'25':(!r.scored||r.scored==='MISS')?'MISS':(r.scoredM===3?'T':r.scoredM===2?'D':'S')+r.scoredN;
 if(gm!==orc)fails.push(lab+': game scored '+gm+' but the board geometry says '+orc+' at ('+x.toFixed(2)+','+y.toFixed(2)+')');
 const ex=Math.hypot(r.tipMm[0]-x,r.tipMm[1]-y);if(!(ex<=TIP_MM))fails.push(lab+': visible tip '+ex.toFixed(3)+' mm from the throw point');
 const orcTip=oracle(r.tipMm[0],r.tipMm[1]);if(orcTip!==orc)fails.push(lab+': visible tip is in '+orcTip+', scored bed is '+orc);
 // flash contains the visible tip
 const f=r.flash;
 if(orc==='MISS'){if(f)fails.push(lab+': a miss drew a bed flash');}
 else if(!f)fails.push(lab+': no bed flash');
 else{const dx=r.tipMm[0]/1000,dy=-(r.tipMm[1]-0)/1000;/* board centre is y=0 mm */const rr=Math.hypot(dx,dy);let ok;
  if(f.type==='CircleGeometry')ok=rr<=f.par.radius+1e-9;
  else{const p0=f.par;let a=Math.atan2(dy,dx);let d=a-p0.thetaStart;d=((d%(2*Math.PI))+2*Math.PI)%(2*Math.PI);ok=rr>=p0.innerRadius-1e-9&&rr<=p0.outerRadius+1e-9&&(p0.thetaLength>=6.28||d<=p0.thetaLength+1e-9||d>=2*Math.PI-1e-9);}
  if(!ok)fails.push(lab+': visible tip is outside the flashed bed ('+f.type+' '+JSON.stringify(f.par)+')');}
 // handoff and per-frame continuity
 const st=r.steps;
 if(st.length<2||st.some(s=>!s.tip))fails.push(lab+': only '+st.length+' airborne steps recorded');
 else{const lt=st[st.length-1];
  const eT=Math.hypot(lt.tip[0]-x,lt.tip[1]-y);if(!(eT<=TIP_MM))fails.push(lab+': last airborne tip is '+eT.toFixed(3)+' mm from the board point');
  const hT=Math.hypot(lt.tip[0]-r.tipMm[0],lt.tip[1]-r.tipMm[1]);if(!(hT<=TIP_MM))fails.push(lab+': tip jumps '+hT.toFixed(3)+' mm at the handoff to the stuck dart');
  const dot=Math.abs(r.lastQ[0]*r.stuckQ[0]+r.lastQ[1]*r.stuckQ[1]+r.lastQ[2]*r.stuckQ[2]+r.lastQ[3]*r.stuckQ[3]);const deg=2*Math.acos(Math.min(1,dot))*180/Math.PI;if(!(deg<=POSE_DEG))fails.push(lab+': pose turns '+deg.toFixed(3)+' deg at the handoff');
  const sp=[];for(let i=1;i<st.length;i++){const dt=Math.max(.5,st[i].t-st[i-1].t);const a=st[i-1].ax,c=st[i].ax;const dd=Math.acos(Math.max(-1,Math.min(1,a[0]*c[0]+a[1]*c[1]+a[2]*c[2])))*180/Math.PI;sp.push({ang:dd/dt,mm:Math.hypot(st[i].tip[0]-st[i-1].tip[0],st[i].tip[1]-st[i-1].tip[1])/dt});}
  if(st.length<MINFR){skipped++;fails.push(lab+': only '+st.length+' frames, continuity not checkable (need '+MINFR+')');res.push({lab,steps:st.length,handoffMm:+hT.toFixed(4),handoffDeg:+deg.toFixed(4),lastAng:0,lastMm:0});return;}
  const half=sp.slice(Math.floor(sp.length/2),-1);const med=a=>{const s=[...a].sort((u,v)=>u-v);return s[Math.floor(s.length/2)]||0;};
  const lastS=sp[sp.length-1];const mA=med(half.map(s=>s.ang)),mM=med(half.map(s=>s.mm));
  // a step of 0 on one side is fine; flag only a last step that is much faster than the flight just before it
  checked++;
  if(half.length>=2){if(lastS.ang>SPEED_X*Math.max(mA,1e-4)+.02)fails.push(lab+': shaft direction snaps at the end: '+lastS.ang.toFixed(4)+' deg/ms vs median '+mA.toFixed(4));
   /* look 30feel: slow motion runs back up to real speed over the last 240 ms, a ramp up to 8 x the hang, not a jump */if(lastS.mm>(/^slow/.test(lab)&&FEEL?9:SPEED_X)*Math.max(mM,1e-4)+.02)fails.push(lab+': tip speed jumps at the end: '+lastS.mm.toFixed(4)+' mm/ms vs median '+mM.toFixed(4));}
  const pre=sp.slice(0,-1);res.push({lab,steps:st.length,lastAng:+lastS.ang.toFixed(4),medAng:+mA.toFixed(4),lastMm:+lastS.mm.toFixed(4),medMm:+mM.toFixed(4),ratioAng:+(lastS.ang/Math.max(mA,1e-4)).toFixed(3),ratioMm:+(lastS.mm/Math.max(mM,1e-4)).toFixed(3),maxFrameMm:+(Math.max(...sp.map(s=>s.mm))*DT).toFixed(4),maxFrameDeg:+(Math.max(...sp.map(s=>s.ang))*DT).toFixed(4),handoffMm:+hT.toFixed(4),handoffDeg:+deg.toFixed(4)});}
}
/* real match flight length (380 ms) on a virtual 16 ms clock: 24 frames per throw on any runner */
for(const [i,[l,x,y]] of grid.entries()){if(quick&&i%4)continue;await run(l,x,y,FLY_MS);}
for(const [l,x,y] of slow)await run(l,x,y,2400);
/* IRREGULAR CLOCK: mixed 16/33/50/100 ms frames, a 500 ms stall before landing, a 2000 ms background pause. done() fires once, every value stays finite,
   the handoff to the stuck dart is still 0 mm / 0 deg, and the bed flash count returns to 0 (after expiry, and at once after clearDarts). */
const irr=[['mixed',[16,33,50,100,16,16,33,50,100,16,33,50,100,16,33,50,100,16,33,50,100,16,33,50,100],166,90,0],['stall500',[16,16,33,16,50,500],103,90,0],['pause2000',[16,33,2000],0,0,0],['stall+teardown',[16,33,50,500],166,90,1]];
for(const [lab,seq,rr,ang,td] of irr){
 const x=rr?pol(rr,ang)[0]:0,y=rr?pol(rr,ang)[1]:0;
 const r=await p.evaluate(([x,y,seq,td])=>new Promise(res=>{const C=window.__vc,R=window.__rec;S.boNext=false;S.aiBo=false;R.dart=null;R.steps=[];R.flash=null;R.t0=performance.now();R.dur=380;R.on=true;
  let dn=0,out={doneCount:0,peak:0};
  V.fly(V.handWorld(),x,y,0,380,.05,()=>{dn++;if(dn>1)return;const st=V.stuck[V.stuck.length-1];const dd=st.children[0];st.updateWorldMatrix(true,true);const q=new THREE.Quaternion();dd.getWorldQuaternion(q);const tip=new THREE.Vector3(0,0,dd.userData.tipZ||-.07).applyMatrix4(dd.matrixWorld);R.on=false;out.stuckQ=q.toArray();out.tip=[tip.x*1000,(1.73-tip.y)*1000];out.afterDone=V._qa.darts().beds;});
  (async()=>{let i=0;const step=async dt=>{C.t+=dt;const q=C.q;C.q=[];for(const cb of q)cb(C.t);await Promise.resolve();out.peak=Math.max(out.peak,V._qa.darts().beds);};
   for(;i<seq.length&&!dn;i++)await step(seq[i]);for(let j=0;j<40&&!dn;j++)await step(16);
   await new Promise(r=>setTimeout(r,30));
   if(td){out.tdBefore=V._qa.darts().beds;V.clearDarts();out.tdAfter=V._qa.darts().beds;}
   else{for(let j=0;j<80;j++)await step(16);out.endBeds=V._qa.darts().beds;V.clearDarts();}
   out.doneCount=dn;out.steps=R.steps.map(s=>({tip:s.tip,q:s.q.toArray()}));out.lastQ=R.steps.length?R.steps[R.steps.length-1].q.toArray():null;res(out);})();}),[x,y,seq,td]);
 const fin=v=>Array.isArray(v)?v.every(fin):Number.isFinite(v);
 if(r.doneCount!==1)fails.push('irregular '+lab+': done() fired '+r.doneCount+' times');
 if(!r.stuckQ||!fin(r.stuckQ)||!fin(r.tip))fails.push('irregular '+lab+': non-finite stuck pose');
 else{if(!r.steps.length||!r.steps.every(s=>s.tip&&fin(s.tip)&&fin(s.q)))fails.push('irregular '+lab+': non-finite airborne value');
  else{const lt=r.steps[r.steps.length-1];const hT=Math.hypot(lt.tip[0]-r.tip[0],lt.tip[1]-r.tip[1]);const dot=Math.abs(r.lastQ[0]*r.stuckQ[0]+r.lastQ[1]*r.stuckQ[1]+r.lastQ[2]*r.stuckQ[2]+r.lastQ[3]*r.stuckQ[3]);const dg=2*Math.acos(Math.min(1,dot))*180/Math.PI;
   if(!(hT<=TIP_MM))fails.push('irregular '+lab+': handoff tip snap '+hT.toFixed(3)+' mm');if(!(dg<=POSE_DEG))fails.push('irregular '+lab+': handoff pose snap '+dg.toFixed(3)+' deg');
   if(!(Math.hypot(r.tip[0]-x,r.tip[1]-y)<=TIP_MM))fails.push('irregular '+lab+': stuck tip off the board point');}}
 if(r.peak<1)fails.push('irregular '+lab+': no bed flash drawn');
 if(td){if(r.tdAfter!==0)fails.push('irregular '+lab+': '+r.tdAfter+' bed flashes left after clearDarts');}
 else if(r.endBeds!==0)fails.push('irregular '+lab+': '+r.endBeds+' bed flashes left after expiry');
 console.log('irregular',lab,JSON.stringify({done:r.doneCount,peakBeds:r.peak,endBeds:r.endBeds,tdAfter:r.tdAfter}));
}
if(n&&checked/n<.9)fails.push('only '+checked+' of '+n+' throws were continuity-checked (need >= 90%)');
if(pe.length)fails.push('page errors: '+pe.slice(0,2).join(' | '));
const mx=k=>Math.max(...res.filter(r=>r[k]!==undefined).map(r=>r[k]));
{const bad=await p.evaluate(()=>window.TOPS_BADHAND||null).catch(()=>null);/* the landing is right either way, but a hand that reads as no number is a fault of the figure's pose: said here, and a failure */if(bad)fails.push('a hand position was not a number: '+bad);}
console.log('dart-landing',fails.length?'FAIL':'PASS','throws:',n,'continuity-checked:',checked+'/'+n,'unchecked(<'+MINFR+' frames):',skipped,'thresholds:',JSON.stringify({tipMm:TIP_MM,poseDeg:POSE_DEG,endSpeedX:SPEED_X,minFrames:MINFR,dtMs:DT,flightMs:FLY_MS}),'worst:',JSON.stringify({handoffMm:mx('handoffMm'),handoffDeg:mx('handoffDeg'),lastAng:mx('lastAng'),lastMm:mx('lastMm'),ratioAng:mx('ratioAng'),ratioMm:mx('ratioMm'),maxFrameMm:mx('maxFrameMm'),maxFrameDeg:mx('maxFrameDeg'),minSteps:Math.min(...res.map(r=>r.steps))}));
if(fails.length){const cat={};fails.forEach(f=>{const k=f.replace(/^[^:]*: /,'').replace(/[-0-9.]+/g,'#').slice(0,60);(cat[k]=cat[k]||[]).push(f);});for(const k in cat)console.log(cat[k].length+' x '+k+'  e.g. '+cat[k][0]);}
await b.close();process.exit(fails.length?1:0);})()
