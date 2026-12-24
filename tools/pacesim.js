#!/usr/bin/env node
// tools/pacesim.js : TOPS career pacing sim (Q&D, for Career's S4 Slice 2: difficulty retune + kit stat-neutral).
// Drives a build's own tc/circuit.js in Node (no browser): calendar, booking, opponents (nextOpp), results, promotions, rest weeks,
// recovery entries. Matches are played as best-of-N legs of 501 between the player's average and the opponent's average.
//
// usage: node tools/pacesim.js [--build <repo dir>] [--careers 200] [--weeks 156] [--seed 1] [--qschool] [--json out.json]
//                              [--model <file.js>] [--players "name:avg0:cap:tau,..."]
//   --build    repo whose tc/circuit.js is used (default: this repo)
//   --model    optional module that overrides any of: playerAvg(profile, st) -> avg this match (st: {matches, level, week, c}),
//              oppAvg(o, c) -> the opponent's average (o = circuit nextOpp), winLeg(myAvg, oppAvg, iThrowFirst, rnd) -> true if I win
//              the leg, profiles (array). Slice 2 plugs its window retune / kit-neutral player model in here.
//   --players  profiles: average at career start, the average it grows to, and tau (matches to cover ~63% of the growth)
//   --qschool  take Q-School when it's offered (default: book like Play, which never auto-books it)
// Report, per profile: the week (median, p25-p75) and matches each level is reached; the win rate in the first 10 matches at a level
// ("entering") and the last 10 before leaving it upward ("leaving"), pooled over every career that played there; the Palace wait (weeks from arriving to the first Worlds match) and the
// longest run of weeks without a match; dead ends (broke with no recovery). Plus a calibration line: win rate at equal averages and
// at +/-5 and +/-10, and the Worlds round-by-round win rate for a player averaging exactly 100.
// Targets (Producer 29 Nov): about 50% entering a level, 65-70% leaving it, about 50% at the Worlds at a 100 average; no long dead gap
// before the Worlds (the 4.35 gap: Palace ~week 17, Worlds week 52).
'use strict';
const fs = require('fs'), path = require('path');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : (A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true); };
const ROOT = path.resolve(opt('build', path.resolve(__dirname, '..')));
const N = +opt('careers', 200), WEEKS = +opt('weeks', 156), SEED = +opt('seed', 1), QS = !!opt('qschool', false);
const load = src => { const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports); return m.exports; };
const E = load(fs.readFileSync(path.join(ROOT, 'tc/circuit.js'), 'utf8'));
const NAMES = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
let sd = 1; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

// ---- default models (override with --model) ----
const M = {
  profiles: [
    { name: 'beginner', avg0: 40, cap: 75, tau: 120 },
    { name: 'casual', avg0: 50, cap: 85, tau: 100 },
    { name: 'average', avg0: 60, cap: 95, tau: 90 },
    { name: 'good', avg0: 70, cap: 102, tau: 80 },
    { name: 'david', avg0: 80, cap: 110, tau: 60 },
  ],
  // the player's average for this match: a learning curve plus match-to-match form (sd 6)
  playerAvg: (p, st) => p.avg0 + (p.cap - p.avg0) * (1 - Math.exp(-st.matches / p.tau)) + 6 * gauss(),
  oppAvg: o => o.avg + 4 * gauss(),
  // one leg of 501: 3-dart visits ~ N(avg, 0.32 avg); in range a visit checks out with a chance that grows with the average
  winLeg: (a, b, first) => { const pf = x => Math.min(.62, Math.max(.04, .03 + (x - 30) * .0052)); let r = [501, 501], t = first ? 0 : 1; const av = [a, b];
    for (let v = 0; v < 400; v++) { const x = av[t], rem = r[t];
      if (rem <= 170 && rnd() < pf(x) * (rem <= 100 ? 1.25 : .45)) return t === 0;
      const s = Math.max(0, Math.min(180, Math.round(x + .32 * x * gauss()))); if (rem - s >= 2) r[t] = rem - s; t ^= 1; }
    return rnd() < .5; },
};
if (opt('model', null)) Object.assign(M, require(path.resolve(opt('model'))));
if (typeof opt('players', null) === 'string') M.profiles = opt('players').split(',').map(s => { const [name, a0, cap, tau] = s.split(':'); return { name, avg0: +a0, cap: +cap, tau: +tau }; });
const winMatchL = (a, b, legs) => { const need = Math.ceil(legs / 2); let w = 0, l = 0, first = rnd() < .5; while (w < need && l < need) { const me = M.winLeg(a, b, first, rnd); if (me) w++; else l++; first = !first; } return { won: w === need, w, l }; };
const GS = require('./groupsim.js'), grpStat = { n: 0, differ: 0 };
const winMatch = (a, b, legs) => { const need = Math.ceil(legs / 2); let w = 0, l = 0, first = rnd() < .5; while (w < need && l < need) { const me = M.winLeg(a, b, first, rnd); if (me) w++; else l++; first = !first; } return w === need; };

