// S4 living circuit, Career's data and rules (tc/living.js; Experience handoff wip/s4/living-circuit/HANDOFF.md). Node, no browser.
//   1 RIVALS at their thresholds: Nemesis (4+ meetings, they lead by 2+), Banker (4+, you 80%+), Shadow (4+ events in a row); at most one
//     of each, one kind per opponent; pairs and killer nights don't count; a rivalry ends after its rule is false for 6 meetings (Shadow:
//     4 events apart), not before; sledges rotate with no repeat inside 5 meetings.
//   2 DRAWS ARE NEVER TOUCHED: the Circuit's calendar, booking and opponents are identical with a full living-circuit history and without.
//   3 THE BACK PAGE: a seeded week gives the expected lead (your final) and story order (semi, upset); every number in every headline,
//     standfirst, body line and ticker line is a number from the match log; form top 3 with arrows; 4-8 ticker lines; the same week
//     always prints the same edition; 8 editions kept; a week with no match prints nothing; the quote is always a local, never the story's opponent.
//   4 HALL OF FAME: mates from the shared rows + your save; records with holder and season (ties to the earlier season); frames
//     (gold world champion, silver record or Worlds final, bronze finished, live your current season); a field nobody has stays empty.
//   5 FIRST NIGHT BACK: the Season 3 summary from the save (level, titles, best leg, 180s, furthest at the Worlds); shown once per account.
// usage: node tests/s4-living.js [dir]
const path = require('path'); const fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const load = file => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, file), 'utf8'))(m, m.exports); return m.exports; };
let out3; const L = load('tc/living.js'), C = load('tc/circuit.js'); C.setS4(true);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let W = 1; const k = () => ({ mlog: [] });
const M = (kk, opp, won, o) => { const l = L.logMatch(kk, Object.assign({ wk: W, ev: 'pub_night', evn: 'Kauri Arms league night', lvl: 0, rd: 'QF', opp, oa: 50, ma: 50, lg: won ? [2, 1] : [1, 2], won }, o || {})); W++; return l; };
const R = kk => (kk.rivals = L.updateRivals(kk.rivals, kk.mlog));

