// S4 match screen (tc/s4bug.js): the TV score bug, behind the S4 flag. node tests/s4-bug.js [dir]  -> PASS/FAIL
// OFF: nothing changes (no body.s4m, no bug). ON, at 390, 360 and 430, in a career match against the computer:
//   the bug shows both players, legs and score left exactly as the game state has them; the board pane carries no text (HR chip and
//   route bar gone); nothing in the bug is wider than the screen or clipped; the opponent's turn never shows my route; the accent-filled
//   MATCH DART foot shows only on my own one-dart chance to win the match; the Routes button opens the routes sheet above the bug and is
//   at least 36 px tall to a finger; the hold area still gets touches where the bug overlaps it; rendering the bug draws no random numbers
//   and changes no game state (so throws stay identical); aiming writes nothing to the page; real visits keep the bug in step.
// 24 Dec (look-hud): it reads the score bug, so it asks for it by name (hud=0, look=0); it had failed since the HUD became the default. The dock's own test is s4-hud.js.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.woff2$/.test(u) ? 'font/woff2' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const shot = async (p, n) => { if (SH) await p.screenshot({ path: path.join(SH, n + '.png') }); };
  const boot = async (qs, W, H, tier) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(t => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[t]; beginMatch({ mode: 'career', tier: t, p0: 'Hayden', oppKey: n.oppKey, oppName: t >= 6 ? 'Phil Hona' : t >= 3 ? 'Jonno Bell' : 'Big Mal', oppAvg: T.avg, legs: T.legs, start: 501 }); }, tier);
    const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 90000) { st = await p.evaluate(() => { try { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    if (st !== 'my') fail.push(`${qs} ${W}: never reached my turn (${st})`);
    await p.evaluate(() => { document.querySelectorAll('#s4Intro').forEach(e => e.remove()); document.querySelectorAll('.callout.show').forEach(e => e.classList.remove('show')); });   /* the match card waits for a tap on a slow machine */
    await p.waitForTimeout(1200); return { ctx, p, pe };
  };
  // put the match into a state (my throw unless cur given) and redraw through the game's own updateUI/renderRoutes
  const set = (p, o) => p.evaluate(o => { const need = Math.ceil(S.bestOf / 2); S.p[0].score = o.a; S.p[1].score = o.b; S.p[0].legs = o.la === 'm' ? need - 1 : o.la; S.p[1].legs = o.lb === 'm' ? need - 1 : o.lb;
    S.p[0].darts = 30; S.p[0].pts = 800; S.p[1].darts = 30; S.p[1].pts = 820; S.cur = o.cur || 0; S.dart = 1 + (o.visit || []).length; S.visit = o.visit || []; S.busy = false; S.plan = null;
    S.lastRec = o.lt == null ? null : { who: S.p[1].disp || S.p[1].name, labels: [], tot: o.lt, rem: o.b, bust: !!o.lbust, won: false }; updateUI(); try { renderRoutes(); } catch (e) {} }, o);
  const read = p => p.evaluate(() => { const bug = document.getElementById('s4bug'), q = s => bug && bug.querySelector(s), r = e => { const k = e.getBoundingClientRect(); return [k.left, k.top, k.right, k.bottom]; };
    const vis = e => { if (!e) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .05 && e.getClientRects().length > 0; };
    const pa = document.getElementById('pullArea').getBoundingClientRect(), top = document.querySelector('#hud .top').getBoundingClientRect();
    // text in the board pane (between the top strip and the player pane), outside the routes sheet
    const boardTxt = [...document.querySelectorAll('#hud *, #routes *, #banter, #intro *')].filter(e => vis(e) && !e.closest('#hud .top') && !e.closest('.rt-list') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).filter(e => { const k = e.getBoundingClientRect(); return k.bottom > top.bottom + 2 && k.top < pa.top - 2 && k.width > 0; }).map(e => (e.id || e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 20));
    const wide = bug ? [...bug.querySelectorAll('*')].filter(e => { const k = e.getBoundingClientRect(); return k.width && (k.right > innerWidth + .5 || k.left < -.5); }).map(e => e.className) : [];
    const cut = bug ? [...bug.querySelectorAll('.bft, .bnm small, .bsc, .bn, .bhdr .bt')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + ':' + e.textContent.slice(0, 24)) : [];
    const rows = bug ? [...bug.querySelectorAll('.brow')].map(r => ({ nm: r.querySelector('.bnm b').textContent, lg: r.querySelector('.bn').textContent, sc: r.querySelector('.bsc').textContent, on: r.classList.contains('on') })) : [];
    const rtb = q('.brtb'); let rtbHit = null; if (rtb && vis(rtb)) { const k = rtb.getBoundingClientRect(), cx = (k.left + k.right) / 2; const hit = y => { const e = document.elementFromPoint(cx, y); return !!(e && e.closest('.brtb')); }; let lo = k.top, hi = k.bottom; while (lo > k.top - 20 && hit(lo - 1)) lo--; while (hi < k.bottom + 20 && hit(hi + 1)) hi++; rtbHit = Math.round(hi - lo); }
    const bb = bug && bug.getBoundingClientRect(), padY = bb ? Math.min(pa.bottom - 2, bb.top + 6) : 0, padHit = bb && bb.top < pa.bottom ? (() => { const e = document.elementFromPoint(innerWidth / 2, padY); return e ? (e.id || e.className) : null; })() : 'no overlap';
    return { s4m: document.body.classList.contains('s4m'), bug: !!bug && vis(bug), cls: bug ? bug.className : '', hdr: q('.bhdr .bt') ? q('.bhdr .bt').textContent : '', ev: (document.querySelector('.s4m-ev') || {}).textContent || '', rows, ft: q('.bft') ? q('.bft').className : '', ftTxt: q('.bft') ? q('.bft').textContent.replace(/\s+/g, ' ').trim() : '',
      myRoute: !!q('.bft .bco:not(.op)'), oppNeed: !!q('.bft .bco.op'), last: q('.blv') ? q('.blv').textContent : '', hr: !!q('.bhr'), boardTxt, wide, cut, rtb: !!rtb, rtbHit, padHit, bugTop: bb ? Math.round(bb.top) : 0, paBottom: Math.round(pa.bottom),
      old: { sb: vis(document.querySelector('#hud .sb')), pulse: vis(document.querySelector('#hud .pulse')), rtbar: vis(document.querySelector('#routes .rt-bar')) } }; });

  // ---- OFF: the flag is off, nothing changes ----
  { const { ctx, p, pe } = await boot('?s4=0', 390, 844, 3); await set(p, { a: 96, b: 140, la: 1, lb: 1, lt: 121 }); const o = await read(p); out.off = { s4m: o.s4m, bug: o.bug, sb: o.old.sb };
    if (o.s4m || o.bug || !o.old.sb) fail.push('OFF: ' + JSON.stringify(out.off)); if (pe.length) fail.push('OFF page errors ' + pe.slice(0, 2).join(' | ')); await shot(p, 'ms_off_390'); await ctx.close(); }

  for (const [W, H, tier] of [[390, 844, 3], [360, 740, 6], [430, 932, 0]]) {
    const { ctx, p, pe } = await boot('?s4=1&hud=0&look=0', W, H, tier); const k = `on${W}`; const o = out[k] = {};
    const chk = (nm, r, want) => { const bad = []; if (!r.s4m || !r.bug) bad.push('bug not showing'); if (r.old.sb || r.old.pulse || r.old.rtbar) bad.push('old pieces still showing ' + JSON.stringify(r.old)); if (r.boardTxt.length) bad.push('text on the board pane ' + r.boardTxt.join(',')); if (r.wide.length) bad.push('wider than the screen ' + r.wide.join(',')); if (r.cut.length) bad.push('clipped ' + r.cut.join(','));
      if (want) for (const [kk, v] of Object.entries(want)) { const got = typeof v === 'function' ? v(r) : r[kk] === v; if (!got) bad.push(kk + ' = ' + JSON.stringify(r[kk])); }
      if (bad.length) fail.push(`ON ${W} ${nm}: ` + bad.join('; ')); };
    const rowsOk = s => r => r.rows.length === 2 && r.rows[0].sc === String(s.a) && r.rows[1].sc === String(s.b) && r.rows[0].on === !s.cur && r.rows[1].on === !!s.cur;
    // mid-leg, my throw: no route, no gold, the opponent's last visit on his row, my heart rate on mine
    let s = { a: 261, b: 301, la: 1, lb: 0, lt: 85 }; await set(p, s); let r = await read(p); o.mid = { hdr: r.hdr, ev: r.ev, ft: r.ftTxt, last: r.last, bugTop: r.bugTop, padHit: r.padHit };
    chk('mid', r, { rows: rowsOk(s), ft: x => !/\bpr\b/.test(x.ft), myRoute: false, last: x => /85/.test(x.last), hr: true, padHit: x => x.padHit === 'no overlap' || /pullPad|pa-pad/.test(x.padHit) }); await shot(p, `ms_mid_${W}`);
    // aiming writes nothing to the page: drag on the board for ~1.5 s and watch the bug and the body class
    await p.evaluate(() => { window.__mut = 0; const s4 = c => (c || '').split(/\s+/).filter(x => /^s4m/.test(x)).sort().join(' '); const mo = new MutationObserver(m => { m.forEach(x => { if (x.target === document.body) { if (x.attributeName === 'class' ? s4(x.oldValue) !== s4(document.body.className) : true) window.__mut++; } else window.__mut++; }); });
      mo.observe(document.getElementById('s4bug'), { subtree: true, childList: true, characterData: true, attributes: true }); mo.observe(document.body, { attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style'] }); window.__mo = mo; });
    await p.mouse.move(W * .4, 180); await p.mouse.down(); for (let i = 0; i < 15; i++) { await p.mouse.move(W * .4 + i * 4, 180 + (i % 5) * 6); await p.waitForTimeout(100); } await p.mouse.up(); await p.waitForTimeout(300);
    o.aimWrites = await p.evaluate(() => { window.__mo.disconnect(); return window.__mut; }); if (o.aimWrites) fail.push(`ON ${W}: aiming wrote to the bug/page ${o.aimWrites} times`);
    // rendering draws no random numbers and changes no game state
    o.pure = await p.evaluate(() => { const snap = () => JSON.stringify({ p: S.p.map(x => [x.score, x.legs, x.darts, x.pts, x.t180]), cur: S.cur, dart: S.dart, visit: S.visit, plan: S.plan, aim: S.aim, sway: S.sway, hr: S.hr, ro: !!(window.LOOK && LOOK.routesOpen), pref: save.prefDbl });
      const R = Math.random; let n = 0; Math.random = function () { n++; return R.apply(this, arguments); }; const a = snap(); for (let i = 0; i < 5; i++) TOPS_S4BUG.render(); const b2 = snap(); Math.random = R; return { rand: n, same: a === b2 }; });
    if (o.pure.rand || !o.pure.same) fail.push(`ON ${W}: rendering touched the game ${JSON.stringify(o.pure)}`);
    // on a finish: my route with the double last, and Routes opens the sheet above the bug
    s = { a: 96, b: 140, la: 1, lb: 1, lt: 121 }; await set(p, s); r = await read(p); o.checkout = { ft: r.ftTxt, rtbHit: r.rtbHit };
    chk('checkout', r, { rows: rowsOk(s), myRoute: true, ft: x => !/\bpr\b/.test(x.ft), rtb: true, rtbHit: x => x.rtbHit >= 36 }); await shot(p, `ms_checkout_${W}`);
    if (r.rtb) { await p.evaluate(() => document.querySelector('#s4bug .brtb').click()); await p.waitForTimeout(300);
      o.sheet = await p.evaluate(() => { const l = document.querySelector('#routes .rt-list'), bug = document.getElementById('s4bug').getBoundingClientRect(); if (!l) return { list: false }; const k = l.getBoundingClientRect(); return { list: getComputedStyle(l).display !== 'none' && k.height > 0, above: k.bottom <= bug.top + 1, inside: k.left >= 0 && k.right <= innerWidth, open: !!LOOK.routesOpen }; });
      if (!o.sheet.list || !o.sheet.above || !o.sheet.inside || !o.sheet.open) fail.push(`ON ${W}: routes sheet ${JSON.stringify(o.sheet)}`); await shot(p, `ms_routes_${W}`);
      await p.evaluate(() => document.querySelector('#s4bug .brtb').click()); await p.waitForTimeout(200); if (await p.evaluate(() => !!LOOK.routesOpen)) fail.push(`ON ${W}: Routes did not close`); }
    // one-dart finish but not for the match: no gold
    s = { a: 40, b: 56, la: 0, lb: 0, lt: 60 }; await set(p, s); r = await read(p); chk('one-dart, not the match', r, { ft: x => !/\bpr\b/.test(x.ft) });
    // my match dart: the gold foot with the one double
    s = { a: 40, b: 56, la: 'm', lb: 'm', lt: 105 }; await set(p, s); r = await read(p); o.match = { ft: r.ftTxt }; chk('match dart', r, { rows: rowsOk(s), ft: x => /\bpr\b/.test(x.ft) && /D20/.test(x.ftTxt) && /match dart/i.test(x.ftTxt) }); await shot(p, `ms_match_${W}`);
    // their throw: never my route; their need; on their own match dart a dark foot with the accent edge, never gold
    s = { a: 40, b: 56, la: 'm', lb: 'm', cur: 1, visit: [{ label: '20', v: 20, bust: false }] }; await set(p, s); r = await read(p); o.opp = { ft: r.ftTxt };
    chk('opponent', r, { rows: rowsOk(s), myRoute: false, oppNeed: true, ft: x => !/\bpr\b/.test(x.ft) && /throwing/i.test(x.ftTxt) && /2 darts left/.test(x.ftTxt) }); await shot(p, `ms_opp_${W}`);
    s = { a: 40, b: 32, la: 'm', lb: 'm', cur: 1 }; await set(p, s); r = await read(p); chk('opponent match dart', r, { myRoute: false, ft: x => /\bop\b/.test(x.ft) && !/\bpr\b/.test(x.ft) && /for the match/i.test(x.ftTxt) });
    // a bust: the slot says BUST and so does his last visit
    s = { a: 96, b: 140, la: 0, lb: 0, lt: 0, lbust: true, visit: [{ label: 'T20', v: 60, bust: false }, { label: 'T20', v: 60, bust: true }] }; await set(p, s); r = await read(p); chk('bust', r, { ftTxt: x => /BUST/.test(x.ftTxt), last: x => /BUST/.test(x.last) });
    // the title and strip name a Circuit event and its round
    await p.evaluate(() => { S.s3 = { id: 'dpnz_ham', round: 'L16' }; updateUI(); }); r = await read(p); o.circuit = { hdr: r.hdr, ev: r.ev }; if (!/DPNZ Tour/.test(r.hdr) || !/Hamilton/.test(r.ev) || !/Last 16/.test(r.ev)) fail.push(`ON ${W}: circuit names ${JSON.stringify(o.circuit)}`); await p.evaluate(() => { delete S.s3; updateUI(); });
    // sets (Career's tc/formats.js keeps them in S.s4.sets): a SETS column, the set in the title, SET DART vs MATCH DART, and the formats chip hidden
    if (!(await p.evaluate(() => !!window.TOPS_BOARDS))) o.sets = await p.evaluate(() => { const ft = () => { const e = document.querySelector('#s4bug .bft'); return e ? (e.classList.contains('pr') ? 'PR ' : '') + e.textContent.replace(/\s+/g, ' ').trim() : ''; };
      S.s4 = Object.assign({}, S.s4 || {}, { sets: { legs: 3, toWin: 3, won: [1, 2], setNo: 4 } }); S.p[0].legs = 2; S.p[1].legs = 1; S.p[0].score = 40; S.p[1].score = 100; S.cur = 0; S.visit = []; S.dart = 1; updateUI();
      const a = { cols: [...document.querySelectorAll('#s4bug .bhdr .bc')].map(e => e.textContent).join(','), hdr: document.querySelector('#s4bug .bhdr .bt').textContent, sets: [...document.querySelectorAll('#s4bug .brow .bn.s')].map(e => e.textContent).join('-'), ft: ft() };
      S.s4.sets.won = [2, 1]; updateUI(); a.ft2 = ft(); const chip = document.getElementById('s4Chip'); a.chip = !!(chip && getComputedStyle(chip).display !== 'none' && !chip.hidden);
      S.s4.pair = { names: ['A', 'B'] }; updateUI(); a.pairsOff = !document.body.classList.contains('s4m'); delete S.s4; updateUI(); return a; });
    if (o.sets && (o.sets.cols !== 'SETS,LEGS,LEFT' || !/Set 4/.test(o.sets.hdr) || o.sets.sets !== '1-2' || !/^PR Set dart/.test(o.sets.ft) || !/^PR Match dart/.test(o.sets.ft2) || o.sets.chip || !o.sets.pairsOff)) fail.push(`ON ${W}: sets ${JSON.stringify(o.sets)}`);
    // real visits: throw for real and let the computer answer; the bug follows the game
    await set(p, { a: 501, b: 501, la: 0, lb: 0 }); let steps = 0, mism = 0;
    for (let i = 0; i < 60 && steps < 2; i++) { const st = await p.evaluate(() => { if (S.done) return 'done'; if (S.cur === 0 && !S.busy) { S.busy = true; land(gauss() * 25, -90 + gauss() * 25); return 'threw'; } return 'wait'; });
      if (st === 'done') break; await p.waitForTimeout(st === 'threw' ? 700 : 500); const m = await p.evaluate(() => { const r = [...document.querySelectorAll('#s4bug .brow .bsc')].map(e => +e.textContent); return r[0] === S.p[0].score && r[1] === S.p[1].score ? 0 : 1; }); mism += m;
      if (await p.evaluate(() => S.cur === 0 && S.visit.length === 0)) steps++; }
    o.real = { steps, mism }; if (mism) fail.push(`ON ${W}: bug out of step with the game ${JSON.stringify(o.real)}`);
    o.pe = pe.slice(0, 3); if (pe.length) fail.push(`ON ${W}: page errors ` + pe.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(JSON.stringify(out).slice(0, 2500));
  console.log(fail.length ? 's4-bug FAIL: ' + fail.join('; ') : 's4-bug PASS (bug, board pane clear, no clipping 360/390/430, routes, match-dart gold rule, opponent never shows my route, pure render, no writes while aiming, real visits)');
  process.exit(fail.length ? 1 : 0);
})();
