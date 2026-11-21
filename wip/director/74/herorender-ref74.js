// doc 74: the game's own V.heroShot (waist-up 3/4, transparent, the hub/reward hero render) for player looks. node cap74.js <dir> <outdir> '<json [[id,look]]>'
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const dir=path.resolve(process.argv[2]),OUT=path.resolve(process.argv[3]);fs.mkdirSync(OUT,{recursive:true});const N=JSON.parse(process.argv[4]);
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':/\.html$/.test(u)?'text/html':/\.js$/.test(u)?'text/javascript':'application/octet-stream'});r.end(d);});}).listen(0);
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});const p=await (await b.newContext({viewport:{width:700,height:700}})).newPage();const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
await p.addInitScript(()=>{window.TOPS_S3FLAG=true;try{localStorage.setItem('tops_s3','1');localStorage.setItem('tops_v2','1');localStorage.setItem('tops_v3','1');}catch(e){}});
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&v3=1`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
const res=await p.evaluate((N)=>N.map(([id,l])=>{try{return [id,V.heroShot({s3:l},'You',0)];}catch(e){return [id,'ERR '+e.message];}}),N);
for(const [id,u] of res){if(!u||u.startsWith('ERR')){console.log(id,u);continue;}fs.writeFileSync(path.join(OUT,id+'.png'),Buffer.from(u.split(',')[1],'base64'));}
console.log('done',res.length,'errs',pe.slice(0,3));await b.close();srv.close();})();
