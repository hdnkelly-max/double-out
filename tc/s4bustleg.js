/* TOPS bust restore and deciding-leg atmosphere (Feel and Juice, backlog 37 and 42). DEFAULT ON, kill switch ?bustleg=0 (kept for the tab in sessionStorage; ?bustleg=1 turns it back on).
   Off = src: the module installs nothing (no style, no observer, no element, no wrap); tc/s4bust.js and tc/s4decider.js behave exactly as before.
   Presentation only: no scoring rule, throw code, turn order, timer on the game or save is touched. engine.js is not read or changed.

   37 BUST. tc/s4bust.js already shows the red cue (BUST, the one line why, BACK TO <score>) in the game's callout spot. This module adds, for YOUR OWN busts in a plain two-player match:
     a) the visit's darts as small struck-through chips, the dart that busted in red, then an arrow into the BACK TO pill. A bust cancels every dart of the visit, and
        that was the thing a beginner could not see (only the last dart was named). Shown when the visit had two or more darts. Same row as the pill, so the cue gets no taller.
     b) for a new player's first three busts (a counter in localStorage 'tops_bustleg_seen', never the save): one line on the rule behind it and that the whole visit cancels,
        and a longer hold (2.6 s the first time, 2.0 s the second and third). The next turn is the opponent's, so no input is waiting on the cue (it takes no taps).
        From the fourth bust on: chips only, 1.5 s with chips, 1.2 s without (unchanged).
     The cue's position, z-order, toast dodge and "another overlay is up" fallback stay tc/s4bust.js's.
   42 DECIDING LEG. tc/s4decider.js already puts the gold rim, the Decider tag and the DECIDING LEG banner up. This module adds the atmosphere under that banner: a gold glow at the
     screen edges that rises and fades over 1.9 s (centre clear, so the board, the pad and the score are never covered), and one low crowd swell with a soft thump.
     It follows the banner: it is removed the moment the banner goes, the match ends or is quit, or the tab hides. pointer-events none.
   Every wrapper and callback is try/catch. */
