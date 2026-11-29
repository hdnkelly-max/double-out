const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:''}));await p.goto('file://'+process.cwd()+'/live.html');
const FD=process.env.FONTS||'./fonts/';const FCSS=require('fs').readdirSync(FD).map(f=>`@font-face{font-family:'${f.startsWith('barlow')?'Barlow Condensed':'Inter'}';font-style:${f.includes('italic')?'italic':'normal'};font-weight:${f.match(/-(\d{3})-/)[1]};src:url(file://${FD+f})}`).join('');await p.addStyleTag({content:FCSS});
const fs=['pairs','sets','killer','cricket','group','league'];const out=[];
for(const f of fs){await p.evaluate(f=>SB.set(f),f);const js=await p.$$eval('[data-j]',x=>x.map(e=>e.dataset.j));
 for(const j of js){await p.evaluate(f=>SB.set(f),f);const ok=await p.evaluate(j=>SB.jump(j),j);await p.waitForTimeout(120);const el=await p.$('#phone');const n=`l_${f}_${j.replace(/[^a-z0-9]+/gi,'_')}.png`;await el.screenshot({path:n});out.push(n+(ok?'':' (MISS)'))}}
console.log(out.join('\n'));console.log('errors',JSON.stringify(errs));await b.close()})();
