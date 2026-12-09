// creator kit colour: save.vlook.shirt tints the shirt (only) on the player's Tripo model, for all six player models.
//  1 with a shirt colour the figure carries the tint (_trKit), the tinted area is a plausible shirt share of the texture, and its mean colour leans to the swatch (red swatch: red leads; blue swatch: blue leads)
//  2 no colour set: the figure is untouched (no _trKit), and the shared template keeps its own texture whatever tints are made
//  3 a different colour makes a different texture; the same colour twice reuses it (cache)
//  4 opponents are never tinted
// usage: node tests/tripo-kit-tint.js [outdir for hero stills]
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};const OUT=process.argv[2];
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const fail=[];
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;});await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
 await p.goto(`http://localhost:${port}/index.html?s3=1&s4=1`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&window.TOPS_TRKIT,null,{timeout:240000});
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';persist();});
 for(const pk of ['hayden','tmatt','taroha','tgraham','ttane','tpriya']){
  await p.evaluate(k=>{save.vlook=Object.assign({},save.vlook||{},{me:k});TOPS_DBG.load(k);},pk);
  await p.waitForFunction(k=>TOPS_DBG.rigs().split('|')[0].split(',').includes(k),pk,{timeout:120000}).catch(()=>{});
  const r=await p.evaluate(async k=>{const out={};const mk=()=>TOPS_DBG.fig(save.look,save.name,0);const mapOf=f=>{const m=[];f.traverse(o=>{if(o.isSkinnedMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(x=>m.push(x.map&&x.map.uuid));});return m.join(',');};
   save.vlook.shirt=null;delete save.vlook.shirt;const f0=mk();out.none={kit:!!f0._trKit,map:mapOf(f0)};
   save.vlook.shirt='#c9352d';const f1=mk();out.red={kit:f1._trKit||null,map:mapOf(f1)};
   save.vlook.shirt='#274a7a';const f2=mk();out.blue={kit:f2._trKit||null,map:mapOf(f2)};
   const f3=mk();out.blue2={map:mapOf(f3)};
   save.vlook.shirt='#c9352d';const f4=mk();out.red2={map:mapOf(f4)};
   delete save.vlook.shirt;const f5=mk();out.after={kit:!!f5._trKit,map:mapOf(f5)};
   out.model=f1.userData&&f1.userData.ck;
   const opp=TOPS_DBG.fig(null,'Kev Marsh',0);out.opp={kit:!!opp._trKit};
   return out;},pk);
  const t=`${pk}: `;const lead=(m,i)=>m&&m[i]>m[(i+1)%3]*1.12&&m[i]>m[(i+2)%3]*1.12;
  if(r.none.kit)fail.push(t+'2 untinted figure carries a tint');
  if(!r.red.kit)fail.push(t+'1 red swatch did not tint ('+JSON.stringify(r.red)+')');
  else{if(!(r.red.kit.cover>.015&&r.red.kit.cover<.5))fail.push(t+'1 tinted share of the texture '+r.red.kit.cover.toFixed(3)+' is not a shirt');if(!lead(r.red.kit.mean,0))fail.push(t+'1 red swatch mean '+r.red.kit.mean);}
  if(!r.blue.kit)fail.push(t+'1 blue swatch did not tint');else if(!lead(r.blue.kit.mean,2))fail.push(t+'1 blue swatch mean '+r.blue.kit.mean);
  if(r.red.map===r.none.map||r.red.map===r.blue.map)fail.push(t+'3 tints did not change the texture');
  if(r.blue.map!==r.blue2.map||r.red.map!==r.red2.map)fail.push(t+'3 the same colour did not reuse its texture');
  if(r.after.map!==r.none.map)fail.push(t+'2 the shared template changed (the untinted texture is not the original after tinting)');
  if(r.opp.kit)fail.push(t+'4 an opponent was tinted');
  console.log(t,JSON.stringify({model:r.model,red:r.red.kit&&{c:+r.red.kit.cover.toFixed(3),m:r.red.kit.mean},blue:r.blue.kit&&{m:r.blue.kit.mean}}));
  if(OUT){for(const [nm,hex] of [['plain',null],['red','#c9352d'],['blue','#274a7a'],['white','#f2f2f2']]){const u=await p.evaluate(async h=>{if(h)save.vlook.shirt=h;else delete save.vlook.shirt;let x='';for(let i=0;i<40&&!x;i++){x=TOPS_DBG.url('h',save.look,save.name,0)||'';if(!x)await new Promise(r=>setTimeout(r,500));}return x;},hex);if(u)fs.writeFileSync(`${OUT}/kit_${pk}_${nm}.png`,Buffer.from(u.split(',')[1],'base64'));}}
 }
 if(errs.length)fail.push('page errors '+errs.slice(0,2).join(' | '));
 await b.close();srv.close();
 if(fail.length){console.log('tripo-kit-tint: FAIL\n'+fail.join('\n'));process.exit(1);}console.log('tripo-kit-tint: PASS');})();
