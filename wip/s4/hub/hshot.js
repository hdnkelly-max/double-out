const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const W=+(process.argv[2]||390),H=+(process.argv[3]||844);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2600,height:1000},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:''}));await p.goto('file://'+path.resolve('hub.html'));
const F='../hud/town2/fonts/',FS='../bug/node_modules/@fontsource/';
let css=fs.readdirSync(F).map(f=>`@font-face{font-family:'${f.startsWith('barlow')?'Barlow Condensed':'Inter'}';font-style:${f.includes('italic')?'italic':'normal'};font-weight:${f.match(/-(\d{3})-/)[1]};src:url(file://${path.resolve(F+f)})}`).join('');
css+=`@font-face{font-family:'Bebas Neue';src:url(file://${path.resolve(FS+'bebas-neue/files/bebas-neue-latin-400-normal.woff2')})}`;
if(W!=390||H!=844)css+=`.ph{width:${W}px!important;height:${H}px!important}`;
await p.addStyleTag({content:css});await p.waitForTimeout(700);
const rep=await p.evaluate(()=>{const o=[];document.querySelectorAll('.ph').forEach(ph=>{const R=ph.getBoundingClientRect(),k=ph.dataset.k;const s=ph.querySelector('.scr');if(s.scrollHeight>s.clientHeight+1)o.push(k+' scroll +'+(s.scrollHeight-s.clientHeight));ph.querySelectorAll('*').forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&q.right>R.right+.5)o.push(k+' over:'+e.className);if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow=='hidden'&&getComputedStyle(e).textOverflow=='ellipsis')o.push(k+' clip:'+e.textContent.slice(0,20))})});return [...new Set(o)]});
console.log(W,JSON.stringify(rep),'errors',JSON.stringify(errs));
const els=await p.$$('.ph');for(const e of els){const k=await e.getAttribute('data-k');await e.screenshot({path:`after_${k}${W!=390?'_'+W:''}.png`})}
if(W==390){await p.addStyleTag({content:'.ph[data-k=circuit]{height:auto!important}.ph[data-k=circuit] .scr{overflow:visible}'});await p.waitForTimeout(200);await (await p.$('.ph[data-k=circuit]')).screenshot({path:'after_circuit_full.png'});}
await b.close()})();
