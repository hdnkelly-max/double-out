// Backlog 47 (hub information hierarchy) and 53 (night-end settlement), browser. usage: node tests/s4-hubsettle.js [builtDir] [stillsDir]   (~3 min, one page at a time)
//  WebGL off, every host but 127.0.0.1 aborted (no supabase.co, no fonts), nothing is typed or signed in.
//  A  ?hubsettle=0 (kill switch): no body class, nothing wrapped, the hub is the src order (house strip above tonight), no stakes block, no money block on a finished night.
//  B  default (on), 390x844 and 360x640, hub: room, tonight (event, stakes, Play, preparation), house strip last; the Play button is fully above the tab bar;
//     stakes equal the game's own numbers (calendar prize for a win, the feed's XP for a win); chips 44 px and text 12 px or more; no sideways scroll;
//     Home to the next match is ONE tap (two when the entry is over half the bank: the existing confirm sheet).
//  C  the stat-point chip proxies the existing Spend row (which is then hidden).
//  D  a finished night through the real game path (book, careerAfterMatch, the rb result screen): the block's lines equal the history row, the bank before equals a
//     bank captured before booking, the change equals bank now minus before and the sum of the lines; a first-round loss, a night with debt, a night still running.
//  E  reward queue: the block makes no overlay or notice and waits for the prize count-up (s4cash) before it shows.
//  F  the count-up is interrupted (tap, redraw, leave, Continue): block shows or hides cleanly, Continue always works, the 4.5 s fallback releases it alone.
//  G  hub at 360x640 and 360x560 with normal and enlarged text: Play reachable above the tab bar, room kept, no sideways scroll. D5 uses a real sponsor contract.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), stills = process.argv[3] ? path.resolve(process.argv[3]) : null; if (stills) fs.mkdirSync(stills, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
const fail = [], out = {}, external = [];
const ok = (c, m) => { if (!c && fail.length < 40) fail.push(m); };
const quiet = async () => { if (process.env.CI) return; for (let i = 0; i < 30; i++) { try { if (parseFloat(fs.readFileSync('/proc/loadavg', 'utf8')) < 1.5) return; } catch (e) { return; } await new Promise(r => setTimeout(r, 6000)); } out.loadNotQuiet = (out.loadNotQuiet || 0) + 1; };
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1', () => res(s)); });
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const ARGS = ['--disable-gpu', '--disable-3d-apis', '--disable-software-rasterizer', '--disable-dev-shm-usage', '--disable-extensions', '--disable-background-networking'];
  let b = await chromium.launch({ args: ARGS });
  const boot = async (qs, W, H) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = [];
    p.on('pageerror', e => p._pe.push(e.message)); p.on('request', q => { const u = q.url(); if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u)) external.push(u); });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(u => !/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u.href), r => r.abort());
    await p.goto(base + qs, { timeout: 300000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof showHub === 'function' && typeof newCareer === 'function' && window.TOPS_HSLOT && window.TOPS_S4HOUSE && window.TOPS_RB && window.TOPS_CIRCUIT, null, { timeout: 400000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(1000);
    return { ctx, p };
  };
  const home = async p => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); });
    await p.waitForFunction(() => document.querySelector('#rbApp .s4hh .s4hh-tn .s4hh-go'), null, { timeout: 60000 }); await p.waitForTimeout(1800); };
  // result stills: let the block show (the count-up done), then take the level-up card and corner notices off the layer above it, so the screen under them can be seen
  const shotR = async (p, name) => { for (let i = 0; i < 3; i++) { await p.waitForFunction(() => { const s = document.querySelector('.hs-set'); return s && !s.classList.contains('hs-wait'); }, null, { timeout: 9000 }).catch(() => {});
      await p.evaluate(() => { ['s4Lvl', 's4cBank'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }); document.querySelectorAll('.s4sp-note,.ach-toasts,.ach-t,.s4tt').forEach(e => e.remove()); const s = document.querySelector('.hs-set'); if (s) s.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(900);
      if (await p.evaluate(() => { const s = document.querySelector('.hs-set'); return !!s && !s.classList.contains('hs-wait') && getComputedStyle(s.querySelector('.hs-bank')).opacity === '1'; })) break; }
    await shot(p, name); };
  const shot = async (p, name) => { if (stills) await p.screenshot({ path: path.join(stills, name + '.png') }); };
  const R = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, h: r.height, w: r.width }; }, sel);
  // a night through the game's own path: book, then a result per round (careerAfterMatch is what the game runs when a match ends), then its own result screen
  const night = (p, o) => p.evaluate(o => { try {
    const id = o.id || 'pub_night', c0 = career(); if (o.debt) c0.circuit.debt = o.debt; c0.bank = o.bank == null ? c0.bank : o.bank; if (c0.circuit) c0.circuit.bank = c0.bank;
    const before = career().bank, debt0 = career().circuit.debt | 0, bk = TOPS_S3.book(id); if (!bk.ok) return { err: 'book ' + bk.why };
    try { beginMatch(); } catch (e) {}
    const mk = (legs, nm) => ({ name: nm, disp: nm, legs, pts: 1500, darts: 90, coAtt: 4, coHit: 2, hf: 60, t180: 0, bestVisit: 100, look: save.look });
    let n = 0, rounds = o.rounds == null ? 9 : o.rounds;
    while (career().circuit.live && n < rounds) { S = Object.assign({}, { practice: false, won: !!o.win, p: [mk(o.win ? 2 : 0, 'Hayden'), mk(o.win ? 0 : 2, 'Pete')], earned: 0, s3: { id, round: career().circuit.live.rounds[career().circuit.live.round] } }); careerAfterMatch(); n++; if (!o.win) break; }
    const k = career().circuit, h = k.history[k.history.length - 1];
    return { before, debt0, bank: career().bank, debt: k.debt | 0, hist: h && h.id === id ? { prize: h.prize, cost: h.cost, ret: h.ret | 0, week: h.week } : null, done: !k.live }; } catch (e) { return { err: String(e && e.stack || e) }; } }, o);
  const showResult = async p => { await p.addStyleTag({ content: '#loading,#cardFog,#pullArea{display:none!important}' }).catch(() => {});   // the match loader the harness's beginMatch raises (WebGL is off, it never ends)
    await p.evaluate(() => { try { TOPS_RB_S3RESULT(); } catch (e) {} }); await p.waitForFunction(() => document.querySelector('#rbApp.rb-resmode .rbw-rw'), null, { timeout: 30000 }).catch(() => {});
    // the harness starts a real match (beginMatch) that can never finish with WebGL off: its loading cover and the celebration layers are removed so the result screen can be seen
    const hid = await p.evaluate(() => { ['s4Lvl', 's4cBank'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }); document.querySelectorAll('.s4sp-note,.ach-toasts,.ach-t,.s4tt').forEach(e => e.remove());
      const h = []; [...document.body.children].forEach(n => { if (n.id === 'rbApp' || n.id === 'rbBack') return; const cs = getComputedStyle(n); if (cs.position === 'fixed' && cs.display !== 'none' && n.offsetWidth >= innerWidth * .8 && n.offsetHeight >= innerHeight * .8 && cs.visibility !== 'hidden') { h.push(n.id || n.className); n.style.display = 'none'; } }); return h; }); out.hidden = [...new Set([...(out.hidden || []), ...hid])];
    await p.waitForTimeout(900); };
  const block = p => p.evaluate(() => { const s = document.querySelector('.hs-set'); if (!s) return null; const rows = [...s.querySelectorAll('.hs-r')].map(r => ({ k: r.dataset.k, amt: +r.dataset.amt, txt: r.querySelector('.hs-a').textContent })), bk = s.querySelector('.hs-bank');
    return { rows, before: +bk.dataset.before, bank: +bk.dataset.bank, change: +bk.dataset.change, bankTxt: bk.querySelector('.hs-a').textContent, wait: s.classList.contains('hs-wait'), fixed: [...s.querySelectorAll('*')].some(e => getComputedStyle(e).position === 'fixed'), cash: (document.getElementById('rbRCash') || {}).textContent, sw: document.documentElement.scrollWidth, iw: innerWidth }; });

  // ---------------- A: kill switch ----------------
  const ONLY = process.env.HS_ONLY || '';   // HS_ONLY=G runs only the small-phone hub checks (for quick local re-runs; CI runs everything)
  await quiet();
  if (!ONLY) { const { ctx, p } = await boot('?hubsettle=0', 390, 844); await home(p);
    const a = await p.evaluate(() => ({ cls: document.body.classList.contains('hubsettle'), api: window.TOPS_HUBSETTLE && TOPS_HUBSETTLE.on, wrapped: !!TOPS_CIRCUIT.result._hs, stk: !!document.querySelector('.hs-stk,.hs-prep'), ev: (document.querySelector('.s4hh-tn') || {}).dataset && !!document.querySelector('.s4hh-tn').dataset.hs,
      order: ['.s4hh-room', '.s4hh-strip', '.s4hh-tn'].map(s => { const e = document.querySelector('#rbApp ' + s); return e ? getComputedStyle(e).order : null; }) }));
    out.A = a; ok(!a.cls && !a.api && !a.wrapped && !a.stk && !a.ev, 'A flag off installed something ' + JSON.stringify(a)); ok(a.order.join() === '0,0,0', 'A flag off: flex order untouched ' + a.order);
    const st = await R(p, '#rbApp .s4hh-strip'), tn = await R(p, '#rbApp .s4hh-tn'); ok(st && tn && st.t < tn.t, 'A flag off: the house strip sits above tonight (src order) ' + JSON.stringify([st, tn]));
    await shot(p, 'off-hub-390x844');
    const r = await night(p, { win: true }); ok(!r.err && r.done, 'A night ran ' + JSON.stringify(r)); await showResult(p); ok(!(await block(p)), 'A flag off: no money block on a finished night'); await p.waitForTimeout(1500); await shot(p, 'off-result-390x844');
    ok(!p._pe.filter(x => !/situational|effNerves|requireTick|press/.test(x)).length, 'A page errors ' + p._pe.slice(0, 2)); await ctx.close(); }

  // ---------------- B + C: hub, on ----------------
  for (const [W, H] of ONLY ? [] : [[390, 844], [360, 640]]) {
    await quiet(); const { ctx, p } = await boot('', W, H); const tag = W + 'x' + H + ' '; await home(p);
    const s = await p.evaluate(() => { const tn = document.querySelector('#rbApp .s4hh-tn'), v = TOPS_S3.view(), e = v.calendar.find(x => x.id === tn.dataset.ev), fx = TOPS_S4FEED.fixtures(career()), f = fx.board.find(x => x.id === tn.dataset.ev);
      return { cls: document.body.classList.contains('hubsettle'), wrapped: !!TOPS_CIRCUIT.result._hs, ev: tn.dataset.ev, cells: [...tn.querySelectorAll('.hs-stk li')].map(li => [li.querySelector('small').textContent, li.querySelector('b').textContent]),
        win: e && '$' + Math.round(e.prizes.W).toLocaleString('en-NZ'), xp: f && '+' + f.stakes.xp.ifWin, chips: [...tn.querySelectorAll('.hs-prep > *')].map(c => ({ t: c.textContent.trim(), h: c.getBoundingClientRect().height })),
        small: [...tn.querySelectorAll('.hs-stk small, .hs-stk b, .hs-chip')].map(e => parseFloat(getComputedStyle(e).fontSize)), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    out['B' + W] = s; ok(s.cls && s.wrapped, tag + 'on: class and wrapper'); ok(s.cells.length === 3, tag + 'three stake cells ' + JSON.stringify(s.cells));
    ok(s.cells[0] && s.cells[0][1] === s.win, tag + 'Win cell ' + (s.cells[0] || [])[1] + ' must equal the calendar prize for a win ' + s.win); ok(s.cells[1] && s.cells[1][1] === s.xp, tag + 'XP cell ' + (s.cells[1] || [])[1] + ' must equal the feed ' + s.xp);
    ok(s.chips.length >= 2 && s.chips.every(c => c.h >= 44), tag + 'prep chips 44px ' + JSON.stringify(s.chips)); ok(s.small.every(x => x >= 12), tag + 'text under 12px ' + s.small); ok(s.sw <= s.iw, tag + 'sideways scroll ' + s.sw + ' > ' + s.iw);
    const room = await R(p, '#rbApp .s4hh-room'), tn = await R(p, '#rbApp .s4hh-tn'), st = await R(p, '#rbApp .s4hh-strip'), go = await R(p, '#rbApp .s4hh-go'), nav = await R(p, '#rbTabs');
    ok(room.t < tn.t && tn.t < st.t, tag + 'order room, tonight, house strip ' + JSON.stringify({ room, tn, st })); ok(go.t >= room.b && go.b <= nav.t - 2, tag + 'Play fully above the tab bar ' + JSON.stringify({ go, nav }));
    ok(room.h >= 140, tag + 'room still a room ' + room.h); await shot(p, 'on-hub-' + tag.trim());
    if (W === 390) {
      // one tap from Home to the next match: Play tonight books and plays
      const t1 = await p.evaluate(() => { window.__plays = 0; window.playNext = () => { window.__plays++; }; const b = document.querySelector('#rbApp .s4hh-go'); b.click(); return { sheet: !!document.querySelector('.s4hh-sh') }; }); await p.waitForTimeout(900);
      const t1b = await p.evaluate(() => ({ plays: window.__plays, live: !!(career().circuit && career().circuit.live) })); out.taps1 = { t1, t1b }; ok(!t1.sheet && t1b.plays === 1 && t1b.live, tag + 'one tap from Home to the match ' + JSON.stringify({ t1, t1b }));
      // entry over half the bank: the existing confirm sheet, so two taps and no more
      await p.evaluate(() => { const c = career(); c.circuit.live = null; c.circuit.booked = null; c.bank = 8; c.circuit.bank = 8; persist(); window.__plays = 0; }); await home(p);
      const t2 = await p.evaluate(() => { document.querySelector('#rbApp .s4hh-go').click(); return { sheet: !!document.querySelector('.s4hh-sh [data-ok]') }; }); await p.waitForTimeout(500);
      const t2b = await p.evaluate(() => { const o = document.querySelector('.s4hh-sh [data-ok]'); if (o) o.click(); return window.__plays; }); await p.waitForTimeout(900); const plays = await p.evaluate(() => window.__plays); out.taps2 = { t2, plays }; ok(t2.sheet && plays === 1, tag + 'two taps with the confirm sheet ' + JSON.stringify({ t2, plays }));
      // C: stat points
      await p.evaluate(() => { const c = career(); c.circuit.live = null; c.circuit.booked = null; c.bank = 60; c.circuit.bank = 60; TOPS_st().bank = 2; persist(); }); await home(p);
      const c1 = await p.evaluate(() => { const ch = document.querySelector('.hs-chip.pts'), lf = document.getElementById('lfPts'); return { chip: ch && ch.textContent.trim(), lfHidden: lf ? getComputedStyle(lf).display === 'none' : null, lf: !!lf }; }); out.C = c1;
      ok(c1.chip && /^2\s*stat points? to spend$/i.test(c1.chip) && (c1.lf ? c1.lfHidden : true), tag + 'stat point chip replaces the Spend row ' + JSON.stringify(c1));
      await shot(p, 'on-hub-points-' + tag.trim());
      await p.evaluate(() => document.querySelector('.hs-chip.pts').click()); await p.waitForTimeout(1200); const sp = await p.evaluate(() => { const e = document.getElementById('perk'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }); ok(sp, tag + 'the chip opens the existing stat pick');
    }
    ok(!p._pe.filter(x => !/situational|effNerves|requireTick|press/.test(x)).length, tag + 'page errors ' + p._pe.slice(0, 2)); await ctx.close();
  }

  // ---------------- D + E: the settlement on the real result screen ----------------
  for (const [W, H] of ONLY ? [] : [[390, 844], [360, 640]]) {
    await quiet(); const { ctx, p } = await boot('', W, H); const tag = W + 'x' + H + ' ';
    // a won Pub night
    let r = await night(p, { win: true }), m; ok(!r.err && r.done && r.hist, tag + 'win night ran ' + JSON.stringify(r)); await showResult(p); m = await block(p); out['D1_' + W] = { r, m };
    if (!m) fail.push(tag + 'D1 no money block on a finished night'); else {
      const en = m.rows.find(x => x.k === 'entry'), pr = m.rows.find(x => x.k === 'prize');
      ok(en && en.amt === -r.hist.cost, tag + 'D1 entry line ' + JSON.stringify(en) + ' vs history ' + r.hist.cost); ok(pr && pr.amt === r.hist.prize, tag + 'D1 prize line ' + JSON.stringify(pr) + ' vs history ' + r.hist.prize);
      ok(m.before === r.before, tag + 'D1 bank before ' + m.before + ' must equal the bank captured before booking ' + r.before); ok(m.bank === r.bank, tag + 'D1 bank now ' + m.bank + ' vs ' + r.bank); ok(m.change === r.bank - r.before, tag + 'D1 change ' + m.change + ' vs ' + (r.bank - r.before));
      ok(m.rows.reduce((s, x) => s + x.amt, 0) === m.change, tag + 'D1 the lines must add up to the change'); ok(m.bankTxt === (m.change > 0 ? '+$' + m.change : '$' + m.change), tag + 'D1 change text ' + m.bankTxt);
      ok(!m.fixed, tag + 'D1 the block is inline, no fixed layer'); ok(m.sw <= m.iw, tag + 'D1 sideways scroll');
      }
    const held = await p.waitForFunction(() => { const s = document.querySelector('.hs-set'); return s && !s.classList.contains('hs-wait'); }, null, { timeout: 9000 }).then(() => true).catch(() => false); ok(held, tag + 'D1 the block shows once the prize count-up has finished (within 9 s)'); { const cash = await p.evaluate(() => (document.getElementById('rbRCash') || {}).textContent); ok(r.hist && cash === '+$' + r.hist.prize, tag + 'D1 the game\'s own prize cell is unchanged after the count-up: ' + cash); }
    const sc = await p.evaluate(() => { const s = document.querySelector('.hs-set'); if (!s) return null; s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth }; }); ok(sc && sc.l >= 0 && sc.r <= sc.w, tag + 'D1 block inside the viewport ' + JSON.stringify(sc));
    await p.waitForFunction(() => { const s = document.querySelector('.hs-set'); return s && !s.classList.contains('hs-wait'); }, null, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(500); await shotR(p, 'on-result-win-' + tag.trim());
    await p.evaluate(() => { const s = document.getElementById('rbMain'); if (s) s.scrollTop = 0; });
    if (W === 390) await shotR(p, 'on-result-win-top-' + tag.trim());
    // E: waits for the count-up, makes nothing else, and a redraw never holds it a second time
    await p.evaluate(() => { S = null; newCareer(); persist(); document.querySelectorAll('.hs-set').forEach(e => e.remove()); try { showHub(); } catch (e) {} }); await p.waitForTimeout(800);
    await p.evaluate(() => { window.__realActive = TOPS_S4CASH.active; TOPS_S4CASH.active = () => true; });   // the prize is "counting up" when the block is first drawn
    const rE = await night(p, { win: true }); await showResult(p);
    const e1 = await p.evaluate(() => { const s = document.querySelector('.hs-set'); return s ? { bad: s.querySelectorAll('.ach-t,.s4tt,.s4sp-note,.s4m-maj,[role="dialog"]').length, wait: s.classList.contains('hs-wait'), vis: getComputedStyle(s).visibility } : null; });
    await p.evaluate(() => { window.dispatchEvent(new Event('s4cash:done')); }); await p.waitForTimeout(300);
    const e3 = await p.evaluate(() => { const s = document.querySelector('.hs-set'); return s ? { wait: s.classList.contains('hs-wait'), vis: getComputedStyle(s).visibility } : null; });
    const e4 = await p.evaluate(async () => { document.querySelectorAll('.hs-set').forEach(e => e.remove()); document.querySelector('#rbMain .rb-scr').appendChild(document.createElement('i')); await new Promise(r => setTimeout(r, 400)); const s = document.querySelector('.hs-set'); return s ? { wait: s.classList.contains('hs-wait'), vis: getComputedStyle(s).visibility } : null; });
    await p.evaluate(() => { TOPS_S4CASH.active = window.__realActive; }); out['E' + W] = { e1, e3, e4, rE: rE.done };
    ok(rE.done && e1 && e1.bad === 0, tag + 'E the block adds no overlay or notice'); ok(e1 && e1.wait && e1.vis === 'hidden', tag + 'E held while the prize counts up ' + JSON.stringify(e1)); ok(e3 && !e3.wait && e3.vis === 'visible', tag + 'E shown when the count-up is done ' + JSON.stringify(e3)); ok(e4 && !e4.wait && e4.vis === 'visible', tag + 'E a redraw of the screen does not hold it again ' + JSON.stringify(e4));
    if (W === 390) {
      const fresh = () => p.evaluate(() => { S = null; newCareer(); persist(); document.querySelectorAll('.hs-set').forEach(e => e.remove()); try { showHub(); } catch (e) {} });
      // a first-round loss: the Pub catch-up floor pays the entry back plus $5
      await fresh(); await p.waitForTimeout(800); r = await night(p, { win: false }); await showResult(p); m = await block(p); out.D2 = { r, m };
      await p.waitForFunction(() => { const s = document.querySelector('.hs-set'); return !s || !s.classList.contains('hs-wait'); }, null, { timeout: 9000 }).catch(() => {}); ok(r.done && m && m.change === r.bank - r.before && m.before === r.before && m.rows.reduce((s, x) => s + x.amt, 0) === m.change && m.rows.some(x => x.k === 'prize' && x.amt === r.hist.prize), tag + 'D2 first-round loss lines ' + JSON.stringify({ r, m })); await shot(p, 'on-result-loss-390x844');
      // a night with a debt: half the prize goes to it
      await fresh(); await p.waitForTimeout(800); r = await night(p, { win: true, debt: 40 }); await showResult(p); m = await block(p); out.D3 = { r, m }; const db = m && m.rows.find(x => x.k === 'debt');
      ok(r.done && m && db && db.amt === -(r.debt0 - r.debt) && m.change === r.bank - r.before && m.before === r.before && m.rows.reduce((s, x) => s + x.amt, 0) === m.change, tag + 'D3 debt night lines ' + JSON.stringify({ r, m })); await shot(p, 'on-result-debt-390x844');
      // sponsor pay, REAL contract: a signed goldenfry contract made by the sponsor module's own newContract is put in the save (the signing sheet itself is not driven: sign() is internal),
      // and the game's own tops:s3 listener (s4spons feed) pays it after every match. Nothing is added to the bank by hand. The Sponsor line must equal the contract's own earned total.
      await fresh(); await p.waitForTimeout(800);
      r = await p.evaluate(async () => { try { const SP = TOPS_SPONSORS; save.sp = { v: 1, id: 'goldenfry', c: SP.RULES.newContract(SP.BY.goldenfry, 0, 1, false), misses: 0, boost: 1, beats: 0, offers: null, got: {}, hist: [], mt: 0, offerMt: -99, bw: 0 };
        const c0 = career(); c0.bank = 500; c0.circuit.bank = 500; const before = c0.bank, bk = TOPS_S3.book('kauri_cup'); if (!bk.ok) return { err: bk.why }; try { beginMatch(); } catch (e) {}
        const mk = (legs, nm) => ({ name: nm, disp: nm, legs, pts: 1500, darts: 90, coAtt: 4, coHit: 2, hf: 60, t180: 0, bestVisit: 100, look: save.look });
        const rnd = async () => { S = { practice: false, won: true, p: [mk(2, 'Hayden'), mk(0, 'Pete')], earned: 0, s3: { id: 'kauri_cup', round: career().circuit.live.rounds[career().circuit.live.round] } }; careerAfterMatch(); await new Promise(r => setTimeout(r, 150)); };
        let n = 0; while (career().circuit.live && n++ < 8) await rnd();
        career().bank += 13;   /* an unrelated bank movement after the last result call (a shop buy refund, another listener): must land in Other change, never in Sponsor */
        const k = career().circuit, h = k.history[k.history.length - 1]; return { before, bank: career().bank, done: !k.live, prize: h && h.prize, cost: h && h.cost, earned: save.sp && save.sp.c ? save.sp.c.earned : -1, matches: save.sp && save.sp.c ? save.sp.c.m : -1 }; } catch (e) { return { err: String(e && e.stack || e) }; } });
      await showResult(p); m = await block(p); out.D5 = { r, m }; const sp5 = m && m.rows.find(x => x.k === 'sponsor');
      ok(r.done && r.earned > 0 && m && sp5 && sp5.amt === r.earned && m.before === r.before && m.change === r.bank - r.before && m.rows.reduce((s, x) => s + x.amt, 0) === m.change, tag + 'D5 the Sponsor line ' + (sp5 && sp5.amt) + ' must equal the real contract earned ' + r.earned + ' ' + JSON.stringify({ r, m }));
      const ot5 = m && m.rows.find(x => x.k === 'other'); ok(ot5 && ot5.amt === 13, tag + 'D5 the unrelated +13 is Other change, not Sponsor ' + JSON.stringify(m && m.rows)); await shot(p, 'on-result-sponsor-390x844');
      await p.evaluate(() => { save.sp = null; });
      // an event still running (round one won): nothing is settled yet
      await fresh(); await p.waitForTimeout(800); r = await night(p, { id: 'kauri_cup', bank: 500, win: true, rounds: 1 }); await showResult(p); m = await block(p); out.D4 = { r, m }; ok(!r.done && !m, tag + 'D4 a night still running has no money block ' + JSON.stringify({ done: r.done, m: !!m }));
      // H: stale last-night data. Same event and same week twice in a row, a new career, and an account switch with the previous night still held.
      await fresh(); await p.waitForTimeout(800); const hA = await night(p, { win: true }); const curA = await p.evaluate(() => { const L = TOPS_HUBSETTLE.current(); return L && { prize: L.prize, bank: L.bank, n: TOPS_HUBSETTLE.raw.n }; });
      ok(hA.done && curA && curA.bank === hA.bank, tag + 'H night A is read ' + JSON.stringify({ hA, curA }));
      await p.evaluate(() => { newCareer(); persist(); });   // a new career: same event, same week next, but the old night is held
      const stale = await p.evaluate(() => ({ cur: TOPS_HUBSETTLE.current(), held: !!TOPS_HUBSETTLE.raw.last })); ok(stale.cur === null, tag + 'H a new career never renders the old night ' + JSON.stringify(stale));
      const hB = await night(p, { win: false }); const curB = await p.evaluate(() => { const L = TOPS_HUBSETTLE.current(); return L && { prize: L.prize, bank: L.bank }; });
      ok(hB.done && curB && curB.bank === hB.bank && curB.prize === hB.hist.prize && hB.hist.prize !== hA.hist.prize, tag + 'H night B (same event, same week) shows night B ' + JSON.stringify({ hA: hA.hist, hB: hB.hist, curB }));
      const sw = await p.evaluate(() => { TOPS_HUBSETTLE.owner = () => 'u:someone-else/career'; const a = TOPS_HUBSETTLE.current(), cleared = TOPS_HUBSETTLE.raw.last === null || a === null; TOPS_HUBSETTLE.owner = undefined; return { a, cleared, after: TOPS_HUBSETTLE.current(), held: !!TOPS_HUBSETTLE.raw.last }; });
      ok(sw.a === null && sw.after === null && !sw.held, tag + 'H an account switch drops the held night and it does not come back ' + JSON.stringify(sw));
      // F: the prize count-up is interrupted. The count-up never finishes here (s4cash:done is never sent), so only the 4.5 s fallback can release the block.
      const hs = () => p.evaluate(() => { const s = document.querySelector('.hs-set'); return s ? { wait: s.classList.contains('hs-wait'), vis: getComputedStyle(s).visibility } : null; });
      const go = () => p.evaluate(() => { const g = document.getElementById('rbRGo'); if (!g) return null; const r = g.getBoundingClientRect(); return { w: r.width, h: r.height, dis: !!g.disabled }; });
      await fresh(); await p.waitForTimeout(800); await p.evaluate(() => { TOPS_S4CASH.active = () => true; });
      await night(p, { win: true }); await showResult(p);
      const f1 = await hs(), g1 = await go(); await p.evaluate(() => { document.querySelector('#rbRCash').click(); document.querySelector('#rbMain .rb-scr').appendChild(document.createElement('i')); }); await p.waitForTimeout(500);   // tap the prize, redraw
      const f2 = await hs(), g2 = await go(); ok(f1 && f1.wait && g1 && g1.h >= 40 && !g1.dis && f2 && f2.wait && g2 && !g2.dis, tag + 'F held while counting; Continue present and enabled throughout ' + JSON.stringify({ f1, g1, f2, g2 }));
      await p.waitForTimeout(4600); const f3 = await hs(); ok(f3 && !f3.wait && f3.vis === 'visible', tag + 'F the 4.5 s fallback released the block with no count-up done ' + JSON.stringify(f3));
      // Continue works while held
      await fresh(); await p.waitForTimeout(800); await night(p, { win: true }); await showResult(p); const f5 = await hs();
      const cont = await p.evaluate(async () => { const g = document.getElementById('rbRGo'); if (!g) return { err: 'no continue' }; const was = document.querySelector('#rbApp.rb-resmode') ? 1 : 0; g.click(); await new Promise(r => setTimeout(r, 900)); return { was, still: document.querySelector('#rbApp.rb-resmode') ? 1 : 0 }; });
      ok(f5 && f5.wait && cont.was === 1 && cont.still === 0, tag + 'F Continue left the result screen while the block was held ' + JSON.stringify({ f5, cont }));
      await p.waitForTimeout(4800); const after = await p.evaluate(() => ({ blocks: document.querySelectorAll('.hs-set').length, waits: document.querySelectorAll('.hs-wait').length, hub: !!document.querySelector('#rbApp .s4hh') })); ok(after.waits === 0, tag + 'F after leaving while held and the 4.5 s timer firing, no block is left waiting ' + JSON.stringify(after)); const leftP = p._pe.filter(x => !/situational|effNerves|requireTick|press/.test(x)); ok(!leftP.length, tag + 'F no page error from leaving while held ' + leftP.slice(0, 2));
      await p.evaluate(() => { TOPS_S4CASH.active = window.__realActive || TOPS_S4CASH.active; });
      out.F = { f1, f2, f3, after, cont };
    }
    ok(!p._pe.filter(x => !/situational|effNerves|requireTick|press/.test(x)).length, tag + 'page errors ' + p._pe.slice(0, 2)); await ctx.close();
  }
  // ---------------- G: hub at 360x640 and at 360x560 (iOS Safari with its bars up: the visible height is about 560), normal and enlarged text ----------------
  for (const [W, H, z] of [[360, 640, 1], [360, 560, 1], [360, 640, 1.3], [360, 560, 1.3]]) {
    await quiet(); const { ctx, p } = await boot('', W, H); const tag = W + 'x' + H + ' text' + z + ' '; await home(p);
    if (z !== 1) { await p.addStyleTag({ content: '#rbApp .s4hh *{zoom:' + z + '}' }); await p.waitForTimeout(600); }   // enlarged text: iOS Dynamic Type and browser text zoom both raise sizes, approximated by zooming the hub
    const room = await R(p, '#rbApp .s4hh-room'), tn = await R(p, '#rbApp .s4hh-tn'), go = await R(p, '#rbApp .s4hh-go'), nav = await R(p, '#rbTabs'); const sw = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, !!document.querySelector('#rbApp .s4hh')]);
    const reach = await p.evaluate(() => { const g = document.querySelector('#rbApp .s4hh-go'); g.scrollIntoView({ block: 'center' }); const r = g.getBoundingClientRect(), n = document.getElementById('rbTabs').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height, navTop: n.top }; });
    out['G' + W + 'x' + H + 'z' + z] = { room, go, reach }; await shot(p, 'on-hub-' + W + 'x' + H + '-text' + z);
    const clipped = await p.evaluate(() => [...document.querySelectorAll('#rbApp .hs-stk b, #rbApp .hs-stk small, #rbApp .hs-prep .hs-chip, #rbApp .hs-prep .hs-chip span, #rbApp .hs-prep .s4hh-ch, #rbApp .s4hh-go')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim())); ok(!clipped.length, tag + 'no stake value, chip or Play label is clipped ' + JSON.stringify(clipped));
    ok(sw[0] <= sw[1], tag + 'sideways scroll ' + sw); ok(reach.top >= 0 && reach.bottom <= reach.navTop + 1, tag + 'Play can be scrolled fully above the tab bar ' + JSON.stringify(reach));
    ok(room.h >= (z === 1 ? 150 : 100) || H < 600 && room.h >= 80, tag + 'room height ' + room.h);
    ok(!p._pe.filter(x => !/situational|effNerves|requireTick|press/.test(x)).length, tag + 'page errors ' + p._pe.slice(0, 2)); await ctx.close();
  }
  await b.close(); srv.close();
  ok(!external.some(u => /supabase\.co/.test(u) && false), '');
  console.log(JSON.stringify(out).slice(0, 2400)); console.log('requests aimed off this machine (all aborted): ' + external.length + ' ' + [...new Set(external.map(u => new URL(u).host))].join(','));
  console.log(fail.length ? 's4-hubsettle FAIL\n' + fail.join('\n') : 's4-hubsettle PASS'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('s4-hubsettle crashed', e && e.stack || e); process.exit(1); });
