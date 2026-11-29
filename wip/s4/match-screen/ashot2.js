const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const W=+(process.argv[2]||390);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1700,height:900},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:''}));await p.goto('file://'+path.resolve('after2.html'));
const F='../hud/town2/fonts/',FS='../bug/node_modules/@fontsource/';
let css=fs.readdirSync(F).map(f=>`@font-face{font-family:'${f.startsWith('barlow')?'Barlow Condensed':'Inter'}';font-style:${f.includes('italic')?'italic':'normal'};font-weight:${f.match(/-(\d{3})-/)[1]};src:url(file://${path.resolve(F+f)})}`).join('');
css+=`@font-face{font-family:'Bebas Neue';src:url(file://${path.resolve(FS+'bebas-neue/files/bebas-neue-latin-400-normal.woff2')})}@font-face{font-family:'Cinzel';font-weight:600;src:url(file://${path.resolve(FS+'cinzel/files/cinzel-latin-600-normal.woff2')})}`;
if(W!=390)css+=`.ph{width:${W}px!important;background-size:cover!important}`;
await p.addStyleTag({content:css});await p.waitForTimeout(600);
const rep=await p.evaluate(()=>{const o=[];document.querySelectorAll('.ph').forEach((ph,i)=>{const R=ph.getBoundingClientRect();const bg=ph.querySelector('.bug');o.push('top '+Math.round(bg.getBoundingClientRect().top-R.top));bg.querySelectorAll('*').forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&q.right>R.right-6.5)o.push(i+' over:'+e.className);if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow=='hidden')o.push(i+' clip:'+e.className+':'+e.textContent.slice(0,16))})});return [...new Set(o)]});
console.log(W,JSON.stringify(rep));
if(W==390){const els=await p.$$('.ph');let k=0;for(const tk of ['pub','dpnz','pal'])for(const s of ['mid','opp','checkout','match'])await els[k++].screenshot({path:`after2_${tk}_${s}.png`});await (await p.$('#lad')).screenshot({path:'ladder2.png'});}
else{const els=await p.$$('.ph');await els[10].screenshot({path:`w${W}.png`});}
console.log('errors',JSON.stringify(errs));await b.close()})();
