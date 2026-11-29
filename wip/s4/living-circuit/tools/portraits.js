// Renders opponent heads with the game's own V.portrait (car-s4-living build), headless.
const path=require('path'),fs=require('fs');const dir=process.argv[2];
const NAMES=[['Ian Makuch',2],['Terry Jowett',2],['Lisa Tane',1],['Tukina Weko',2],['Ben Robb',3],['Jonny Tata',3],['Lee McKenzie',2],['Gene Lovelock',0],['Kayden Milne',3]];
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('tops_s3_welcome','1')}catch(e){}});await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
await p.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/s3bind/node_modules/three/build/three.min.js'}));
await p.route('http://tops.local/**',r=>{const u=new URL(r.request().url());const f=path.join(dir,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const ct=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.json')?'application/json':f.endsWith('.webp')?'image/webp':f.endsWith('.png')?'image/png':'application/octet-stream';r.fulfill({path:f,contentType:ct})});
await p.goto('http://tops.local/index.html?s3=1&s4=1');await p.waitForFunction(()=>typeof V!=='undefined'&&V.portrait&&window.TOPS_S3,null,{timeout:180000});
await p.waitForFunction(()=>typeof V==='undefined'||!V._qa||!V._qa.rigReady||V._qa.rigReady(),null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(1500);
const out={};for(let pass=0;pass<8;pass++){const r=await p.evaluate(N=>{window.TOPS_V3SHOTQ=0;const o={};for(const [n,t] of N){try{const u=V.portrait(null,n,t,0);if(u)o[n]=u}catch(e){o[n]='ERR '+e.message}}return o},NAMES);Object.assign(out,r);if(Object.keys(out).length>=NAMES.length)break;await p.waitForTimeout(1500)}
fs.writeFileSync('portraits.json',JSON.stringify(out));console.log(Object.keys(out).map(k=>k+':'+String(out[k]).slice(0,30)).join('\n'),'errs',errs.slice(0,3));await b.close()})();
