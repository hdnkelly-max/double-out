// Dart arc, stuck pose and bed flash. node tests/dart-arc.js [dir]  -> PASS / FAIL
// 1. A thrown dart arrives descending (point down, flights up): in the 2.4 s checkout flight the dart is rising early and its
//    last sampled frame is already nose-down (the old build kept rising to the board, then snapped down when it stuck).
// 2. Landing: the stuck dart's TIP is on the scored point (D20, T20, D6, bull, 20/1 wire hit, opponent throw) within 0.5 mm,
//    and its pitch is about -6 degrees (flights up, point down).
// 3. The scored bed flashes on landing (a bright additive mesh appears) and is gone within 1.5 s; a miss does not flash.
// 4. Bad flight inputs (zero duration) do not throw and still stick a dart.
// 5. No page errors.
const {chromium}=require('playwright');(async()=>{const dir=process.argv[2]||require('path').resolve(__dirname,'..');
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:390,height:844}});await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.goto('file://'+dir+'/index.html');
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof beginMatch==='function'&&typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&V._qa.darts,null,{timeout:180000});
await p.evaluate(()=>{save.authSeen=true;save.name='Lee';save.lessonDone=true;$('login').hidden=true;newCareer();save.tcIntro=1;save.tcWelcomed=1;document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());V.walkOn=()=>{};
 beginMatch({mode:'career',tier:1,p0:'Lee',oppKey:'deano',oppName:'Deano',oppAvg:60,legs:3,start:501});window.__keep=V.clearDarts;V.clearDarts=()=>{};});
for(let i=0;i<20;i++){await p.evaluate(()=>{try{if(window.TOPS_S4INTRO&&TOPS_S4INTRO.active())TOPS_S4INTRO.close('qa');}catch(e){}document.querySelectorAll('#s4Intro').forEach(e=>e.remove());});await p.waitForTimeout(300);}
await p.waitForTimeout(2500);
const fails=[];
const cases=[['D20',0,-165,400,0],['T20',-3,-103,400,0],['D6',165,0,400,0],['bull',0,0,400,0],['20/1 wire',9,-120,400,0],['opp D16',-100,130,400,1],['checkout D20',0,-165,2400,0],['miss',0,-195,400,0]];
const res={};
for(const [lab,x,y,dur,who] of cases){
 const r=await p.evaluate(([x,y,dur,who])=>new Promise(res=>{const samples=[];let flashSeen=0,done=false;const from=who?V.oppHandWorld():V.handWorld();
  V.fly(from,x,y,who,dur,.05,()=>{done=true;const st=V.stuck[V.stuck.length-1];const dd=st.children[0];dd.updateWorldMatrix(true,false);const q=new THREE.Quaternion();dd.getWorldQuaternion(q);const tip=new THREE.Vector3(0,0,dd.userData.tipZ||-.07).applyMatrix4(dd.matrixWorld);const v=new THREE.Vector3(0,0,-1).applyQuaternion(q);
   setTimeout(()=>{const f1=V._qa.darts().beds;setTimeout(()=>{res({samples,tipMm:[tip.x*1000,(1.73-tip.y)*1000],pitch:Math.asin(v.y)*180/Math.PI,flashSoon:f1,flashGone:V._qa.darts().beds===0});},1500);},120);});
  const tick=()=>{const d=V._qa.darts();if(d.fp!=null)samples.push(+d.fp.toFixed(1));if(!done)requestAnimationFrame(tick);};requestAnimationFrame(tick);
  setTimeout(()=>{if(!done)res({err:'timeout'});},8000);}),[x,y,dur,who]);
 res[lab]=r;
 if(r.err){fails.push(lab+': '+r.err);continue;}
 const ex=Math.hypot(r.tipMm[0]-x,r.tipMm[1]-y);if(!(ex<=.5))fails.push(lab+': tip '+ex.toFixed(2)+' mm from the scored point');
 if(!(r.pitch<-4.5&&r.pitch>-7.5))fails.push(lab+': stuck pitch '+r.pitch.toFixed(1)+' (want about -6)');
 if(lab==='miss'){if(r.flashSoon)fails.push('miss flashed a bed');}else{if(!r.flashSoon)fails.push(lab+': no bed flash on landing');}
 if(!r.flashGone)fails.push(lab+': bed flash still there 1.5 s later');
 if(lab==='checkout D20'){const s=r.samples;if(s.length<5)fails.push('checkout: only '+s.length+' flight samples');else{if(!(s[0]>15))fails.push('checkout: not rising at release ('+s[0]+')');const last=s[s.length-1];if(!(last<0))fails.push('checkout: still rising on the last frame ('+last+'), point not down');}}
}
// bad input: zero duration must not throw and must still stick a dart
const bad=await p.evaluate(()=>new Promise(res=>{try{const n=V.stuck.length;V.fly(V.handWorld(),10,10,0,0,.05,()=>{res({ok:V.stuck.length===n+1});});setTimeout(()=>res({ok:false,why:'timeout'}),4000);}catch(e){res({ok:false,why:e.message});}}));
if(!bad.ok)fails.push('zero-duration flight: '+JSON.stringify(bad));
if(pe.length)fails.push('page errors: '+pe.slice(0,2).join(' | '));
console.log('dart-arc',fails.length?'FAIL':'PASS',JSON.stringify(fails.length?{fails,res}:{checkoutSamples:res['checkout D20']&&res['checkout D20'].samples.length}));
await b.close();process.exit(fails.length?1:0);})()
