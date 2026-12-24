/* TOPS S4 · RIVAL CARD (Career builds, Experience restyles). The visible side of tc/s4rivalgrow.js (doc 115). FLAG OFF by default:
   on with ?rivalcard=1 (remembered on that device, ?rivalcard=0 clears it) or window.TOPS_RIVALCARD_ON = true. Nothing here writes a save.
   html(): the card for the Card Room hub (name, level, head-to-head, who leads, your tag, one memory line). introFact(): the one line for the
   match intro when the opponent is the rival. Both read TOPS_S4RIVALG only; no rival, flag off or any error = empty string / null. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function flag() {
    try { if (root.TOPS_RIVALCARD_ON != null) return !!root.TOPS_RIVALCARD_ON; } catch (e) {}
    try { const q = new URLSearchParams(root.location.search).get('rivalcard'); if (q === '1' || q === '0') root.localStorage.setItem('tops_rivalcard', q); return root.localStorage.getItem('tops_rivalcard') !== '0'; } catch (e) { return false; }
  }
  const G = () => { const g = root.TOPS_S4RIVALG; return g && !g.off && typeof g.intro === 'function' ? g : null; };
  const LEAD = { 'you lead': 'You lead', 'he leads': 'They lead', level: 'All square' };
  // iv = TOPS_S4RIVALG.intro() shape; pure, so Node can test it
  function render(iv) {
    if (!iv || !iv.id) return '';
    return `<div class="s4rc" role="group" aria-label="Your rival, ${esc(iv.id)}"><div class="hd"><small>Your rival${iv.up ? ' · followed you up' : ''}</small><b>${esc(iv.id)}</b><span>${esc(iv.levelName || '')}</span></div>`
      + `<div class="sc"><b>${esc(iv.w)}<i>to</i>${esc(iv.l)}</b><small>${esc(LEAD[iv.lead] || '')}</small></div>`
      + `<div class="tg"><small>Your tag</small><b>${esc(iv.tag || '')}</b></div>${iv.memo ? `<p>${esc(iv.memo)}</p>` : ''}</div>`;
  }
  const hubOn = () => { try { return root.TOPS_RIVALCARD_ON === true || root.localStorage.getItem('tops_rivalcard') === '1'; } catch (e) { return false; } };   // S5: the rival lives on the match intro, the Circuit and his own screens; the hub card stays a test switch
  function html() { try { if (!hubOn()) return ''; const g = G(); return g ? render(g.intro()) : ''; } catch (e) { return ''; } }
  // the match intro's one key fact when this opponent is the rival
  function introFact(oppName) { try { if (!flag() || !oppName) return null; const g = G(), iv = g && g.intro(); if (!iv || iv.id !== oppName) return null;
    return `Your rival · ${iv.w} to ${iv.l}${iv.lead === 'you lead' ? ', you lead' : iv.lead === 'he leads' ? ', they lead' : ', all square'}`; } catch (e) { return null; } }
  const API = { flag, render, html, introFact };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_RIVALCARD = API;
})(typeof window !== 'undefined' ? window : globalThis);
