const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1700,height:900},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:''}));await p.goto('file://'+path.resolve('after.html'));
const F='../hud/town2/fonts/';await p.addStyleTag({content:fs.readdirSync(F).map(f=>`@font-face{font-family:'${f.startsWith('barlow')?'Barlow Condensed':'Inter'}';font-style:${f.includes('italic')?'italic':'normal'};font-weight:${f.match(/-(\d{3})-/)[1]};src:url(file://${path.resolve(F+f)})}`).join('')});
await p.waitForTimeout(500);const els=await p.$$('.ph');const names=[];for(const tk of ['pub','dpnz','pal'])for(const s of ['mid','opp','checkout','match'])names.push(`after_${tk}_${s}.png`);
for(let i=0;i<els.length;i++)await els[i].screenshot({path:names[i]});console.log('errors',JSON.stringify(errs));await b.close()})();
