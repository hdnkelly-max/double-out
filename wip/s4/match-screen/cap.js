// headless capture of the LIVE match screen (origin/main, never Hayden's browser): pub, DPNZ, Palace x mid-leg / opp throwing / checkout / match dart
const {chromium}=require('playwright');const path=require('path');const dir='/home/claude/live437';
const OUT='/tmp/claude-0/-home-claude/1911fa70-93ed-5405-a239-57b5d14b28e9/scratchpad/s4/ms/';const W=+(process.env.W||390),H=+(process.env.H||844);
const http=require('http'),fs=require('fs');const MT={'.html':'text/html','.js':'application/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.css':'text/css','.woff2':'font/woff2'};
(async()=>{const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':MT[path.extname(u)]||'application/octet-stream'});r.end(d)})}).listen(0);await new Promise(r=>srv.on('listening',r));const PORT=srv.address().port;
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
for(const [tn,tier] of [['pub',0],['dpnz',3],['palace',6]]){
const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());await p.route(/three\.min\.js/,r=>r.fulfill({path:'/home/claude/s3bind/node_modules/three/build/three.min.js',contentType:'application/javascript'}));const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('tops_s3_welcome','1')}catch(e){}const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,Math.max(0,(ms||0)*(window.__SPD||1)),...a);});
await p.goto('http://127.0.0.1:'+PORT+'/index.html');await p.waitForFunction(()=>window.TC_API&&typeof S!=='undefined'&&window.C3&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});await p.waitForTimeout(1500);
await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';save.matches=30;$('login').hidden=true;newCareer();const c=career();c.tier=1;c.bank=640;persist();showHub('play');});
await p.waitForTimeout(2000);await p.evaluate(()=>{document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e=>e.remove());});
await p.evaluate(t=>{const c=career();c.next=null;const n=nextOpponent();const T=TIERS[t];beginMatch({mode:'career',tier:t,p0:'Hayden',oppKey:n.oppKey,oppName:t===6?'Phil Hona':t===3?'Jonno Bell':'Big Mal',oppAvg:T.avg,legs:T.legs,start:501});},tier);
// play through bull-off to my first turn
const t0=Date.now();while(Date.now()-t0<90000){const st=await p.evaluate(()=>{try{if(S.bull){if(S.cur===0&&!S.busy&&S.bull.me==null){S.busy=true;land(gauss()*20,gauss()*20)}return 'bull'}if(S.cur===0&&!S.busy&&!S.bull)return 'my';return 'wait'}catch(e){return 'err'}});if(st==='my')break;await p.waitForTimeout(400)}
await p.waitForTimeout(1500);
const set=async(o)=>{await p.evaluate(o=>{const need=Math.ceil(S.bestOf/2);S.p[0].score=o.a;S.p[1].score=o.b;S.p[0].legs=o.la==='m'?need-1:o.la;S.p[1].legs=o.lb==='m'?need-1:o.lb;S.p[0].darts=30;S.p[0].pts=Math.round(30*o.avg0/3);S.p[1].darts=30;S.p[1].pts=Math.round(30*o.avg1/3);S.cur=0;S.dart=1;S.visit=[];S.busy=false;S.lastRec={who:S.p[1].name.split(' ')[0],labels:o.lab,tot:o.lt,rem:o.b,bust:false,won:false};updateUI();try{autoAim()}catch(e){}},o);await p.waitForTimeout(700)};
const raw=async n=>{await p.addStyleTag({content:'*{visibility:hidden!important}canvas{visibility:visible!important}'}).then(h=>h.evaluate(e=>e.id='rawcss'));await p.waitForTimeout(150);await p.screenshot({path:OUT+n});await p.evaluate(()=>{const e=document.getElementById('rawcss');e&&e.remove()});await p.waitForTimeout(150)};
const T=await p.evaluate(()=>({avg:S.tier.avg,legs:S.bestOf,venue:S.tier.venue}));
await set({lab:['T20','20','S5'],lt:85,a:261,b:301,la:1,lb:0,avg0:T.avg-2,avg1:T.avg+1});await p.screenshot({path:OUT+`live_${tn}_mid_${W}.png`});await raw(`raw_${tn}_mid_${W}.png`);
await set({lab:['T20','T20','S1'],lt:121,a:96,b:140,la:1,lb:1,avg0:T.avg,avg1:T.avg-3});await p.screenshot({path:OUT+`live_${tn}_checkout_${W}.png`});await raw(`raw_${tn}_checkout_${W}.png`);
await set({lab:['T20','S5','D20'],lt:105,a:40,b:56,la:'m',lb:'m',avg0:T.avg+1,avg1:T.avg});await p.screenshot({path:OUT+`live_${tn}_matchdart_${W}.png`});await raw(`raw_${tn}_matchdart_${W}.png`);
// opponent throwing
await p.evaluate(()=>{S.cur=1;S.dart=2;updateUI()});await p.waitForTimeout(600);await p.screenshot({path:OUT+`live_${tn}_opp_${W}.png`});await raw(`raw_${tn}_opp_${W}.png`);
console.log(tn,JSON.stringify(T),'errors',JSON.stringify(pe.slice(0,3)));await p.close()}
await b.close();srv.close()})();
