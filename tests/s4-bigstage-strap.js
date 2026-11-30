// S4 Big Stage walk-on lower third (Experience, ?s4=1). usage: node tests/s4-bigstage-strap.js [dir] [--intro=<path to Career's tc/introcard.js>] [--shots=<dir>]
//  Director's strap (dir-s4-art s4/stage/bug/lower-third.html) with Career's numbers (TOPS_INTRO, car-s4-living2 tc/introcard.js).
//  A. DPNZ: the player's strap rides the MC's cut, the opponent's the 'v' cut; each shows the name, the rank line and the average
//     exactly as TOPS_INTRO gave them, sits inside the cut at its foot (never over the voice line, never past the pane or onto the bug),
//     and is gone with the cut.
//  B. A missing number shows a dash, never a guess. A quoted nickname in the name is the nickname line; none = no line.
//  C. The Pub and the Club: no strap outside a final (Director). The Pro Tour floor (no cut): the two straps play alone at the foot of
//     the pane, take no taps, and the pull ends them at once.
//  D. Without TOPS_INTRO (Career's file not in the build) nothing is shown and nothing breaks.
//  E. With --intro: Career's real file drives the strap of a real DPNZ match (labels from the save, not the stub).
//  At 360 x 640 and 390 x 844. --shots saves a frame of each strap for the review sheet (never under tests/).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv.find((a, i) => i >= 2 && !a.startsWith('--')) || path.resolve(__dirname, '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const INTRO = arg('intro'), SHOTS = arg('shots');
(async () => {
  const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.json$/.test(u) ? 'application/json' : /\.woff2$/.test(u) ? 'font/woff2' : 'application/octet-stream';
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  // stub: TOPS_INTRO as Career's API returns it (o.stub: {you, opp} per call; null = no TOPS_INTRO at all)
  const open = async (o = {}) => { const ctx = await b.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(o => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} window.TOPS_BS_TRACE = []; window.TOPS_BS_SLOW = o.slow || 1.6;
      if (o.stub) window.TOPS_INTRO = { now: () => JSON.parse(JSON.stringify(o.stub)) }; }, o);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3 && window.TOPS_BIGSTAGE, null, { timeout: 300000 });
    if (o.real) await p.addScriptTag({ content: fs.readFileSync(o.real, 'utf8') });
    await p.waitForTimeout(600); return { ctx, p }; };
  const start = (p, LV, name, ev, final) => p.evaluate(([LV, name, ev, final]) => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = name; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now();
    const c = career(), k = c.circuit; k.level = LV; c.tier = LV; k.week = 10; c.bank = 50000; k.grants = { [LV]: 1 }; k.card = LV >= 5; save.walkon = 'venue'; persist(); $('login').hidden = true;
    try { TOPS_TOWNVIEW.close('t'); } catch (e) {} try { delete TC_API.st().welPend } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove());
    const v = TOPS_S3.view(); const re = ev ? new RegExp(ev) : null; const e = (re && v.calendar.find(x => re.test(x.id))) || v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); }, [LV, name, ev || null, !!final]);
  const until = async (p, fn, a, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, a).catch(() => false)) return true; await p.waitForTimeout(120); } return false; };
  // everything about the strap on screen now: its text, its box, the host's box, the voice line's box, the pane, the bug's top
  const look = p => p.evaluate(() => { const lt = document.querySelector('#bsCut .lt:not(.gone), #bsStrap .lt:not(.gone)'); if (!lt) return null; const R = e => { if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height }; };
    const host = lt.closest('#bsCut, #bsStrap'), nm = lt.querySelector('.nm');
    return { side: lt.classList.contains('p') ? 'p' : 'o', skin: [...lt.classList].find(c => /^l\d$/.test(c)), nm: nm.firstChild.textContent, nn: (lt.querySelector('.nn') || {}).textContent || '', rk: lt.querySelector('.rk').textContent, av: lt.querySelector('.av').lastChild.textContent,
      ak: lt.querySelector('.av small').textContent, cc: (lt.querySelector('.cc') || {}).textContent || '', clipped: nm.scrollWidth > nm.clientWidth + 1, ellipsis: getComputedStyle(nm).textOverflow === 'ellipsis',
      lt: R(lt), host: R(host), bug: (() => { const g = document.querySelector('#hud .s4bug, .s4bug'); if (!g || getComputedStyle(g).display === 'none') return null; const q = g.getBoundingClientRect(); return q.height > 20 ? q.top : null; })(), hostId: host.id, vo: R(host.querySelector('.vo')), pe: getComputedStyle(host).pointerEvents, vw: innerWidth }; });
  // watch a walk-on and collect every strap seen (polled), until the walk-on is over
  async function watch(p, ms, onFirst) { const seen = []; const t0 = Date.now(); let fired = false;
    while (Date.now() - t0 < ms) { const l = await look(p).catch(() => null); if (l && l.lt.w > 200 && !seen.find(s => s.side === l.side)) { seen.push(l); if (SHOTS && p._shot) await p.screenshot({ path: path.join(SHOTS, p._shot + '_' + l.side + '.png') }); if (onFirst && !fired) { fired = true; await onFirst(); } }
      const done = await p.evaluate(() => (TOPS_BS_TRACE || []).some(t => t[1] === 's4_bs_intro')).catch(() => false); if (done && !l) break; await p.waitForTimeout(90); }
    return seen; }
  const left = p => p.evaluate(() => ({ lt: document.querySelectorAll('.lt').length, cut: !!document.getElementById('bsCut'), st: !!document.getElementById('bsStrap') }));
  const inside = (l, tag) => { const e = []; if (l.lt.x < l.host.x - 1 || l.lt.r > l.host.r + 1 || l.lt.b > l.host.b + 1 || l.lt.y < l.host.y - 1) e.push(tag + ' strap outside its host ' + JSON.stringify({ lt: l.lt, host: l.host }));
    if (l.lt.r > l.vw || l.lt.x < 0) e.push(tag + ' strap off screen'); if (l.bug != null && l.lt.b > l.bug + 1) e.push(tag + ' strap over the score bug ' + JSON.stringify({ b: l.lt.b, bug: l.bug })); if (l.vo && !(l.vo.b <= l.lt.y || l.vo.r <= l.lt.x || l.vo.x >= l.lt.r)) e.push(tag + ' strap over the voice line'); return e; };
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

  for (const [W, H] of [[390, 844], [360, 640]]) { const tag = W + 'x' + H;
    // A + B: DPNZ, a quoted nickname, the opponent's rating, the player's rank
    { const stub = { level: 3, skin: 'dpnz', you: { rank: 4, label: 'DPNZ #4', avg: 58.44, avgKind: 'season' }, opp: { rank: 2, label: 'DPNZ #2', avg: 61, avgKind: 'rating' } };
      const { ctx, p } = await open({ W, H, stub }); p._shot = 'dpnz_' + tag; await start(p, 3, "Hayden 'The Boss' Kelly");
      const seen = await watch(p, 90000); const o = out['A_' + tag] = { seen: seen.map(s => ({ side: s.side, nm: s.nm, nn: s.nn, rk: s.rk, av: s.av, ak: s.ak, skin: s.skin, host: s.hostId })) };
      const P = seen.find(s => s.side === 'p'), O = seen.find(s => s.side === 'o');
      if (!P || !O) fail.push(tag + ' A both straps should show ' + JSON.stringify(o));
      else { if (P.nm !== 'Hayden Kelly' || P.nn !== 'The Boss' || P.rk !== 'DPNZ #4' || P.av !== '58.4' || !/SEASON/.test(P.ak) || P.skin !== 'l3') fail.push(tag + ' A player strap ' + JSON.stringify(P));
        if (O.rk !== 'DPNZ #2' || O.av !== '61.0' || /SEASON/.test(O.ak) || O.skin !== 'l3') fail.push(tag + ' A opponent strap ' + JSON.stringify(O));
        if (seen.indexOf(P) > seen.indexOf(O)) fail.push(tag + ' A player first'); if (P.hostId !== 'bsCut' || O.hostId !== 'bsCut') fail.push(tag + ' A straps ride the cuts');
        if (P.lt.x > P.host.x + 20 || O.lt.r < O.host.r - 20) fail.push(tag + ' A player bottom-left, opponent bottom-right');
        if (P.clipped && !P.ellipsis) fail.push(tag + ' A name cut without an ellipsis'); fail.push(...inside(P, tag + ' A p'), ...inside(O, tag + ' A o')); }
      await p.waitForTimeout(1200); const l = await left(p); o.left = l; if (l.lt || l.cut || l.st) fail.push(tag + ' A strap left on screen ' + JSON.stringify(l));
      if (p._pe.length) fail.push(tag + ' A page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  }

  // B: nulls show dashes; no quoted nickname = no nickname line; a long name drops a size and never spills
  { const stub = { level: 2, you: { rank: null, label: null, avg: null, avgKind: 'season' }, opp: { rank: null, label: null, avg: null, avgKind: 'rating' } };
    const { ctx, p } = await open({ W: 360, H: 640, stub }); p._shot = 'nulls_360'; await start(p, 3, 'Maximilian Featherstonehaugh');
    const seen = await watch(p, 90000); const P = seen.find(s => s.side === 'p'); out.B = P && { nm: P.nm, nn: P.nn, rk: P.rk, av: P.av, clipped: P.clipped };
    if (!P) fail.push('B no strap'); else { if (P.rk !== '–' || P.av !== '–') fail.push('B a missing number must be a dash ' + JSON.stringify(out.B)); if (P.nn) fail.push('B no nickname line without a quoted nickname');
      if (P.clipped && !P.ellipsis) fail.push('B long name spills'); fail.push(...inside(P, 'B')); }
    await ctx.close(); }

  // C1: the Club outside a final: no strap. C2: the Pro Tour floor: straps alone, no taps, the pull ends them
  { const stub = { level: 1, you: { label: 'Club No. 4', avg: 49.6, avgKind: 'season' }, opp: { label: 'Club No. 1', avg: 47.2, avgKind: 'rating' } };
    const { ctx, p } = await open({ W: 390, H: 844, stub }); await start(p, 1, 'Hayden Kelly'); const seen = await watch(p, 60000); out.C1 = seen.length;
    if (seen.length) fail.push('C1 a club match (not a final) showed a strap'); await ctx.close(); }
  { const stub = { level: 5, you: { label: 'Pro Tour #41', avg: 71.6, avgKind: 'season' }, opp: { label: 'Pro Tour #9', avg: 69.9, avgKind: 'rating' } };
    const { ctx, p } = await open({ W: 390, H: 844, stub, slow: 2 }); p._shot = 'tour_390'; await start(p, 5, 'Hayden Kelly');
    const seen = await watch(p, 90000); const P = seen.find(s => s.side === 'p'), O = seen.find(s => s.side === 'o'); out.C2 = seen.map(s => ({ side: s.side, rk: s.rk, host: s.hostId, pe: s.pe, skin: s.skin }));
    if (!P || !O) fail.push('C2 the Tour floor should show both straps ' + JSON.stringify(out.C2)); else { if (P.hostId !== 'bsStrap' || P.pe !== 'none') fail.push('C2 the Tour straps take no taps ' + JSON.stringify(out.C2)); if (P.skin !== 'l5') fail.push('C2 Tour skin');
      fail.push(...inside(P, 'C2'), ...inside(O, 'C2')); }
    await p.waitForTimeout(800); const l = await left(p); if (l.lt || l.st) fail.push('C2 strap left after the walk-on ' + JSON.stringify(l)); await ctx.close(); }
  { // C3: the pull ends the Tour straps at once
    const stub = { level: 5, you: { label: 'Pro Tour #41', avg: 71.6, avgKind: 'season' }, opp: { label: 'Pro Tour #9', avg: 69.9, avgKind: 'rating' } };
    const { ctx, p } = await open({ W: 390, H: 844, stub, slow: 3 }); await start(p, 5, 'Hayden Kelly');
    let gone = null; await watch(p, 60000, async () => { gone = await p.evaluate(() => new Promise(res => { const t0 = performance.now(); S.pulling = true; const tick = () => { if (!document.getElementById('bsStrap')) { S.pulling = false; res(Math.round(performance.now() - t0)); } else if (performance.now() - t0 > 3000) { S.pulling = false; res(9999); } else requestAnimationFrame(tick); }; tick(); })); });   /* timed in the page: the pull to the strap gone */
    out.C3 = gone; if (gone == null || gone > 500) fail.push('C3 the pull should end the Tour straps within 0.5 s, took ' + gone); await ctx.close(); }

  // D: no TOPS_INTRO in the build: no strap, the cuts run as before, no errors
  { const { ctx, p } = await open({ W: 390, H: 844 }); await p.evaluate(() => { delete window.TOPS_INTRO; }); await start(p, 3, 'Hayden Kelly'); const seen = await watch(p, 90000);
    const cuts = await p.evaluate(() => TOPS_BS_TRACE.filter(t => t[1] === 's4_bs_cut').length); out.D = { straps: seen.length, cuts };
    if (seen.length) fail.push('D strap without Career numbers'); if (cuts < 2) fail.push('D the cuts should still run ' + JSON.stringify(out.D)); if (p._pe.length) fail.push('D page errors ' + p._pe[0]); await ctx.close(); }

  // E: Career's real file on a real DPNZ match: the labels are its own (DPNZ #n or a dash), the skin is DPNZ's
  if (INTRO) { const { ctx, p } = await open({ W: 390, H: 844, real: INTRO }); p._shot = 'real_390';
    await start(p, 3, 'Hayden Kelly'); const seen = await watch(p, 90000); const P = seen.find(s => s.side === 'p'), O = seen.find(s => s.side === 'o');
    const want = await p.evaluate(() => { try { const k = career().circuit, o = TOPS_CIRCUIT.nextOpp(k); return o ? TOPS_INTRO.card(k, { avg: o.avg }) : TOPS_INTRO.now(); } catch (e) { return { err: e.message }; } });
    out.E = { P: P && [P.rk, P.av], O: O && [O.rk, O.av], want };
    if (!P) fail.push('E no strap with Career\'s file ' + JSON.stringify(out.E));
    else if (want && want.you && (P.rk !== (want.you.label || '–') || P.av !== (want.you.avg == null ? '–' : want.you.avg.toFixed(1)))) fail.push('E the strap must show Career\'s numbers ' + JSON.stringify(out.E));
    if (p._pe.length) fail.push('E page errors ' + p._pe[0]); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('s4-bigstage-strap FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 2500)); process.exit(1); }
  console.log('s4-bigstage-strap PASS ' + JSON.stringify(out).slice(0, 1500));
})();
