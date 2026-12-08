// ENG-GLBZ: the meshopt copies under assets/z/ load first and the original file stays as the fallback.
//  1 every copy exists and is smaller than its original
//  2 each of the 11 files loads from z (the original is not asked for) and gives a scene (anims: clips)
//  3 a missing z file falls back to the original  4 a damaged z file falls back  5 ?glbz=0 asks for originals only
// usage: node tests/glbz.js [dir]
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const http=require('http');
const dir=path.resolve(process.argv[2]||path.resolve(__dirname,'..'));
const FILES=['chars/hayden','chars/taroha','chars/tdavid','chars/tgene','chars/tgraham','chars/tlee','chars/tmatt','chars/tpriya','chars/ttane','anims','hair'];
(async()=>{const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 for(const k of FILES){let a=0,z=0;try{a=fs.statSync(path.join(dir,'assets',k+'.glb')).size;z=fs.statSync(path.join(dir,'assets/z',k+'.glb')).size;}catch(e){}ok(z>0&&a>0&&z<a,'1 copy exists and is smaller: '+k,[a,z]);}
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
 let log=[];const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);log.push(u);const fp=path.join(dir,u==='/'?'index.html':u);fs.readFile(fp,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',mime[path.extname(fp)]||'application/octet-stream');r.end(d);});});
 await new Promise(x=>srv.listen(0,x));const base='http://127.0.0.1:'+srv.address().port+'/';
 const b=await chromium.launch({args:['--use-gl=swiftshader']});
 const open=async(qs,rt)=>{log=[];const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());if(rt)await p.route(rt.re,rt.fn);await p.goto(base+(qs||''));await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.T&&typeof TOPS_GLBLOAD==='function',null,{timeout:120000});await p.waitForTimeout(1500);log=[];await p.evaluate(()=>{try{caches.keys().then(ks=>ks.forEach(k=>caches.delete(k)));}catch(e){}});return p;};
 const load=(p,k)=>p.evaluate(k=>new Promise(res=>{const t=setTimeout(()=>res({err:'timeout'}),30000);TOPS_GLBLOAD('assets/'+k+'.glb',g=>{clearTimeout(t);res({ok:1,scene:!!g.scene,clips:(g.animations||[]).length,meshes:(()=>{let n=0;g.scene.traverse(o=>{if(o.isMesh)n++;});return n;})()});},e=>{clearTimeout(t);res({err:String(e&&e.message||e).slice(0,100)});});}),k);
 const asked=(k,z)=>log.filter(u=>u==='/assets/'+(z?'z/':'')+k+'.glb').length;
 {const p=await open('');for(const k of FILES){log=[];const r=await load(p,k);ok(r.ok&&(k==='anims'?r.clips>=19:r.scene&&r.meshes>=1),'2 loads from z: '+k,r);ok(asked(k,true)>=1&&asked(k,false)===0,'2 z asked for, original not: '+k,log.filter(u=>/glb/.test(u)));}await p.context().close();}
 {const p=await open('',{re:/assets\/z\/chars\/tmatt\.glb/,fn:r=>r.fulfill({status:404,body:'x'})});const r=await load(p,'chars/tmatt');ok(r.ok&&r.meshes>=1,'3 missing z: still loads',r);ok(asked('chars/tmatt',false)===1,'3 original asked once',log.filter(u=>/glb/.test(u)));await p.context().close();}
 {const p=await open('',{re:/assets\/z\/anims\.glb/,fn:r=>r.fulfill({status:200,contentType:'model/gltf-binary',body:Buffer.from('glTF garbage that is not a glb at all......')})});const r=await load(p,'anims');ok(r.ok&&r.clips>=19,'4 damaged z: still loads the original',r);ok(asked('anims',false)===1,'4 original asked once',log.filter(u=>/glb/.test(u)));await p.context().close();}
 {const p=await open('?glbz=0');const r=await load(p,'chars/hayden');ok(r.ok&&r.meshes>=1,'5 glbz=0 loads',r);ok(asked('chars/hayden',false)===1&&asked('chars/hayden',true)===0,'5 original only',log.filter(u=>/glb/.test(u)));
  log=[];const r2=await load(p,'chars/leonard');ok(r2.ok,'5 an uncompressed-already file (leonard) is never rewritten',r2);ok(asked('chars/leonard',false)===1,'5 leonard asked from its own path',log.filter(u=>/glb/.test(u)));await p.context().close();}
 await b.close();srv.close();
 if(f.length){console.log('FAIL');f.forEach(x=>console.log('- '+x));process.exit(1);}console.log('PASS: all 11 z copies are smaller and load first; missing or damaged copies and ?glbz=0 use the originals');})();
