// S4 town, slice 1 (Engine): Tūī Downs as the landing, behind ?s4=1. usage: node tests/s4-town.js [dir]   (served over http: the art and the rig need fetch)
//  OFF  ?s4=0: the menus are today's menus: no street, no Town button, no TOPS_TOWN, no town art fetched.
//  ON   ?s4=1, a new career at the Pub:
//    - the street opens over the menus when they first show (the landing); its own canvas; 32 draw calls or fewer, 150k triangles or fewer
//    - the HUD is the real career (0 pts, Pub, week 1, bank); the red dock button is tonight's real event; the coach mark points at its venue
//    - markers: none overlap each other or the HUD, at 360, 390 and 430 wide
//    - the dock's Circuit button shows the menus; the Town button in the menus' header brings the street back
//    - a locked door (the RSA at Pub level) gives the Circuit's reason and has no action
//    - taps from the street to the oche: Tonight, Enter, Step up = 3 (4 or fewer)
//    - Enter is the Circuit's own booking (bank 60 -> 55, the same event live as booking from the Circuit tab); the walk-in shows the
//      Circuit's own opponent for the round; Step up starts the real match with that event and that opponent
//    - the town is gone before the match: host removed, its GL context lost, the game's 3D no longer skipped
//    - after the match: back on the street at the Kauri Arms door with how it went (the Circuit's own result), once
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

  // OFF: today's game
  { const { ctx, p, pe, town } = await boot('?s3=1&s4=0'); await p.waitForTimeout(3000);
    out.off = await p.evaluate(() => ({ host: !!document.getElementById('s4Town'), api: !!window.TOPS_TOWN, btn: !!document.getElementById('s4TownBtn'), rb: !!document.getElementById('rbApp') && !document.getElementById('rbApp').hidden, tabs: [...document.querySelectorAll('#rbTabs button')].map(b => b.dataset.t).join(',') }));
    out.off.townFetches = town.length; out.off.pe = pe.slice(0, 3);
    if (out.off.host || out.off.api || out.off.btn || out.off.townFetches) fail.push('OFF: the town is there with ?s4=0 ' + JSON.stringify(out.off));
    if (!out.off.rb || out.off.tabs !== 'circuit,money,shop,locker,practice') fail.push('OFF: the menus are not today\'s menus ' + JSON.stringify(out.off));
    if (pe.length) fail.push('OFF: page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // ON
  const { ctx, p, pe } = await boot('?s3=1&s4=1');
  const o = out.on = {};
  o.landed = await waitOpen(p, true, 12000); await p.waitForTimeout(2500);
  if (!o.landed) fail.push('ON: the street did not open when the menus first showed');
  else {
    o.hud = await p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot, t = TOPS_TOWN.week(); return { pts: sr.querySelector('#title .lv b').textContent, lvl: sr.querySelector('#title small').textContent, bank: sr.querySelector('#chip b').textContent,
      dock: sr.getElementById('gtB').textContent, dockS: sr.getElementById('gtS').textContent, hint: getComputedStyle(sr.getElementById('hint')).opacity, hintT: sr.getElementById('hint').textContent, tonight: t.tonight, bankReal: career().bank,
      canvas: sr.querySelectorAll('canvas').length, perf: TOWN.state() }; });
    const h = o.hud;
    if (h.pts !== '0PTS' || h.lvl !== 'Pub · Wk 1' || h.bank !== '$' + h.bankReal) fail.push('ON: the HUD is not the real career ' + JSON.stringify([h.pts, h.lvl, h.bank, h.bankReal]));
    if (h.tonight.state !== 'book' || h.dock !== h.tonight.t || !/Kauri Arms/.test(h.dockS)) fail.push('ON: the dock is not tonight\'s real event ' + JSON.stringify([h.dock, h.dockS, h.tonight]));
    if (h.hint !== '1' || !/Start here/.test(h.hintT) || !/Kauri Arms/.test(h.hintT)) fail.push('ON: no first-visit coach mark at the Kauri Arms ' + JSON.stringify([h.hint, h.hintT]));
    if (h.canvas !== 1) fail.push('ON: the street has ' + h.canvas + ' canvases');
    if (!(h.perf.calls <= 32) || !(h.perf.tris <= 150000)) fail.push(`ON: over budget: ${h.perf.calls} draw calls (32), ${h.perf.tris} triangles (150k)`);
    o.skip3d = await p.evaluate(() => menuCovers(performance.now() + 1000)); if (!o.skip3d) fail.push('ON: the game\'s 3D still draws under the street');
    // markers at three widths
    o.clutter = {};
    for (const [W, H] of [[360, 740], [390, 844], [430, 932]]) { await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(1800); const c = await clutter(p); o.clutter[W] = c; if (c.bad.length) fail.push(`ON: markers overlap at ${W}: ${c.bad.join(', ')}`); }
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(800);
    // Circuit button -> menus; Town button -> street
    await tap(p, '[data-a="circuit"]'); o.toMenus = await waitOpen(p, false, 4000);
    o.menus = await p.evaluate(() => ({ rb: !document.getElementById('rbApp').hidden, btn: !!document.getElementById('s4TownBtn'), tabs: [...document.querySelectorAll('#rbTabs button')].map(b => b.dataset.t).join(','), skip3d: menuCovers(performance.now() + 2000) }));
    if (!o.toMenus || !o.menus.rb) fail.push('ON: the Circuit button did not show the menus');
    if (!o.menus.btn) fail.push('ON: no Town button in the menus'); if (o.menus.tabs !== 'circuit,money,shop,locker,practice') fail.push('ON: the menus\' tabs changed: ' + o.menus.tabs);
    await p.evaluate(() => document.getElementById('s4TownBtn').click()); o.back = await waitOpen(p, true, 6000); if (!o.back) fail.push('ON: the Town button did not bring the street back');
    await p.waitForTimeout(1500);
    o.hint2 = await p.evaluate(`getComputedStyle(${SR('#hint')}).opacity`);
    // a locked door: the RSA at Pub level
    await tap(p, '[data-b="rsa"]'); await p.waitForTimeout(400); await tap(p, '[data-a="skip"]').catch(() => {});
    for (let i = 0; i < 30 && !(await p.evaluate(() => TOWN.state().sheet === 'door:rsa')); i++) await p.waitForTimeout(300);
    o.rsa = await p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot, c = sr.getElementById('card'); return { sheet: TOWN.state().sheet, text: c.textContent.replace(/\s+/g, ' ').trim(), acts: c.querySelectorAll('.act').length }; });
    if (o.rsa.sheet !== 'door:rsa' || !/Club level/.test(o.rsa.text) || !/0 of 75 pts/.test(o.rsa.text) || o.rsa.acts) fail.push('ON: the locked RSA door is wrong ' + JSON.stringify(o.rsa));
    await tap(p, '[data-a="close"]'); await p.waitForTimeout(400);
    // tonight: 3 taps to the oche
    const bank0 = await p.evaluate(() => career().bank);
    await tap(p, '#goTonight'); await p.waitForTimeout(600);
    o.door = await p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot; return { sheet: TOWN.state().sheet, main: (sr.querySelector('.act.main') || {}).textContent || '' }; });
    if (o.door.sheet !== 'door:pub' || !/^Enter · \$5/.test(o.door.main)) fail.push('ON: Tonight did not open the Kauri Arms door with Enter ' + JSON.stringify(o.door));
    await tap(p, '[data-a="enter"]'); await p.waitForTimeout(900);
    o.walk = await p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot, k = TOPS_S3._circ(), v = TOPS_S3.view(); return { on: sr.getElementById('walkin').classList.contains('on'), txt: sr.getElementById('walkBox').textContent.replace(/\s+/g, ' '),
      bank: career().bank, live: k.live && k.live.id, opp: v.live && v.live.opp && v.live.opp.name, step: !!sr.querySelector('[data-a="oche"]') }; });
    if (o.walk.bank !== bank0 - 5 || o.walk.live !== 'pub_night') fail.push(`ON: Enter is not the Circuit's booking: bank ${bank0} -> ${o.walk.bank}, live ${o.walk.live}`);
    if (!o.walk.on || !o.walk.opp || o.walk.txt.indexOf(o.walk.opp.split(' ')[0]) < 0 || !o.walk.step) fail.push('ON: the walk-in does not show the Circuit\'s opponent ' + JSON.stringify(o.walk));
    await p.evaluate(() => { window.__tr = TOWN.R; });
    await tap(p, '[data-a="oche"]');
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p[1] && !S.done, null, { timeout: 60000 }).catch(() => {});
    o.match = await p.evaluate(() => ({ s3: S && S.s3 && S.s3.id, opp: S && S.p[1] && S.p[1].name, host: !!document.getElementById('s4Town'), town: TOPS_TOWNVIEW.isOpen(), lost: !!(window.__tr && __tr.getContext().isContextLost()), cls: document.documentElement.classList.contains('s4-town'), back: sessionStorage.getItem('tops_town_back') }));
    o.taps = 3;
    if (o.match.s3 !== 'pub_night' || o.match.opp !== o.walk.opp) fail.push('ON: Step up did not start the Circuit match with that opponent ' + JSON.stringify(o.match));
    if (o.match.host || o.match.town || !o.match.lost || o.match.cls) fail.push('ON: the town was not freed before the match ' + JSON.stringify(o.match));
    if (!o.match.back) fail.push('ON: the door was not kept for after the match');
    // play it out: we check out with one dart each visit
    for (let i = 0; i < 4000; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done'; const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click();
        if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
        if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; S.p[0].score = 40; land(0, -166); } return 'play'; } catch (e) { return 'ERR ' + e.message; } }).catch(() => 'nav');
      if (s !== 'play') { o.end = s; break; } await p.waitForTimeout(80); }
    o.res = await p.evaluate(() => ({ won: S.won, res: S.s3res, round: TOPS_S3._circ().live && TOPS_S3._circ().live.round })).catch(() => null);
    // back to the menus (the after-match screens), then the every-match reset gives a fresh page and the street opens on it at the door
    let back = false;
    for (let i = 0; i < 120 && !back; i++) { await p.waitForTimeout(700);
      back = await p.evaluate(() => { if (window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.isOpen() && window.TOWN && TOWN.state().sheet === 'door:pub') return true;
        const ms = document.getElementById('msg'); if (ms && !ms.hidden) { const rb = document.querySelector('#msgReplies button'); if (rb) rb.click(); return false; }
        for (const s of ['.tcpk__later', '.tc-x']) { const e = document.querySelector(s); if (e && e.offsetParent) { e.click(); return false; } }
        for (const id of ['btnPerkLater', 'btnResultNext', 'c3rwGo', 'rbResNext']) { const e = document.getElementById(id); if (e && e.offsetParent) { e.click(); return false; } }
        const rn = document.querySelector('#rbApp.rb-resmode button.rb-cta, #rbApp.rb-resmode [data-a="next"]'); if (rn && rn.offsetParent) rn.click(); return false; }).catch(() => false); }
    o.after = await p.evaluate(() => { const sr = document.getElementById('s4Town') && document.getElementById('s4Town').shadowRoot; return { open: !!sr, sheet: window.TOWN && TOWN.state().sheet, res: sr && (sr.querySelector('.res') || {}).textContent, at: window.TOWN && [Math.round(TOWN.state().x), Math.round(TOWN.state().z)],
      back: sessionStorage.getItem('tops_town_back'), hint: sr && getComputedStyle(sr.getElementById('hint')).opacity, live: !!TOPS_S3._circ().live, dock: sr && sr.getElementById('gtS').textContent }; }).catch(e => ({ err: e.message }));
    if (!back || o.after.sheet !== 'door:pub') fail.push('ON: not back at the Kauri Arms door after the match ' + JSON.stringify(o.after));
    else { const want = o.res && o.res.won ? /^You beat \S+\. Semi-final next\.$/ : /Quarter-final/; if (!o.after.res || !want.test(o.after.res)) fail.push('ON: the door card does not say how it went: ' + o.after.res + ' (won ' + (o.res && o.res.won) + ')'); }
    if (o.after.back) fail.push('ON: the after-match door is still pending (would show twice)');
    if (o.after.hint === '1') fail.push('ON: the coach mark came back after the first visit');
    await p.screenshot({ path: path.join(require('os').tmpdir(), 's4_town_after_390.png') }).catch(() => {});
  }
  o.pe = pe.slice(0, 4); if (pe.length) fail.push('ON: page errors ' + pe.slice(0, 3).join(' | '));
  await ctx.close(); await b.close(); srv.close();
  console.log(JSON.stringify(out).slice(0, 2500));
  console.log(fail.length ? 's4-town FAIL: ' + fail.join('; ') : `s4-town PASS (street ${o.hud.perf.calls} calls / ${Math.round(o.hud.perf.tris / 1000)}k tris; ${o.taps} taps to the oche; back at the door: "${o.after.res}")`);
  process.exit(fail.length ? 1 : 0);
})();
