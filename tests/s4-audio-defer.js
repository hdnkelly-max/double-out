// Ceremony crowd and pub takes wait for the first dart (or 40 s) so they do not take the line from the characters on a slow connection.
//  1 TOPS_S4PRE() asks for nothing at once; nothing is fetched while no dart is thrown
//  2 the first dart brings both takes in (one crowd, one pub); calling TOPS_S4PRE again adds nothing
//  3 with no dart at all the cap (TOPS_S4PRE_CAP seconds) loads them anyway
// usage: node tests/s4-audio-defer.js
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--allow-file-access-from-files']});const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 const run=async(cap,body)=>{const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));  await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(800);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(4500);
  await p.evaluate(cap=>{window.__hits=[];const of=window.fetch;window.fetch=function(u){const m=/assets\/voice\/((crowd|pub)_\d\.mp3)/.exec(String(u));if(m)window.__hits.push(m[1]);return of.apply(this,arguments);};window.TOPS_S4PRE_CAP=cap;if(typeof AU!=='undefined'&&!AU.ctx)AU.ctx={decodeAudioData:()=>Promise.resolve({})};},cap);const hits={get length(){return 0;},slice:()=>[]};const base=0;const r=await body(p,hits,base);await p.close();if(errs.length)f.push('page errors: '+errs.slice(0,2).join(' | '));return r;};
 await run(40,async(p,hits,base)=>{await p.evaluate(()=>{window.TOPS_S4PRE();});await p.waitForTimeout(2200);const n0=(await p.evaluate(()=>window.__hits)).length;
  await p.evaluate(()=>{save.darts=(save.darts|0)+1;window.TOPS_S4PRE();});await p.waitForTimeout(1800);const got=await p.evaluate(()=>window.__hits);
  ok(n0===0,'1 nothing is fetched before a dart',got);ok(got.length===2&&got.some(x=>/^crowd_/.test(x))&&got.some(x=>/^pub_/.test(x)),'2 the first dart brings one crowd and one pub take',got);});
 await run(3,async(p,hits,base)=>{await p.evaluate(()=>{window.TOPS_S4PRE();});await p.waitForTimeout(1500);const early=(await p.evaluate(()=>window.__hits)).length;await p.waitForTimeout(3000);const got=await p.evaluate(()=>window.__hits);
  ok(early===0&&got.length===2,'3 with no dart the cap loads them anyway',{early,got});});
 await b.close();console.log(f.length?'FAIL\n- '+f.join('\n- '):'PASS: crowd and pub takes wait for the first dart (or the cap)');process.exit(f.length?1:0);})();
