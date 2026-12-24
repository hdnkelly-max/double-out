/* TOPS S4 OPPONENT IDENTITY (Builder, 14 Dec; backlog 22). ON by default. Kill switch: ?opp22=0 (held in sessionStorage tops_opp22 for that tab session
   only, like tc/s4offline.js; never localStorage; ?opp22=1 turns it back on). Flag off: this file installs nothing (no wrap, no observer, no CSS).
   PURELY PRESENTATIONAL. It reads the opponent's profile, the league table and the rival record the game already keeps, and writes one line of text onto a
   card. It never touches the save, the AI, a throw, accuracy, pressure, pace or any result. The tempo label is a style tag derived from the opponent's
   temperament; it does not change how fast or how well anyone throws.
   WHAT THE PLAYER SEES (career matches against a named AI opponent only; never practice, money, drills, online or a friend):
     - match intro card (tc/s4intro.js): ONE extra line above TAP TO START, e.g. "Ice · Slow, even breaths · 9-3 this season", with a rivalry tag in front
       ("Your nemesis") when the game's rival record says so and the card's own key fact is not already saying it. One line, never wraps, never adds a tap.
     - tonight card (town walk-in, #walkBox): the same line plus the opponent's habit sentence under the faces.
   Parts, in the order they are dropped when the line is too long for the phone: tempo, then record, then rivalry tag. The temperament always stays.
   It wraps introCard fail-safe (the original runs once with its own this and arguments, its return is kept, an exception is rethrown, our hook is in try/catch). */
