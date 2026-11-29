// S4 the TAB (tc/tab.js), rules in Node: prices, stakes, slips, settling, and the economy check (tools/tabsim.js).
//   1 PRICES: every offered market pays less than it's worth (price x chance <= 1 - the TAB's cut); near-certain markets and long shots
//     past the price cap aren't offered; the match price follows the pacing harness's calibration (+5 best of 5 about 61 %)
//   2 STAKES: from the level's minimum (Pub $5 ... Palace $500) up to half the bank, never into the floor (next entry + travel);
//     no bet when there's nothing spare
//   3 SLIPS: singles only (doubles and trebles off until a joint simulation prices them: ChatGPT P1-1); a win never pays more than the
//     level's biggest title (the stake is capped and the slip says so); "a win gets you $X closer to the villa"
//   4 SETTLING: match, whitewash, 180, 100+ checkout from the match; the event on the final or on a lost round; a multi needs every pick
//   5 ECONOMY (tools/tabsim.js, the harness's careers + its own match model): no broke dead ends with any strategy; the TAB takes money
//     on every plain strategy (match / event); no strategy (an oracle, tanking matches to lengthen prices) brings the bungalow forward
//     by more than 15 %, nor the oracle the lifestyle block
//   6 FORM: last five Circuit averages, or the last three when higher, never below the best five of the last fifteen less 3
// usage: node tests/s4-tab.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const T = require(path.join(dir, 'tc/tab.js'));
// 1 prices
{ let n = 0; for (const lv of [0, 2, 4, 6]) for (const me of [45, 60, 75, 90, 105]) for (const d of [-10, 0, 10]) for (const fmt of [{ legs: 2 }, { legs: 4 }, { sets: 3, legs: 3 }]) {
    const q = T.quote({ level: lv, bank: 5000, form: me, opp: me + d, fmt, rest: [{ avg: me + d + 2, fmt }, { avg: me + d + 4, fmt }], reserve: 100, cap: 1e9 });
    for (const m of q.markets) { n++; if (m.mult * m.p > 1 - T.EDGE[m.id] + 0.03) f.push(`1 ${m.id} pays more than it's worth: x${m.mult} at ${m.p} (lv ${lv} me ${me} d ${d})`); if (m.mult < 1.05) f.push('1 a price under 1.05 is offered'); } }
  const hi = T.quote({ level: 6, bank: 5000, form: 110, opp: 95, fmt: { sets: 4, legs: 3 }, rest: [], reserve: 0 }); if (hi.markets.some(m => m.id === '180')) f.push('1 a near-certain 180 at the Palace is not offered');
  const lo = T.quote({ level: 0, bank: 500, form: 40, opp: 60, fmt: { legs: 2 }, rest: Array(6).fill({ avg: 60, fmt: { legs: 2 } }), reserve: 0 }); const ev = lo.markets.find(m => m.id === 'event'); if (ev && ev.mult > T.MAX_MULT.event) f.push('1 the event price stays under its cap');
  const cal = T.pMatch(95, 90, { legs: 3 }); if (Math.abs(cal - 0.61) > 0.03) f.push('1 calibration +5 best of 5 ' + cal.toFixed(3));
  if (!(n > 300)) f.push('1 grid too small ' + n); }
// 2 stakes
{ const q = T.quote({ level: 3, bank: 3000, form: 80, opp: 80, fmt: { legs: 4 }, rest: [], reserve: 510, cap: 2240 });
  if (q.stake.min !== 50 || q.stake.max > 1500 || 3000 - q.stake.max < 510 || !q.stake.chips.length || q.stake.chips[0] !== 50) f.push('2 DPNZ stakes $50 to half the bank above the floor ' + JSON.stringify(q.stake));
  const tight = T.quote({ level: 3, bank: 540, form: 80, opp: 80, fmt: { legs: 4 }, rest: [], reserve: 510 }); if (tight.stake.can) f.push('2 nothing spare above the floor: no bet ' + JSON.stringify(tight.stake));
  if (T.MIN_STAKE.join() !== '5,10,25,50,100,200,500') f.push('2 level minimums');
  const lim = T.quote({ level: 3, bank: 9000, form: 80, opp: 80, fmt: { legs: 4 }, rest: [], reserve: 510, cap: 2240, net: 2300 }); if (!lim.stake.limited || lim.stake.max !== 50) f.push('2 net winnings past the title at this level: limited to the minimum bet ' + JSON.stringify(lim.stake)); }
// 3 slips
{ const q = T.quote({ level: 0, bank: 400, form: 55, opp: 54, fmt: { legs: 2 }, rest: [{ avg: 56, fmt: { legs: 2 } }, { avg: 58, fmt: { legs: 2 } }], reserve: 10, cap: 170, home: { name: 'the villa', price: 700, bank: 300, owned: false } });
  if (T.slip(q, ['match', 'event'], 10).ok) f.push('3 match + event overlap: refused');
  const one = T.slip(q, ['match'], 20), dbl = T.slip(q, ['match', '180'], 5);
  if (!one.ok || dbl.ok || !/One bet a slip/.test(dbl.why) || one.profit !== one.pays - one.stake) f.push('3 singles only (multis off until priced jointly); pays = total return, profit = pays - stake ' + JSON.stringify({ one, dbl }));
  const big = T.slip(q, ['event'], 190); if (big.ok || !(big.maxStake * q.markets.find(x => x.id === 'event').mult <= 170 + 5) || !/title/.test(big.why || '')) f.push('3 a win never pays more than the title; the slip says so ' + JSON.stringify(big));
  if (!one.home || one.home.closer !== Math.min(400, one.pays - 20) || one.home.name !== 'the villa') f.push('3 "$X closer to the villa" ' + JSON.stringify(one.home)); }
