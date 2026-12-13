/* TOPS long-session memory soak (backlog 65/67). Warms every venue twice (waiting for geometries/textures to stop changing), then plays N (default 6) more matches cycling the venues on ONE page (no reset), after each match returns to the hub,
   and records JS heap (after GC), GPU resources (renderer.info.memory), DOM nodes and JS event listeners (CDP DOM counters), plus
   what the page asked the network for. No live Supabase: every non-file request is aborted.
   Usage: [MEMSOAK_CPU=4] node tests/memsoak.js [matches=6] [query=""]   e.g. node tests/memsoak.js 12 "?memprefetch=0"
   Exits 1 if GPU geometries/textures grow by more than 2 after warm-up (a real leak adds at least 1 a match), or DOM listeners by more than 20. The aborted-request line is information only. */
const {chromium}=require('playwright');const path=require('path');
const N=+process.argv[2]||6,Q=process.argv[3]||'';const TIERS=[0,1,2,3,4,5];
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files','--enable-precise-memory-info','--js-flags=--expose-gc']});
const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
const net=[];await p.route(/^(?!file:)/,r=>{const u=r.request().url();if(/^(data|blob):/.test(u))return r.continue();net.push(u);return r.abort();});
p.on('pageerror',e=>console.log('PAGEERROR',e.message));
const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');
const url='file://'+path.resolve(__dirname,'..')+'/index.html'+Q;
await p.goto(url);await p.waitForTimeout(800);await p.evaluate(()=>localStorage.clear());await p.goto(url);await p.waitForTimeout(4000);
await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';persist();$('login').hidden=true;V.walkOn=()=>{};newCareer();});
const snap=async(tag)=>{await cdp.send('HeapProfiler.collectGarbage');await p.waitForTimeout(300);
 const d=await cdp.send('Memory.getDOMCounters');const g=await p.evaluate(()=>{const r=V._qa.renderer;return {geo:r.info.memory.geometries,tex:r.info.memory.textures,prog:(r.info.programs||[]).length,heap:Math.round(performance.memory.usedJSHeapSize/1e5)/10,pfx:window.__memPrefetchStat?JSON.stringify(window.__memPrefetchStat()):''};});
 return Object.assign({tag},g,{nodes:d.nodes,listeners:d.jsEventListeners,docs:d.documents});};
const CPU=+process.env.MEMSOAK_CPU||1;if(CPU>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});/* MEMSOAK_CPU=4 emulates a slow CI runner */
const gt=()=>p.evaluate(()=>{const r=V._qa.renderer;return r.info.memory.geometries+'/'+r.info.memory.textures;});
/* what the scene holds, by kind: used to name the object type if anything still grows after warm-up */
const inv=()=>p.evaluate(()=>{const c={};const add=k=>c[k]=(c[k]||0)+1;V._qa.scene.traverse(o=>{if(o.geometry)add('geo '+o.geometry.type+' v'+(o.geometry.attributes&&o.geometry.attributes.position?o.geometry.attributes.position.count:0));const ms=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);ms.forEach(m=>{for(const k in m){const t=m[k];if(t&&t.isTexture)add('tex '+k+' '+t.constructor.name+' '+(t.image?(t.image.width+'x'+t.image.height):'noimg'));}});});return c;});
const play=async(tier,hold)=>{await p.evaluate(({tier})=>{const n=nextOpponent();beginMatch({mode:'career',tier,p0:'Hayden',oppKey:n.oppKey,oppName:n.oppName,oppAvg:50,legs:1});},{tier});await p.waitForTimeout(hold);
 await p.evaluate(()=>{try{S.done=true;}catch(e){}try{if(typeof quitMatch==='function')quitMatch();}catch(e){}try{showHub&&showHub();}catch(e){}});await p.waitForTimeout(1500);};
/* wait until geometries+textures have not changed for `quiet` s (cap `cap` s): lazy loads (baked venue models, crowd sheet) are done by then, however slow the box */
const settle=async(quiet,cap)=>{let last=await gt(),since=Date.now(),t0=Date.now();while(Date.now()-since<quiet*1000&&Date.now()-t0<cap*1000){await p.waitForTimeout(1000);const g=await gt();if(g!==last){last=g;since=Date.now();}}return Date.now()-t0;};
const rows=[await snap('boot')];
/* WARM-UP: every venue twice, each visit followed by a settle, so nothing is still lazy-loading when measuring starts */
let wt=Date.now();for(let pass=0;pass<2;pass++)for(const tier of TIERS){await play(tier,3000);await settle(6,60);}
console.log('warm-up done in '+Math.round((Date.now()-wt)/1000)+' s, geo/tex '+await gt());const warmInv=await inv();
rows.push(await snap('warm'));
/* MEASURE: M more matches cycling the same tiers; geometries and textures must stay flat */
for(let m=0;m<N;m++){const tier=TIERS[m%TIERS.length];await play(tier,3000);const r=await snap('m'+(m+1)+' t'+tier);rows.push(r);console.log(JSON.stringify(r));}
const a=rows[1],z=rows[rows.length-1];
const grow={geo:z.geo-a.geo,tex:z.tex-a.tex,nodes:z.nodes-a.nodes,listeners:z.listeners-a.listeners,heapMB:+(z.heap-a.heap).toFixed(1)};
if(grow.geo>0||grow.tex>0){const now=await inv();const d=[];for(const k in now){const x=now[k]-(warmInv[k]||0);if(x!==0)d.push((x>0?'+':'')+x+' '+k);}console.log('GROWTH by kind since warm-up:',d.slice(0,15).join(' | ')||'(nothing in the scene graph: held outside it)');}
console.log('RESULT query='+JSON.stringify(Q)+' N='+N+' warm->last',JSON.stringify({geo:[a.geo,z.geo],tex:[a.tex,z.tex],heapMB:[a.heap,z.heap],nodes:[a.nodes,z.nodes],listeners:[a.listeners,z.listeners]}),'growth after warm-up',JSON.stringify(grow));
console.log('INFO (expected, aborted on purpose: fonts, CDN, Supabase) requests:',net.length,[...new Set(net.map(u=>u.replace(/\?.*/,'').slice(0,80)))].slice(0,8).join(' '));
await b.close();process.exit((grow.geo>2||grow.tex>2||grow.listeners>20)?1:0);})();
