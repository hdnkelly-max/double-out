/* TOPS "Keep your career safe" prompt model (Career, 9 Dec; spec: claude/engine/141-save-your-progress-prompt-spec-8dec.md from Engine, Experience draws it).
   PURE: no DOM, no save, no network, no clock. The caller passes in what it knows (finished matches, the screen, whether anything is on top) and keeps the small
   state object this returns wherever the guest save lives (`guestNudge`). Nothing here touches a career, a season, a bank or a sign-in.
   WHEN
   - Guests only (a signed-in player never sees it).
   - CARD: the first time after the 3rd finished match (win or loss), then 3 finished matches after that showing, then 10 after the next, MAX_CARDS (3) in all, then never again (Engine's 3, +3, +10, stop).
     Only once a night is over (ctx.nightOver): never between two matches of one event.
     Counting from the last time it was shown (not from the tap) means a reload, a crash or a dismissal can never bring it back early, and it can never nag on every visit.
   - Never during a match, and never over the walk-on, a result screen, a reward celebration, the level-up queue or any other overlay: the caller says so with ctx.screen and ctx.overlay.
     It is only ever offered on the hub (ctx.screen 'hub'). If the moment is wrong the card is simply not due YET and is offered the next time the hub is clear (state does not change).
   - PILL: a one-line, always-there reminder on the hub while the career is a guest career and past match 3. It does not interrupt anything and never counts as a nag.
   GUEST KEEPS THEIR CAREER (the guarantee): nothing in this module deletes, overwrites or resets a career. planSignIn(outcome) tells the caller what must be true after a sign-in and, for EVERY
   outcome including an unknown one, guestCareerDeleted is false. The merge itself (Keep it / Start fresh, an account that already has a career wins and the guest career stays on the phone with the
   one-time notice) is Engine's (eng-save-guard); this model only decides what the prompt does next and promises the guest data is never its job to remove.
   COPY is Engine's (spec 141). Experience may tweak it. It never promises a sync before sign-in.
   API: decide(state, ctx) > { card, pill, why };  record(state, event) > new state;  restore(raw) > clean state;  nextCardAt(state) > match number or null;  planSignIn(outcome);
        events: { type: 'shown', matches, cid? } | 'notNow' | 'dontAsk' | 'signInTapped' | 'signedIn' (outcome) | 'signedOut'.
   ctx: { guest (true when no signed-in account), nightOver (true when no event is in progress), matches (finished matches in this career), cid (a stable id for this career, so a new season starts a new schedule), screen, inMatch, overlay }
   CALLER RULES (Experience): record 'shown' the moment the card becomes visible, before the player does anything, so a crash or a reload cannot bring it back early. Offer 'Don't remind me again' (dontAsk)
   on the card from the second showing. The pill is muted text: no animation, no red badge. */
