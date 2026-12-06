// The between-match fresh start must not reload the page before the result recap, level-up and cards have been shown (Gene's phone, 6 Dec: a slow result screen let the
// reset see a "clear" hub for 2.5 s and reload first). While the finished match is still current (S set, S.done) the reset waits; once the match is handed on (S null) it goes.
// usage: node tests/reset-after-recap.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' }; const fail = [];
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); let navs = 0; p.on('framenavigated', f => { if (f === p.mainFrame()) navs++; });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Gene'; persist(); $('login') && ($('login').hidden = true); newCareer(); persist(); showHub(); beginMatch({ mode: 'career', tier: 0, p0: save.name, oppName: 'Big Mal', oppAvg: 40, legs: 1, purse: 20 }); });
  await p.waitForTimeout(3000);
  await p.evaluate(() => { const h = S.p.findIndex(q => !q.ai); S.p[h].legs = 0; S.p[1 - h].legs = 1; endMatch(); });
  /* the slow phone: the result screen has not drawn, the hub shows clear; the match is still current */
  await p.evaluate(() => { const r = document.getElementById('result'); if (r) r.hidden = true; document.querySelectorAll('#rbApp.rb-resmode').forEach(e => e.classList.remove('rb-resmode')); showHub(); const m = document.getElementById('msg'); if (m) m.hidden = true; const si = document.getElementById('s4Intro'); if (si) si.remove(); if (window.C3) C3.pending = () => false; document.elementFromPoint = () => document.getElementById('rbApp'); window.__strip = setInterval(() => { try { const ra = document.getElementById('rbApp'); if (ra) ra.hidden = false; const r = document.getElementById('result'); if (r) r.hidden = true; const c = document.getElementById('c3rw'); if (c) c.hidden = true; document.querySelectorAll('.tc-sheet,.tcpk,#lvFirst').forEach(e => e.remove()); document.querySelectorAll('#rbApp.rb-resmode').forEach(e => e.classList.remove('rb-resmode')); } catch (e) {} }, 100); });
  const n0 = navs; await p.waitForTimeout(3500); await p.waitForTimeout(3500);
  const st = await p.evaluate(() => ({ busy: !!(TOPS_RESET.state().busy), cur: !!(S && S.done), reset: sessionStorage.getItem('tops_reset_go'), last: TOPS_RESET.last, played: TOPS_RESET.state().played, pend: TOPS_RESET.state().pending })).catch(() => null);
  if (navs !== n0 || !st || st.busy || st.reset) fail.push(`the reset fired while the finished match was still current (navs +${navs - n0}, ${JSON.stringify(st)})`);
  /* the match handed on (Continue pressed): the reset may go */
  await p.evaluate(() => { S = null; }).catch(() => {}); await p.waitForTimeout(9000);
  const went = navs > n0 || await p.evaluate(() => !!(TOPS_RESET.state().busy) || !!sessionStorage.getItem('tops_reset_go')).catch(() => true);
  if (!went) fail.push('the reset never went after the match was handed on');
  await b.close(); srv.close(); if (fail.length) { console.log('FAIL:\n' + fail.join('\n')); process.exit(1); } console.log('PASS: the between-match reset waits for the recap while the match is current, then goes once it is handed on');
})();
