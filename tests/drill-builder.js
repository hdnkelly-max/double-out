// Checkout builder drill (practice): ten finishes, three darts each, easy to hard, scored on finishes out of ten.
//  1 a checkout on a double ends the visit and counts; the next finish starts on a fresh visit and the dart counter moves to the next multiple of three
//  2 a bust (below 2, or past zero) ends the visit with no finish; finishing on a single is a bust
//  3 three darts without a finish end the visit; ten visits end the drill (30 darts)
//  4 the target comes from the finishing routes for what is left and the darts in hand
//  5 the result reads: finishes, biggest out, darts per out, and a line naming the first finish that stopped the player
//  6 the card is live in the practice list (no longer "soon")
// usage: node tests/drill-builder.js
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:390,height:844}});
 await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(800);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(4500);
 const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 const r=await p.evaluate(()=>{const out={};const def=drillDef('builder');out.def=!!def&&!def.soon;
  const D={id:'builder',n:0,max:30,darts:[],timings:[],vi:0,vd:0,rem:BUILDER_LADDER[0],chk:0,vis:[]};const keep=window.S;window.S={drill:D};
  const dart=(label,v)=>{D.darts.push({t:'x',l:label,v,n:0,m:0,x:0,y:0,tm:0});D.n++;drillBuilderStep(D,{label,v});};
  dart('D16',32);out.a={chk:D.chk,vi:D.vi,n:D.n,rem:D.rem,vd:D.vd};            // 32 out with one dart
  dart('T20',60);out.b={chk:D.chk,vi:D.vi,n:D.n,rem:D.rem};                       // 40 -> bust
  dart('S4',4);dart('S4',4);dart('D8',16);out.c={chk:D.chk,vi:D.vi,n:D.n,rem:D.rem};   // 24 -> 20 -> 16 -> out
  out.t=def.target();dart('S18',18);out.t2=def.target();                          // 36 with 3 darts, then 18 left with 2
  dart('S18',18);out.single={chk:D.chk,vi:D.vi,vd:D.vd};                         // 18 left, S18: zero on a single = bust, visit ends
  dart('S10',10);dart('S10',10);dart('S10',10);out.three={vi:D.vi,vd:D.vd,n:D.n,chk:D.chk};   // 50 -> 40 -> 30 -> 20, three darts, visit over
  while(D.vi<10){dart('S1',1);}out.end={vi:D.vi,n:D.n,max:D.max};
  out.res=drillResult(D);window.S=keep;return out;});
 ok(r.def,'builder is live (not soon)');
 ok(r.a.chk===1&&r.a.vi===1&&r.a.n===3&&r.a.rem===40&&r.a.vd===0,'1 a double checkout counts and moves to the next visit',r.a);
 ok(r.b.chk===1&&r.b.vi===2&&r.b.n===6&&r.b.rem===24,'2 a bust ends the visit, no finish',r.b);
 ok(r.c.chk===2&&r.c.vi===3&&r.c.n===9&&r.c.rem===36,'1 a three-dart finish counts',r.c);
 ok(/^(T|S|D|BULL|25)/.test(r.t)&&r.t!==undefined,'4 a target for 36 with three darts',r.t);
 ok(r.single.chk===2&&r.single.vi===4&&r.single.vd===0,'2 zero on a single is a bust',r.single);
 ok(r.three.vi===5&&r.three.vd===0&&r.three.n===15&&r.three.chk===2,'3 three darts without a finish end the visit',r.three);
 ok(r.end.vi===10&&r.end.n>=30,'3 ten visits end the drill',r.end);
 ok(r.res&&r.res.score===2&&/2 \/ 10/.test(r.res.fmt)&&r.res.keys[0][1]==='2 / 10'&&r.res.keys[1][1]==='32'&&/stopped you first/.test(r.res.obs),'5 the result reads finishes, biggest out and the first finish that stopped the player',r.res);
 const card=await p.evaluate(()=>{const d=DRILLS.find(x=>x.id==='builder');return {soon:!!d.soon,line:d.line};});
 ok(!card.soon&&/170/.test(card.line),'6 the card is live and names 170',card);
 if(errs.length)f.push('page errors: '+errs.slice(0,2).join(' | '));
 await b.close();console.log(f.length?'FAIL\n- '+f.join('\n- '):'PASS: the checkout builder scores finishes, busts, visit ends and the result');process.exit(f.length?1:0);})();
