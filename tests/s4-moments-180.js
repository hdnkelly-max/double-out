// Moments round 2 (Builder wk-moments, ?moments=1 on top of ?s4=1): the 180 treatment and the match-winning double. node tests/s4-moments-180.js [dir]
//   env W,H = viewport (default 390x844); SHOTS=prefix writes stills of both moments (flag on only).
//  - flag off (?s4=1 only): s4max's own 180 (850 ms routine), no .mm class, no TOPS_MOMENTS, no punch, LOOK.pause unchanged, a match-winning double draws nothing new
//  - flag on: your 180 lasts 2.0 s (routine and first-ever), three dart pictures instead of the word MAXIMUM, a screen punch, LOOK.pause +1000 exactly;
//    a real three-dart 180 through land(): the opponent's visit starts at most 1 s after the flag-off timing and no later than 1 s after the picture clears
//  - flag on, a real match-winning double through land(): the double ring moment (2 to 3 s), html.bs-hold held while it plays (result, level-up, cash,
//    best and rival cards wait on it), achievement toasts queue behind it and come out after, no .s4Lvl / .s5promo / .s4c-layer during it, bs-hold off after
//  - a rival's 180 and a leg (non-match) double draw no new moment; no page errors; every supabase.co request is aborted (none reaches the network)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS, W = +process.env.W || 390, H = +process.env.H || 844;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }); const fail = [], out = {}; let blocked = 0, leaked = 0;
  const boot = async qs => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: SH ? 2 : 1 }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await ctx.route(/supabase\.co/, r => { blocked++; r.abort(); }); 
    p.on('requestfinished', rq => { if (/supabase\.co/.test(rq.url())) leaked++; });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} navigator.vibrate = x => true; });
    await p.route(/jsdelivr|googleapis|gstatic|youtube/, r => r.abort()); await p.goto(base + qs, { timeout: 400000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden Kelly'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 500; persist(); $('login').hidden = true;
      try { TOPS_TOWNVIEW.close('t'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove());
      const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p.length >= 2, null, { timeout: 240000 }); await p.waitForTimeout(3500);
    await p.evaluate(() => { const i = document.getElementById('s4Intro'); if (i) i.remove(); document.body.classList.remove('s4in'); document.querySelectorAll('.ach-pop,.achpop,.ach-t').forEach(e => e.remove());
      /* board coordinates of a label, from the game's own scoreAt */
      window.__find = lab => { const m = R.dOut * 1.05, st = m / 220; for (let x = -m; x <= m; x += st) for (let y = -m; y <= m; y += st) { try { if (scoreAt(x, y).label === lab) return [x, y]; } catch (e) {} } return null; }; }); await p.waitForTimeout(600);
    return { ctx, p }; };
  const maxEnd = p => p.evaluate(() => Math.round(Math.max(...document.querySelector('.s4max').getAnimations({ subtree: true }).map(a => a.effect.getComputedTiming().endTime))));
  const settle = (p, sel, ms) => p.evaluate(async ([sel, ms]) => { const t0 = performance.now(); while (document.querySelector(sel) && performance.now() - t0 < ms) await new Promise(x => setTimeout(x, 40)); }, [sel, ms]);
  /* a real three-dart visit through the game's land(); returns when the opponent's turn starts (S.cur = 1), with timings from the third dart's landing */
  const realVisit = (p, labels, score) => p.evaluate(async ([labels, score]) => { S.cur = 0; S.p[0].score = score; S.visitStart = score; S.dart = 1; S.visit = []; S.busy = false; S.p[0].legDarts = 0;
    let tl = 0; for (const l of labels) { const c = __find(l); if (!c) return { err: 'no coords ' + l }; tl = performance.now(); S.busy = false; land(c[0], c[1], false); await new Promise(x => setTimeout(x, 40)); }
    const t0 = performance.now(); let tm = null, tmo = null; while (performance.now() - t0 < 6000) { if (!tmo && document.querySelector('.s4max,.s4mm')) tmo = Math.round(performance.now() - tl); if (S.cur === 1 && tm == null) { tm = Math.round(performance.now() - tl); break; } await new Promise(x => setTimeout(x, 16)); }
    return { turnAt: tm, momentAt: tmo, tot: S.lastRec && S.lastRec.tot, won: S.lastRec && S.lastRec.won }; }, [labels, score]);
  // ---------------------------- flag off
  let offTurn = null;
  { const { ctx, p } = await boot('?s4=1');
    out.off = await p.evaluate(() => { TOPS_S4MAX.play(true, 'x', false); const m = document.querySelector('.s4max'); return { mom: typeof window.TOPS_MOMENTS, mm: !!(m && m.classList.contains('mm')), pause: LOOK.pause('visit', 180), base: (LOOK.quick() ? 350 : 700) + 250, ds: !!document.querySelector('.mm-ds') }; });
    out.off.end = await maxEnd(p); if (out.off.mom !== 'undefined' || out.off.mm || out.off.ds || out.off.end !== 850 || out.off.pause !== out.off.base) fail.push('flag off differs from src ' + JSON.stringify(out.off));
    await settle(p, '.s4max', 4000);
    out.offReal = await realVisit(p, ['T20', 'T20', 'T20'], 501); if (out.offReal.err || out.offReal.tot !== 180) fail.push('flag off real 180 not made ' + JSON.stringify(out.offReal)); offTurn = out.offReal.turnAt;
    out.offPunch = await p.evaluate(() => (window.__mmPunches || 0) + document.querySelectorAll('.s4mm').length + (document.documentElement.classList.contains('bs-hold') ? 1 : 0)); if (out.offPunch) fail.push('flag off: new moment artefacts present');
    if (p._pe.length) fail.push('flag off page errors ' + p._pe.slice(0, 2)); await ctx.close(); }
  // ---------------------------- flag on
  { const { ctx, p } = await boot('?s4=1&moments=1');
    // 1 your 180 (routine, then first-ever)
    out.on = await p.evaluate(async () => { const r = {}; for (const [k, big] of [['routine', false], ['big', true]]) { TOPS_S4MAX.play(true, 'x', big); await new Promise(x => setTimeout(x, 30)); const m = document.querySelector('.s4max');
      r[k] = { mm: m.classList.contains('mm'), darts: m.querySelectorAll('.mm-ds i').length, word: (() => { const s = m.querySelector('.mx-nm small'); return s ? getComputedStyle(s).display : 'none'; })(), end: Math.round(Math.max(...m.getAnimations({ subtree: true }).map(a => a.effect.getComputedTiming().endTime))), txt: m.textContent.replace(/\s+/g, '') };
      const t0 = performance.now(); while (document.querySelector('.s4max') && performance.now() - t0 < 4500) await new Promise(x => setTimeout(x, 40)); r[k].gone = Math.round(performance.now() - t0); }
      r.punches = window.__mmPunches || 0; S.cur = 0; r.pause = LOOK.pause('visit', 180); r.pauseOther = LOOK.pause('visit', 100); r.base = (LOOK.quick() ? 350 : 700) + 250; r.baseOther = LOOK.quick() ? 350 : 700; return r; });
    for (const k of ['routine', 'big']) { const o = out.on[k]; if (!o.mm || o.darts !== 3 || o.word !== 'none' || o.end !== 2000 || o.txt !== '180') fail.push(`180 ${k}: ` + JSON.stringify(o)); if (o.gone > 3000) fail.push(`180 ${k} lingers ` + o.gone); }
    if (out.on.punches < 2) fail.push('no screen punch ' + out.on.punches); if (out.on.pause - out.on.base !== 1000 || out.on.pauseOther !== out.on.baseOther) fail.push('pause hook ' + JSON.stringify([out.on.pause, out.on.base, out.on.pauseOther]));
    // still: the 180 mid-slam and settled
    await p.evaluate(() => { window.__s4maxHold = 1; TOPS_S4MAX.play(true, 'x', false); }); await p.waitForTimeout(60);
    await p.evaluate(() => { document.querySelector('.s4max').getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 900; }); }); if (SH) await p.screenshot({ path: SH + '_180.png' });
    out.model = await p.evaluate(() => { const r = V._qa && V._qa.rigInfo ? V._qa.rigInfo() : null; return { rig: r, src: (window.TOPS_ASSETS || '') + ' ' + Object.keys(window).filter(k => /^TOPS_(PLAYER|MODEL)/.test(k)).join(',') }; });
    await p.evaluate(() => { window.__s4maxHold = 0; const m = document.querySelector('.s4max'); if (m) m.remove(); document.body.classList.remove('s4maxon'); }); await p.waitForTimeout(300);
    // 2 a real 180 through land(): the opponent's visit comes at most 1 s later than flag off, and no more than 1 s after the picture clears
    out.onReal = await realVisit(p, ['T20', 'T20', 'T20'], 501); if (out.onReal.err || out.onReal.tot !== 180) fail.push('flag on real 180 not made ' + JSON.stringify(out.onReal));
    else { const add = out.onReal.turnAt - offTurn; out.addMs = add; if (add > 1150) fail.push(`next visit +${add} ms vs flag off (max 1000 + 150 jitter)`); if (out.onReal.turnAt > 2000 + 1000) fail.push('next visit later than 1 s after the picture ' + out.onReal.turnAt);
      if (out.onReal.momentAt == null || out.onReal.momentAt > 600) fail.push('180 picture did not start with the visit ' + out.onReal.momentAt); }
    await settle(p, '.s4max', 4000);
    // 3 a leg double (not the match) draws no round-2 moment; a rival's 180 neither
    out.leg = await p.evaluate(async () => { S.cur = 0; S.p[0].legs = 0; S.p[1].legs = 0; achVisit(0, { tot: 40, bust: false, won: true, labels: ['D20'] }, 40); await new Promise(x => setTimeout(x, 200)); const a = !!document.querySelector('.s4mm'); achVisit(1, { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }, 501); await new Promise(x => setTimeout(x, 100)); return { win: a, mm: !!document.querySelector('.s4max.mm'), bs: document.documentElement.classList.contains('bs-hold') }; });
    if (out.leg.win || out.leg.mm || out.leg.bs) fail.push('leg double / rival 180 drew a round-2 moment ' + JSON.stringify(out.leg)); await settle(p, '.s4max', 4000);
    // 4 a real match-winning double: D16 for 32, one leg from the win
    await p.evaluate(() => { document.querySelectorAll('.ach-t,#s4Lvl,.s5promo').forEach(e => e.remove()); S.p.forEach(x => x.legs = 0); S.p[0].legs = 1; window.__hits = []; const f = achToast; });
    const wp = p.evaluate(async () => { const r = { frames: [] }; S.cur = 0; S.p[0].score = 32; S.visitStart = 32; S.dart = 1; S.visit = []; S.busy = false; S.p[0].legDarts = 0; S.p[0].legs = Math.ceil(S.bestOf / 2) - 1;
      const c = __find('D16'); if (!c) return { err: 'no D16' }; const t0 = performance.now(); land(c[0], c[1], false);
      await new Promise(x => setTimeout(x, 60)); try { achToast({ n: 'Test toast', d: 'queued behind the moment', k: 'x' }); } catch (e) { r.toastErr = String(e); }
      let start = null, end = null; const bad = [];
      while (performance.now() - t0 < 6000) { const m = document.querySelector('.s4mm'); if (m && start == null) start = Math.round(performance.now() - t0); if (m) { if (!document.documentElement.classList.contains('bs-hold')) bad.push('no bs-hold ' + Math.round(performance.now() - t0)); if (document.querySelector('#s4Lvl,.s5promo,.s4c-layer,.ach-t')) bad.push('overlap ' + Math.round(performance.now() - t0)); }
        if (!m && start != null && end == null) { end = Math.round(performance.now() - t0); break; } await new Promise(x => setTimeout(x, 30)); }
      r.start = start; r.end = end; r.len = end - start; r.bad = bad.slice(0, 3); r.holdAfter = document.documentElement.classList.contains('bs-hold'); r.done = S.done; r.legs = S.p[0].legs; return r; });
    await p.waitForFunction(() => !!document.querySelector('.s4mm .mm-lab'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(950);
    out.winNow = await p.evaluate(() => { const m = document.querySelector('.s4mm'); if (!m) return null; const R = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }; const pad = document.getElementById('pullPad'); return { lab: m.querySelector('.mm-lab b').textContent, chips: m.querySelectorAll('.mm-ch em').length, hit: m.querySelectorAll('.mm-hit').length, ring: R(m.querySelector('.mm-bd')), pad: pad ? R(pad) : null, small: parseFloat(getComputedStyle(m.querySelector('.mm-lab small')).fontSize), chip: parseFloat(getComputedStyle(m.querySelector('.mm-ch em')).fontSize), bs: document.documentElement.classList.contains('bs-hold'), punches: window.__mmPunches }; });
    if (SH && out.winNow) { await p.evaluate(() => { window.__mmHold = 1; document.querySelector('.s4mm').getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 1500; }); }); await p.waitForTimeout(150); await p.screenshot({ path: SH + '_win.png' }); await p.evaluate(() => { window.__mmHold = 0; document.querySelector('.s4mm').getAnimations({ subtree: true }).forEach(a => a.play()); }); }
    out.win = await wp;
    if (out.win.err || out.win.start == null || out.win.end == null) fail.push('winning double drew no moment ' + JSON.stringify(out.win));
    else { if (out.win.len < 2000 || out.win.len > 3000) fail.push('win moment length ' + out.win.len); if (out.win.bad.length) fail.push('win moment overlap ' + out.win.bad.join()); if (out.win.holdAfter) fail.push('bs-hold stuck after the moment'); if (out.win.start > 500) fail.push('win moment started late ' + out.win.start); }
    if (!out.winNow || out.winNow.lab !== 'D16' || out.winNow.chips < 1 || out.winNow.hit !== 1 || !out.winNow.bs || out.winNow.small < 12 || out.winNow.chip < 12) fail.push('win moment content ' + JSON.stringify(out.winNow));
    if (out.winNow && out.winNow.pad && out.winNow.ring[3] > out.winNow.pad[1] + 2) fail.push('win ring overlaps the camera frame ' + JSON.stringify([out.winNow.ring, out.winNow.pad]));
    out.toast = await p.evaluate(async () => { const t0 = performance.now(); while (!document.querySelector('.ach-t') && performance.now() - t0 < 3500) await new Promise(x => setTimeout(x, 50)); return !!document.querySelector('.ach-t'); }); if (!out.toast) fail.push('the queued toast never came out after the moment');
    if (p._pe.length) fail.push('flag on page errors ' + p._pe.slice(0, 3)); await ctx.close(); }
  if (leaked) fail.push('supabase.co requests completed: ' + leaked);
  out.blockedSupabase = blocked; console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('s4-moments-180: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('s4-moments-180: PASS');
})().catch(e => { console.log('s4-moments-180: ERROR ' + e.message + ' ' + (e.stack||'').split('\n').filter(l=>/s4-moments-180.js/.test(l)).slice(0,2).join(' | ')); process.exit(2); });
