// S4 older screens set 4 (Engine, behind ?s4=1): Setup & gear, a part's page, Season 4 welcome, New look, Match loading. usage: node tests/s4-set4.js [dir]
//  360x740, bank $60: Shop > Setup & gear opens on Flights with the hero, the looks-only note and four tiles; the flight colours sit on one row;
//  no stat bars. Shafts > a row opens the Shafts page (every shaft, a preview, PRISM LONG · 48 MM); picking Prism Long offers Buy & equip $25
//  leaving $35; pressing it is the game's own buy (bank 35, shaft long, Equipped) and its 'Set up' line is a toast that doesn't move the page
//  and goes; at the bottom of the page the last row clears the action. The game's #s3Wel gets the Season 4 copy with the badge in the corner;
//  #s3V3New gets 'New look. Same you.' without claiming the career is unchanged. A Circuit start reloads into the loading card (both names,
//  Best of N legs, prize/points/entry) over the game's loader. Nothing wider than the screen. ?s4=0: none of it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ready = p => p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 });
  const ctxP = async (skipWel) => { const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    if (skipWel) await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); return { ctx, p }; };
  const setup = async (qs) => { const { ctx, p } = await ctxP(true); await p.goto(base + qs, { timeout: 180000 }); await ready(p); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); career().bank = 60; persist(); $('login').hidden = true; showHub('play'); });
    await p.waitForTimeout(2200); await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('shop'); });
    await p.waitForTimeout(700); await p.evaluate(() => { const s = document.querySelector('#rbApp [data-sub="setup"]'); if (s) s.click(); }); await p.waitForTimeout(1200); return { ctx, p }; };
  const wide = (p, root) => p.evaluate(root => [...document.querySelectorAll(root + ' *')].filter(e => { const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).position === 'fixed') return false; let l = q.left, r = q.right; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).overflowX !== 'visible') { const k = a.getBoundingClientRect(); l = Math.max(l, k.left); r = Math.min(r, k.right); } } return r > l && (r > innerWidth + 1 || l < -1); }).map(e => e.className || e.tagName).slice(0, 3), root);
  { const { p, ctx } = await setup('?s4=1'); const o = out.setup = {};
    Object.assign(o, await p.evaluate(() => { const sc = document.querySelector('#rbMain .rb-scr.s4g'); if (!sc) return { s4: false }; const sw = [...sc.querySelectorAll('.rb-sw .rb-swb')];
      return { s4: true, hero: !!sc.querySelector('.s4g-hero .s4g-dart') && /url\(/.test(sc.querySelector('.s4g-dart').style.backgroundImage), note: /never how they throw/.test((sc.querySelector('.s4g-note') || {}).textContent || ''), tiles: sc.querySelectorAll('.s4g-tile').length, on: (sc.querySelector('.s4g-tile.on') || {}).dataset ? sc.querySelector('.s4g-tile.on').dataset.s4part : null,
        sw: sw.length, swRows: new Set(sw.map(x => Math.round(x.getBoundingClientRect().top))).size, bars: [...sc.querySelectorAll('.rb-sbars')].filter(x => x.offsetParent).length, pills: sc.querySelectorAll('.s4g-list .rb-opt .s4g-pill, .s4g-list .rb-opt .s4g-price').length }; }));
    o.wide = await wide(p, '#rbMain');
    if (!o.s4 || !o.hero || !o.note || o.tiles !== 4 || o.on !== 'flight' || o.sw < 5 || o.swRows !== 1 || o.bars || o.pills < 2 || o.wide.length) fail.push('setup ' + JSON.stringify(o));
    await p.evaluate(() => document.querySelector('#rbApp [data-s4part="shaft"]').click()); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelector('#rbApp .rb-opt[data-part="shaft"]').click()); await p.waitForTimeout(900);
    const pg = out.page = await p.evaluate(() => { const g = document.querySelector('.s4g-page'); if (!g) return null; return { rows: g.querySelectorAll('.s4g-row').length, n: SHAFTS.length, img: /url\(/.test(g.querySelector('.s4g-prev i').style.backgroundImage), hidden: !document.querySelector('.s4g-hero').offsetParent }; });
    if (!pg || pg.rows !== pg.n || !pg.img || !pg.hidden) fail.push('part page ' + JSON.stringify(pg));
    await p.evaluate(() => [...document.querySelectorAll('.s4g-row')].find(r => r.dataset.pid === 'long').click()); await p.waitForTimeout(700);
    const pk = out.pick = await p.evaluate(() => ({ cap: document.querySelector('.s4g-prev span').textContent, go: (document.getElementById('s4gGo') || {}).textContent || '', cur: (save.setup || {}).shaft || 'med' }));
    if (!/Prism long · 48 mm/i.test(pk.cap) || !/Buy & equip · \$25/i.test(pk.go) || !/Leaves \$35/i.test(pk.go) || pk.cur === 'long') fail.push('pick ' + JSON.stringify(pk));
    const y0 = await p.evaluate(() => document.querySelector('.s4g-ph').getBoundingClientRect().top);
    await p.evaluate(() => document.getElementById('s4gGo').click()); await p.waitForTimeout(900);
    const by = out.buy = await p.evaluate(y0 => { const t = document.querySelector('#rbMain .s4g-toast'); const r = [...document.querySelectorAll('.s4g-row')].find(r => r.dataset.pid === 'long');
      return { bank: career().bank, shaft: (save.setup || {}).shaft, eq: !!(r && r.querySelector('.s4g-pill.w')), go: !!document.getElementById('s4gGo'), toast: t ? t.textContent.trim() : null, fixed: t ? getComputedStyle(t).position : null, moved: Math.round(document.querySelector('.s4g-ph').getBoundingClientRect().top - y0) }; }, y0);
    if (by.bank !== 35 || by.shaft !== 'long' || !by.eq || by.go || !/Prism long equipped/i.test(by.toast || '') || by.fixed !== 'fixed' || Math.abs(by.moved) > 2) fail.push('buy ' + JSON.stringify(by));
    await p.waitForTimeout(3300); out.toastGone = await p.evaluate(() => !document.querySelector('#rbMain .s4g-toast')); if (!out.toastGone) fail.push('toast stayed');
    await p.evaluate(() => [...document.querySelectorAll('.s4g-row')].find(r => r.dataset.pid === 'short').click()); await p.waitForTimeout(600);
    out.clear = await p.evaluate(async () => { const g = document.querySelector('.s4g-page'); let s = g.parentElement; while (s && s !== document.body && !(s.scrollHeight > s.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; if (s && s !== document.body) s.scrollTop = 1e6; else scrollTo(0, 1e6); await new Promise(r => setTimeout(r, 200));
      const rows = g.querySelectorAll('.s4g-row'), last = rows[rows.length - 1].getBoundingClientRect(), act = document.getElementById('s4gGo'); const nav = document.querySelector('#rbApp .rb-nav, #rbApp nav'); const navTop = nav ? nav.getBoundingClientRect().top : innerHeight;
      return { last: Math.round(last.bottom), act: act ? Math.round(act.getBoundingClientRect().top) : null, nav: Math.round(navTop) }; });
    if (out.clear.act == null || out.clear.last > out.clear.act + 1 || out.clear.last > out.clear.nav + 1) fail.push('last row under the action ' + JSON.stringify(out.clear));
    await p.evaluate(() => document.getElementById('s4gBack').click()); await p.waitForTimeout(500); out.back = await p.evaluate(() => !document.querySelector('.s4g-page') && !!document.querySelector('.s4g-hero').offsetParent); if (!out.back) fail.push('back');
    if (p._pe.length) fail.push('setup page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await ctxP(false); await p.goto(base + '?s4=1&look=0', { timeout: 180000 }); await ready(p);   /* the emergency look (?look=0) keeps the older welcome; the game's own Season welcome, once per device */
    for (let i = 0; i < 40 && !(await p.evaluate(() => !!document.getElementById('s3Wel'))); i++) await p.waitForTimeout(500); await p.waitForTimeout(500);
    const w = out.wel = await p.evaluate(() => { const d = document.getElementById('s3Wel'); if (!d) return null; const k = d.querySelector(':scope > .s3-welk'), r = k && k.getBoundingClientRect();
      return { s4: d.classList.contains('s4w'), k: k && k.textContent, corner: r ? r.left < 30 && r.top < 40 : false, h: (d.querySelector('h2') || {}).textContent, li: d.querySelectorAll('li').length, go: (d.querySelector('#s3WelGo') || {}).textContent }; });
    if (!w || !w.s4 || w.k !== 'Season 5' || !w.corner || !/A new season\.\s*A new career\./i.test(w.h) || w.li !== 3 || !/Start your career/i.test(w.go)) fail.push('welcome ' + JSON.stringify(w));
    await p.evaluate(() => { const d = document.getElementById('s3Wel'); if (d) d.remove(); save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = 0; save.vlook = { v: 1, base: 'dazza', acc: [], at: Date.now() }; persist(); $('login').hidden = true; showTitle(); });
    for (let i = 0; i < 30 && !(await p.evaluate(() => !!document.getElementById('s3V3New'))); i++) await p.waitForTimeout(500); await p.waitForTimeout(800);
    const n = out.newlook = await p.evaluate(() => { const d = document.getElementById('s3V3New'); if (!d) return null; return { s4: d.classList.contains('s4n'), h: (d.querySelector('h2') || {}).textContent, p: (d.querySelector('p') || {}).textContent, art: !!d.querySelector('.s4n-art'), tag: !!d.querySelector('.s4n-tag') }; });
    if (!n || !n.s4 || !/New look\.\s*Same you\./i.test(n.h) || /career, cards and stats/i.test(n.p) || !/records come with you/.test(n.p) || !n.art || !n.tag) fail.push('new look ' + JSON.stringify(n));
    if (n) out.newlook.wide = await wide(p, '#s3V3New'); if (n && out.newlook.wide.length) fail.push('new look wide ' + JSON.stringify(out.newlook.wide));
    await p.evaluate(() => { const d = document.getElementById('s3V3New'); if (d) d.remove(); save.v3NewLook = Date.now(); persist(); showHub('play'); }); await p.waitForTimeout(1500);
    await p.evaluate(() => { try { TOPS_TOWNVIEW.close('t'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); });
    await p.waitForTimeout(4500); await p.evaluate(() => TOPS_RESET.go('start', { fn: 'playNext', args: [], flags: {} }));
    await p.waitForEvent('load', { timeout: 60000 }).catch(() => {}); for (let i = 0; i < 60 && !(await p.evaluate(() => !!document.getElementById('s4Ld')).catch(() => false)); i++) await p.waitForTimeout(50);
    const l = out.loading = await p.evaluate(() => { const c = document.getElementById('s4Ld'); if (!c) return null; return { on: document.getElementById('loading').classList.contains('s4ld-on'), names: [...c.querySelectorAll('.s4ld-p b')].map(x => x.textContent), imgs: c.querySelectorAll('.s4ld-ring img').length, f: (c.querySelector('.s4ld-f') || {}).textContent, cells: c.querySelectorAll('.s4ld-cells > div').length, k: (c.querySelector('.s4ld-k') || {}).textContent }; }).catch(e => ({ err: e.message }));
    if (!l || !l.on || l.names.length !== 2 || l.names[0] !== 'Hayden' || !l.names[1] || l.imgs !== 2 || !/Best of \d+ legs/i.test(l.f || '') || l.cells < 2 || !/^Next up/i.test(l.k || '')) fail.push('loading ' + JSON.stringify(l));
    if (p._pe.length) fail.push('overlay page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await setup('?s4=0'); out.off = await p.evaluate(() => ({ s4: !!document.querySelector('.s4g, .s4g-tiles'), list: !!document.querySelector('#rbMain .rb-stlist') })); if (out.off.s4 || !out.off.list) fail.push('off ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-set4'); })();
