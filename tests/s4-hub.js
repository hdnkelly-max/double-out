// S4 hub redesign, piece 1 (Experience wip/s4/hub, built in by Engine): top bar, tabs at the bottom, the Circuit tab. usage: node tests/s4-hub.js [dir]
//  OFF ?s4=0: the menus are today's (no .s4h, tabs on top, the Circuit's own level card and posters)
//  ON  ?s4=1: tabs sit under the content with an icon each; the same five tab ids; the career card has the 7-step ladder (you, locked, Palace);
//      one poster per Circuit event with the same Book button (data-s3book); exactly one RECOMMENDED when you can afford something, and it's the
//      cheapest ranking night (points to move up; Killer/Cricket only if nothing else); at 390x844 its Book button is inside the first screen; Book it books the same event and money as the Circuit's own button;
//      nothing wider than the screen at 360, 390 and 430; Results still lists the history. SHOTS=<dir> also saves screenshots.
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
  const SR = s => `document.getElementById('s4Town')&&document.getElementById('s4Town').shadowRoot.querySelector(${JSON.stringify(s)})`;
  const tap = async (p, s) => { const ok = await p.evaluate(`(()=>{const e=${SR(s)};if(!e)return false;e.click();return true})()`); if (!ok) throw new Error('no ' + s); };
  const isOpen = p => p.evaluate(() => !!(window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.isOpen()));
  const waitOpen = async (p, want, ms) => { for (let i = 0; i < (ms || 8000) / 200; i++) { if ((await isOpen(p)) === want) return true; await p.waitForTimeout(200); } return false; };
  // markers on screen (not .far), as boxes; plus the HUD boxes; any overlap fails
  const clutter = p => p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot, bx = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
    const m = [...sr.querySelectorAll('.bcn:not(.far)')].filter(e => getComputedStyle(e).opacity > .05 && e.getClientRects().length).map(e => ({ id: e.dataset.b, r: bx(e.querySelector('.pill,.o') || e) }));
    const hud = ['title', 'chip'].map(id => sr.getElementById(id)).filter(Boolean).map(e => ({ id: '#' + e.id, r: bx(e) })); const ov = (a, b) => a[0] < b[2] - 1 && a[2] > b[0] + 1 && a[1] < b[3] - 1 && a[3] > b[1] + 1; const bad = [];
    for (let i = 0; i < m.length; i++) { for (let j = i + 1; j < m.length; j++) if (ov(m[i].r, m[j].r)) bad.push(m[i].id + '/' + m[j].id); for (const h of hud) if (ov(m[i].r, h.r)) bad.push(m[i].id + '/' + h.id); }
    return { n: m.length, ids: m.map(x => x.id), bad }; });


  const SH = process.env.SHOTS; const shot = async (p, n) => { if (SH) await p.screenshot({ path: path.join(SH, n + '.png'), fullPage: false }); };
  const toMenus = async p => { await waitOpen(p, true, 12000); await p.waitForTimeout(1500); await tap(p, '[data-a="circuit"]'); await waitOpen(p, false, 5000); await p.waitForTimeout(1200); };
  const state = p => p.evaluate(() => { const a = document.getElementById('rbApp'), tabs = document.getElementById('rbTabs'), main = document.getElementById('rbMain'), r = e => e && e.getBoundingClientRect();
    const C = TOPS_CIRCUIT, c = TOPS_S3._circ(), cal = C.calendar(c);
    return { s4h: a.classList.contains('s4h'), tabsBelow: r(tabs).top >= r(main).bottom - 1, icons: [...tabs.querySelectorAll('button')].filter(b => b.querySelector('svg')).length, ids: [...tabs.querySelectorAll('button')].map(b => b.dataset.t).join(','),
      steps: document.querySelectorAll('.s4h-st').length, you: document.querySelectorAll('.s4h-st.you').length, locked: document.querySelectorAll('.s4h-st.lk').length, pal: document.querySelectorAll('.s4h-st.pal').length,
      posts: document.querySelectorAll('.s4h-post').length, oldPosts: document.querySelectorAll('.s3-post').length, cal: cal.length, recs: [...document.querySelectorAll('.s4h-post.rec [data-s3book]')].map(b => b.dataset.s3book),
      cheapest: (() => { const C = TOPS_CIRCUIT, ok = cal.filter(e => e.canAfford && !e.invite), rk = ok.filter(e => !e.noRank && C.pointsFor(e, 'W') > 0 && !(e.format && /killer|cricket/.test(e.format.kind))); return (rk.length ? rk : ok).sort((a, b) => a.cost - b.cost || a.size - b.size).map(e => e.id)[0] || null; })(),
      recBtn: (() => { const b = document.querySelector('.s4h-post.rec [data-s3book]'); return b ? Math.round(b.getBoundingClientRect().bottom) : null; })(), vh: innerHeight,
      wide: [...document.querySelectorAll('#rbApp *')].filter(e => { const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).position === 'fixed') return false; let l = q.left, r = q.right; for (let a = e.parentElement; a && a.id !== 'rbApp'; a = a.parentElement) { if (getComputedStyle(a).overflowX !== 'visible') { const k = a.getBoundingClientRect(); l = Math.max(l, k.left); r = Math.min(r, k.right); } } return r > l && (r > innerWidth + 1 || l < -1); }).slice(0, 4).map(e => e.className || e.tagName),
      bank: career().bank }; });

  // OFF
  { const { ctx, p, pe } = await boot('?s3=1&s4=0'); await p.waitForTimeout(2500); out.off = await state(p); out.off.pe = pe.slice(0, 2);
    if (out.off.s4h || out.off.posts || !out.off.oldPosts || out.off.tabsBelow) fail.push('OFF: the menus changed with ?s4=0 ' + JSON.stringify(out.off));
    await shot(p, 'hub_off_390'); await ctx.close(); }
  // ON
  for (const [W, H] of [[390, 844], [360, 740], [430, 932]]) {
    const { ctx, p, pe } = await boot('?s3=1&s4=1&town=1', W, H); await toMenus(p); const o = out['on' + W] = await state(p);
    if (!o.s4h || !o.tabsBelow || o.icons !== 5 || o.ids !== 'home,circuit,money,shop,locker') fail.push(`ON ${W}: shell ` + JSON.stringify(o));
    if (o.steps !== 7 || o.you !== 1 || o.locked !== 6 || o.pal !== 1) fail.push(`ON ${W}: ladder ` + JSON.stringify([o.steps, o.you, o.locked, o.pal]));
    if (o.posts !== o.cal || o.oldPosts) fail.push(`ON ${W}: ${o.posts} posters for ${o.cal} events`);
    if (o.recs.length !== 1 || o.recs[0] !== o.cheapest) fail.push(`ON ${W}: recommended ${JSON.stringify(o.recs)} (want the cheapest ranking night you can afford: ${o.cheapest})`);
    /* S4 house hub (Producer 30 Nov 10:06): the first-screen book is Home's Tonight card now; the Phone (this Circuit) has its header on top */
    if (W === 390) { const hb = await p.evaluate(() => { TOPS_RB.open('home'); const g = document.querySelector('.s4hh-go'), t = document.querySelector('#rbTabs'); const r = g && Math.round(g.getBoundingClientRect().bottom), top = t && Math.round(t.getBoundingClientRect().top); TOPS_RB.open('circuit'); return [r, top]; });
      if (!(hb[0] && hb[0] <= hb[1])) fail.push(`ON 390: Home's PLAY TONIGHT (bottom ${hb[0]}) is not above the tabs (${hb[1]})`); }
    if (o.wide.length) fail.push(`ON ${W}: wider than the screen: ${o.wide.join(', ')}`);
    await shot(p, 'hub_circuit_' + W);
    if (W === 390) {
      await p.evaluate(() => { const s = document.querySelector('#rbMain .rb-scr'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(400); await shot(p, 'hub_circuit_390_end');
      await p.evaluate(() => { const s = document.querySelector('#rbMain .rb-scr'); s.scrollTop = 0; document.querySelector('[data-s3sub="results"]').click(); }); await p.waitForTimeout(600);
      o.results = await p.evaluate(() => document.querySelector('#rbMain').textContent.replace(/\s+/g, ' ').slice(0, 3000)); await shot(p, 'hub_results_390');
      if (!/No events yet|Week/.test(o.results)) fail.push('ON: Results tab ' + o.results);
      await p.evaluate(() => document.querySelector('[data-s3sub="week"]').click()); await p.waitForTimeout(600);
      // Book it through the new poster: the Circuit's own booking (bank 60 -> 55, the event live)
      const b0 = o.bank, id = o.recs[0]; await p.evaluate(id => document.querySelector(`[data-s3book="${id}"]`).click(), id); await p.waitForTimeout(1500);
      o.book = await p.evaluate(() => ({ bank: career().bank, live: TOPS_S3._circ().live && TOPS_S3._circ().live.id, match: typeof S !== 'undefined' && !!S && !!S.p }));
      const ev = await p.evaluate(id => TOPS_CIRCUIT.eventOf(id), id).catch(() => null);
      if (o.book.live !== id && !o.book.match) fail.push('ON: Book it did not book the event ' + JSON.stringify(o.book));
      // piece 2: Money and Practice in the new skin (fresh career: no history yet)
      await p.evaluate(() => document.querySelector('#rbTabs [data-t="money"]').click()); await p.waitForTimeout(600);
      o.money = await p.evaluate(() => ({ huge: (document.querySelector('.s4h-huge') || {}).textContent, tix: document.querySelectorAll('.s4h-tix i').length, on: document.querySelectorAll('.s4h-tix i.on').length, tiles: document.querySelectorAll('.s4h-mt').length, rows: document.querySelectorAll('.s4h-tl li').length, go: !!document.querySelector('.s4h-io [data-go="circuit"]'), liveLine: /You're in/.test((document.querySelector('.s4h-io') || {}).textContent || ''), bank: career().bank, hist: (TOPS_S3._circ().history || []).length }));
      if (o.money.huge !== '$' + o.money.bank || o.money.tix !== 10 || o.money.tiles !== 3 || o.money.rows !== Math.min(30, o.money.hist) || (!o.money.hist && !o.money.go && !o.money.liveLine)) fail.push('ON: Money tab ' + JSON.stringify(o.money));
      await p.evaluate(() => TOPS_RB.open('practice')); await p.waitForTimeout(600);   /* S4 house hub: Practice is the dartboard now, off the nav */
      o.prac = await p.evaluate(() => ({ drills: document.querySelectorAll('.s4h-drill[data-drill]').length, old: document.querySelectorAll('button.rb-row[data-drill]').length, ids: [...document.querySelectorAll('.s4h-drill[data-drill]')].map(b => b.dataset.drill).join(',') }));
      if (!o.prac.drills || o.prac.old) fail.push('ON: Practice rows ' + JSON.stringify(o.prac));
      for (const t of ['money', 'shop', 'locker', 'practice']) { await p.evaluate(t => { const b = document.querySelector(`#rbTabs [data-t="${t}"]`); if (b) b.click(); }, t).catch(() => {}); await p.waitForTimeout(500); await shot(p, 'hub_' + t + '_390'); }
      // piece 3: Shop (selected dart big, looks-only note, every dart in a two-column grid, tapping a tile still selects it) and Locker
      await p.evaluate(() => document.querySelector('#rbTabs [data-t="shop"]').click()); await p.waitForTimeout(500);
      o.shop = await p.evaluate(() => { const g = document.querySelector('.s4h-dgrid'), tiles = g ? [...g.querySelectorAll('.rb-th[data-bid]')] : [];
        return { grid: !!g && getComputedStyle(g).display === 'grid', tiles: tiles.length, barrels: BARRELS.length, named: tiles.filter(t => t.querySelector('.s4h-dn b')).length, note: (document.querySelector('.s4h-note') || {}).textContent || '', neutral: !!window.TOPS_KIT_NEUTRAL, hero: (document.querySelector('.s4h-shero .rb-big') || {}).textContent || '' }; });
      await p.evaluate(() => { const t = [...document.querySelectorAll('.s4h-dgrid .rb-th[data-bid]')].find(x => x.getAttribute('aria-pressed') !== 'true'); if (t) t.click(); }); await p.waitForTimeout(500);
      o.shop.hero2 = await p.evaluate(() => (document.querySelector('.s4h-shero .rb-big') || {}).textContent || ''); o.shop.reshaped = await p.evaluate(() => !!document.querySelector('.s4h-dgrid .s4h-dn')); await shot(p, 'hub_shop_390_pick');
      if (!o.shop.grid || o.shop.tiles !== o.shop.barrels || o.shop.named !== o.shop.tiles || (o.shop.neutral && !/Looks only/i.test(o.shop.note)) || !o.shop.hero || o.shop.hero2 === o.shop.hero || !o.shop.reshaped) fail.push('ON: Shop ' + JSON.stringify(o.shop));
      await p.evaluate(() => document.querySelector('#rbTabs [data-t="locker"]').click()); await p.waitForTimeout(500);
      o.locker = await p.evaluate(() => ({ hero: !!document.querySelector('.s4h-lhero'), lvl: !!document.querySelector('.s4h-lvl'), game: (document.querySelector('.s4h-game .rb-sh h3') || {}).textContent || null, kitWords: /from your kit/i.test((document.querySelector('.s4h-game') || {}).textContent || ''), lo: document.querySelectorAll('.s4h-lo').length, neutral: !!window.TOPS_KIT_NEUTRAL }));
      if (!o.locker.hero || !o.locker.lvl || (o.locker.game !== null && o.locker.game !== 'How you throw') || (o.locker.neutral && (o.locker.kitWords || o.locker.lo !== 2))) fail.push('ON: Locker ' + JSON.stringify(o.locker)); await shot(p, 'hub_locker_390');
      await p.evaluate(() => { const s = document.querySelector('#rbMain .rb-scr'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(400); await shot(p, 'hub_locker_390_end');
      // a reshaped drill row still starts its drill (rb.js's own handler on the same button)
      await p.evaluate(() => TOPS_RB.open('practice')); await p.waitForTimeout(500);
      await p.evaluate(() => document.querySelector('.s4h-drill[data-drill]').click()); await p.waitForTimeout(2500);
      o.drill = await p.evaluate(() => ({ drill: !!(typeof S !== 'undefined' && S && S.drill), rb: !document.getElementById('rbApp').hidden }));
      if (!o.drill.drill) fail.push('ON: tapping a drill row did not start the drill ' + JSON.stringify(o.drill));
    }
    if (W !== 390) for (const t of ['money', 'practice', 'shop', 'locker']) { // the piece 2 tabs at the narrow and wide sizes: nothing clipped, text not shrunk below 12 px in the money tiles
      await p.evaluate(t => { const b = document.querySelector(`#rbTabs [data-t="${t}"]`); if (b) b.click(); }, t); await p.waitForTimeout(1300); await shot(p, 'hub_' + t + '_' + W);
      const r = await p.evaluate(() => ({ wide: [...document.querySelectorAll('#rbApp *')].filter(e => { const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).position === 'fixed') return false; let l = q.left, r = q.right; for (let a = e.parentElement; a && a.id !== 'rbApp'; a = a.parentElement) { if (getComputedStyle(a).overflowX !== 'visible') { const k = a.getBoundingClientRect(); l = Math.max(l, k.left); r = Math.min(r, k.right); } } return r > l && (r > innerWidth + 1 || l < -1); }).slice(0, 4).map(e => e.className || e.tagName),
        w0: (() => { const e = [...document.querySelectorAll('#rbApp .s4h-dn')].find(x => { const q = x.getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1; }); if (!e) return null; const q = e.getBoundingClientRect(); const ch = []; for (let a = e.parentElement; a && a.id !== 'rbApp' && ch.length < 6; a = a.parentElement) ch.push((a.className || a.tagName) + ':' + getComputedStyle(a).overflowX + ':' + Math.round(a.getBoundingClientRect().left) + '/' + Math.round(a.getBoundingClientRect().right)); return { r: [Math.round(q.left), Math.round(q.right)], ch }; })(), diag: (() => { const g = document.querySelector('.s4h-dgrid'); if (!g) return null; const r = e => { const k = e.getBoundingClientRect(); return [Math.round(k.left), Math.round(k.right)]; }; const t = g.querySelector('.rb-th:nth-child(2)'); return { g: r(g), gd: getComputedStyle(g).display, cols: getComputedStyle(g).gridTemplateColumns, t: t && r(t), tw: t && getComputedStyle(t).width, dn: t && t.querySelector('.s4h-dn') && r(t.querySelector('.s4h-dn')), scr: r(document.querySelector('#rbMain .rb-scr')), iw: innerWidth }; })(), cut: [...document.querySelectorAll('.s4h-mt b, .s4h-dtx b')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), cap: Math.min(99, ...[...document.querySelectorAll('.s4h-mt span')].map(e => parseFloat(getComputedStyle(e).fontSize))) }));
      if (r.wide.length || r.cut.length || r.cap < 12) fail.push(`ON ${W} ${t}: ` + JSON.stringify(r));
    }
    o.pe = pe.slice(0, 3); if (pe.length) fail.push(`ON ${W}: page errors ` + pe.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(JSON.stringify(out).slice(0, 1800));
  console.log(fail.length ? 's4-hub FAIL: ' + fail.join('; ') : 's4-hub PASS (shell, ladder, posters, recommended, booking, 360/390/430)');
  process.exit(fail.length ? 1 : 0);
})();