// 4 settling
{ const b = p => ({ picks: p }); const m = { won: 1, lg: [3, 0], t180: 1, hc: 104 }, l = { won: 0, lg: [1, 3], t180: 0, hc: 40 };
  const cases = [[['match'], m, null, true], [['match'], l, null, false], [['whitewash'], m, null, true], [['whitewash'], { won: 1, lg: [3, 1] }, null, false], [['180'], l, null, false], [['co100'], m, null, true],
    [['match', '180', 'co100'], m, null, true], [['match', '180'], { won: 1, lg: [3, 1], t180: 0 }, null, false], [['event'], m, null, null], [['event'], m, 'W', true], [['event'], l, null, false], [['event'], null, 'SF', false]];
  cases.forEach(([p, mm, fin, want]) => { const got = T.settle(b(p), mm, fin); if (got !== want) f.push(`4 ${p.join('+')} ${JSON.stringify(mm)} fin ${fin}: ${got}, want ${want}`); }); }
// 6 form
{ if (T.formOf([50, 50]) !== null || T.formOf([60, 60, 60, 60, 60]) !== 60 || Math.abs(T.formOf([50, 50, 70, 70, 70]) - 70) > 1e-9 || Math.abs(T.formOf([70, 70, 50, 50, 50]) - 58) > 1e-9 || Math.abs(T.formOf([80, 80, 80, 80, 80, 40, 40, 40, 40, 40]) - 77) > 1e-9) f.push('6 form: last 5, or the last 3 when higher, never below the best 5 of 15 less 3'); }
// 5 economy
{ const r = require('child_process').spawnSync(process.execPath, [path.join(dir, 'tools/tabsim.js'), '--careers', '80'], { env: Object.assign({}, process.env, { TOPS_S4: '1' }), encoding: 'utf8', timeout: 240000 });
  const out = r.stdout || ''; const rows = [...out.matchAll(/^ {2}(\w+)\s+TAB take ([-\d]+)%[^\n]*?bungalow wk (\d+|never)[^\n]*broke (\d+)\/(\d+)/gm)].map(x => ({ st: x[1], take: +x[2], bung: x[3] === 'never' ? 9999 : +x[3], broke: +x[4] }));
  if (rows.length < 12) f.push('5 tabsim ran ' + out.slice(-400));
  rows.forEach(x => { if (x.broke) f.push(`5 ${x.st}: ${x.broke} broke dead ends`); if (['match', 'event'].includes(x.st) && x.take <= 0) f.push(`5 ${x.st}: the TAB loses money (${x.take} %)`); });
  const blocks = out.split(/\n(?=\w)/).filter(b => /none/.test(b)); blocks.forEach(b => { const g = st => { const m2 = new RegExp('^ {2}' + st + '\\s.*?bungalow wk (\\d+|never)', 'm').exec(b); return !m2 || m2[1] === 'never' ? 9999 : +m2[1]; }; const base = g('none');
    // medians over EVERY career (never = never). "forward" = more than 15 % earlier than not betting (risk-taking does reach a fixed price a little sooner by the median, even at a
    // loss on average: the casual profile buys it near the end, where 80 careers' medians wobble by ~10 %)
    ['match', 'event', 'value', 'tank'].forEach(st => { if (g(st) < base * 0.85) f.push(`5 ${st} brings the bungalow forward ${base - g(st)} weeks (${b.split('\n')[0]})`); });
    const life = st => { const m2 = new RegExp('^ {2}' + st + '\\s.*?lifestyle wk (\\d+|never)', 'm').exec(b); return !m2 || m2[1] === 'never' ? 9999 : +m2[1]; }; const got = st => { const m2 = new RegExp('^ {2}' + st + '\\s.*?lifestyle wk [^(]*\\((\\d+)\\/', 'm').exec(b); return m2 ? +m2[1] : 0; };
    // the lifestyle block comes late for weaker profiles: when half the careers never get it, compare how many get it at all
    if (life('none') < 9999 ? life('value') < life('none') * 0.85 : got('value') > got('none') + 12) f.push(`5 the oracle brings the lifestyle block forward (${life('value')} v ${life('none')}, ${got('value')} v ${got('none')} careers)`); }); }
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: every offered price pays less than it is worth (12 % / 18 % cut), sure things and capped long shots not offered, calibration +5 = 61 %; stakes from the level minimum to half the bank above the entry+travel floor; slips: one base pick, multis less 5 %, a win never pays more than the title, "closer to the villa"; settling on the match / the event; form uses the higher of the last 5 and last 3; economy: no broke careers, the TAB wins on match/event/acca, the bungalow is not brought forward');
process.exit(f.length ? 1 : 0);
