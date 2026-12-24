/* TOPS S4 PROMOTION CEREMONY, venue preview and milestone record (Builder, 14 Dec; backlog 45). ON by default.
   Kill switch: ?promo45=0 (held in sessionStorage 'tops_promo45' for that tab only, never localStorage; ?promo45=1 turns it back on).
   WHAT THE PLAYER SEES: on a PROMOTION card (the game's own #s3Sheet.s5promo, dressed by tc/s4set5.js and animated by tc/s4promo.js) two rows
   are added under the level ladder, after the slam has landed:
     - "Next venue": where the next event at the new level is played and that event's name, from the Circuit calendar (TIERS.venue is the old league's
       list, "Regional Super League" and so on, so it is only the fallback) and, when the file exists, its venue_t{n} card as a 56x56 crop (radius 8). The label chip
       is coloured by tier: 2 and 3 red, 4 ivory outline, 5 a thin red line, 6 gold (gold is only the Palace; 0 and 1 stay neutral).
     - "Milestone record": one line built only from the save: "Level 3 of 7" (left out when the ceremony's own crest already says it), events played, events won at the level just left. A number that is
       not known, or is zero, is left out. Never guessed.
   A drop down a level gets nothing (stays quiet). No audio of its own, no haptics. Reduced motion: the rows are simply there.
   SAFETY: never writes the save; adds no tap handler that can stop a tap (its one listener is passive, capture, and only reveals); the rows
   have pointer-events:none; if the existing animation never reports its end the rows appear after 2.8 s anyway; every step is in try/catch,
   nothing is thrown into the game; if anything is missing (no ladder, no TIERS) the card is left exactly as it was. */
