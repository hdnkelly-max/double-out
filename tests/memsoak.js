/* TOPS long-session memory soak (backlog 65/67). Plays N matches across venues on ONE page (no reset), after each match returns to the hub,
   and records JS heap (after GC), GPU resources (renderer.info.memory), DOM nodes and JS event listeners (CDP DOM counters), plus
   what the page asked the network for. No live Supabase: every non-file request is aborted.
   Usage: node tests/memsoak.js [matches=12] [query=""]   e.g. node tests/memsoak.js 12 "?memprefetch=0"
   Exits 1 if GPU geometries/textures grow by more than 2 (a real leak adds at least 1 a match), or DOM listeners grow by more than 20, over the last 3 matches. The aborted-request line is information only. */
const {chromium}=require('playwright');const path=require('path');
const N=+process.argv[2]||10,Q=process.argv[3]||'';const TIERS=[0,1,2,3,4,5];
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
const rows=[await snap('boot')];
for(let m=0;m<N;m++){const tier=TIERS[m%TIERS.length];
 await p.evaluate(({tier})=>{const n=nextOpponent();beginMatch({mode:'career',tier,p0:'Hayden',oppKey:n.oppKey,oppName:n.oppName,oppAvg:50,legs:1});},{tier});await p.waitForTimeout(5000);
 await p.evaluate(()=>{try{S.done=true;}catch(e){}try{if(typeof quitMatch==='function')quitMatch();}catch(e){}try{showHub&&showHub();}catch(e){}});await p.waitForTimeout(1500);
 const r=await snap('m'+(m+1)+' t'+tier);rows.push(r);console.log(JSON.stringify(r));}
/* the caches fill during the first pass through the venues (and later on a slow CI box, where the baked venue models land late): judge growth over the last 3 matches only */
const a=rows[rows.length-4],z=rows[rows.length-1];
const grow={geo:z.geo-a.geo,tex:z.tex-a.tex,nodes:z.nodes-a.nodes,listeners:z.listeners-a.listeners,heapMB:+(z.heap-a.heap).toFixed(1)};
console.log('RESULT query='+JSON.stringify(Q)+' N='+N+' first->last',JSON.stringify({geo:[rows[1].geo,z.geo],tex:[rows[1].tex,z.tex],heapMB:[rows[1].heap,z.heap],nodes:[rows[1].nodes,z.nodes],listeners:[rows[1].listeners,z.listeners]}),'last-3-match growth',JSON.stringify(grow));
console.log('INFO (expected, aborted on purpose: fonts, CDN, Supabase) requests:',net.length,[...new Set(net.map(u=>u.replace(/\?.*/,'').slice(0,80)))].slice(0,8).join(' '));
await b.close();process.exit((grow.geo>2||grow.tex>2||grow.listeners>20)?1:0);})();
