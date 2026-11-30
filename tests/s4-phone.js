// S4 Phone tab (Experience, tc/s4phone.js, ?s4=1). usage: node tests/s4-phone.js [dir]   (~1 min)
//  A. Nothing booked: the goal bar ('150 Opens points for a DPNZ Tour place', 92 / 150), ONE hero with BOOK IT on the recommended event,
//     the other events in the swipe rail, the four shortcuts; the old stacked posters and Best Leg table are gone from This week.
//     Tapping the hero's Book it books that event through the game's own handler (the event goes live, the entry is paid).
//  B. Event in progress: the hero carries the draw strip (one cell per round), the opponent, the prize and WALK ON (#s3Go).
//  C. Rest week: one button on, and it moves the week on (the game's own rest()).  D. Broke week: the recovery entry and the money match.
//  E. Tabs: Leaderboards shows the Best Leg card; Results shows the results list (or its empty line).
//  F. 360 x 640: nothing spills sideways.  G. ?s4=0: the old screen.
//  H. (Hayden 4.56) no '[object', 'undefined' or 'NaN' anywhere on the screen in any state, nor in the Rivals / Bets panels; a Back Page
//     edition prints its headline (not [object Object]); the header names the signed-in player, never 'YOU'; under S4 the shell doesn't pad
//     for the safe area a second time (the header and the nav do it).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (flag, W, H) => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(800); return { ctx, p }; };
  const seat = (p, o) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now();
    const c = career(), kk = c.circuit, C = TOPS_CIRCUIT; kk.level = o.lv; c.tier = o.lv; kk.grants = { [o.lv]: 1 }; c.bank = o.bank; kk.pts = kk.pts || {}; kk.pts[C.LEVELS[o.lv].id] = o.pts;
    if (o.rest) { for (let w = 1; w < 120; w++) { kk.week = w; if (!C.calendar(kk).length && C.nextEventWeek && C.nextEventWeek(kk) != null) break; } } else kk.week = o.week;
    persist(); $('login').hidden = true; try { TOPS_TOWNVIEW.close('t'); } catch (e) {} if (o.book) { const v = TOPS_S3.view(); const e = (v.calendar || []).find(x => x.canAfford); if (e) TOPS_S3.book(e.id); persist(); }
    if (window.TOPS_S4PHONE) TOPS_S4PHONE.sub('now'); TOPS_RB.open('circuit'); for (let i = 0; i < 3; i++) document.querySelectorAll('#rbApp button, .rb-sheet button').forEach(b2 => { if (/See what/i.test(b2.textContent)) b2.click(); });
    document.querySelectorAll('.tc-sheet,.rb-sheet,.s3-sheet').forEach(e => e.remove()); TOPS_RB.open('circuit'); return kk.week; }, o).then(w => p.waitForTimeout(500).then(() => w));
  const look = p => p.evaluate(() => { const A = document.querySelector('#rbApp'); const q = s => A.querySelectorAll(s);
    return { s4p: q('.s4p').length, hero: q('.s4p-hero').length, heroBook: (A.querySelector('.s4p-hero [data-s3book]') || {}).dataset ? A.querySelector('.s4p-hero [data-s3book]').dataset.s3book : null, rail: q('.s4p-rail .s4p-mini').length,
      goal: (A.querySelector('.s4p-goal') || {}).innerText || '', sc: [...q('.s4p-sc button')].map(b => b.getAttribute('data-s4l') || b.getAttribute('data-hh') || b.getAttribute('data-s3')), oldPost: q('.s4h-post, .s3-post').length, bl: q('#s3Bl').length,
      go: !!A.querySelector('.s4p-hero #s3Go'), draw: q('.s4p-hero .draw li').length, nm: (A.querySelector('.s4p-hero .nm') || {}).textContent || '', rest: !!A.querySelector('.s4p-hero [data-s3="rest"]'), rec: !!A.querySelector('[data-s3="rec"]'), mm: !!A.querySelector('[data-s3="mm"]'),
      spill: document.documentElement.scrollWidth > innerWidth + 1 || [...q('.s4p > *')].some(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.classList.contains('s4p-rail')) }; });
  const junk = p => p.evaluate(() => { const t = (document.getElementById('rbApp') || document.body).innerText; const m = t.match(/\[object|\bundefined\b|\bNaN\b/); return m ? t.slice(Math.max(0, m.index - 60), m.index + 40) : null; });
  const k = p => p.evaluate(() => { const c = TOPS_S3._circ(); return { live: !!c.live, week: c.week, bank: career().bank, rounds: c.live ? c.live.rounds.length : 0 }; });

  { const { ctx, p } = await open('1', 390, 844);
    // A
    await seat(p, { lv: 2, week: 7, bank: 307, pts: 92 }); let v = out.A = await look(p); const jA = await junk(p); if (jA) fail.push('H junk text (nothing booked): ' + jA);
    if (v.hero !== 1 || !v.heroBook) fail.push('A one hero with Book it ' + JSON.stringify(v));
    if (!/150 Opens points for a DPNZ Tour place/.test(v.goal) || !/92/.test(v.goal)) fail.push('A goal bar ' + v.goal);
    if (v.sc.join() !== 'rivals,gazette,ph-tab,toprac') fail.push('A shortcuts ' + v.sc);
    if (v.oldPost || v.bl) fail.push('A the old posters / Best Leg should be off This week ' + JSON.stringify([v.oldPost, v.bl]));
    const k0 = await k(p); await p.click('.s4p-hero [data-s3book]'); await p.waitForTimeout(600); const k1 = out.Abook = await k(p);
    if (!k1.live || !(k1.bank < k0.bank)) fail.push('A Book it should book through the game ' + JSON.stringify([k0, k1]));
    // B (now live)
    v = out.B = await look(p); const jB = await junk(p); if (jB) fail.push('H junk text (live): ' + jB);
    if (!v.go || v.draw !== k1.rounds || !v.nm) fail.push('B live hero ' + JSON.stringify(v));
    // E tabs
    await p.click('[data-s4p="boards"]'); await p.waitForTimeout(400); v = await look(p); if (!v.bl) fail.push('E Leaderboards should show Best Leg');
    await p.click('[data-s4p="results"]'); await p.waitForTimeout(400); const res = await p.evaluate(() => !!document.querySelector('#rbApp .s4p-res, #rbApp .s4p-empty')); if (!res) fail.push('E Results tab');
    await p.click('[data-s4p="now"]'); await p.waitForTimeout(300);
    // C
    const w0 = await seat(p, { lv: 2, rest: true, bank: 600, pts: 92 }); v = out.C = await look(p); const jC = await junk(p); if (jC) fail.push('H junk text (rest): ' + jC);
    if (!v.rest) fail.push('C rest hero ' + JSON.stringify(v)); else { await p.click('.s4p-hero [data-s3="rest"]'); await p.waitForTimeout(600); const w1 = (await k(p)).week; out.Cw = [w0, w1]; if (!(w1 > w0)) fail.push('C rest should move the week on ' + JSON.stringify([w0, w1])); }
    // D
    await seat(p, { lv: 2, week: 7, bank: 5, pts: 92 }); v = out.D = await look(p); if (!v.rec || !v.mm) fail.push('D broke hero ' + JSON.stringify(v)); const jD = await junk(p); if (jD) fail.push('H junk text (broke): ' + jD);
    for (const sel of ['[data-s4l="rivals"]', '[data-hh="ph-tab"]']) { await p.evaluate(s2 => { const b2 = document.querySelector('#rbApp ' + s2); if (b2) b2.click(); }, sel); await p.waitForTimeout(500); const j = await junk(p); if (j) fail.push('H junk text behind ' + sel + ': ' + j); await p.evaluate(() => { document.querySelectorAll('#rbApp [data-s4lback]').forEach(b2 => b2.click()); document.querySelectorAll('.s4hh-mini, .tc-sheet').forEach(e => e.remove()); }); }
    const bp = out.Hbp = await p.evaluate(() => { const L = window.TOPS_LIVING; if (!L) return 'no TOPS_LIVING'; const ed = { week: 7, lead: { headline: 'Kelly storms the Northland Open', sub: 'win' }, stories: [{ headline: 'Rewiri out in the groups', sub: 'result' }] };
      const _l = L.latest; L.latest = () => ed; const b2 = document.createElement('button'); b2.type = 'button'; b2.dataset.hh = 'ph-back'; document.getElementById('rbApp').appendChild(b2); b2.click(); b2.remove();
      const t = document.body.innerText; L.latest = _l; return { has: /Kelly storms the Northland Open/.test(t), obj: /\[object/.test(t) }; });
    if (typeof bp === 'object' && (!bp.has || bp.obj)) fail.push('H the Back Page should print its headline ' + JSON.stringify(bp));
    const nm = out.Hname = await p.evaluate(() => { save.name = ''; window.NET = window.NET || {}; const u0 = NET.user; NET.user = { user_metadata: { full_name: 'Hayden Kelly' } }; TOPS_RB.open('circuit'); const t = (document.getElementById('rbName') || {}).textContent || ''; NET.user = u0; save.name = 'Hayden'; return t; });
    if (/^\s*you\b/i.test(nm) || !/Hayden/.test(nm)) fail.push('H the header should name the player, got ' + JSON.stringify(nm));
    const pad = out.Hpad = await p.evaluate(() => { const a = document.getElementById('rbApp'); return { s4h: a.classList.contains('s4h'), pt: getComputedStyle(a).paddingTop, pb: getComputedStyle(a).paddingBottom }; });
    if (pad.s4h && (pad.pt !== '0px' || pad.pb !== '0px')) fail.push('H the shell should not pad for the safe area under S4 ' + JSON.stringify(pad));
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  // F
  // F2 (Hayden 4.56): at 390 x 844 the first view never ends on a card cut in half by the nav bar
  { const { ctx, p } = await open('1', 390, 844);
    for (const o of [{ lv: 2, week: 7, bank: 307, pts: 92 }, { lv: 2, week: 7, bank: 900, pts: 92, book: true }, { lv: 2, week: 7, bank: 5, pts: 92 }]) { await seat(p, o);
      const cut = await p.evaluate(() => { const nav = document.getElementById('rbTabs'), nt = nav ? nav.getBoundingClientRect().top : innerHeight; const s = document.querySelector('#rbMain .rb-scr'); if (s) s.scrollTop = 0;
        return [...document.querySelectorAll('#rbApp .s4p > *, #rbApp .s4p-rail > *, #rbApp .s4p-sc > *')].map(e => { const r = e.getBoundingClientRect(); return r.top < nt - 8 && r.bottom > nt + 8 ? (e.className || e.tagName) + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom) + ' nav ' + Math.round(nt) : null; }).filter(Boolean); });
      if (cut.length) fail.push('F2 a card is cut by the nav bar ' + JSON.stringify([o.bank, cut])); }
    await ctx.close(); }
  { const { ctx, p } = await open('1', 360, 640); await seat(p, { lv: 2, week: 7, bank: 307, pts: 92 }); const v = out.F = await look(p); if (v.spill) fail.push('F spills sideways at 360'); await ctx.close(); }
  // G
  { const { ctx, p } = await open('0', 390, 844); await seat(p, { lv: 2, week: 7, bank: 307, pts: 92 }); const v = out.G = await look(p); if (v.s4p) fail.push('G ?s4=0 should keep the old screen'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-phone FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1800)); process.exit(1); }
  console.log('s4-phone PASS ' + JSON.stringify({ book: out.Abook, rest: out.Cw, bp: out.Hbp, name: out.Hname, pad: out.Hpad }));
})();
