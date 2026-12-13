/* TOPS S4 XP REWARD LINE + PERSONAL BEST HISTORY (Builder, 14 Dec; backlog 30 and 51). ON by default. Kill switch: ?xphist=0 (held in sessionStorage tops_xphist for that tab session
   only, like tc/s4objhub.js and tc/s4payoff.js; never localStorage; ?xphist=1 turns it back on). Flag off: this file draws nothing, adds no CSS, wraps nothing, starts no timer.
   READ ONLY. It never writes the save, localStorage, a cookie or the network. Everything shown is a value the game already holds.
   30  XP reward line. "150 XP to Level 8: Card pick", and under it the next milestone with the XP away from it. The reward text is the game's own level reward table
       (TOPS_LVREW.teaser, the same call and the same cash-free S4 rule tc/s4return.js uses). No reward named by the table, nothing is drawn. Shown on:
       - the Locker Loadout tab, straight under the level card that already says "N XP to level N" (the page scrolls, so it can never cover anything);
       - the Home hub, as the last block (under the house strip), only while the hub has room for it (if drawing it would make the hub scroll when it did not, it is taken out again).
   51  Personal bests sheet. One button under the Locker Stats tiles opens a sheet of what the save already records: career().best (average, high finish, best leg and where it came,
       best visit, tons, 180s in a match), the 180 total, record, the last 5 match averages (career().recent), the last 8 results, and the Circuit event history
       (career().circuit.history: week, event, finish, prize). Fields the save does not hold are left out (nothing is estimated, nothing is added to the save).
   The pure model is exported for node (module.exports) and runs without a page. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fin = x => typeof x === 'number' && isFinite(x);
  const fmt = n => Math.round(n).toLocaleString('en-NZ');
  const money = n => '$' + fmt(Math.abs(+n || 0));
  const FIN_NAME = { W: 'Winner', F: 'Runner-up', SF: 'Semi-final', QF: 'Quarter-final', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128', G: 'Group stage' };

  /* ---------- pure model (30) ---------- */
  // deps: { lvrew, lvNeed(L), noRepair (bool or fn), ownsShirt(hex), ownsFlight(hex) }
  function partNames(r, v, deps) {
    const held = (k, x) => (v.unl || []).some(u => u && u.k === k && u.v === x);
    const osh = x => (typeof deps.ownsShirt === 'function' && !!deps.ownsShirt(x)) || held('shirt', x);
    const ofl = x => (typeof deps.ownsFlight === 'function' && !!deps.ownsFlight(x)) || held('flight', x);
    const out = [];
    ((r && r.parts) || []).forEach(p => {
      if (!p || p.k === 'cash' || typeof p.n !== 'string' || !p.n) return;   // S4 pays no level cash: a cash part is never named
      if (p.k === 'shirt') out.push(osh(p.v) ? 'a new shirt colour' : p.n);   // an owned colour moves on to the next free one when it is paid (tc/levelrewards.js apply)
      else if (p.k === 'flight' && Array.isArray(p.options)) { if (!p.options.every(o => o && ofl(o.v))) out.push(p.n); }   // every colour owned: nothing is named
      else if (p.k === 'flight') out.push(ofl(p.v) ? 'a new flight colour' : p.n);
      else out.push(p.n);
    });
    return out;
  }
  function xpLine(c, deps) {
    try {
      deps = deps || {}; const v = c && c.v3; if (!v || !(v.lv >= 1) || v.lv >= 100) return null;
      const LR = deps.lvrew, nd = deps.lvNeed; if (!LR || typeof LR.teaser !== 'function' || typeof nd !== 'function') return null;
      const need = nd(v.lv), xp = Math.max(0, v.xp | 0); if (!(need > 0)) return null;
      const left = Math.max(1, need - xp), nr = typeof deps.noRepair === 'function' ? !!deps.noRepair() : !!deps.noRepair;
      const t = LR.teaser(v.lv, c.tier | 0, { noCash: true, noRepair: nr }); if (!t) return null;
      const xpTo = L => { let s = left; for (let l = v.lv + 1; l < L; l++) s += nd(l); return s; };
      const nx = t.next ? { lv: t.next.lv, names: partNames(t.next, v, deps) } : null, ms = t.milestone ? { lv: t.milestone.lv, names: partNames(t.milestone, v, deps) } : null;
      const out = { lv: v.lv, xp, need, left, pct: Math.max(0, Math.min(100, Math.round(xp / need * 100))), next: null, ms: null };
      if (nx && nx.names.length) out.next = { lv: nx.lv, xp: left, names: nx.names };
      if (ms && ms.names.length && (!nx || ms.lv !== nx.lv)) out.ms = { lv: ms.lv, away: ms.lv - v.lv, xp: xpTo(ms.lv), names: ms.names };
      if (!out.next && !out.ms) return null;
      const first = out.next || out.ms;
      out.text = fmt(first.xp) + ' XP to Level ' + first.lv + ': ' + first.names.join(' + ');
      out.sub = out.next && out.ms ? 'Level ' + out.ms.lv + ' (' + fmt(out.ms.xp) + ' XP): ' + out.ms.names.join(' + ') : '';
      return out;
    } catch (e) { return null; }
  }

  /* ---------- pure model (51) ---------- */
  function history(c) {
    try {
      if (!c) return null; const b = c.best || {}, wins = c.wins | 0, losses = c.losses | 0, played = wins + losses, bests = [];
      if (fin(b.avg) && b.avg > 0) bests.push({ k: 'avg', label: 'Best match average', value: b.avg.toFixed(1) });
      if (fin(b.hf) && b.hf > 0) bests.push({ k: 'hf', label: 'Highest checkout', value: String(Math.round(b.hf)) });
      if (fin(b.leg) && b.leg > 0 && b.leg < 99) { const at = b.legAt && b.legAt.d === b.leg ? b.legAt : null; bests.push({ k: 'leg', label: 'Best leg', value: Math.round(b.leg) + ' darts', sub: at ? [at.ev, at.week ? 'week ' + at.week : ''].filter(Boolean).join(' · ') : '' }); }
      if (fin(b.visit) && b.visit > 0) bests.push({ k: 'visit', label: 'Best visit', value: String(Math.round(b.visit)) });
      if (fin(b.tons) && b.tons > 0) bests.push({ k: 'tons', label: 'Most 100+ visits in a match', value: String(Math.round(b.tons)) });
      if (fin(b.t180) && b.t180 > 0) bests.push({ k: 't180', label: 'Most 180s in a match', value: String(Math.round(b.t180)) });
      const t180 = fin(c.t180) && c.t180 > 0 ? Math.round(c.t180) : 0, avg = fin(c.darts) && c.darts > 0 && fin(c.pts) ? c.pts / c.darts * 3 : null;
      const recent = (Array.isArray(c.recent) ? c.recent : []).filter(x => fin(x) && x > 0).slice(-5);
      const results = (Array.isArray(c.history) ? c.history : []).filter(x => x === 'W' || x === 'L').slice(-8);
      const hist = c.circuit && Array.isArray(c.circuit.history) ? c.circuit.history.filter(h => h && typeof h === 'object') : [];
      const events = hist.slice(-6).reverse().map(h => ({ week: h.week | 0, name: String(h.n || h.id || 'Event'), fin: h.fin, finName: FIN_NAME[h.fin] || (h.fin ? String(h.fin) : ''), prize: fin(h.prize) ? Math.max(0, h.prize) : 0 }));
      const ev = { n: hist.length, titles: hist.filter(h => h.fin === 'W').length, prize: hist.reduce((s, h) => s + (fin(h.prize) ? Math.max(0, h.prize) : 0), 0) };
      if (!bests.length && !played && !recent.length && !events.length && !t180) return null;
      return { bests, t180, avg, wins, losses, played, streak: c.streak | 0, recent, results, events, ev };
    } catch (e) { return null; }
  }

  const API = { xpLine, history, partNames, FIN_NAME };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined' || !root || !root.document) return;

  /* ---------- the page ---------- */
  const KEY = 'tops_xphist';
  const on = (() => { try { const q = new URLSearchParams(root.location.search).get('xphist'); if (q === '0' || q === '1') { try { root.sessionStorage.setItem(KEY, q); } catch (e) {} return q === '1'; } const s = root.sessionStorage.getItem(KEY); if (s === '0' || s === '1') return s === '1'; } catch (e) {} return true; })();   // session only: a device can never be left stuck off
  const UI = root.TOPS_S3UI; if (!on || !UI || typeof UI.wire !== 'function') return;   // flag off (or no UI): nothing is installed, not even a global
  const SVGX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const CSS = '#rbApp .xph-l{display:block;margin:8px 0 0;padding:8px 12px;box-sizing:border-box;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);color:var(--tk-text,#F1ECE2);pointer-events:none}' +
    'body.hubsettle #rbApp .s4hh>.xph-l{order:10}#rbMain .xph-l.in-lk{margin:10px 0 0}#rbMain .xph-l .xph-m,#rbMain .xph-l .xph-s{display:block;-webkit-line-clamp:unset;overflow:visible}' +
    '#rbApp .xph-m{display:block;font:600 14px/1.25 var(--tk-font-body,Inter,system-ui,sans-serif);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#rbApp .xph-m b{color:var(--tk-gold,#F2C14E)}' +
    '#rbApp .xph-s{display:block;margin-top:4px;font:500 12px/1.3 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '@media (min-width:821px){#rbApp.s4hh-on .s4hh>.xph-l{grid-column:1 / -1}}' +
    '#rbApp .xph-b{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;margin:10px 0 0;padding:0 14px;box-sizing:border-box;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);color:var(--tk-text,#F1ECE2);font:700 14.5px/1.1 var(--tk-font-body,Inter,system-ui,sans-serif);text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#rbApp .xph-b:active{background:var(--tk-raised,#24262B)}#rbApp .xph-b:focus-visible,#rbApp .xph-c button:focus-visible{outline:2px solid var(--tk-text,#F1ECE2);outline-offset:2px}' +
    '#rbApp .xph-c{position:fixed;inset:0;z-index:66;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,5,7,.72)}' +
    '#rbApp .xph-box{width:100%;max-width:480px;max-height:88vh;max-height:88dvh;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));border-radius:16px 16px 0 0;background:var(--tk-canvas,#101114);border-top:1px solid var(--tk-divider,#34363C);color:var(--tk-text,#F1ECE2)}' +
    '#rbApp .xph-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px}#rbApp .xph-hd h3{margin:0;font:400 32px/.95 var(--tk-font-display,"Bebas Neue",Impact,sans-serif);letter-spacing:.04em;text-transform:uppercase}' +
    '#rbApp .xph-x{flex:0 0 44px;width:44px;height:44px;padding:11px;box-sizing:border-box;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);color:var(--tk-text,#F1ECE2);cursor:pointer}#rbApp .xph-x svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round}' +
    '#rbApp .xph-k{display:block;margin:14px 0 6px;font:700 12px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:var(--tk-muted,#8D9391)}' +
    '#rbApp .xph-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}#rbApp .xph-t{padding:10px 12px;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);min-width:0}' +
    '#rbApp .xph-t small{display:block;font:600 12px/1.25 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}#rbApp .xph-t b{display:block;margin-top:2px;font:400 28px/1 var(--tk-font-display,"Bebas Neue",Impact,sans-serif);letter-spacing:.03em}#rbApp .xph-t em{display:block;margin-top:2px;font:500 12px/1.25 var(--tk-font-body,Inter,system-ui,sans-serif);font-style:normal;color:var(--tk-sub,#B9B4AA);overflow-wrap:anywhere}' +
    '#rbApp .xph-f{display:flex;align-items:flex-end;gap:6px;height:64px;padding:8px 10px;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21)}#rbApp .xph-f span{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;font:600 11px/1 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}#rbApp .xph-f i{display:block;width:100%;margin-top:3px;border-radius:3px 3px 0 0;background:var(--tk-green,#47B881)}#rbApp .xph-f span:last-child i{background:var(--tk-gold,#F2C14E)}' +
    '#rbApp .xph-p{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}#rbApp .xph-p i{display:block;width:24px;height:24px;border-radius:6px;font:700 12px/24px var(--tk-font-body,Inter,system-ui,sans-serif);font-style:normal;text-align:center;background:var(--tk-surface,#1C1D21);border:1px solid var(--tk-divider,#34363C)}#rbApp .xph-p i.w{color:var(--tk-green,#47B881)}#rbApp .xph-p i.l{color:var(--tk-muted,#8D9391)}' +
    '#rbApp .xph-n{margin:6px 2px 0;font:500 12px/1.3 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .xph-c ul{list-style:none;margin:0;padding:0;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);overflow:hidden}#rbApp .xph-c li{display:flex;align-items:center;gap:10px;padding:9px 12px;min-height:44px;box-sizing:border-box}#rbApp .xph-c li+li{border-top:1px solid var(--tk-divider,#34363C)}' +
    '#rbApp .xph-c li .wk{flex:0 0 52px;font:700 12px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}#rbApp .xph-c li .nm{flex:1 1 auto;min-width:0;font:600 14px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);overflow-wrap:anywhere}#rbApp .xph-c li .nm small{display:block;margin-top:2px;font:500 12px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}#rbApp .xph-c li .r{flex:0 0 auto;font:600 13px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif)}' +
    '#rbApp .xph-done{width:100%;min-height:48px;margin-top:16px;border-radius:10px;border:1.5px solid rgba(255,255,255,.3);background:none;color:var(--tk-text,#F1ECE2);font:700 14.5px/1 var(--tk-font-body,Inter,system-ui,sans-serif);cursor:pointer}' +
    '@media (max-height:700px){#rbApp .xph-box{padding-top:12px}#rbApp .xph-hd h3{font-size:28px}#rbApp .xph-k{margin-top:10px}}';
  const css = () => { if (!document.getElementById('xph-css')) { const s = document.createElement('style'); s.id = 'xph-css'; s.textContent = CSS; document.head.appendChild(s); } };

  const deps = () => { const LR = root.TOPS_LVREW; return { lvrew: LR, lvNeed: root.C3 && typeof C3.lvNeed === 'function' ? C3.lvNeed : null,
    noRepair: () => { try { return !!(LR && LR.noRepair && LR.noRepair(career())); } catch (e) { return false; } },
    ownsShirt: x => { try { return typeof SHIRTS !== 'undefined' && SHIRTS.includes(x); } catch (e) { return false; } },
    ownsFlight: x => { try { return typeof FLIGHTS !== 'undefined' && FLIGHTS.includes(x); } catch (e) { return false; } } }; };
  const car = () => { try { return typeof career === 'function' ? career() : null; } catch (e) { return null; } };
  const xpModel = () => { try { return xpLine(car(), deps()); } catch (e) { return null; } };

  function lineEl(m, cls) {
    const d = document.createElement('div'); d.className = 'xph-l ' + cls; d.setAttribute('data-xph-line', '1'); d.setAttribute('role', 'note');
    const head = m.next || m.ms, hx = fmt(head.xp) + ' XP';
    d.setAttribute('aria-label', 'Next reward: ' + m.text + (m.sub ? '. Then ' + m.sub : ''));
    d.innerHTML = '<span class="xph-m"><b>' + esc(hx) + '</b> to Level ' + esc(head.lv) + ': ' + esc(head.names.join(' + ')) + '</span>' + (m.sub ? '<span class="xph-s">' + esc(m.sub) + '</span>' : '');
    return d;
  }
  const over = () => { let o = Math.max(0, document.documentElement.scrollHeight - root.innerHeight); document.querySelectorAll('#rbApp .rb-scr,#rbMain').forEach(e => { o = Math.max(o, e.scrollHeight - e.clientHeight); }); return o; };
  function paintHome() {
    const hh = document.querySelector('#rbApp .s4hh'); if (!hh) return;
    hh.querySelectorAll(':scope > .xph-l').forEach(e => e.remove());
    const m = xpModel(); if (!m) return; css();
    const had = over() > 1, el = lineEl(m, 'in-s4'); hh.appendChild(el);   // last in the hub: the goal line (top), the Tonight card, the settle window and the house strip all stay where they are, and the strip's neighbour chip (tc/s4firstdart.js, placed just above the strip) is never under it
    if (!had && over() > 1) el.remove();   // no room: the hub would start to scroll because of this line, so it is not drawn (the Locker still shows it)
  }
  function paintLoadout() {
    const main = document.getElementById('rbMain'); if (!main) return;
    main.querySelectorAll('.xph-l').forEach(e => e.remove());
    if (!main.querySelector('[data-lk="load"][aria-selected="true"]')) return;
    const ring = main.querySelector('.rb-ring'), card = ring && ring.closest('.rb-card'); if (!card) return;
    const m = xpModel(); if (!m) return; css(); card.after(lineEl(m, 'in-lk'));
  }
  function paintStats() {
    const main = document.getElementById('rbMain'); if (!main) return;
    main.querySelectorAll('.xph-b').forEach(e => e.remove());
    const tiles = main.querySelector('.rb-tile4'); if (!tiles) return;
    const h = history(car()); if (!h) return; css();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'xph-b'; b.setAttribute('data-xph-open', '1'); b.setAttribute('aria-label', 'Personal bests and history');
    b.innerHTML = '<span>Personal bests and history</span><span aria-hidden="true">›</span>'; tiles.after(b);
  }

  function sheetHtml(h) {
    const tile = (k, v, s) => '<div class="xph-t"><small>' + esc(k) + '</small><b>' + esc(v) + '</b>' + (s ? '<em>' + esc(s) + '</em>' : '') + '</div>';
    const tiles = h.bests.map(x => tile(x.label, x.value, x.sub));
    if (h.t180) tiles.push(tile('180s in your career', String(h.t180)));
    if (h.avg != null) tiles.push(tile('Career average', h.avg.toFixed(1), h.played + ' match' + (h.played === 1 ? '' : 'es')));
    if (h.played) tiles.push(tile('Record', h.wins + '–' + h.losses, h.streak > 0 ? h.streak + ' win' + (h.streak === 1 ? '' : 's') + ' in a row now' : ''));
    let s = '<div class="xph-hd"><h3 id="xphH">Personal bests</h3><button type="button" class="xph-x" aria-label="Close personal bests">' + SVGX + '</button></div>';
    s += tiles.length ? '<div class="xph-g">' + tiles.join('') + '</div>' : '';
    if (h.recent.length) { const hi = Math.max.apply(null, h.recent.concat(h.avg || 0)) * 1.1, lo = Math.min.apply(null, h.recent) * .7;
      s += '<span class="xph-k">Last ' + h.recent.length + ' match averages</span><div class="xph-f" role="img" aria-label="Match averages, oldest to newest: ' + esc(h.recent.join(', ')) + '">' + h.recent.map(x => '<span>' + esc(x) + '<i style="height:' + Math.max(8, Math.round((x - lo) / Math.max(1, hi - lo) * 40)) + 'px"></i></span>').join('') + '</div>';
      if (h.avg != null) { const d = h.recent[h.recent.length - 1] - h.avg; s += '<p class="xph-n">Latest ' + (Math.abs(d) < .05 ? 'level with' : Math.abs(d).toFixed(1) + (d > 0 ? ' above' : ' below')) + ' your career average of ' + esc(h.avg.toFixed(1)) + '</p>'; } }
    if (h.results.length) s += '<span class="xph-k">Last ' + h.results.length + ' results</span><div class="xph-p" aria-label="Results, oldest to newest: ' + esc(h.results.join(' ')) + '">' + h.results.map(x => '<i class="' + (x === 'W' ? 'w' : 'l') + '">' + esc(x) + '</i>').join('') + '</div>';
    if (h.events.length) s += '<span class="xph-k">Circuit events</span><ul>' + h.events.map(e => '<li><span class="wk">Wk ' + esc(e.week) + '</span><span class="nm">' + esc(e.name) + (e.finName ? '<small>' + esc(e.finName) + '</small>' : '') + '</span><span class="r">' + (e.prize ? esc(money(e.prize)) : '') + '</span></li>').join('') + '</ul>' +
      '<p class="xph-n">' + esc(h.ev.n) + ' event' + (h.ev.n === 1 ? '' : 's') + ' played · ' + esc(h.ev.titles) + ' won · ' + esc(money(h.ev.prize)) + ' prize money' + (h.ev.n > h.events.length ? ' · latest ' + h.events.length + ' shown' : '') + '</p>';
    if (!tiles.length && !h.recent.length && !h.events.length) s += '<p class="xph-n">Your numbers start here. Play a match to record them.</p>';
    return '<div class="xph-box">' + s + '<button type="button" class="xph-done">Done</button></div>';
  }
  function openSheet(from) {
    const app = document.getElementById('rbApp'); if (!app || app.querySelector('.xph-c')) return;
    const h = history(car()); if (!h) return; css();
    const prev = from || document.activeElement, d = document.createElement('div'); d.className = 'xph-c'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'xphH'); d.innerHTML = sheetHtml(h);
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } else if (ev.key === 'Tab') { const f = [...d.querySelectorAll('button')], i = f.indexOf(document.activeElement); ev.preventDefault(); f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } };
    const close = () => { d.remove(); document.removeEventListener('keydown', key, true); try { const t = prev && prev.isConnected ? prev : document.querySelector('#rbApp [data-xph-open]'); t && t.focus && t.focus(); } catch (e) {} };
    d.addEventListener('click', ev => { if (ev.target === d || (ev.target.closest && ev.target.closest('.xph-x,.xph-done'))) close(); });
    app.appendChild(d); document.addEventListener('keydown', key, true); const x = d.querySelector('.xph-x'); if (x) x.focus();
  }
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('#rbApp [data-xph-open]'); if (!b) return; ev.preventDefault(); openSheet(b); }, true);

  const paint = () => { try { paintHome(); } catch (e) {} try { paintLoadout(); } catch (e) {} try { paintStats(); } catch (e) {} };
  const _wire = UI.wire; UI.wire = function () { const r = _wire.apply(this, arguments); paint(); return r; };
  root.TOPS_XPHIST = Object.assign({ on: true, paint, open: openSheet, model: xpModel }, API);
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
