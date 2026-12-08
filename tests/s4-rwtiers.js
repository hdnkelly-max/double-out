// Reward tiers model (doc 26): tier per moment, gold only in Major, queue rules, art exists, and NO tier gives an advantage. Node only.
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const R = require(path.join(dir, 'tc/s4rwtiers.js')), LV = require(path.join(dir, 'tc/levelrewards.js')); const f = [];
const T = R.TIERS;
// 1. tiers: gold only in Major; Micro never blocks; Major pauses the match and can be skipped only after 2 s
if (T.micro.gold || T.medium.gold || !T.major.gold) f.push('gold only in Major');
if (T.micro.blocks !== 'none' || T.micro.matchPause || T.medium.matchPause || !T.major.matchPause) f.push('micro never blocks, only Major pauses the match');
if (T.major.skipAfterMs !== 2000 || T.medium.skipAfterMs !== 0 || T.micro.skipAfterMs !== 0) f.push('skip: Major after 2 s, Medium at once');
if (T.micro.durationMs[1] > 900 || T.medium.durationMs[0] < 2000 || T.medium.durationMs[1] > 2800 || T.major.durationMs[0] < 5000 || T.major.durationMs[1] > 9000) f.push('durations match doc 26');
if (['micro', 'medium'].some(k => /C9A24A/i.test(JSON.stringify(T[k])))) f.push('the gold colour must not appear in Micro or Medium');
// 2. every moment maps to a tier and every output obeys the tier
Object.keys(R.MOMENTS).forEach(id => { const o = R.forMoment(id); if (!o || o.tier !== R.MOMENTS[id]) f.push('moment ' + id + ' tier'); else { if (o.gold !== T[o.tier].gold) f.push(id + ' gold must follow the tier'); const [lo, hi] = T[o.tier].durationMs; if (o.durationMs < lo || o.durationMs > hi) f.push(id + ' duration inside its tier ' + o.durationMs); } });
if (R.forMoment('nope') !== null || R.forMoment() !== null) f.push('unknown moment is null');
// 3. doc 26 rules per moment
const a = R.forMoment('m180', { first: true }), b = R.forMoment('m180', { first: false }); if (a.durationMs !== 2400 || b.durationMs < 800 || b.durationMs > 1200 || b.tier !== 'medium') f.push('first 180 full, later 180 short ' + a.durationMs + '/' + b.durationMs);
if (R.forMoment('m180', { first: true, roll: 0 }).variant !== 'helicopter' || R.forMoment('m180', { first: true, roll: 3 }).variant !== null || R.forMoment('m180', { first: true, roll: 10 }).variant !== null || R.forMoment('m180', { first: true, roll: 'x' }).variant !== null || R.forMoment('m180', { first: true }).variant !== null || R.forMoment('m180', { first: false, roll: 0 }).variant !== null) f.push('helicopter is the rare variant on the first 180 only (1 in 5 of the caller\'s roll)');
const co = s => R.forMoment('checkout', { score: s }); if (co(60).tier !== 'micro' || co(79).tier !== 'micro' || co(100).tier !== 'medium' || co(167).tier !== 'medium' || co(170).beat !== 'bigFish' || co(170).tier !== 'medium') f.push('checkout tiers: under 80 micro, 100 to 167 medium (169 and others are not finishes), 170 its own medium beat');
if (R.forMoment('checkout', { score: 40, final: true, matchWin: true }).tier !== 'major' || R.forMoment('checkout', { score: 40, final: true }).tier === 'major') f.push('only a match-winning double in a final is Major');
['promotion', 'trophy', 'championship', 'nineDart'].forEach(k => { if (R.forMoment(k).tier !== 'major') f.push(k + ' is Major'); });
if (R.forMoment('championship').durationMs !== 9000) f.push('championship is the biggest moment, 9 s');
// 4. level moments agree with the reward moment model (levelrewards.moment) for every level
for (let L = 1; L <= 100; L++) { const t = R.forMoment('level', { lv: L }).tier, m = LV.moment(L, 3).tier; if (t !== m) { f.push('level ' + L + ': tiers model says ' + t + ' but reward moment says ' + m); break; } }
// 5. reduced motion: same moment, a still card
{ const o = R.forMoment('trophy', { reduced: true }); if (o.motion !== false || o.tier !== 'major' || R.forMoment('trophy').motion !== true) f.push('reduced motion keeps the tier and turns motion off'); }
// 6. NO ADVANTAGE: the output depends only on play facts, and it holds presentation fields only
const bad = /cash|money|xp|price|odds|score|bonus|boost|unlock|reward|grant|multiplier|discount/i, rich = { paid: true, money: 1e9, owned: ['everything'], vip: true, price: 0, season: 9, cash: 1e6, xp: 1e6, items: 99 };
Object.keys(R.MOMENTS).concat(['checkout', 'level']).forEach(id => { const base = { score: 170, lv: 15, first: true }, o1 = R.forMoment(id, base), o2 = R.forMoment(id, Object.assign({}, base, rich));
  if (JSON.stringify(o1) !== JSON.stringify(o2)) f.push('NO ADVANTAGE: ' + id + ' must not change with money, items or purchases');
  Object.keys(o1).forEach(k => { if (R.FIELDS.indexOf(k) < 0) f.push('field ' + k + ' is not a presentation field'); if (bad.test(k)) f.push('field name ' + k + ' looks like an advantage'); }); });
