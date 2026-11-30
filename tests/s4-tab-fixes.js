// The TAB's three fixes before it opens (Q&D 30 Nov 09:19, S4-PLAN). usage: node tests/s4-tab-fixes.js [dir]
//  T1 in-play lock: a slip on tonight's match locks when the match begins and counts as walked on at the first dart, saved with the
//     career; a reload mid-match settles it LOST ('abandoned'), the round replays without it, and nothing pays. No bet and no price while
//     a match is on.
//  T2 pay once: a slip settled from the Circuit's record pays once however often settlement runs, and an older copy of the save that
//     still holds the slip can't pay it again.
//  T3 a failed load: the match began but no dart was thrown, then the page reloaded: the slip is open again, stake intact.
//  The TAB_SHUT switch is lifted inside this test only.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} window.__unshut = setInterval(() => { if (window.TOPS_TAB_SHUT) window.TOPS_TAB_SHUT = false; }, 20); });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const boot = async () => { await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3 && window.TOPS_TAB && TOPS_TAB.place, null, { timeout: 240000 }); await p.waitForTimeout(2200); };
  const st = () => p.evaluate(() => { const k = career().circuit; return { bank: career().bank, bets: (k.bets || []).map(b => ({ id: b.id, inplay: !!b.inplay, thrown: !!b.thrown, stake: b.stake })), log: (k.betlog || []).map(x => x.how + ':' + x.pays), live: !!k.live, res: k.live ? (k.live.results || []).length : null }; });
  const startMatch = async () => { await p.evaluate(() => TOPS_S3.play()); for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done && S.s3 && S.view === 0)); i++) await p.waitForTimeout(250); };
  await p.goto(base, { timeout: 180000 }); await boot();
  // a career with $2,000, booked into tonight's Pub event, a $50 slip on the match
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; career().bank = 2000; persist(); $('login').hidden = true; showHub(); const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford && !x.invite); TOPS_S3.book(e.id); persist(); });
  out.place = await p.evaluate(() => { const r = TOPS_TAB.place(['match'], 50); return r.ok ? 'ok' : r.why; }); if (out.place !== 'ok') fail.push('place ' + out.place);
  out.s0 = await st();
  // T3: the match begins, no dart, the page reloads: open again, stake intact
  await startMatch(); out.t3a = await st(); if (!out.t3a.bets[0] || !out.t3a.bets[0].inplay || out.t3a.bets[0].thrown) fail.push('T3: locked at the start, no dart yet ' + JSON.stringify(out.t3a));
  out.midPlace = await p.evaluate(() => { const r = TOPS_TAB.place(['180'], 10); return r.ok ? 'ok' : r.why; }); out.midQuote = await p.evaluate(() => TOPS_TAB.quote() === null);
  if (out.midPlace === 'ok' || !out.midQuote) fail.push('T1: a bet or a price while the match is on ' + JSON.stringify([out.midPlace, out.midQuote]));
  await p.reload(); await boot(); out.t3b = await st();
  if (out.t3b.bets.length !== 1 || out.t3b.bets[0].inplay || out.t3b.bank !== out.s0.bank || out.t3b.log.length) fail.push('T3: after the failed load ' + JSON.stringify(out.t3b));
  // T1: the match begins, a dart lands, the page reloads mid-match: settled lost, nothing pays on the replay
  await startMatch(); await p.evaluate(() => { S.p[0].darts = 1; }); for (let i = 0; i < 25; i++) { await p.waitForTimeout(250); out.t1a = await st(); if (out.t1a.bets[0] && out.t1a.bets[0].thrown) break; }   /* the lock checks on its own 700 ms timer (slow CI) */
  if (!out.t1a.bets[0] || !out.t1a.bets[0].thrown) fail.push('T1: the first dart locks it as walked on ' + JSON.stringify(out.t1a));
  await p.reload(); await boot(); out.t1b = await st();
  if (out.t1b.bets.length || !out.t1b.log.some(x => /^abandoned:0$/.test(x)) || out.t1b.bank !== out.s0.bank || !out.t1b.live || out.t1b.res !== 0) fail.push('T1: after the mid-match reload ' + JSON.stringify(out.t1b));
  // T1 second device: a copy of the save with a slip locked and thrown on ANOTHER device a minute ago stays locked here (no settle, no pay);
  // the same slip locked 4 hours ago is abandoned here too
  out.t1d = await p.evaluate(() => { const k = career().circuit, b0 = Object.assign({}, k.bets && k.bets[0] || {});
    const key = k.live.id + '|' + k.week + '|' + k.live.round + '|' + (k.live.results || []).length;
    k.bets = [{ id: 'dev2|' + Date.now(), key, eventId: k.live.id, wk: k.week, round: k.live.round, picks: ['match'], stake: 5, pays: 10, inplay: Date.now() - 60e3, thrown: true, dev: 'otherdevice' }]; const bank = career().bank;
    TOPS_TAB._abandoned(); const a = { left: k.bets.length, bank: career().bank - bank };
    k.bets[0].inplay = Date.now() - 4 * 3600e3; TOPS_TAB._abandoned(); return Object.assign(a, { after: k.bets.length, bank2: career().bank - bank }); });
  if (out.t1d.left !== 1 || out.t1d.bank !== 0 || out.t1d.after !== 0 || out.t1d.bank2 !== 0) fail.push('T1: second device ' + JSON.stringify(out.t1d));
  // the replay of the round, won from the record: nothing pays
  await p.evaluate(() => { const k = career().circuit; k.live.results = (k.live.results || []).concat([{ r: k.live.rounds[k.live.round], won: true }]); TOPS_TAB._late(); }); out.t1c = await st();
  if (out.t1c.bank !== out.s0.bank) fail.push('T1: the replay paid ' + JSON.stringify(out.t1c));
  // T2: a fresh slip settled from the record twice, then an older copy of the save with the slip back in it
  await p.evaluate(() => { const k = career().circuit; k.live.results = []; k.live.round = k.live.round; persist(); });
  out.p2 = await p.evaluate(() => { const r = TOPS_TAB.place(['match'], 40); return r.ok ? r.bet : r.why; }); if (typeof out.p2 !== 'object') fail.push('T2 place ' + out.p2);
  const b1 = (await st()).bank;
  out.t2 = await p.evaluate(b1 => { const k = career().circuit, bet = JSON.parse(JSON.stringify(k.bets[0])); k.live.results = [{ r: k.live.rounds[k.live.round], won: true }];
    TOPS_TAB._late(); const a = career().bank; TOPS_TAB._late(); const a2 = career().bank; k.bets = [bet]; TOPS_TAB._late(); const a3 = career().bank; return { paid: a - b1, again: a2 - a, older: a3 - a2, pays: bet.pays, bets: k.bets.length }; }, b1);
  if (out.t2.paid !== out.t2.pays || out.t2.again !== 0 || out.t2.older !== 0 || out.t2.bets !== 0) fail.push('T2: pay once ' + JSON.stringify(out.t2));
  if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-tab-fixes'); })();
