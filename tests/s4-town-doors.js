// S4 town slice 2 (Engine): the doors. usage: node tests/s4-town-doors.js [dir]
//  TAB: 'Back yourself' needs tonight's entry; after Enter it prices you against the Circuit's opponent, stakes up to $20 or 10 % of the bank;
//       placing takes the stake from the bank once (a second bet on the same round is refused); the match settles it (a win pays stake x price)
//       and the door after the match says so; the form guide shows only recorded numbers
//  Golden Fry: tips only from your recorded darts (30+ at doubles) or your record against tonight's man; feed is free; the sponsor line is the
//       game's own Season 2 rule (nothing at Pub level, the next brand named)
//  RSA (locked at Pub level): the Circuit's reason and the honours board; dairy: a free pie
//  your darts are recorded once at the end of the match from the game's dart log (doubles, average, head-to-head)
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


  const { ctx, p, pe } = await boot('?s3=1&s4=1&town=1'); const o = out;
  o.landed = await waitOpen(p, true, 12000); await p.waitForTimeout(2000);
  const card = () => p.evaluate(() => { const sr = document.getElementById('s4Town').shadowRoot, c = sr.getElementById('card'); return { sheet: TOWN.state().sheet, text: c.textContent.replace(/\s+/g, ' ').trim(), acts: [...c.querySelectorAll('[data-a]')].map(b => b.dataset.a) }; });
  const toast = () => p.evaluate(() => document.getElementById('s4Town').shadowRoot.getElementById('toast').textContent);
  const at = async id => { await p.evaluate(id => { const P = TOWN.PLACES[id]; TOWN.player.position.set(P.trig.x, 0, P.trig.z); }, id); for (let i = 0; i < 20 && (await p.evaluate(() => TOWN.state().sheet)) !== 'door:' + id; i++) await p.waitForTimeout(250); return card(); };
  // before Enter
  o.tab0 = await at('tab'); await tap(p, '[data-a="bets"]'); await p.waitForTimeout(300); o.tab0.toast = await toast();
  if (!/Enter tonight first/.test(o.tab0.text) || !/Enter tonight first/.test(o.tab0.toast)) fail.push('TAB: betting before Enter ' + JSON.stringify(o.tab0));
  await tap(p, '[data-a="close"]'); await p.waitForTimeout(300);
  o.chip = await at('chip'); await tap(p, '[data-a="feed"]'); await p.waitForTimeout(300); o.chip.toast = await toast();
  if (!/Tips come from your own darts/.test(o.chip.text) || !/30 more darts/.test(o.chip.text)) fail.push('Golden Fry: tip shown without data ' + o.chip.text);
  if (!o.chip.acts.includes('sponsorinfo') || !/Shot · at Club level/.test(o.chip.text)) fail.push('Golden Fry: sponsor line is not the Season 2 rule ' + o.chip.text);
  o.bank0 = await p.evaluate(() => career().bank); if (!/Scoops|chips|Fish/.test(o.chip.toast)) fail.push('Golden Fry: no feed line');
  await tap(p, '[data-a="close"]'); await p.waitForTimeout(300);
  o.rsa = await at('rsa'); /* Experience polish #12 reads it as a goal: 'Kauri points 0 / 75' */ if (!/0 of 75 pts|0 \/ 75/.test(o.rsa.text) || !o.rsa.acts.includes('honours')) fail.push('RSA: locked card without the honours board ' + o.rsa.text);
  await tap(p, '[data-a="honours"]'); await p.waitForTimeout(300); o.hon = await card(); if (!/Club champions/.test(o.hon.text) || !/Your name goes here/.test(o.hon.text)) fail.push('RSA: honours board ' + o.hon.text);
  await tap(p, '[data-a="close"]'); await p.waitForTimeout(300);
  o.dairy = await at('dairy'); await tap(p, '[data-a="pie"]'); await p.waitForTimeout(300); o.dairy.toast = await toast(); if (!/pie|Mince|Steak/i.test(o.dairy.toast)) fail.push('dairy: no free pie');
  if ((await p.evaluate(() => career().bank)) !== o.bank0) fail.push('feed or pie cost money');
  await tap(p, '[data-a="close"]'); await p.waitForTimeout(300);
  // Enter tonight, then the TAB
  await tap(p, '#goTonight'); await p.waitForTimeout(500); await tap(p, '[data-a="enter"]'); await p.waitForTimeout(800);
  // Hayden 17:50 (B1): the walk-in card names the player (not 'You'); with the street on, its back button goes back to the street
  o.walk = await p.evaluate(() => { const r = document.getElementById('s4Town').shadowRoot, wb = r.getElementById('walkBox'); return wb ? { me: (wb.querySelector('.vs b') || {}).textContent, back: (wb.querySelector('[data-a="walkback"]') || {}).textContent, name: save.name } : null; });
  if (!o.walk || o.walk.me !== o.walk.name || !/street/i.test(o.walk.back || '')) fail.push('walk-in card ' + JSON.stringify(o.walk));
  await tap(p, '[data-a="walkback"]'); await p.waitForTimeout(500);
  o.CM = await p.evaluate(() => TOPS_TOWN.by === 'career');   // Career's tc/towncareer.js + tc/tab.js in the build: their TAB rules, this card
  if (o.CM) {
    o.q = await p.evaluate(() => TOPS_TOWN.betQuote()); o.bank1 = await p.evaluate(() => career().bank);
    if (!o.q || !o.q.markets || !o.q.markets.some(m => m.id === 'match') || !o.q.stake.can) fail.push('TAB (Career): quote after Enter ' + JSON.stringify(o.q).slice(0, 300));
    o.tab1 = await at('tab'); if (!/prices/.test(o.tab1.text)) fail.push('TAB (Career): door card ' + o.tab1.text);
    await tap(p, '[data-a="bets"]'); await p.waitForTimeout(400); o.bets = await card(); if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'tab_bets.png') });
    if (o.bets.sheet !== 'bets' || !/Win your next match/.test(o.bets.text) || !/Return/.test(o.bets.text) || !/Place \$/.test(o.bets.text)) fail.push('TAB (Career): bets sheet ' + o.bets.text);
    o.stake = await p.evaluate(() => TOPS_TOWN.betQuote().stake.chips[0]);
    await tap(p, '[data-a="bet"]'); await p.waitForTimeout(400); o.after1 = await p.evaluate(() => ({ bank: career().bank, open: TOPS_TAB.open() }));
    if (o.after1.bank !== o.bank1 - o.stake || o.after1.open.length !== 1) fail.push('TAB (Career): placing the bet ' + JSON.stringify(o.after1).slice(0, 300));
    o.tab2 = await card(); if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'tab_door.png') }); if (!/Your slips/.test(o.tab2.text)) fail.push('TAB (Career): card does not show the open slip ' + o.tab2.text);
  } else {
    o.q = await p.evaluate(() => TOPS_TOWN.betQuote()); o.bank1 = await p.evaluate(() => career().bank);
    if (!o.q || o.q.max !== 5 || o.q.mult !== 1.8 || !o.q.opp) fail.push('TAB: quote after Enter ' + JSON.stringify(o.q));   // bank 55 -> 10 % = 5; no form yet = even chance less 10 %
    o.tab1 = await at('tab'); await tap(p, '[data-a="bets"]'); await p.waitForTimeout(400); o.bets = await card();
    if (o.bets.sheet !== 'bets' || !/×1.8/.test(o.bets.text) || !/Place \$5/.test(o.bets.text) || !/you get \$9 back in total/.test(o.bets.text)) fail.push('TAB: bets sheet ' + o.bets.text);
    await tap(p, '[data-a="bet"]'); await p.waitForTimeout(400); o.after1 = await p.evaluate(() => ({ bank: career().bank, bet: TOPS_TOWN.betQuote().open, again: TOPS_TOWN.placeBet(5) }));
    if (o.after1.bank !== o.bank1 - 5 || !o.after1.bet || o.after1.bet.pays !== 9 || o.after1.again.ok) fail.push('TAB: placing the bet ' + JSON.stringify(o.after1));
    o.tab2 = await card(); if (!/\$5 on you to beat/.test(o.tab2.text)) fail.push('TAB: card does not show the open bet ' + o.tab2.text);
    await tap(p, '[data-a="form"]'); await p.waitForTimeout(300); o.form = await card(); if (!/first meeting/.test(o.form.text) || !/Your form shows after three Circuit matches/.test(o.form.text)) fail.push('TAB: form guide ' + o.form.text);
  }
  await tap(p, '[data-a="close"]'); await p.waitForTimeout(300);
  // play it (we win: one-dart checkouts), back at the door
  await tap(p, '#goTonight'); await p.waitForTimeout(500); await tap(p, '[data-a="enter"]'); await p.waitForTimeout(800); await tap(p, '[data-a="oche"]');
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p[1] && !S.done, null, { timeout: 60000 }).catch(() => {});
  for (let i = 0; i < 4000; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done'; const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click();
      if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
      if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; S.p[0].score = 40; land(0, -166); } return 'play'; } catch (e) { return 'ERR ' + e.message; } }).catch(() => 'nav');
    if (s !== 'play') break; await p.waitForTimeout(80); }
  o.m = await p.evaluate(() => ({ won: S.won, log: S.log.filter(d => d.player === S.p[0].name).slice(-3).map(d => [d.scoreBefore, d.hit]), stats: JSON.parse(localStorage.getItem('tops_town_stats') || 'null'), bet: localStorage.getItem('tops_town_bet'), bank: career().bank })).catch(e => ({ err: e.message }));
  if (o.CM) { o.m.cdbl = await p.evaluate(() => (career().circuit || {}).dbl || null).catch(() => null); o.m.copen = await p.evaluate(() => TOPS_TAB.open().length).catch(() => -1);
    if (!o.m.cdbl || !o.m.cdbl.D20 || !(o.m.cdbl.D20[1] >= 1)) fail.push('darts not recorded in the career save (Career) ' + JSON.stringify(o.m).slice(0, 300));
    if (o.m.won && o.m.copen !== 0) fail.push('the slip did not settle on the win (Career) ' + JSON.stringify(o.m).slice(0, 300)); }
  else {
    if (!o.m.stats || !o.m.stats.d || !o.m.stats.d.D20 || !(o.m.stats.d.D20[1] >= 1) || o.m.stats.m.length !== 1) fail.push('darts not recorded at the end of the match ' + JSON.stringify(o.m).slice(0, 300));
    if (o.m.won && (o.m.bet || o.m.bank !== o.after1.bank + 9)) fail.push('the bet did not settle on the win ' + JSON.stringify({ bet: o.m.bet, bank: o.m.bank, before: o.after1.bank }));
  }
  let back = false;
  for (let i = 0; i < 120 && !back; i++) { await p.waitForTimeout(700);
    back = await p.evaluate(() => { if (window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.isOpen() && window.TOWN && TOWN.state().sheet === 'door:pub') return true;
      const ms = document.getElementById('msg'); if (ms && !ms.hidden) { const rb = document.querySelector('#msgReplies button'); if (rb) rb.click(); return false; }
      for (const s of ['.tcpk__later', '.tc-x']) { const e = document.querySelector(s); if (e && e.offsetParent) { e.click(); return false; } }
      for (const id of ['btnPerkLater', 'btnResultNext', 'c3rwGo', 'rbResNext']) { const e = document.getElementById(id); if (e && e.offsetParent) { e.click(); return false; } } return false; }).catch(() => false); }
  o.door = back ? await card() : null;
  if (!o.door || !(o.CM ? /paid \$/.test(o.door.text) : /Your \$5 on yourself paid \$9\./.test(o.door.text))) fail.push('the door after the match does not say the bet paid ' + JSON.stringify(o.door));
  await p.screenshot({ path: path.join(require('os').tmpdir(), 's4_doors_after_390.png') }).catch(() => {});
  o.pe = pe.slice(0, 3); if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  await ctx.close(); await b.close(); srv.close();
  console.log(JSON.stringify(out).slice(0, 2500));
  console.log(fail.length ? 's4-town-doors FAIL: ' + fail.join('; ') : (o.CM ? `s4-town-doors PASS (Career's TAB: slip $${o.stake} placed and settled on the win; doubles in the career save)` : `s4-town-doors PASS (bet $5 at x1.8 paid $9 on the win; ${Object.keys(o.m.stats.d).length} doubles recorded)`));
  process.exit(fail.length ? 1 : 0);
})();
