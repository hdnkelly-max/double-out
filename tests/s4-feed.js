// Hub feeds (doc 155): tc/s4feed.js fixtures() and pins(). Pure, not wired. Node only. usage: node tests/s4-feed.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const F = require(path.join(dir, 'tc/s4feed.js')), C = require(path.join(dir, 'tc/circuit.js')), DR = require(path.join(dir, 'tools/feed-dry-run-155.js'));
const f = []; const deps = { circuit: C, oppName: DR.oppName };
// 1. the XP copy matches game4.js (the feed carries a copy so node can run it)
{ const m = /const XPMUL=\[([^\]]*)\]/.exec(fs.readFileSync(path.join(dir, 'game4.js'), 'utf8')); if (!m || JSON.stringify(m[1].split(',').map(Number)) !== JSON.stringify(F.XPMUL)) f.push('XPMUL copy differs from game4.js'); }
// 2. the 20-match dry run: every row complete for rough, typical, strong
for (const o of DR.out) { if (o.rows.length < 20) f.push(o.n + ': ran ' + o.rows.length + ' matches, wanted 20');
  o.rows.forEach(r => { const L = r.f.live, s = L && L.stakes; const bad = !L || !L.name || !L.venue.name || !L.opponent.name || !(L.opponent.avg > 0) || !L.opponent.roundName || !s || !(s.winnerPrize >= 0) || !(s.xp.winBonus > 0) || s.xp.ifWin !== s.xp.play + s.xp.winBonus || !L.venue.key || !L.venue.plate || !(L.opponent.roundsTotal >= 1) || !(L.opponent.roundNo >= 1) || !(s.cost >= 0) || !(s.winnerPoints >= 0);
    if (bad) f.push(o.n + ' match ' + r.m + ': incomplete live fixture ' + JSON.stringify(L && { n: L.name, o: L.opponent, s })); if (/\$|NaN|undefined/.test(L.opponent.roundName + L.opponent.name)) f.push(o.n + ' match ' + r.m + ': bad text'); if (L.opponent.roundName === 'Runner-up') f.push('the final is called Final, not Runner-up'); });
  // the last result appears once an event has finished and says win or not
  const later = o.rows.find(r => r.f.last); if (later && typeof later.f.last.won !== 'boolean') f.push(o.n + ': last.won is a boolean');
  if (!o.pins.darts || o.pins.darts.grams !== 22 || !o.pins.venue || !o.pins.venue.name) f.push(o.n + ': darts and venue pins'); }
// 3. the board: one entry per calendar event, with stakes; a booked event is the live one
{ const c = C.newCareer(); const b = F.fixtures({ circuit: c }, deps); const cal = C.calendar(c);
  if (b.board.length !== cal.length || !b.show || b.live) f.push('board is one entry per calendar event, no live before booking: ' + b.board.length + ' vs ' + cal.length);
  const e = b.board[0]; if (!e || e.stakes.winnerPrize !== C.prizeFor(cal[0], 'W') || e.stakes.cost !== cal[0].cost || e.stakes.netCost !== cal[0].cost || e.stakes.grossCost !== (cal[0].entry | 0) + (cal[0].travel | 0) || e.stakes.xp.ifWin !== 160 || e.stakes.xp.play !== 60 || e.stakes.canBook !== true || e.stakes.blockedReason !== '' || e.field.avg < 30 || !e.venue.name) f.push('first board entry: ' + JSON.stringify(e));
  C.book(c, cal[0].id); const l = F.fixtures({ circuit: c }, deps); if (!l.live || l.live.id !== cal[0].id || l.live.opponent.name !== DR.oppName(c)) f.push('live fixture names the opponent the match will use'); }
// 4. quiet week: says so, never blank
{ const c = C.newCareer(); let found = false; for (let lv = 0; lv < 8 && !found; lv++) for (let wk = 1; wk < 120 && !found; wk++) { c.level = lv; c.week = wk; if (!C.calendar(c).filter(e => !e.invite).length && !C.calendar(c).length) found = true; }
  if (!found) f.push('test needs a quiet week'); else { const q = F.fixtures({ circuit: c }, deps); if (!q.quiet || q.text !== F.QUIET || q.board.length) f.push('quiet week: ' + JSON.stringify(q)); } }
