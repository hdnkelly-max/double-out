// S4 Slice 1 (c) (Producer 29 Nov 13:29): the Tour Card / Q-School route becomes reachable.
// On 4.32 nothing promoted to the Tour Card level, and the Q-School place a Trans-Tasman semi or a lost Worlds earns could never be taken.
//   1 the DPNZ Tour in a Q-School week (52, 104, ...) offers Q-School next to the DPNZ events; other weeks don't; a card holder never sees it
//   2 without a place it costs entry + travel (3,700); with an earned place (qsOffer) it's paid and booking uses the place up
//   3 a semi-final or better = card: straight to the Tour Card level, Players Championships on next week; DPNZ points/season untouched
//   4 out before the semis: stay on the DPNZ Tour, points, dpnzEv and season exactly as they were; next year's Q-School is offered again
//   5 Q-School at the Trans-Tasman level the same way; it never takes the Trans-Tasman slot
//   6 opponents: Q-School's field sits below the Pro Tour's (first round 83, final 95), fixed by round, never the player
//   7 qsNext: the week, cost and place for the level card; null for card holders and other levels
//   8 the 4.32 engine (c1ef5ab, before this change) can't get from the DPNZ Tour to the Tour Card level in this grid; this one can
//   9 page: the DPNZ level card names the Q-School week; in its week the poster reads 'Tour Card on the line'; the book button books it
//     from the DPNZ Tour (TOPS_S3.book allows it); Play (playNext) never auto-books Q-School
// usage: node tests/s4-qschool.js [dir]
const path = require('path'); const fs = require('fs'); const { execSync } = require('child_process');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
const load = src => { const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports); return m.exports; };
const E = load(fs.readFileSync(path.join(dir, 'tc/circuit.js'), 'utf8'));
const atDpnz = o => E.newCareer(Object.assign({ level: 3, week: 52, bank: 20000, pts: { dpnz: 250 }, res: { dpnz: [150, 100] }, dpnzEv: 3, dpnzF: 0, dpnzSF: 0, grants: { 1: 1, 2: 1, 3: 1 } }, o || {}));
const play = (c, id, wins) => { const b = E.book(c, id); if (!b.ok) return { err: b }; let r; for (let i = 0; i < 9; i++) { r = E.result(c, i < wins); if (r && r.done) break; } return r; };
const ids = c => E.calendar(c).map(e => e.id);
// 1 offered in its week only, never to a card holder
{ const c = atDpnz(); const cal = ids(c); if (!cal.includes('qschool') || !cal.some(x => /^dp_|dpnz/.test(x) || E.eventOf(x).level === 3)) f.push('1 week 52: Q-School next to the DPNZ events ' + JSON.stringify(cal));
  const q = E.calendar(c).find(e => e.id === 'qschool'); if (!q || !q.invite || q.level !== 5) f.push('1 invite flag + level 5 ' + JSON.stringify(q && { invite: q.invite, level: q.level }));
  if (ids(atDpnz({ week: 53 })).includes('qschool') || ids(atDpnz({ week: 51 })).includes('qschool')) f.push('1 only in its week');
  if (ids(atDpnz({ card: true })).includes('qschool')) f.push('1 a card holder never sees Q-School');
  for (const lv of [0, 1, 2, 6]) if (ids(E.newCareer({ level: lv, week: 52, bank: 1e6 })).includes('qschool')) f.push('1 not offered at level ' + lv);
  if (E.restNeeded(c)) f.push('1 Q-School week on the DPNZ Tour is not a rest week'); }
// 2 money
{ const c = atDpnz(), b0 = c.bank; const q = E.calendar(c).find(e => e.id === 'qschool'); if (q.cost !== 3700 || q.funded) f.push('2 no place: 3,700 ' + q.cost);
  play(c, 'qschool', 0); if (c.bank !== b0 - 3700) f.push('2 no place: paid 3,700 ' + (b0 - c.bank));
  const c2 = atDpnz({ qsOffer: true }), b2 = c2.bank; const q2 = E.calendar(c2).find(e => e.id === 'qschool'); if (q2.cost !== 0 || !q2.funded || !q2.canAfford) f.push('2 place: paid ' + JSON.stringify(q2));
  const k = E.book(c2, 'qschool'); if (!k.ok || c2.bank !== b2 || c2.qsOffer || c2.qsUsed !== 1) f.push('2 booking uses the place ' + JSON.stringify({ k, bank: c2.bank - b2, qs: c2.qsOffer }));
  const c3 = atDpnz({ bank: 50, qsOffer: true }); { const o = E.recoveryOffer(c3); if (E.broke(c3) !== true || !o || o.id === 'qschool') f.push('2 a paid place never hides the recovery entry (S4 pacesim dead end) ' + JSON.stringify(o)); }
  const c4 = atDpnz({ bank: 3000 }); const q4 = E.calendar(c4).find(e => e.id === 'qschool'); if (q4.canAfford) f.push('2 3,000 cannot afford 3,700'); }
