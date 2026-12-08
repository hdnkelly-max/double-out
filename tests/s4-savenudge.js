// "Keep your career safe" prompt model: schedule, never during a match, anti-nag, guest keeps their career. Node only.
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const N = require(path.join(dir, 'tc/s4savenudge.js')); const f = [];
const hub = m => ({ guest: true, matches: m, screen: 'hub', nightOver: true });
// 1. schedule: first after match 3, then 5 matches after each time it was SHOWN, 3 (Engine's 3, +3, +10, stop), then never
let s = N.restore(null), shown = [];
for (let m = 0; m <= 60; m++) { const d = N.decide(s, hub(m)); if (d.card) { shown.push(m); s = N.record(s, { type: 'shown', matches: m }); s = N.record(s, { type: 'notNow' }); } }
if (shown.join() !== '3,6,16') f.push('card matches are 3, 6, 16 and then never: got ' + shown.join());
if (N.nextCardAt(N.restore(null)) !== 3 || N.nextCardAt({ v: 1, n: 1, last: 3 }) !== 6 || N.nextCardAt({ v: 1, n: 2, last: 6 }) !== 16 || N.nextCardAt({ v: 1, n: 3, last: 16 }) !== null) f.push('nextCardAt');
// 2. before match 3: no card and no pill; after: pill every clear hub visit, with or without the card
if (N.decide(N.restore(null), hub(2)).card || N.decide(N.restore(null), hub(2)).pill) f.push('nothing before the 3rd finished match');
if (!N.decide(N.restore(null), hub(3)).pill || !N.decide(s, hub(40)).pill) f.push('the pill is always on the hub once past match 3, even after the cards are used up');
// 3. never during a match, over the walk-on, a result, a celebration, the level-up queue or any overlay; and it is not lost, just later
['match', 'walkon', 'result', 'levelup', 'town', 'shop', undefined].forEach(sc => { const d = N.decide(N.restore(null), { guest: true, matches: 3, screen: sc }); if (d.card || d.pill) f.push('nothing on screen ' + sc); });
if (N.decide(N.restore(null), { guest: true, matches: 3, screen: 'hub', nightOver: true, inMatch: true }).card) f.push('never in a match');
const ov = N.decide(N.restore(null), { guest: true, matches: 3, screen: 'hub', nightOver: true, overlay: true }); if (ov.card || ov.pill || ov.why !== 'overlay') f.push('overlay (reward, queue, modal) blocks it');
if (!N.decide(N.restore(null), { guest: true, matches: 3, screen: 'hub', nightOver: true, overlay: false }).card) f.push('a clear hub shows it');
{ let st = N.restore(null); const blocked = N.decide(st, { guest: true, matches: 4, screen: 'hub', nightOver: true, overlay: true }); if (blocked.card || JSON.stringify(N.record(st, {})) !== JSON.stringify(st)) f.push('a blocked moment changes no state'); if (!N.decide(st, hub(4)).card) f.push('still due at the next clear hub'); }
// 4. signed-in and unknown callers never see it
[{ guest: false, matches: 50, screen: 'hub', nightOver: true }, { matches: 50, screen: 'hub', nightOver: true }, { guest: 'yes', matches: 50, screen: 'hub', nightOver: true }, null, undefined, 5, 'x'].forEach(c => { const d = N.decide(N.restore(null), c); if (d.card || d.pill) f.push('only a clear guest sees it: ' + JSON.stringify(c)); });
[-1, 3.5, NaN, Infinity, '3', null, undefined].forEach(m => { const d = N.decide(N.restore(null), { guest: true, matches: m, screen: 'hub', nightOver: true }); if (d.card || d.pill) f.push('bad match count ' + m + ' shows nothing'); });
// 5. no nag: a reload at the same match, a repeated show, a tap that does not sign in
{ let st = N.record(N.restore(null), { type: 'shown', matches: 3 }); if (N.decide(st, hub(3)).card || N.decide(st, hub(5)).card || !N.decide(st, hub(6)).card) f.push('after a show it waits 3 more finished matches, even across a reload');
  st = N.record(st, { type: 'signInTapped' }); st = N.record(st, { type: 'signInTapped' }); if (N.decide(st, hub(5)).card) f.push('tapping Sign in then cancelling must not bring the card back early');
  if (N.decide(N.restore({ v: 1, n: 3, last: 16, dismissed: 3, taps: 0 }), hub(999)).card) f.push('after 3 cards: never'); }
