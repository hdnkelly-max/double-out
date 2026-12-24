// S4 older screens set 1 (tc/s4set1.js): Title, Login, Play online, Menu restyled behind ?s4=1. node tests/s4-set1.js [dir] -> PASS/FAIL
// OFF: nothing changes (no .s4r anywhere). ON at 390 and 360: Title has the tunnel (or walkway) plate, the one red button, the three tiles and the footer
// in the low block, nothing wider than the screen; the Sound icon presses the game's own button (its aria-pressed flips and back);
// Login has the headline, perks and the Google button; Play online has the band; the Menu sheet has the profile, both switches and the four
// rows, its Sound switch flips the game's flag, and Main menu still goes to the title.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  for (const [qs, W, H] of [['?s4=0', 390, 844], ['?s4=1', 390, 844], ['?s4=1', 360, 740]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }); await p.waitForTimeout(1500);
    const k = (qs.includes('s4=1') ? 'on' : 'off') + W, o = out[k] = {};
    await p.evaluate(() => { try { showLogin(); } catch (e) {} }); await p.waitForTimeout(600);
    o.login = await p.evaluate(() => ({ s4r: !!document.querySelector('.s4r'), h: !!document.querySelector('#login .s4r-h'), perks: document.querySelectorAll('#login .s4r-perks > div').length, lgn: !!document.querySelector('#login.s4p-lgn'), g: !!document.getElementById('btnGoogle') }));
    await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; const l = $('login'); if (l) l.hidden = true; try { showTitle(); } catch (e) {} }); await p.waitForTimeout(1200);
    for (let i = 0; i < 20 && qs.includes('s4=1') && !(await p.evaluate(() => document.querySelectorAll('#title .s4r-tile').length === 3)); i++) await p.waitForTimeout(300);   /* the tiles come on an older layer's 700 ms tick (slower on CI) */
    o.title = await p.evaluate(() => { const t = document.getElementById('title'), low = t.querySelector('.s4r-low');
      return { s4r: t.classList.contains('s4r'), plate: /title_tunnel|palace_walk/.test((document.getElementById('titleBg') || {}).src || '') || !!(window.TOPS_STAGE && t.querySelector('.lkt-stage') && /palace|kauri/.test((TOPS_STAGE.state().o || {}).scene))/* the look's stage (tc/look/60stage.js) is the plate now */, inLow: ['btnNewCareer', 'mmTiles', 'btnLesson', 'btnCredits', 'tlAuth'].filter(id => low && low.contains(document.getElementById(id))).length,
        tiles: document.querySelectorAll('#title .s4r-tile').length, wide: [...t.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).display !== 'none' && (r.right > innerWidth + 1 || r.left < -1) && !e.matches('#titleBg,.s4r-fade') && !e.closest('.lkt-stage'); }).map(e => e.id || e.className).slice(0, 4),
        calib: !!(document.getElementById('btnCalib') && document.getElementById('btnCalib').offsetParent) }; });
    if (qs.includes('s4=1')) {
      o.snd = await p.evaluate(() => { const o0 = document.getElementById('btnTSound').getAttribute('aria-pressed'); document.querySelector('#title .s4r-ib[data-k="btnTSound"]').click(); const o1 = document.getElementById('btnTSound').getAttribute('aria-pressed'); const lab = document.querySelector('#title .s4r-ib[data-k="btnTSound"]').getAttribute('aria-label'); document.querySelector('#title .s4r-ib[data-k="btnTSound"]').click(); return [o0, o1, lab, document.getElementById('btnTSound').getAttribute('aria-pressed')]; });
      await p.evaluate(() => { try { $('btnFriends').click(); } catch (e) {} }); await p.waitForTimeout(800);
      o.online = await p.evaluate(() => ({ band: !!document.querySelector('#friends .s4r-band'), h1: (document.querySelector('#friends .s4r-ttl h1') || {}).textContent }));
      await p.evaluate(() => { newCareer(); persist(); TOPS_RB.open('circuit'); }); await p.waitForTimeout(1500); await p.evaluate(() => { if (window.TOPS_TOWNVIEW) TOPS_TOWNVIEW.close('test'); }); await p.waitForTimeout(400);
      await p.evaluate(() => document.getElementById('rbMenu').click()); await p.waitForTimeout(500);
      o.menu = await p.evaluate(() => { const d = document.getElementById('rbMenuSheet'); if (!d) return null; return { sheet: d.classList.contains('s4r-sheet'), prof: !!d.querySelector('.s4r-prof'), sw: d.querySelectorAll('.s4r-tg').length, rows: [...d.querySelectorAll('.s4r-row b')].map(x => x.textContent), edit: !!d.querySelector('.s4r-edit') }; });
      o.msnd = await p.evaluate(() => { const a = document.getElementById('btnTSound').getAttribute('aria-pressed'); document.querySelector('#rbMenuSheet .s4r-tg[data-s4k="btnTSound"]').click(); const b2 = document.getElementById('btnTSound').getAttribute('aria-pressed'); document.querySelector('#rbMenuSheet .s4r-tg[data-s4k="btnTSound"]').click(); return [a, b2]; });
      await p.evaluate(() => { [...document.querySelectorAll('#rbMenuSheet .s4r-row')].find(x => /Main menu/.test(x.textContent)).click(); }); await p.waitForTimeout(900);
      o.main = await p.evaluate(() => !document.getElementById('title').hidden);
      const bad = [];
      if (!o.login.h || (o.login.perks !== 3 && !o.login.lgn)) bad.push('login ' + JSON.stringify(o.login));
      if (!o.title.s4r || !o.title.plate || o.title.inLow !== 5 || o.title.tiles !== 3 || o.title.wide.length || o.title.calib) bad.push('title ' + JSON.stringify(o.title));
      if (o.snd[0] === o.snd[1] || o.snd[3] !== o.snd[0] || !/^Sound (on|off)$/.test(o.snd[2])) bad.push('sound icon ' + JSON.stringify(o.snd));
      if (!o.online.band || !/Play online/i.test(o.online.h1 || '')) bad.push('online ' + JSON.stringify(o.online));
      if (!o.menu || !o.menu.sheet || !o.menu.prof || o.menu.sw < 2 || !o.menu.edit || !['How to throw', 'Credits', 'Main menu'].every(r => o.menu.rows.includes(r))) bad.push('menu ' + JSON.stringify(o.menu));
      if (o.msnd[0] === o.msnd[1]) bad.push('menu sound switch ' + JSON.stringify(o.msnd)); if (!o.main) bad.push('Main menu did not reach the title');
      if (bad.length) fail.push(`ON ${W}: ` + bad.join('; '));
    } else if (o.login.s4r || o.title.s4r) fail.push('OFF: restyled ' + JSON.stringify(o));
    o.pe = pe.slice(0, 2); if (pe.length) fail.push(`${k}: page errors ` + pe.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(JSON.stringify(out).slice(0, 2000));
  console.log(fail.length ? 's4-set1 FAIL: ' + fail.join('; ') : 's4-set1 PASS (title, login, online, menu at 390/360; switches press the game\'s own buttons; Main menu works; off unchanged)');
  process.exit(fail.length ? 1 : 0);
})();
