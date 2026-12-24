/* TOPS S4 CAREER HUB OBJECTIVE LINE + CALENDAR (Builder, 14 Dec; backlog 17 and 48). ON by default. Kill switch: ?objective=0 (held in sessionStorage tops_objhub for that
   tab session only, like tc/s4payoff.js; never localStorage; ?objective=1 turns it back on). Flag off: this file draws nothing and adds no CSS, so the hub is the same as before.
   1. One line at the top of the Home hub (#rbApp .s4hh): the NEXT career objective, always visible, never behind a tap. It is a button: a tap on it opens
      the calendar, so the line and the calendar are one target.
   2. The calendar sheet: what week it is, what is next, this week's events, what is coming in the next few weeks, the last result.
   Everything is READ from the save and the Circuit rules through tc/s4objective.js (hub, calendar) and the fixture feed (tc/s4feed.js). Nothing is
   written to the save, nothing is booked or paid here, no timer, no streak, no currency. The model works on a shallow copy of the circuit with the
   game's real bank (career().bank) so the stored circuit is never touched. */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  const KEY = 'tops_objhub';
  const on = (() => { try { const q = new URLSearchParams(location.search).get('objective'); if (q === '0' || q === '1') { try { sessionStorage.setItem(KEY, q); } catch (e) {} return q === '1'; } const v = sessionStorage.getItem(KEY); if (v === '0' || v === '1') return v === '1'; } catch (e) {} return true; })();   // same pattern as tc/s4payoff.js: session only, nothing written to localStorage, so a device can never be left stuck off
  const UI = window.TOPS_S3UI; if (!on || !UI || typeof UI.wire !== 'function') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SVG = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const IC = {
    trophy: SVG('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/>'),
    up: SVG('<path d="M5 11l7-7 7 7M5 19l7-7 7 7"/>'),
    dart: SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>'),
    cal: SVG('<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
    x: SVG('<path d="M6 6l12 12M18 6L6 18"/>')
  };
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const O = () => window.TOPS_S4OBJ;
  // a copy of the circuit with the game's one real bank in it: the stored circuit is never written
  const snap = () => { try { const c = typeof career === 'function' ? career() : null; if (!c || c.run || !c.circuit) return null; return { circuit: Object.assign({}, c.circuit, { bank: +c.bank || 0 }) }; } catch (e) { return null; } };
  const model = () => { try { const o = O(), s = snap(); return o && s ? { s, goal: o.hub(s) } : null; } catch (e) { return null; } };

  const CSS = '#rbApp .s4oh-d{display:block;margin-top:5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:500 13px/1.2 var(--tk-font-body,Barlow,sans-serif);color:var(--tk-muted,#A6A8AE)}#rbApp .s4oc-more3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 16px}#rbApp .s4oc-more3 button{min-height:52px;border:0;border-radius:10px;background:var(--tk-raised,#1D2025);color:var(--tk-text,#F4F0E8);font:600 15px/1.2 var(--tk-font-body,Barlow,sans-serif);cursor:pointer}#rbApp .s4oc-more3 small{display:block;font-weight:500;font-size:12px;color:var(--tk-muted,#A6A8AE)}' +
    '#rbApp .s4oh{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin:0;padding:6px 8px 6px 12px;box-sizing:border-box;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);color:var(--tk-text,#F1ECE2);text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#rbApp .s4oh:active{background:var(--tk-raised,#24262B)}#rbApp .s4oh:focus-visible,#rbApp .s4oc button:focus-visible{outline:2px solid var(--tk-text,#F1ECE2);outline-offset:2px}' +
    '#rbApp .s4oh-ic{flex:0 0 22px;width:22px;height:22px;color:var(--tk-text,#F1ECE2)}#rbApp .s4oh.gold .s4oh-ic{color:var(--tk-gold,#F2C14E)}' +
    '#rbApp .s4oh svg,#rbApp .s4oc svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}' +
    '#rbApp .s4oh-tx{flex:1 1 auto;min-width:0}#rbApp .s4oh-t{display:block;font:600 15px/1.15 var(--tk-font-label,"Barlow Condensed",system-ui,sans-serif);letter-spacing:.03em;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '#rbApp .s4oh-b{display:block;height:4px;margin-top:6px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}#rbApp .s4oh-b i{display:block;height:100%;border-radius:2px;background:var(--tk-green,#47B881)}' +
    '#rbApp .s4oh-cal{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:52px;padding-left:10px;border-left:1px solid var(--tk-divider,#34363C);color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .s4oh-cal i{display:block;width:20px;height:20px}#rbApp .s4oh-cal small{font:600 12px/1.1 var(--tk-font-body,Inter,system-ui,sans-serif);letter-spacing:.02em}' +
    '#rbApp .s4hh.s4oh-on .s4hh-room{height:max(150px,min(46vh,calc(100vh - 536px),calc(100dvh - 536px)))}' +
    '@media (max-width:999px),(max-height:559px){body.hubsettle #rbApp .s4hh>.s4oh{order:-1;margin-bottom:6px}body.hubsettle #rbApp .s4hh.s4oh-on .s4hh-room{height:max(150px,min(46vh,calc(100vh - 616px),calc(100dvh - 616px)))}}' +
    '@media (min-width:821px){#rbApp.s4hh-on .s4hh.s4oh-on{grid-template-rows:auto auto 1fr}#rbApp.s4hh-on .s4hh.s4oh-on .s4oh{grid-column:1 / -1;grid-row:1}#rbApp.s4hh-on .s4hh.s4oh-on .s4hh-room{grid-row:2 / span 2}#rbApp.s4hh-on .s4hh.s4oh-on .s4hh-strip{grid-row:2}#rbApp.s4hh-on .s4hh.s4oh-on .s4hh-tn{grid-row:3}}' +
    // the sheet
    '#rbApp .s4oc{position:fixed;inset:0;z-index:66;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,5,7,.72)}' +
    '#rbApp .s4oc-box{width:100%;max-width:480px;max-height:88vh;max-height:88dvh;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));border-radius:16px 16px 0 0;background:var(--tk-canvas,#101114);border-top:1px solid var(--tk-divider,#34363C);color:var(--tk-text,#F1ECE2);animation:s4ocUp .2s ease-out}' +
    '@keyframes s4ocUp{from{transform:translateY(24px);opacity:.4}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){#rbApp .s4oc-box{animation:none}}' +
    '#rbApp .s4oc-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px}' +
    '#rbApp .s4oc .k{display:block;font:700 12px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:var(--tk-muted,#8D9391)}' +
    '#rbApp .s4oc h3{margin:4px 0 0;font:400 34px/.95 var(--tk-font-display,"Bebas Neue",Impact,sans-serif);letter-spacing:.04em;text-transform:uppercase}' +
    '#rbApp .s4oc-x{flex:0 0 44px;width:44px;height:44px;padding:11px;box-sizing:border-box;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);color:var(--tk-text,#F1ECE2);cursor:pointer}' +
    '#rbApp .s4oc-goal{display:flex;gap:10px;align-items:center;margin:0 0 14px;padding:10px 12px;border-radius:10px;background:var(--tk-surface,#1C1D21);border:1px solid var(--tk-divider,#34363C)}' +
    '#rbApp .s4oc-goal .ic{flex:0 0 22px;width:22px;height:22px}#rbApp .s4oc-goal.gold .ic{color:var(--tk-gold,#F2C14E)}#rbApp .s4oc-goal b{display:block;font:600 16px/1.2 var(--tk-font-label,"Barlow Condensed",system-ui,sans-serif);letter-spacing:.03em}' +
    '#rbApp .s4oc-sec{margin:0 0 16px}#rbApp .s4oc-sec>.k{margin:0 0 6px}' +
    '#rbApp .s4oc-next{padding:12px;border-radius:10px;background:var(--tk-surface,#1C1D21);border:1px solid var(--tk-divider,#34363C);border-left:3px solid var(--tk-red,#E2232A)}' +
    '#rbApp .s4oc-next b{display:block;font:400 26px/1 var(--tk-font-display,"Bebas Neue",Impact,sans-serif);letter-spacing:.05em;text-transform:uppercase}#rbApp .s4oc-next small{display:block;margin-top:5px;font:500 13px/1.3 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .s4oc ul{list-style:none;margin:0;padding:0;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);overflow:hidden}' +
    '#rbApp .s4oc li{display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:44px;box-sizing:border-box}#rbApp .s4oc li+li{border-top:1px solid var(--tk-divider,#34363C)}' +
    '#rbApp .s4oc li .wk{flex:0 0 68px;white-space:nowrap;font:700 12px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .s4oc li .nm{flex:1 1 auto;min-width:0}#rbApp .s4oc li .nm b{display:block;font:600 15px/1.2 var(--tk-font-label,"Barlow Condensed",system-ui,sans-serif);letter-spacing:.03em}#rbApp .s4oc li .nm small{display:block;margin-top:2px;font:500 12px/1.25 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .s4oc li .r{flex:0 0 auto;text-align:right;font:600 13px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif)}#rbApp .s4oc li .r em{display:block;margin-top:2px;font:700 12px/1.2 var(--tk-font-body,Inter,system-ui,sans-serif);font-style:normal;letter-spacing:.04em;color:var(--tk-gold,#F2C14E)}' +
    '#rbApp .s4oc li.off .r{color:var(--tk-muted,#8D9391)}' +
    '#rbApp .s4oc-more{margin:6px 2px 0;font:500 12px/1.3 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}' +
    '#rbApp .s4oc-last{padding:10px 12px;border-radius:10px;border:1px solid var(--tk-divider,#34363C);background:var(--tk-surface,#1C1D21);font:500 13px/1.35 var(--tk-font-body,Inter,system-ui,sans-serif);color:var(--tk-sub,#B9B4AA)}#rbApp .s4oc-last b{color:var(--tk-text,#F1ECE2)}' +
    '#rbApp .s4oc-done{width:100%;min-height:48px;margin-top:4px;border-radius:10px;border:1.5px solid rgba(255,255,255,.3);background:none;color:var(--tk-text,#F1ECE2);font:700 14.5px/1 var(--tk-font-body,Inter,system-ui,sans-serif);cursor:pointer}' +
    '@media (max-height:700px){#rbApp .s4oc-box{padding-top:12px}#rbApp .s4oc h3{font-size:28px}#rbApp .s4oc-sec{margin-bottom:12px}}';

  const wkLabel = r => r.on ? 'Wk ' + r.from + ' on' : r.to > r.from ? 'Wk ' + r.from + ' to ' + r.to : 'Week ' + r.from;
  function costCell(r) { return r.canAfford ? (r.cost ? money(r.cost) : 'Free') : 'Need ' + money(r.cost); }

  // S5: what it is all for, always there under the next step (tc/spine.js)
  const SP = () => window.TOPS_SPINE, dream = () => { try { const t = SP() && SP().trot(); if (t && t.n >= 4) return '<span class="s4oh-d">' + esc(t.tip) + '</span>'; const g = SP() && SP().goal(); return g ? '<span class="s4oh-d">' + esc(g.champ ? g.dream : g.line) + '</span>' : ''; } catch (e) { return ''; } };
  // S5: the calendar's own page two: the road, the list, giving back; a losing run gets a straight answer; Brisbane gets its score
  function more() { const P = SP(); if (!P) return ''; try { const L = P.list() || [], n = L.filter(g => g.done).length, t = P.trot(), tie = P.tie(), near = (P.nextList(1) || [])[0];
    return (t ? '<section class="s4oc-sec"><span class="k">' + t.n + ' losses in a row</span><div class="s4oc-last"><b>' + esc(t.line) + '</b> ' + esc(t.tip) + '</div></section>' : '') + (tie && window.TOPS_S3 && TOPS_S3._circ().level === 4 ? '<section class="s4oc-sec"><span class="k">New Zealand v Australia</span><div class="s4oc-last">' + esc(tie.line) + '</div></section>' : '') +
      (near ? '<section class="s4oc-sec"><span class="k">Next on the list</span><div class="s4oc-last"><b>' + esc(near.n) + '</b>. ' + esc(near.d) + (near.need > 1 ? ' (' + near.have + ' of ' + near.need + ')' : '') + '</div></section>' : '') +
      '<div class="s4oc-more3"><button type="button" data-spopen="road">The road</button><button type="button" data-spopen="list">The list<small>' + n + ' of ' + L.length + '</small></button><button type="button" data-spopen="give">Give back</button></div>'; } catch (e) { return ''; } }

  function lineHtml(g, week) {
    const bar = g.pct != null ? '<span class="s4oh-b" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + g.pct + '"><i style="width:' + g.pct + '%"></i></span>' : '';
    return '<span class="s4oh-ic">' + (IC[g.icon] || IC.dart) + '</span><span class="s4oh-tx"><span class="s4oh-t">' + esc(g.text) + '</span>' + bar + dream() + '</span>' +
      '<span class="s4oh-cal"><i>' + IC.cal + '</i><small>Calendar</small></span>';
  }

  let onLine = false;   /* the goal line held the focus when its node was taken away by a redraw */
  document.addEventListener('focusin', ev => { onLine = !!(ev.target && ev.target.closest && ev.target.closest('#rbApp [data-s4oh]')); }, true);
  document.addEventListener('pointerdown', () => { onLine = false; }, true);
  function paint() {
    try {
      const h = document.querySelector('#rbApp .s4hh'); if (!h) return;
      const old = h.querySelector(':scope > .s4oh'), had = !!old && old === document.activeElement; if (old) old.remove();
      const m = model(); if (!m || !m.goal) { h.classList.remove('s4oh-on'); return; }
      if (!document.getElementById('s4oh-css')) { const s = document.createElement('style'); s.id = 's4oh-css'; s.textContent = CSS; document.head.appendChild(s); }
      const b = document.createElement('button'); b.type = 'button'; b.className = 's4oh' + (m.goal.gold ? ' gold' : ''); b.dataset.kind = m.goal.kind; b.setAttribute('data-s4oh', '1');
      b.setAttribute('aria-label', 'Next goal: ' + m.goal.text + '. Open the calendar');
      b.innerHTML = lineHtml(m.goal, m.s.circuit.week);
      h.insertBefore(b, h.firstChild); h.classList.add('s4oh-on');
      /* the hub's portrait redraw replaces every node, the focused line included: a keyboard or screen-reader user keeps their place (only when focus fell to the page, never taken from another control) */
      if ((had || onLine) && (!document.activeElement || document.activeElement === document.body) && !document.querySelector('#rbApp .s4oc')) b.focus({ preventScroll: true });
    } catch (e) {}
  }

  function sheetHtml(cal) {
    const g = cal.goal;
    const goal = g ? '<div class="s4oc-goal' + (g.gold ? ' gold' : '') + '"><span class="ic">' + (IC[g.icon] || IC.dart) + '</span><div><span class="k">Your goal</span><b>' + esc(g.text) + '</b></div></div>' : '';
    const nx = cal.next || {}, nextK = nx.kind === 'live' ? 'Next match' : nx.kind === 'book' ? 'Next event' : 'This week';
    const next = '<section class="s4oc-sec"><span class="k">' + nextK + '</span><div class="s4oc-next"><b>' + esc(nx.text) + '</b>' + (nx.sub ? '<small>' + esc(nx.sub) + '</small>' : '') + '</div></section>';
    const hereRows = cal.here.map(r => '<li' + (r.canAfford ? '' : ' class="off"') + '><span class="nm"><b>' + esc(r.name) + '</b><small>' + esc(r.where) + (r.every === 1 ? ' · Every week' : r.until ? ' · Open to week ' + r.until : '') + '</small></span><span class="r">' + esc(costCell(r)) + (r.tag ? '<em>' + esc(r.tag) + '</em>' : '') + '</span></li>').join('');
    const here = cal.live ? '<section class="s4oc-sec"><span class="k">This week</span><ul><li><span class="nm"><b>' + esc(cal.live.name) + '</b><small>' + esc(cal.live.where) + '</small></span><span class="r">You are in</span></li></ul></section>'
      : hereRows ? '<section class="s4oc-sec"><span class="k">This week</span><ul>' + hereRows + '</ul>' + (cal.hereMore ? '<p class="s4oc-more">' + cal.hereMore + ' more in the Circuit on your phone</p>' : '') + '</section>' : '';
    const comingRows = cal.coming.map(r => '<li><span class="wk">' + esc(wkLabel(r)) + '</span><span class="nm"><b>' + esc(r.name) + '</b><small>' + esc(r.where) + '</small></span><span class="r">' + esc(costCell(r)) + (r.tag ? '<em>' + esc(r.tag) + '</em>' : '') + '</span></li>').join('');
    const coming = '<section class="s4oc-sec"><span class="k">Coming up</span>' + (comingRows ? '<ul>' + comingRows + '</ul>' : '<div class="s4oc-last">Nothing new in the next few weeks. Events you can enter now stay open.</div>') + '</section>';
    const l = cal.last, last = l ? '<section class="s4oc-sec"><span class="k">Last result</span><div class="s4oc-last"><b>' + esc(l.name) + '</b> · ' + esc(l.finName) + ' · week ' + l.week + (l.prize ? ' · ' + money(l.prize) : '') + '</div></section>' : '';
    return '<div class="s4oc-box"><div class="s4oc-hd"><div><span class="k">Week ' + cal.week + ' · ' + esc(cal.levelName) + '</span><h3 id="s4ocH">Calendar</h3></div><button type="button" class="s4oc-x" aria-label="Close the calendar">' + IC.x + '</button></div>' +
      goal + next + here + coming + last + more() + '<button type="button" class="s4oc-done">Done</button></div>';
  }

  function openSheet(from) {
    const app = document.getElementById('rbApp'); if (!app || app.querySelector('.s4oc')) return;
    let cal = null; try { const s = snap(), o = O(); cal = s && o ? o.calendar(s) : null; } catch (e) {} if (!cal) return;
    if (!document.getElementById('s4oh-css')) { const s = document.createElement('style'); s.id = 's4oh-css'; s.textContent = CSS; document.head.appendChild(s); }
    const prev = from || document.activeElement, d = document.createElement('div'); d.className = 's4oc'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 's4ocH');
    d.innerHTML = sheetHtml(cal);
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } else if (ev.key === 'Tab') { const f = [...d.querySelectorAll('button')], i = f.indexOf(document.activeElement); ev.preventDefault(); f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } };
    const close = () => { d.remove(); document.removeEventListener('keydown', key, true); try { const t = prev && prev.isConnected ? prev : document.querySelector('#rbApp [data-s4oh]'); if (t && t.focus) t.focus(); else onLine = true;   /* closed in the middle of a redraw: paint() puts it back */ } catch (e) {} };   // the hub can redraw while the sheet is open: focus the line that is on the page now
    d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('.s4oc-x,.s4oc-done')) close(); });
    app.appendChild(d); document.addEventListener('keydown', key, true); const x = d.querySelector('.s4oc-x'); if (x) x.focus();
  }
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('#rbApp [data-s4oh]'); if (!b) return; ev.preventDefault(); openSheet(b); }, true);

  const _wire = UI.wire; UI.wire = function () { const r = _wire.apply(this, arguments); paint(); return r; };
  window.TOPS_S4OBJHUB = { on: true, paint, open: openSheet, model };
})();
