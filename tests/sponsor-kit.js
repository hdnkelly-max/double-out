const {chromium,devices}=require('playwright');(async()=>{const dir=process.argv[2];
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();
await p.addInitScript(()=>{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');sessionStorage.setItem('tcWalkSeen','1');});
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.goto('file://'+dir+'/index.html');
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof beginMatch==='function'&&typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:300000});
const r=await p.evaluate(async()=>{save.authSeen=true;save.name='Hayden';save.lessonDone=true;$('login').hidden=true;newCareer();document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());
 V.setPlayerLook(save.look,save.flight,save.name,0);window.__u0=V.sponsShirt();
 window.TOPS_SPONSORS={kit:()=>({id:'kauri',brand:'Kauri Timber',label:'KAURI TIMBER',shirt:'#2a6f4a',trim:'#f1e6c8',flight:'#2a6f4a',logo:'s3/sponsors/kauri.webp'})};
 V.sponsSync();await new Promise(r=>setTimeout(r,800));window.__u1=V.sponsShirt();return V.sponsState();});
const ok=r.id==='kauri'&&r.img&&r.shirt==='#2a6f4a'&&r.trim==='#f1e6c8'&&!pe.length;console.log(JSON.stringify(r),pe.slice(0,3));
for(const k of [0,1]){const u=await p.evaluate(k=>window['__u'+k],k);if(u)require('fs').writeFileSync('/tmp/sp_kit_'+k+'.png',Buffer.from(u.split(',')[1],'base64'));}
await b.close();if(!ok){console.log('FAIL sponsor-kit');process.exit(1);}console.log('PASS sponsor-kit');})()
