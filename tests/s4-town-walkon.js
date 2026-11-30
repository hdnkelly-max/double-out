// S4 town (Engine): Walk on goes straight to the match. usage: node tests/s4-town-walkon.js [dir]
//  H  a held start (the every-match reset's Walk on: TOPS_RESET.go('start', playNext)): the page reloads; on the fresh page the street never
//     opens, the loading screen stays up until the Circuit match begins, and it begins within 20 s.
//  R  the plain reset after a match (no held start): the fresh page lands on the street as before.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const run = async (name, launch) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message)); let loads = 0; p.on('load', () => loads++);
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s4=1&s4cer=0&town=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub('play'); });
    await p.waitForTimeout(1500); await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); });
    const l0 = loads; await p.evaluate(launch => TOPS_RESET.go(launch ? 'start' : 'match', launch ? { fn: 'playNext', args: [], flags: {} } : undefined), launch);
    const o = { townOpened: false, ldGoneBeforeMatch: false, matchAt: null, townAt: null }; const t0 = Date.now();
    for (let i = 0; i < 80; i++) { await p.waitForTimeout(300); if (loads === l0) continue;
      const s = await p.evaluate(() => ({ live: typeof S !== 'undefined' && !!S && !S.done && !!S.s3, town: !!document.getElementById('s4Town'), ld: (document.getElementById('loading') || { classList: { contains: () => true } }).classList.contains('gone'), lifted: !document.documentElement.classList.contains('tops-pre') })).catch(() => null);
      if (!s) continue; if (s.town && !o.townAt) { o.townOpened = true; o.townAt = Date.now() - t0; } if (s.live) { o.matchAt = Date.now() - t0; break; }
      if (launch && s.lifted && s.ld && !s.live) o.ldGoneBeforeMatch = true; if (!launch && s.town) break; }
    o.loads = loads - l0; o.pe = pe.slice(0, 2); out[name] = o; await ctx.close(); return o; };
  const H = await run('H', true);
  if (H.loads < 1) fail.push('H: no reload'); if (H.townOpened) fail.push('H: the street opened at ' + H.townAt + ' ms'); if (H.matchAt == null) fail.push('H: the match never began'); if (H.ldGoneBeforeMatch) fail.push('H: the loading screen dropped before the match');
  const R = await run('R', false);
  if (R.loads < 1) fail.push('R: no reload'); if (!R.townOpened) fail.push('R: no street after the plain reset');
  [H, R].forEach((o, i) => { if (o.pe.length) fail.push('HR'[i] + ': page errors ' + o.pe.join(' | ')); });
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-town-walkon'); })();
