// The Big Stage, piece 1 (tc/s4stage.js): caller ladder, voice line, crowd reactions. node tests/s4-stage.js [dir] -> PASS/FAIL
//  OFF (?s4=0): no voice line, no TOPS_STAGE. ON, in one-on-one career matches against the computer:
//   Pub: the Barman rings you up ("You're up, Hayden!") before a dart; the Mate calls a 180 and a ton, keeps quiet on a routine visit,
//        and the recorded caller's switch is back on after every call. Club: the Club ref says the score. Regionals: the Pro caller.
//        Trans-Tasman: a missed match dart boos. Tier 5: the floor (quiet) vs the European Tour (the Tour look). Tier 6: the Palace's Referee
//        calls the match. The line sits in the camera pane (under the board pane, above the bug, inside 360 px), a touch on the throwing
//        area clears it at once, control coming back clears it, it takes no touch, and calling a visit draws no random numbers.
//  A real visit (three darts through the game) puts the caller's words on the line.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.woff2$/.test(u) ? 'font/woff2' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const shot = async (p, n) => { if (SH) await p.screenshot({ path: path.join(SH, n + '.png') }); };
  const boot = async (qs, W, H, tier, s3) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(([t, s3]) => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[t]; window.__lines = []; beginMatch({ mode: 'career', tier: t, p0: 'Hayden', oppKey: n.oppKey, oppName: t >= 6 ? 'Phil Hona' : t >= 3 ? 'Jonno Bell' : 'Big Mal', oppAvg: T.avg, legs: T.legs, start: 501 }); if (s3) S.s3 = s3; }, [tier, s3 || null]);
    // the Barman's line comes ~0.9 s after the match starts, before any dart
    let bar = null; if (qs.indexOf('s4=1') >= 0) { const t0 = Date.now(); while (Date.now() - t0 < 30000) { bar = await p.evaluate(() => { const l = window.TOPS_STAGE && TOPS_STAGE._log.find(x => x.role === 'barman'); const e = document.getElementById('s4vl'); return l ? { who: e && e.firstChild.textContent, t: l.text, vis: !!(e && e.classList.contains('show')), darts: S.p.map(p => p.darts || 0) } : null; }); if (bar) break; await p.waitForTimeout(150); } }
    const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 90000) { st = await p.evaluate(() => { try { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    if (st !== 'my') fail.push(`${qs} ${tier}: never reached my turn (${st})`);
    await p.waitForTimeout(800); return { ctx, p, pe, bar };
  };
  // call a visit as the game does at the end of one: who threw, what they scored, and the state before it
  const call = (p, o) => p.evaluate(o => { const need = Math.ceil(S.bestOf / 2); TOPS_STAGE.hide(true); S.cur = o.cur || 0; S.busy = true; S.visitStart = o.start || 301; S.lastMissDbl = !!o.miss;
    if (o.legs != null) S.p[S.cur].legs = o.legs === 'm' ? need - 1 : o.legs === 'w' ? need : o.legs; const n0 = TOPS_STAGE._log.length, r0 = window.__rnd || 0, cal0 = AU.caller;
    const mr = Math.random; let draws = 0; Math.random = function () { draws++; return mr.call(Math); };
    try { callVisit(o.total, o.ctx); } finally { Math.random = mr; }
    const e = document.getElementById('s4vl'), vis = !!(e && e.classList.contains('show'));
    return { who: vis ? e.firstChild.textContent : null, t: vis ? e.lastChild.textContent : null, log: TOPS_STAGE._log.slice(n0).map(x => x.k + (x.k === 'crowd' ? ':' + x.k2 : '')), crowd: TOPS_STAGE._log.slice(n0).filter(x => x.k === 'crowd').map(x => x.k2 || x.k), draws, caller: AU.caller === cal0, stage: TOPS_STAGE.stage() }; }, o);
  const geo = p => p.evaluate(() => { const e = document.getElementById('s4vl'), k = e.getBoundingClientRect(), pa = document.getElementById('pullArea').getBoundingClientRect(), bug = document.getElementById('s4bug').getBoundingClientRect(), top = document.querySelector('#hud .top').getBoundingClientRect();
    const hit = document.elementFromPoint((k.left + k.right) / 2, (k.top + k.bottom) / 2); return { l: Math.round(k.left), t: Math.round(k.top), r: Math.round(k.right), b: Math.round(k.bottom), w: Math.round(k.width), pa: Math.round(pa.top), bug: Math.round(bug.top), top: Math.round(top.bottom), W: innerWidth, takes: !!(hit && hit.closest('#s4vl')), op: getComputedStyle(e).opacity }; });

  // ---- OFF ----
  { const { ctx, p, pe } = await boot('?s4=0', 390, 844, 0); out.off = await p.evaluate(() => ({ api: !!window.TOPS_STAGE, el: !!document.getElementById('s4vl') }));
    if (out.off.api || out.off.el) fail.push('OFF ' + JSON.stringify(out.off)); if (pe.length) fail.push('OFF page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // ---- Pub (360): Barman, Mate, quiet on routine, the line's place, touch clears ----
  { const { ctx, p, pe, bar } = await boot('?s4=1', 360, 740, 0); const o = out.pub = { bar };
    if (!bar || bar.who !== 'Barman' || !bar.vis || !/You’re up, Hayden!/.test(bar.t) || bar.darts.some(x => x)) fail.push('Pub barman ' + JSON.stringify(bar) + ' ' + JSON.stringify(await p.evaluate(() => TOPS_STAGE._log.slice(0, 3))));
    o.s180 = await call(p, { total: 180 }); if (o.s180.stage !== 'pub' || o.s180.who !== 'Mate' || !/Ton-eighty|One-eighty|Maximum/.test(o.s180.t) || !o.s180.caller || o.s180.draws) fail.push('Pub 180 ' + JSON.stringify(o.s180));
    await shot(p, 'bs_pub_180_360'); o.geo = await geo(p); const g = o.geo;
    if (!(g.t >= g.pa && g.b <= g.bug && g.r <= g.W - 8 && g.l >= 8 && g.w <= 330 && !g.takes)) fail.push('Pub line place ' + JSON.stringify(g));
    o.ton = await call(p, { total: 140 }); if (o.ton.who !== 'Mate' || !/Ton-forty/.test(o.ton.t)) fail.push('Pub ton ' + JSON.stringify(o.ton));
    o.routine = await call(p, { total: 45 }); if (o.routine.who) fail.push('Pub routine should be quiet ' + JSON.stringify(o.routine));
    o.theirs = await call(p, { total: 85, cur: 1 }); if (o.theirs.who) fail.push('Pub their routine ' + JSON.stringify(o.theirs));
    o.gs = await call(p, { ctx: 'gameshot', legs: 1, start: 40 }); if (o.gs.who !== 'Mate' || !/Game shot/.test(o.gs.t)) fail.push('Pub game shot ' + JSON.stringify(o.gs));
    // a touch on the throwing area clears it at once
    await call(p, { total: 180 }); const pa = await p.evaluate(() => { const k = document.getElementById('pullArea').getBoundingClientRect(); return { x: (k.left + k.right) / 2, y: k.top + 60 }; });
    await p.evaluate(() => { S.busy = false; }); await p.dispatchEvent('#pullArea', 'pointerdown', { clientX: pa.x, clientY: pa.y, bubbles: true });
    o.touch = await p.evaluate(() => { const e = document.getElementById('s4vl'); return { show: e.classList.contains('show'), op: getComputedStyle(e).opacity }; });
    if (o.touch.show || +o.touch.op > .05) fail.push('Pub touch did not clear the line ' + JSON.stringify(o.touch));
    if (pe.length) fail.push('Pub page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // ---- Club (390): the Club ref; a real visit through the game; control back clears ----
  { const { ctx, p, pe, bar } = await boot('?s4=1', 390, 844, 1); const o = out.club = { bar };
    if (bar) fail.push('Club: no barman ' + JSON.stringify(bar));
    o.v26 = await call(p, { total: 26 }); if (o.v26.stage !== 'club' || o.v26.who !== 'Club ref' || o.v26.t !== 'Twenty-six.' || o.v26.draws) fail.push('Club 26 ' + JSON.stringify(o.v26));
    o.bust = await call(p, { ctx: 'bust' }); if (o.bust.t !== 'No score.') fail.push('Club bust ' + JSON.stringify(o.bust));
    await p.evaluate(() => { TOPS_STAGE.hide(true); S.busy = false; S.cur = 0; S.dart = 1; S.visit = []; S.p[0].score = 501; S.visitStart = 501; });
    // three real darts
    for (let i = 0; i < 3; i++) { await p.evaluate(() => { S.busy = true; land(0, 0.06); }); const t0 = Date.now(); while (Date.now() - t0 < 6000) { const k = await p.evaluate(() => (S.cur === 0 && !S.busy) || S.cur === 1); if (k) break; await p.waitForTimeout(100); } }
    const t0 = Date.now(); let real = null; while (Date.now() - t0 < 3000) { real = await p.evaluate(() => { const e = document.getElementById('s4vl'); return e.classList.contains('show') ? { who: e.firstChild.textContent, t: e.lastChild.textContent } : null; }); if (real) break; await p.waitForTimeout(100); }
    o.real = real; if (!real || real.who !== 'Club ref' || !/\.$|!$/.test(real.t)) fail.push('Club real visit ' + JSON.stringify(real));
    await shot(p, 'bs_club_390');
    // control back to me after the line has had its time: gone
    await call(p, { total: 60, cur: 1 }); await p.waitForTimeout(1300); o.back = await p.evaluate(() => { S.cur = 0; S.busy = false; try { startTurn(); } catch (e) {} const e = document.getElementById('s4vl'); return e.classList.contains('show'); });
    if (o.back) fail.push('Club: line still up when control came back');
    if (pe.length) fail.push('Club page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // ---- Regionals, Trans-Tasman, tier 5 floor/tour, the Palace ----
  { const { ctx, p, pe } = await boot('?s4=1', 390, 844, 3); out.reg = await call(p, { total: 100 }); if (out.reg.stage !== 'regional' || out.reg.who !== 'Pro caller' || out.reg.t !== 'One hundred.') fail.push('Regional ' + JSON.stringify(out.reg));
    if (pe.length) fail.push('Regional page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p, pe } = await boot('?s4=1', 390, 844, 4); const o = out.tt = {};
    o.miss = await call(p, { total: 20, legs: 'm', start: 40, miss: true }); if (o.miss.stage !== 'tasman' || o.miss.crowd.indexOf('boo') < 0) fail.push('Trans-Tasman missed match dart ' + JSON.stringify(o.miss));
    o.hit = await call(p, { total: 20, legs: 0, start: 40, miss: true }); if (o.hit.crowd.length) fail.push('Trans-Tasman: not a match dart ' + JSON.stringify(o.hit));
    await shot(p, 'bs_tt_390'); if (pe.length) fail.push('TT page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p, pe } = await boot('?s4=1', 390, 844, 5, { id: 'pt_floor', round: 'L64', level: 6 }); out.floor = await p.evaluate(() => TOPS_STAGE.stage());
    out.euro = await p.evaluate(() => { S.s3.id = 'pt_euro'; return TOPS_STAGE.stage(); }); if (out.floor !== 'floor' || out.euro !== 'tour') fail.push('tier 5 ' + out.floor + '/' + out.euro); await ctx.close(); }
  { const { ctx, p, pe } = await boot('?s4=1', 360, 740, 6, { id: 'worlds', round: 'F', level: 6 }); const o = out.pal = {};
    o.gs = await call(p, { ctx: 'gameshot', legs: 'w', start: 81 }); if (o.gs.stage !== 'palace' || o.gs.who !== 'Referee' || o.gs.t !== 'Game shot, and the match!') fail.push('Palace ' + JSON.stringify(o.gs));
    await shot(p, 'bs_pal_360'); o.tv = await p.evaluate(() => { S.s3.id = 'pl_night'; return TOPS_STAGE.stage(); }); if (o.tv !== 'tour') fail.push('Premier League night should be the Tour look ' + o.tv);
    if (pe.length) fail.push('Palace page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }

  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-stage'); })();
