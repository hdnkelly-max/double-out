// HOUSE HUB RELEASE GATES (Career runs them for Q&D, Producer 17:30). One page, 390x844, ?s4=1 unless a gate says otherwise. Each gate prints
// its own PASS/FAIL line (G1..G9) with the numbers behind it; the run fails if any gate fails. Hard cap: each gate 90 s.
//  G1 one tap on PLAY TONIGHT = one charge (the event's entry + travel) and the match starts against the Circuit's opponent for that event
//  G2 a double tap (PLAY TONIGHT twice 40 ms apart; BUILD twice) = no duplicate charge, booking or room
//  G3 BUILD A ROOM = one charge, one level; survives a reload and a cloud round trip of the save (the save JSON, as the cloud stores it)
//  G4 insufficient funds: tonight and the next room both blocked with a reason; nothing charged; a way to play on is offered
//  G5 rest week: the hub says it's a rest week (not 'can't afford'), and its button moves the week on to the next event without a charge
//  G6 Palace career: the hub at the Palace: tonight is a Palace event, one tap books it once and plays it; a dream room can still be built
//  G7 only real trophies and cards: a new save with the shelf and the card table built shows no cup and no card; after earning 2 cards and 1
//     trophy, exactly those are drawn
//  G8 flag off: no house hub, no Season 4 scripts running, the Season 3 home as today
//  G9 hiding the town removes no progression or finance path: from the hub, a player can reach booking (any event), the Circuit, Money
//     (bank, tour money), TAB bets, money matches, the shop, the locker, practice, cards, trophies, the next build and the rest week
//  Season 5: the Home tab is Your Place (tc/look/40home.js, tc/club.js), so G2b, G3, G4, G6, G7 and G9 ask the same questions of its rooms. The old
//  shed's kit layer and Customise sheet are only drawn with ?look=0
// usage: node tests/s4-house-gates.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  if (!/TOPS_S4HOUSE/.test(fs.readFileSync(path.join(dir, 'double-out.html'), 'utf8'))) { console.log('SKIP s4-house-gates: no house hub in this build (run on the merged candidate)'); process.exit(0); }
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
  const home = async (p, o) => { await p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); const c = career(), k = c.circuit; Object.assign(k, o.k || {}); c.bank = o.bank; if (o.tier != null) c.home = { tier: o.tier }; if (o.played) { k.history = [{ id: 'pub_night', n: 'Kauri Arms league night', level: 0, week: 1, fin: 'QF', prize: 0, pts: 0, cost: 0 }]; k.week = Math.max(2, k.week | 0); } if (o.club) k.club = Object.assign(TOPS_CLUB.pure.fresh(), o.club); save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }, o);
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
    await p.close(); p = await mk('?s4=1'); await home(p, { bank: 500, played: 1 });
    const bb = await p.evaluate(() => ({ bank: career().bank, built: TOPS_CLUB.view().built, next: TOPS_CLUB.view().choices[0] }));
    await p.evaluate(() => document.querySelector('#rbApp .ypl-nx[data-buy]').click()); await p.waitForSelector('#rbApp .ypl-sh [data-go]', { timeout: 5000 });
    await p.evaluate(() => { const g = document.querySelector('#rbApp .ypl-sh [data-go]'); g.click(); setTimeout(() => { const h = document.querySelector('#rbApp .ypl-sh [data-go]') || g; h.click(); }, 40); }); await p.waitForTimeout(600);
    const r2 = await p.evaluate(() => ({ bank: career().bank, built: TOPS_CLUB.view().built, log: career().circuit.club.log.slice() })); out.G2b = { bb, r2 };
    gate('G2', bb.bank - r2.bank === bb.next.price && r2.built === bb.built + 1 && r2.log.length === 1 && r2.log[0].r === bb.next.room, 'Build double tap: one charge, one room', out.G2b); })()); } catch (e) { gate('G2', false, 'threw', e.message); }
  // ---------- G3 build a room ----------
  try { await cap(90000, (async () => { await home(p, { bank: 2000, played: 1 }); const v0 = await p.evaluate(() => { const x = TOPS_CLUB.view().choices[0]; return { room: x.room, level: TOPS_CLUB.own(x.room), bank: career().bank, next: x.price }; });
    await p.evaluate(r => TOPS_CLUB.buy(r), v0.room); await p.evaluate(() => TOPS_RB.open('home')); await p.waitForTimeout(800); const v1 = await p.evaluate(r => ({ level: TOPS_CLUB.own(r), bank: career().bank, drawn: !!document.querySelector(`#rbApp .ypl-m[data-rm="${r}"][data-lv="1"]`) }), v0.room); out.G3 = { v0, v1 };
    gate('G3', v1.level === v0.level + 1 && v0.next > 0 && v0.bank - v1.bank === v0.next, 'one level, one charge', out.G3); gate('G3', v1.drawn, 'the room stands in the house', v1);
    await p.evaluate(() => persist()); await p.reload(); await p.waitForFunction(() => window.TC_API && window.TOPS_RB && window.TOPS_CLUB, null, { timeout: 240000 }); await p.waitForTimeout(800);
    const v2 = await p.evaluate(r => ({ level: TOPS_CLUB.own(r), bank: career().bank }), v0.room); gate('G3', v2.level === v1.level && v2.bank === v1.bank, 'a reload keeps the room and the bank', { v1, v2 });
    const cloud = await p.evaluate(r => { const j = JSON.parse(JSON.stringify(save)), q = j.career.circuit; return { level: q.club && q.club.lv[r], bank: j.career.bank, eq: JSON.stringify(q.club) === JSON.stringify(career().circuit.club) }; }, v0.room);
    gate('G3', cloud.level === v1.level && cloud.bank === v1.bank && cloud.eq, 'the save JSON (what the cloud stores) carries the room and bank', cloud); })()); } catch (e) { gate('G3', false, 'threw', e.message); }
  // ---------- G4 insufficient funds ----------
  try { await cap(90000, (async () => { await home(p, { bank: 3, played: 1 }); const t = await tn(p); out.G4 = { t };
    gate('G4', t.btn && t.btn.a !== 'book' && /afford|money match|next/i.test(t.card + ' ' + t.btn.t), 'tonight: no booking; says why and offers a way on', t);
    const b0 = await p.evaluate(() => career().bank); const rr = await p.evaluate(() => { const c0 = JSON.stringify(career().circuit.club || null), x = TOPS_CLUB.view().choices[0], o = TOPS_CLUB.buy(x.room); document.querySelector('#rbApp .ypl-nx[data-buy]').click(); const g = document.querySelector('#rbApp .ypl-sh [data-go]'), r = { o, dis: g && g.disabled, says: g && g.textContent, same: JSON.stringify(career().circuit.club || null) === c0 }; const q = document.querySelector('#rbApp .ypl-sh [data-x]'); if (q) q.click(); return r; });
    gate('G4', !rr.o.ok && rr.o.why && rr.dis && /short/i.test(rr.says) && rr.same && (await p.evaluate(() => career().bank)) === b0, 'the next room: refused with a reason, the button says how much is missing, nothing charged', rr);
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
    await home(p, { bank: 900000, tier: 3, k: { level: 6, week: wk, card: true, peak: 6 }, club: { style: 'lodge', lv: { oche: 2, bar: 2 } } }); const v0 = await p.evaluate(() => ({ bar: TOPS_CLUB.own('bar'), bank: career().bank, price: TOPS_CLUB.pure.priceOf('bar', 3) })); const by = await p.evaluate(() => TOPS_CLUB.buy('bar')); await p.evaluate(() => TOPS_RB.open('home')); await p.waitForTimeout(800);
    const v1 = await p.evaluate(() => ({ want: TOPS_LOOKHOME.plate('lodge', 'bar', 3).join('/bar_'), bar: TOPS_CLUB.own('bar'), bank: career().bank, src: (document.querySelector('#rbApp .ypl-m[data-rm="bar"] img.on') || {}).src || '' }));
    gate('G6', by.ok && v1.bar === 3 && v0.bank - v1.bank === v0.price && /^lodge\/bar_/.test(v1.want) && v1.src.includes(v1.want + '.'), 'a dream room is built once, for its price, in the chosen style', { v0, v1, by }); })()); } catch (e) { gate('G6', false, 'threw', e.message); }
  // ---------- G7 only real trophies and cards ----------
  try { await cap(90000, (async () => { await p.close(); p = await mk('?s4=1'); await home(p, { bank: 100, club: { lv: { oche: 1, cards: 1, trophy: 1 } } });
    const room = () => p.evaluate(() => { const L = document.querySelector('#rbApp .ypl-room'); return { rooms: L.querySelectorAll('.ypl-m[data-rm="cards"],.ypl-m[data-rm="trophy"]').length, cards: [...L.querySelectorAll('.ypl-c')].map(e => e.dataset.card), art: [...L.querySelectorAll('.ypl-c')].map(e => { const f = (e.style.backgroundImage.match(/cards\/(?:art|t)\/([\w-]+)\.webp/) || [])[1], id = e.dataset.card; /* the picture of this card, old art or new */ return f && (f === id || (window.TOPS_CARD && TOPS_CARD.url(id, 't') || '').includes('/' + f + '.webp')) ? id : f; }), cups: [...L.querySelectorAll('.ypl-t')].map(e => e.dataset.t), owned: Object.keys(TC_API.st().own || {}).filter(id => TC_API.st().own[id] > 0), troph: (TC_API.st().troph || []).map(t => t.id) }; });
    const r0 = await room(); out.G7 = { r0 }; gate('G7', r0.rooms === 2 && !r0.cups.length && r0.cards.length === Math.min(3, r0.owned.length), 'a new save: the shelf and the card table are built, no cup on it and no card that is not owned', r0);
    await p.evaluate(() => { const t = TC_API.st(); const ids = TC_API.D.CARDS.filter(c => !c.s4).slice(0, 2).map(c => c.id); ids.forEach(id => { t.own[id] = 1; }); const T = TC_API.D.TROPHIES[0]; t.troph = (t.troph || []).concat({ id: T.id }); persist(); TOPS_RB.open('home'); }); await p.waitForTimeout(800);
    const r1 = await room(); out.G7.r1 = r1;
    gate('G7', r1.cards.length === r1.owned.length && r1.cards.every((a, i) => r1.owned.includes(a) && r1.art[i] === a) && r1.cups.length === 1 && r1.troph.length === 1 && r1.cups[0] === r1.troph[0], 'after 2 cards and 1 trophy: exactly those drawn', r1); })()); } catch (e) { gate('G7', false, 'threw', e.message); }
  // ---------- G8 flag off ----------
  try { await cap(120000, (async () => { await p.close(); p = await mk('?s4=0'); await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; newCareer(); career().bank = 200; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ flag: !!window.TOPS_S4FLAG, house: !!window.TOPS_S4HOUSE, hslot: !!window.TOPS_HSLOT, homecat: Array.isArray(window.TOPS_HOMECAT), intro: !!window.TOPS_INTRO, s4class: document.documentElement.classList.contains('s4'), hh: !!document.querySelector('.s4hh'), s4cards: (window.TC_DATA && TC_DATA.CARDS || []).filter(c => c.s4).length }));
    out.G8 = r; gate('G8', !r.flag && !r.house && !r.hslot && !r.homecat && !r.intro && !r.s4class && !r.hh && r.s4cards === 0, 'flag off: no Season 4 hub, catalogue, intro numbers, cards or dress', r); gate('G8', !p.pe.length, 'no page errors with the flag off', p.pe.slice(0, 3)); })()); } catch (e) { gate('G8', false, 'threw', e.message); }
  // ---------- G9 hiding the town removes no path ----------
  try { await cap(120000, (async () => { await p.close(); p = await mk('?s4=1'); await home(p, { bank: 400, played: 1, club: { lv: { oche: 1 } } });
    const reach = await p.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); const R = {};
      const has = sel => !!document.querySelector(sel); const nav = [...document.querySelectorAll('#rbApp nav button, #rbApp .rb-tabs button, #rbApp [data-tab]')].map(b => (b.dataset.tab || b.innerText || '').trim().toLowerCase());
      R.nav = nav; R.tonight = has('#rbApp .s4hh-go'); R.rooms = [...document.querySelectorAll('#rbApp .ypl-hit')].map(b => b.dataset.room); R.build = has('#rbApp .ypl-nx');
      const inside = async r => { document.querySelector(`#rbApp .ypl-hit[data-room="${r}"]`).click(); await W(900); const t = [...document.querySelectorAll('#rbApp .ypl-in [data-act]')].map(b => b.textContent); const x = document.querySelector('#rbApp .ypl-in [data-x]'); if (x) x.click(); await W(400); return t; }; R.oche = await inside('oche');
      const go = async t => { try { TOPS_RB.open(t); await W(500); return document.querySelector('#rbApp').innerText.replace(/\s+/g, ' ').slice(0, 2000); } catch (e) { return 'ERR ' + e.message; } };
      R.phone = await go('circuit'); R.book = document.querySelectorAll('#rbApp [data-s3book]').length; R.money = await go('money'); R.shop = await go('shop'); R.locker = await go('locker'); career().circuit.club.lv = { oche: 1, cards: 1, trophy: 1 }; await go('home'); R.cards = await inside('cards'); R.trophy = await inside('trophy'); return R; });
    out.G9 = { nav: reach.nav, rooms: reach.rooms, oche: reach.oche, cards: reach.cards, trophy: reach.trophy, locker: reach.locker.slice(0, 300) };
    const need = { 'book any event (the Circuit calendar)': reach.book > 0, 'Money: the tour budget': /tour budget|tour money|bank/i.test(reach.money), 'TAB bets on the phone': /\bBets?\b|TAB/i.test(reach.phone) || (await p.evaluate(() => !!(window.TOPS_TAB && TOPS_TAB.place))),
      'money matches, the recovery entry and the hardship advance (when broke)': (await p.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); career().bank = 2; persist(); TOPS_RB.open('circuit'); await W(700); const has = q => !!document.querySelector('#rbApp [data-s3="' + q + '"]'), ok = has('mm') && has('rec') && has('adv'); career().bank = 400; persist(); TOPS_RB.open('home'); return ok; })), 'the shop': reach.shop && !/^ERR/.test(reach.shop) && reach.shop.length > 40, 'the locker': reach.locker && !/^ERR/.test(reach.locker) && reach.locker.length > 40,
      'practice (the oche)': reach.oche.some(t => /practi/i.test(t)), 'cards (the card room)': reach.cards.some(t => /binder/i.test(t)), 'cards before the room is built (the locker)': /card/i.test(reach.locker), 'trophies (the trophy hall)': reach.trophy.some(t => /cabinet/i.test(t)), 'trophies before the hall is built (the locker)': /troph|cabinet/i.test(reach.locker), 'the next build': reach.build, 'tonight': reach.tonight };
    const miss = Object.entries(need).filter(([k, v]) => !v).map(([k]) => k); out.G9.miss = miss; gate('G9', !miss.length, 'every progression and finance path is reachable from the hub', { miss, phone: reach.phone.slice(0, 300), money: reach.money.slice(0, 200) }); })()); } catch (e) { gate('G9', false, 'threw', e.message); }
  const pe = p.pe || []; await b.close(); srv.close();
  const names = { G1: 'one tap = one charge + the right opponent', G2: 'double tap: no duplicate', G3: 'build a room: one charge, one level, survives reload + cloud save JSON', G4: 'insufficient funds', G5: 'rest week', G6: 'Palace career', G7: 'only real trophies and cards', G8: 'flag off unchanged', G9: 'hiding the town removes no path' };
  let bad = 0; Object.keys(names).forEach(k => { const f = G[k] || []; if (f.length) bad++; console.log((f.length ? 'FAIL ' : 'PASS ') + k + ' ' + names[k] + (f.length ? '\n   - ' + f.join('\n   - ') : '')); });
  console.log(JSON.stringify(out).slice(0, 3000)); if (pe.length) console.log('page errors (last page): ' + pe.slice(0, 3).join(' | '));
  console.log(bad ? 'FAIL s4-house-gates (' + bad + ' of 9)' : 'PASS s4-house-gates (9 of 9)'); process.exit(bad ? 1 : 0);
})();