// ---- 1 rivals ----
{ W = 1; const a = k(); [0, 0, 0].forEach(w => { M(a, 'Big Mal', w); R(a); }); if (a.rivals.nemesis) f.push('1 nemesis needs 4 meetings (3 losses is not one)');
  M(a, 'Big Mal', 0); R(a); if (!a.rivals.nemesis || a.rivals.nemesis.oppId !== 'Big Mal' || !eq(a.rivals.nemesis.h2h, { w: 0, l: 4 })) f.push('1 4 losses from 4: nemesis ' + JSON.stringify(a.rivals.nemesis));
  W = 1; const b = k(); [1, 0, 0, 0].forEach(w => { M(b, 'Shazza', w); R(b); }); if (!b.rivals.nemesis) f.push('1 1-3 from 4 (they lead by 2): nemesis');
  W = 1; const c = k(); [1, 0, 1, 0].forEach(w => { M(c, 'Shazza', w); R(c); }); if (c.rivals.nemesis || c.rivals.banker) f.push('1 2-2: no rivalry ' + JSON.stringify(c.rivals));
  W = 1; const d = k(); [1, 1, 1, 0].forEach(w => { M(d, 'Pete the Plumber', w); R(d); }); if (d.rivals.banker) f.push('1 3-1 (75%) is not a banker');
  M(d, 'Pete the Plumber', 1); R(d); if (!d.rivals.banker || d.rivals.banker.oppId !== 'Pete the Plumber') f.push('1 4-1 (80%): banker ' + JSON.stringify(d.rivals));
  // shadow: one meeting in each of 3 events in a row, then a 4th
  W = 1; const e = k(); ['A', 'B', 'C'].forEach(ev => { M(e, 'Dave Hurring', 1, { ev }); R(e); }); if (e.rivals.shadow) f.push('1 shadow needs 4 events in a row');
  M(e, 'Dave Hurring', 0, { ev: 'D' }); R(e); if (!e.rivals.shadow || e.rivals.shadow.oppId !== 'Dave Hurring') f.push('1 4 events in a row: shadow ' + JSON.stringify(e.rivals));
  ['E', 'F', 'G'].forEach(ev => { M(e, 'Big Mal', 1, { ev }); R(e); }); if (!e.rivals.shadow) f.push('1 a shadow survives 3 events apart');
  M(e, 'Big Mal', 1, { ev: 'H' }); R(e); if (e.rivals.shadow && e.rivals.shadow.oppId === 'Dave Hurring') f.push('1 a shadow ends after 4 events apart');
  // nemesis ends after 6 meetings with the rule false (not 5)
  W = 1; const g = k(); [0, 0, 0, 0].forEach(w => { M(g, 'Kev Marsh', w); R(g); }); [1, 1, 1, 1].forEach(w => { M(g, 'Kev Marsh', w); R(g); });   // 4-4: the rule is false from meeting 6 (2-4 still leads by 2; 3-4 no)
  const miss = []; for (let i = 0; i < 6; i++) { M(g, 'Kev Marsh', 1); R(g); miss.push(g.rivals.nemesis ? g.rivals.nemesis.miss : 'ended'); }
  if (!g.rivals || g.rivals.nemesis) f.push('1 nemesis ends after 6 false meetings ' + JSON.stringify(miss));
  if (miss.indexOf('ended') < 2) f.push('1 nemesis does not end early ' + JSON.stringify(miss));
  // one of each, one kind per opponent; pairs and killer don't count
  W = 1; const h = k(); [0, 0, 0, 0].forEach(w => { M(h, 'Big Mal', w); R(h); }); [0, 0, 0, 0, 0].forEach(w => { M(h, 'Shazza', w); R(h); });
  if (h.rivals.nemesis.oppId !== 'Big Mal' || (h.rivals.banker && h.rivals.banker.oppId === 'Big Mal')) f.push('1 one nemesis at a time (the first keeps it), one kind per opponent ' + JSON.stringify(h.rivals));
  W = 1; const p = k(); [0, 0, 0, 0, 0].forEach(w => { M(p, 'Tama & Kev', w, { fmt: 'pairs' }); M(p, 'Killer night', w, { fmt: 'killer' }); R(p); }); if (p.rivals.nemesis || p.rivals.shadow) f.push('1 pairs and killer nights make no rivals ' + JSON.stringify(p.rivals));
  // sledges: never the same line inside 5 meetings
  W = 1; const s = k(); const lines = []; for (let i = 0; i < 14; i++) { M(s, 'Big Mal', 0); R(s); if (s.rivals.nemesis) lines.push(L.sledgeFor(s.rivals.nemesis, s.mlog)); }
  for (let i = 0; i < lines.length; i++) for (let j = Math.max(0, i - 4); j < i; j++) if (lines[i].key === lines[j].key && lines[i].text === lines[j].text) f.push('1 a sledge repeated inside 5 meetings: ' + lines[i].text); }

// ---- 2 draws untouched ----
{ const base = { week: 3, bank: 400, level: 1, pts: { pub: 80 }, res: { pub: [50, 30] } }; const a = C.newCareer(JSON.parse(JSON.stringify(base))), b = C.newCareer(JSON.parse(JSON.stringify(base)));
  W = 1; for (let i = 0; i < 30; i++) M(b, ['Big Mal', 'Shazza', 'Tama Rewiri'][i % 3], i % 4 === 0); b.rivals = L.updateRivals(null, b.mlog); L.pushEdition(b, L.buildEdition(b, 2, { name: 'Hayden' }));
  const cal = x => C.calendar(x).map(e => [e.id, e.cost, e.week].join()); if (!eq(cal(a), cal(b))) f.push('2 calendar differs with the living circuit on');
  const id = C.calendar(a)[0].id; C.book(a, id); C.book(b, id); const o = x => { const r = []; for (let i = 0; i < 6 && x.live; i++) { r.push(JSON.stringify(C.nextOpp(x))); C.result(x, true); } return r; };
  if (!eq(o(a), o(b))) f.push('2 opponents / draw differ with the living circuit on'); }