// 3 card
for (const [wins, fin] of [[5, 'SF'], [6, 'F'], [7, 'W']]) { const c = atDpnz(), pts = c.pts.dpnz, ev = c.dpnzEv; const r = play(c, 'qschool', wins);
  if (!r || r.fin !== fin || !c.card || c.level !== 5 || !r.up || r.up.to !== 5 || !/Tour Card won at Q-School/.test(r.up.msg)) f.push('3 ' + fin + ' = card ' + JSON.stringify({ r, card: c.card, level: c.level }));
  if (c.pts.dpnz !== pts || c.dpnzEv !== ev) f.push('3 ' + fin + ' DPNZ points/season untouched');
  const cal = ids(c); if (!cal.some(x => /^pc_/.test(x)) || cal.includes('qschool')) f.push('3 ' + fin + ' next week: Players Championships ' + JSON.stringify(cal));
  if (fin === 'SF') out.card = r.up.msg; }
// 4 out before the semis
{ const c = atDpnz(), snap = JSON.stringify([c.pts.dpnz, c.res.dpnz, c.dpnzEv, c.dpnzF, c.dpnzSF]); const r = play(c, 'qschool', 4); // out in the QF
  if (!r || r.fin !== 'QF' || c.card || c.level !== 3 || !r.up || r.up.to !== 3 || r.up.grant || !/No Tour Card this time \(quarter-final\). Still on the DPNZ Tour/.test(r.up.msg)) f.push('4 QF: stay on the DPNZ Tour ' + JSON.stringify({ r, level: c.level }));
  if (JSON.stringify([c.pts.dpnz, c.res.dpnz, c.dpnzEv, c.dpnzF, c.dpnzSF]) !== snap) f.push('4 DPNZ season untouched ' + snap + ' -> ' + JSON.stringify([c.pts.dpnz, c.res.dpnz, c.dpnzEv, c.dpnzF, c.dpnzSF]));
  if (ids(c).includes('qschool')) f.push('4 once per year: not again in week 53');
  if (!ids(c).length) f.push('4 the DPNZ Tour is on the next week');
  c.week = 104; if (!ids(c).includes('qschool')) f.push('4 next year Q-School offered again');
  out.noCard = r.up.msg; }
// 5 Trans-Tasman level
{ const c = E.newCareer({ level: 4, week: 104, bank: 20000, pts: { dpnz: 500 }, grants: { 1: 1, 2: 1, 3: 1, 4: 1 } }); const cal = ids(c);
  if (!cal.includes('qschool') || !cal.includes('tt_bne')) f.push('5 TT week 104: both on ' + JSON.stringify(cal));
  const r = play(c, 'qschool', 0); if (c.level !== 4 || !r.up || r.up.to !== 4 || !ids(c).includes('tt_bne')) f.push('5 out at Q-School: the Trans-Tasman is still yours ' + JSON.stringify({ lv: c.level, r }));
  const c2 = E.newCareer({ level: 4, week: 104, bank: 20000, pts: {}, grants: { 1: 1, 2: 1, 3: 1, 4: 1 } }); play(c2, 'qschool', 5); if (c2.level !== 5 || !c2.card) f.push('5 card from the TT level'); }
// 6 opponents
{ const c = atDpnz(); E.book(c, 'qschool'); const avgs = []; for (let i = 0; i < 7; i++) { avgs.push(E.nextOpp(c).avg); E.result(c, true); }
  out.qsAvgs = avgs; if (avgs[0] !== 83 || avgs[6] !== 95) f.push('6 Q-School field 83..95 ' + JSON.stringify(avgs)); }
// 7 qsNext
{ const a = E.qsNext(atDpnz({ week: 40 })), b = E.qsNext(atDpnz({ week: 52, qsOffer: true })), d = E.qsNext(atDpnz({ week: 30, card: true })), e = E.qsNext(E.newCareer({ level: 2, week: 30 }));
  if (!a || a.week !== 52 || a.inWeeks !== 12 || a.cost !== 3700 || a.paid) f.push('7 week 40 ' + JSON.stringify(a));
  if (!b || b.week !== 52 || b.inWeeks !== 0 || b.cost !== 0 || !b.paid) f.push('7 this week, paid ' + JSON.stringify(b));
  const p = atDpnz({ week: 52 }); play(p, 'qschool', 0); p.week = 52; const g = E.qsNext(p); if (!g || g.week !== 104) f.push('7 played this year: next is 104 ' + JSON.stringify(g));
  if (d !== null || e !== null) f.push('7 null for card holders and other levels'); }
