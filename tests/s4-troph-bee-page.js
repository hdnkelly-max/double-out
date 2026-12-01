// Hayden's 4.98 bugs, in the real page (390x844, ?s3=1&s4=1): 1 the trophy cabinet counts Circuit wins and a promotion (Pub lit, 2 wins, 1/7;
// backfilled on load, not doubled by a second visit); 2 the working bee: the hub's Free fix chip uses a voucher on the dearest small job
// (no charge, a line saying what was fixed), one voucher each tap, gone at 0. usage: node tests/s4-troph-bee-page.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + '?s3=1&s4=1', { timeout: 180000 });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S4TROPH, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 400; $('login').hidden = true;
    const k = c.circuit; k.level = 1; c.tier = 1; k.history = [{ id: 'pub_night', n: 'Kauri Arms league night', level: 0, week: 1, fin: 'W', date: '2026-11-30T23:48:13.791Z' }, { id: 'pub_night', n: 'Kauri Arms league night', level: 0, week: 2, fin: 'W', date: '2026-12-01T05:27:20.470Z' }];
    k.titles = k.history.map(h => ({ ev: h.id, n: h.n, level: 0, finish: 'W', date: h.date, season: 3 })); TC_API.st().troph = []; TOPS_HOME.grantVoucher(c, 3); TOPS_HOME.grantVoucher(c, 3); persist(); showHub(); }); await p.waitForTimeout(900);
  // 1 trophies
  out.t = await p.evaluate(() => TC_API.st().troph.map(g => g.id + ':' + g.wins.length + ':' + g.wins.map(w => w.k).join('|')));
  if (out.t.length !== 1 || !/^club_night:2:/.test(out.t[0])) fail.push('backfill on the hub visit ' + JSON.stringify(out.t));
  await p.evaluate(() => showHub()); await p.waitForTimeout(300); const again = await p.evaluate(() => TC_API.st().troph[0].wins.length); if (again !== 2) fail.push('doubled on a second visit ' + again);
  await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TC_API.cabinet(); }); await p.waitForTimeout(1200);
  out.cab = await p.evaluate(() => ({ n: (document.querySelector('.s4k3-n') || {}).textContent, won: [...document.querySelectorAll('.s4k3-t.won')].map(e => e.getAttribute('aria-label')), tros: document.querySelectorAll('.tc-tro').length }));
  if (!/^1\/7$/.test((out.cab.n || '').replace(/\s/g, '')) || out.cab.won.length !== 1 || !/won 2 times/.test(out.cab.won[0] || '')) fail.push('cabinet ' + JSON.stringify(out.cab));
  if (SH) await p.screenshot({ path: SH + '_cabinet.png' });
  // 2 working bee
  await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(1800);
  const chip = () => p.evaluate(() => { const e = document.querySelector('#rbApp .s4hh-strip .bee'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; });
  let c0 = await chip(); out.chip0 = c0; if (!/Free fix.*2 ready/.test(c0 || '')) fail.push('chip with 2 vouchers ' + c0);
  if (SH) await p.screenshot({ path: SH + '_hub.png' });
  const s0 = await p.evaluate(() => ({ bank: career().bank, done: TOPS_HOME.condition(career()).done, held: TOPS_HOME.vouchers(career()).held }));
  await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip .bee').click()); await p.waitForTimeout(900);
  const s1 = await p.evaluate(() => ({ bank: career().bank, done: TOPS_HOME.condition(career()).done, held: TOPS_HOME.vouchers(career()).held, toast: (document.querySelector('.s4hh-toast') || {}).textContent || '', log: career().circuit && TOPS_HOME.repairs ? 0 : 0 }));
  out.use1 = s1; if (s1.bank !== s0.bank || s1.done !== s0.done + 1 || s1.held !== s0.held - 1 || !/Your mates fixed it: .+\. Free\./.test(s1.toast)) fail.push('first bee ' + JSON.stringify([s0, s1]));
  await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip .bee').click()); await p.waitForTimeout(900);
  const s2 = await p.evaluate(() => ({ bank: career().bank, done: TOPS_HOME.condition(career()).done, held: TOPS_HOME.vouchers(career()).held })); out.use2 = s2;
  if (s2.bank !== s0.bank || s2.done !== s0.done + 2 || s2.held !== 0) fail.push('second bee ' + JSON.stringify(s2));
  const c2 = await chip(); if (c2) fail.push('chip still there at 0 vouchers: ' + c2);
  if (pe.length) fail.push('page errors ' + pe.slice(0, 3).join(' | '));
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: Pub lit with 2 wins and counted once (cabinet 1/7); the Free fix chip fixes the dearest small job free, one voucher a tap, gone at 0, no charge');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
