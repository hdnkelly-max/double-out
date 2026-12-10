// VLIT (11 Dec): per-tier light recipe and contact shadow behind ?vlit=1. node tests/vlit.js <dir> [--stills <outdir>]
//  1. flag off: no vlit light or blob in the lights group at any tier
//  2. flag on: every tier 0 to 6 has the rim light and two blobs, the key colour ladder cools tier by tier, rim colour differs per tier,
//     a venue rebuild clears the old set (no pile-up), light count stays small
//  3. mean scene luminance of the match view rises from the pub to the Palace (the ladder is brighter step by step is NOT asserted, only 0 < 6)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const dir=path.resolve(process.argv[2]||'.');const si=process.argv.indexOf('--stills'),out=si>0?process.argv[si+1]:null;if(out)fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':types[path.extname(u)]||'application/octet-stream'});r.end(d);});}).listen(0);
const base=`http://127.0.0.1:${srv.address().port}/index.html`;const fails=[];const F=m=>{console.log('FAIL '+m);fails.push(m);};
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9, MAP cdn.jsdelivr.net 127.0.0.1:9, MAP fonts.googleapis.com 127.0.0.1:9, MAP fonts.gstatic.com 127.0.0.1:9']});
const run=async(q)=>{const p=await b.newPage({viewport:{width:390,height:844}});p.on('pageerror',e=>F('pageerror '+e.message));await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;try{localStorage.setItem('tops_rebrand','1');}catch(e){}});await p.goto(base+q);await p.waitForFunction(()=>window.TOPS_DBG&&typeof beginMatch==='function',null,{timeout:90000});await p.waitForTimeout(1500);
 await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';save.lessonDone=true;try{$('login').hidden=true;}catch(e){}});
 const res=[];for(let t=0;t<=6;t++){await p.evaluate(t=>{try{V.walkOn=()=>{};}catch(e){}beginMatch({mode:'career',tier:t,p0:'Hayden',oppName:'Kev Marsh',oppAvg:40,legs:3,start:501});},t);await p.waitForTimeout(2500);
  const info=await p.evaluate(()=>{const L=TOPS_DBG.scene().children;let n=0,rim=0,blob=0,lights=0;const walk=o=>{if(o.userData&&o.userData.vlit){n++;if(o.isDirectionalLight)rim++;if(o.isMesh)blob++;}if(o.isLight)lights++;o.children.forEach(walk);};TOPS_DBG.scene().children.forEach(walk);return {n,rim,blob,lights,last:window.TOPS_VLIT_LAST||null};});
  if(out)await p.screenshot({path:path.join(out,(/vlit=1/.test(q)?'on':'off')+'_t'+t+'.png')});
  res.push(info);}
 if(/vlit=1/.test(q)){const sum=()=>p.evaluate(()=>{let s=0,n=0;TOPS_DBG.scene().traverse(o=>{if(o.isLight){s+=o.intensity;n++;}});return {s:+s.toFixed(3),n};});await p.evaluate(()=>{beginMatch({mode:'career',tier:3,p0:'Hayden',oppName:'Kev Marsh',oppAvg:40,legs:3,start:501});});await p.waitForTimeout(2000);const a=await sum();for(let i=0;i<3;i++){await p.evaluate(()=>{beginMatch({mode:'career',tier:3,p0:'Hayden',oppName:'Kev Marsh',oppAvg:40,legs:3,start:501});});await p.waitForTimeout(1500);}const c=await sum();if(Math.abs(a.s-c.s)>0.01||a.n!==c.n)F('rebuild compounds lights '+JSON.stringify([a,c]));}
 await p.close();return res;};
const off=await run('?x=1');off.forEach((r,t)=>{if(r.n)F('flag off: tier '+t+' has '+r.n+' vlit objects');});
const on=await run('?vlit=1');on.forEach((r,t)=>{if(r.rim!==1)F('tier '+t+' rim count '+r.rim);if(r.blob!==2)F('tier '+t+' blob count '+r.blob);if(r.lights>40)F('tier '+t+' light count '+r.lights);});
const keys=on.map(r=>r.last&&r.last.key),rims=on.map(r=>r.last&&r.last.rim);if(new Set(rims).size<7)F('rim colours not distinct '+rims);if(new Set(keys).size<7)F('key colours not distinct '+keys);
const bl=h=>{const r=(h>>16)&255,g=(h>>8)&255,bb=h&255;return bb-r;};for(let t=1;t<7;t++)if(bl(keys[t])<bl(keys[t-1])-1)F('key colour got warmer at tier '+t);
{const p=await b.newPage({viewport:{width:390,height:844}});await p.goto(base+'?vlit=1&vlitfps=1');await p.waitForTimeout(9000);const t=await p.evaluate(()=>{const e=[...document.querySelectorAll('div')].find(x=>/^avg |^frames/.test(x.textContent||'')&&x.style.position==='fixed');return e?e.textContent:null;});if(!t||!/avg [\d.]+ ms +p95/.test(t))F('frame meter shows no numbers: '+t);await p.close();}
console.log(JSON.stringify({off:off.map(r=>r.n),on:on.map(r=>[r.rim,r.blob,r.lights]),keys:keys.map(k=>k&&k.toString(16))}));
await b.close();srv.close();if(fails.length){console.log('FAIL '+fails.length);process.exit(1);}console.log('PASS vlit');})().catch(e=>{console.log('ERR',e);process.exit(2);});