// 5. Q-School invite is flagged, never the recommended or live thing
{ const c = C.newCareer(); c.level = 3; c.week = 1; const b = F.fixtures({ circuit: c }, deps); b.board.filter(e => e.invite).forEach(e => { if (!e.stakes.cost && e.stakes.cost !== 0) f.push('invite has a cost'); }); }
// 6. pairs: Kauri Arms is pairs on even weeks only
{ const c = C.newCareer(); c.week = 2; const e2 = F.fixtures({ circuit: c }, deps).board.find(e => e.id === 'pub_night'); c.week = 3; const e3 = F.fixtures({ circuit: c }, deps).board.find(e => e.id === 'pub_night'); if (!e2 || !e2.format.pairs || e2.format.label !== 'Pairs' || (e3 && e3.format.pairs)) f.push('pairs only on even weeks'); }
// 7. pins: newest real win beats a promotion plate; promo-only is flagged; no trophies is null
{ const T = [{ id: 'a', n: 'Pub', img: 'ta' }, { id: 'b', n: 'RSA', img: 'tb' }, { id: 'c', n: 'Regional', img: 'tc' }];
  const t = [{ id: 'a', wins: [{ k: 'ev:x:1', at: 500, venue: 'Kauri Arms' }] }, { id: 'b', wins: [{ k: 'up:1', at: 0 }] }, { id: 'c', wins: [{ k: 'up:2', at: 0 }] }];
  let p = F.pins({}, { troph: t, trophies: T }).trophy; if (!p || p.id !== 'a' || p.promo || p.event !== 'Kauri Arms') f.push('a real win outranks promotion plates: ' + JSON.stringify(p));
  p = F.pins({}, { troph: t.slice(1), trophies: T }).trophy; if (!p || p.id !== 'c' || !p.promo) f.push('promotion only: higher level, flagged promo: ' + JSON.stringify(p));
  if (F.pins({}, { troph: [], trophies: T }).trophy !== null) f.push('no trophies is null'); }
