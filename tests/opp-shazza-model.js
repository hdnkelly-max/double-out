// Shazza (a woman) must get a female model even when her look carries no sex flag.
//  1 look without a sex flag: women's names -> taroha/tpriya, men's names -> male models
//  2 an explicit sex flag still wins
//  3 the built figure for Shazza (look from the game, no flag) uses a female model
// usage: node tests/opp-shazza-model.js
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const fail=[];
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;});await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
 await p.goto(`http://localhost:${port}/index.html?s3=1&s4=1`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&window.TOPS_DBG&&TOPS_DBG.trOppKey,null,{timeout:240000});
 const r=await p.evaluate(async()=>{const F=['taroha','tpriya'],M=['tmatt','ttane','tgraham'],out={women:[],men:[],flag:[],fig:null};
  for(const n of ['Shazza','Bev','Kiri','Mere','Tash','Jess','Sharon','Tina','Deb','Marg','Liz','Megan','Shazza Bell','Debbie','Tasha'])for(const look of [null,{},{style:'x'}]){const k=TOPS_DBG.trOppKey(look,n);if(!F.includes(k))out.women.push([n,k]);}
  for(const n of ['Tama','Deano Marsh','Jonno','Mo Rangi','Gaz','Kev Marsh','Kimball','Jesse James','Marcus','Debo','Meredith Smith','Tashi'])for(const look of [null,{}]){const k=TOPS_DBG.trOppKey(look,n);if(!M.includes(k))out.men.push([n,k]);}
  if(!F.includes(TOPS_DBG.trOppKey({sex:'f'},'Tama')))out.flag.push('sex f on a men\'s name');if(!M.includes(TOPS_DBG.trOppKey({sex:'m'},'Shazza')))out.flag.push('sex m on Shazza');
  for(const me of ['tmatt','taroha','tpriya','tgraham','ttane','hayden']){save.vlook=Object.assign({},save.vlook||{},{me});if(!F.includes(TOPS_DBG.trOppKey({},'Shazza')))out.women.push(['Shazza with pick '+me,TOPS_DBG.trOppKey({},'Shazza')]);}
  const k=TOPS_DBG.trOppKey(typeof lookFor==='function'?lookFor('Shazza'):{},'Shazza');out.fig=k;return out;});
 if(r.women.length)fail.push('1 a woman got a male or no model: '+JSON.stringify(r.women.slice(0,6)));
 if(r.men.length)fail.push('1 a man got a female or no model: '+JSON.stringify(r.men.slice(0,6)));
 if(r.flag.length)fail.push('2 '+r.flag.join(', '));
 if(!['taroha','tpriya'].includes(r.fig))fail.push('3 Shazza with her game look got '+r.fig);
 if(errs.length)fail.push('page errors '+errs.slice(0,2).join(' | '));
 await b.close();srv.close();console.log(JSON.stringify({shazzaGameLook:r.fig}));
 if(fail.length){console.log('opp-shazza-model: FAIL\n'+fail.join('\n'));process.exit(1);}console.log('opp-shazza-model: PASS');})();
