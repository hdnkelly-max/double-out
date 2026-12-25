// 25 Dec: the new title page (tc/look/60moments.js) replaced this lift in the new look; the off switch (?look=0) still plays it, so it is checked there
// Director (dir-s4-faces, doc 100): the two-hand overhead trophy lift in Engine's finals ceremony, behind ?s4=1.
// node tests/s4-lift2h.js [dir] [outdir]. Plays a Palace final and a mid-level final to the winning double with ?s4=1, holds the ceremony
// clock (TOPS_S4T) at the lift and checks, from TOPS_S4.l2(): both fists on the plinth ends (within 3 cm of their targets, fist spread
// within 4 cm of the plinth + 2x2.2 cm), clear air above the hair (>= 7 cm + the hair allowance), centred on the head (<= 4 cm), fists in
// front of the head top, arm stretch <= 2.4. Then without the flag: Engine's lift as before (no l2). Screenshots at 390x844 to <outdir>.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'), outd = process.argv[3] || 's4lift-out'; fs.mkdirSync(outd, { recursive: true });
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const run = async (name, flag, LV) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(flag => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); localStorage.setItem('tops_s4', flag ? '1' : '0'); } catch (e) {} }, flag);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(base + (base.includes('?') ? '&' : '?') + 'look=0', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(LV => { localStorage.removeItem('tops_s3_seen'); save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(), k = c.circuit;
      if (LV) { k.level = LV; c.tier = LV; k.week = 52; c.bank = 50000; k.grants = { [LV]: 1 }; k.pts = { dpnz: 500 }; k.res = { dpnz: [300, 200] }; k.dpnzEv = 8; } persist(); $('login').hidden = true; showHub('play'); }, LV);
    await p.waitForTimeout(1500); await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-b,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(() => { const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); const k = TOPS_S3._circ(); if (k.live) k.live.round = k.live.rounds.indexOf('F'); persist(); TOPS_S3._playNow(); });
    for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false)); i++) await p.waitForTimeout(250);
    await p.waitForTimeout(300);
    for (let i = 0; i < 5000; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
        if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; S.p[0].score = 40; land(0, -166); } const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'play'; } catch (e) { return 'ERR ' + e.message; } });
      if (s !== 'play') break; await p.waitForTimeout(80); }
    const o = { name, flag, LV, shots: [] };
    for (let i = 0; i < 60 && !(await p.evaluate(() => !!document.getElementById('s4Cer'))); i++) await p.waitForTimeout(150);
    o.cer = await p.evaluate(() => !!document.getElementById('s4Cer')); if (!o.cer) { fail.push(name + ': no ceremony'); await ctx.close(); return o; }
    for (const t of [3600, 4150, 4700, 6000]) { await p.evaluate(t => { window.TOPS_S4T = t; }, t); await p.waitForTimeout(900);
      const l2 = await p.evaluate(() => TOPS_S4.l2()); o['l2_' + t] = l2; const f = `${outd}/${name}_${t}.png`; await p.screenshot({ path: f }); o.shots.push(f); }
    const L = o.l2_6000;
    if (flag) { if (!L) fail.push(name + ': no two-hand lift with ?s4=1');
      else { if (L.miss > .03) fail.push(name + ': a fist is ' + L.miss + ' m off its plinth end'); if (Math.abs(L.sep - L.want) > .04) fail.push(name + ': fist spread ' + L.sep + ' vs plinth ' + L.want);
        if (L.clear < L.pad - .005) fail.push(name + ': only ' + L.clear + ' m above the head (want ' + L.pad + ')'); if (L.off > .04) fail.push(name + ': trophy ' + L.off + ' m off centre'); if (L.fwd < 0) fail.push(name + ': fists behind the head top'); if (L.k > 2.41) fail.push(name + ': arm stretch ' + L.k); } }
    else if (L) fail.push(name + ': two-hand lift without the flag');
    await p.evaluate(() => { window.TOPS_S4T = null; }); await p.locator('#s4Cer').tap().catch(() => {}); for (let i = 0; i < 40 && await p.evaluate(() => !!document.getElementById('s4Cer')); i++) await p.waitForTimeout(150);
    o.after = await p.evaluate(() => { const me = (V._qa.scene.children || []).length; return { cer: !!document.getElementById('s4Cer') }; });
    if (o.after.cer) fail.push(name + ': ceremony did not end on a tap');
    o.pe = pe.slice(0, 3); if (pe.length) fail.push(name + ': page errors ' + pe.slice(0, 2).join(' | ')); out[name] = o; await ctx.close(); return o; };
  await run('palace_s4', true, 6); await run('opens_s4', true, 3); await run('palace_off', false, 6);
  fs.writeFileSync(`${outd}/result.json`, JSON.stringify({ out, fail }, null, 1));
  await b.close(); srv.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS'); for (const k in out) console.log(k, JSON.stringify(out[k].l2_6000)); process.exit(fail.length ? 1 : 0);
})();
