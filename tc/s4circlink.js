/* TOPS Home event link data hook (Career, 8 Dec; Producer: "a data hook so the Home event link can read the live event name and state for the 'View Circuit' label").
   READ ONLY and PURE: describe(t) turns the Home's own 'tonight' read (TOPS_S4HOUSE.tonight(), the shape tc/s4house.js builds from the Circuit) into one
   small object Experience can print. It never books, never pays, never writes a save and never changes what the Circuit offers. Nothing here is stored.
   describe(t) -> { state, name, where, line, week, next, cost, bank, after, canPlay, label, sub } where
     state  'live'    you are in an event (mid = at least one match played)      name, where, line (round v opponent), mid
            'open'    an event is on tonight and not booked yet                  name, where, cost, bank, after
            'rest'    nothing this week; next = the week of the next event (null = none left this season)
            'none'    events exist but none is affordable tonight                bank
            'idle'    no Circuit yet or bad input (a new player before the first booking): the link shows the plain label only
     label  always 'View Circuit' (the link's label; Experience owns any other copy)
     sub    one plain line to print under or beside the label, built only from the above: the event name and its state, or '' when there is nothing to say
     booked true only when you are in the event (state live). open is an offer, never a confirmed entry.
     canPlay true when the Home's main button can act now (live, or open with a known bank that covers a known entry), else false. Unknown money never implies affordable.
     sub is a fallback line only: Experience prints its own copy from the fields and no logic may parse sub
   read(root) -> describe(root.TOPS_S4HOUSE.tonight()) in the page, with every failure caught (never throws, never touches the DOM). */
(function (root) {
  'use strict';
  const LABEL = 'View Circuit';
  const STATES = Object.freeze(['live', 'open', 'rest', 'none', 'idle']);
  const FIELDS = Object.freeze(['state', 'name', 'where', 'line', 'mid', 'week', 'next', 'cost', 'bank', 'after', 'booked', 'canPlay', 'label', 'sub']);
  const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 60) : '';
  const num = v => typeof v === 'number' && isFinite(v) ? v : null;
  const money = n => '$' + Math.round(n).toLocaleString('en-US');   // en-US so a test and a phone print the same
  const base = state => ({ state, name: '', where: '', line: '', mid: false, week: null, next: null, cost: null, bank: null, after: null, booked: false, canPlay: false, label: LABEL, sub: '' });
  function describe(t) {
    if (!t || typeof t !== 'object') return base('idle');
    if ([t.live, t.rest, t.none].filter(x => x === true).length > 1) return base('idle');   // contradictory flags: say nothing rather than guess
    const o = base('idle'); o.week = num(t.week); o.bank = num(t.bank);
    if (t.live === true) {
      const name = str(t.ev); if (!name) return base('idle');
      o.state = 'live'; o.name = name; o.where = str(t.where); o.line = str(t.line, 80); o.mid = t.label === 'Continue event'; o.booked = true; o.canPlay = true;
      o.sub = name + (o.mid ? ' · in progress' : ' · you’re in'); return o; }
    if (t.rest === true) { o.state = 'rest'; o.next = num(t.next); o.sub = o.next != null ? 'Rest week · next event in week ' + o.next : 'Rest week · no more events this season'; return o; }
    if (t.none === true) { o.state = 'none'; o.sub = 'Nothing you can afford tonight'; return o; }
    const name = str(t.ev), cost = num(t.cost), bank = num(t.bank);
    if (name && cost != null && cost >= 0) { o.state = 'open'; o.name = name; o.where = str(t.where); o.cost = cost; o.after = bank != null ? bank - cost : null;
      /* after is worked out here, never trusted; a bad cost is not an open event (never shows a paid event as free) */
      o.canPlay = bank != null && bank >= cost;
      /* eligible to enter, NOT booked: booked stays false until the Circuit has the event live */
      o.sub = name + ' · ' + (o.cost ? 'entry ' + money(o.cost) : 'free entry'); return o; }
    return base('idle');
  }
  function read(r) {
    try { const R = r || (typeof window !== 'undefined' ? window : null), H = R && R.TOPS_S4HOUSE; return describe(H && typeof H.tonight === 'function' ? H.tonight() : null); } catch (e) { return base('idle'); }
  }
  const API = { LABEL, STATES, FIELDS, describe, read };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_CIRCLINK = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