(function (root) {
  'use strict';
  const FIRST = 3, GAPS = Object.freeze([3, 10]), MAX_CARDS = 3;   // Engine's schedule (spec 141, chosen by Producer 9 Dec): 3, then +3, then +10, then stop
  const COPY = Object.freeze({
    guestKept: Object.freeze({ title: 'Your guest career is safe', lines: Object.freeze(['Your account career is now active.', 'Your guest career is still saved on this device.', 'Sign out to return to it.']), button: 'Continue' }),   // Engine's eng-save-guard notice (b0c064c1), shown once per account
    title: 'Keep your career safe',
    body: 'Your career only lives on this phone right now. Sign in and it saves to your account, so a phone change or a cleared browser can’t lose it.',
    primary: 'Sign in to save', secondary: 'Not now', pill: 'Career not backed up. Sign in to save it.' });
  const OUTCOMES = Object.freeze(['new-account-keep', 'new-account-fresh', 'existing-account', 'cancelled', 'failed']);
  const isInt = v => typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 0;
  const fresh = () => ({ v: 1, n: 0, last: 0, dismissed: 0, taps: 0, mute: false, cid: null });
  const cidOk = v => typeof v === 'string' && /^[A-Za-z0-9_:.-]{1,40}$/.test(v);
  const clean = x => { const s = fresh(); if (!x || typeof x !== 'object' || x.v !== 1) return s; s.n = isInt(x.n) ? Math.min(x.n, MAX_CARDS) : 0; s.last = isInt(x.last) ? x.last : 0; s.dismissed = isInt(x.dismissed) ? Math.min(x.dismissed, MAX_CARDS) : 0; s.taps = isInt(x.taps) ? Math.min(x.taps, 99) : 0; s.mute = x.mute === true; s.cid = cidOk(x.cid) ? x.cid : null; if (s.n === 0) s.last = 0; return s; };
  const restore = clean;
  // A new career (a new season wipes the career, so a guest starts again) or a match count that went DOWN is a new schedule: the old counters would strand the card
  // behind a match number the new career may never reach. The caller passes ctx.cid (any stable id for this career); without it only a falling count is noticed.
  function rebase(state, ctx) { const s = clean(state), c = ctx && typeof ctx === 'object' ? ctx : {}; const other = cidOk(c.cid) && s.cid !== null && s.cid !== c.cid;
    if (other || (isInt(c.matches) && c.matches < s.last)) { const r = fresh(); r.mute = s.mute; r.cid = cidOk(c.cid) ? c.cid : null; return r; }   // 'Don't remind me again' is the player's word and survives
    if (cidOk(c.cid) && s.cid === null) s.cid = c.cid; return s; }
  // the match number at which the next card is due, or null when there will be none
  function nextCardAt(state) { const s = clean(state); if (s.mute || s.n >= MAX_CARDS) return null; return s.n === 0 ? FIRST : s.last + GAPS[s.n - 1]; }
  function decide(state, ctx) {
    const s = rebase(state, ctx), c = ctx && typeof ctx === 'object' ? ctx : {}, off = (why) => ({ card: false, pill: false, why });
    if (c.guest !== true) return off('signed-in');   // anything but a clear guest: say nothing
    if (!isInt(c.matches)) return off('bad-matches');
    const clear = c.screen === 'hub' && c.inMatch !== true && c.overlay !== true;
    const pill = clear && c.matches >= FIRST;   // always there on the hub once the 3rd match is done
    if (s.mute) return { card: false, pill, why: 'muted' };   // "Don't remind me again": no more cards, the quiet pill stays
    if (s.n >= MAX_CARDS) return { card: false, pill, why: 'max-cards' };
    const due = nextCardAt(s);
    if (c.matches < due) return { card: false, pill, why: 'not-due' };
    if (clear && c.nightOver !== true) return { card: false, pill, why: 'night-not-over' };   // only after a completed night (ChatGPT): never between two matches of one night. Not stated = not over
    if (!clear) return { card: false, pill: false, why: c.inMatch === true ? 'in-match' : c.overlay === true ? 'overlay' : 'not-hub' };   // due, but not now: nothing recorded, offered at the next clear hub
    return { card: true, pill, why: 'due' };
  }
  function record(state, ev) {
    let s = clean(state); if (!ev || typeof ev.type !== 'string') return s;
    if (ev.type === 'shown' || ev.type === 'notNow' || ev.type === 'dontAsk') s = rebase(s, ev);   // the event carries the same matches and cid the screen had
    if (ev.type === 'shown') { if (!isInt(ev.matches)) return s; if (s.n > 0 && ev.matches === s.last) return s;   // a duplicate 'shown' (double render, a retried write) counts once
      s.n = Math.min(MAX_CARDS, s.n + 1); s.last = ev.matches; if (cidOk(ev.cid)) s.cid = ev.cid; return s; }
    if (ev.type === 'dontAsk') { s.mute = true; return s; }
    if (ev.type === 'notNow') { s.dismissed = Math.min(MAX_CARDS, s.dismissed + 1); return s; }
    if (ev.type === 'signInTapped') { s.taps = Math.min(99, s.taps + 1); return s; }
    if (ev.type === 'signedIn') return s;   // signed-in state is the caller's: decide() then sees ctx.guest false and shows nothing. A cancelled or failed sign-in leaves the schedule alone
    if (ev.type === 'signedOut') return s;   // back to the guest career: the same counters pick up where they were
    return s;
  }
  // what must be true after a sign-in attempt. The guest career is never deleted, whatever happens.
  function planSignIn(outcome) {
    const known = OUTCOMES.indexOf(outcome) >= 0, o = known ? outcome : 'failed';
    const plan = { outcome: o, guestCareerDeleted: false, accountCareerOverwritten: false, prompt: 'off', notice: null, blocksPlay: false };
    if (o === 'new-account-keep') { plan.guestCareer = 'copied-to-account'; plan.prompt = 'off'; }
    else if (o === 'new-account-fresh') { plan.guestCareer = 'kept-on-phone'; plan.prompt = 'off'; }
    else if (o === 'existing-account') { plan.guestCareer = 'kept-on-phone'; plan.prompt = 'off'; plan.notice = 'guestKept'; }   // the account's own career wins; the guest one waits on the phone
    else { plan.guestCareer = 'untouched'; plan.prompt = 'schedule'; }   // cancelled, failed or unknown: nothing changed, the schedule goes on
    return plan;
  }
  const API = { FIRST, GAPS, MAX_CARDS, COPY, OUTCOMES, decide, record, restore, nextCardAt, planSignIn };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_SAVENUDGE = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
