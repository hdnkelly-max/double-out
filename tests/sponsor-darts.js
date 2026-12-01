// every sponsor set renders its own look: distinct thumbnails, no page errors
const {chromium}=require('playwright');(async()=>{const dir=process.argv[2];
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();
await p.addInitScript(()=>{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');sessionStorage.setItem('tcWalkSeen','1');});
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.goto('file://'+dir+'/index.html');
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:300000});
const r=await p.evaluate(async()=>{const ids=BARRELS.filter(x=>/^sp_/.test(x.id)).map(x=>x.id);const seen=new Set();let n=0;
 for(const id of ids){const br=BARRELS.find(x=>x.id===id),pr=setupParts();let u=null;for(let i=0;i<20&&!u;i++){u=V.dartShot(0xe8b84a,{shaft:pr.shaft,fl:pr.fl,pt:pr.pt,barrel:br});if(!u)await new Promise(r=>setTimeout(r,300));}const d=u&&u.src||u;if(d){n++;seen.add(String(d).length+':'+String(d).slice(-300));}}
 return {ids:ids.length,rendered:n,distinct:seen.size};});
console.log(JSON.stringify(r),pe.slice(0,2));await b.close();
if(r.ids<14||r.rendered!==r.ids||r.distinct<r.ids-1||pe.length){console.log('FAIL sponsor-darts');process.exit(1);}console.log('PASS sponsor-darts');})()
