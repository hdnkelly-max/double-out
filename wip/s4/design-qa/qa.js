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
 await step('01_login', () => { showLogin(); }, 1200);
 await step('02_title', () => { save.authSeen = true; save.name = 'Hayden'; const l = $('login'); if (l) l.hidden = true; showTitle(); }, 1800);
 await p.evaluate(() => { save.lessonDone = true; save.totThrows = 500; newCareer(); save.tcWelSeen = 1; persist(); try { delete TC_API.st().welPend } catch (e) {} try { TOPS_TOWNVIEW.open() } catch (e) {} });
 await p.waitForFunction(() => window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.isOpen() && window.TOWN, null, { timeout: 60000 }).catch(() => log.push('town not open'));
 await shot('03_town', 3500);
 const at = async id => { await p.evaluate(id => { const P = TOWN.PLACES[id]; TOWN.player.position.set(P.trig.x, 0, P.trig.z); }, id); for (let i = 0; i < 25; i++) { const s = await p.evaluate(() => TOWN.state().sheet).catch(() => null); if (s && /^door:/.test(s)) return s; await p.waitForTimeout(200); } return null; };
 const close = () => p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot; const x = sr && sr.querySelector('#card [data-a="close"]'); if (x) x.click(); });
 const ids = await p.evaluate(() => Object.keys(TOWN.PLACES)); log.push('places ' + ids.join(','));
 for (const id of ['pub', 'tab', 'flat', 'rsa', 'chip', 'dairy']) { if (!ids.includes(id)) continue; const s = await at(id); log.push(id + ' -> ' + s); await shot('04_door_' + id, 1200);
  if (id === 'tab') { await p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot; const x = sr.querySelector('[data-a="bets"]'); if (x) x.click(); }); await shot('05_tab_bets', 900); }
  await close(); await p.waitForTimeout(500); }
 await p.evaluate(() => { try { TOPS_TOWNVIEW.close() } catch (e) {} });
 for (const t of ['circuit', 'money', 'shop', 'locker', 'practice']) await step('06_hub_' + t, (t) => { try { TOPS_TOWNVIEW.close() } catch (e) {} TOPS_RB.open(t) }, 1300).catch(() => {}), await p.evaluate(t => { try { TOPS_TOWNVIEW.close() } catch (e) {} TOPS_RB.open(t) }, t), await shot('06_hub_' + t, 1300);
 await step('07_menu', () => { document.getElementById('rbMenu').click() }, 900);
 await p.evaluate(() => { const d = document.getElementById('rbMenuSheet'); if (d) d.remove(); document.querySelectorAll('.s4r-scrim,.rb-veil').forEach(e => e.remove()); });
 await step('08_online', () => { openMultiplayer() }, 1500);
 await step('09_creator', () => { showCreator() }, 3000);
 await step('10_tiers', () => { showScreen('hub'); TC_API.tiersView() }, 1800);
 await p.evaluate(() => document.querySelectorAll('.tc-sheet,.tc-back,.tc-scrim').forEach(e => e.remove()));
 // a real Circuit match to the result screen
 try { await p.evaluate(() => { try { TOPS_TOWNVIEW.close() } catch (e) {} career().bank = 200; TOPS_S3.book('pub_night'); TOPS_S3._playNow(); });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && !S.done, null, { timeout: 30000 }); await p.waitForTimeout(1500); await shot('11_match', 300);
  await p.evaluate(() => { if (S.bull) { S.bull = null; S.cur = 0; startTurn() } const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2); Object.assign(me, { pts: 520, darts: 30, hf: 68, bestLeg: 17 }); Object.assign(op, { pts: 470, darts: 31 }); me.legs = need; op.legs = 1; S.lastLegWinner = { name: me.name, out: 32, darts: 17 }; endLeg() });
  await shot('12_result', 2600); } catch (e) { log.push('match ERR ' + e.message.slice(0, 120)); }
 fs.writeFileSync(OUT + '/log.json', JSON.stringify({ log, pe: pe.slice(0, 8) }, null, 1)); console.log(JSON.stringify(log).slice(0, 900), pe.slice(0, 3)); await b.close(); srv.close();
})();
