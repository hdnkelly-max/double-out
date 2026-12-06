/* S4 sponsor move-out offer: WHEN it fires (Career, doc 123 section A). Pure rules, no DOM, never writes the save.
   The offer shows the Lodge and the Penthouse side by side, one way out of the Tui shed (tc/s4house.js moveOffer draws it and tc/home.js setAlt saves the pick).
     TOPS_MOVEOFFER.due(ctx) -> { offer:boolean, why:string, key:string }
       ctx = { here:'shed'|..., io:'int'|'ext', level:number, sponsorId:string|null, sheetOpen:boolean, midMatch:boolean }
     TOPS_MOVEOFFER.shown(key)  call when the sheet is drawn: that key is not asked again this page load (a "Not yet" = not now)
     TOPS_MOVEOFFER.reset()     forget what was shown (tests)
   Rules:
     1 only from the Tui shed, indoors, no sheet already open, never mid-match
     2 level 2 or more AND a signed sponsor (the sponsor earns the offer); fallback level 3 with no sponsor so a player who never signs is not stuck
     3 key = level + sponsor: after a "Not yet" it asks again only when the key changes (a promotion or a new sponsor signing), else not this page load
   Session only: no save field, no migration. Money, stats and opponent averages are not touched. */
(function (root) {
  'use strict';
  const MIN_SPONSOR_LV = 2, MIN_FALLBACK_LV = 3; let seen = Object.create(null);
  const lvOf = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 99) : 0; };
  const sidOf = v => typeof v === 'string' && v ? v : null;
  const keyOf = c => lvOf(c && c.level) + '|' + (sidOf(c && c.sponsorId) || '-');
  function due(ctx) {
    const c = ctx && typeof ctx === 'object' ? ctx : {}, key = keyOf(c), no = why => ({ offer: false, why, key });
    if (c.here !== 'shed') return no('not in the shed');
    if (c.io !== 'int') return no('not indoors');
    if (c.midMatch) return no('mid match');
    if (c.sheetOpen) return no('a sheet is open');
    const lv = lvOf(c.level), sid = sidOf(c.sponsorId);
    if (sid ? lv < MIN_SPONSOR_LV : lv < MIN_FALLBACK_LV) return no(sid ? 'level too low' : 'no sponsor and level too low');
    if (seen[key]) return no('already shown for this level and sponsor');
    return { offer: true, why: sid ? 'sponsor offer' : 'no sponsor fallback', key };
  }
  const API = { due, shown(key) { if (typeof key === 'string') seen[key] = 1; }, reset() { seen = Object.create(null); }, MIN_SPONSOR_LV, MIN_FALLBACK_LV, keyOf };
  root.TOPS_MOVEOFFER = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
