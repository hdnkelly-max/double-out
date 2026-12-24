/* TOPS S4 TROPHY OWNERSHIP SHEET (Builder, 14 Dec; backlog 44). ON by default. Kill switch: ?trophy=0 (held in sessionStorage tops_trophy for that tab session
   only, like tc/s4xphist.js; never localStorage; ?trophy=1 turns it back on). Flag off: this file draws nothing, adds no CSS, wraps nothing, starts no timer, adds no global.
   READ ONLY. It never writes the save, localStorage, a cookie or the network. Everything shown is a value the save already holds.
   What it does: in Locker > Trophies each trophy row becomes a button. Tap it and a bottom sheet shows the win: the event, the week and date, who you beat in the final and the score
   (when the save kept them), your average and high out in it, and what it earned (prize money and ranking points from the Circuit history). Earlier wins of the same trophy follow.
   A trophy you have not won opens a short "not won yet" card that names the level that earns it.
   Where the data comes from (nothing is added to the save):
     - st().troph[].wins[]   { at, opp, score, avg, co, venue, k }   per level title (tc/core.js addTrophy and tc/s4troph.js). k is 'ev:<eventId>:<date|wN>' or 'up:<n>'.
     - career().circuit.history[]   { week, id, n, level, fin, prize, pts }   joined to a win through its k (event id, then week or date).
     Honest gaps: a win the Circuit count filed on the cabinet later (tc/s4troph.js backfill) has no opponent, score or average in the save: its score field holds the event name.
     A "score" is only drawn when it looks like a score (12-9). Nothing is estimated. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fin = x => typeof x === 'number' && isFinite(x);
  const money = n => '$' + Math.round(Math.abs(+n || 0)).toLocaleString('en-NZ');
  const SCORE = /^\d{1,3}\s*[–\-]\s*\d{1,3}$/;
  const FIN_NAME = { W: 'Winner', F: 'Runner-up' };

  /* ---------- pure model ---------- */
  // 'ev:<id>:<stamp>' -> { id, stamp }; 'up:<n>' -> { up: n }; anything else -> null
  function parseKey(k) {
    if (typeof k !== 'string') return null;
    if (k.slice(0, 3) === 'ev:') { const j = k.indexOf(':', 3); return j < 0 ? { id: k.slice(3), stamp: '' } : { id: k.slice(3, j), stamp: k.slice(j + 1) }; }
    if (k.slice(0, 3) === 'up:') { const n = parseInt(k.slice(3), 10); return fin(n) ? { up: n } : null; }
    return null;
  }
  function circuitRow(p, hist) {
    if (!p || p.id == null) return null;
    const rows = (Array.isArray(hist) ? hist : []).filter(h => h && typeof h === 'object' && h.id === p.id && h.fin === 'W');
    const wk = /^w(\d+)$/.exec(p.stamp || '');
    return rows.find(h => (wk && (h.week | 0) === +wk[1]) || (!wk && p.stamp && h.date === p.stamp)) || null;
  }
  // one win record -> what to show. Every field is optional; a missing one is simply absent.
  function winModel(w, hist) {
    w = w && typeof w === 'object' ? w : {};
    const p = parseKey(w.k), h = circuitRow(p, hist), up = !!(p && p.up != null);
    const opp = typeof w.opp === 'string' ? w.opp.trim() : '', scoreRaw = typeof w.score === 'string' ? w.score.trim() : '', score = SCORE.test(scoreRaw) ? scoreRaw : '';
    const name = h && h.n ? String(h.n) : up ? '' : (typeof w.venue === 'string' && w.venue.trim()) || (!score && !opp && scoreRaw) || '';
    const at = fin(+w.at) && +w.at > 0 ? +w.at : 0;
    return { k: typeof w.k === 'string' ? w.k : '', up, upFrom: up ? p.up + 1 : 0, name: String(name), week: h ? (h.week | 0) || 0 : (p && /^w\d+$/.test(p.stamp || '') ? +p.stamp.slice(1) : 0), at,
      opp, score, avg: fin(w.avg) && w.avg > 0 ? +w.avg : 0, co: fin(w.co) && w.co > 0 ? Math.round(w.co) : 0,
      prize: h && fin(h.prize) && h.prize > 0 ? h.prize : 0, pts: h && fin(h.pts) && h.pts > 0 ? h.pts : 0, hasCircuit: !!h };
  }
  // one trophy of TC_API.D.TROPHIES (T) -> { id, name, img, tier, count, wins (newest first), prize, shown }
  function trophyModel(st, T, i, hist) {
    if (!T) return null;
    const g = ((st && Array.isArray(st.troph)) ? st.troph : []).find(y => y && y.id === T.id);
    const seen = new Set(), wins = (g && Array.isArray(g.wins) ? g.wins : []).filter(w => w && typeof w === 'object' && !(w.k && (seen.has(w.k) || !seen.add(w.k)))).map(w => winModel(w, hist));
    // newest first: dated wins by date, then by week, a promotion plate (no date) last
    wins.forEach((w, n) => { w._n = n; });
    wins.sort((a, b) => (b.at - a.at) || (b.week - a.week) || (b.up ? -1 : 0) - (a.up ? -1 : 0) || b._n - a._n);
    wins.forEach(w => { delete w._n; });
    return { id: T.id, name: String(T.n || ''), img: String(T.img || ''), tier: i | 0, count: wins.length, wins, prize: wins.reduce((s, w) => s + w.prize, 0), owned: wins.length > 0 };
  }
  // the lines under the headline of one win: [{ k, label, value }]
  function facts(w) {
    const out = [];
    if (w.opp) out.push({ k: 'opp', label: 'Final against', value: w.opp });
    if (w.score) out.push({ k: 'score', label: 'Score', value: w.score });
    if (w.avg) out.push({ k: 'avg', label: 'Your average', value: w.avg.toFixed(1) });
    if (w.co) out.push({ k: 'co', label: 'High out', value: String(w.co) });
    if (w.prize) out.push({ k: 'prize', label: 'Prize money', value: money(w.prize) });
    if (w.pts) out.push({ k: 'pts', label: 'Ranking points', value: String(Math.round(w.pts)) });
    return out;
  }
  const SVGX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const levelName = i => { try { const C = root.TOPS_CIRCUIT; const L = C && C.LEVELS && C.LEVELS[i]; return L && L.n ? String(L.n) : ''; } catch (e) { return ''; } };
  const when = w => { const d = w.at ? (() => { try { return new Date(w.at).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } })() : ''; return [w.week ? 'Week ' + w.week : '', d].filter(Boolean).join(' · '); };
  const title = w => w.up ? 'Moved up from level ' + w.upFrom : w.name || 'Title won';
  function winHtml(w) {
    const f = facts(w), wh = when(w);
    return '<div class="trw-pl"><b>' + esc(title(w)) + '</b>' + (wh ? '<span class="when">' + esc(wh) + '</span>' : '') +
      (f.length ? '<div class="trw-g">' + f.map(x => '<div class="trw-t"><small>' + esc(x.label) + '</small><b>' + esc(x.value) + '</b></div>').join('') + '</div>' : '') +
      (w.up ? '<p class="trw-n">Awarded for moving up a level.</p>' : !f.length ? '<p class="trw-n">The save did not keep the final for this win.</p>' : !w.opp && !w.score ? '<p class="trw-n">The final opponent and score were not kept for this win.</p>' : '') + '</div>';
  }
  function sheetHtml(m) {
    const cap = 8;
    let s = '<div class="trw-hd"><span class="trw-im' + (m.owned ? '' : ' off') + '" data-img="' + esc(m.img) + '" role="img" aria-label="' + esc(m.name) + ' trophy"></span><div class="trw-tt"><small>' + (m.owned ? 'Won' + (m.count > 1 ? ' x' + m.count : '') : 'Not won yet') + '</small><h3 id="trwH">' + esc(m.name) + '</h3></div><button type="button" class="trw-x" aria-label="Close trophy details">' + SVGX + '</button></div>';
    if (!m.owned) {
      const ln = levelName(m.tier);
      s += '<p class="trw-sum">' + (ln ? 'Win an event at ' + esc(ln) + ' to put this trophy on your shelf.' : 'Win an event at this level to put this trophy on your shelf.') + '</p>';
    } else {
      s += m.prize ? '<p class="trw-sum">' + esc(money(m.prize)) + ' prize money from ' + (m.wins.filter(w => w.prize).length > 1 ? 'these wins' : 'this win') + '</p>' : '';
      s += '<span class="trw-k">' + (m.count > 1 ? 'Latest win' : 'The win') + '</span>' + winHtml(m.wins[0]);
      const rest = m.wins.slice(1);
      if (rest.length) s += '<span class="trw-k">Earlier wins</span><ul>' + rest.slice(0, cap).map(w => { const bits = [w.opp ? 'v ' + w.opp + (w.score ? ' ' + w.score : '') : w.score || '', w.avg ? 'Avg ' + w.avg.toFixed(1) : ''].filter(Boolean).join(' · '), wh = when(w);
        return '<li><span class="wk">' + esc(w.week ? 'Wk ' + w.week : '') + '</span><span class="nm">' + esc(title(w)) + (bits || (wh && !w.week) ? '<small>' + esc(bits || wh) + '</small>' : '') + '</span><span class="r">' + (w.prize ? esc(money(w.prize)) : '') + '</span></li>'; }).join('') + '</ul>' +
        (rest.length > cap ? '<p class="trw-n">Latest ' + cap + ' of ' + rest.length + ' earlier wins shown</p>' : '');
    }
    return '<div class="trw-box">' + s + '<button type="button" class="trw-done">Done</button></div>';
  }
  const API = { parseKey, winModel, trophyModel, facts, sheetHtml, SCORE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined' || !root || !root.document) return;

  /* ---------- the page ---------- */
  const KEY = 'tops_trophy';
  const on = (() => { try { const q = new URLSearchParams(root.location.search).get('trophy'); if (q === '0' || q === '1') { try { root.sessionStorage.setItem(KEY, q); } catch (e) {} return q === '1'; } const s = root.sessionStorage.getItem(KEY); if (s === '0' || s === '1') return s === '1'; } catch (e) {} return true; })();   // session only: a device can never be left stuck off
  const UI = root.TOPS_S3UI; if (!on || !UI || typeof UI.wire !== 'function') return;   // flag off (or no UI): nothing is installed, not even a global
  if (root.TOPS_TROPHY) return;   // install guard: a second copy of this file adds nothing
  const F = 'var(--tk-font-body,Inter,system-ui,sans-serif)', DIV = 'var(--tk-divider,#34363C)', SUR = 'var(--tk-surface,#1C1D21)', TXT = 'var(--tk-text,#F1ECE2)', SUB = 'var(--tk-sub,#B9B4AA)';
  const CSS = '#rbApp .trw-r{cursor:pointer!important;-webkit-tap-highlight-color:transparent;position:relative}#rbApp .trw-r:active{background:var(--tk-raised,#24262B)}#rbApp .trw-r:focus-visible,#rbApp .trw-c button:focus-visible{outline:2px solid ' + TXT + ';outline-offset:2px}' +
    '#rbApp .trw-r .trw-ch{margin-left:auto;padding-left:8px;flex:0 0 auto;font:600 20px/1 ' + F + ';color:' + SUB + '}' +
    '#rbApp .trw-c{position:fixed;inset:0;z-index:66;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,5,7,.72)}' +
    '#rbApp .trw-box{width:100%;max-width:480px;max-height:88vh;max-height:88dvh;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));border-radius:16px 16px 0 0;background:var(--tk-canvas,#101114);border-top:1px solid ' + DIV + ';color:' + TXT + '}' +
    '#rbApp .trw-hd{display:flex;align-items:center;gap:12px;margin-bottom:12px}#rbApp .trw-im{flex:0 0 64px;width:64px;height:64px;border-radius:10px;background:#0d0f10 center/contain no-repeat;border:1px solid ' + DIV + '}#rbApp .trw-im.off{filter:grayscale(1) brightness(.5)}' +
    '#rbApp .trw-tt{flex:1 1 auto;min-width:0}#rbApp .trw-tt small{display:block;font:700 12px/1.2 ' + F + ';letter-spacing:.12em;text-transform:uppercase;color:var(--tk-muted,#8D9391)}#rbApp .trw-tt h3{margin:2px 0 0;font:400 28px/.98 var(--tk-font-display,"Bebas Neue",Impact,sans-serif);letter-spacing:.04em;text-transform:uppercase;overflow-wrap:anywhere}' +
    '#rbApp .trw-x{flex:0 0 44px;width:44px;height:44px;padding:11px;box-sizing:border-box;border-radius:10px;border:1px solid ' + DIV + ';background:' + SUR + ';color:' + TXT + ';cursor:pointer;align-self:flex-start}#rbApp .trw-x svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round}' +
    '#rbApp .trw-sum{margin:0 0 4px;font:500 13px/1.35 ' + F + ';color:' + SUB + '}' +
    '#rbApp .trw-k{display:block;margin:14px 0 6px;font:700 12px/1.2 ' + F + ';letter-spacing:.12em;text-transform:uppercase;color:var(--tk-muted,#8D9391)}' +
    '#rbApp .trw-pl{padding:12px;border-radius:10px;border:1px solid var(--tk-gold,#F2C14E);background:' + SUR + '}#rbApp .trw-pl b{display:block;font:400 26px/1 var(--tk-font-display,"Bebas Neue",Impact,sans-serif);letter-spacing:.04em;text-transform:uppercase;overflow-wrap:anywhere}' +
    '#rbApp .trw-pl .when{display:block;margin-top:4px;font:600 13px/1.3 ' + F + ';color:var(--tk-gold,#F2C14E)}' +
    '#rbApp .trw-g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}#rbApp .trw-t{padding:8px 10px;border-radius:8px;border:1px solid ' + DIV + ';background:var(--tk-canvas,#101114);min-width:0}' +
    '#rbApp .trw-t small{display:block;font:600 12px/1.25 ' + F + ';color:' + SUB + '}#rbApp .trw-t b{display:block;margin-top:2px;font:600 17px/1.2 ' + F + ';overflow-wrap:anywhere}' +
    '#rbApp .trw-n{margin:8px 2px 0;font:500 12px/1.35 ' + F + ';color:' + SUB + '}' +
    '#rbApp .trw-c ul{list-style:none;margin:0;padding:0;border-radius:10px;border:1px solid ' + DIV + ';background:' + SUR + ';overflow:hidden}#rbApp .trw-c li{display:flex;align-items:center;gap:10px;padding:9px 12px;min-height:44px;box-sizing:border-box}#rbApp .trw-c li+li{border-top:1px solid ' + DIV + '}' +
    '#rbApp .trw-c li .wk{flex:0 0 52px;font:700 12px/1.2 ' + F + ';color:' + SUB + '}#rbApp .trw-c li .nm{flex:1 1 auto;min-width:0;font:600 14px/1.2 ' + F + ';overflow-wrap:anywhere}#rbApp .trw-c li .nm small{display:block;margin-top:2px;font:500 12px/1.2 ' + F + ';color:' + SUB + '}#rbApp .trw-c li .r{flex:0 0 auto;font:600 13px/1.2 ' + F + '}' +
    '#rbApp .trw-done{width:100%;min-height:48px;margin-top:16px;border-radius:10px;border:1.5px solid rgba(255,255,255,.3);background:none;color:' + TXT + ';font:700 14.5px/1 ' + F + ';cursor:pointer}' +
    '@media (max-height:700px){#rbApp .trw-box{padding-top:12px}#rbApp .trw-tt h3{font-size:24px}#rbApp .trw-im{flex-basis:52px;width:52px;height:52px}#rbApp .trw-k{margin-top:10px}}';
  const css = () => { if (!document.getElementById('trw-css')) { const s = document.createElement('style'); s.id = 'trw-css'; s.textContent = CSS; document.head.appendChild(s); } };

  const tcSt = () => { try { return root.TC_API && TC_API.st ? TC_API.st() : null; } catch (e) { return null; } };
  const tcL = () => { try { const L = root.TC_API && TC_API.D && TC_API.D.TROPHIES; return Array.isArray(L) ? L : null; } catch (e) { return null; } };
  const hist = () => { try { const c = typeof career === 'function' ? career() : null; return c && c.circuit && Array.isArray(c.circuit.history) ? c.circuit.history : []; } catch (e) { return []; } };
  const model = i => { try { const L = tcL(), s = tcSt(); return L && s && L[i] ? trophyModel(s, L[i], i, hist()) : null; } catch (e) { return null; } };

  function paintRows() {
    const main = document.getElementById('rbMain'); if (!main) return;
    if (!main.querySelector('[data-lk="troph"][aria-selected="true"]')) return;
    const L = tcL(), s = tcSt(); if (!L || !s) return;
    const rows = [...main.querySelectorAll('.rb-row')];
    if (rows.length !== L.length) return;   // not the title list (another layout): touch nothing
    css();
    rows.forEach((r, i) => {
      if (r.hasAttribute('data-trw')) return;
      const m = model(i); if (!m) return;
      r.setAttribute('data-trw', String(i)); r.classList.add('trw-r'); r.setAttribute('role', 'button'); r.tabIndex = 0; r.setAttribute('aria-haspopup', 'dialog');
      r.setAttribute('aria-label', m.owned ? m.name + ', won' + (m.count > 1 ? ' ' + m.count + ' times' : '') + '. Open details' : m.name + ', not won yet. Open details');
      const ch = document.createElement('span'); ch.className = 'trw-ch'; ch.setAttribute('aria-hidden', 'true'); ch.textContent = '›'; r.appendChild(ch);
    });
  }

  function openSheet(i, from) {
    const app = document.getElementById('rbApp'); if (!app || app.querySelector('.trw-c')) return;
    const m = model(i | 0); if (!m) return; css();
    const prev = from || document.activeElement, d = document.createElement('div'); d.className = 'trw-c'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'trwH'); d.innerHTML = sheetHtml(m);
    const im = d.querySelector('.trw-im'); if (im && im.getAttribute('data-img')) { const u = (root.TOPS_PROPS && TOPS_PROPS.url('trophies', im.getAttribute('data-img'))) || 'assets/cards/' + im.getAttribute('data-img') + '.webp', t = new Image(); t.onload = () => { im.style.backgroundImage = 'url("' + u + '")'; }; t.src = u; }
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } else if (ev.key === 'Tab') { const f = [...d.querySelectorAll('button')], n = f.indexOf(document.activeElement); ev.preventDefault(); f[(n + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } };
    const close = () => { d.remove(); document.removeEventListener('keydown', key, true); try { const t = prev && prev.isConnected ? prev : document.querySelector('#rbApp [data-trw="' + (i | 0) + '"]'); t && t.focus && t.focus(); } catch (e) {} };
    d.addEventListener('click', ev => { if (ev.target === d || (ev.target.closest && ev.target.closest('.trw-x,.trw-done'))) close(); });
    app.appendChild(d); document.addEventListener('keydown', key, true); const x = d.querySelector('.trw-x'); if (x) x.focus();
  }
  document.addEventListener('click', ev => { const r = ev.target && ev.target.closest && ev.target.closest('#rbApp [data-trw]'); if (!r) return; ev.preventDefault(); openSheet(+r.getAttribute('data-trw'), r); }, true);
  document.addEventListener('keydown', ev => { if (ev.key !== 'Enter' && ev.key !== ' ') return; const r = ev.target && ev.target.closest && ev.target.closest('#rbApp [data-trw]'); if (!r || r !== ev.target) return; ev.preventDefault(); openSheet(+r.getAttribute('data-trw'), r); }, true);

  const paint = () => { try { paintRows(); } catch (e) {} };
  const _wire = UI.wire; UI.wire = function () { const r = _wire.apply(this, arguments); paint(); return r; };
  root.TOPS_TROPHY = Object.assign({ on: true, paint, open: openSheet, model }, API);
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