Object.keys(T).forEach(k => Object.keys(T[k]).forEach(p => { if (bad.test(p)) f.push('tier property ' + k + '.' + p + ' looks like an advantage'); }));
const src = fs.readFileSync(path.join(dir, 'tc/s4rwtiers.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); if (/persist\(|localStorage|\bS\.|career\(|Math\.random|fetch\(|XMLHttp/.test(src)) f.push('the tiers model must not save, read a career, use randomness or touch the network');
// 7. the art Director shipped exists (svg and png at 1x, 2x, 3x)
Object.keys(R.ART).forEach(tier => Object.keys(R.ART[tier]).forEach(k => { const a2 = R.forMoment(tier === 'micro' ? 'visit100' : tier === 'medium' ? 'm180' : 'trophy').art[k]; if (a2) ['svg', 'png', 'png2', 'png3'].forEach(x => { if (!fs.existsSync(path.join(dir, a2[x]))) f.push('missing art ' + a2[x]); }); }));
// 8. the queue: one at a time, two Majors never back to back (second waits 3 s), Micro never blocks, toasts max 2
{ const mj = R.forMoment('trophy'), md = R.forMoment('m180', { first: true }), mi = R.forMoment('visit100');
  const s1 = R.schedule([{ at: 0, moment: mj }, { at: 100, moment: mj }]); if (s1[1].startMs !== s1[0].endMs + 3000) f.push('second Major waits 3 s after the first ends ' + JSON.stringify(s1.map(x => [x.startMs, x.endMs])));
  const s2 = R.schedule([{ at: 0, moment: md }, { at: 500, moment: md }]); if (s2[1].startMs !== s2[0].endMs) f.push('one Medium at a time');
  const s3 = R.schedule([{ at: 0, moment: mj }, { at: 200, moment: mi }, { at: 300, moment: mi }, { at: 400, moment: mi }]); if (s3[1].startMs !== 200 || s3[2].startMs !== 300 || s3[3].dropped || !s3[1].evicted || s3[1].endMs !== 400) f.push('micro toasts do not wait for a Major, max 2 on screen, the oldest is pushed off: ' + JSON.stringify(s3.map(x => x.startMs)));
  if (R.schedule(null).length !== 0 || R.schedule([null, {}, { at: 1 }]).length !== 0) f.push('junk in, nothing out'); }
// 8b. ChatGPT review (8.5/10): real finishes only, one beat per throw, cooldown from the real end, ctx whitelist, reduced motion never longer
[0, 1, 171, 200, 159, 162, 163, 165, 166, 168, 169, NaN, '40', null, 40.5].forEach(sc => { if (R.forMoment('checkout', { score: sc }) !== null) f.push('checkout ' + sc + ' is not a real finish'); }); if (R.forMoment('checkout', { score: 2 }) === null || R.forMoment('checkout', { score: 170 }) === null || R.forMoment('checkout', { score: 167 }) === null) f.push('2, 167 and 170 are real finishes');
[0, 101, -1, NaN, 15.5, '15', null, undefined].forEach(lv => { if (R.forMoment('level', { lv }) !== null) f.push('level ' + lv + ' is not a level'); });
{ const mk = (id, ctx) => R.forMoment(id, ctx), one = { at: 0, group: 't1' };
  const g = R.schedule([Object.assign({ moment: mk('checkout', { score: 170 }) }, one), Object.assign({ moment: mk('championship') }, one), Object.assign({ moment: mk('checkout', { score: 60 }) }, one)]); const live = g.filter(x => !x.dropped); if (live.length !== 1 || live[0].moment.id !== 'championship' || g.filter(x => x.why === 'outranked').length !== 2) f.push('one throw, one beat: championship outranks the rest');
  const d = R.schedule([{ at: 0, id: 'e1', moment: mk('trophy') }, { at: 5, id: 'e1', moment: mk('trophy') }]); if (d.length !== 1) f.push('same event id twice is one');
  const tr = mk('trophy'), c = R.schedule([{ at: 0, moment: tr, endedAt: 2500 }, { at: 100, moment: tr }]); if (c[0].endMs !== 2500 || c[1].startMs !== 5500) f.push('the 3 s wait runs from when the first Major really ended ' + JSON.stringify(c.map(x => [x.startMs, x.endMs])));
  const noMed = R.schedule([{ at: 0, moment: tr }, { at: 50, moment: mk('m180', { first: true }) }]); if (noMed[1].startMs < noMed[0].endMs) f.push('a Medium never overlaps a Major'); }
{ const base = R.forMoment('m180', { first: false }), still = R.forMoment('m180', { first: false, reduced: true }); if (still.durationMs > base.durationMs) f.push('reduced motion must not make a short moment longer'); if (R.forMoment('visit100', { reduced: true }).blocks !== 'none') f.push('reduced motion keeps Micro non-blocking'); if (R.forMoment('trophy', { reduced: true }).durationMs !== 2000) f.push('a long moment becomes a 2 s still card'); }
{ const clean = R.forMoment('m180', { first: true }), noisy = R.forMoment('m180', { first: true, tier: 'major', gold: true, durationMs: 99999, career: 9, level: 99, wealth: 1e9, equipped: ['x'], bought: true }); if (JSON.stringify(clean) !== JSON.stringify(noisy)) f.push('ctx whitelist: unknown inputs (tier, gold, wealth, equipment, career) must be ignored'); }
// 8c. doc 143 step 4 (Producer 9 Dec): NEW BEST (Micro stamp) and RIVAL BEATEN (Medium) are moment ids, so the coordinator can queue them
{ const nb = R.forMoment('newBest'), rb = R.forMoment('rivalBeaten'), tr = R.forMoment('trophy'), md = R.forMoment('m180', { first: true });
  if (!nb || nb.tier !== 'micro' || nb.gold || nb.blocks !== 'none' || nb.matchPause || nb.durationMs > 900) f.push('newBest is a Micro stamp: no gold, never blocks, under 0.9 s', nb);
  if (!rb || rb.tier !== 'medium' || rb.gold || rb.blocks !== 'board' || rb.matchPause || rb.durationMs < 2000 || rb.durationMs > 2800 || rb.skipAfterMs !== 0) f.push('rivalBeaten is a Medium plate: no gold, 2 to 2.8 s, no match pause', rb);
  if (!nb.art.toast || !rb.art.plateBlank && !rb.art.plate180) f.push('both use Director art that exists');
  const mid = R.schedule([{ at: 0, moment: tr }, { at: 100, moment: nb }, { at: 200, moment: rb }]);
  if (mid[1].startMs !== 100 || mid[1].dropped) f.push('NEW BEST never waits for a Major');
  if (mid[2].startMs < mid[0].endMs) f.push('RIVAL BEATEN never overlaps a Major');
  const chain = R.schedule([{ at: 0, id: 'best', moment: nb }, { at: 0, id: 'rival', moment: rb }, { at: 0, id: 'lvl', moment: md }]);
  if (chain[0].startMs !== 0 || chain[1].startMs !== 0 || chain[2].startMs !== chain[1].endMs) f.push('stamp at once, then the Medium moments one at a time ' + JSON.stringify(chain.map(x => [x.startMs, x.endMs])));
  const dup = R.schedule([{ at: 0, id: 'best:m1', moment: nb }, { at: 5, id: 'best:m1', moment: nb }]); if (dup.length !== 1) f.push('the same NEW BEST event twice is one');
  const rich2 = Object.assign({ first: true }, { money: 1e9, bought: true, owned: ['x'], cash: 5, xp: 99 }); if (JSON.stringify(R.forMoment('newBest', rich2)) !== JSON.stringify(R.forMoment('newBest')) || JSON.stringify(R.forMoment('rivalBeaten', rich2)) !== JSON.stringify(R.forMoment('rivalBeaten'))) f.push('NO ADVANTAGE: the two new moments ignore money and purchases');
  const rd = R.forMoment('rivalBeaten', { reduced: true }); if (rd.motion !== false || rd.durationMs > 2000 || rd.tier !== 'medium') f.push('reduced motion: still card, at most 2 s'); }
// 9. pure: tables are not changed by calling it
const s0 = JSON.stringify(R.TIERS); R.forMoment('trophy'); R.schedule([]); if (JSON.stringify(R.TIERS) !== s0) f.push('tables must not change');
if (f.length) { console.log('s4-rwtiers FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-rwtiers PASS');
