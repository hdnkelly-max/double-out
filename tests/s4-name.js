// S4 real name, not YOU (Experience, tc/s4house.js TOPS_S4NAME, ?s4=1). usage: node tests/s4-name.js [dir]   (~40 s)
//  A. Signed in as 'Hayden Kelly', save.name 'You': the save takes 'Hayden' and the header shows it.  B. The creator puts 'You' back (a new
//  career with an empty name box): it's fixed again.  C. A match already set up as 'You' (walk-on strap, pre-match card read S.p[0]) is fixed.
//  D. A typed name is never touched.  E. Another account's save: untouched.  F. Guest (not signed in): stays You.  G. ?s4=0: no adopt.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async flag => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(String(e)));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600); return { ctx, p }; };
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(150); } return false; };
  { const { ctx, p } = await open('1');
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'You'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true; delete save.cloudUser; NET.user = { id: 'u1', email: 'h@x.nz', user_metadata: { full_name: 'Hayden Kelly' } }; });
    if (!await until(p, () => save.name === 'Hayden', 3000)) fail.push('A save.name should become Hayden: ' + await p.evaluate(() => save.name));
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); TOPS_RB.open('circuit'); }); await p.waitForTimeout(800);
    out.A = await p.evaluate(() => (document.getElementById('rbName') || {}).textContent); if (!/Hayden/.test(out.A || '')) fail.push('A header ' + out.A);
    await p.evaluate(() => { save.name = 'You'; }); if (!await until(p, () => save.name === 'Hayden', 3000)) fail.push('B the creator putting You back should be fixed again');
    out.C = await p.evaluate(() => { const keep = S; save.name = 'You'; S = { p: [{ name: 'You', disp: 'You' }, { name: 'Pete', ai: true }] }; TOPS_S4NAME.adopt(); const r = S.p.map(x => [x.name, x.disp]); S = keep; return r; });   // the stub lives only inside this call (the game loop never sees it)
    if (JSON.stringify(out.C) !== JSON.stringify([['Hayden', 'Hayden'], ['Pete', null]])) fail.push('C the set-up match ' + JSON.stringify(out.C));
    await p.evaluate(() => { save.name = 'Dazza'; }); await p.waitForTimeout(2500); if (await p.evaluate(() => save.name) !== 'Dazza') fail.push('D a typed name must stay');
    await p.evaluate(() => { save.name = 'You'; save.cloudUser = { id: 'other', name: 'Mia' }; }); await p.waitForTimeout(2500); if (await p.evaluate(() => save.name) !== 'You') fail.push('E another account\'s save must not be renamed');
    await p.evaluate(() => { delete save.cloudUser; NET.user = null; save.name = 'You'; }); await p.waitForTimeout(2500); if (await p.evaluate(() => save.name) !== 'You') fail.push('F guest stays You');
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await open('0'); await p.evaluate(() => { save.name = 'You'; NET.user = { id: 'u1', user_metadata: { full_name: 'Hayden Kelly' } }; }); await p.waitForTimeout(2500);
    if (await p.evaluate(() => save.name) !== 'You' || await p.evaluate(() => !!window.TOPS_S4NAME)) fail.push('G ?s4=0: off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-name FAIL\n - ' + fail.join('\n - ')); process.exit(1); }
  console.log('s4-name PASS ' + JSON.stringify(out));
})();
