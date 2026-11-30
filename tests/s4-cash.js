// S4 prize money (Experience, tc/s4cash.js, ?s4=1). usage: node tests/s4-cash.js [dir]   (~1 min)
//  A. A paid prize (+$1,500, bank $4,200): it counts up from $0 with coins flying into the bank chip, the bank climbs from $2,700, and it
//     ends on +$1,500 / $4,200 exactly; the save's bank doesn't change.  B. A tap skips to the end.  C. With a level-up too: the level-up
//     waits for the money, then plays.  D. 'Pending', 'Banked so far $900', '+$0': nothing.  E. Big Stage holding: waits.
//  F. Reduced motion: the end numbers at once, no coins.  G. ?s4=0: off.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : /\.glb$/.test(u) ? 'model/gltf-binary' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (flag, rm) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(String(e)));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600);
    if (flag === '1') await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true;
      document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); TOPS_RB.open('home'); });
    if (flag === '1') await p.waitForTimeout(2500);   // the hub's own first draws settle first
    return { ctx, p }; };
  // a result screen: the prize cell as rb.js draws it, the header bank as it stands after the game paid (and a level-up from/to if asked)
  const result = (p, cash, bank, o) => p.evaluate(([cash, bank, o]) => { o = o || {}; const app = document.getElementById('rbApp'); app.classList.remove('rb-resmode'); app.classList.toggle('s4rs', !!o.s4rs); document.getElementById('s4Lvl') && document.getElementById('s4Lvl').remove();
    TOPS_S4CASH._reset(); window.__bank = career().bank;
    if (o.lv && window.TOPS_S4LVUP) { const v = C3.V3(); v.lv = o.lv[0]; v.xp = 10; TOPS_S4LVUP.M.start = { lv: o.lv[0], xp: 10, need: C3.lvNeed(o.lv[0]) }; TOPS_S4LVUP.M.shown = null; v.unl = [Object.assign({ lv: o.lv[1] }, C3.rewardAt(o.lv[1]))]; v.lv = o.lv[1]; }
    else if (window.TOPS_S4LVUP) TOPS_S4LVUP.M.start = null;
    document.getElementById('rbBank').textContent = '$' + bank.toLocaleString('en-NZ');
    document.getElementById('rbMain').innerHTML = `<section class="rb-scr"><div class="rbw-rw"><div class="rbw-cash"><small>${o.lab || 'Prize money'}</small><b class="rb-num" id="rbRCash">${cash}</b></div><div class="rbw-xp"><small>Career XP</small><b class="rb-num" id="rbRXp">+40</b></div></div><button id="rbRGo">Continue</button></section>`;
    if (o.hold) document.documentElement.classList.add('bs-hold'); else document.documentElement.classList.remove('bs-hold');
    window.__ev = []; window.addEventListener('s4cash:done', () => window.__ev.push(Date.now())); window.__t0 = Date.now(); app.classList.add('rb-resmode'); }, [cash, bank, o || null]);
  const st = p => p.evaluate(() => ({ cash: document.getElementById('rbRCash').textContent, bank: document.getElementById('rbBank').textContent, coins: document.querySelectorAll('.s4c-coin').length, on: TOPS_S4CASH.active(), lv: !!document.getElementById('s4Lvl'), done: window.__ev.length, ms: Date.now() - window.__t0 }));
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(60); } return false; };

  { const { ctx, p } = await open('1');
    // A: mid-count, then the end
    await result(p, '+$1,500', 4200);
    await until(p, () => document.querySelectorAll('.s4c-coin').length > 0, 2500); let m = out.Amid = await st(p);
    if (!m.coins) fail.push('A coins should fly ' + JSON.stringify(m));
    const v = n => +String(n).replace(/[^\d]/g, ''); if (!(v(m.cash) < 1500) || !(v(m.bank) < 4200) || v(m.bank) < 2700) fail.push('A mid-count: the prize under $1,500 and the bank between $2,700 and $4,200 ' + JSON.stringify(m));
    await until(p, () => window.__ev.length > 0, 4000); let s = out.A = await st(p);
    if (s.cash !== '+$1,500' || s.bank !== '$4,200' || s.coins) fail.push('A should end on +$1,500 / $4,200 ' + JSON.stringify(s));
    if (!(s.ms > 1000 && s.ms < 3200)) fail.push('A about 1 to 2.5 s ' + s.ms);
    if (await p.evaluate(() => career().bank !== window.__bank)) fail.push('A must not change the save');
    // B: tap to skip
    await result(p, '+$25,000', 31000); await until(p, () => document.querySelectorAll('.s4c-coin').length > 0, 2500);
    await p.mouse.click(200, 500); await p.waitForTimeout(120); s = out.B = await st(p);
    if (s.cash !== '+$25,000' || s.bank !== '$31,000' || s.coins) fail.push('B a tap skips to the end ' + JSON.stringify(s));
    await until(p, () => window.__ev.length > 0, 2000);
    // C: the level-up waits for the money
    await result(p, '+$800', 2000, { lv: [11, 12] }); await p.waitForTimeout(700); s = out.C1 = await st(p);
    if (s.lv) fail.push('C the level-up must wait for the money ' + JSON.stringify(s));
    if (!await until(p, () => window.__ev.length > 0, 4000)) fail.push('C count should finish');
    if (!await until(p, () => !!document.getElementById('s4Lvl'), 2500)) fail.push('C then the level-up plays'); else out.C2 = await st(p);
    await p.evaluate(() => { const e = document.getElementById('s4Lvl'); if (e) e.remove(); });
    // H: S4's result screen hides the header: a bank pill slides in, takes the coins, ends on the total, then goes
    await result(p, '+$1,500', 4200, { s4rs: true }); await until(p, () => document.querySelectorAll('.s4c-coin').length > 0, 2500); await p.waitForTimeout(350);   // after its slide-in
    m = out.Hmid = await p.evaluate(() => { const pl = document.getElementById('s4cBank'), r = pl && pl.getBoundingClientRect(); return { r: r && [r.left, r.top, r.width, r.height].map(Math.round), pill: !!pl, vis: !!r && r.width > 40 && r.top >= 0 && r.right <= innerWidth, hdr: getComputedStyle(document.querySelector('#rbApp .rb-hd')).display }; });
    if (!m.pill || !m.vis || m.hdr !== 'none') fail.push('H the bank pill should show when the header is hidden ' + JSON.stringify(m));
    await until(p, () => window.__ev.length > 0, 4000); s = out.H = await p.evaluate(() => { const pl = document.getElementById('s4cBank'); return { pill: pl && pl.querySelector('b').textContent, cash: document.getElementById('rbRCash').textContent }; });
    if (s.pill !== '$4,200' || s.cash !== '+$1,500') fail.push('H should end on +$1,500 with the pill on $4,200 ' + JSON.stringify(s));
    if (!await until(p, () => !document.getElementById('s4cBank'), 2500)) fail.push('H the pill should go once paid');
    // I (ChatGPT P1): a dash until the count starts; Continue mid-count (the result screen goes) clears coins, pill and timers at once
    await result(p, '+$1,500', 4200, { s4rs: true }); out.Idash = await p.evaluate(() => document.getElementById('rbRCash').textContent); if (out.Idash !== '+$–') fail.push('I a dash before the count ' + out.Idash);
    await until(p, () => document.querySelectorAll('.s4c-coin').length > 0, 2500); await p.evaluate(() => document.getElementById('rbApp').classList.remove('rb-resmode')); await p.waitForTimeout(80);
    out.I = await p.evaluate(() => ({ coins: document.querySelectorAll('.s4c-coin').length, pill: !!document.getElementById('s4cBank'), on: TOPS_S4CASH.active() })); if (out.I.coins || out.I.pill) fail.push('I Continue mid-count must clear it all ' + JSON.stringify(out.I));
    await until(p, () => !TOPS_S4CASH.active(), 2000);
    // D: nothing
    for (const [c, lab] of [['Pending', 'Prize money · paid at the end'], ['$900', 'Banked so far'], ['+$0', 'Prize'], ['−$50', 'Appearance money']]) {
      await result(p, c, 3000, { lab }); await p.waitForTimeout(700); s = await st(p);
      if (s.coins || s.on || s.cash !== c || s.bank !== '$3,000') fail.push('D ' + c + ': nothing ' + JSON.stringify(s)); }
    // E: Big Stage hold
    await result(p, '+$400', 1400, { hold: true }); await p.waitForTimeout(800); s = await st(p);
    if (s.on || s.coins || s.cash !== '+$400') fail.push('E must wait while Big Stage holds ' + JSON.stringify(s));
    await p.evaluate(() => document.documentElement.classList.remove('bs-hold')); if (!await until(p, () => document.querySelectorAll('.s4c-coin').length > 0 || window.__ev.length > 0, 2500)) fail.push('E plays once the hold lifts');
    await until(p, () => window.__ev.length > 0, 4000);
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  // F
  { const { ctx, p } = await open('1', true); await result(p, '+$1,500', 4200); await p.waitForTimeout(600); const s = out.F = await st(p);
    if (s.cash !== '+$1,500' || s.bank !== '$4,200' || s.coins || !s.done) fail.push('F reduced motion: end numbers at once, no coins ' + JSON.stringify(s)); await ctx.close(); }
  // G
  { const { ctx, p } = await open('0'); if (await p.evaluate(() => !!window.TOPS_S4CASH)) fail.push('G ?s4=0 should be off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-cash FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1200)); process.exit(1); }
  console.log('s4-cash PASS ' + JSON.stringify(out).slice(0, 600));
})();