function career(p) {
  const c = E.newCareer({}); const st = { matches: 0, level: 0, week: c.week, c };
  const reach = { 0: { week: c.week, matches: 0 } }, byLevel = {}, gaps = []; let lastMatchW = c.week, dead = null, palaceAt = null, worldsAt = null, qsTaken = 0; const worlds = []; let wcur = null;
  const lvRec = l => (byLevel[l] = byLevel[l] || []);
  for (let guard = 0; guard < 20000 && c.week < WEEKS; guard++) {
    if (!c.live) {
      const cal = E.calendar(c); const qs = cal.find(e => e.id === 'qschool' && e.canAfford && (QS || e.funded));   /* S5: a paid Q-School place is always taken (the screens lead with it) */ let e = qs || (E.recommend ? cal.find(x => x.id === E.recommend(c, cal)) : cal.find(x => x.canAfford && !x.invite));
      if (!e) {
        if (cal.length) { const ro = E.recoveryOffer && E.recoveryOffer(c); if (ro) { const r = E.recoveryEntry(c, ro.id); if (r && r.ok) continue; } const a = E.advance(c); if (a && a.ok) continue; dead = 'broke at ' + NAMES[c.level] + ' w' + c.week; break; }
        const w0 = c.week, r = E.restWeek(c); if (c.week === w0) { if (r && r.ok === false && !/event/.test(r.why || '')) { dead = 'stuck at ' + NAMES[c.level] + ': ' + r.why; break; } c.week++; } continue; }
      if (e.id === 'qschool') qsTaken++; const b = E.book(c, e.id); if (!b.ok) { dead = 'book ' + e.id + ': ' + b.why; break; } }
    const o = E.nextOpp(c); if (!o) { dead = 'no opponent'; break; }
    st.level = c.level; st.week = c.week; const lv = c.level, ev = c.live && c.live.id;
    if (c.week - lastMatchW > 1) gaps.push({ from: lastMatchW, to: c.week, level: lv }); lastMatchW = c.week;
    if (ev === 'worlds' && worldsAt == null) worldsAt = c.week;
    if (ev === 'worlds' && (!wcur || wcur.done)) { wcur = { week: c.week, won: 0, done: false }; worlds.push(wcur); }
    const gO = GS.opp(E, c, o);   // an S4 group: your fixture's average, and the table (tools/groupsim.js) decides who goes through
    const mr = winMatchL(M.playerAvg(p, st), M.oppAvg(gO ? Object.assign({}, o, { avg: gO.avg }) : o, c), o.legs || 5), won = mr.won; st.matches++; lvRec(lv).push(won ? 1 : 0);
    if (gO) { GS.record(E, c, mr.w, mr.l, (a, b) => M.winLeg(M.oppAvg({ avg: a }, c), M.oppAvg({ avg: b }, c), rnd() < .5, rnd)); const G = c.live._hg; if (G && G.stat) { grpStat.n++; if (G.stat.through !== (G.stat.wins >= 2)) grpStat.differ++; } }
    const rr = E.result(c, won); if (ev === 'worlds') { if (won) wcur.won++; if (!c.live || (rr && rr.done)) wcur.done = true; }
    if (c.level !== lv && reach[c.level] == null) reach[c.level] = { week: c.week, matches: st.matches };
    if (c.level === 6 && palaceAt == null) palaceAt = c.week;
  }
  return { worlds, reach, byLevel, gaps, dead, palaceAt, worldsAt, qsTaken, matches: st.matches, endLevel: c.level };
}

