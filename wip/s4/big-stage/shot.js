const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const W=+(process.env.W||1360);const p=await b.newPage({viewport:{width:W,height:900},deviceScaleFactor:1.5});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:''}));await p.goto('file://'+path.resolve('index.html'));
const F=process.env.FONTS||'../hud/town2/fonts/';await p.addStyleTag({content:fs.readdirSync(F).map(f=>`@font-face{font-family:'${f.startsWith('barlow')?'Barlow Condensed':'Inter'}';font-style:${f.includes('italic')?'italic':'normal'};font-weight:${f.match(/-(\d{3})-/)[1]};src:url(file://${path.resolve(F+f)})}`).join('')});
await p.waitForTimeout(600);
const ids=['ladder','map','rules','pub','club','opens','dpnz','tt','pal','tv'];
for(const id of ids){const el=await p.$('#'+id);await el.screenshot({path:`s_${id}.png`})}
const hd=await p.$('header');await hd.screenshot({path:'s_header.png'});
console.log('errors',JSON.stringify(errs));await b.close()})();
