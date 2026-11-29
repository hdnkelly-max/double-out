const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch();const W=+(process.env.W||390);const ctx=await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:''}));
const F=process.env.FONTS||'./fonts/';
for(const wk of (process.env.WKS||'9,22,44,51').split(',')){await p.goto('file://'+path.resolve('index.html')+'?week='+wk);
 await p.addStyleTag({content:fs.readdirSync(F).map(f=>{const it=f.includes('italic'),w=f.match(/-(\d{3})-/)[1],fam=f.startsWith('barlow')?'Barlow Condensed':'Inter';return `@font-face{font-family:'${fam}';font-style:${it?'italic':'normal'};font-weight:${w};src:url(file://${F+f})}`}).join('')});
 await p.waitForTimeout(500);await p.screenshot({path:`p_${wk}_${W}.png`,fullPage:true})}
console.log('errors',JSON.stringify(errs));await b.close()})();