const q = (a, f) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
const pct = (a, b) => b ? Math.round(100 * a / b) : null;
const out = { build: ROOT, careers: N, weeks: WEEKS, qschool: QS, calibration: {}, profiles: {} };
// calibration: equal / +-5 / +-10 averages, best of 5 and 9; the Worlds at a 100 average, round by round
sd = SEED; for (const [d, legs] of [[0, 5], [5, 5], [10, 5], [-5, 5], [-10, 5], [0, 9]]) { let w = 0; for (let i = 0; i < 4000; i++) if (winMatch(90 + d, 90, legs)) w++; out.calibration[`me ${d >= 0 ? '+' : ''}${d} bo${legs}`] = pct(w, 4000) + '%'; }
{ const e = E.eventOf('worlds'), L = 7; const rows = []; for (let r = 0; r < L; r++) { const oa = Math.round(E.LEVELS[6].avg + (e.field || 0) - 6 + 12 * (L <= 1 ? 1 : r / (L - 1))); let w = 0; for (let i = 0; i < 3000; i++) if (winMatch(100, M.oppAvg({ round: r, avg: oa, legs: E.LEVELS[6].legs }, null), E.LEVELS[6].legs)) w++; rows.push(`R${r + 1} v${oa}: ${pct(w, 3000)}%`); } out.calibration['Worlds at avg 100 (bo' + E.LEVELS[6].legs + ')'] = rows.join(', '); }
for (const p of M.profiles) {
  sd = SEED * 7919 + p.name.length; const runs = []; for (let i = 0; i < N; i++) runs.push(career(p));
  const lv = {}; lv[NAMES[0]] = { reached: N + '/' + N, week: '1', matches: 0 };
  for (let l = 1; l <= 6; l++) { const r = runs.filter(x => x.reach[l]); if (!r.length) { lv[NAMES[l]] = { reached: '0/' + N }; continue; }
    lv[NAMES[l]] = { reached: r.length + '/' + N, week: `${q(r.map(x => x.reach[l].week), .5)} (${q(r.map(x => x.reach[l].week), .25)}-${q(r.map(x => x.reach[l].week), .75)})`, matches: q(r.map(x => x.reach[l].matches), .5) }; }
  for (let l = 0; l <= 6; l++) { const ent = [], lea = []; runs.forEach(x => { const a = x.byLevel[l] || []; if (a.length >= 1) { ent.push(...a.slice(0, 10)); if (Object.keys(x.reach).map(Number).some(k => k > l)) lea.push(...a.slice(-10)); } });
    const o = lv[NAMES[l]] = lv[NAMES[l]] || {}; o.winEntering = ent.length ? pct(ent.reduce((s, v) => s + v, 0), ent.length) + '%' : null; o.winLeaving = lea.length ? pct(lea.reduce((s, v) => s + v, 0), lea.length) + '%' : null; }
  const wr = runs.flatMap(x => x.worlds); const wm = wr.reduce((s, w) => s + w.won, 0), wl = wr.filter(w => w.done && w.won < 7).length;
  const pal = runs.filter(x => x.palaceAt != null), waits = pal.filter(x => x.worldsAt != null).map(x => x.worldsAt - x.palaceAt);
  const longest = runs.map(x => x.gaps.reduce((m, g) => Math.max(m, g.to - g.from - 1), 0));
  out.profiles[p.name] = { model: p, levels: lv, worlds: wr.length ? `${wr.length} played, match win ${pct(wm, wm + wl)}%, median rounds won ${q(wr.map(w => w.won), .5)}` : null, palaceWaitWeeks: waits.length ? `${q(waits, .5)} (p75 ${q(waits, .75)}, max ${q(waits, 1)})` : null,
    longestIdleWeeks: `${q(longest, .5)} (p75 ${q(longest, .75)}, max ${q(longest, 1)})`, deadEnds: runs.filter(x => x.dead).length + '/' + N,
    deadWhy: [...new Set(runs.filter(x => x.dead).map(x => x.dead.replace(/ w\d+/, '')))].slice(0, 4), qschoolTaken: runs.reduce((s, x) => s + x.qsTaken, 0), endLevels: NAMES.map((n, i) => n + ' ' + runs.filter(x => x.endLevel === i).length).filter(s => !/ 0$/.test(s)).join(', ') };
}
if (opt('json', null)) fs.writeFileSync(opt('json'), JSON.stringify(out, null, 1));
console.log(`TOPS pacesim · ${ROOT} · ${N} careers x ${WEEKS} weeks per profile${QS ? ' · takes Q-School' : ''}`);
console.log('calibration: ' + Object.entries(out.calibration).map(([k, v]) => k + ' ' + v).join(' | '));
for (const [n, r] of Object.entries(out.profiles)) {
  console.log(`\n${n} (avg ${r.model.avg0} -> ${r.model.cap}, tau ${r.model.tau}) · Palace wait ${r.palaceWaitWeeks} · longest idle ${r.longestIdleWeeks} · dead ends ${r.deadEnds}${r.deadWhy.length ? ' [' + r.deadWhy.join('; ') + ']' : ''} · ended at: ${r.endLevels} · Q-School entries ${r.qschoolTaken}${r.worlds ? '\n  Worlds: ' + r.worlds : ''}`);
  for (const [l, o] of Object.entries(r.levels)) console.log(`  ${l.padEnd(13)} reached ${String(o.reached || '-').padEnd(8)} week ${String(o.week || '-').padEnd(16)} matches ${String(o.matches == null ? '-' : o.matches).padEnd(5)} win entering ${String(o.winEntering || '-').padEnd(5)} leaving ${o.winLeaving || '-'}`);
}
if (grpStat.n) console.log(`\ngroups (S4, the table as the page: tools/groupsim.js): ${grpStat.n} groups played, the table differs from "2 wins of 3" in ${grpStat.differ} (${Math.round(grpStat.differ / grpStat.n * 1000) / 10} %)`);
