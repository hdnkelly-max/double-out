const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir='/home/claude/inv';const OUT=path.join(dir,'inv/shots');fs.mkdirSync(OUT,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.css':'text/css','.woff2':'font/woff2'};
exports.boot=async(qs='?s4=1',opts={})=>{
 const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':T[path.extname(u)]||'application/octet-stream'});r.end(d);});}).listen(0);
 await new Promise(r=>srv.on('listening',r));const base=`http://127.0.0.1:${srv.address().port}/index.html`;
 const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await ctx.newPage();p._pe=[];p.on('pageerror',e=>p._pe.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');sessionStorage.setItem('tcWalkSeen','1');}catch(e){}});
 await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());
 await p.goto(base+qs,{timeout:180000});
 await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&window.TC_API&&window.TOPS_RB,null,{timeout:300000});
 let n=0;const log=[];
 const shot=async(name,wait=900)=>{await p.waitForTimeout(wait);const f=String(++n).padStart(2,'0')+'_'+name+'.png';try{await p.screenshot({path:path.join(OUT,(opts.pfx||'')+f)});log.push('ok '+f);}catch(e){log.push('FAIL '+name+' '+e.message.slice(0,60));}console.log(log[log.length-1]);};
 const step=async(name,fn,wait)=>{try{await p.evaluate(fn);}catch(e){console.log('ERR '+name+' '+e.message.slice(0,120));log.push('ERR '+name);}await shot(name,wait);};
 return{p,b,shot,step,log,srv};};
