/* TOPS S4 LOADOUT STATION (Builder, 14 Dec; backlog 18, "equipped items as possessions in a room"). ON by default.
   Kill switch: ?load18=0 (held in sessionStorage tops_load18 for that tab session only, like tc/s4objhub.js; never localStorage; ?load18=1 turns it back on).
   Flag off: this file draws nothing, adds no CSS, no listener and no observer.
   WHAT THE PLAYER SEES: on the Home hub, a "Kit rack" under Tonight: four tiles, Darts, Shaft, Flight and Looks. Each tile shows what you have on (the lit one:
   gold edge, its name, a photo of the dart when the game has one) and a row of pegs, one peg per item you own in that slot, the equipped peg lit and the
   others muted. A tap opens the game's own Shop (Darts, or Setup and gear for the shaft and flight) or the game's own Loadout (Looks). Nothing is bought,
   equipped or saved here: it only READS the save (save.barrel, save.owned, save.setup, save.ownedSetup, save.look, TC_API.st().unl) and presses the game's screens.
   WHERE IT SITS: a child of .s4hh, after Tonight and the rest and before the house strip (CSS order 8 under body.hubsettle; last child otherwise). It is in flow,
   never over the room, the Play button or "View Circuit", so it cannot cover them. The hub redraws (tops-avatars rebuilds #rbMain.innerHTML): the station is
   drawn again by the UI.wire hook, by a childList observer on #rbMain and by the tops-avatars event; drawing is idempotent (same content = no DOM change). */
