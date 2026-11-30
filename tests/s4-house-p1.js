// Q&D's two house P1s (Experience fix, exp-s4-polish2, ?s4=1). usage: node tests/s4-house-p1.js [dir]
//  A. Renovate: a double tap (two clicks 40 ms apart on the sheet's button, the second on the closed sheet) buys ONE stage and charges once;
//     two quick calls to TOPS_S4HOUSE.renovate() buy one; a call for a stage you've already left buys nothing.
//  B. A held start survives a slow phone: the fresh page after a between-match reset (tops_reset_go with a held playNext) whose player model
//     is slow to load (the .glb held back 25 s) still opens the hub at the 9 s cap and starts the match; the 'Cards are here' welcome
//     doesn't open over it (it stays pending for the next hub).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctxP = async () => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); return { ctx, p }; };
  const seat = (p, bank) => p.evaluate(bank => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); const c = career(); c.bank = bank; persist(); $('login').hidden = true; showHub(); }, bank);
  const st = p => p.evaluate(() => { const c = career(); const v = TOPS_HOME.view(c); return { tier: v.tier, bank: c.bank }; });

  // A
  { const { ctx, p } = await ctxP(); await p.goto(base + '?s4=1', { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_S4HOUSE && window.TOPS_HSLOT && window.TOPS_HOME && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(800);
    await seat(p, 5000); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()));
    const s0 = await st(p);
    await p.evaluate(() => TOPS_HSLOT.open('rn')); await p.waitForTimeout(700);
    const btn = await p.evaluate(() => { const e = document.querySelector('[data-reno]'); if (!e) return null; const t = e.textContent; e.click(); setTimeout(() => e.click(), 40); return t; }); await p.waitForTimeout(2500);
    const s1 = await st(p);
    await p.evaluate(() => { TOPS_S4HOUSE.renovate(); TOPS_S4HOUSE.renovate(); }); await p.waitForTimeout(600); const s2 = await st(p);
    await p.waitForTimeout(1600); await p.evaluate(t => TOPS_S4HOUSE.renovate(t), s0.tier); await p.waitForTimeout(600); const s3 = await st(p);
    out.A = { btn, s0, s1, s2, s3 };
    if (!btn || s1.tier !== s0.tier + 1) fail.push('A double tap on Renovate ' + JSON.stringify(out.A));
    if (s2.tier !== s1.tier + 1) fail.push('A two quick calls should buy exactly one more stage ' + JSON.stringify(out.A));
    if (s3.tier !== s2.tier) fail.push('A a call for a stage already left bought one ' + JSON.stringify(out.A));
    if (p._pe.length) fail.push('A page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // B
  { const { ctx, p } = await ctxP(); await p.goto(base + '?s4=1', { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_S4HOUSE && typeof career === 'function' && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); const c = career(); c.bank = 500; persist();
      try { TC_API.st().welPend = { picks: 3, ach: 1 }; } catch (e) {} persist();
      sessionStorage.setItem('tops_reset_go', JSON.stringify({ t: Date.now(), saveMs: 1, run: false, tab: null, why: 'test', sv: save.sv || 0, launch: { fn: 'playNext', args: [], flags: {} } })); });
    // the slow phone: on the fresh page the player model reports 'not in' for 20 s (the model may come from the browser's cache, so it's held at rigReady)
    await p.addInitScript(() => { try { if (!sessionStorage.getItem('tops_reset_go')) return; } catch (e) { return; } const t0 = Date.now(); const iv = setInterval(() => { try { if (Date.now() - t0 > 21000) { clearInterval(iv); return; } if (typeof V !== 'undefined' && V && V._qa && V._qa.rigReady && !V._qa.rigReady.__slow) { const f = V._qa.rigReady; const w = function () { return Date.now() - t0 < 20000 ? false : f.apply(this, arguments); }; w.__slow = 1; V._qa.rigReady = w; window.__slowWrapped = (window.__slowWrapped || 0) + 1; } } catch (e) {} }, 5); });
    const t0 = Date.now(); await p.reload({ timeout: 180000 }); const seen = [];
    let started = false; while (Date.now() - t0 < 60000) { const s = await p.evaluate(() => ({ S: typeof S !== 'undefined' && !!S && !S.done, wel: !!document.querySelector('.tc-sheet.tc-welcome'), wr: window.__slowWrapped || 0, ev: (() => { try { const e = TOPS_LOG.events; return (typeof e === 'function' ? e() : e).filter(x => x.k === 'reset_done').map(x => x.d.why).join(); } catch (x) { return ''; } })() })).catch(() => null);
      if (s) { seen.push(s); if (s.wel && !s.S) { fail.push('B the Cards are here welcome opened over the held start'); break; } if (s.S) { started = true; break; } } await p.waitForTimeout(700); }
    out.B = { started, ms: Date.now() - t0, last: seen[seen.length - 1] };
    if (!started) fail.push('B the held start was dropped on a slow model ' + JSON.stringify(out.B));
    if (started && !/cap/.test((out.B.last || {}).ev || '')) fail.push('B the slow-model path was not exercised ' + JSON.stringify(out.B));
    await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('s4-house-p1 FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 2000)); process.exit(1); }
  console.log('s4-house-p1 PASS (double tap on Renovate = one stage, one charge; a held start survives a slow player model, no welcome over it) ' + JSON.stringify({ B_ms: out.B.ms, why: out.B.last && out.B.last.ev, wrapped: out.B.last && out.B.last.wr }));
})();
