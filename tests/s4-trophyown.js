// Trophy ownership sheet (backlog 44): tc/s4trophyown.js. Pure node, no browser, no network. usage: node tests/s4-trophyown.js [dir]
//  P  model from a save shaped like the game's: win keys (ev:id:wN, ev:id:<iso date>, up:N), joined to the Circuit history for week, prize, points; opponent / score / average / high out only
//     when the save holds them; an event name sitting in the score field is never shown as a score; newest first; duplicates by key dropped; junk never throws; inputs are not mutated
//  H  sheet html: escapes hostile text (no element, no handler), names the dialog parts, empty state names the level, long names and 30 wins are capped
//  K  kill switch in a stub page: ?trophy=0 installs nothing (no global, wire untouched, no listener), default and ?trophy=1 install once, a second copy adds nothing, sticky for the tab only
//  S  source: no write path (localStorage set, persist, fetch, XHR, supabase, cookie, timers), the only sessionStorage write is the flag
const path = require('path'), fs = require('fs'), vm = require('vm'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const file = path.join(dir, 'tc/s4trophyown.js'), src = fs.readFileSync(file, 'utf8'), X = require(file); const f = [];
const deep = o => { if (o && typeof o === 'object') { Object.values(o).forEach(deep); Object.freeze(o); } return o; };
const T0 = { id: 'club_night', n: 'Kauri Arms Pub League', img: 'tr_club_night' };
const H = [{ week: 1, id: 'pub_night', n: 'Pub Night', level: 0, fin: 'W', prize: 60, pts: 10 }, { week: 2, id: 'pub_night', n: 'Pub Night', level: 0, fin: 'F', prize: 20, pts: 4 }, { week: 5, id: 'club_night', n: 'Club Night', level: 0, fin: 'W', prize: 90, pts: 12, date: '2026-12-05T01:00:00.000Z' }];

// ---- P
{
  const st = { troph: [{ id: 'club_night', tier: 0, wins: [
    { at: 1700000000000, opp: 'Deano', score: '3–1', avg: 61.24, co: 84.4, k: 'ev:pub_night:w1' },
    { at: 1700900000000, opp: '', score: 'Club Night', venue: 'Club Night', k: 'ev:club_night:2026-12-05T01:00:00.000Z' },
    { at: 0, opp: '', score: 'Moved up from level 1', venue: 'Moved up from level 1', k: 'up:0' },
    { at: 1700900000000, opp: '', score: 'Club Night', k: 'ev:club_night:2026-12-05T01:00:00.000Z' }] }] };
  const frozen = deep(JSON.parse(JSON.stringify(st))), fh = deep(JSON.parse(JSON.stringify(H)));
  let m; try { m = X.trophyModel(frozen, T0, 0, fh); } catch (e) { f.push('P threw on frozen input ' + e.message); }
  if (!m || m.count !== 3 || !m.owned) f.push('P count (a repeated key is one win) ' + (m && m.count));
  else {
    const [a, b, c] = m.wins;
    if (a.k !== 'ev:club_night:2026-12-05T01:00:00.000Z' || a.week !== 5 || a.prize !== 90 || a.pts !== 12 || a.name !== 'Club Night' || a.score !== '' || a.opp !== '') f.push('P date-keyed win joins its history row ' + JSON.stringify(a));
    if (b.k !== 'ev:pub_night:w1' || b.week !== 1 || b.opp !== 'Deano' || b.score !== '3–1' || b.avg !== 61.24 || b.co !== 84 || b.prize !== 60 || b.name !== 'Pub Night') f.push('P live win keeps what the save holds ' + JSON.stringify(b));
    if (!c.up || c.upFrom !== 1 || c.prize !== 0 || c.at !== 0) f.push('P promotion plate last ' + JSON.stringify(c));
    if (m.prize !== 150) f.push('P prize total ' + m.prize);
    const fa = X.facts(b).map(x => x.k).join(','); if (fa !== 'opp,score,avg,co,prize,pts') f.push('P facts order ' + fa);
    if (X.facts(a).map(x => x.k).join(',') !== 'prize,pts') f.push('P a backfilled win shows only prize and points');
  }
  // a wrong-finish history row (runner-up) is never joined to a win
  const r = X.winModel({ k: 'ev:pub_night:w2', at: 5 }, H); if (r.prize || r.week !== 2 || r.hasCircuit) f.push('P a runner-up row must not pay a win ' + JSON.stringify(r));
  // an event name in the score field is not a score; a real score is
  if (X.winModel({ score: 'Pub Night', k: 'ev:a:w1' }, []).score) f.push('P event name drawn as a score');
  for (const s of ['12-9', '3–1', '10 - 8']) if (!X.winModel({ score: s }, []).score) f.push('P real score dropped ' + s);
  if (X.winModel({ score: '12-9-3' }, []).score) f.push('P junk score kept');
  // junk
  for (const bad of [null, undefined, {}, { troph: null }, { troph: [null, 5, { id: 'club_night', wins: 'x' }] }, { troph: [{ id: 'club_night', wins: [null, 7, { at: 'x', avg: 'y', k: 4 }] }] }]) { try { const q = X.trophyModel(bad, T0, 0, null); if (!q || q.count > 1) f.push('P junk save gave ' + JSON.stringify(q)); } catch (e) { f.push('P threw on junk ' + e.message); } }
  if (X.trophyModel({}, null, 0, []) !== null) f.push('P no trophy gives null');
  const none = X.trophyModel({ troph: [] }, T0, 0, []); if (!none || none.owned || none.count !== 0) f.push('P unowned');
  if (X.parseKey('ev:a:b:c').stamp !== 'b:c' || X.parseKey('up:3').up !== 3 || X.parseKey('x') !== null || X.parseKey('up:z') !== null) f.push('P parseKey');
}
// ---- H
{
  const bad = '<img src=x onerror=alert(1)>"\'&';
  const st = { troph: [{ id: 'club_night', wins: [{ at: 1700000000000, opp: bad, score: '3-1', avg: 50, k: 'ev:x:w1', venue: bad }] }] };
  const h = X.sheetHtml(X.trophyModel(st, Object.assign({}, T0, { n: bad }), 0, [{ id: 'x', week: 1, n: bad, fin: 'W', prize: 5 }]));
  if (/<img|onerror=alert|<script/i.test(h.replace(/&lt;img[^&]*/g, ''))) f.push('H hostile text not escaped');
  if (!/role="img"/.test(h) || !/trw-x" aria-label="Close trophy details"/.test(h) || !/trw-done/.test(h) || !/id="trwH"/.test(h)) f.push('H dialog parts missing');
  const e = X.sheetHtml(X.trophyModel({ troph: [] }, T0, 0, [])); if (!/Not won yet/.test(e) || !/Win an event at this level|Win an event at /.test(e) || /Latest win|Earlier wins/.test(e)) f.push('H empty state');
  const many = { troph: [{ id: 'club_night', wins: Array.from({ length: 30 }, (_, i) => ({ at: 1700000000000 + i * 1000, k: 'ev:pub_night:w' + (i + 1), opp: 'Opp ' + i })) }] };
  const mh = X.sheetHtml(X.trophyModel(many, T0, 0, [])); if ((mh.match(/<li>/g) || []).length !== 8 || !/Latest 8 of 29/.test(mh) || /NaN|undefined|null|\[object/.test(mh)) f.push('H cap or junk text ' + (mh.match(/<li>/g) || []).length);
  const ln = X.sheetHtml(X.trophyModel({ troph: [{ id: 'club_night', wins: [{ at: 1, k: 'ev:x:w1', venue: 'W'.repeat(200) }] }] }, Object.assign({}, T0, { n: 'N'.repeat(200) }), 0, [])); if (!/N{200}/.test(ln)) f.push('H long name cut in the data (css wraps it)');
  if (/—/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''))) f.push('H em dash in player text');
}
// ---- K
{
  const run = (url, store) => { const ls = {}; const calls = { add: 0 }; const ss = Object.assign({}, store || {});
    const win = { location: { search: url }, sessionStorage: { getItem: k => (k in ss ? ss[k] : null), setItem: (k, v) => { ss[k] = String(v); } }, localStorage: { setItem() { ls.w = 1; }, getItem() { return null; } }, TOPS_S3UI: { wire() { return 7; } } };
    win.URLSearchParams = URLSearchParams; win.document = { addEventListener() { calls.add++; }, getElementById() { return null; }, querySelector() { return null; }, head: {} }; win.window = win;
    const w0 = win.TOPS_S3UI.wire; vm.runInNewContext(src, win, { filename: 'trophyown' }); return { win, ss, ls, calls, w0 }; };
  const off = run('?trophy=0'); if (off.win.TOPS_TROPHY || off.win.TOPS_S3UI.wire !== off.w0 || off.calls.add) f.push('K flag off installs something');
  if (off.ss.tops_trophy !== '0' || off.ls.w) f.push('K off is sticky in sessionStorage only');
  const sticky = run('', { tops_trophy: '0' }); if (sticky.win.TOPS_TROPHY) f.push('K sticky off');
  const dflt = run(''); if (!dflt.win.TOPS_TROPHY || dflt.win.TOPS_S3UI.wire === dflt.w0 || dflt.calls.add !== 2 || dflt.win.TOPS_S3UI.wire() !== 7) f.push('K default on: global, wire wrapped, two listeners, result passed through');
  const back = run('?trophy=1', { tops_trophy: '0' }); if (!back.win.TOPS_TROPHY) f.push('K ?trophy=1 turns it back on');
  const noUI = (() => { const w = { URLSearchParams, location: { search: '' }, sessionStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {} } }; w.window = w; vm.runInNewContext(src, w); return w; })(); if (noUI.TOPS_TROPHY) f.push('K no UI: nothing installed');
  const twice = run(''); const before = twice.win.TOPS_S3UI.wire; vm.runInNewContext(src, twice.win); if (twice.win.TOPS_S3UI.wire !== before) f.push('K a second copy wrapped wire again');
}
// ---- S
{
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  [[/localStorage/, 'localStorage'], [/persist\s*\(/, 'persist('], [/fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/, 'network'], [/supabase/i, 'supabase'], [/document\.cookie/, 'cookie'], [/setTimeout|setInterval|requestAnimationFrame/, 'timer']].forEach(([re, n]) => { if (re.test(code)) f.push('S source has ' + n); });
  const ss = code.match(/sessionStorage\.setItem\([^)]*\)/g) || []; if (ss.length !== 1 || !/setItem\(KEY, q\)/.test(ss[0])) f.push('S sessionStorage writes ' + ss.join(' | '));
  if (/\.innerHTML\s*=\s*(?!d\.innerHTML)/.test(code.replace(/d\.innerHTML = sheetHtml\(m\)/, ''))) f.push('S an innerHTML assignment other than the escaped sheet');
  if (/save\.|\.troph\s*(=|\.push)|\.wins\s*\.push|career\(\)\.\w+\s*=/.test(code)) f.push('S writes to the save');
}
if (f.length) { console.log('FAIL (' + f.length + ')\n' + f.join('\n')); process.exit(1); } console.log('s4-trophyown ok');
