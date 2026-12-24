// S5 look (24 Dec): this checks the pre-look pose / figures, which ?look=0 still loads; the new throw and figures are checked by tests/look-chars.js
// HAYDEN v4 (Director d74033c1): the figure's right-hand fingers take hayden_grip_hold while the dart is held (aim / pull) and hayden_grip_release once it leaves (fly / follow / reset); materials are hayden_skin / hayden_hair / hayden_cloth with roughness in Director's bands.
// usage: node tests/hayden-grip.js   (serves the build over http so the GLB loads)
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const fail=[];
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;});await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
 await p.goto(`http://localhost:${port}/index.html?s3=1&s4=1&look=0`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';persist();});await p.reload({timeout:180000});await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});await p.waitForTimeout(6000);
 await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';save.lessonDone=true;$('login').hidden=true;newCareer();save.tcIntro=1;save.tcWelcomed=1;beginMatch({mode:'career',tier:0,p0:'Hayden',oppName:'Pete the Plumber',oppAvg:45,legs:3,start:501});});
 await p.waitForFunction(()=>{const f=V._qa.fpFig&&V._qa.fpFig();return f&&f.userData&&f.userData.B&&f.userData.B.RightHandIndex1&&TOPS_RIGS().ids.includes('hayden');},null,{timeout:120000});
 const mats=await p.evaluate(()=>{const f=V._qa.fpFig(),o={};f.traverse(m=>{if(m.isMesh){(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>{if(x.roughness!=null)o[x.name]=+x.roughness.toFixed(2);});}});return o;});
 const band={hayden_skin:[.65,.8],hayden_hair:[.65,.85],hayden_cloth:[.85,.95]};
 for(const k in band){if(mats[k]==null)fail.push('material '+k+' missing: '+JSON.stringify(mats));else if(mats[k]<band[k][0]||mats[k]>band[k][1])fail.push(k+' roughness '+mats[k]+' outside '+band[k]);}
 const q=async(oa,want)=>p.evaluate(([o,want])=>{window.TOPS_FORCEOA=o;return new Promise(r=>{const t0=Date.now(),rd=()=>{const f=V._qa.fpFig(),B=f.userData.B;window.__g=f.userData._grip+'|'+f.userData.ck+'|'+(f.userData._dtFist?1:0);return ['RightHandIndex1','RightHandMiddle2','RightHandPinky1'].map(n=>B[n].quaternion.toArray().map(v=>+v.toFixed(3)));},tick=()=>{const a=rd();if(Math.abs(a[0][0]-want)<.02||Date.now()-t0>12000)r(a);else setTimeout(tick,150);};setTimeout(tick,400);});},[oa,want]);   /* poll until the pose lands: the CI software renderer drops frames */
 const hold=await q({phase:'pull',pull:.5},.281),rel=await q({phase:'follow',k:1},-.029);
 const wantH=[.281,.022,.015,.959],wantR=[-.029,.016,.021,.999];
 const close=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.02);
 console.log(await p.evaluate(()=>window.__g));
 if(!close(hold[0],wantH))fail.push('hold: Index1 '+hold[0]+' not the Director hold pose '+wantH);
 if(!close(rel[0],wantR))fail.push('release: Index1 '+rel[0]+' not the Director release pose '+wantR);
 if(close(hold[0],rel[0]))fail.push('hold and release poses are identical');
 if(errs.length)fail.push('page errors '+errs.slice(0,2).join(' | '));
 await b.close();srv.close();console.log(JSON.stringify({mats,hold:hold[0],rel:rel[0]}));
 if(fail.length){console.log('hayden-grip: FAIL\n'+fail.join('\n'));process.exit(1);}console.log('hayden-grip: PASS');})();