// ---- 3 the Back Page ----
{ W = 1; const g = k(); const name = 'Hayden';
  // earlier weeks: a 21-dart best leg, a 64 checkout best
  [['Big Mal', 1, { bl: 21, hc: 64, ma: 49.5, oa: 47.2 }], ['Shazza', 0, { ma: 46.1, oa: 52.3 }], ['Big Mal', 0, { ma: 50.2, oa: 51.0 }], ['Big Mal', 0, { ma: 48.0, oa: 50.4 }], ['Big Mal', 1, { ma: 52.4, oa: 49.9, bl: 24 }]].forEach(([o, w, x]) => M(g, o, w, x));
  const wk = W; const Wk = o => Object.assign({ wk, ev: 'kauri_cup', evn: 'The Kauri Cup' }, o);
  const qf = L.logMatch(g, Wk({ rd: 'QF', opp: 'Shazza', won: 1, lg: [3, 2], ma: 50.0, oa: 60.5, hc: 40, co: 40 }));
  const sf = L.logMatch(g, Wk({ rd: 'SF', opp: 'Dave Hurring', won: 1, lg: [3, 0], ma: 58.3, oa: 49.0, bl: 15, hc: 81, co: 32, t180: 1 }));
  const fi = L.logMatch(g, Wk({ rd: 'F', opp: 'Big Mal', won: 0, lg: [1, 3], ma: 52.0, oa: 51.1, hc: 56, fin: 'F' }));
  g.rivals = L.updateRivals(null, g.mlog);
  const ed = L.buildEdition(g, wk, { name, next: 'Kauri Arms league night · Thu' }), ed2 = L.buildEdition(g, wk, { name, next: 'Kauri Arms league night · Thu' });
  if (!ed || !ed.lead || ed.lead.src.rd !== 'F' || !/Big Mal/.test(ed.lead.headline + ed.lead.standfirst)) f.push('3 the lead is your final ' + JSON.stringify(ed && ed.lead));
  const order = ed ? ed.stories.map(s => s.sub + ':' + s.src.rd) : []; if (!eq(order, ['semi:SF', 'upset:QF'])) f.push('3 story order: semi, then the upset ' + JSON.stringify(order));
  if (!eq(ed, ed2)) f.push('3 the same week prints the same edition');
  // every number in the copy comes from the log (the story's own line, its rival head-to-head, your previous best)
  const nums = t => (String(t).match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const allowedFor = (st) => { const l = g.mlog.find(x => x.wk === st.src.wk && x.ev === st.src.ev && x.rd === st.src.rd); const A = new Set([...l.lg, l.ma, l.oa, l.co, l.hc, l.bl, l.t180, 180].filter(x => x != null));
    const r = g.rivals && ['nemesis', 'banker', 'shadow'].map(z => g.rivals[z]).find(z => z && z.oppId === l.opp); if (r) [r.h2h.w, r.h2h.l, r.h2h.w + r.h2h.l].forEach(x => A.add(x));
    g.mlog.filter(x => x.wk < l.wk).forEach(x => { [x.bl, x.hc, x.t180, x.ma].forEach(v => v != null && A.add(v)); }); return A; };
  [ed.lead].concat(ed.stories).forEach(st => { const A = allowedFor(st); [st.headline, st.standfirst].concat(st.body).forEach(t => nums(t).forEach(n => { if (!A.has(n)) f.push(`3 a number not in the log: ${n} in "${t}"`); }));
    if (st.quote.who.split(/[ ,]/)[0] === String(st.players[1]).split(' ')[0] || !/Jonno|Shazza|Mack|regular/.test(st.quote.who)) f.push('3 the story\'s opponent (or someone outside the locals) was quoted: ' + st.quote.who + ' / ' + st.players[1]); });
  const logNums = new Set(); g.mlog.forEach(l => [...l.lg, l.ma, l.oa, l.co, l.hc, l.bl, l.t180].forEach(v => v != null && logNums.add(v)));
  const wins = g.mlog.filter(l => l.won).length; [wins, g.mlog.length].forEach(x => logNums.add(x)); if (g.rivals) ['nemesis', 'banker', 'shadow'].forEach(z => { const r = g.rivals[z]; if (r) { logNums.add(r.h2h.w); logNums.add(r.h2h.l); } });
  ed.ticker.forEach(t => nums(t.replace(/^Next up:.*$/, '')).forEach(n => { if (!logNums.has(n)) f.push(`3 ticker number not in the log: ${n} in "${t}"`); }));
  if (ed.ticker.length < 4 || ed.ticker.length > 8 || !/^Next up:/.test(ed.ticker[0])) f.push('3 ticker: 4-8 lines, next fixture first ' + JSON.stringify(ed.ticker));
  // form: the top 3 by the average of their last 5 matches (3+ matches qualify first)
  const top = ed.form.map(x => x.name); if (ed.form.length !== 3 || !eq(top, ['Hayden', 'Big Mal', 'Shazza']) || ed.form.some(x => !/^(new|up|down|same)$/.test(x.move))) f.push('3 form top 3 ' + JSON.stringify(ed.form));
  const ed3 = L.buildEdition(g, wk, { name, prev: { form: [{ name: 'Hayden' }, { name: 'Shazza' }, { name: 'Big Mal' }] } }); const mv = Object.fromEntries(ed3.form.map(x => [x.name, x.move])); if (mv['Big Mal'] !== 'up' || mv.Hayden !== 'same' || mv.Shazza !== 'down') f.push('3 form arrows against last edition ' + JSON.stringify(ed3.form));
  if (L.buildEdition(g, 999, { name })) f.push('3 a week with no match prints no edition');
  const kk = { mlog: g.mlog }; for (let w = 1; w <= wk; w++) { const e = L.buildEdition(kk, w, { name }); if (e) L.pushEdition(kk, e); } for (let w = 1; w <= 5; w++) L.pushEdition(kk, Object.assign({}, ed, { week: 100 + w }));
  if (kk.gazette.length !== 8 || kk.gazette[7].week !== 105) f.push('3 the last 8 editions are kept ' + kk.gazette.map(e => e.week));
  out3 = ed; }

// ---- 4 Hall of Fame ----
{ const rows = [{ who: 'Lee McKenzie', season: 1, tier: 3, title: null, best_leg: 17, matches: 40 }, { who: 'Phillip Callard', season: 1, tier: 2, best_leg: 17, matches: 30 },
    { who: 'Phillip Callard', season: 2, tier: 4, title: 'Trans-Tasman', best_leg: 14, matches: 50 }, { who: 'Ghost', season: 2, tier: 1, best_leg: 9, matches: 0 }, { who: 'Hayden', season: 2, tier: 5, best_leg: 16, matches: 60 }];
  const H = L.hallOfFame(rows, { name: 'Hayden', current: 4, seasons: [{ s: 3, level: 6, titles: 5, bestLeg: 12, n180: 40, hiCheckout: 161, worldsFurthest: 'W' }, { s: 4, level: 0, titles: 0, n180: 2 }] });
  const by = Object.fromEntries(H.mates.map(m => [m.name, m])); const rec = Object.fromEntries(H.records.map(r => [r.key, r]));
  if (by.Ghost) f.push('4 a mate with no matches is not on the wall');
  if (!rec.bestLeg || rec.bestLeg.holder !== 'Hayden' || rec.bestLeg.season !== 3 || rec.bestLeg.value !== '12 darts') f.push('4 best leg record ' + JSON.stringify(rec.bestLeg));
  if (!rec.worlds || rec.worlds.value !== 'Winner' || !rec.hiCheckout || rec.hiCheckout.value !== 161) f.push('4 Worlds and checkout records ' + JSON.stringify(H.records));
  if (by.Hayden.frame !== 'live' || by.Hayden.earned !== 'gold') f.push('4 your frame: live this season, gold earned (world champion) ' + JSON.stringify([by.Hayden.frame, by.Hayden.earned]));
  if (by['Phillip Callard'].earned !== 'bronze' || by['Lee McKenzie'].earned !== 'bronze') f.push('4 finished careers are bronze ' + JSON.stringify(H.mates.map(m => [m.name, m.earned])));
  const tie = L.hallOfFame([{ who: 'A', season: 2, best_leg: 15, matches: 1 }, { who: 'B', season: 1, best_leg: 15, matches: 1 }], {}); if (tie.records[0].holder !== 'B' || tie.mates.find(m => m.name === 'B').earned !== 'silver') f.push('4 a tie goes to the earlier season; a record holder is silver ' + JSON.stringify(tie));
  const none = L.hallOfFame([{ who: 'A', season: 1, best_leg: 20, matches: 3 }], {}); if (none.records.some(r => r.key !== 'bestLeg') || !eq(none.missing, ['titles', 'hiCheckout', 'worlds', 'n180'])) f.push('4 no data, no record ' + JSON.stringify(none)); }

// ---- 5 first night back ----
{ const c = { circuit: { level: 4, history: [{ id: 'worlds', fin: 'L64' }, { id: 'pub_night', fin: 'W' }, { id: 'worlds', fin: 'QF' }], titles: [{ ev: 'kauri_cup', finish: 'W', season: 3 }, { ev: 'x', finish: 'F', season: 3 }, { ev: 'y', finish: 'W', season: 3 }] }, best: { leg: 13 }, t180: 27 };
  const s = L.s3Summary(c, 'Hayden'); if (!s || s.level !== 4 || s.levelName !== 'Trans-Tasman' || s.titles !== 2 || s.bestLeg !== 13 || s.n180 !== 27 || s.worldsFurthest !== 'QF') f.push('5 Season 3 summary ' + JSON.stringify(s));
  const none = L.s3Summary({ circuit: { level: 0, history: [] }, best: { leg: 99 } }); if (none.bestLeg !== null || none.worldsFurthest !== null) f.push('5 no best leg / no Worlds shows as none ' + JSON.stringify(none));
  const sv = { career: c }; if (!L.firstNight(sv).show) f.push('5 a Season 3 player sees the first night back'); L.markFirstNight(sv); if (L.firstNight(sv).show || !sv.s4.firstNightSeen) f.push('5 shown once per account');
  if (L.firstNight({ career: { circuit: { history: [] } } }).show) f.push('5 a brand-new player (no Season 3) does not get the welcome-back card'); }

// pairs: the story names both pairs ("Hayden and Tama", "Big Mal and Dave"), never a half-name
{ const g = { mlog: [] }; L.logMatch(g, { wk: 1, ev: 'wc_pairs', evn: 'World Cup of Darts', rd: 'F', opp: 'Big Mal & Dave Hurring', mate: 'Tama Rewiri', won: 1, lg: [4, 2], ma: 60.1, oa: 55.0, fmt: 'pairs' });
  const e = L.buildEdition(g, 1, { name: 'Hayden' }); const t = e.lead.headline + ' ' + e.lead.standfirst + ' ' + e.lead.body.join(' ');
  if (!/Hayden and Tama/.test(t) || !/Big Mal and Davo|Big Mal & Dave Hurring/.test(t) || /\bBig (?!Mal)/.test(t)) f.push('3 pairs copy names both pairs ' + t); }
// killer: its own story (no final framing, no score against a pretend opponent); a repeated log of the same match is dropped
{ const g = { mlog: [] }; L.logMatch(g, { wk: 1, ev: 'pub_killer', evn: 'Killer night at the Kauri Arms', rd: 'F', opp: 'Killer night', won: 1, lg: [1, 0], fmt: 'killer', mid: 'm1' });
  const again = L.logMatch(g, { wk: 1, ev: 'pub_killer', evn: 'Killer night at the Kauri Arms', rd: 'F', opp: 'Killer night', won: 1, lg: [1, 0], fmt: 'killer', mid: 'm1' });
  const e = L.buildEdition(g, 1, { name: 'Hayden' }); if (e.lead.sub !== 'killer' || /beat Killer night|1–0/.test(e.lead.standfirst + e.lead.body.join(' '))) f.push('3 killer reads as killer ' + JSON.stringify(e.lead));
  if (again !== null || g.mlog.length !== 1 || e.id !== 's4w1') f.push('3 a repeated callback logs once; editions have a stable id ' + JSON.stringify({ n: g.mlog.length, id: e.id })); }
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: rivals at their thresholds (nemesis 4/+2, banker 4/80%, shadow 4 events; ends after 6 false meetings / 4 events apart; one of each, one per opponent; no pairs/killer; sledges never repeat inside 5); draws identical with the living circuit; the Back Page leads with your final, then the semi and the upset, every number from the log, form top 3 + arrows, 4-8 ticker lines, deterministic, 8 kept, no opponent quoted; Hall of Fame records, ties and frames; Season 3 summary; first night once');
if (typeof out3 !== 'undefined') console.log(JSON.stringify({ lead: out3.lead.headline + ' | ' + out3.lead.standfirst, stories: out3.stories.map(s => s.headline), ticker: out3.ticker, form: out3.form }));
process.exit(f.length ? 1 : 0);