(function (root) {
  'use strict';
  const KEY = 'tops_promo45';
  const IMG = 'assets/rb/';
  const MAXLV = 7;

  function readFlag(search, ss) {
    try {
      const q = new URLSearchParams(search || '').get('promo45');
      if (q === '0' || q === '1') { try { ss && ss.setItem(KEY, q); } catch (e) {} return q === '1'; }
      const v = ss && ss.getItem(KEY); return v !== '0';
    } catch (e) { return true; }
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lvlOf = i => (Number.isInteger(i) && i >= 0 && i < MAXLV) ? i : -1;
  // the tag style for a tier: red for 2-3, ivory outline 4, thin red line 5, gold only at the Palace (6)
  const tagClass = i => i === 2 || i === 3 ? 'red' : i === 4 ? 'ivory' : i === 5 ? 'line' : i === 6 ? 'gold' : 'plain';

  // the milestone words, from the circuit save only. hist = circuit.history, toI = the new level, fromI = the level just left.
  // Level always known (it is the card's own ladder). Events and wins omitted when unknown or zero.
  function record(hist, toI, fromI, tiers, levels, crest) {
    const out = []; const t = lvlOf(toI); if (t < 0) return out;
    if (!crest) out.push('Level ' + (t + 1) + ' of ' + MAXLV);
    if (Array.isArray(hist)) {
      const h = hist.filter(x => x && typeof x === 'object');
      if (h.length > 0) out.push(h.length + (h.length === 1 ? ' event played' : ' events played'));
      const f = lvlOf(fromI);
      if (f >= 0) { const w = h.filter(x => x.level === f && x.fin === 'W').length; if (w > 0) out.push(w + (w === 1 ? ' win' : ' wins') + ' at ' + tierName(f, tiers, levels)); }
    }
    return out;
  }
  // the level names on the card are the Circuit's (Pub, Club, Regional Opens); the old league's names are the fallback
  function tierName(i, T, L) { try { const l = L && L[i] && L[i].n; if (l) return String(l) + ' level'; const n = T && T[i] && T[i].n; return n ? String(n) : 'the last level'; } catch (e) { return 'the last level'; } }

  // where the next event at the new level is: { where, ev } or null. c = the circuit (already at the new level), C = TOPS_CIRCUIT. Reads only (a shallow copy).
  const local = w => String(w || '').replace(/\bHenderson RSA\b/g, 'Tūī Downs RSA');   // the same rule as the intro card and the score bug
  function nextStop(c, C, i) {
    try {
      if (!c || !C || typeof C.calendar !== 'function' || (c.level | 0) !== i) return null;
      /* the Palace: the card is about the World Championship, so that stage is named (as 'The stage'), not whichever floor event is on this week */
      if (i === 6 && C.eventOf) { const e = C.eventOf('worlds'); if (e && e.where) return { where: local(e.where), ev: e.n, label: 'The stage' }; }
      const w = typeof C.nextEventWeek === 'function' ? C.nextEventWeek(c) : c.week; if (w == null) return null;
      const e = C.calendar(Object.assign({}, c, { week: w })).filter(x => x && x.where && !x.invite)[0]; if (!e) return null;
      const where = local(e.where), ev = String(e.n || '').split(' · ')[0]; return where ? { where, ev: ev === where ? '' : ev } : null;
    } catch (e) { return null; }
  }
  function venueOf(i, T) { try { const v = T && T[i] && T[i].venue; return v ? String(v) : ''; } catch (e) { return ''; } }

  function rowsHtml(o) {   // o: { tier, venue, ev, label, facts[] }
    const t = o.tier, name = o.venue;
    let h = '';
    if (name) {
      h += '<div class="p45-row p45-v" data-tier="' + t + '"><span class="p45-img" aria-hidden="true"></span><div class="p45-tx">'
        + '<span class="p45-tag p45-' + tagClass(t) + '">' + esc(o.label || 'Next venue') + '</span><b>' + esc(name) + '</b>' + (o.ev ? '<small class="p45-ev">' + esc(o.ev) + '</small>' : '') + '</div></div>';
    }
    if (o.facts && o.facts.length) h += '<p class="p45-rec"><small>Milestone</small>' + o.facts.map(esc).join(' <i>&middot;</i> ') + '</p>';
    return h;
  }

  // dress one card. env = { reduce, now, setTimer, clearTimer, venueImg(tier, slot), tiers, circuit() }. Returns what it did, never throws.
  function dress(card, env) {
    try {
      if (!card || !card.classList || (card.dataset && card.dataset.p45)) return 'skip';
      if (!card.classList.contains('s5promo')) return card.classList.contains('s3-promo') ? 'wait' : 'skip';   // not dressed yet (tc/s4set5.js does that): look again shortly
      const lad = card.querySelector('.lad'), tag = card.querySelector('.tagp'); if (!lad || !tag) return 'wait';
      const kick = tag.textContent || '';
      if (!/promot/i.test(kick) || (tag.classList && tag.classList.contains('k'))) { card.dataset.p45 = 'quiet'; return 'quiet'; }   // a drop stays quiet
      const cells = lad.children ? Array.prototype.slice.call(lad.children) : []; let to = -1;
      cells.forEach((c, i) => { if (c.classList && c.classList.contains('now')) to = i; });
      to = lvlOf(to); if (to < 0) { card.dataset.p45 = 'noladder'; return 'noladder'; }
      let hist = null; try { const k = env.circuit && env.circuit(); hist = k && k.history; } catch (e) {}
      let stop = null; try { stop = env.nextStop ? env.nextStop(to) : null; } catch (e) {}
      const venue = stop ? stop.where : venueOf(to, env.tiers); const facts = record(hist, to, to - 1, env.tiers, env.levels, !!card.querySelector('.s4pm-crest'));
      const html = rowsHtml({ tier: to, venue, ev: stop && stop.ev, label: stop && stop.label, facts }); if (!html) { card.dataset.p45 = 'empty'; return 'empty'; }
      card.dataset.p45 = '1';
      const wait = !env.reduce && card.classList.contains('s4pm') && !card.classList.contains('s4pm-end');
      card.classList.add('p45');
      if (wait) card.classList.add('p45-wait');
      lad.insertAdjacentHTML('afterend', '<div class="p45-wrap">' + html + '</div>');
      try { env.venueImg && env.venueImg(card, to); } catch (e) {}
      if (wait) {
        // reveal when the existing ceremony ends, or at the latest after 2.8 s, or on any tap (the tap is never stopped)
        let shown = false, tm = null, mo = null;
        const show = () => { if (shown) return; shown = true; try { env.clearTimer(tm); } catch (e) {} try { mo && mo.disconnect(); } catch (e) {} try { card.classList.remove('p45-wait'); card.removeEventListener('pointerdown', show, true); } catch (e) {} };
        tm = env.setTimer(show, 2800);
        try { card.addEventListener('pointerdown', show, { capture: true, passive: true }); } catch (e) {}
        try { if (env.observe) mo = env.observe(card, () => { if (card.classList.contains('s4pm-end') || !card.classList.contains('s4pm')) show(); }); } catch (e) {}
        return 'wait-shown';
      }
      return 'shown';
    } catch (e) { try { card && card.classList && card.classList.remove('p45-wait'); } catch (x) {} return 'error'; }
  }

  const API = { KEY, readFlag, tagClass, record, rowsHtml, venueOf, nextStop, dress, lvlOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (!root || !root.document) return;

  let on = true; try { on = readFlag(root.location && root.location.search, root.sessionStorage); } catch (e) {}
  API.on = on; root.TOPS_PROMO45 = API;
  if (!on) return;

  const doc = root.document;
  const reduce = () => { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const env = {
    setTimer: (f, ms) => setTimeout(() => { try { f(); } catch (e) {} }, ms), clearTimer: h => clearTimeout(h),
    tiers: null, circuit: () => { try { return career().circuit; } catch (e) { return null; } },
    get levels() { try { return root.TOPS_CIRCUIT.LEVELS; } catch (e) { return null; } },
    nextStop: i => { try { return nextStop(career().circuit, root.TOPS_CIRCUIT, i); } catch (e) { return null; } },
    observe: (el, f) => { const mo = new MutationObserver(() => { try { f(); } catch (e) {} }); mo.observe(el, { attributes: true, attributeFilter: ['class'] }); return mo; },
    venueImg: (card, t) => {   // the picture is added only once it has loaded, so a missing file leaves no hole
      const slot = card.querySelector('.p45-img'); if (!slot) return;
      const u = IMG + 'venue_t' + t + '.jpg', h = (root.TOPS_S3V || {})[u], im = new root.Image();
      im.onload = () => { try { if (slot.isConnected) { im.alt = ''; slot.appendChild(im); slot.classList.add('has'); } } catch (e) {} };
      im.onerror = () => {}; im.decoding = 'async'; im.src = u + (h ? '?v=' + h : '');
    }
  };
  try { env.tiers = typeof TIERS !== 'undefined' ? TIERS : null; } catch (e) {}
  const attempt = (n, left) => {
    try {
      const r = dress(n, Object.assign({}, env, { tiers: env.tiers || (typeof TIERS !== 'undefined' ? TIERS : null), reduce: reduce() }));
      if (r === 'wait' && left > 0) setTimeout(() => attempt(n, left - 1), 100);
    } catch (e) {}
  };
  try {
    new MutationObserver(ms => { try { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1 && n.id === 's3Sheet') { const s = n; setTimeout(() => attempt(s, 12), 0); } } } catch (e) {} })
      .observe(doc.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})(typeof window !== 'undefined' ? window : null);
