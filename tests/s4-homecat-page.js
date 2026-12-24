// Engine's house hub (tc/s4homeslots.js) on Career's catalogue (tc/homeitems.js TOPS_HOMECAT + TOPS_HOME.buyCosmetic), in one build: the
// hub reads Career's list; drawn items are tiles, no-art ones hidden; a buy goes through Career's rules (reserve, stage); the shared save
// keeps the hub's keys; a reload keeps and draws it. node tests/s4-homecat-page.js [dir]  (SKIPs on a build without the hub)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'); const SH = process.env.SHOTS;
(async () => {
  if (!/TOPS_HSLOT/.test(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'))) { console.log('SKIP s4-homecat-page: this build has no house hub (eng-s4-screens tc/s4homeslots.js); run it on the merged build'); process.exit(0); }
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const ready = () => p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_HSLOT, null, { timeout: 240000 });
  const openHome = async bank => { await p.evaluate(b => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; if (b != null) { newCareer(); career().bank = b; } save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }, bank); await p.waitForTimeout(1200);
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => window.TOPS_HSLOT.kit() && document.querySelector('#rbApp .s4hs-lay.kit'), null, { timeout: 20000 }); await p.waitForTimeout(500); };
  const st = () => p.evaluate(() => { const S = document.querySelector('.s4hs-sh'), c = career(); const ok = S && S.querySelector('.hs-ac .ok'); const lay = document.querySelector('#rbApp .s4hs-lay');
    return { bank: c.bank, eq: Object.assign({}, c.home.equipped), owned: c.home.owned.slice(), ok: ok ? { t: ok.textContent.replace(/\s+/g, ' ').trim(), dis: ok.disabled } : null, why: S ? (S.querySelector('.af') || {}).textContent || '' : '', lay: lay ? [...lay.querySelectorAll('[data-sl]')].map(e => e.dataset.sl) : [] }; });
  const pick = (gp, sl, it) => p.evaluate(([gp, sl, it]) => { const S = document.querySelector('.s4hs-sh'); S.querySelector(`[data-gp="${gp}"]`).click(); if (sl) { const x = S.querySelector(`.sl [data-sl="${sl}"]`); if (x) x.click(); } const t = S.querySelector(`[data-it="${it}"]`); if (!t) return 'no tile ' + it + ': ' + [...S.querySelectorAll('[data-it]')].map(x => x.dataset.it).join(','); t.click(); return null; }, [gp, sl, it]);
  try {
    await p.goto(base + '?s4=1', { timeout: 180000 }); await ready(); await p.waitForTimeout(1000); await openHome(150);
    out.cat = await p.evaluate(() => ({ mine: Array.isArray(window.TOPS_HOMECAT) && TOPS_HOMECAT.length === TOPS_HOMEITEMS.homecat().length, enabled: TOPS_HOMECAT.filter(x => x.enabled).length, bc: typeof TOPS_HOME.buyCosmetic, rs: TOPS_HOME.reserve(career().circuit) }));
    if (!out.cat.mine || out.cat.bc !== 'function' || out.cat.enabled < 30) fail.push('the hub reads Career\'s catalogue ' + JSON.stringify(out.cat));
    // a new player's room: no equipped keys, so the stage's own kit is drawn (board, surround, oche, card frames, trophy shelf)
    out.room = await p.evaluate(() => ({ eq: Object.keys(career().home.equipped || {}), lay: [...document.querySelectorAll('#rbApp .s4hs-lay [data-sl]')].map(e => e.dataset.sl) }));
    if (out.room.eq.length || !['board', 'surround', 'cards', 'trophy'].every(k => out.room.lay.includes(k))) fail.push('a new player\'s room draws the stage\'s own board, surround, frames and shelf ' + JSON.stringify(out.room));
    await p.evaluate(() => document.querySelector('.s4hh-strip .rn').click()); await p.waitForTimeout(300);
    // the drawn paints and boards are tiles; the hidden (no art) ones aren't
    out.tiles = await p.evaluate(() => { const S = document.querySelector('.s4hs-sh'); const g = (gp, sl) => { S.querySelector(`[data-gp="${gp}"]`).click(); const x = S.querySelector(`.sl [data-sl="${sl}"]`); if (x) x.click(); return [...S.querySelectorAll('[data-it]')].map(x => x.dataset.it); }; return { board: g('darts', 'board'), paint: g('decor', 'paint'), deco: g('decor', 'deco') }; });
    // drawn items are tiles; an item still without art (whichever that is today: Director keeps drawing) is not
    out.hidden = await p.evaluate(() => (window.TOPS_HOMECAT || []).filter(x => !x.enabled && ['board', 'paint', 'deco'].includes(x.slot)).map(x => x.id));
    const tilesAll = [].concat(out.tiles.board, out.tiles.paint, out.tiles.deco);
    if (!out.tiles.board.includes('db_fresh') || !out.tiles.paint.includes('pa_white') || !out.tiles.deco.includes('wd_clock') || out.hidden.some(id => tilesAll.includes(id))) fail.push('tiles: drawn on, no-art hidden ' + JSON.stringify(out));
    // buy a $30 paint with $150: through buyCosmetic, the reserve kept, equipped, drawn
    let e = await pick('decor', 'paint', 'pa_white'); if (e) fail.push(e); await p.waitForTimeout(200); out.pre = await st();
    await p.evaluate(() => document.querySelector('.s4hs-sh [data-buy]').click()); await p.waitForTimeout(400); let s = out.bought = await st();
    if (s.bank !== 120 || s.eq.paint !== 'pa_white' || !s.owned.includes('pa_white')) fail.push('buy the paint ' + JSON.stringify(s));
    // stage-locked: blocked with Career's reason; the bank untouched
    e = await pick('display', 'trophy', 'tr_rack'); if (e) fail.push(e); await p.waitForTimeout(200); s = out.dear = await st(); if (!s.ok || !s.ok.dis || !/stage 2/i.test(s.ok.t) || s.bank !== 120) fail.push('a flat item at the shack is locked ' + JSON.stringify(s.ok));
    // a short buy through the button: off, with the tour money named; nothing charged
    await p.evaluate(() => { const c = career(); c.bank = TOPS_HOME.reserve(c.circuit) + 10; persist(); }); e = await pick('darts', 'oche', 'oc_mat'); if (e) fail.push(e); await p.waitForTimeout(200); s = out.btnShort = await st();
    await p.evaluate(() => { const b = document.querySelector('.s4hs-sh [data-buy]'); if (b && !b.disabled) b.click(); }); await p.waitForTimeout(200); const s2 = await st();
    if (!s.ok || !s.ok.dis || s2.bank !== s.bank || s2.owned.includes('oc_mat')) fail.push('a short buy through the button is off and charges nothing ' + JSON.stringify([s.ok, s.bank, s2.bank]));
    // the API path too
    const dear = await p.evaluate(() => { const c = career(); c.bank = TOPS_HOME.reserve(c.circuit) + 10; persist(); return TOPS_HOME.buyCosmetic(c, 'su_foam'); });
    const bank2 = await p.evaluate(() => career().bank); out.short = { dear, bank2 };
    if (dear.ok || !dear.short || !/tour money stays/.test(dear.why) || bank2 !== out.cat.rs + 10) fail.push('a $15 item with $10 over the tour money: blocked with the reason, nothing charged ' + JSON.stringify(out.short));
    // Engine's own keys survive Career's save normalising; a reload keeps it all
    await p.evaluate(() => { const h = career().home; h.equipped.hub_future = 'x'; h.equipped.board = 'board_from_a_newer_version'; persist(); TOPS_HOMEITEMS.stateOf(career()); persist(); });
    await p.reload(); await ready(); await p.waitForTimeout(800); await openHome(null); s = out.reload = await st();
    if (s.eq.paint !== 'pa_white' || s.eq.hub_future !== 'x' || s.eq.board !== 'board_from_a_newer_version' || s.lay.indexOf('paint') < 0) fail.push('reload keeps the paint, the hub\'s keys and an unknown board id (drawn as the stage\'s own, no error) and draws it ' + JSON.stringify(s));
  } catch (e) { fail.push('threw ' + e.message); }
  if (pe.length) fail.push('page errors ' + pe.slice(0, 3).join(' | '));
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 1500)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS s4-homecat-page (Engine\'s hub on Career\'s catalogue)'); process.exit(fail.length ? 1 : 0);
})();
// base run 24 Dec