(function (root) {
  'use strict';
  const MS_FIRST = 2600, MS_COACH = 2000, MS_CHIPS = 1500, MS_BASE = 1200, COACH_N = 3, KEY = 'tops_bustleg_seen', NOTE_H = 34;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clean = l => String(l == null ? '' : l).replace(/[^\w ]/g, '').trim();

  /* pure: the one line of why, by cause (ns = what the visit would have left: below zero, 1, or a score that needs a double) */
  function note(ns) {
    return ns < 0 ? 'Going past zero cancels the whole visit.' : ns === 1 ? 'You cannot finish from 1. The whole visit cancels.' : 'You must finish on a double. The whole visit cancels.';
  }
  /* pure: what the cue adds. in = { ns, pre, back, visit:[{label, bust}], seen } -> { ms, h, chips, note, coached } */
  function plan(o) {
    o = o || {}; const seen = Math.max(0, o.seen == null ? 0 : o.seen | 0), v = Array.isArray(o.visit) ? o.visit.filter(d => d && d.label != null).slice(0, 3) : [];
    const coached = seen < COACH_N, many = v.length >= 2;
    const chips = many ? v.map(d => `<i class="bd${d.bust ? ' bx' : ''}">${esc(clean(d.label) || '-')}</i>`).join('') : '';
    return { ms: coached ? (seen === 0 ? MS_FIRST : MS_COACH) : (many ? MS_CHIPS : MS_BASE), h: coached ? NOTE_H : 0, chips, note: coached ? esc(note(o.ns)) : '', coached };
  }
  /* pure: the deciding leg's atmosphere. who gets it: a banner node was added to the page and the match is live */
  const ATM_MS = 1900;
  const API = { plan, note, MS_FIRST, MS_COACH, MS_CHIPS, MS_BASE, COACH_N, ATM_MS, KEY };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (typeof window === 'undefined' || !root.document) return;
  if (root.TOPS_BUSTLEG) return;

  const readFlag = () => { try { const q = new URLSearchParams(location.search).get('bustleg'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_bustleg', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_bustleg'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return true; };
  if (!readFlag()) { root.TOPS_BUSTLEG = { on: false }; return; }

  const CSS = '#bustCue .br{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:nowrap}'
    + '#bustCue .br .bk{margin-top:0;white-space:nowrap}'
    + '#bustCue .bd{display:inline-block;font-style:normal;font-weight:800;font-size:12px;line-height:1;letter-spacing:.02em;padding:3px 6px;border-radius:6px;background:rgba(255,255,255,.1);color:#a8a397;text-decoration:line-through;text-decoration-thickness:1.5px}'
    + '#bustCue .bd.bx{background:rgba(255,107,97,.2);color:#ff8a80}'
    + '#bustCue .br .bd+.bd{margin-left:-2px}'
    + '#bustCue .bar{flex:0 0 auto;font-weight:800;font-size:14px;color:#a8a397;line-height:1}'
    + '#bustCue .bw{display:block;margin-top:6px;font-weight:600;font-size:12px;line-height:1.25;color:#cfc9b9;max-width:250px}'
    + '#dcdAtm{position:fixed;inset:0;z-index:58;pointer-events:none;contain:strict;background:radial-gradient(ellipse at 50% 46%,rgba(242,193,78,0) 56%,rgba(242,193,78,.22) 100%);box-shadow:inset 0 0 64px rgba(242,193,78,.2);animation:dcdAtm ' + ATM_MS + 'ms ease-out both}'
    + '@keyframes dcdAtm{0%{opacity:0}24%{opacity:1}100%{opacity:0}}'
    + '@media (prefers-reduced-motion:reduce){#dcdAtm{animation:none;opacity:.6}}';
  let styled = false, atm = null, atmIv = 0, atmTm = 0, mo = null;
  const css = () => { if (styled) return; styled = true; const st = document.createElement('style'); st.id = 'bustlegCss'; st.textContent = CSS; document.head.appendChild(st); };
  const seenN = () => { try { const n = parseInt(localStorage.getItem(KEY), 10); return n >= 0 ? n : 0; } catch (e) { return 0; } };
  const bump = () => { try { localStorage.setItem(KEY, String(Math.min(9, seenN() + 1))); } catch (e) {} };

  function killAtm() { clearInterval(atmIv); clearTimeout(atmTm); atmIv = 0; atmTm = 0; try { if (atm) atm.remove(); } catch (e) {} atm = null; const o = document.getElementById('dcdAtm'); if (o) o.remove(); }
  const live = () => { try { return !!S && !S.done; } catch (e) { return false; } };
  function sound() {
    try { if (typeof AU === 'undefined' || !AU.ctx || AU.on === false) return; const lv = (S && S.tier && S.tier.crowd) || .5;
      if (typeof sfxSwell === 'function') sfxSwell(lv * .5, 1.5, 560, .9, .05); if (typeof thump === 'function') thump(52, .2, .3, .04); } catch (e) {}
  }
  function atmos(ban) {
    killAtm(); if (!live()) return; css();
    atm = document.createElement('div'); atm.id = 'dcdAtm'; atm.setAttribute('aria-hidden', 'true'); document.body.appendChild(atm);
    const mine = atm; setTimeout(() => { if (atm === mine) sound(); }, 30);   /* the glow first, the sound a task later: the first audio buffer is not free on a slow box */
    atmIv = setInterval(() => { if (atm !== mine || !ban.isConnected || document.hidden || !live()) killAtm(); }, 120);
    atmTm = setTimeout(killAtm, ATM_MS + 150);
  }
  function watch() {
    try { mo = new MutationObserver(ms => { try { for (const m of ms) for (const n of m.addedNodes) if (n && n.id === 'decBanner') atmos(n); } catch (e) {} }); mo.observe(document.body, { childList: true }); } catch (e) {}
    try { document.addEventListener('visibilitychange', () => { if (document.hidden) killAtm(); }); addEventListener('pagehide', killAtm); } catch (e) {}
    try { const q = document.getElementById('btnQuit'); if (q) q.addEventListener('click', killAtm, true); } catch (e) {}
  }
  css();
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch, { once: true });
  root.TOPS_BUSTLEG = { on: true, plan: o => plan(Object.assign({ seen: seenN() }, o)), note, commit: x => { if (x && x.coached) bump(); }, seen: seenN, atmosphere: () => !!document.getElementById('dcdAtm'), killAtm, ATM_MS, MS_FIRST, MS_COACH, MS_CHIPS, MS_BASE, COACH_N };
})(typeof window !== 'undefined' ? window : this);
