/* TOPS first-dart-in-30-seconds onboarding state model (Career, 8 Dec; Experience draft claude/experience/onboarding-flow-draft-8dec.md).
   PURE: no DOM, no save, no network, no clock. The caller (Experience) passes timestamps in, keeps the returned state wherever it likes, and draws view(state).
   Nothing here is persistent game data: it never touches a career, a season or a save. It holds only where this player is in the first-run flow.
   Flow:   title (welcome) > name > preset > tutorial > match > recap > setup cards (signin, darts, double, walkon, one at a time) > done
   Budget: the first dart should land within 30 s of the first tap (BUDGET_MS). Three or four taps get there; every optional decision is AFTER match one.
   Skip rules (each is recorded in state.skipped with its reason, so Experience can measure drop-off and never nags again inside this flow):
   - Not a new player (circuit history, a live match or any dart thrown): the whole flow is done at once ('returning'). The title's 'Played before? Sign in' does the same.
   - name: skipped when a valid name is already known ('prefilled'); the player can also skip it (default name You).
   - preset: skipped when the player already has a COMPLETE, usable look from the old creator (ctx.hasLook true; a half-made one is false, so they still pick; nobody loses look data); the player can skip it (default Ray).
   - tutorial: always skippable. The first match then shows the throw hint instead (view.hint). Not mandatory.
   - signin card: skipped when already signed in. First career runs on a guest save (state.guest) and upgrades on sign-in (Engine's save safety net owns the merge).
   - darts, double, walkon cards: skippable ('Not now'), each falls back to a free default. Defaults are free; nothing is bought here.
   NO ADVANTAGE: every default is free, and a darts or walk-on choice is accepted only if it is the free default or is in the caller's own allowed list
   (ctx.allowed.darts / ctx.allowed.walkOn, built from what the player already owns). The model prices nothing, grants nothing and unlocks nothing. Presets are looks only.
   API: start(ctx) > state;  next(state, action) > new state (never mutates);  view(state);  metrics(state);  restore(raw, ctx);  enabled({query, stored}) for the flag.
   action: { type, at, data? } where type is continue | skip | back | signIn | signedIn | dart | matchEnd | customise. at = caller's ms clock (monotonic; a lower number is clamped). */
