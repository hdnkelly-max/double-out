// S4 hub (rewritten 6 Dec for the new Circuit/Home/menu group 2+3 screens; the old ladder, posters and town checks went with the old UI, doc 121 rule 8).
//  Shell: five tabs under the content. Money: balance bar against the next entry, In/Out/Net, no ticket icons. Circuit Results: empty state with an action.
//  Shop: Darts grid, shorter hero, filter chips. Locker: Loadout has no throwing bars, Stats has them. Nothing wider than the screen at 360/390/430.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const boot = async (qs, W, H) => {
    const ctx = await b.newContext({ viewport: { width: W || 390, height: H || 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = [], town = [];
    p.on('pageerror', e => pe.push(e.message)); p.on('request', q => { if (/\/s3\/town\//.test(q.url())) town.push(q.url()); });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true;
      try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('circuit'); });
    return { ctx, p, pe, town };
  };

  const sh = L2 => L2;
  for (const [W, H] of [[390, 844], [360, 740], [430, 932]]) {
    const { ctx, p, pe } = await boot('?s3=1&s4=1&town=1', W, H);
    const go = async t => { await p.evaluate(t => { const b = document.querySelector(`#rbTabs [data-t="${t}"]`); if (b) b.click(); }, t); await p.waitForTimeout(900); };
    const wide = () => p.evaluate(() => [...document.querySelectorAll('#rbMain *')].filter(e => { const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).position === 'fixed') return false; let a = e.parentElement, clip = false; while (a && a.id !== 'rbMain') { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { clip = true; break; } a = a.parentElement; } return !clip && q.right > innerWidth + 1; }).slice(0, 3).map(e => e.className));
    const o = out['w' + W] = {};
    o.tabs = await p.evaluate(() => [...document.querySelectorAll('#rbTabs [data-t]')].map(b => b.dataset.t).join(','));
    if (o.tabs !== 'home,circuit,mate,shop,locker') fail.push(W + ': tabs ' + o.tabs);
    await p.evaluate(() => { const b = document.getElementById('rbBank'); if (b) b.click(); }); await p.waitForTimeout(900);
    o.money = await p.evaluate(() => ({ huge: (document.querySelector('.s4h-huge') || {}).textContent, aff: !!document.querySelector('.s4h-aff .s4h-affb'), net: document.querySelectorAll('.s4h-net span').length, tix: document.querySelectorAll('.s4h-tix i').length, bank: career().bank }));
    if (o.money.huge !== '$' + o.money.bank || !o.money.aff || o.money.net !== 3 || o.money.tix) fail.push(W + ': Money ' + JSON.stringify(o.money));
    let w = await wide(); if (w.length) fail.push(W + ': money wide ' + w);
    await go('circuit');
    o.res = await p.evaluate(() => { const r = document.querySelector('[data-s4p="results"]'); if (!r) return null; r.click(); return 1; }); await p.waitForTimeout(700);
    o.r0 = await p.evaluate(() => ({ btn: !!document.querySelector('.s4p-r0b'), grid: document.querySelectorAll('.s4p-r0g span').length }));
    if (!o.res || !o.r0.btn || o.r0.grid !== 3) fail.push(W + ': Results empty state ' + JSON.stringify(o.r0));
    await p.evaluate(() => { const b = document.querySelector('.s4p-r0b'); if (b) b.click(); }); await p.waitForTimeout(600);
    o.week = await p.evaluate(() => document.querySelector('[data-s4p="now"]').getAttribute('aria-selected'));
    if (o.week !== 'true') fail.push(W + ': Play your first event did not open This week');
    w = await wide(); if (w.length) fail.push(W + ': circuit wide ' + w);
    await go('shop');
    o.shop = await p.evaluate(() => { const g = document.querySelector('.s4h-dgrid'), tiles = g ? g.querySelectorAll('.rb-th[data-bid]') : []; return { grid: !!g && getComputedStyle(g).display === 'grid', tiles: tiles.length, barrels: BARRELS.length, hero: !!document.querySelector('.s4h-shero'), chips: document.querySelectorAll('.s4h-fl button').length }; });
    if (!o.shop.grid || o.shop.tiles !== o.shop.barrels || !o.shop.hero || o.shop.chips < 2) fail.push(W + ': Shop ' + JSON.stringify(o.shop));
    w = await wide(); if (w.length) fail.push(W + ': shop wide ' + w);
    await go('locker');
    o.lk = await p.evaluate(() => ({ hero: !!document.querySelector('.s4h-lhero'), lvl: !!document.querySelector('.s4h-lvl'), bars: document.querySelectorAll('.rb-stt').length }));
    if (!o.lk.hero || !o.lk.lvl || o.lk.bars) fail.push(W + ': Locker Loadout ' + JSON.stringify(o.lk));
    await p.evaluate(() => document.querySelector('[data-lk="stats"]').click()); await p.waitForTimeout(600);
    o.st = await p.evaluate(() => document.querySelectorAll('.rb-stt').length);
    if (o.st !== 5) fail.push(W + ': Stats bars ' + o.st);
    w = await wide(); if (w.length) fail.push(W + ': locker wide ' + w);
    o.pe = pe.slice(0, 3); if (pe.length) fail.push(W + ': page errors ' + pe.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(JSON.stringify(out).slice(0, 1800));
  console.log(fail.length ? 's4-hub FAIL: ' + fail.join('; ') : 's4-hub PASS (tabs, Money, Results empty, Shop, Locker, 360/390/430)');
  process.exit(fail.length ? 1 : 0);
})();