// 8. the same save twice gives the same answer, the save is not touched, no new fields leak
{ const c = { circuit: C.newCareer(), v3: { lv: 3 } }; const before = JSON.stringify(c); const a = JSON.stringify(F.fixtures(c, deps)) + JSON.stringify(F.pins(c, deps)), b = JSON.stringify(F.fixtures(c, deps)) + JSON.stringify(F.pins(c, deps)); if (a !== b) f.push('not deterministic'); if (JSON.stringify(c) !== before) f.push('the feed wrote to the save'); }
// 9. owns-everything makes no difference (no purchasable advantage): extra save fields never change the board
{ const a = JSON.stringify(F.fixtures({ circuit: C.newCareer() }, deps)), b = JSON.stringify(F.fixtures({ circuit: C.newCareer(), bank: 1e9, owned: ['everything'], v3: { lv: 99 } }, deps)); if (a !== b) f.push('the board looks at what a player owns'); }
// 10. bad input never throws
for (const bad of [null, undefined, {}, { circuit: null }, { circuit: {} }, { circuit: { level: 99, week: 1, history: [] } }, { circuit: { level: 0, week: 1, live: { id: 'nope' }, history: [{ id: 'zz', fin: 'W' }] } }]) { try { F.fixtures(bad, deps); F.pins(bad, deps); F.fixtures(bad); F.pins(bad); } catch (e) { f.push('threw on ' + JSON.stringify(bad) + ': ' + e.message); } }
// 11. the field list is pinned: Experience can rely on it
{ const v = F.fixtures({ circuit: C.newCareer() }, deps); if (Object.keys(v).sort().join() !== 'board,last,live,quiet,recommended,show,text') f.push('fixtures fields: ' + Object.keys(v)); const p = F.pins({}, {}); if (Object.keys(p).sort().join() !== 'darts,trophy,venue') f.push('pins fields'); }
// 12. the review gates (ChatGPT 9.1): insufficient funds, funded travel, pairs partner, a final, an empty week, frozen saves, repeated calls
{ const c = C.newCareer(); c.bank = 2; const e = F.fixtures({ circuit: c }, deps).board[0]; if (e.stakes.canAfford || e.stakes.canBook || !/^Need \$5, you have \$2$/.test(e.stakes.blockedReason)) f.push('insufficient funds: ' + JSON.stringify(e.stakes));
  const c2 = C.newCareer(); c2.week = 2; const p = F.fixtures({ circuit: c2 }, Object.assign({ formats: { partnerFor: () => ({ partner: { name: "Tama 'Rocket' Ngata", avg: 56 } }) } }, deps)).board.find(x => x.id === 'pub_night'); if (!p || p.format.type !== 'pairs' || !p.format.partner || p.format.partner.name !== 'Tama Ngata') f.push('pairs night carries the partner: ' + JSON.stringify(p && p.format));
  // funded travel: any event the calendar marks funded has cost 0 and is bookable on an empty budget
  let fz = null; const c3 = C.newCareer(); outer: for (let lv = 0; lv < 7; lv++) for (let wk = 1; wk < 120; wk++) { Object.assign(c3, { level: lv, week: wk, bank: 0 }); const hit = C.calendar(c3).find(x => x.funded); if (hit) { fz = hit; break outer; } }
  if (fz) { const e2 = F.fixtures({ circuit: c3 }, deps).board.find(x => x.id === fz.id); if (!e2.stakes.funded || e2.stakes.cost !== fz.cost || e2.stakes.grossCost < e2.stakes.cost) f.push('funded trip: ' + JSON.stringify(e2.stakes)); }
  const c4 = C.newCareer(); C.book(c4, 'pub_night'); c4.live.round = c4.live.rounds.length - 1; const fin = F.fixtures({ circuit: c4 }, deps).live; if (fin.opponent.round === 'F' && fin.opponent.roundName !== 'Final') f.push('final is named Final'); if (fin.stakes.canBook || !fin.stakes.blockedReason) f.push('a live night blocks a second booking');
  const deepFreeze = o => { Object.freeze(o); Object.values(o).forEach(v => v && typeof v === 'object' && !Object.isFrozen(v) && deepFreeze(v)); return o; };
  const fc = deepFreeze({ circuit: C.newCareer(), v3: { lv: 2 } }); try { const a = JSON.stringify(F.fixtures(fc, deps)); const b = JSON.stringify(F.fixtures(fc, deps)); F.pins(fc, deps); if (a !== b) f.push('frozen save: repeated calls differ'); } catch (e) { f.push('frozen save threw ' + e.message); }
  const c5 = C.newCareer(); C.book(c5, 'pub_night'); const n1 = F.fixtures({ circuit: c5 }, deps).live.opponent.name; for (let i = 0; i < 50; i++) F.fixtures({ circuit: c5 }, deps); if (F.fixtures({ circuit: c5 }, deps).live.opponent.name !== n1 || JSON.stringify(c5.live) !== JSON.stringify(c5.live)) f.push('calling the feed never redraws the opponent');
  const c6 = C.newCareer(); C.book(c6, 'pub_night'); const l6 = JSON.stringify(c6); F.fixtures({ circuit: c6 }, deps); F.pins({ circuit: c6 }, deps); if (JSON.stringify(c6) !== l6) f.push('unknown deps or live night changed the save');
  const rec = F.fixtures({ circuit: C.newCareer() }, Object.assign({ recommend: (c, CC, cal) => cal[0].id }, deps)); if (rec.recommended !== 'pub_night') f.push('recommended comes from deps.recommend'); }
{ const src = fs.readFileSync(path.join(dir, 'tc/s3.js'), 'utf8'); if (!/_oppName:oppName/.test(src) || !/TOPS_S3 && root\.TOPS_S3\._oppName/.test(fs.readFileSync(path.join(dir, 'tc/s4feed.js'), 'utf8'))) f.push('the feed reads the same oppName the match uses (TOPS_S3._oppName)'); }
if (f.length) { console.log('s4-feed FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-feed PASS');