// 8 reachability grid: from the DPNZ Tour, any week 1..120, take Q-School when offered and make the semis
function reach(Eng) { let hit = 0; for (let w = 1; w <= 120; w++) { const c = Eng.newCareer({ level: 3, week: w, bank: 1e6, pts: { dpnz: 100 }, grants: { 1: 1, 2: 1, 3: 1 } });
  for (let n = 0; n < 60 && c.level === 3; n++) { const cal = Eng.calendar(c); if (!cal.length) { const r = Eng.restWeek(c); if (!r || !r.ok) break; continue; }
    const q = cal.find(e => e.id === 'qschool'), e = q || cal[0]; Eng.book(c, e.id); for (let i = 0; i < 9; i++) { const r = Eng.result(c, q ? i < 5 : false); if (r && r.done) break; } }
  if (c.level === 5 && c.card) hit++; } return hit; }
out.reach = reach(E); if (out.reach < 1) f.push('8 Tour Card reachable from the DPNZ Tour (' + out.reach + ' of 120 start weeks)');
try { const src = execSync('git show c1ef5ab:tc/circuit.js', { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); out.reachBefore = reach(load(src)); if (out.reachBefore !== 0) f.push('8 the 4.32 engine should not reach it (' + out.reachBefore + ')'); } catch (e) { out.reachBefore = 'n/a'; }
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1'); await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TC_API, null, { timeout: 120000 }); await p.waitForTimeout(1500);
  const pg = await p.evaluate(async () => { const o = {}; const txt = el => el ? el.innerText.replace(/\s+/g, ' ').trim() : null; try {
    save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; window.showMsg = (m, cb) => { try { cb && cb('ok'); } catch (e) {} };
    newCareer(); const c = career(), k = c.circuit; c.bank = 20000;
    k.level = 3; c.tier = 3; k.week = 40; k.pts = { dpnz: 250 }; k.res = { dpnz: [150, 100] }; k.dpnzEv = 3; k.dpnzF = 0; k.dpnzSF = 0; k.grants = { 1: 1, 2: 1, 3: 1 }; persist();
    localStorage.setItem('tops_s3_seen', JSON.stringify({ h: k.history.length, lv: 3, r: -1, id: '', g: 0 }));
    try { showHub('play'); } catch (e) {} await new Promise(r => setTimeout(r, 1500));
    o.line40 = txt(document.querySelector('.s3-qsl'));
    k.week = 52; persist(); try { showHub('play'); } catch (e) {} await new Promise(r => setTimeout(r, 1500));
    o.line52 = txt(document.querySelector('.s3-qsl'));
    const btn = document.querySelector('[data-s3book="qschool"]'), post = btn && btn.closest('.s3-post'); o.poster = txt(post); o.hasBtn = !!btn;
    if (post) post.scrollIntoView({ block: 'center' });
    o.view = TOPS_S3.view().calendar.filter(e => e.id === 'qschool').map(e => ({ invite: e.invite, card: e.card, cost: e.cost }));
    // Play never auto-books Q-School: playNext's pick skips the invite
    o.pick = TOPS_S3.view().calendar.find(x => x.canAfford && !x.invite).id;
    if (btn) btn.click(); await new Promise(r => setTimeout(r, 800));
    o.live = k.live && k.live.id; o.bank = career().bank; try { showHub('play'); } catch (e) {} await new Promise(r => setTimeout(r, 1500));
    o.liveCard = txt(document.querySelector('.s3-live')); o.lineLive = txt(document.querySelector('.s3-qsl'));
    o.want = TOPS_OPP_SHIFT(TOPS_CIRCUIT.nextOpp(k).avg, k.level, true);
  } catch (e) { o.err = String(e.stack || e).slice(0, 300); } return o; });
  out.page = pg;
  try { await p.screenshot({ path: path.join(dir, 'wip/s4/qschool-dpnz-390.jpg'), quality: 80 }); } catch (e) {}
  await b.close();
  if (pg.err) f.push('9 page error ' + pg.err);
  if (!pg.line40 || !/Q-School · week 52 \(in 12 weeks\) · \$3,700/.test(pg.line40)) f.push('9 level card line week 40 ' + pg.line40);
  if (!pg.line52 || !/on this week/.test(pg.line52)) f.push('9 level card line week 52 ' + pg.line52);
  if (!pg.hasBtn || !/Tour Card on the line/.test(pg.poster || '') || !/semi-final or better/.test(pg.poster || '')) f.push('9 poster ' + pg.poster);
  if (!pg.view.length || !pg.view[0].invite || !pg.view[0].card) f.push('9 view flags ' + JSON.stringify(pg.view));
  if (pg.pick === 'qschool') f.push('9 Play would auto-book Q-School');
  if (pg.live !== 'qschool' || pg.bank !== 20000 - 3700) f.push('9 the book button books Q-School from the DPNZ Tour ' + JSON.stringify({ live: pg.live, bank: pg.bank }));
  if (!pg.liveCard || !/Tour Card for a semi-final/.test(pg.liveCard) || !new RegExp('\\b' + pg.want + ' average').test(pg.liveCard)) f.push('9 live card: the opponent you play (tier ' + 3 + ') and the card at stake ' + pg.liveCard + ' want ' + pg.want);
  if (pg.lineLive) f.push('9 no Q-School line while playing it ' + pg.lineLive);
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS'); console.log(JSON.stringify(out)); process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
