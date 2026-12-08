// First-dart-in-30-seconds onboarding model: steps, skip rules, flag, timing, and NO ADVANTAGE (free defaults, owned-only picks). Node only.
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const O = require(path.join(dir, 'tc/s4onboard.js')); const f = [];
const run = (st, ...a) => a.reduce((s, x) => O.next(s, x), st);
const c = (at, data) => ({ type: 'continue', at, data });
// 1. flag: off by default, query wins, stored value used
if (O.enabled({}) || O.enabled({ stored: '0' }) || !O.enabled({ stored: '1' }) || O.enabled({ query: '0', stored: '1' }) || !O.enabled({ query: '1' }) || O.FLAG.name !== 'ob30') f.push('flag ob30: off by default, ?ob30=1/0 wins, stored 1 turns it on');
// 2. the happy path reaches the first dart in 4 taps inside the budget
let s = O.start({ isNew: true }, 0);
if (s.step !== 'title' || !s.guest) f.push('a new player starts at the title on a guest save');
s = run(s, c(1000), c(4000, { name: '  Hayden  ' }), c(8000, { preset: 'kai' }));
if (s.step !== 'tutorial' || s.choices.name !== 'Hayden' || s.choices.preset !== 'kai') f.push('title > name > preset > tutorial');
s = run(s, { type: 'dart', at: 15000 }, { type: 'dart', at: 16000 });
const m = O.metrics(s); if (m.timeToFirstDartMs !== 14000 || m.withinBudget !== true || s.firstDartAt !== 15000) f.push('first dart timed from the first tap, recorded once: ' + JSON.stringify(m));
if (O.remainingMs(s, 15000) !== O.BUDGET_MS - 14000 || O.remainingMs(O.start({ isNew: true }), 5000) !== O.BUDGET_MS) f.push('remaining budget');
s = run(s, c(17000));
if (s.step !== 'match') f.push('tutorial continue goes to the match');
s = run(s, { type: 'matchEnd', at: 200000 }); if (s.step !== 'recap') f.push('match end > recap');
// 3. setup cards come one at a time, in order, each skippable, defaults when skipped
s = run(s, c(201000)); if (s.step !== 'signin') f.push('recap > sign-in card first');
s = run(s, { type: 'skip', at: 202000 }); if (s.step !== 'darts') f.push('sign-in skippable');
s = run(s, { type: 'skip', at: 203000 }); if (s.step !== 'double') f.push('darts skippable');
s = run(s, c(204000, { double: 16 })); if (s.step !== 'walkon' || s.choices.double !== 16) f.push('preferred double saves');
s = run(s, { type: 'skip', at: 205000 }); if (s.step !== 'done' || s.reason !== 'complete') f.push('flow ends after the last card');
const e = O.effective(s); if (e.darts !== O.DEFAULTS.darts || e.walkOn !== 'house' || e.double !== 16 || e.name !== 'Hayden') f.push('effective choices fall back to the free defaults');
if (O.next(s, c(300000)) !== s) f.push('a finished flow never moves again');
// 4. skip rules
let r = O.start({ isNew: false }, 0); if (r.step !== 'done' || r.reason !== 'returning') f.push('not a new player: the flow is done at once');
r = run(O.start({ isNew: true }, 0), { type: 'signIn', at: 10 }); if (r.step !== 'done' || r.reason !== 'returning') f.push('Played before? Sign in leaves the flow');
r = run(O.start({ isNew: true, knownName: 'Dazza99' }, 0), c(1)); if (r.step !== 'preset' || r.choices.name !== 'Dazza99' || !r.skipped.some(x => x.step === 'name' && x.why === 'prefilled')) f.push('a known name skips the name step');
r = run(O.start({ isNew: true, hasLook: true }, 0), c(1), c(2, { name: 'Al' })); if (r.step !== 'tutorial' || !r.skipped.some(x => x.step === 'preset' && x.why === 'hasLook')) f.push('an old-creator look skips the preset (look data kept)');
r = run(O.start({ isNew: true }, 0), c(1), { type: 'skip', at: 2 }, { type: 'skip', at: 3 }); if (r.step !== 'tutorial' || r.choices.name !== 'You' || r.choices.preset !== 'ray') f.push('skipping name and preset uses the defaults');
r = run(r, { type: 'skip', at: 4 }); if (r.step !== 'match' || !r.tutorialSkipped || !O.view(r).hint) f.push('the tutorial is skippable and the match then shows the throw hint');
r = run(O.start({ isNew: true, signedIn: true }, 0), c(1), c(2, { name: 'A' }), c(3, { preset: 'mia' }), c(4), { type: 'matchEnd', at: 5 }, c(6)); if (r.step !== 'darts' || r.guest !== false) f.push('signed in: the sign-in card is skipped');
r = O.start({ isNew: true }, 0); r = run(r, c(1), c(2, { name: 'A' }), c(3, { preset: 'mia' }), c(4), { type: 'matchEnd', at: 5 }, c(6), { type: 'signedIn', at: 7 }); if (r.step !== 'darts' || r.guest) f.push('signing in at the card moves on and ends the guest save');
// 5. bad input never advances and never throws; an error is flagged
const at0 = run(O.start({ isNew: true }, 0), c(1)); const b1 = O.next(at0, c(2, { name: '   <>&"  ' })); if (b1.step !== 'name' || b1.error !== 'name') f.push('an empty or markup-only name is refused');
if (O.next(at0, c(2, { name: 'x'.repeat(40) })).choices.name.length > O.NAME_MAX) f.push('name capped at 14');
if (O.cleanName('A\u0000B<i>') !== 'ABi') f.push('control and markup characters are stripped');
const b2 = O.next(run(at0, c(2, { name: 'A' })), c(3, { preset: 'hacker' })); if (b2.step !== 'preset' || b2.error !== 'preset') f.push('unknown preset refused');
['', null, 5, {}, 'darts'].forEach(x => { if (O.next(s, x) !== s) f.push('junk action on a finished flow'); }); if (O.next(null, c(1)) !== null || O.next(at0, null) !== at0 || O.next(at0, { type: 'nope' }) === undefined) f.push('junk never throws');
// back only before the match
let bk = run(O.start({ isNew: true }, 0), c(1), c(2, { name: 'A' })); if (O.next(bk, { type: 'back', at: 3 }).step !== 'name') f.push('preset back > name'); bk = run(bk, c(3, { preset: 'ray' })); if (O.next(bk, { type: 'back', at: 4 }).step !== 'tutorial') f.push('no going back after the preset');
// time never runs backwards
if (O.next(run(O.start({ isNew: true }, 0), c(5000)), { type: 'skip', at: 1 }).last < 5000) f.push('clock clamps to monotonic');
// 6. NO ADVANTAGE: darts and walk-on only the free default or what the caller says is owned; presets are looks; nothing priced
const late = (ctx) => { let x = O.start(Object.assign({ isNew: true }, ctx), 0); x = run(x, c(1), c(2, { name: 'A' }), c(3, { preset: 'ray' }), c(4), { type: 'matchEnd', at: 5 }, c(6), { type: 'skip', at: 7 }); return x; };
let d = late({}); d = O.next(d, c(8, { darts: 'gold_tungsten_pro' })); if (d.step !== 'darts' || d.error !== 'darts' || d.choices.darts) f.push('a darts id nobody owns is refused');
d = O.next(d, c(9, { darts: O.DEFAULTS.darts })); if (d.step !== 'double' || d.choices.darts !== O.DEFAULTS.darts) f.push('the free default darts is always accepted');
d = late({ allowed: { darts: ['my_owned_set'], walkOn: ['my_song'] } }); d = O.next(d, c(8, { darts: 'my_owned_set' })); if (d.choices.darts !== 'my_owned_set') f.push('an owned darts id is accepted');
d = run(d, c(9, { double: 20 })); d = O.next(d, c(10, { walkOn: 'not_mine' })); if (d.step !== 'walkon' || d.error !== 'walkOn') f.push('a walk-on nobody owns is refused'); d = O.next(d, c(11, { walkOn: 'my_song' })); if (d.step !== 'done') f.push('an owned walk-on is accepted');
if (O.next(late({}), c(8, { darts: 'x'.repeat(80) })).error !== 'darts') f.push('oversized ids refused');
const bad = /price|cost|cash|money|coin|xp|bonus|boost|unlock|grant|reward|stat|odds|aim|accuracy/i;
['DEFAULTS'].forEach(k => Object.keys(O[k]).forEach(p => { if (bad.test(p)) f.push('default ' + p + ' looks like an advantage'); }));
const sample = [O.start({ isNew: true }, 0), s, d, r]; sample.forEach(x => { const walk = (o, p) => { if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (bad.test(k)) f.push('state field ' + p + k + ' looks like an advantage'); walk(o[k], p + k + '.'); }); }; walk(x, ''); walk(O.view(x), 'view.'); });
// money or items in the context or the action change nothing
const rich = { paid: true, money: 1e9, vip: true, owned: ['everything'], season: 9, price: 0 };
const p1 = run(O.start({ isNew: true }, 0), c(1), c(2, { name: 'A' }), c(3, { preset: 'tama' })), p2 = run(O.start(Object.assign({ isNew: true }, rich), 0), c(1, rich), c(2, Object.assign({ name: 'A' }, rich)), c(3, Object.assign({ preset: 'tama' }, rich)));
if (JSON.stringify(p1) !== JSON.stringify(p2)) f.push('money, vip or owned flags must not change the flow');
// 7. pure: no mutation, JSON-safe, no persistence or randomness in the source
const s0 = JSON.stringify(at0); O.next(at0, c(2, { name: 'Z' })); O.view(at0); O.metrics(at0); if (JSON.stringify(at0) !== s0) f.push('next/view/metrics must not mutate the state');
if (JSON.stringify(JSON.parse(JSON.stringify(s))) !== JSON.stringify(s)) f.push('state is plain JSON');
const src = fs.readFileSync(path.join(dir, 'tc/s4onboard.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); if (/persist\(|localStorage|\bS\.|career\(|Math\.random|Date\.now|fetch\(|XMLHttp|document\.|window\./.test(src)) f.push('the model must stay pure: no save, clock, randomness, network or DOM');
// 8. restore: untrusted saved state is cleaned, unreachable steps are not trusted, owned-only still holds
const rs = O.restore({ v: 1, step: 'darts', choices: { name: '<b>x</b>', preset: 'evil', darts: 'gold_tungsten_pro', double: 99 }, done: ['name', 'match', 'zzz'], skipped: [{ step: 'tutorial', why: 'player' }, { step: 'zzz' }] }, { isNew: true }, 0);
if (rs.step !== 'darts' || rs.choices.preset || rs.choices.darts || rs.choices.double || rs.done.join() !== 'name,match' || rs.skipped.length !== 1) f.push('restore cleans junk and un-owned items: ' + JSON.stringify(rs));
if (O.restore({ v: 1, step: 'name' }, { isNew: true, knownName: 'Kai' }, 0).step !== 'preset') f.push('restore into a now-known name moves past the name step');
if (O.restore('x', { isNew: true }, 0).step !== 'title' || O.restore({ v: 2, step: 'darts' }, { isNew: true }, 0).step !== 'title' || O.restore(null, { isNew: false }, 0).step !== 'done') f.push('restore falls back safely');
// 9. view: dots only in the first 30 s, keys not copy, red on primary
r = O.start({ isNew: true }, 0); const v0 = O.view(r); if (v0.progress.of !== 4 || v0.progress.at !== 1 || v0.primary !== 'startCareer' || v0.secondary !== 'signIn' || v0.redOn !== 'primary') f.push('title view');
if (O.view(O.start({ isNew: true, knownName: 'K', hasLook: true }, 0)).progress.of !== 2) f.push('dots count only the steps the player will see');
if (O.view(run(r, c(1), c(2, { name: 'A' }), c(3, { preset: 'ray' }), c(4), { type: 'matchEnd', at: 5 })).progress !== null) f.push('no progress dots after the match');
if (!O.view(run(r, c(1))).canBack || O.view(r).canBack || !O.view(run(r, c(1))).canSkip) f.push('canBack/canSkip');

// 11. ChatGPT review (8.5/10): idempotent sign-in, existing account wins, restore prerequisites, unicode names, dart phases, back keeps choices
{ let g = O.start({ isNew: true }, 0); g = run(g, c(1), c(2, { name: 'A' }), c(3, { preset: 'ray' }), c(4), { type: 'matchEnd', at: 5 }, c(6));
  const a = O.next(g, { type: 'signedIn', at: 7 }), b = O.next(a, { type: 'signedIn', at: 8 }); if (a.step !== 'darts' || b.step !== 'darts' || JSON.stringify(b) !== JSON.stringify(a)) f.push('signedIn must be idempotent: a late callback must not advance another card');
  const late = O.next(O.start({ isNew: true }, 0), { type: 'signedIn', at: 1 }); if (late.step !== 'title' || late.guest !== false) f.push('signedIn early only marks the account, does not move the step');
  const ex = O.next(g, { type: 'signedIn', at: 7, data: { hasCareer: true } }); if (ex.step !== 'done' || ex.reason !== 'existing-account') f.push('an account that already has a career ends onboarding; guest choices are not applied');
  const ex2 = O.next(run(O.start({ isNew: true }, 0), c(1)), { type: 'signedIn', at: 3, data: { hasCareer: true } }); if (ex2.step !== 'done' || ex2.reason !== 'existing-account') f.push('existing account on sign-in at any step');
  if (O.next(O.next(g, { type: 'signedIn', at: 7 }), { type: 'signedIn', at: 9, data: { hasCareer: true } }).step === 'done') f.push('a repeated signedIn must not later restart or end onboarding'); }
if (O.next(at0, { type: 'continue', at: NaN, data: { name: 'Q' } }).last !== at0.last || O.next(at0, { type: 'continue', at: Infinity, data: { name: 'Q' } }).last !== at0.last) f.push('non-finite timestamps are ignored, the clock holds');
if (O.cleanName('😀'.repeat(20)) !== '😀'.repeat(14) || Array.from(O.cleanName('é'.repeat(30))).length !== 14 || O.cleanName('   ') !== null) f.push('name limit counts whole characters, not UTF-16 halves');
{ const x = run(O.start({ isNew: true }, 0), c(1), c(2, { name: 'Mia' }), c(3, { preset: 'dazza' }), { type: 'dart', at: 9 }); if (x.firstDartIn !== 'tutorial' || O.metrics(x).firstDartIn !== 'tutorial') f.push('first dart in the tutorial is labelled so');
  const y = run(O.start({ isNew: true }, 0), c(1), c(2, { name: 'Mia' }), c(3, { preset: 'dazza' }), { type: 'skip', at: 5 }, { type: 'dart', at: 9 }); if (y.firstDartIn !== 'match') f.push('first dart in the match is labelled so');
  const z = run(O.start({ isNew: true }, 0), c(1), { type: 'dart', at: 2 }); if (z.firstDartAt !== null) f.push('a dart before the tutorial does not count'); }
{ let b = run(O.start({ isNew: true }, 0), c(1), c(2, { name: 'Kai' })); b.choices.preset = 'tama'; b = run(b, { type: 'back', at: 4 }, { type: 'back', at: 5 }); if (b.step !== 'title' || b.choices.name !== 'Kai' || b.choices.preset !== 'tama') f.push('going back keeps name and preset');
  b = run(b, c(6)); if (b.step !== 'name' || b.choices.name !== 'Kai') f.push('title continues to name again after back'); }
{ const rj = (raw, ctx) => O.restore(raw, ctx || { isNew: true }, 0);
  if (rj({ v: 1, step: 'recap' }).step !== 'tutorial' || rj({ v: 1, step: 'done', reason: 'complete' }).step !== 'tutorial') f.push('a corrupted save cannot jump to recap or done without the match');
  if (rj({ v: 1, step: 'darts', firstDartAt: 5 }).step !== 'match') f.push('a late step with a dart but no finished match resumes the match');
  if (rj({ v: 1, step: 'darts', done: ['match'], firstDartAt: 5 }).step !== 'darts') f.push('a real post-match save restores in place');
  if (rj({ v: 1, step: 'match' }).step !== 'tutorial') f.push('match with no dart and no tutorial step resumes at the tutorial');
  if (rj({ v: 1, step: 'preset' }, { isNew: true, hasLook: true }).step !== 'tutorial') f.push('restore into a now-complete look skips the preset'); }
if (O.next(run(O.start({ isNew: true }, 0), c(1), c(2, { name: 'A' }), c(3, { preset: 'ray' }), c(4), { type: 'matchEnd', at: 5 }), { type: 'matchEnd', at: 6 }).step !== 'recap') f.push('a duplicate matchEnd is harmless');
if (O.next(run(O.start({ isNew: true }, 0), c(1)), c(2)).step !== 'name') f.push('a double tap on Start career does not skip the name');
// 10. the flag name and step list are stable for Experience
if (O.STEPS.join() !== 'title,name,preset,tutorial,match,recap,signin,darts,double,walkon,done' || O.PRESETS.join() !== 'ray,kai,tama,dazza,mia') f.push('step and preset lists');
if (f.length) { console.log('s4-onboard FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-onboard PASS');
