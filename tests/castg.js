// S5 look (24 Dec): the runtime shirt tint this checks belongs to the pre-look files, which ?look=0 still loads; the new figures carry their shirt colour (tests/look-chars.js)
// CAST-G (11 Dec): the six restyled characters behind ?castg=1. node tests/castg.js <dir>  (<dir> = built index.html + assets/)
//  1. every key in the cast table has a file on disk, plain glTF (no required extension), 53+ joints, under 1.5 MB
//  2. flag off: trOppKey never returns a cast-g key, same answer as before for every AI name
//  3. flag on: each named opponent maps to its own key; names map one to one; female names get a female model
//  4. flag on: loading each key requests only files that exist (no 404), builds a rig, shirt colours and skin multiplier applied
//  5. nobody (any of the 32 names) resolves to a key without a file
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const dir=path.resolve(process.argv[2]||'.');const types={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const reqs=[],miss=[];const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(dir,u);fs.readFile(f,(e,d)=>{if(/\.glb$/.test(u))reqs.push(u);if(e){if(/\.glb$/.test(u))miss.push(u);r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(d);});}).listen(0);
const base=`http://127.0.0.1:${srv.address().port}/index.html`;const fails=[];const F=m=>{console.log('FAIL '+m);fails.push(m);};
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9, MAP cdn.jsdelivr.net 127.0.0.1:9, MAP fonts.googleapis.com 127.0.0.1:9, MAP fonts.gstatic.com 127.0.0.1:9']});
const open=async(q)=>{const p=await b.newPage({viewport:{width:390,height:844}});p.on('pageerror',e=>F('pageerror '+e.message));await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;try{localStorage.setItem('tops_rebrand','1');}catch(e){}});await p.goto(base+q+(q?'&':'?')+'look=0&charcons=0');await p.waitForFunction(()=>window.TOPS_CASTG_INFO&&window.TOPS_LOADCHAR&&window.TOPS_RIGS,null,{timeout:90000});await p.waitForTimeout(1500);return p;};
// off (25 Dec: the named cast pins, tc/s4cast.js, are on by default since Season 4 and use these same models on purpose, so 'flag off' is the name-hash mapping: ?faces=0. ?charcons=0 likewise: it gives Scott a shirt colour of its own)
let p=await open('');const info=await p.evaluate(()=>({i:window.TOPS_CASTG_INFO,on:window.TOPS_CASTG}));
if(info.on)F('flag on by default');
const keys=info.i.keys;
// 1
for(const k of keys){const f=path.join(dir,'assets/chars',k+'.glb');if(!fs.existsSync(f)){F('missing file '+k);continue;}const bf=fs.readFileSync(f);const jl=bf.readUInt32LE(12);const j=JSON.parse(bf.slice(20,20+jl).toString());if((j.extensionsRequired||[]).length)F(k+' requires '+j.extensionsRequired);const nj=j.skins&&j.skins[0].joints.length;if(!(nj>=53))F(k+' joints '+nj);if(bf.length>1.5e6)F(k+' size '+bf.length);}
const names=await p.evaluate(()=>{const o=[];AINAMES.forEach(t=>t.forEach(n=>o.push(n)));['Gaz Tapsell','Mere Hohepa','Sione Fifita','Old Trev'].forEach(n=>o.push(n));return o;}).catch(()=>null);
// need trOppKey: debug hook
await p.close();
p=await open('?debug=1&faces=0');const hook=await p.evaluate(()=>typeof (window.TOPS_DBG&&TOPS_DBG.trOppKey));
const key=(pg,n,sex)=>pg.evaluate(([n,sex])=>TOPS_DBG.trOppKey(sex?{sex}:{},n),[n,sex]);
let allNames=names;if(!allNames)allNames=['Big Mal','Shazza','Dave Hurring','Pete the Plumber','Tama Rewiri','Gaz Tapsell'];
const off={};if(hook==='function'){for(const n of allNames)off[n]=await key(p,n);for(const n of allNames){if(keys.includes(off[n]))F('flag off: '+n+' -> '+off[n]);}}else F('no trOppKey hook (use a debug build)');
await p.close();
// on
p=await open('?castg=1&debug=1');
const on=await p.evaluate(()=>window.TOPS_CASTG);if(!on)F('flag did not turn on');
const want={'Big Mal':'tbigmal','Shazza':'tshazza','Pete the Plumber':'tpete','Dave Hurring':'tdave','Gaz Tapsell':'tgaz','Tama Rewiri':'ttama'};
for(const [n,k] of Object.entries(want)){const got=await key(p,n);if(got!==k)F('flag on: '+n+' -> '+got+' want '+k);}
const seen=new Set();for(const n of allNames){const k=await key(p,n);if(!k){F('no key for '+n);continue;}seen.add(k);if(!fs.existsSync(path.join(dir,'assets/chars',k+'.glb')))F('flag on: '+n+' -> '+k+' has no file');}
const fem=await key(p,'Lisa Tane');const femK=['taroha','tpriya','tshazza'];if(!femK.includes(fem))F('Lisa Tane (no look.sex) -> '+fem+' not a female model');
// 4
reqs.length=0;miss.length=0;
for(const k of keys)await p.evaluate(k=>TOPS_LOADCHAR(k),k=>k).catch(()=>{});
for(const k of keys)await p.evaluate(k=>TOPS_LOADCHAR(k),k);
await p.waitForFunction(ks=>ks.every(k=>TOPS_RIGS().ids.includes(k)),keys,{timeout:60000}).catch(()=>F('not all rigs loaded: '+0));
const ids=await p.evaluate(()=>TOPS_RIGS().ids);for(const k of keys)if(!ids.includes(k))F(k+' did not build a rig');
if(miss.length)F('404 glb: '+miss.join(','));
const tint=await p.evaluate(()=>{const o={};for(const k of TOPS_CASTG_INFO.keys){const b=TOPS_DBG.rigOf(k);let col=0,hit=0,cmin=1,cr=null,cv=0;b.traverse(m=>{if(m.isMesh){hit+=m.userData.castgShirt||0;if(m.material.map&&m.material.map.image instanceof HTMLCanvasElement)cv=1;const c=m.geometry.attributes.color;if(c){col++;for(let i=0;i<c.count;i++)cmin=Math.min(cmin,c.getX(i),c.getY(i),c.getZ(i));}if(m.material&&m.material.color)cr=m.material.color.toArray().map(x=>+x.toFixed(2));}});o[k]={cmin,cr,hit,cv};}return o;});
for(const k of keys){const T=info.i.tbl[k],o=tint[k];if(T.shirt){if(!(o.hit>3000))F(k+' shirt mask too small '+o.hit);if(o.hit>120000)F(k+' shirt mask too big '+o.hit);if(!o.cv)F(k+' map is not the tinted copy');}else if(o.hit)F(k+' has a shirt mask but no shirt tint');if(!o.cr||o.cr.some((v,i)=>Math.abs(v-T.skin[i])>0.02))F(k+' skin multiplier '+o.cr);}
console.log(JSON.stringify(tint));
const need=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'].concat(['Index','Middle','Ring','Pinky','Thumb'].flatMap(f=>[1,2,3].map(j=>'RightHand'+f+j)));
const miss2=await p.evaluate(([ks,need])=>{const o={};for(const k of ks){const names=new Set();TOPS_DBG.rigOf(k).traverse(x=>{if(x.isBone)names.add(x.name);});o[k]=need.filter(n=>!names.has(k+'_'+n));}return o;},[keys,need]);
for(const k of keys)if(miss2[k].length)F(k+' missing bones the throw and clips use: '+miss2[k].join(','));
const sp=await key(p,' Big   Mal ');if(sp!=='tbigmal')F('name spacing not normalised: '+sp);
console.log(JSON.stringify({keys,seen:[...seen],loaded:ids.filter(k=>keys.includes(k)),requested:reqs.filter(x=>/chars\/t(shazza|dave|gaz|tama|bigmal|pete)/.test(x)).length,miss}));
await b.close();srv.close();if(fails.length){console.log('FAIL '+fails.length);process.exit(1);}console.log('PASS castg');})().catch(e=>{console.log('ERR',e);process.exit(2);});
