const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = '/home/claude/qa_eng-s4-walksong', OUT = process.argv[2] || 'before'; fs.mkdirSync(OUT, { recursive: true });
const MT={html:'text/html',js:'text/javascript',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',glb:'model/gltf-binary',woff2:'font/woff2',mp3:'audio/mpeg',css:'text/css'};
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const ty=MT[u.split('.').pop()]||'application/octet-stream';
 const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || ''); if (m) { const a = m[1] ? +m[1] : 0, z = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1; r.writeHead(206, { 'content-type': ty, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${d.length}`, 'content-length': z - a + 1 }); r.end(d.slice(a, z + 1)); return; }
 r.writeHead(200, { 'content-type': ty, 'content-length': d.length }); r.end(d); }); }).listen(0);
(async () => { await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
 const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
 for (const [W,H] of (process.argv[3]=='360'?[[360,740]]:[[390,844]])) for (const [mode,LV] of [['c',1],['d',3],['t',4]]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe=[]; p.on('pageerror', e => pe.push(e.message.slice(0,140)));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} });
  await p.route(/cdnjs.*three/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('/home/claude/s3bind/node_modules/three/build/three.min.js') }));
  await p.route(/youtube|ytimg|jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto(base + '?s3=1&s4=1', { timeout: 180000 });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  await p.evaluate(([LV,mode]) => { save.authSeen = true; save.lessonDone = true; save.totThrows=500; save.name = 'Hayden Kelly'; newCareer(); save.tcWelSeen = 1; const c = career(), k = c.circuit; k.level = LV; c.tier = LV; k.week = 10; c.bank = 50000; k.grants = { [LV]: 1 };
    if (mode==='house') { save.walkon='venue'; save.walkYT=null; } else { save.walkon = 'yt'; save.walkYT = { id: 'gGdGFtwCNBE', t: 55, title: 'Mr. Brightside', artist: 'The Killers' }; }
    persist(); const l=$('login'); if(l) l.hidden = true; try { delete TC_API.st().welPend } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); }, [LV,mode]);
  await p.mouse.click(5,300); await p.waitForTimeout(600);
  await p.addStyleTag({content:'#s4Ent{display:none!important}'}); await p.evaluate(LV => { const v = TOPS_S3.view(); const e = LV==6 ? {id:'worlds'} : (v.calendar.find(x => x.canAfford) || v.calendar[0]); try{TOPS_S3.book(e.id)}catch(x){} persist(); TOPS_S3._playNow(); }, LV);
  for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false)); i++) await p.waitForTimeout(250);
  for (let i=0;i<8;i++){ await p.waitForTimeout(900); const w=await p.evaluate(()=>document.body.classList.contains('tc-walking')); await p.screenshot({ path: `${OUT}/${mode}_${W}_${i}${w?'w':''}.png` }); }
  const info = await p.evaluate(() => { return {strip:(document.querySelector('header,.tc-top,#hud')||{}).innerText, opp:S.p[1].name, ev:S.ev||null};  const e=document.getElementById('s4Ent'); const st=TOPS_WALKON_API.state(); return {st, text:e&&e.textContent, rect:e&&JSON.stringify(e.getBoundingClientRect()), walking:document.body.className, ev: (TOPS_S3.view().current||{}).name}; });
  console.log(W, mode, JSON.stringify(info).slice(0,600), pe.slice(0,2));
  await ctx.close(); }
 await b.close(); srv.close(); })();
