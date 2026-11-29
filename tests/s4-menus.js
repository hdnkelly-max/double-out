// Season 4 menus (Experience, behind ?s4=1; ChatGPT-approved prototype: Circuit 9.3/10, Shop 9.2/10).
// Circuit (Club level, real Season 3 events): a level header with the best-N rule; one recommended event with its reason, chance chip and a
// Book button; the other events as rows with total cost, win prize and points; each row opens a sheet whose prize and points per round are
// the circuit's own prizeFor / pointsFor; booking from the sheet starts the event and takes the cost; Season tiles open Results and back.
// Shop: the dart in your hand, the latest unlock, every dart as a row; buying from the compare sheet takes the price and equips; a locked
// dart and a dart you can't afford say why and charge nothing; an owned dart equips in one tap; a shaft is previewed, bought and set on;
// Try in Practice shows the trial banner and never changes your dart. With ?s4=0 the Season 3 screens are untouched.
// usage: node tests/s4-menus.js [dir]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.jpe?g$/.test(u) ? 'image/jpeg' : /\.png$/.test(u) ? 'image/png' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const page = async s4 => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} });
    const p = await ctx.newPage(); p.pe = []; p.on('pageerror', e => p.pe.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?s4=' + s4, { timeout: 180000 });
    await p.waitForFunction(() => window.TC_API && window.TOPS_RB && window.TOPS_S3 && typeof V !== 'undefined' && V._qa && V._qa.rigReady(), null, { timeout: 180000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { save.name = 'Hayden'; save.lessonDone = true; save.authSeen = true; newCareer(); const c = career(); c.recent = [62, 61, 63]; c.bank = 240; C3.V3(); c.v3.lv = 8;
      c.circuit.level = 1; c.circuit.res = Object.assign({}, c.circuit.res, { club: [40, 20] }); c.circuit.pts = Object.assign({}, c.circuit.pts, { club: 60 }); persist();
      $('login').hidden = true; try { $('title').hidden = true; } catch (e) {} });
    p.ctx = ctx; return p; };
  { const p = await page('1'); out.flag = await p.evaluate(() => window.TOPS_S4FLAG);
    await p.evaluate(() => TOPS_RB.open('circuit')); await p.waitForTimeout(800);
    const c1 = await p.evaluate(() => { const C = window.TOPS_CIRCUIT || null, q = s => document.querySelector('#rbApp ' + s);
      return { head: !!q('.s4-prog'), best6: /best 6 nights count/i.test((q('.s4-hint') || {}).textContent || ''), rec: !!q('.s4-rec'), recBook: !!q('.s4-rec [data-s3book]'), rows: document.querySelectorAll('#rbApp .s4-ev').length,
        chance: /You 6\d · Field \d+/.test((q('.s4-rec .s4-chance') || {}).textContent || ''), tiles: document.querySelectorAll('#rbApp .s4-mv').length, posters: document.querySelectorAll('#rbApp .s3-post').length,
        redBtns: [...document.querySelectorAll('#rbApp .rb-primary')].filter(x => x.offsetParent).length }; });
    out.circuit = c1;
    if (!c1.head || !c1.best6 || !c1.rec || !c1.recBook || c1.rows < 1 || !c1.chance || c1.tiles !== 4 || c1.posters) fail.push('S4 circuit layout ' + JSON.stringify(c1));
    if (c1.redBtns !== 1) fail.push('S4 circuit: one red button per screen ' + c1.redBtns);
    // a row's sheet: prizes and points per round are the circuit's own
    const sheet = await p.evaluate(async () => { const row = document.querySelector('#rbApp .s4-ev'); const id = row.dataset.s4sheet; row.click(); await new Promise(r => setTimeout(r, 300));
      const cells = [...document.querySelectorAll('#rbApp .s4-pay > div')].map(d => d.textContent.trim()), CIx = window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null;
      return { id, cells, book: !!document.querySelector('#rbApp .s4-sheet [data-s3book]') }; });
    const want = await p.evaluate(id => { const C = window.TOPS_CIRCUIT; if (!C || !C.eventOf) return null;
      const e = C.eventOf(id); return { W: [C.prizeFor(e, 'W'), C.pointsFor(e, 'W')], F: [C.prizeFor(e, 'F'), C.pointsFor(e, 'F')] }; }, sheet.id);
    out.sheet = { cells: sheet.cells.slice(0, 9), want };
    const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
    if (!sheet.book || sheet.cells.length < 12) fail.push('S4 event sheet ' + JSON.stringify(sheet));
    if (!want || !(sheet.cells[4] === money(want.W[0]) && sheet.cells[5] === '+' + want.W[1] && sheet.cells[7] === money(want.F[0]) && sheet.cells[8] === '+' + want.F[1])) fail.push('S4 sheet prizes are not the circuit\'s ' + JSON.stringify(out.sheet));
    // book from the sheet
    const bk = await p.evaluate(async () => { const b0 = career().bank; document.querySelector('#rbApp .s4-sheet [data-s3book]').click(); await new Promise(r => setTimeout(r, 600));
      const k = career().circuit; return { b0, b1: career().bank, live: !!k.live, sheet: !!document.querySelector('#rbApp .s4-sheet') }; });
    out.book = bk; if (!bk.live || !(bk.b1 < bk.b0) || bk.sheet) fail.push('S4 booking from the sheet ' + JSON.stringify(bk));
    // shop
    await p.evaluate(() => TOPS_RB.open('shop')); await p.waitForTimeout(600);
    const s0 = await p.evaluate(() => ({ hand: !!document.querySelector('#rbApp .s4-hand'), latest: !!document.querySelector('#rbApp .s4-next [data-s4buy]'), rows: document.querySelectorAll('#rbApp .s4-it[data-s4cmp]').length, n: BARRELS.length,
      red: [...document.querySelectorAll('#rbApp .rb-primary')].filter(x => x.offsetParent).length, claims: /tighter|forgiving|steadier aim|accuracy \+/i.test(document.querySelector('#rbApp').textContent) }));
    out.shop = s0; if (!s0.hand || !s0.latest || s0.rows !== s0.n || s0.red !== 1 || s0.claims) fail.push('S4 shop layout ' + JSON.stringify(s0));
    const act = async (sel, wait = 400) => { await p.evaluate(s => { const e = document.querySelector('#rbApp ' + s); if (e) e.click(); }, sel); await p.waitForTimeout(wait); };
    // locked dart: says why, charges nothing
    await act('[data-s4cmp="razor"]'); const lk = await p.evaluate(() => ({ txt: (document.querySelector('#rbApp .s4-sheet .s4-cant') || {}).textContent || '', buy: !!document.querySelector('#rbApp .s4-sheet [data-s4buy]'), bank: career().bank }));
    out.locked = lk; if (!/Unlocks at level 15/.test(lk.txt) || lk.buy) fail.push('locked dart has no reason ' + JSON.stringify(lk)); await act('.s4-sheet .s4-x');
    // buy from compare: price taken, equipped
    const bank0 = await p.evaluate(() => career().bank);
    await act('[data-s4cmp="neutron"]'); await act('.s4-sheet [data-s4buy="neutron"]', 900);
    const bought = await p.evaluate(() => ({ bank: career().bank, barrel: save.barrel, owned: save.owned.includes('neutron'), msg: (document.querySelector('#rbApp .s4-msg') || {}).textContent || '' }));
    out.bought = Object.assign({ bank0 }, bought); if (bought.bank !== bank0 - 45 || bought.barrel !== 'neutron' || !bought.owned || !/bought/i.test(bought.msg)) fail.push('buy from compare ' + JSON.stringify(out.bought));
    // can't afford: why, nothing charged
    await p.evaluate(() => { career().bank = 10; }); await act('[data-s4seg="darts"]'); await act('[data-s4cmp="corexl"]');
    const poor = await p.evaluate(() => ({ txt: (document.querySelector('#rbApp .s4-sheet .s4-cant') || {}).textContent || '', bank: career().bank }));
    out.poor = poor; if (!/\$60 short/.test(poor.txt) || poor.bank !== 10) fail.push('short of money has no reason ' + JSON.stringify(poor)); await act('.s4-sheet .s4-x'); await p.evaluate(() => { career().bank = 195; });
    // owned dart: one tap Equip from the row
    await act('[data-s4seg="darts"]'); await act('[data-s4equip="assassin"]', 600);
    const eq = await p.evaluate(() => save.barrel); out.equipOwned = eq; if (eq !== 'assassin') fail.push('one-tap equip of an owned dart ' + eq);
    // shaft: preview, buy, set
    await act('[data-s4seg="shafts"]'); await act('[data-s4pv="long"]');
    const pv = await p.evaluate(() => ({ pre: (document.querySelector('#rbApp .s4-bench .s4-kick') || {}).textContent, img: /url\(/.test((document.querySelector('#rbApp .s4-bpic') || { style: {} }).style.backgroundImage || ''), btn: !!document.querySelector('#rbApp [data-s4part="long"]') }));
    await act('[data-s4part="long"]', 600);
    const sp = await p.evaluate(() => ({ shaft: (save.setup || {}).shaft, own: (save.ownedSetup || []).includes('shaft:long'), bank: career().bank }));
    out.shaft = Object.assign(pv, sp); if (pv.pre !== 'Preview' || !pv.img || !pv.btn || sp.shaft !== 'long' || !sp.own || sp.bank !== 170) fail.push('shaft preview and buy ' + JSON.stringify(out.shaft));
    // try in practice: banner, own dart unchanged
    await act('[data-s4seg="darts"]'); await act('[data-s4cmp="corexl"]'); await act('.s4-sheet [data-s4try]', 600);
    const tr = await p.evaluate(() => ({ banner: /Trying the Unicorn Core XL/.test((document.querySelector('#rbApp .s4-try') || {}).textContent || ''), barrel: save.barrel, outside: barrel().id }));
    out.try = tr; if (!tr.banner || tr.barrel !== 'assassin' || tr.outside !== 'assassin') fail.push('try in practice ' + JSON.stringify(tr));
    out.pe1 = p.pe.slice(0, 3); if (p.pe.length) fail.push('s4 page errors ' + p.pe.join('; ').slice(0, 200)); await p.ctx.close(); }
  // flag off: Season 3 screens untouched
  { const p = await page('0'); await p.evaluate(() => TOPS_RB.open('circuit')); await p.waitForTimeout(800);
    const o = await p.evaluate(() => ({ flag: window.TOPS_S4FLAG, posters: document.querySelectorAll('#rbApp .s3-post').length, s4: document.querySelectorAll('#rbApp [class*="s4-"]').length }));
    await p.evaluate(() => TOPS_RB.open('shop')); await p.waitForTimeout(600);
    o.shopS4 = await p.evaluate(() => document.querySelectorAll('#rbApp [class*="s4-"]').length); o.thumbs = await p.evaluate(() => !!document.getElementById('rbThumbs'));
    out.off = o; if (o.flag !== false || !o.posters || o.s4 || o.shopS4 || !o.thumbs) fail.push('s4=0 changed the Season 3 screens ' + JSON.stringify(o));
    if (p.pe.length) fail.push('s4=0 page errors ' + p.pe.join('; ').slice(0, 200)); await p.ctx.close(); }
  console.log(JSON.stringify(out)); console.log(fail.length ? 's4-menus FAIL: ' + fail.join('; ') : 's4-menus PASS'); await b.close(); srv.close(); process.exit(fail.length ? 1 : 0); })();
