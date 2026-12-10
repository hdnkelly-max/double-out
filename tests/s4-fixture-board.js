// Fixture board on the real hub (doc 156, Career/Experience): the hub's fixture card (.s4sc-fx, Experience's tc/s4loop.js, flag ?scene=1) must say exactly what
// TOPS_S4FEED says, at both phone sizes, and nothing without the flag. usage: node tests/s4-fixture-board.js [dir]
//  A flag off: no card.            B this week (nothing booked): event, venue and format, WIN prize and XP equal the feed (no UI maths)
//  C booked: 'Tonight', 'v <opponent> · <round>' equal the feed, the final reads Final   D pairs night (even week): the card says Pairs; odd week it does not
//  E quiet week: the feed's text, never blank    F layout at 390x844 and 360x640: inside the screen, no sideways scroll, no clipped text, clear of the tab bar
//  P pins equal the feed's pins   K the Play tonight button charges the feed's cost once and books the recommended fixture
//  G the card follows the save: change the week or book and it redraws within 2 s      H short of cash: the card still shows the fixture (the Book button is not its job)
const { chromium } = require('playwright'); const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const BASE = "file://" + dir + "/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1";
const seed = async p => { await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); career().wins = 2; career().losses = 1; persist(); }); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5500);  };
const read0 = p => p.evaluate(() => { const c = document.querySelector('.s4sc-fx'); if (!c) return null; const fx = TOPS_S4FEED.fixtures(career()); const ev = fx.show ? (fx.live || (fx.board || []).find(x => x.id === fx.recommended) || (fx.board || [])[0]) : null;
  const r = c.getBoundingClientRect(), tab = [...document.querySelectorAll('#rbApp button')].find(b => /^home$/i.test((b.textContent || '').trim())), tt = tab && tab.parentElement ? tab.parentElement.getBoundingClientRect().top : innerHeight;
  const clipped = [...c.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').length;
  return { txt: c.innerText.replace(/\s+/g, ' ').trim(), fx: { name: ev && ev.name, venue: ev && ev.venue && ev.venue.name, label: ev && ev.format && ev.format.label, prize: ev && ev.stakes && ev.stakes.winnerPrize, xp: ev && ev.stakes && ev.stakes.xp && ev.stakes.xp.ifWin, opp: ev && ev.opponent && ev.opponent.name, round: ev && ev.opponent && ev.opponent.roundName, live: !!fx.live, text: fx.text, quiet: fx.quiet }, box: [r.left, r.top, r.right, r.bottom].map(Math.round), tabTop: Math.round(tt), sx: document.documentElement.scrollWidth > innerWidth, clipped, vw: innerWidth }; });
const read = async p => { let r = null; for (let i = 0; i < 8 && !r; i++) { r = await read0(p); if (!r) await p.waitForTimeout(700); } return r; };
(async () => {
  const f = []; const b = await chromium.launch();
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); const p = await c.newPage(); const pe = []; p._pe = pe; p.on('pageerror', e => pe.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); return p; };
  { const p = await mk(390, 844); await p.goto(BASE); await p.waitForTimeout(7000); await seed(p); await p.waitForTimeout(2000); if (await read(p)) f.push('A flag off: the fixture card exists on a plain page'); await p.context().close(); }
  for (const [w, h] of [[390, 844], [360, 640]]) { const tag = w + 'x' + h + ': ';
    const p = await mk(w, h); await p.goto(BASE + '&scene=1'); await p.waitForTimeout(7000); await seed(p); for (let i = 0; i < 6 && !(await p.evaluate(() => !!document.querySelector('.s4sc-fx'))); i++) await p.waitForTimeout(1500);
    let r = await read(p); if (!r) { f.push(tag + 'B no fixture card with the flag on ' + await p.evaluate(() => location.search + ' ' + [...document.querySelectorAll('[class*=s4sc]')].map(e => e.className).join(',') + ' scr=' + document.documentElement.className)); await p.context().close(); continue; }
    if (!r.fx || !r.fx.name || r.fx.live || !r.txt.includes(r.fx.name) || !r.txt.includes(r.fx.venue) || !r.txt.includes(r.fx.label) || !r.txt.includes('$' + r.fx.prize) || !r.txt.includes('+' + r.fx.xp) || !/this week/i.test(r.txt)) f.push(tag + 'B the card does not say what the feed says: ' + JSON.stringify({ txt: r.txt, fx: r.fx }));
    { const exp = ('THIS WEEK ' + r.fx.name + ' ' + r.fx.venue + ' · ' + r.fx.label + ' WIN $' + r.fx.prize + ' XP +' + r.fx.xp).toLowerCase(); if (r.txt.toLowerCase() !== exp) f.push(tag + 'B exact text: got ' + r.txt + ' want ' + exp); }
    if (r.sx || r.clipped || r.box[0] < 0 || r.box[2] > r.vw || r.box[3] > r.tabTop) f.push(tag + 'F layout: ' + JSON.stringify({ box: r.box, tabTop: r.tabTop, sx: r.sx, clipped: r.clipped }));
    // D pairs on an even week, not on an odd one (the card follows the save within 2 s)
    for (const [wk, pairs] of [[2, true], [3, false]]) { await p.evaluate(wk => { const c = career().circuit; c.week = wk; persist(); }, wk); await p.waitForTimeout(2200); r = await read(p);
      if (r && r.fx && r.txt.includes(pairs ? 'Knockout' : 'Pairs')) f.push(tag + 'D/G stale label still on the card: ' + r.txt);
      if (!r || !r.fx || r.fx.label !== (pairs ? 'Pairs' : 'Knockout') || !r.txt.includes(r.fx.label)) f.push(tag + 'D/G week ' + wk + ' should say ' + (pairs ? 'Pairs' : 'Knockout') + ': ' + JSON.stringify(r && { txt: r.txt, label: r.fx && r.fx.label })); }
    // C booked: Tonight, opponent and round from the feed; the final says Final
    await p.evaluate(() => { const c = career(); c.circuit.week = 4; c.bank = Math.max(c.bank, 60); TOPS_S3.book('pub_night'); persist(); }); await p.waitForTimeout(2200); r = await read(p);
    if (!r || !r.fx || !r.fx.live || !/tonight/i.test(r.txt) || !r.fx.opp || !r.txt.includes('v ' + r.fx.opp) || !r.txt.includes(r.fx.round)) f.push(tag + 'C booked: ' + JSON.stringify(r && { txt: r.txt, fx: r.fx }));
    if (r && /this week/i.test(r.txt)) f.push(tag + 'C stale This week wording while booked: ' + r.txt);
    await p.evaluate(() => { const l = career().circuit.live; l.round = l.rounds.length - 1; persist(); }); await p.waitForTimeout(2200); r = await read(p);
    if (!r || !r.txt.includes('Final') || /Runner-up/.test(r.txt)) f.push(tag + 'C the final should read Final: ' + (r && r.txt));
    if (r && (r.sx || r.clipped || r.box[3] > r.tabTop)) f.push(tag + 'F layout while booked: ' + JSON.stringify({ box: r.box, tabTop: r.tabTop, clipped: r.clipped }));
    // P pins: the trophy and bench tags are the feed's pins (the hub never works them out itself)
    { const pr = await p.evaluate(() => { const hh = document, pn = TOPS_S4FEED.pins(career()), tg = hh.querySelector('.s4hh-trp .tg'), bt = hh.querySelector('.s4hh-bench .tg'), bm = hh.querySelector('.s4hh-bench'); return { pn: { trophy: pn.trophy && { name: pn.trophy.name, promo: !!pn.trophy.promo }, darts: pn.darts && { name: pn.darts.name, brand: pn.darts.brand } }, trp: tg && tg.textContent, bench: bt && bt.textContent, aria: bm && bm.getAttribute('aria-label') }; });
      const wantT = pr.pn.trophy && !pr.pn.trophy.promo ? String(pr.pn.trophy.name || '').slice(0, 22) : null, wantB = pr.pn.darts ? String(pr.pn.darts.brand || (pr.pn.darts.name || '').split(' ')[0] || 'Setup').slice(0, 12) : null;
      if ((wantT != null && pr.trp !== wantT) || (wantB != null && pr.bench !== wantB) || (pr.pn.darts && pr.pn.darts.name && !(pr.aria || '').includes(pr.pn.darts.name))) f.push(tag + 'P pins differ from the feed: ' + JSON.stringify(pr)); }
    // E quiet week
    await p.evaluate(() => { const k = career().circuit; k.live = null; let found = false; for (let lv = 0; lv < 7 && !found; lv++) for (let wk = 1; wk < 120 && !found; wk++) { k.level = lv; k.week = wk; if (!TOPS_CIRCUIT.calendar(k).length) found = true; } persist(); }); await p.waitForTimeout(2400); r = await read(p);
    if (!r || !r.fx || !r.fx.quiet || !r.txt.includes(r.fx.text)) f.push(tag + 'E quiet week should show the feed text: ' + JSON.stringify(r && { txt: r.txt, fx: r.fx }));
    // H short of cash: the fixture still shows
    await p.evaluate(() => { const k = career().circuit; k.level = 0; k.week = 1; k.live = null; k.bank = 2; career().bank = 2; persist(); }); await p.waitForTimeout(2400); r = await read(p);
    if (!r || !r.fx || r.fx.quiet || !r.fx.name || !r.txt.includes(r.fx.name)) f.push(tag + 'H short of cash: the fixture should still show ' + JSON.stringify(r && r.txt));
    { const st = await p.evaluate(() => { const fx = TOPS_S4FEED.fixtures(career()); const ev = (fx.board || []).find(x => x.id === fx.recommended) || (fx.board || [])[0]; const s = ev && ev.stakes || {}; return { canAfford: s.canAfford, canBook: s.canBook, why: s.blockedReason, cost: s.cost, bank: career().bank, card: (document.querySelector('.s4sc-fx') || {}).innerText }; });
      if (st.canAfford !== false || st.canBook !== false || !st.why) f.push(tag + 'H the feed should say the fixture is not bookable with $2 in the bank: ' + JSON.stringify(st));
      if (st.cost != null && st.card && st.card.includes('$' + Number(st.cost).toLocaleString('en-NZ')) && st.cost !== 0 && st.cost !== (await p.evaluate(() => 0))) f.push(tag + 'H the card must not show the entry cost (the Book button owns it): ' + st.card.replace(/\s+/g, ' ')); }
    // K the Play tonight button charges what the feed says, once, and books the recommended fixture (fresh career, reached from the hub)
    { await p.evaluate(() => { newCareer(); career().wins = 2; career().losses = 1; persist(); try { showHub('play'); } catch (e) {} }); await p.waitForTimeout(2500); await read(p);
      const b0 = await p.evaluate(() => { const c = career(), fx = TOPS_S4FEED.fixtures(c), ev = (fx.board || []).find(x => x.id === fx.recommended) || (fx.board || [])[0], g = document.querySelector('.s4hh-go'); return { bank: c.bank, id: ev && ev.id, cost: ev && ev.stakes && ev.stakes.cost, go: g ? g.innerText.replace(/\s+/g, ' ') : null, rec: fx.recommended }; });
      if (!b0.go || b0.cost == null || !b0.go.includes('$' + b0.cost) || !b0.go.includes('$' + (b0.bank - b0.cost).toLocaleString('en-NZ'))) f.push(tag + 'K Play tonight button should show the feed cost and bank after entry: ' + JSON.stringify(b0));
      else { await p.evaluate(() => document.querySelector('.s4hh-go').click()); await p.waitForTimeout(3500);
        const b1 = await p.evaluate(() => { const c = career(), k = c.circuit; return { bank: c.bank, booked: k.booked, live: k.live && k.live.id }; }); await p.waitForTimeout(3000);
        const b2 = await p.evaluate(() => career().bank);
        if (b1.live !== b0.id || b1.bank !== b0.bank - b0.cost || b2 !== b1.bank) f.push(tag + 'K one tap books the recommended fixture and charges once: ' + JSON.stringify({ b0, b1, b2 })); } }
    if (p._pe.length) f.push(tag + 'page errors ' + p._pe.slice(0, 2).join(' | '));
    await p.context().close(); }
  await b.close(); if (f.length) { console.log('s4-fixture-board FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-fixture-board PASS');
})().catch(e => { console.log('s4-fixture-board FAIL crash ' + e.message); process.exit(1); });