(function (root) {
  'use strict';
  const KEY = 'tops_load18', DEFAULT_ON = true;
  const readFlag = (loc, ss) => { try { const q = new URLSearchParams(loc && loc.search || '').get('load18'); if (q === '0' || q === '1') { try { ss && ss.setItem(KEY, q); } catch (e) {} return q === '1'; }
    const v = ss && ss.getItem(KEY); if (v === '0' || v === '1') return v === '1'; } catch (e) {} return DEFAULT_ON; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PEGS = 8;
  const short = n => String(n || '').replace(/\s+\d+\s?g$/i, '');
  // the barrels that have a product photo in the game (rb/rb.js DART_PHOTO); the others get a clean text tile
  const PHOTO = { assassin: 1, supergrip: 1, razor: 1, vapor8: 1, zen: 1, asp: 1, littler: 1 };

  /* PURE: d = { save, barrels, shafts, flights, cos, unl } -> { tiles: [{ k, label, name, photo, on, total, shown, go }] }. Never throws on a thin save. */
  function model(d) {
    const sv = (d && d.save) || {}, tiles = [], setup = sv.setup || {};
    const barrels = (d && d.barrels) || [], eqB = sv.barrel || (barrels[0] && barrels[0].id), own = new Set(sv.owned || []); if (barrels[0]) own.add(barrels[0].id); if (eqB) own.add(eqB);
    const bo = barrels.filter(b => own.has(b.id)), bq = barrels.find(b => b.id === eqB);
    if (bq) tiles.push({ k: 'darts', label: 'Darts', name: short(bq.n), photo: PHOTO[bq.id] ? bq.id : '', on: Math.max(0, bo.findIndex(b => b.id === bq.id)), total: bo.length, go: 'shop' });
    const part = (k, label, list, def) => { if (!list || !list.length) return; const eq = setup[k] || def, ow = new Set(sv.ownedSetup || []), have = list.filter(it => it.price === 0 || ow.has(k + ':' + it.id) || it.id === eq), q = list.find(it => it.id === eq) || list[0];
      tiles.push({ k, label, name: short(q.n), photo: '', on: Math.max(0, have.findIndex(it => it.id === q.id)), total: have.length, go: 'setup' }); };
    part('shaft', 'Shaft', d && d.shafts, 'med'); part('flight', 'Flight', d && d.flights, 'standard');
    // looks: what the cards unlocked (wear, celebrations, kit, title) against what is on
    const cos = (d && d.cos) || {}, unl = (d && d.unl) || {}, L = sv.look || {}, eqIds = [].concat(Object.values(L.wear || {}), Object.values(L.cel || {}), Object.values(L.tkit || {}), L.title ? [L.title] : []).filter(id => cos[id]);
    const have = Object.keys(cos).filter(id => unl[id] || eqIds.includes(id));
    if (have.length || eqIds.length) tiles.push({ k: 'looks', label: 'Looks', name: eqIds.length ? short(cos[eqIds[0]].n) + (eqIds.length > 1 ? ' +' + (eqIds.length - 1) : '') : 'Nothing on', photo: '', lit: eqIds.length, total: have.length, go: 'looks', none: !eqIds.length });
    tiles.forEach(t => { t.shown = Math.min(PEGS, t.total); if (t.k === 'looks') { t.pegs = Array.from({ length: t.shown }, (_, i) => i < Math.min(t.shown, t.lit || 0)); } else t.pegs = Array.from({ length: t.shown }, (_, i) => i === Math.min(t.on, t.shown - 1)); });
    return { tiles };
  }
  const sig = m => JSON.stringify(m.tiles.map(t => [t.k, t.name, t.photo, t.pegs.map(p => p ? 1 : 0).join(''), t.total]));
  function html(m) {
    return '<div class="s4ld-hd"><span>Kit rack</span><small>Lit is on. Tap to change.</small></div><div class="s4ld-row">' + m.tiles.map(t => {
      const lit = t.k === 'looks' ? !t.none : true, label = t.label + ': ' + t.name + '. ' + t.total + ' owned' + (t.k === 'looks' ? (t.lit ? ', ' + t.lit + ' on' : ', none on') : '') + '. Open';
      return '<button type="button" class="s4ld-t' + (lit ? ' lit' : ' dim') + '" data-s4ld="' + esc(t.go) + '" aria-label="' + esc(label) + '"><small>' + esc(t.label) + '</small>' +
        '<span class="s4ld-n">' + (t.photo ? '<img alt="" src="assets/rb/ds_' + esc(t.photo) + '.jpg" onerror="this.remove()">' : '') + '<b>' + esc(t.name) + '</b></span>' +
        '<i class="s4ld-p" aria-hidden="true">' + t.pegs.map(p => '<u' + (p ? ' class="on"' : '') + '></u>').join('') + '</i></button>';
    }).join('') + '</div>';
  }
  const CSS = '#rbApp .s4ld{margin:10px 0 0;padding:10px 10px 12px;border-radius:12px;background:var(--tk-surface,#1C1D21);border:1px solid var(--tk-divider,#34363C);box-sizing:border-box;min-width:0}' +
    '#rbApp .s4ld-hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 2px 8px}#rbApp .s4ld-hd span{font:400 20px/1 var(--tk-font-display,"Bebas Neue",Impact,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:var(--tk-text,#F1ECE2)}' +
    '#rbApp .s4ld-hd small{font:500 12px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .s4ld-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:6px;padding-bottom:6px;border-bottom:3px solid var(--tk-raised,#24262B);border-radius:0 0 3px 3px}' +
    '#rbApp .s4ld-t{display:flex;flex-direction:column;gap:3px;min-width:0;min-height:76px;padding:7px 7px 8px;box-sizing:border-box;text-align:left;border-radius:8px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-raised,#24262B);color:var(--tk-text,#F1ECE2);cursor:pointer;font:inherit}' +
    '#rbApp .s4ld-t.lit{border-color:var(--tk-gold,#F2C14E);box-shadow:0 0 0 1px rgba(242,193,78,.25),0 4px 12px rgba(242,193,78,.12)}#rbApp .s4ld-t.dim{color:var(--tk-muted,#8D9391)}' +
    '#rbApp .s4ld-t:active{background:var(--tk-surface,#1C1D21)}#rbApp .s4ld-t:focus-visible{outline:2px solid var(--tk-text,#F1ECE2);outline-offset:2px}' +
    '#rbApp .s4ld-t small{font:600 12px/1.1 var(--tk-font-label,"Barlow Condensed",system-ui,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .s4ld-n{flex:1 1 auto;position:relative;display:flex;align-items:center;min-height:30px;min-width:0}' +
    '#rbApp .s4ld-n img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:100% 50%;opacity:.5;mix-blend-mode:screen}' +
    '#rbApp .s4ld-n b{position:relative;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font:600 14px/1.15 var(--tk-font-label,"Barlow Condensed",system-ui,sans-serif);letter-spacing:.02em}' +
    '#rbApp .s4ld-p{display:flex;gap:4px;align-items:center;height:8px}#rbApp .s4ld-p u{display:block;width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.16);text-decoration:none}' +
    '#rbApp .s4ld-p u.on{background:var(--tk-gold,#F2C14E);box-shadow:0 0 6px rgba(242,193,78,.7)}' +
    'body.hubsettle #rbApp .s4hh>.s4ld{order:8}@media (min-width:821px){#rbApp .s4hh>.s4ld{grid-column:1 / -1}}';

  function live(win) {
    const doc = win.document, UI = win.TOPS_S3UI;
    const data = () => { const api = win.TC_API; let st = null, D = null; try { st = api && api.st(); D = api && api.D; } catch (e) {}
      return { save: typeof win.save !== 'undefined' ? win.save : (function () { try { return save; } catch (e) { return null; } })(),
        barrels: (function () { try { return BARRELS; } catch (e) { return []; } })(), shafts: (function () { try { return SHAFTS; } catch (e) { return []; } })(), flights: (function () { try { return FSHAPES; } catch (e) { return []; } })(),
        cos: D && D.COS || {}, unl: st && st.unl || {} }; };
    function paint() {
      try {
        const h = doc.querySelector('#rbApp .s4hh'); if (!h) return; const d = data(); if (!d.save) return;
        const m = model(d), old = h.querySelector(':scope > .s4ld');
        if (!m.tiles.length) { if (old) old.remove(); return; }
        const s = sig(m); if (old && old.dataset.sig === s) return;
        if (!doc.getElementById('s4ld-css')) { const c = doc.createElement('style'); c.id = 's4ld-css'; c.textContent = CSS; doc.head.appendChild(c); }
        const el = doc.createElement('section'); el.className = 's4ld'; el.dataset.sig = s; el.setAttribute('aria-label', 'Kit rack'); el.innerHTML = html(m);
        if (old) old.replaceWith(el); else h.appendChild(el);
      } catch (e) {}
    }
    function go(kind) {
      try {
        if (kind === 'looks') { if (win.TC_API && win.TC_API.loadout) win.TC_API.loadout(); return; }
        if (!win.TOPS_RB || !win.TOPS_RB.open) return; win.TOPS_RB.open('shop');
        /* the Shop remembers its last segment, so each tile asks for its own: Darts for the darts, Setup and gear for the shaft and flight */
        const seg = kind === 'setup' ? 'setup' : 'darts';
        win.setTimeout(() => { try { const b = doc.querySelector('#rbMain [data-sub="' + seg + '"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); } catch (e) {} }, 0);
      } catch (e) { try { win.console.warn('s4 loadout', e); } catch (x) {} }
    }
    doc.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('#rbApp .s4ld [data-s4ld]'); if (!b) return; ev.preventDefault(); go(b.dataset.s4ld); }, true);
    // the game's own redraws: wrap UI.wire fail-safe (original once, this/args, return kept, exceptions rethrown; our hook in try/catch)
    if (UI && typeof UI.wire === 'function') { const _wire = UI.wire; UI.wire = function () { const r = _wire.apply(this, arguments); try { paint(); } catch (e) {} return r; }; }
    // tops-avatars rebuilds #rbMain.innerHTML: draw again on the next frame, and whenever #rbMain's children are replaced
    const later = () => { try { (win.requestAnimationFrame || win.setTimeout)(paint); } catch (e) {} };
    doc.addEventListener('tops-avatars', later);
    const hook = () => { const main = doc.getElementById('rbMain'); if (!main) return false; if (!main.__s4ld) { main.__s4ld = 1; new win.MutationObserver(later).observe(main, { childList: true }); } paint(); return true; };
    if (!hook()) { const bo = new win.MutationObserver(() => { if (hook()) bo.disconnect(); }); bo.observe(doc.body || doc.documentElement, { childList: true, subtree: true }); }
    return { on: true, paint, model: () => model(data()) };
  }

  const api = { KEY, readFlag, model, html, sig, CSS, live };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document && root.addEventListener) {
    let on = false; try { on = readFlag(root.location, root.sessionStorage); } catch (e) { on = DEFAULT_ON; }
    if (!on) root.TOPS_LOADOUT = { on: false };
    else { try { root.TOPS_LOADOUT = live(root); } catch (e) { root.TOPS_LOADOUT = { on: false }; } }
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