(function (root) {
  'use strict';
  const FLAG = Object.freeze({ name: 'ob30', query: 'ob30', storageKey: 'tops_ob30' });   // ?ob30=1 / ?ob30=0 sets it for the device; default off
  const BUDGET_MS = 30000;
  const STEPS = Object.freeze(['title', 'name', 'preset', 'tutorial', 'match', 'recap', 'signin', 'darts', 'double', 'walkon', 'done']);
  const FIRST30 = Object.freeze(['title', 'name', 'preset', 'tutorial']);   // everything the player does before the first dart
  const SETUP = Object.freeze(['signin', 'darts', 'double', 'walkon']);
  const PRESETS = Object.freeze(['ray', 'kai', 'tama', 'dazza', 'mia']);
  const DEFAULTS = Object.freeze({ name: 'You', preset: 'ray', double: 20, darts: 'harrows_club_brass', walkOn: 'house' });
  const DOUBLES = Object.freeze(Array.from({ length: 20 }, (_, i) => i + 1).concat([25]));   // D1 to D20, 25 = bullseye
  const ID = /^[a-z0-9_]{1,40}$/;
  const NAME_MAX = 14;   // the creator's own limit (body4.html)
  const isNum = v => typeof v === 'number' && isFinite(v);

  // names: collapse spaces, drop control characters and markup characters, 1 to 14 characters, or null
  function cleanName(v) {
    if (typeof v !== 'string') return null;
    const s = v.replace(/[\u0000-\u001f\u007f<>&"]/g, '').replace(/\s+/g, ' ').trim();
    const s2 = Array.from(s).slice(0, NAME_MAX).join('').trim();   // by whole characters, never splitting an emoji or an accent
    return s2 ? s2 : null;
  }
  function enabled(src) {   // flag: an explicit ?ob30=1/0 wins, else the stored device value
    const q = src && src.query, s = src && src.stored;
    if (q === '1') return true; if (q === '0') return false; return s === '1';
  }
  const list = (ctx, k) => { const a = ctx && ctx.allowed && ctx.allowed[k]; return Array.isArray(a) ? a.filter(x => typeof x === 'string' && ID.test(x)) : []; };
  const stamp = (st, at) => { const t = isNum(at) ? at : st.last; return Math.max(st.last, t < 0 ? 0 : t); };

  function fresh(ctx, at) {
    return { v: 1, step: 'title', started: null, last: isNum(at) ? Math.max(0, at) : 0, firstDartAt: null, firstDartIn: null, at: {}, choices: {}, skipped: [], done: [], reason: null, guest: !(ctx && ctx.signedIn), signedIn: !!(ctx && ctx.signedIn), customise: false, tutorialSkipped: false,
      known: { name: cleanName(ctx && ctx.knownName), hasLook: !!(ctx && ctx.hasLook) }, allowed: { darts: list(ctx, 'darts'), walkOn: list(ctx, 'walkOn') } };
  }
  function finish(st, reason, at) { st.step = 'done'; st.reason = reason; st.at.done = at; return st; }
  function start(ctx, at) {
    const st = fresh(ctx, at);
    if (ctx && ctx.isNew === false) return finish(st, 'returning', st.last);   // anyone who has played: nothing to show
    return st;
  }
  const clone = st => JSON.parse(JSON.stringify(st));
  const skip = (st, step, why) => { if (st.skipped.every(s => s.step !== step)) st.skipped.push({ step, why }); };
  const complete = (st, step) => { if (st.done.indexOf(step) < 0) st.done.push(step); };

  // where to go after a first-30 step, applying the skip rules
  function after(st, step, at) {
    let nx = STEPS[STEPS.indexOf(step) + 1];
    if (nx === 'name' && st.known.name) { st.choices.name = st.known.name; skip(st, 'name', 'prefilled'); nx = 'preset'; }
    if (nx === 'preset' && st.known.hasLook) { skip(st, 'preset', 'hasLook'); nx = 'tutorial'; }
    if (nx === 'signin' && st.signedIn) { skip(st, 'signin', 'signedIn'); nx = 'darts'; }
    if (nx === 'done') { st.step = 'done'; st.reason = 'complete'; st.at.done = at; return st; }
    st.step = nx; st.at[nx] = at; return st;
  }

  function next(state, action) {
    if (!state || typeof state !== 'object' || !action || typeof action.type !== 'string') return state;
    if (state.step === 'done') return state;   // finished or never started: nothing moves it
    const st = clone(state), at = stamp(st, action.at), t = action.type, d = action.data || {}; st.last = at;
    const step = st.step;
    if (st.started === null && step === 'title' && t === 'continue') st.started = at;   // the clock starts at the first tap
    // leave the whole flow: a returning player signs in from the title (or a mid-flow sign-in cancels the welcome)
    if (t === 'signIn' && step === 'title') return finish(st, 'returning', at);
    if (t === 'signedIn') {   // idempotent: a late or repeated callback changes nothing. d.hasCareer = the account already has a career: it wins, onboarding is over and nothing of the guest defaults is applied (Engine's save safety net owns the merge)
      if (state.signedIn) return state;
      st.signedIn = true; st.guest = false;
      if (d.hasCareer === true) { st.reason = 'existing-account'; return finish(st, 'existing-account', at); }
      if (step === 'signin') { complete(st, 'signin'); return after(st, 'signin', at); } return st; }
    if (t === 'customise' && step === 'preset') { st.customise = !st.customise; return st; }
    if (t === 'dart') {   // the first RELEASED dart (the caller sends it on release, never for an aim or an aborted throw); recorded once, with where it landed
      if ((step === 'tutorial' || step === 'match') && st.firstDartAt === null) { st.firstDartAt = at; st.firstDartIn = step; } return st; }
    if (t === 'matchEnd') { if (step === 'match') { complete(st, 'match'); return after(st, 'match', at); } return st; }
    if (t === 'back') {
      if (step === 'name') { st.step = 'title'; return st; }
      if (step === 'preset') { st.step = st.known.name ? 'title' : 'name'; return st; }
      return st; }   // nothing after the preset goes back: the match has begun
    if (t === 'skip') {
      if (step === 'title' || step === 'match' || step === 'recap') return st;   // a skip means nothing there
      if (step === 'name') { st.choices.name = DEFAULTS.name; skip(st, 'name', 'player'); return after(st, 'name', at); }
      if (step === 'preset') { st.choices.preset = DEFAULTS.preset; skip(st, 'preset', 'player'); return after(st, 'preset', at); }
      if (step === 'tutorial') { st.tutorialSkipped = true; skip(st, 'tutorial', 'player'); return after(st, 'tutorial', at); }
      if (SETUP.indexOf(step) >= 0) { skip(st, step, 'player'); return after(st, step, at); }
      return st; }
    if (t === 'continue') {
      if (step === 'title') { complete(st, 'title'); return after(st, 'title', at); }
      if (step === 'name') { const n = cleanName(d.name); if (!n) { st.error = 'name'; return st; } delete st.error; st.choices.name = n; complete(st, 'name'); return after(st, 'name', at); }
      if (step === 'preset') { if (PRESETS.indexOf(d.preset) < 0) { st.error = 'preset'; return st; } delete st.error; st.choices.preset = d.preset; complete(st, 'preset'); return after(st, 'preset', at); }
      if (step === 'tutorial') { complete(st, 'tutorial'); return after(st, 'tutorial', at); }
      if (step === 'match') return st;   // the match ends with matchEnd
      if (step === 'recap') { complete(st, 'recap'); return after(st, 'recap', at); }
      if (step === 'signin') { complete(st, 'signin'); return after(st, 'signin', at); }   // the sign-in itself arrives later as signedIn
      if (step === 'darts' || step === 'walkon') {
        const key = step === 'darts' ? 'darts' : 'walkOn', pool = st.allowed[key], v = d[key];
        if (typeof v !== 'string' || !ID.test(v) || (v !== DEFAULTS[key] && pool.indexOf(v) < 0)) { st.error = key; return st; }   // only the free default or something the caller says they own
        delete st.error; st.choices[key] = v; complete(st, step); return after(st, step, at); }
      if (step === 'double') { if (DOUBLES.indexOf(d.double) < 0) { st.error = 'double'; return st; } delete st.error; st.choices.double = d.double; complete(st, 'double'); return after(st, 'double', at); }
    }
    return st;
  }

  // the effective choices at any time: what the player picked, else the free default (so the match can always start)
  function effective(state) {
    const c = (state && state.choices) || {};
    return { name: c.name || DEFAULTS.name, preset: c.preset || DEFAULTS.preset, double: c.double || DEFAULTS.double, darts: c.darts || DEFAULTS.darts, walkOn: c.walkOn || DEFAULTS.walkOn };
  }
  // what to draw. Copy belongs to Experience: these are keys, not words. Red is for the next step only.
  function view(state) {
    const step = state.step, i = STEPS.indexOf(step), inFirst = FIRST30.indexOf(step) >= 0;
    const first = STEPS.slice(0, 4).filter(s => !(s === 'name' && state.known.name) && !(s === 'preset' && state.known.hasLook));
    const key = { title: ['startCareer', 'signIn'], name: ['continue', 'skip'], preset: ['continue', 'skip'], tutorial: ['throw', 'skip'], match: [null, null], recap: ['continue', null], signin: ['signIn', 'notNow'], darts: ['save', 'notNow'], double: ['save', 'notNow'], walkon: ['save', 'notNow'], done: [null, null] }[step];
    return { step, index: i, phase: step === 'done' ? 'done' : inFirst ? 'first30' : step === 'match' ? 'match' : step === 'recap' ? 'recap' : 'setup',
      primary: key[0], secondary: key[1], canSkip: ['name', 'preset', 'tutorial'].concat(SETUP).indexOf(step) >= 0, canBack: step === 'name' || step === 'preset',
      progress: inFirst ? { of: first.length, at: first.indexOf(step) + 1 } : null,   // dots for the first 30 s only; no progress bar after the match
      hint: state.tutorialSkipped && step === 'match', customise: state.customise, error: state.error || null, choices: effective(state), presets: PRESETS, guest: state.guest, redOn: 'primary' };
  }
  function metrics(state) {
    const s = state.started, f = state.firstDartAt, t = f !== null && s !== null ? f - s : null;
    return { timeToFirstDartMs: t, firstDartIn: state.firstDartIn || null,   // 'tutorial' or 'match': report them apart
       withinBudget: t === null ? null : t <= BUDGET_MS, budgetMs: BUDGET_MS, step: state.step, reason: state.reason, skipped: state.skipped.slice(), stepAt: Object.assign({}, state.at),
      dropOff: state.step !== 'done' ? state.step : null };   // where a player who left was last seen
  }
  const remainingMs = (state, now) => state.started === null || !isNum(now) ? BUDGET_MS : Math.max(0, BUDGET_MS - Math.max(0, now - state.started));
  // untrusted saved state (storage, the cloud): rebuild a clean one or start over. Never trusts a step the player could not have reached.
  function restore(raw, ctx, at) {
    if (ctx && ctx.isNew === false) return start(ctx, at);
    if (!raw || typeof raw !== 'object' || raw.v !== 1 || STEPS.indexOf(raw.step) < 0) return start(ctx, at);
    const st = fresh(ctx, at); st.step = raw.step; st.reason = typeof raw.reason === 'string' ? raw.reason.slice(0, 20) : null;
    ['started', 'firstDartAt'].forEach(k => { st[k] = isNum(raw[k]) && raw[k] >= 0 ? raw[k] : null; });
    st.last = isNum(raw.last) && raw.last >= 0 ? raw.last : st.last; st.tutorialSkipped = !!raw.tutorialSkipped; st.customise = false;
    const c = raw.choices || {}, nm = cleanName(c.name); if (nm) st.choices.name = nm;
    if (PRESETS.indexOf(c.preset) >= 0) st.choices.preset = c.preset;
    if (DOUBLES.indexOf(c.double) >= 0) st.choices.double = c.double;
    if (typeof c.darts === 'string' && ID.test(c.darts) && (c.darts === DEFAULTS.darts || st.allowed.darts.indexOf(c.darts) >= 0)) st.choices.darts = c.darts;   // an item no longer owned falls back to the free default
    if (typeof c.walkOn === 'string' && ID.test(c.walkOn) && (c.walkOn === DEFAULTS.walkOn || st.allowed.walkOn.indexOf(c.walkOn) >= 0)) st.choices.walkOn = c.walkOn;
    st.done = Array.isArray(raw.done) ? raw.done.filter(s => STEPS.indexOf(s) >= 0) : [];
    st.skipped = Array.isArray(raw.skipped) ? raw.skipped.filter(o => o && STEPS.indexOf(o.step) >= 0).map(o => ({ step: o.step, why: String(o.why || '').slice(0, 20) })) : [];
    if (st.step === 'name' && st.known.name) st.step = 'preset';   // now prefilled
    // prerequisites: nothing after the match is reachable unless the match was finished (a corrupted save cannot jump to recap or done)
    const late = ['recap', 'signin', 'darts', 'double', 'walkon'].indexOf(st.step) >= 0 || (st.step === 'done' && st.reason === 'complete');
    if (late && st.done.indexOf('match') < 0) { st.step = st.firstDartAt !== null ? 'match' : 'tutorial'; st.reason = null; }
    if (st.step === 'match' && st.firstDartAt === null && st.done.indexOf('tutorial') < 0 && !st.tutorialSkipped) st.step = 'tutorial';
    if (st.step === 'preset' && st.known.hasLook) st.step = 'tutorial';
    st.firstDartIn = raw.firstDartIn === 'tutorial' || raw.firstDartIn === 'match' ? raw.firstDartIn : null;
    return st;
  }
  const API = { FLAG, BUDGET_MS, STEPS, FIRST30, SETUP, PRESETS, DEFAULTS, DOUBLES, NAME_MAX, enabled, cleanName, start, next, view, effective, metrics, remainingMs, restore };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_ONBOARD = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