(function (root) {
  'use strict';
  const KEY = 'tops_opp22', DEFAULT_ON = true, MAXC = 46;
  const readFlag = (loc, ss) => { try { const q = new URLSearchParams(loc && loc.search || '').get('opp22'); if (q === '0' || q === '1') { try { ss && ss.setItem(KEY, q); } catch (e) {} return q === '1'; }
    const v = ss && ss.getItem(KEY); if (v === '0' || v === '1') return v === '1'; } catch (e) {} return DEFAULT_ON; };
  const TEMPO = { Hothead: 'Quick, snappy visits', Ice: 'Slow, even breaths', Grinder: 'Steady, no rush', Showman: 'Flourish between darts' };
  const RIVAL = { nemesis: 'Your nemesis', banker: 'You usually win', shadow: 'Keeps turning up', emerging: 'Rival in the making' };
  const RIVAL_WORDS = /nemesis|rival|bogey|shadow|hoodoo/i;
  const ok = v => typeof v === 'number' && isFinite(v) && v >= 0;
  /* parts: the pieces that exist, highest priority first in the DROP order below. in: { temper, rival (kind|null), row ({p,w,l}|null), skipRival } */
  function parts(x) {
    const out = [];
    if (x.rival && RIVAL[x.rival] && !x.skipRival) out.push({ k: 'rival', t: RIVAL[x.rival] });
    if (x.temper && TEMPO[x.temper]) { out.push({ k: 'temper', t: x.temper }); out.push({ k: 'tempo', t: TEMPO[x.temper] }); }
    const r = x.row; if (r && ok(r.p) && r.p > 0 && ok(r.w) && ok(r.l)) out.push({ k: 'record', t: Math.round(r.w) + '–' + Math.round(r.l) + ' this season' });
    return out;
  }
  const DROP = ['tempo', 'record', 'rival'];   // first to go when the line is too long; the temperament is never dropped
  function compose(ps, max) {
    let a = ps.slice(); const len = l => l.map(p => p.t).join(' · ').length;
    for (const k of DROP) { if (len(a) <= (max || MAXC)) break; a = a.filter(p => p.k !== k); }
    return a.map(p => p.t).join(' · ');
  }
  const line = (x, max) => compose(parts(x), max);
  if (typeof module !== 'undefined' && module.exports) module.exports = { readFlag, parts, compose, line, TEMPO, RIVAL, MAXC };
  if (typeof document === 'undefined' || typeof root.addEventListener !== 'function') return;
  if (!readFlag(root.location, root.sessionStorage)) { root.TOPS_OPPID = { on: false }; return; }
  if (root.TOPS_OPPID) return;   // loaded twice: one wrap, one observer

  // ---- the browser side ----
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = (e, d) => { try { root.TOPS_LOG && root.TOPS_LOG.log && root.TOPS_LOG.log(e, d); } catch (x) {} };
  function gather(name) {   // everything read-only, each source on its own try so one missing source never costs the others
    const x = { temper: null, habit: '', rival: null, row: null };
    try { const p = typeof oppProfile === 'function' ? oppProfile(name) : null; if (p) { x.temper = p.temper; x.habit = p.habit || ''; } } catch (e) {}
    try { const c = typeof career === 'function' ? career() : null, t = c && c.season && c.season.table; const r = t && t.find(q => q && q.name === name && !q.you); if (r) x.row = { p: +r.p, w: +r.w, l: +r.l }; } catch (e) {}
    try { const L = root.TOPS_LIVING; if (L && !L.off && typeof L.rivalFor === 'function') { const r = L.rivalFor(name); if (r && r.kind) x.rival = r.kind; } } catch (e) {}
    return x;
  }
  function css() { if (document.getElementById('oi22css')) return; const s = document.createElement('style'); s.id = 'oi22css';
    s.textContent = '.oi22{margin:8px 14px 0;font:700 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#9a9da5;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#walkBox .oi22{margin:8px 0 0}#walkBox .oi22h{margin:4px 0 0;font:500 12px/1.35 Inter,system-ui,sans-serif;color:#b9bcc4;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}';
    (document.head || document.documentElement).appendChild(s); }
  let PEND = null;   // set by the introCard wrap: the career opponent this card is for
  function inject() {
    try {
      const card = document.querySelector('#s4Intro .card');
      if (PEND && card && !card.querySelector('.oi22')) {
        const x = gather(PEND.name), fact = (card.querySelector('.fact') || {}).textContent || '';
        const hd = (card.querySelector('.hdr .t') || {}).textContent || '';
        x.skipRival = RIVAL_WORDS.test(fact) || /mini boss/i.test(hd);   // the key fact already says it, or a mini boss's stakes own the card
        const l = line(x);
        if (l) { css(); const el = document.createElement('div'); el.className = 'oi22'; el.textContent = l; const go = card.querySelector('.go'); if (go) card.insertBefore(el, go); else card.appendChild(el); LOG('opp22_intro', { opp: PEND.name, line: l }); }
        PEND = null;
      }
      const ch = document.querySelector('#walkBox .chalk');
      if (ch && !ch.querySelector('.oi22')) {
        const nm = ((ch.parentNode.querySelector('.sledge small') || {}).textContent || '').trim();
        if (nm) { const x = gather(nm), l = line(x, 56), vs = ch.querySelector('.vs');
          if (l && vs) { css(); const h = document.createElement('div'); h.className = 'oi22'; h.textContent = l; vs.after(h); if (x.habit) { const hb = document.createElement('div'); hb.className = 'oi22h'; hb.textContent = x.habit; h.after(hb); } LOG('opp22_tonight', { opp: nm, line: l }); } }
      }
    } catch (e) {}
  }
  try { if (typeof introCard === 'function') { const _ic = introCard;
    introCard = function (p0, p1, opts) {
      const r = _ic.apply(this, arguments);
      try { PEND = opts && opts.mode === 'career' && !opts.practice && !opts.money && !opts.drill && p1 && p1.ai && p1.name ? { name: p1.name, at: Date.now() } : null; } catch (e) { PEND = null; }
      return r;
    }; } } catch (e) {}
  root.addEventListener('s4intro:done', () => { PEND = null; });
  const start = () => { try { new MutationObserver(inject).observe(document.body, { childList: true, subtree: true }); inject(); } catch (e) {} };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  root.TOPS_OPPID = { on: true, line, gather, inject, _pend: () => PEND };
})(typeof window !== 'undefined' ? window : globalThis);
