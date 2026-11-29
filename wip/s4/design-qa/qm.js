// Design QA capture of Engine's built S4 screens. usage: node qa.js <siteDir> <W> <H> <out>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [dir, W, H, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const MT={html:'text/html',js:'text/javascript',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',glb:'model/gltf-binary',woff2:'font/woff2',mp3:'audio/mpeg',css:'text/css'};
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MT[u.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => { await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
 const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
 const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message.slice(0, 160)));
 await p.route(/cdnjs.*three/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('/home/claude/s3bind/node_modules/three/build/three.min.js') }));
 await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
 const log = []; const shot = async (n, ms) => { await p.waitForTimeout(ms || 900); await p.screenshot({ path: `${OUT}/${n}.png` }); log.push(n); };
 const step = async (n, fn, ms) => { try { await p.evaluate(fn); await shot(n, ms); } catch (e) { log.push(n + ' ERR ' + e.message.slice(0, 140)); } };
 await p.goto(base + '?s3=1&s4=1', { timeout: 180000 });
 await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(2000);
 await p.evaluate(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} const w = $('s3Wel'); if (w) w.remove(); });
 await p.evaluate(() => { save.authSeen=true;save.name='Hayden';const l=$('login');if(l)l.hidden=true; save.lessonDone = true; save.totThrows = 500; newCareer(); save.tcWelSeen = 1; persist(); try { delete TC_API.st().welPend } catch (e) {} });
 // home card scroll check (town branch only)
 const hs = await p.evaluate(async () => { try { TOPS_TOWNVIEW.open() } catch (e) { return 'no town' } await new Promise(r=>setTimeout(r,2500)); const P = TOWN.PLACES.flat; TOWN.player.position.set(P.trig.x,0,P.trig.z); await new Promise(r=>setTimeout(r,2500)); const sr=document.getElementById('s4Town').shadowRoot; const c=sr.querySelector('#card'); if(!c) return 'no card'; const els=[c,...c.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+4&&/auto|scroll/.test(getComputedStyle(e).overflowY)); const r=c.getBoundingClientRect(); return {cardTop:Math.round(r.top),cardBottom:Math.round(r.bottom),vh:innerHeight,scrollers:els.map(e=>e.id||e.className).slice(0,3)} }).catch(e=>'err '+e.message);
 log.push('home '+JSON.stringify(hs));
 await p.evaluate(() => { try { TOPS_TOWNVIEW.close() } catch (e) {} career().bank = 200; TOPS_S3.book('pub_night'); TOPS_S3._playNow(); });
 await p.waitForFunction(() => typeof S !== 'undefined' && S && !S.done, null, { timeout: 30000 }); await p.waitForTimeout(2500);
 await p.evaluate(() => { if (S.bull) { S.bull = null; S.cur = 0; startTurn() } }); await shot('m1_aim', 1500);
 await p.evaluate(() => { S.p[0].score=261; S.p[0].legs=1; S.p[1].score=301; try{ startTurn() }catch(e){} }); await shot('m2_mid', 1200);
 await p.evaluate(() => { S.p[0].score=96; S.p[1].score=140; S.p[1].legs=1; try{ startTurn() }catch(e){} }); await shot('m3_checkout', 1200);
 fs.writeFileSync(OUT + '/log.json', JSON.stringify({ log, pe: pe.slice(0, 8) }, null, 1)); console.log(JSON.stringify(log).slice(0, 900), pe.slice(0, 3)); await b.close(); srv.close();
})();
