// Reward moment: one object per level, picks batched, honest about caps and held vouchers. Pure, Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const R = require(path.join(dir, 'tc/levelrewards.js')); const f = [];
const m15 = R.moment(15, 3), pk = m => m.picks.count;
if (m15.tier !== 'major' || !m15.gold || m15.skipAfterMs !== 2000) f.push('milestone is major, gold, skip after 2s');
if (pk(m15) !== 2 || m15.picks.ids.join() !== 'lvl:15:0,lvl:15:1') f.push('milestone has 2 picks with award ids ' + m15.picks.ids);
if (m15.lines.some(l => l.k === 'pick' || l.k === 'cash')) f.push('picks sit in picks, S4 level cash is not listed');
if (!m15.lines.some(l => l.k === 'shirt')) f.push('shirt listed');
const m20 = R.moment(20, 3); if (!m20.lines.some(l => l.prestige && l.k === 'cos') || !m20.lines.some(l => l.k === 'title')) f.push('level 20 lists title and prestige cosmetic');
const m16 = R.moment(16, 3); if (m16.tier !== 'medium' || m16.gold || m16.skipAfterMs !== 0) f.push('non-milestone is medium, no gold, skippable at once');
const lucky = [2, 7, 12, 17].map(L => R.moment(L, 3)).filter(m => m.picks.lucky); if (!lucky.length || lucky.some(m => pk(m) !== 2)) f.push('lucky pick levels carry 2 picks');
// what was really paid
const cap = R.moment(15, 3, [{ lv: 15, k: 'pick', v: 1 }]); if (pk(cap) !== 1 || !cap.picks.capped || cap.picks.ids.length !== 1) f.push('daily cap cuts picks to what was awarded');
const none = R.moment(14, 3, []); if (none.lines.some(l => l.k === 'voucher') || !none.quiet) f.push('a voucher you cannot hold is not shown as earned');
const held = R.moment(14, 3, [{ lv: 14, k: 'voucher', v: 1 }]); if (!held.lines.some(l => l.k === 'voucher')) f.push('a paid voucher is shown');
if (R.moment(15, 3, []).picks.count !== 0) f.push('nothing granted means no picks');
if (R.moment(500, 3).lv !== 100 || R.moment(-4, 3).lv !== 1) f.push('level clamps');
// batch: two levels at once, one pick run
const b = R.batch(13, 15, 3, [{ lv: 14, k: 'voucher', v: 1 }, { lv: 15, k: 'pick', v: 2 }]); if (b.moments.length !== 2 || b.moments[0].lv !== 14 || !b.major) f.push('batch: two moments oldest first, major flag');
if (b.picks.count !== 2 || b.picks.ids.join() !== 'lvl:15:0,lvl:15:1') f.push('batch: one pick run ' + JSON.stringify(b.picks));
if (R.batch(10, 10, 3).moments.length !== 0 || R.batch(0, 0, 3).picks.count !== 0) f.push('empty batch');
const pre = R.batch(14, 15, 3); if (pre.picks.count !== 2) f.push('preview (no got) uses the plan');
const s0 = JSON.stringify(R.at(15, 3)); R.moment(15, 3); if (JSON.stringify(R.at(15, 3)) !== s0) f.push('moment must not change at()');
// ChatGPT review: confirmed flag, season key, per-pick lucky, demoted majors, timings
if (R.moment(15, 3).confirmed !== false || R.moment(15, 3, []).confirmed !== true || R.batch(14, 15, 3).moments[0].confirmed !== false) f.push('confirmed only when got was passed');
if (R.moment(15, 3).key !== 's4:lvl:15' || R.moment(15, 3, null, { season: 5 }).key !== 's5:lvl:15') f.push('season-namespaced key');
{ const lv = R.moment(17, 3, [{ lv: 17, k: 'pick', v: 2 }]); if (!lv.picks.lucky || lv.picks.items.length !== 2 || lv.picks.items.some(i => !i.lucky) || lv.picks.pending.length !== 2) f.push('lucky per pick item: ' + JSON.stringify(lv.picks)); }
if (R.moment(16, 3, [{ lv: 16, k: 'pick', v: 1 }]).picks.items[0].lucky) f.push('a normal pick is not lucky');
const two = R.batch(4, 10, 3, [{ lv: 5, k: 'pick', v: 2 }, { lv: 10, k: 'pick', v: 2 }]), mj = two.moments.filter(m => m.tier === 'major'); if (mj.length !== 2 || mj[0].demoted || !mj[0].gold || !mj[1].demoted || mj[1].gold || mj[1].present !== 'medium' || mj[1].skipAfterMs !== 0) f.push('second major in a batch is demoted, first stays major');
if (mj[1].picks.count !== 2 || two.picks.count !== 4) f.push('demotion never drops picks');
if (R.moment(15, 3).durationMs !== 6000 || R.moment(16, 3).durationMs !== 2400) f.push('durations');
if (f.length) { console.log('s4-rwmoment FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-rwmoment PASS');
