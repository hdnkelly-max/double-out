// PACK-ROOM CHECK (QA, 8 Dec): every pack and every home draws the dartboard, the frames, the rug and the oche, the figure and every hotspot, at 390x844 and 390x600,
// after a real set buy (TOPS_HOMEITEMS.buyBundleCosmetic) and after a reload. Guards the v6.02 class of bug (a paid pack that leaves the room wrong).
// usage: node tests/pack-rooms.js <built dir> [SHOTS dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || '.'), SH = process.argv[3] || '';
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1&homenew=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], rows = [];
  const three = path.resolve(__dirname, '../node_modules/three/build/three.min.js');
  for (const [W, H] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const pe = [];
    p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    if (fs.existsSync(three)) await p.route(/cdnjs.*three/, r => r.fulfill({ path: three, contentType: 'text/javascript' }));
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE && window.TOPS_HOMEITEMS, null, { timeout: 240000 });
    const list = await p.evaluate(() => TOPS_HOMEITEMS.BUNDLES.filter(b => b.plate).map(b => ({ id: b.id, home: b.home, plate: b.plate })));
    const homes = ['shed', 'penthouse', 'lodge'];
    const jobs = [{ id: '(stock)', home: 'penthouse', plate: null }].concat(homes.filter(h => h !== 'penthouse').map(h => ({ id: '(stock)', home: h, plate: null })), list);
    for (const j of jobs) {
      const tag = `${W}x${H} ${j.home} ${j.id}`;
      await p.evaluate(j => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 200000; c.home = c.home || {}; c.home.tier = 4; c.home.stage = 4; c.level = 4; TOPS_HOME.setAlt(c, j.home); persist(); if (j.plate) { const r = TOPS_HOMEITEMS.buyBundleCosmetic(c, j.id, { lvl: true, any: true }); window.__buy = r; persist(); } }, j);
      const buy = await p.evaluate(() => window.__buy || null); if (j.plate && (!buy || !buy.ok)) { fail.push(tag + ' buy failed ' + JSON.stringify(buy)); continue; }
      for (const phase of ['live', 'reload']) {
        if (phase === 'reload') { await p.reload(); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S4HOUSE, null, { timeout: 240000 }); }
        await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hs-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForSelector('#rbApp .s4hh-pl', { timeout: 30000 }); await p.waitForTimeout(2600);
        const s = await p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), sr = st.getBoundingClientRect(), r = e => { const b = e.getBoundingClientRect(); return [Math.round(b.left - sr.left), Math.round(b.top - sr.top), Math.round(b.width), Math.round(b.height)]; };
          const pl = st.querySelector('.s4hh-pl'), sp = [...st.querySelectorAll('.s4cz2-l .s4cz2-i')].map(i => ({ id: i.dataset.sp, ok: i.naturalWidth > 0 || (i.complete !== false), r: r(i) })), hot = {}; st.querySelectorAll('[data-hh]').forEach(e => { hot[e.dataset.hh] = (hot[e.dataset.hh] || []).concat([r(e)]); });
          const me = st.querySelector('.s4hh-me'); return { stage: [Math.round(sr.width), Math.round(sr.height)], plate: (pl && pl.getAttribute('src') || '').split('/').pop(), pw: pl ? pl.naturalWidth : 0, sp, hot, me: me && !me.hidden ? r(me) : null, pack: (career().home.equipped || {}).pack || null }; });
        rows.push({ tag: tag + ' ' + phase, plate: s.plate, sp: s.sp.map(x => x.id).join(','), pack: s.pack });
        const T = tag + ' ' + phase; const inside = q => q[2] > 8 && q[3] > 8 && q[0] > -q[2] * .5 && q[1] > -q[3] * .5 && q[0] < s.stage[0] && q[1] < s.stage[1];
        if (!s.pw) fail.push(T + ' plate image did not load: ' + s.plate);
        if (j.plate) { if (s.pack !== j.plate) fail.push(T + ' equipped.pack ' + s.pack + ' not ' + j.plate); if (/^(penthouse_empty|home_int_)/.test(s.plate) || !/_empty\.webp$/.test(s.plate)) fail.push(T + ' pack plate not drawn: ' + s.plate); }
        const need = ['board', 'cards', 'phone', 'shelf']; need.forEach(k => { if (!(s.hot[k] && s.hot[k].some(inside))) fail.push(T + ' hotspot ' + k + ' missing or off the room ' + JSON.stringify(s.hot[k])); });
        if (j.plate) { ['wall', 'rug', 'oche'].forEach(k => { if (!s.sp.some(x => x.id.indexOf('_' + k + '_') > 0 && x.r[2] > 30 && x.r[3] > 10)) fail.push(T + ' pack part ' + k + ' (board surround / frames / rug / oche) not drawn: ' + s.sp.map(x => x.id)); }); }
        if (s.sp.some(x => !x.ok)) fail.push(T + ' a sprite failed to load');
        if (s.me === null || s.me[3] < 20) fail.push(T + ' figure not drawn');
        else if (!inside(s.me)) fail.push(T + ' figure off the room ' + s.me);
        if (SH) await p.screenshot({ path: `${SH}/pr_${W}x${H}_${j.home}_${j.id.replace(/[^a-z_]/g, '')}_${phase}.png` });
      }
    }
    if (pe.length) fail.push(`${W}x${H} page errors ${pe.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(rows.map(r => `${r.tag}: ${r.plate} [${r.sp}] pack=${r.pack}`).join('\n'));
  if (fail.length) { console.log('packrooms: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('packrooms: PASS (' + rows.length + ' room views)');
})().catch(e => { console.log('ERR', String(e).slice(0, 400)); process.exit(1); });
