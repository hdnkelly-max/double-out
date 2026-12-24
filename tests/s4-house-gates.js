// HOUSE HUB RELEASE GATES (Career runs them for Q&D, Producer 17:30). One page, 390x844, ?s4=1 unless a gate says otherwise. Each gate prints
// its own PASS/FAIL line (G1..G9) with the numbers behind it; the run fails if any gate fails. Hard cap: each gate 90 s.
//  G1 one tap on PLAY TONIGHT = one charge (the event's entry + travel) and the match starts against the Circuit's opponent for that event
//  G2 a double tap (PLAY TONIGHT twice 40 ms apart; BUY twice) = no duplicate charge, booking or item
//  G3 RENOVATE = one charge, one stage; survives a reload and a cloud round trip of the save (the save JSON, as the cloud stores it)
//  G4 insufficient funds: tonight, an item and the next stage all blocked with a reason; nothing charged; a way to play on is offered
//  G5 rest week: the hub says it's a rest week (not 'can't afford'), and its button moves the week on to the next event without a charge
//  G6 Palace career: the hub at the Palace: tonight is a Palace event, one tap books it once and plays it; renovate and Customise still work
//  G7 only real trophies and cards: a new save shows no cup and no card art (only Director's prints); after earning 2 cards and 1 trophy,
//     exactly those are drawn
//  G8 flag off: no house hub, no Season 4 scripts running, the Season 3 home as today
//  G9 hiding the town removes no progression or finance path: from the hub, a player can reach booking (any event), the Circuit, Money
//     (bank, tour money), TAB bets, money matches, the shop, the locker, practice, cards, trophies, renovate and the rest week
// usage: node tests/s4-house-gates.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  if (!/TOPS_S4HOUSE/.test(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'))) { console.log('SKIP s4-house-gates: no house hub in this build (run on the merged candidate)'); process.exit(0); }
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const G = {}, out = {};
  const gate = (k, cond, why, d) => { G[k] = G[k] || []; if (!cond) G[k].push(why + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 400)); };
  const cap = (ms, pr) => Promise.race([pr, new Promise((_, r) => setTimeout(() => r(new Error('gate over ' + ms / 1000 + ' s')), ms))]);
  const mk = async (qs) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p.pe = []; p.on('pageerror', e => p.pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    try { const T = require.resolve('three/build/three.min.js', { paths: [dir, __dirname] }); await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(T, 'utf8') })); } catch (e) {}   /* the CDN can be unreachable from a test box */
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(800); return p; };
  // a fresh career at a level/week/bank, then the Home tab
  const home = async (p, o) => { await p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); const c = career(), k = c.circuit; Object.assign(k, o.k || {}); c.bank = o.bank; if (o.tier != null) c.home = { tier: o.tier }; save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }, o);
    await p.waitForTimeout(900); await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh'), null, { timeout: 20000 }); await p.waitForTimeout(400); };
  const tn = p => p.evaluate(() => { const g = document.querySelector('#rbApp .s4hh-go'); const t = document.querySelector('#rbApp .s4hh-tn'); return { btn: g ? { a: g.dataset.hh, t: g.innerText.replace(/\s+/g, ' ').trim(), dis: g.disabled } : null, card: t ? t.innerText.replace(/\s+/g, ' ').trim() : null, bank: career().bank }; });
  const matchUp = p => p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p[1], null, { timeout: 40000 }).then(() => true, () => false);
  const leave = async p => { await p.evaluate(() => { try { if (typeof S !== 'undefined' && S && !S.done) { S.done = true; } } catch (e) {} try { teardownMatch && teardownMatch('full'); } catch (e) {} }); };
  let p = await mk('?s4=1');
  // ---------- G1 one tap = one charge + the right opponent ----------
  try { await cap(90000, (async () => { await home(p, { bank: 200 });
    const t0 = await p.evaluate(() => { const v = TOPS_S3.view(), e = v.calendar.find(x => x.canAfford && !x.invite); return { bank: career().bank, hist: career().circuit.history.length, cal: v.calendar.map(x => ({ id: x.id, cost: x.cost })) }; });
    const tt = await tn(p); await p.evaluate(() => { const g = document.querySelector('#rbApp .s4hh-go[data-hh="book"]'); g.click(); }); const up = await matchUp(p);
    const r = await p.evaluate(() => { const k = career().circuit, v = TOPS_S3.view(), o = TOPS_CIRCUIT.nextOpp(k); return { bank: career().bank, live: k.live && k.live.id, oppName: v.live && v.live.opp && v.live.opp.name, oppAvg: o && o.avg, sName: S.p[1].name || S.p[1].disp, sAvg: S.p[1].avg != null ? S.p[1].avg : (S.p[1].ai && S.p[1].ai.avg) }; });
    const ev = t0.cal.find(x => x.id === r.live); out.G1 = { tt, r, cost: ev && ev.cost, bank0: t0.bank };
    gate('G1', up, 'the match started'); gate('G1', ev && r.bank === t0.bank - ev.cost, 'one charge of the entry + travel', out.G1); gate('G1', r.oppName && r.sName && (r.sName === r.oppName || r.sName.indexOf(r.oppName) >= 0 || r.oppName.indexOf(r.sName) >= 0), 'the match is against the Circuit\'s opponent', r);
    await leave(p); })()); } catch (e) { gate('G1', false, 'threw', e.message); }
  // ---------- G2 double tap ----------
  try { await cap(90000, (async () => { await p.close(); p = await mk('?s4=1'); await home(p, { bank: 200 }); const b0 = await p.evaluate(() => career().bank);
    await p.evaluate(() => { const g = document.querySelector('#rbApp .s4hh-go[data-hh="book"]'); g.click(); setTimeout(() => { const h = document.querySelector('#rbApp .s4hh-go[data-hh="book"]') || g; h.click(); }, 40); }); await matchUp(p); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const k = career().circuit; return { bank: career().bank, live: k.live && k.live.id, paid: k.live && k.live.paid, hist: k.history.length, books: (window.TOPS_LOG && TOPS_LOG.buf ? TOPS_LOG.buf.filter(x => x.k === 's4hh_play').length : null) }; });
    const cost = await p.evaluate(id => (TOPS_CIRCUIT.eventOf(id) || {}).entry + (TOPS_CIRCUIT.eventOf(id) || {}).travel, r.live); out.G2 = { b0, r, cost };
    gate('G2', r.live && b0 - r.bank === cost, 'Play tonight double tap: one charge, one booking', out.G2); await leave(p);
    await p.close(); p = await mk('?s4=1'); await home(p, { bank: 500 }); await p.evaluate(() => document.querySelector('.s4hh-strip .rn').click()); await p.waitForTimeout(300);
    await p.evaluate(() => { const S = document.querySelector('.s4hs-sh'); const cz = S.querySelector('[data-tb="cz"]'); if (cz) cz.click(); });   /* a new shack opens on Repairs first */
    await p.waitForTimeout(300); await p.evaluate(() => { const c = career(); (TOPS_HOME.repairs(c) || []).forEach(j => { if (j.area === 'walls') TOPS_HOME.repair(c, j.id, {}); }); });   /* the walls fixed, so the paint is a plain buy (Fix + buy has its own test: s4-prices-shown) */
    await p.evaluate(() => { const S = document.querySelector('.s4hs-sh'); S.querySelector('[data-gp="decor"]').click(); const x = S.querySelector('.sl [data-sl="paint"]'); if (x) x.click(); S.querySelector('[data-it="pa_white"]').click(); }); await p.waitForTimeout(200);
    const bb = await p.evaluate(() => career().bank); await p.evaluate(() => { const bt = document.querySelector('.s4hs-sh [data-buy]'); bt.click(); setTimeout(() => { const b2 = document.querySelector('.s4hs-sh [data-buy]'); if (b2) b2.click(); }, 40); }); await p.waitForTimeout(600);
    const r2 = await p.evaluate(() => ({ bank: career().bank, owned: career().home.owned.filter(x => x === 'pa_white').length, log: (career().home.log || []).filter(l => l.item === 'pa_white').length })); out.G2b = { bb, r2 };
    gate('G2', bb - r2.bank === 30 && r2.owned === 1 && r2.log === 1, 'Buy double tap: one charge, one item', out.G2b); })()); } catch (e) { gate('G2', false, 'threw', e.message); }
  // ---------- G3 renovate ----------
  try { await cap(90000, (async () => { await home(p, { bank: 2000 }); const v0 = await p.evaluate(() => { const t = (career().home && career().home.tier) || 0, x = TOPS_HOME.HOMES[t + 1]; return { tier: t, bank: career().bank, next: x ? x.price : null }; });
    await p.evaluate(t => TOPS_S4HOUSE.renovate(t), v0.tier); await p.waitForTimeout(1500); await p.evaluate(t => TOPS_S4HOUSE.renovate(t), v0.tier); await p.waitForTimeout(800);
    const v1 = await p.evaluate(() => ({ tier: career().home.tier, bank: career().bank })); out.G3 = { v0, v1 };
    gate('G3', v1.tier === v0.tier + 1 && v0.next != null && v0.bank - v1.bank === v0.next, 'one stage, one charge (two calls for the same stage)', out.G3);
    await p.evaluate(() => persist()); await p.reload(); await p.waitForFunction(() => window.TC_API && window.TOPS_RB, null, { timeout: 240000 }); await p.waitForTimeout(800);
    const v2 = await p.evaluate(() => ({ tier: career().home.tier, bank: career().bank })); gate('G3', v2.tier === v1.tier && v2.bank === v1.bank, 'a reload keeps the stage and the bank', { v1, v2 });
    const cloud = await p.evaluate(() => { const j = JSON.parse(JSON.stringify(save)); const k = Object.keys(localStorage).find(x => { try { return JSON.parse(localStorage.getItem(x)).career; } catch (e) { return false; } }); return { k, tier: j.career.home.tier, bank: j.career.bank, eq: JSON.stringify(j.career.home) === JSON.stringify(career().home) }; });
    gate('G3', cloud.tier === v1.tier && cloud.bank === v1.bank && cloud.eq, 'the save JSON (what the cloud stores) carries the stage and bank', cloud); })()); } catch (e) { gate('G3', false, 'threw', e.message); }
  // ---------- G4 insufficient funds ----------
  try { await cap(90000, (async () => { await home(p, { bank: 3 }); const t = await tn(p); out.G4 = { t };
    gate('G4', t.btn && t.btn.a !== 'book' && /afford|money match|next/i.test(t.card + ' ' + t.btn.t), 'tonight: no booking; says why and offers a way on', t);
    const b0 = await p.evaluate(() => career().bank); const rr = await p.evaluate(() => [TOPS_HOME.buyCosmetic(career(), 'pa_white'), (() => { try { return TOPS_HOME.renovate(career(), { tonight: 5 }); } catch (e) { return { ok: false, why: e.message }; } })()]);
    gate('G4', rr.every(x => !x.ok && x.why) && (await p.evaluate(() => career().bank)) === b0, 'an item and the next stage: refused with a reason, nothing charged', rr);
    await p.evaluate(() => { const g = document.querySelector('#rbApp .s4hh-go'); if (g) g.click(); }); await p.waitForTimeout(2500); const after = await p.evaluate(() => ({ bank: career().bank, match: typeof S !== 'undefined' && !!(S && S.p), live: !!career().circuit.live, mm: !!document.querySelector('.s3-mm,[data-a="mm"],.rb-sheet') }));
    out.G4.after = after; gate('G4', after.bank >= 0, 'the way on never takes the bank below zero', after); await leave(p); })()); } catch (e) { gate('G4', false, 'threw', e.message); }
  // ---------- G5 rest week ----------
  try { await cap(90000, (async () => { await p.close(); p = await mk('?s4=1');
    const wk = await p.evaluate(() => { const C = TOPS_CIRCUIT; for (let lv of [6, 4, 2, 1]) for (let w = 1; w < 120; w++) { const k = C.newCareer({ level: lv, week: w, bank: 50000, card: true }); k.level = lv; if (!C.calendar(k).length && C.restPlan && C.restPlan(k)) return { lv, w }; } return null; });
    out.G5 = { wk }; if (!wk) { gate('G5', false, 'no rest week found to test'); return; }
    await home(p, { bank: 50000, k: { level: wk.lv, week: wk.w, card: true } }); const t = await tn(p); out.G5.t = t;
    gate('G5', !/can.t afford|nothing you can afford/i.test(t.card || ''), 'a rest week isn\'t called "can\'t afford" when the bank is $50,000', t);
    const b0 = await p.evaluate(() => career().bank); await p.evaluate(() => { const g = document.querySelector('#rbApp .s4hh-go'); if (g) g.click(); }); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => { const k = career().circuit, e = k.live && TOPS_CIRCUIT.eventOf(k.live.id); return { week: k.week, bank: career().bank, live: k.live && k.live.id, cost: e ? TOPS_CIRCUIT.cost(e) : 0 }; });
    out.G5.r = r; gate('G5', r.week > wk.w && b0 - r.bank === r.cost, 'its button moves on to the next event week; the only charge is that event\'s entry (resting is free)', { r, b0 }); await leave(p); })()); } catch (e) { gate('G5', false, 'threw', e.message); }
  // ---------- G6 Palace career ----------
  try { await cap(90000, (async () => { await p.close(); p = await mk('?s4=1');
    const wk = await p.evaluate(() => { const C = TOPS_CIRCUIT; for (let w = 1; w < 60; w++) { const k = C.newCareer({ level: 6, week: w, bank: 50000, card: true }); k.level = 6; const cal = C.calendar(k); if (cal.some(e => C.cost(e) <= 50000)) return w; } return null; });
    await home(p, { bank: 50000, tier: 3, k: { level: 6, week: wk, card: true } }); const t = await tn(p); const ev = await p.evaluate(() => { const v = TOPS_S3.view(); return v.calendar.map(x => x.id); });
    out.G6 = { wk, t, ev }; gate('G6', t.btn && t.btn.a === 'book' && /Play tonight/i.test(t.btn.t), 'tonight is bookable at the Palace', t);
    const b0 = await p.evaluate(() => career().bank); await p.evaluate(() => document.querySelector('#rbApp .s4hh-go[data-hh="book"]').click()); const up = await matchUp(p);
    const r = await p.evaluate(() => { const k = career().circuit; const e = k.live && TOPS_CIRCUIT.eventOf(k.live.id); return { live: k.live && k.live.id, lvl: e && e.level, bank: career().bank, cost: e ? TOPS_CIRCUIT.cost(e) : null }; });
    out.G6.r = r; gate('G6', up && r.lvl === 6 && b0 - r.bank === r.cost, 'one tap books a Palace event once and plays it', { up, r, b0 }); await leave(p);
    await home(p, { bank: 900000, tier: 3, k: { level: 6, week: wk, card: true } }); const v0 = await p.evaluate(() => career().home.tier); await p.evaluate(t => TOPS_S4HOUSE.renovate(t), v0); await p.waitForTimeout(1500);
    const v1 = await p.evaluate(() => career().home.tier); const by = await p.evaluate(() => TOPS_HOME.buyCosmetic(career(), 'db_fresh'));
    gate('G6', v1 === v0 + 1 && by.ok, 'renovate and Customise still work at the Palace', { v0, v1, by }); })()); } catch (e) { gate('G6', false, 'threw', e.message); }
  // ---------- G7 only real trophies and cards ----------
  try { await cap(90000, (async () => { await p.close(); p = await mk('?s4=1'); await home(p, { bank: 100 });
    const room = () => p.evaluate(() => { const L = document.querySelector('#rbApp .s4hs-lay') || document; const arts = [...L.querySelectorAll('.s4hs-kart')].map(e => (e.style.backgroundImage.match(/cards\/art\/([\w-]+)\.webp/) || [])[1] || (/prints\//.test(e.style.backgroundImage) ? 'print' : /back\.webp/.test(e.style.backgroundImage) ? 'back' : '?'));
      const cups = L.querySelectorAll('.s4hs-cup').length, owned = Object.keys(TC_API.st().own || {}).filter(id => TC_API.st().own[id] > 0), troph = (TC_API.st().troph || []).length; return { arts, cups, owned, troph }; });
    const r0 = await room(); out.G7 = { r0 }; gate('G7', r0.cups === 0 && r0.arts.every(a => a === 'print' || a === 'back'), 'a new save: no cups, no card art (only prints)', r0);
    await p.evaluate(() => { const t = TC_API.st(); const ids = TC_API.D.CARDS.filter(c => !c.s4).slice(0, 2).map(c => c.id); ids.forEach(id => { t.own[id] = 1; }); const T = TC_API.D.TROPHIES[0]; t.troph = (t.troph || []).concat({ id: T.id }); persist(); TOPS_RB.open('home'); }); await p.waitForTimeout(800);
    const r1 = await room(); out.G7.r1 = r1; const cardsDrawn = r1.arts.filter(a => a !== 'print' && a !== 'back' && a !== '?');
    gate('G7', cardsDrawn.length === r1.owned.length && cardsDrawn.every(a => r1.owned.includes(a)) && r1.cups === r1.troph && r1.troph === 1, 'after 2 cards and 1 trophy: exactly those drawn', r1); })()); } catch (e) { gate('G7', false, 'threw', e.message); }
  // ---------- G8 flag off ----------
  try { await cap(120000, (async () => { await p.close(); p = await mk('?s4=0'); await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; newCareer(); career().bank = 200; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ flag: !!window.TOPS_S4FLAG, house: !!window.TOPS_S4HOUSE, hslot: !!window.TOPS_HSLOT, homecat: Array.isArray(window.TOPS_HOMECAT), intro: !!window.TOPS_INTRO, s4class: document.documentElement.classList.contains('s4'), hh: !!document.querySelector('.s4hh'), s4cards: (window.TC_DATA && TC_DATA.CARDS || []).filter(c => c.s4).length }));
    out.G8 = r; gate('G8', !r.flag && !r.house && !r.hslot && !r.homecat && !r.intro && !r.s4class && !r.hh && r.s4cards === 0, 'flag off: no Season 4 hub, catalogue, intro numbers, cards or dress', r); gate('G8', !p.pe.length, 'no page errors with the flag off', p.pe.slice(0, 3)); })()); } catch (e) { gate('G8', false, 'threw', e.message); }
  // ---------- G9 hiding the town removes no path ----------
  try { await cap(120000, (async () => { await p.close(); p = await mk('?s4=1'); await home(p, { bank: 400 });
    const reach = await p.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); const R = {};
      const has = sel => !!document.querySelector(sel); const nav = [...document.querySelectorAll('#rbApp nav button, #rbApp .rb-tabs button, #rbApp [data-tab]')].map(b => (b.dataset.tab || b.innerText || '').trim().toLowerCase());
      R.nav = nav; R.tonight = has('#rbApp .s4hh-go'); R.markers = [...document.querySelectorAll('#rbApp .s4hh-mk')].map(b => b.dataset.hh); R.renovate = has('.s4hh-strip .rn') || has('[data-hh="renovate"]');
      const go = async t => { try { TOPS_RB.open(t); await W(500); return document.querySelector('#rbApp').innerText.replace(/\s+/g, ' ').slice(0, 2000); } catch (e) { return 'ERR ' + e.message; } };
      R.phone = await go('circuit'); R.money = await go('money'); R.shop = await go('shop'); R.locker = await go('locker'); await go('home'); return R; });
    out.G9 = { nav: reach.nav, markers: reach.markers };
    const need = { 'book any event (the Circuit calendar)': /Book it|Book ·|\$\d+ ·|Entry/i.test(reach.phone), 'Money: the tour budget': /tour budget|tour money|bank/i.test(reach.money), 'TAB bets on the phone': /\bBets?\b|TAB/i.test(reach.phone + ' ' + reach.markers.join(' ')) || (await p.evaluate(() => !!(window.TOPS_TAB && TOPS_TAB.place))),
      'money matches, the recovery entry and the hardship advance (when broke)': (await p.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); career().bank = 2; persist(); TOPS_RB.open('circuit'); await W(700); const t = document.querySelector('#rbApp').innerText; career().bank = 400; persist(); TOPS_RB.open('home'); return /money match/i.test(t) && /recovery entry/i.test(t) && /hardship advance/i.test(t); })), 'the shop': reach.shop && !/^ERR/.test(reach.shop) && reach.shop.length > 40, 'the locker': reach.locker && !/^ERR/.test(reach.locker) && reach.locker.length > 40,
      'practice (dartboard marker)': reach.markers.includes('board'), 'cards (card wall marker)': reach.markers.includes('cards'), 'trophies (shelf marker)': reach.markers.includes('shelf'), 'phone marker': reach.markers.includes('phone'), 'renovate': reach.renovate, 'tonight': reach.tonight };
    const miss = Object.entries(need).filter(([k, v]) => !v).map(([k]) => k); out.G9.miss = miss; gate('G9', !miss.length, 'every progression and finance path is reachable from the hub', { miss, phone: reach.phone.slice(0, 300), money: reach.money.slice(0, 200) }); })()); } catch (e) { gate('G9', false, 'threw', e.message); }
  const pe = p.pe || []; await b.close(); srv.close();
  const names = { G1: 'one tap = one charge + the right opponent', G2: 'double tap: no duplicate', G3: 'renovate: one charge, one stage, survives reload + cloud save JSON', G4: 'insufficient funds', G5: 'rest week', G6: 'Palace career', G7: 'only real trophies and cards', G8: 'flag off unchanged', G9: 'hiding the town removes no path' };
  let bad = 0; Object.keys(names).forEach(k => { const f = G[k] || []; if (f.length) bad++; console.log((f.length ? 'FAIL ' : 'PASS ') + k + ' ' + names[k] + (f.length ? '\n   - ' + f.join('\n   - ') : '')); });
  console.log(JSON.stringify(out).slice(0, 3000)); if (pe.length) console.log('page errors (last page): ' + pe.slice(0, 3).join(' | '));
  console.log(bad ? 'FAIL s4-house-gates (' + bad + ' of 9)' : 'PASS s4-house-gates (9 of 9)'); process.exit(bad ? 1 : 0);
})();
// base run 24 Dec
