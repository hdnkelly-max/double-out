// creator redesign: the player's chosen model (hayden, tmatt, taroha, tgraham, ttane, tpriya) is never drawn as an opponent or partner.
//  1 for every pick and every opponent name in the game's pools (men and women), trOppKey never returns the pick
//  2 deterministic: the same name and pick give the same model every time
//  3 no visible change otherwise: a name that never landed on the pick keeps the model the old rule gave it (the old rule is recomputed here); hayden (not in the cast) changes nothing
//  4 friends (David, Lee, Gene) keep their own models whatever the pick
// usage: node tests/opp-pool-exclude.js
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const fail=[];
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;});await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
 await p.goto(`http://localhost:${port}/index.html?s3=1&s4=1`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&window.TOPS_DBG&&TOPS_DBG.trOppKey,null,{timeout:240000});
 const r=await p.evaluate(()=>{const picks=['hayden','tmatt','taroha','tgraham','ttane','tpriya'],names=[];(AINAMES||[]).forEach(l=>l.forEach(n=>names.push(n)));['Tama','Shazza','Gaz','Deano Marsh','Big Mal','Pete the Plumber','Lisa Tane','Kev Marsh','Zed','Q'].forEach(n=>names.push(n));
  const uniq=[...new Set(names)],TRCAST=[['tmatt','m'],['ttane','m'],['tgraham','m'],['taroha','f'],['tpriya','f']];
  const old=(look,name)=>{const u=String(name).toUpperCase(),f=!!(look&&(look.sex==='f'||look.body==='female')),pool=TRCAST.filter(c=>(c[1]==='f')===f);let h=0;for(let i=0;i<u.length;i++)h=(h*31+u.charCodeAt(i))>>>0;return pool[h%pool.length][0];};
  const out={bad:[],nondet:[],changed:[],friends:[],n:uniq.length,per:{}};
  for(const pk of picks){save.vlook=Object.assign({},save.vlook||{},{me:pk});let moved=0;
   for(const nm of uniq)for(const look of [{sex:'m'},{sex:'f'}]){const k=TOPS_DBG.trOppKey(look,nm),k2=TOPS_DBG.trOppKey(look,nm),o=old(look,nm);
    if(k===pk)out.bad.push([pk,nm,look.sex]);if(k!==k2)out.nondet.push([pk,nm]);
    if(k!==o){moved++;if(o!==pk)out.changed.push([pk,nm,look.sex,o,k]);}   // moved only because the old pick was the player's own
    }
   out.per[pk]=moved;
   for(const f of ['David','Lee','Gene']){const e={David:'tdavid',Lee:'tlee',Gene:'tgene'}[f];if(TOPS_DBG.trOppKey({sex:'m'},f)!==e)out.friends.push([pk,f]);}}
  return out;});
 if(r.bad.length)fail.push('1 the player\'s own model was drawn: '+JSON.stringify(r.bad.slice(0,5)));
 if(r.nondet.length)fail.push('2 not deterministic: '+JSON.stringify(r.nondet.slice(0,5)));
 if(r.changed.length)fail.push('3 a name that did not land on the pick changed model: '+JSON.stringify(r.changed.slice(0,5)));
 if(r.per.hayden!==0)fail.push('3 hayden changed '+r.per.hayden+' mappings');
 for(const k of ['tmatt','taroha','tgraham','ttane','tpriya'])if(!(r.per[k]>0))console.log('note: '+k+' moved none of '+r.n+' names (none landed on it)');
 if(r.friends.length)fail.push('4 a friend lost their own model: '+JSON.stringify(r.friends));
 if(errs.length)fail.push('page errors '+errs.slice(0,2).join(' | '));
 await b.close();srv.close();console.log(JSON.stringify({names:r.n,moved:r.per}));
 if(fail.length){console.log('opp-pool-exclude: FAIL\n'+fail.join('\n'));process.exit(1);}console.log('opp-pool-exclude: PASS');})();