// 6. restore cleans untrusted saves (and cannot be used to reset the cap)
const dirty = N.restore({ v: 1, n: 999, last: -5, dismissed: 'x', taps: 1e9, stop: true, evil: 1, cid: '<b>' }); if (dirty.n !== 3 || dirty.last !== 0 || dirty.dismissed !== 0 || dirty.taps !== 99 || dirty.evil !== undefined || 'stop' in dirty || dirty.cid !== null || dirty.mute !== false) f.push('restore clamps and drops unknown fields: ' + JSON.stringify(dirty));
if (JSON.stringify(N.restore('junk')) !== JSON.stringify(N.restore(null)) || JSON.stringify(N.restore({ v: 2, n: 3 })) !== JSON.stringify(N.restore(null))) f.push('restore of junk or a wrong version starts clean');
// 7. GUEST KEEPS THEIR CAREER: no outcome, known or not, ever deletes the guest career or overwrites an account's
N.OUTCOMES.concat(['wat', undefined, null, 5, '', {}]).forEach(o => { const p = N.planSignIn(o); if (p.guestCareerDeleted !== false || p.accountCareerOverwritten !== false || p.blocksPlay !== false) f.push('sign-in outcome ' + o + ' must never delete or overwrite or block play'); });
if (N.planSignIn('existing-account').guestCareer !== 'kept-on-phone' || N.planSignIn('existing-account').notice !== 'guestKept') f.push('an account that already has a career wins, the guest career waits on the phone with the notice');
if (N.planSignIn('new-account-keep').guestCareer !== 'copied-to-account' || N.planSignIn('new-account-fresh').guestCareer !== 'kept-on-phone') f.push('new account paths keep the guest career');
if (N.planSignIn('cancelled').prompt !== 'schedule' || N.planSignIn('failed').prompt !== 'schedule' || N.planSignIn('wat').outcome !== 'failed' || N.planSignIn('wat').prompt !== 'schedule') f.push('cancelled, failed or unknown sign-in changes nothing and the schedule goes on');
['new-account-keep', 'new-account-fresh', 'existing-account'].forEach(o => { if (N.planSignIn(o).prompt !== 'off') f.push(o + ': the prompt is off once signed in'); });
// 8. the model never changes a career: state holds counters only, and a sign-in or sign-out changes no counter
let g = N.record(N.record(N.restore(null), { type: 'shown', matches: 3 }), { type: 'notNow' }); const gs = JSON.stringify(g);
if (JSON.stringify(N.record(g, { type: 'signedIn', outcome: 'existing-account' })) !== gs || JSON.stringify(N.record(g, { type: 'signedOut' })) !== gs) f.push('signing in or out changes no counter: the guest schedule picks up where it was');
Object.keys(g).forEach(k => { if (['v', 'n', 'last', 'dismissed', 'taps', 'mute', 'cid'].indexOf(k) < 0) f.push('state field ' + k + ' is not a counter'); });
if (N.decide(g, { guest: false, matches: 50, screen: 'hub', nightOver: true }).card) f.push('signed-in: no card');
// 8b. ChatGPT review (8.7/10): permanent dismissal, new career or falling count restarts the schedule, duplicate shown, restore of odd saves
{ let m = N.record(N.restore(null), { type: 'shown', matches: 3 }); m = N.record(m, { type: 'dontAsk' }); const d = N.decide(m, hub(50)); if (d.card || !d.pill || d.why !== 'muted' || N.nextCardAt(m) !== null) f.push("Don't remind me again: no more cards, the pill stays");
  const old = N.record(N.restore(null), { type: 'shown', matches: 13, cid: 'season4' }); const old2 = N.record(old, { type: 'shown', matches: 13, cid: 'season4' }); if (old2.n !== old.n) f.push('a duplicate shown counts once');
  const wiped = { guest: true, matches: 3, screen: 'hub', nightOver: true, cid: 'season5' }; if (!N.decide(Object.assign({}, old, { n: 3, last: 13 }), wiped).card) f.push('a new career (new season, new cid) starts a fresh schedule: card due at its match 3');
  if (!N.decide({ v: 1, n: 3, last: 13, dismissed: 3, taps: 0, mute: false, cid: null }, { guest: true, matches: 3, screen: 'hub', nightOver: true }).card) f.push('a match count that went down (wipe) restarts the schedule even with no cid');
  const mu = N.record(N.record(N.restore(null), { type: 'dontAsk' }), { type: 'shown', matches: 3, cid: 'a' }); const mu2 = N.decide(Object.assign({}, mu, { cid: 'a' }), { guest: true, matches: 3, screen: 'hub', nightOver: true, cid: 'b' }); if (mu2.card) f.push('mute survives a new career: the player said no');
  if (N.decide(N.restore({ v: 1, n: 2 }), hub(3)).card !== true && N.nextCardAt(N.restore({ v: 1, n: 2 })) !== 10) f.push('restore with missing fields is consistent');
  if (N.restore({ v: 1, n: 0, last: 9 }).last !== 0) f.push('restore: last without a shown card is dropped');
  if (N.decide(N.restore({ v: 1, n: 1, last: 3, cid: 'a' }), { guest: true, matches: 6, screen: 'hub', nightOver: true, cid: 'a' }).card !== true) f.push('same career, due at 6'); }
