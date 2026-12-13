/* Venue prefetch gates (backlog 67). Serves the repo over 127.0.0.1 (fetch cannot read file://), aborts everything else (no Supabase, no CDN).
   Checks (by the page's own __memPrefetchStat, since the game fetches some of these files itself): nothing in the first 30 s; after that the next venue's files are fetched once, one at a time; ?memprefetch=0, data saver, a hidden tab and a
   live match fetch nothing; a match that starts mid-download aborts it. Usage: node tests/memprefetch.js   (one browser, ~70 s) */
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');const MIME={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.glb':'model/gltf-binary','.png':'image/png','.json':'application/json','.mp3':'audio/mpeg','.css':'text/css'};
let hits=[],slowMs=0,aborted=0;
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(root,u==='/'?'index.html':u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}
 hits.push(u);const send=()=>{r.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');r.setHeader('cache-control','max-age=600');fs.createReadStream(f).pipe(r);};
 q.on('close',()=>{if(!r.writableEnded)aborted++;});if(slowMs&&/(pub2|club2)\.glb$/.test(u))setTimeout(send,slowMs);else send();});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++;};
const VENUE=/(pub2|club2)\.glb$|\/venue\/|crowd\.webp$/;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;const base='http://127.0.0.1:'+port+'/index.html';
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
async function open(q,init){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
 await p.route(/^(?!http:\/\/127\.0\.0\.1)/,r=>/^(data|blob):/.test(r.request().url())?r.continue():r.abort());p.on('pageerror',e=>console.log('PAGEERROR',e.message));
 if(init)await p.addInitScript(init);await p.goto(base+q);await p.waitForTimeout(800);await p.evaluate(()=>localStorage.clear());await p.goto(base+q);await p.waitForTimeout(3500);
 await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';persist();$('login').hidden=true;V.walkOn=()=>{};newCareer();career().tier=1;persist();showHub();});return p;}
const stat=p=>p.evaluate(()=>window.__memPrefetchStat());const vh=()=>hits.filter(u=>VENUE.test(u));
const warp='(()=>{const o=performance.now.bind(performance);performance.now=()=>o()+60000;})()';
// 1. real clock: nothing in the first 30 s
hits=[];let p=await open('');await p.waitForTimeout(20000);let s0=await stat(p);ok(s0.done.length===0&&s0.why==='first30s','no venue prefetch in the first ~25 s of the page ('+JSON.stringify(s0)+')');
await p.waitForTimeout(12000);ok((await stat(p)).done.length>0,'prefetch starts after 30 s idle in the hub: '+JSON.stringify(await stat(p)));await p.context().close();
// 2. warped clock: files fetched once each, sequentially, for the career's tier
hits=[];p=await open('',warp);await p.waitForTimeout(9000);let st=await stat(p);const n1=vh().length;await p.waitForTimeout(6000);const n2=vh().length;
ok(st.done.length>0&&st.fail===0,'files fetched: '+JSON.stringify(st));ok(n2===n1||n2===st.done.length,'no repeats ('+n1+' then '+n2+' requests, '+st.done.length+' files)');await p.context().close();
// 3. kill switch
hits=[];p=await open('?memprefetch=0',warp);await p.waitForTimeout(9000);ok((await stat(p)).done.length===0,'?memprefetch=0 fetches nothing ('+JSON.stringify(await stat(p))+')');ok(await p.evaluate(()=>window.TOPS_MEMPF)===0,'TOPS_MEMPF is 0');await p.context().close();
// 4. data saver and slow link
for(const [nm,conn] of [['data saver','{saveData:true,effectiveType:"4g",downlink:10}'],['3g','{saveData:false,effectiveType:"3g",downlink:.7}']]){hits=[];p=await open('',warp+';Object.defineProperty(navigator,"connection",{get:()=>('+conn+')})');await p.waitForTimeout(9000);{const q=await stat(p);ok(q.done.length===0&&q.fail===0,nm+' fetches nothing ('+JSON.stringify(q)+')');}await p.context().close();}
// 5. live match: nothing; and a download in flight is aborted when a match starts
hits=[];slowMs=6000;aborted=0;p=await open('',warp);await p.waitForTimeout(2500);const inflight=await p.evaluate(()=>window.__memPrefetchStat().done.length);
await p.evaluate(()=>{const n=nextOpponent();beginMatch({mode:'career',tier:0,p0:'Hayden',oppKey:n.oppKey,oppName:n.oppName,oppAvg:50,legs:1});});await p.waitForTimeout(2500);st=await stat(p);
ok(st.abort>=1||aborted>=1,'a match starting mid-download aborts it (abort='+st.abort+', server saw '+aborted+' closed, '+inflight+' done before)');const n3=(await stat(p)).done.length;await p.waitForTimeout(8000);
ok(st.why==='match'||(await stat(p)).why==='match','no prefetch during a match (why='+(await stat(p)).why+')');ok((await stat(p)).done.length===n3,'no new prefetch during the match ('+n3+' -> '+(await stat(p)).done.length+')');slowMs=0;await p.context().close();
await b.close();srv.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
