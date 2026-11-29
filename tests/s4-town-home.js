// S4 town slice 3 (Engine): the home ladder. usage: node tests/s4-town-home.js [dir]
//  Your place's door is the home card: the interior of the home you live in (Director's art, only that one loaded) with your real titles on
//  the shelves and a pan to them; the seven-step ladder; the next home (its exterior, the price, a savings bar, Career's reason when you
//  can't); Move in only when Career's rules allow (tour money kept); the move-in moment; the street rebuilt with the new house (budget kept);
//  the upgrades inside with Career's prices and tier rules; a new car goes in the drive; the board goes to practice.
//  Nothing here reads or writes a throw: tc/home.js is pure functions over the career (Career's tests/s4-home.js).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], o = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = [], art = [];
  p.on('pageerror', e => pe.push(e.message)); p.on('request', q => { const m = q.url().match(/\/s3\/town\/art\/home\/(home_[a-z_]+)\.webp/); if (m) art.push(m[1]); });
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto(base + '?s3=1&s4=1&town=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3 && window.TOPS_HOME, null, { timeout: 240000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true;
    try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('circuit'); });
  const shot = async n => { if (SH) await p.screenshot({ path: path.join(SH, n + '.png') }); };
  const isOpen = () => p.evaluate(() => !!(window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.isOpen()));
  const waitOpen = async want => { for (let i = 0; i < 60; i++) { if ((await isOpen()) === want) return true; await p.waitForTimeout(200); } return false; };
  const SR = s => `document.getElementById('s4Town')&&document.getElementById('s4Town').shadowRoot.querySelector(${JSON.stringify(s)})`;
  const tap = async s => { const ok = await p.evaluate(`(()=>{const e=${SR(s)};if(!e)return false;e.click();return true})()`); if (!ok) throw new Error('no ' + s); await p.waitForTimeout(350); };
  const card = () => p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot, c = sr.getElementById('card'); return { sheet: TOWN.state().sheet, text: c.textContent.replace(/\s+/g, ' ').trim(), acts: [...c.querySelectorAll('[data-a]')].map(b => b.dataset.a + (b.dataset.h || b.dataset.c ? ':' + (b.dataset.h || b.dataset.c) : '')),
    lad: [...c.querySelectorAll('.hl')].map(e => e.className.replace('hl ', '')), tx: (c.querySelector('.hin') || {}).style ? c.querySelector('.hin').style.transform : null, cups: c.querySelectorAll('.cup').length,
    wide: [...c.querySelectorAll('*')].filter(e => !e.closest('.hin') && (() => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; })()).length }; });
  const home = async () => { await p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot; if (TOWN.state().sheet) { const x = sr.querySelector('#card [data-a="close"]'); if (x) x.click(); } }); await p.waitForTimeout(300); await p.evaluate(() => { TOWN.G.dismissed = null; const P = TOWN.PLACES.flat; TOWN.player.position.set(P.trig.x, 0, P.trig.z); if (window.TOWN_NAV) { TOWN_NAV.setGoal([P.trig], 'flat'); TOWN_NAV.sim(.5); } }); for (let i = 0; i < 24 && (await p.evaluate(() => TOWN.state().sheet)) !== 'door:flat'; i++) await p.waitForTimeout(250); return card(); };
  const bank = () => p.evaluate(() => career().bank), tier = () => p.evaluate(() => TOPS_HOME.card(career()).tier);
  try {
    o.landed = await waitOpen(true); await p.waitForTimeout(2000);
    // 1. the shack, $60 in the bank: the flat is $60 but the tour money ($10) stays, so no Move in yet, and the card says why
    o.c0 = await home(); await p.waitForTimeout(800); await shot('home_0_shack');
    if (o.c0.sheet !== 'door:flat' || !/Run-down shack/.test(o.c0.text) || o.c0.lad.join() !== 'home,next,locked,locked,locked,locked,locked' || !/Saving for ?Rented flat · \$60/.test(o.c0.text) || o.c0.acts.some(a => /^movein/.test(a)) || !/kept for your next two events/i.test(o.c0.text) || o.c0.wide)
      fail.push('shack card ' + JSON.stringify(o.c0).slice(0, 600));
    o.art0 = [...new Set(art)]; if (o.art0.some(a => !/home_(props|ext_shack|int_shack|ext_flat)$/.test(a))) fail.push('loaded more home art than the current and next home: ' + o.art0.join(','));
    // the trophies pan
    await tap('[data-a="hpan"]'); await p.waitForTimeout(700); o.tx = [o.c0.tx, (await card()).tx]; if (o.tx[0] === o.tx[1]) fail.push('trophy pan did not move ' + JSON.stringify(o.tx));
    // 2. money in the bank: Move in, the moment, the street rebuilt with the flat
    await p.evaluate(() => { career().bank = 900; persist(); }); await tap('[data-a="close"]'); o.c1 = await home();
    if (!o.c1.acts.includes('movein:flat')) fail.push('no Move in with $900 ' + JSON.stringify(o.c1.acts));
    const b0 = await bank(); await tap('[data-a="movein"]'); o.mv = await card(); await shot('home_1_movein');
    if (o.mv.sheet !== 'movein' || !/Welcome home/.test(o.mv.text) || !/Rented flat/.test(o.mv.text) || (await bank()) !== b0 - 60 || (await tier()) !== 1) fail.push('move in ' + JSON.stringify({ mv: o.mv.text, bank: await bank(), b0, tier: await tier() }));
    await tap('[data-a="hgo"]'); await p.waitForTimeout(400); const re1 = await waitOpen(true); await p.waitForTimeout(2500);
    o.st1 = await p.evaluate(() => ({ sheet: TOWN.state().sheet, calls: TOWN.state().calls, tris: TOWN.state().tris }));
    if (!re1 || o.st1.sheet !== 'door:flat' || !(o.st1.calls <= 32)) fail.push('street after the move ' + JSON.stringify(o.st1));
    o.c2 = await card(); if (!/Rented flat/.test(o.c2.text) || o.c2.lad.join() !== 'owned,home,next,locked,locked,locked,locked') fail.push('flat card ' + JSON.stringify(o.c2).slice(0, 400));
    // 3. an upgrade inside: the board in a cabinet ($40), Career's price and tier rule
    const b1 = await bank(); if (!o.c2.acts.includes('fit:board')) fail.push('no board upgrade at the flat ' + JSON.stringify(o.c2.acts));
    else { await tap('[data-a="fit"][data-c="board"]'); o.c3 = await card(); if ((await bank()) !== b1 - 40 || !/Board in a cabinet/.test(o.c3.text)) fail.push('board upgrade ' + JSON.stringify({ bank: await bank(), b1, t: o.c3.text.slice(0, 300) })); }
    // 4. up the ladder to the villa (pitched massing), then the beach house (tall massing): the street keeps its budget at every tier
    for (const [id, cash] of [['villa', 2000], ['bungalow', 6000], ['lifestyle', 40000], ['beach', 150000]]) {
      await p.evaluate(c => { career().bank = c; persist(); }, cash); await tap('[data-a="close"]'); const c = await home(); if (!c.acts.includes('movein:' + id)) { fail.push(`no Move in for ${id}: ` + JSON.stringify(c.acts)); break; }
      await tap('[data-a="movein"]'); await tap('[data-a="hgo"]'); await p.waitForTimeout(400); await waitOpen(true); await p.waitForTimeout(2500);
      const st = await p.evaluate(() => ({ sheet: TOWN.state().sheet, calls: TOWN.state().calls, tris: TOWN.state().tris })); o['st_' + id] = st;
      if (st.sheet !== 'door:flat' || !(st.calls <= 32) || !(st.tris <= 150000)) fail.push(`street at the ${id}: ` + JSON.stringify(st));
      // the bigger houses don't block the walk: every door is reachable on foot, and your own door isn't inside the house
      if (id === 'lifestyle' || id === 'beach') { const wk = await p.evaluate(() => { const N = window.TOWN_NAV, P = TOWN.PLACES, bad = []; const blocked = N.blocked(P.flat.trig.x, P.flat.trig.z);
          for (const k of Object.keys(P)) { N.tapWorld(P[k].trig.x, P[k].trig.z); let t = 0; while (N.state().path && t < 40) { N.sim(.25); t += .25; } const q = N.state(), d = Math.hypot(q.pos.x - P[k].trig.x, q.pos.z - P[k].trig.z); if (d > 1.2) bad.push(k + ':' + d.toFixed(1)); }
          return { bad, blocked }; }); o['walk_' + id] = wk; if (wk.bad.length || wk.blocked) fail.push(`walking at the ${id}: ` + JSON.stringify(wk)); }
      if (id === 'villa' || id === 'beach') { await tap('[data-a="close"]'); await p.waitForTimeout(600); await shot('home_street_' + id); await home(); await shot('home_card_' + id); }
    }
    // the mansion is a World Champion's: never offered without the Worlds
    await p.evaluate(() => { career().bank = 900000; persist(); }); await tap('[data-a="close"]'); o.c5 = await home(); if (o.c5.acts.some(a => a === 'movein:mansion') || !/World Champion/.test(o.c5.text)) fail.push('mansion without the Worlds ' + JSON.stringify(o.c5.acts));
    // 5. a car for the drive (looks only), then the board goes to practice
    const cars = await p.evaluate(() => TOPS_HOME.view(career()).items.find(i => i.cat === 'car'));
    if (cars && cars.next && cars.next.canBuy) { await tap('[data-a="fit"][data-c="car"]'); await waitOpen(true); await p.waitForTimeout(2000); o.car = await p.evaluate(() => ({ prop: TOPS_HOME.card(career()).carProp, calls: TOWN.state().calls })); if (!(o.car.calls <= 32)) fail.push('street with the new car ' + JSON.stringify(o.car)); }
    await home(); await tap('[data-a="hpractice"]'); await p.waitForTimeout(800); o.prac = await p.evaluate(() => ({ town: !!(window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.isOpen()), tab: (document.querySelector('#rbTabs [aria-selected="true"]') || {}).dataset?.t, drills: document.querySelectorAll('.s4h-drill[data-drill],button.rb-row[data-drill]').length }));
    /* S4 house hub: Practice is off the nav (the board in the house); the practice page is open either way */
    if (o.prac.town || !(o.prac.tab === 'practice' || o.prac.drills > 0)) fail.push('board -> practice ' + JSON.stringify(o.prac));
  } catch (e) { fail.push('threw: ' + e.message); }
  o.pe = pe.slice(0, 3); if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  await b.close(); srv.close();
  console.log(JSON.stringify(o, (k, v) => k === 'text' ? String(v).slice(0, 90) : v).slice(0, 4000));
  console.log(fail.length ? 's4-town-home FAIL: ' + fail.join('; ') : 's4-town-home PASS (shack card, tour money kept, only the current/next home art loaded, trophy pan, move in + moment, street rebuilt at 5 tiers within budget, upgrade, mansion needs the Worlds, car, board -> practice)');
  process.exit(fail.length ? 1 : 0);
})();