// 9. purity: nothing mutated, no save, clock, randomness, network or DOM in the source
const st0 = JSON.stringify(g), cx = hub(9); N.decide(g, cx); N.record(g, { type: 'shown', matches: 9 }); if (JSON.stringify(g) !== st0 || JSON.stringify(cx) !== JSON.stringify(hub(9))) f.push('state and ctx are never mutated');
const src = fs.readFileSync(path.join(dir, 'tc/s4savenudge.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); if (/persist\(|localStorage|\bS\.|career\(|Math\.random|Date\.now|new Date|fetch\(|XMLHttp|document\.|window\.|\.bank|delete /.test(src)) f.push('the model must stay pure and never touch a career: no save, clock, randomness, network, DOM, bank or delete');
// 10. copy (spec 141): exact words, and no promise of a sync before sign-in
if (N.COPY.title !== 'Keep your career safe' || N.COPY.primary !== 'Sign in to save' || N.COPY.secondary !== 'Not now' || N.COPY.pill !== 'Career not backed up. Sign in to save it.' || !/only lives on this phone/.test(N.COPY.body)) f.push('copy matches spec 141');
if (/sync|across devices/i.test(JSON.stringify(N.COPY))) f.push('the copy must not promise syncing before sign-in');
// 11. Producer 9 Dec: Engine's 3, +3, +10, stop; only after a completed night; dismissible; the guest-kept notice is Engine's words
{ const mid = { guest: true, matches: 3, screen: 'hub' }, d = N.decide(N.restore(null), mid); if (d.card || d.why !== 'night-not-over' || !d.pill) f.push('mid-night (nightOver not true): no card, the quiet pill stays', d);
  if (N.decide(N.restore(null), Object.assign({}, mid, { nightOver: false })).card) f.push('nightOver false: no card');
  const later = N.decide(N.restore(null), { guest: true, matches: 5, screen: 'hub', nightOver: true }); if (!later.card) f.push('a card that was due mid-night shows at the next completed night, with no state change');
  let st = N.restore(null); st = N.record(st, { type: 'shown', matches: 5 }); if (N.nextCardAt(st) !== 8) f.push('the gap counts from the match it was SHOWN at (5 + 3 = 8)'); st = N.record(st, { type: 'shown', matches: 8 }); if (N.nextCardAt(st) !== 18) f.push('then +10'); st = N.record(st, { type: 'shown', matches: 18 }); if (N.nextCardAt(st) !== null || N.decide(st, hub(500)).card) f.push('then stop (3 prompts at most)');
  if (N.MAX_CARDS !== 3 || N.FIRST !== 3 || N.GAPS.join() !== '3,10') f.push('constants'); }
{ const G = N.COPY.guestKept; if (G.title !== 'Your guest career is safe' || G.lines.join(' ') !== 'Your account career is now active. Your guest career is still saved on this device. Sign out to return to it.' || G.button !== 'Continue') f.push("guest-kept notice is Engine's words (eng-save-guard b0c064c1)"); if (N.planSignIn('existing-account').notice !== 'guestKept') f.push('existing-account plan carries the guestKept notice'); }
if (f.length) { console.log('s4-savenudge FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-savenudge PASS');
