// Card Room screen (new homes): the arrow opens it, the plate loads, your best cards sit in the wall frames (rarity first), the Back button is 44px and on screen, the binders and the door sit on screen,
// Escape/door close it, the binders open the collection. Embedded boxes match Director's cardroom.json. usage: node tests/s4-cardroom.js [dir]  (SHOTS=<folder> saves screenshots)
// 25 Dec: the screen is checked from the old home (?look=0), which has its arrow; the way in from Your Place is checked by a tap in tests/s5-yourplace.js (9)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
const DATA = JSON.parse(fs.readFileSync(path.join(dir, 's3/town/art/home/home_new.json'), 'utf8')).homes;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] }); const fail = []; if (SH) fs.mkdirSync(SH, { recursive: true });
  const hit = (a, c, m) => a.left < c.right + m && a.right > c.left - m && a.top < c.bottom + m && a.bottom > c.top - m;
  for (const [tag, vp, mob] of [['m390', { width: 390, height: 844 }, true], ['d1280', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: mob, isMobile: mob }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    try {
      await p.goto(base + '?s4=1&homenew=1&look=0', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500);
      await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; career().bank = 3000; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
      const gone = () => p.waitForFunction(() => !document.querySelector('.s4cr'), null, { timeout: 5000 }).catch(() => {});   /* the room fades out for 170 ms: a slow runner needs longer than a fixed wait */
      const J = JSON.parse(fs.readFileSync(path.join(dir, 's3/s4home/cardroom/cardroom.json'), 'utf8')); const EM = await p.evaluate(() => TOPS_S4CR.CR);
      for (const id of ['shed', 'penthouse', 'lodge']) { const o = J.homes ? J.homes[id] : J[id], e = EM[id]; ['frames', 'binders', 'door'].forEach(k => { const a = (o.boxes || o)[k]; if (!a || a.some((v, i) => Math.abs(v - e[k][i]) > .0015)) fail.push(`${id}: embedded ${k} differs from cardroom.json`); }); }
      await p.evaluate(() => { const t = TC_API.st(); t.own = {}; TC_API.D.CARDS.slice(0, 20).forEach(c => { t.own[c.id || c[0]] = 1; }); persist(); });
      for (const id of ['shed', 'penthouse', 'lodge']) {
        await p.evaluate(id => { document.querySelectorAll('.s4cr,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_HOME.setAlt(career(), id); TOPS_RB.open('home'); }, id);
        await p.waitForFunction(id => { const h = document.querySelector('#rbApp .s4hh'); const pl = document.querySelector('#rbApp .s4hh-pl'); return h && h.dataset.home === id && pl && pl.complete && pl.naturalWidth && document.querySelector('#rbApp .s4hh-cr'); }, id, { timeout: 60000 }); await p.waitForTimeout(1500);
        const t = `${tag} ${id}`; await p.evaluate(() => document.querySelector('#rbApp .s4hh-cr').click());
        try { await p.waitForFunction(() => { const pl = document.querySelector('.s4cr .s4cr-pl'); return pl && pl.complete && pl.naturalWidth > 100; }, null, { timeout: 20000 }); } catch (e) { fail.push(`${t}: Card Room did not open / plate did not load`); continue; }
        await p.waitForTimeout(400);
        const r = await p.evaluate(() => { const q = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }, d = document.querySelector('.s4cr'), v = q(d.querySelector('.s4cr-view'));
          return { dlg: d.getAttribute('role') + d.getAttribute('aria-modal'), home: d.dataset.home, V: v, back: q(d.querySelector('[data-cr=back]')), binders: q(d.querySelector('.s4cr-hit[data-cr=binders]')), door: q(d.querySelector('[data-cr=door]')), col: q(d.querySelector('.s4cr-col')), fr: q(d.querySelector('.s4cr-fr')),
            cards: [...d.querySelectorAll('.s4cr-c')].map(c => ({ id: c.dataset.card, r: c.dataset.r, bg: c.style.backgroundImage || (c.querySelector('.tk-img') || {}).src || '', box: q(c) })), focus: document.activeElement && document.activeElement.dataset.cr, pl: q(d.querySelector('.s4cr-pl')) }; });
        if (r.dlg !== 'dialogtrue') fail.push(`${t}: not a modal dialog`); if (r.home !== id) fail.push(`${t}: wrong home ${r.home}`);
        if (r.back.w < 44 || r.back.h < 44) fail.push(`${t}: Back smaller than 44px`); if (r.back.l < 0 || r.back.r > vp.width) fail.push(`${t}: Back off screen`); if (r.focus !== 'back') fail.push(`${t}: focus not on Back`);
        if (r.cards.length !== 12) fail.push(`${t}: ${r.cards.length} cards on the wall, wanted 12`);
        const RK = { legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 }; for (let i = 1; i < r.cards.length; i++) if ((RK[r.cards[i].r] || 1) > (RK[r.cards[i - 1].r] || 1)) fail.push(`${t}: wall not ordered by rarity at ${i}`);
        r.cards.forEach((c, i) => { if (!c.bg.includes('assets/cards/art/' + c.id) && !c.bg.includes('s4/look/cards/t/' + c.id + '.webp')) fail.push(`${t}: card ${i} art`); if (c.box.w < 8 || c.box.h < 10) fail.push(`${t}: card ${i} tiny ${c.box.w.toFixed(1)}x${c.box.h.toFixed(1)}`); if (c.box.l < r.fr.l - 1 || c.box.r > r.fr.r + 1 || c.box.t < r.fr.t - 1 || c.box.b > r.fr.b + 1) fail.push(`${t}: card ${i} outside the frames box`); if (c.box.r > vp.width + 1 || c.box.l < -1) fail.push(`${t}: card ${i} off screen`); });
        console.log(t, 'card', r.cards[0] && (r.cards[0].box.w.toFixed(0) + 'x' + r.cards[0].box.h.toFixed(0)), 'plate', r.pl.w.toFixed(0) + 'x' + r.pl.h.toFixed(0));
        [['binders', r.binders], ['door', r.door]].forEach(([n, b]) => { if (b.w < 44 || b.h < 44) fail.push(`${t}: ${n} target under 44px (${b.w.toFixed(0)}x${b.h.toFixed(0)})`); });
        r.cards.forEach((c, i) => { if (c.box.l < r.V.l - 1 || c.box.r > r.V.r + 1 || c.box.t < r.V.t - 1 || c.box.b > r.V.b + 1) fail.push(`${t}: card ${i} outside the view when opened`); });
        if (!r.col || r.col.h < 44) fail.push(`${t}: no 44px 'Open your collection' button`);
        if (vp.width < 600 && r.cards[0].box.w < 40) fail.push(`${t}: cards too small on a phone (${r.cards[0].box.w.toFixed(0)}px wide)`);
        { const seen = new Set(); for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; return a && a.closest('.s4cr') ? (a.dataset.cr || a.className) : 'OUTSIDE'; })); }
          if (seen.has('OUTSIDE')) fail.push(`${t}: Tab left the dialog`); if (seen.size < 3) fail.push(`${t}: Tab reaches only ${[...seen].join(',')}`);
          await p.keyboard.press('Shift+Tab'); if (await p.evaluate(() => { const a = document.activeElement; return !(a && a.closest('.s4cr')); })) fail.push(`${t}: Shift+Tab left the dialog`); }
        if (SH) await p.screenshot({ path: path.join(SH, `cardroom_${tag}_${id}.png`) });
        await p.keyboard.press('Escape'); await gone(); if (await p.evaluate(() => !!document.querySelector('.s4cr'))) fail.push(`${t}: Escape did not close`);
        await p.evaluate(() => document.querySelector('#rbApp .s4hh-cr').click()); await p.waitForSelector('.s4cr [data-cr=door]'); await p.evaluate(() => document.querySelector('.s4cr [data-cr=door]').click()); await gone(); if (await p.evaluate(() => !!document.querySelector('.s4cr'))) fail.push(`${t}: door did not close`);
        await p.evaluate(() => document.querySelector('#rbApp .s4hh-cr').click()); await p.waitForSelector('.s4cr [data-cr=binders]'); await p.evaluate(() => document.querySelector('.s4cr .s4cr-hit[data-cr=binders]').click()); await gone(); await p.waitForTimeout(600);
        if (await p.evaluate(() => !!document.querySelector('.s4cr'))) fail.push(`${t}: binders left the room open`); if (!await p.evaluate(() => !!document.querySelector('.tc-sheet,.tc-binder,[class*=binder]'))) fail.push(`${t}: binders did not open the collection`);
      }
    } catch (e) { fail.push(tag + ' threw: ' + (e && e.message || e).slice(0, 300)); }
    if (pe.length) fail.push(tag + ' page errors ' + JSON.stringify(pe.slice(0, 3))); await ctx.close();
  }
  console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: Card Room screen opens from the arrow, plate + 12 best cards in frames, targets 44px and on screen, Escape/door/binders (shed, penthouse, lodge; 390 and 1280)');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
