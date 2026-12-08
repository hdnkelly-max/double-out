// Round the clock drill (practice): 1 to 20 in order, any part of the number counts, scored on darts used (lower is better).
//  1 the target is the current number; a hit on any ring (single, double, treble) moves on by one; a miss or the bull does not
//  2 hitting 20 ends the drill (fin) after exactly the darts thrown, not at the cap
//  3 the result reads darts, hit rate and the slowest number, with a line that names it
//  4 the 90-dart cap with numbers left is a worse score than any finish, and more progress scores better
//  5 the card is live (no longer "soon"), lower is better, and the brief and the bar read right
//  6 a whole drill through the real start/dart/end path saves the personal best and shows the result in the practice room
// usage: node tests/drill-clock.js
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:390,height:844}});
 await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(800);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(4500);
 const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 const r=await p.evaluate(()=>{const out={};const def=drillDef('clock');out.def={live:!!def&&!def.soon,hi:def.hi,max:def.darts};
  const mk=()=>({id:'clock',n:0,max:90,darts:[],timings:[],cur:1,hit:0,fin:false,per:Array(21).fill(0)});
  const keep=window.S;const D=mk();window.S={drill:D,done:false};
  const dart=(label,n,v)=>{drillDart({label,v:v==null?n:v,n,m:0},0,0);};
  out.t1=def.target();dart('S1',1);out.a={cur:D.cur,hit:D.hit,n:D.n,t:def.target()};          // 1 hit -> 2
  dart('S5',5);dart('BULL',0,50);out.b={cur:D.cur,hit:D.hit,n:D.n};                           // misses
  dart('T2',2,6);out.c={cur:D.cur,hit:D.hit};                                                 // treble of the number counts once
  dart('D3',3,6);out.d={cur:D.cur};                                                           // double counts once
  // 4: the 4 takes seven darts, then every other number goes first time
  for(let i=0;i<6;i++)dart('S9',9);dart('S4',4);
  for(let k=5;k<=20;k++)dart('S'+k,k);
  out.end={cur:D.cur,fin:D.fin,n:D.n,over:window.S.done,per4:D.per[4]};
  out.res=drillResult(D);
  // 4: capped, twelve done
  const C=mk();window.S={drill:C,done:false};C.max=90;for(let k=1;k<=12;k++)drillDart({label:'S'+k,v:k,n:k,m:0},0,0);while(C.n<90&&!C.fin)drillDart({label:'S20',v:20,n:20,m:0},0,0);
  out.cap={cur:C.cur,n:C.n,fin:C.fin,over:window.S.done};out.capRes=drillResult(C);
  const C2=mk();window.S={drill:C2,done:false};for(let k=1;k<=15;k++)drillDart({label:'S'+k,v:k,n:k,m:0},0,0);while(C2.n<90&&!C2.fin)drillDart({label:'S20',v:20,n:20,m:0},0,0);out.capRes2=drillResult(C2);
  // a clean run: 20 darts
  const E=mk();window.S={drill:E,done:false};for(let k=1;k<=20;k++)drillDart({label:'S'+k,v:k,n:k,m:0},0,0);out.fast=drillResult(E);
  // none landed
  const Z=mk();window.S={drill:Z,done:false};drillDart({label:'S20',v:20,n:20,m:0},0,0);out.zero=drillResult(Z);
  window.S=keep;return out;});
 ok(r.def.live&&r.def.hi===false&&r.def.max===90,'5 the card is live, lower is better, 90 dart cap',r.def);
 ok(r.t1==='S1','1 the target is the current number',r.t1);
 ok(r.a.cur===2&&r.a.hit===1&&r.a.n===1&&r.a.t==='S2','1 a hit moves on and the target follows',r.a);
 ok(r.b.cur===2&&r.b.hit===1&&r.b.n===3,'1 a miss and the bull do not move on',r.b);
 ok(r.c.cur===3&&r.c.hit===2,'1 a treble of the number counts once',r.c);
 ok(r.d.cur===4,'1 a double of the number counts once',r.d);
 ok(r.end.fin===true&&r.end.over===true&&r.end.n<90&&r.end.per4===7,'2 reaching 20 ends the drill short of the cap',r.end);
 ok(r.res.score===r.end.n&&r.res.fmt===r.end.n+' darts'&&r.res.keys[0][1]===String(r.end.n)&&/%$/.test(r.res.keys[1][1])&&r.res.keys[2][1]==='4'&&/7 darts/.test(r.res.keys[2][2])&&/The 4 cost 7 darts/.test(r.res.obs),'3 the result names darts, hit rate and the slowest number',r.res);
 ok(r.cap.n===90&&r.cap.fin===false&&r.cap.over===true&&r.cap.cur===13,'4 the cap ends the drill with numbers left',r.cap);
 ok(r.capRes.score===98&&r.capRes.fmt==='12 of 20'&&r.capRes2.score===95&&r.capRes2.score<r.capRes.score&&r.capRes.score>r.res.score&&/^Reached 12 of 20/.test(r.capRes.obs),'4 an unfinished run scores worse than any finish and rewards progress',{a:r.capRes.score,b:r.capRes2.score,f:r.capRes.fmt,o:r.capRes.obs});
 ok(r.fast.score===20&&r.fast.fmt==='20 darts'&&/Even run/.test(r.fast.obs)&&r.fast.keys[1][1]==='100%','3 a perfect run reads 20 darts, 100%',r.fast);
 ok(/No number landed/.test(r.zero.obs)&&r.zero.keys[1][1]==='0%','3 no number landed has its own line',r.zero);
 // 5 / 6 the real path: start, throw through the dart handler, finish, personal best, result in the practice room
 const real=await p.evaluate(async()=>{save.authSeen=true;save.lessonDone=true;save.name='Tester';$('login').hidden=true;newCareer();persist();
  startDrill('clock');await new Promise(r=>setTimeout(r,800));const o={};o.bar0=$('drillBar').textContent;o.init={cur:S.drill.cur,hit:S.drill.hit,max:S.drill.max};
  S.noPullUntil=0;const t=(label,n)=>{drillDart({label,v:n,n,m:0},0,0);};t('S1',1);t('S9',9);o.bar1=$('drillBar').textContent;
  for(let k=2;k<=20;k++)t('S'+k,k);o.over=S.done;o.n=S.drill.n;await new Promise(r=>setTimeout(r,2600));
  o.best=(save.drills||{}).clock;o.view=PR.view&&PR.view.kind;o.fmt=PR.view&&PR.view.r&&PR.view.r.fmt;o.pb=PR.view&&PR.view.r&&PR.view.r.pb;
  try{showHub('practice');}catch(e){}await new Promise(r=>setTimeout(r,500));o.host=($('hxPractice')||{}).textContent||'';return o;});
 ok(/Round the clock/.test(real.bar0)&&/Number 1 of 20/.test(real.bar0)&&/Target 1/.test(real.bar0)&&real.init.cur===1&&real.init.max===90,'5 the bar opens on number 1',{bar:real.bar0,init:real.init});
 ok(/Number 2 of 20/.test(real.bar1)&&/dart 3/.test(real.bar1)&&/50% hit/.test(real.bar1)&&/Target 2/.test(real.bar1),'5 the bar follows the number and shows the hit rate',real.bar1);
 ok(real.over===true&&real.n===21,'2 the real path stops at 20 on the 21st dart here',{over:real.over,n:real.n});
 ok(real.best&&real.best.best===21&&real.best.runs===1&&real.view==='result'&&real.fmt==='21 darts'&&/First run/.test(real.pb||''),'6 the best is saved (lower is better) and the result shows',{best:real.best,view:real.view,fmt:real.fmt,pb:real.pb});
 ok(/21 darts/.test(real.host)&&/Round the clock/.test(real.host),'6 the practice room shows the result',real.host.slice(0,200));
 if(errs.length)f.push('page errors: '+errs.slice(0,2).join(' | '));
 await b.close();console.log(f.length?'FAIL\n- '+f.join('\n- '):'PASS: round the clock moves on with each number, ends at 20 or the cap, scores lower-is-better and reads the slowest number');process.exit(f.length?1:0);})();
