/* S4 HOUSE HUB (Producer 30 Nov 10:06, Hayden's playtest: the street felt disconnected; he loves the house and upgrading it; ChatGPT launch
   spec 9.1). Behind ?s4=1. The landing is your house: one fixed picture of the room (pre-rendered plate, no real-time 3D), your player's
   still in it, four labelled hotspots, and tonight's match one tap away.
   1 Home tab (the first tab): the room (~45-50% of the screen) and the Tonight card (always above the fold at 360 x 640: the room shrinks first).
     Tonight: PLAY TONIGHT · $entry, 'Bank after entry: $x'. One tap books tonight's event (the Circuit's own booking and payment) and plays
     it (the game's own Play next: the walk-on); the button disables on the tap; a confirm sheet only when the entry is over half the bank.
     Once booked it reads PLAY MATCH / CONTINUE EVENT. 'Change event' opens the Circuit (your Phone).
   2 Hotspots: Phone (the Circuit, with a My Phone header, shortcuts and at most one message from something real that happened), Dartboard
     (Practice), Trophy shelf (your real trophies drawn in; the cabinet), Card wall (3-6 of your cards; the binder).
   3 Renovate: the same plot in 7 stages (Director's 7 tiers, Career's home-ladder prices and rules, tc/home.js buyHome: the tour reserve
     stays). RENOVATE with progress to the next stage, a confirm sheet (now, next, cost, bank, bank after), a short before/after reveal.
     Trophies and cards carry over. No gameplay bonus (nothing here is read by a throw).
   4 Inside / Outside (the stage's exterior render). Bottom nav: Home, Phone, Money, Shop, Locker. The street is behind ?town=1.
   Perf: one plate (the current stage only, ~120-210 KB), HTML hotspots; card art loads after the room; the hub is hidden in a match. */
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  const UI = window.TOPS_S3UI; if (!FLAG || !UI || !window.TOPS_HOME) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-NZ');
  const asset = u => { try { return window.TOPS_S3_IMG ? TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  const H = window.TOPS_HOME, CI = () => window.TOPS_CIRCUIT, K = () => { try { const c = career(); return c && c.circuit; } catch (e) { return null; } };
  const STAGE = ['Run-down shack', 'Patched up', 'The do-up', 'Renovated', 'Extended', 'The showhome', 'The mansion'];
  // where each hotspot sits on a stage's plate (% of the 3:2 picture). Placeholder interiors for now (Director's same-plot set replaces them)
  /* where each interactive object sits on a stage's plate, in % of the plate: each plate ships its own home_int_<id>.hot.json next to it
     (s3/town/art/home), so a new interior brings its own shapes. These are the same numbers, for the first paint before the file loads. */
  const HOT = {"beach":{"board":{"shape":"ellipse","cx":33.7,"cy":37.5,"rx":7,"ry":10.5},"shelf":{"shape":"rect","x":71,"y":21,"w":20,"h":33},"cards":{"shape":"rect","x":47,"y":15,"w":22,"h":14},"phone":{"shape":"ellipse","cx":15,"cy":76,"rx":4,"ry":6}},"bungalow":{"board":{"shape":"ellipse","cx":36,"cy":36,"rx":8.5,"ry":12.5},"shelf":{"shape":"rect","x":79,"y":12,"w":18,"h":41},"cards":{"shape":"rect","x":12,"y":26,"w":22,"h":14},"phone":{"shape":"ellipse","cx":16,"cy":72,"rx":4,"ry":6}},"flat":{"board":{"shape":"ellipse","cx":37.5,"cy":33,"rx":8.5,"ry":12.5},"shelf":{"shape":"rect","x":74,"y":24,"w":17,"h":20},"cards":{"shape":"rect","x":48,"y":8,"w":22,"h":14},"phone":{"shape":"ellipse","cx":13,"cy":60,"rx":4,"ry":6}},"lifestyle":{"board":{"shape":"rect","x":23,"y":28,"w":24,"h":20},"shelf":{"shape":"rect","x":80,"y":20,"w":17,"h":40},"cards":{"shape":"rect","x":53,"y":11,"w":22,"h":14},"phone":{"shape":"ellipse","cx":14,"cy":80,"rx":4,"ry":6}},"mansion":{"board":{"shape":"rect","x":19,"y":36,"w":28,"h":19},"shelf":{"shape":"rect","x":79,"y":12,"w":18,"h":46},"cards":{"shape":"rect","x":22,"y":17,"w":22,"h":14},"phone":{"shape":"ellipse","cx":45,"cy":85,"rx":4,"ry":6}},"shack":{"board":{"shape":"ellipse","cx":38,"cy":35,"rx":9.5,"ry":14.5},"shelf":{"shape":"rect","x":74,"y":24,"w":19,"h":19},"cards":{"shape":"rect","x":50,"y":10,"w":22,"h":14},"phone":{"shape":"ellipse","cx":17,"cy":62,"rx":4,"ry":6}},"villa":{"board":{"shape":"ellipse","cx":33,"cy":38,"rx":5.5,"ry":8},"shelf":{"shape":"rect","x":72,"y":30,"w":15,"h":16},"cards":{"shape":"rect","x":43,"y":13,"w":22,"h":14},"phone":{"shape":"ellipse","cx":18,"cy":78,"rx":4,"ry":6}}};
  const hotFor = id => HOT[id] || HOT.bungalow, HOTLOADED = {};
  function loadHot(id) { if (HOTLOADED[id]) return; HOTLOADED[id] = 1; try { fetch(asset('s3/town/art/home/home_int_' + id + '.hot.json')).then(r => r.ok ? r.json() : null).then(j => {
      if (j && j.spots && JSON.stringify(j.spots) !== JSON.stringify(HOT[id])) { HOT[id] = j.spots; const h = document.querySelector('#rbApp .s4hh'); if (h && h.dataset.home === id) render(); } }).catch(() => {}); } catch (e) {} }
  const IC = { phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v4a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 12v4M9 20h6M10 16h4"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="6" width="10" height="14" rx="1.5"/><path d="M9 4h9.5A1.5 1.5 0 0120 5.5V17"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><rect x="10" y="14" width="4" height="6"/><path d="M15 12.5h2"/></svg>',
    inn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18v-5a2 2 0 012-2h12a2 2 0 012 2v5"/><path d="M3 18h18M6 11V8a2 2 0 012-2h8a2 2 0 012 2v3M5 18v2M19 18v2"/></svg>',
    hammer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4l6 6-3 3-6-6z"/><path d="M11 7L3.5 14.5a2.1 2.1 0 003 3L14 10"/></svg>' };
  UI.home = true;
  UI.TABS.splice(0, UI.TABS.length, ['home', 'Home'], ['circuit', 'Phone'], ['money', 'Money'], ['shop', 'Shop'], ['locker', 'Locker']);
  const _owns = UI.owns; UI.owns = t => t === 'home' || _owns(t);
  const _view = UI.view; UI.view = function (t) { if (t === 'home') { try { return house(); } catch (e) { console.warn('s4 house', e); return '<p class="rb-sub">Your house is on its way.</p>'; } } const h = _view.apply(this, arguments); if (t === 'circuit') { try { return phoneHead() + h; } catch (e) {} } return h; };

  /* ---------- tonight ---------- */
  function tonight() {
    const S3 = window.TOPS_S3, C = CI(), k = K(); if (!S3 || !C || !k) return null; const v = S3.view(); if (!v) return null;
    if (v.live) { const L = v.live, mid = (L.results || []).length > 0; return { live: true, label: mid ? 'Continue event' : 'Play match', ev: L.n, where: L.where, line: `${L.roundName} v ${L.opp.name}`, bank: v.bank }; }
    let id = null; try { id = window.TOPS_S4HUB && TOPS_S4HUB.recommend ? TOPS_S4HUB.recommend(k, C, C.calendar(k)) : null; } catch (e) {}
    const e = id ? v.calendar.find(x => x.id === id) : v.calendar.find(x => x.canAfford && !x.invite);
    if (!e) return { none: true, bank: v.bank, week: v.week };
    return { id: e.id, ev: e.n, where: e.where, cost: e.cost, bank: v.bank, after: v.bank - e.cost, size: e.size, week: v.week };
  }
  /* ---------- the phone's one message: only from something that really happened in your career ---------- */
  function npc() {
    try { const L = window.TOPS_LIVING; const t = tonight();
      if (L && !L.off && t && t.live) { const nm = (t.line.split(' v ')[1] || '').trim(), r = nm && L.rivalFor && L.rivalFor(nm); if (r && r.met) return { from: 'Back Page', t: `You and ${nm} again: ${r.won || 0}–${r.lost || 0} so far.` }; }
      if (L && !L.off && L.latest) { const ed = L.latest(); if (ed && ed.lead && K() && K().gazetteNew) return { from: 'Back Page', t: String(ed.lead.h || ed.lead.t || ed.lead).slice(0, 110) }; }
      const k = K(); if (k && !(k.history || []).length && !k.live) return { from: 'Jonno', t: 'We’re one short at the Kauri tonight. 501, knockout. You in? First beer’s on me.' };
    } catch (e) {}
    return null; }
  function phoneHead() {
    const m = npc(), latest = (() => { try { return window.TOPS_LIVING && !TOPS_LIVING.off && TOPS_LIVING.latest(); } catch (e) { return null; } })();
    return `<div class="s4ph"><div class="s4ph-hd"><span class="s4ph-ic">${IC.phone}</span><b>My Phone</b></div>
      <div class="s4ph-sc" role="group" aria-label="Shortcuts"><button type="button" data-hh="ph-events">Events</button><button type="button" data-hh="ph-tab"${window.TOPS_TAB_SHUT ? ' aria-disabled="true" class="off"' : ''}>TAB${window.TOPS_TAB_SHUT ? '<small>Soon</small>' : ''}</button><button type="button" data-hh="ph-rivals">Rivals</button><button type="button" data-hh="ph-back">Back Page${latest ? '' : '<small>Soon</small>'}</button></div>
      ${m ? `<div class="s4ph-msg"><span class="av" aria-hidden="true">${esc(m.from[0])}</span><span><small>${esc(m.from)}</small>${esc(m.t)}</span></div>` : ''}</div>`;
  }
  /* ---------- the house ---------- */
  function trophiesHtml() { try { const t = TC_API.st(), L = TC_API.D.TROPHIES; const won = L.filter(x => (t.troph || []).some(y => y.id === x.id)).slice(-3);
      return won.length ? won.map(x => `<img alt="" src="${asset('assets/cards/' + x.img + '.webp')}">`).join('') : ''; } catch (e) { return ''; } }
  function cardsOwned() { try { const t = TC_API.st(), D = TC_API.D; const own = Object.keys(t.own || {}).filter(id => t.own[id] > 0); const ids = own.slice(-6);
      return ids.map(id => { const c = D.CARDS.find(x => (x.id || x[0]) === id); return { id, r: c ? (c.rarity || c[4] || 'common') : 'common' }; }); } catch (e) { return []; } }
  let IO = 'int', VIS = 0;
  // home visits (one per page load): the hotspot names show on the first two
  function visits() { if (!VIS) { let n = 0; try { n = (+localStorage.getItem('tops_s4hh_v') || 0) + 1; localStorage.setItem('tops_s4hh_v', String(n)); } catch (e) { n = 1; } VIS = n; } return VIS; }
  function house() {
    const c = career(), hv = H.view(c), id = hv.home.id, tier = hv.tier, sp = hotFor(id), t = tonight(), nx = hv.homes.find(h => h.state === 'next');
    const pl = asset(`s3/town/art/home/home_${IO === 'ext' ? 'ext' : 'int'}_${id}.webp`);
    let me = ''; try { V.preview(false); } catch (e) {} try { me = V.heroShot(save.look, save.name || 'You', (c.tier | 0), save.flight) || ''; } catch (e) {}
    if (!me) setTimeout(() => { try { const u = V.heroShot(save.look, save.name || 'You', (career().tier | 0), save.flight), f = document.querySelector('.s4hh-me'); if (u && f) { f.src = u; f.hidden = false; } } catch (e) {} }, 900);
    const cards = cardsOwned(), tro = trophiesHtml(), msg = npc();
    /* Hayden (30 Nov): no labels on the scene. Each object you can use glows softly around its own shape (a blurred warm rim, breathing
       slowly); the button over it is invisible and carries the name for screen readers. A tiny name tag shows on your first visit (it
       fades after 1.5 s) or while you hold the object. */
    const box = o => o.shape === 'ellipse' ? { x: o.cx - o.rx, y: o.cy - o.ry, w: o.rx * 2, h: o.ry * 2 } : { x: o.x, y: o.y, w: o.w, h: o.h };
    // every glow is a soft oval halo around the object's area (a shelf or a card wall too): never a box
    const shape = (k, cls) => { const b = box(sp[k]), f = sp[k].shape === 'ellipse' ? 1 : .62; return `<ellipse class="${cls} g-${k}" cx="${b.x + b.w / 2}" cy="${b.y + b.h / 2}" rx="${b.w / 2 * (f === 1 ? 1.06 : .86)}" ry="${b.h / 2 * (f === 1 ? 1.06 : .95)}"/>`; };
    const KS = ['board', 'shelf', 'cards', 'phone'], NAMES = { board: 'Practice', shelf: 'Trophies', cards: 'Cards', phone: 'Phone' };
    const glow = `<svg class="s4hh-glow b" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${KS.map(k => shape(k, 'h')).join('')}</svg><svg class="s4hh-glow r" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${KS.map(k => shape(k, 'm')).join('')}</svg>`;
    const spot = (k, extra) => { const b = box(sp[k]); return `<button type="button" class="s4hh-sp s4hh-${k}${b.x + b.w > 84 ? ' tr' : b.x < 14 ? ' tl' : ''}" data-hh="${k}" aria-label="${NAMES[k]}" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%">${extra || ''}<span class="tg" aria-hidden="true">${NAMES[k]}</span></button>`; };
    const PHONE = `<span class="ph${msg ? ' msg' : ''}" aria-hidden="true"><i></i></span>`;
    const pct = nx ? Math.max(0, Math.min(1, hv.spendable / Math.max(1, nx.price))) : 1;
    const ren = !nx ? `<div class="s4hh-ren done"><b>Fully renovated</b></div>`
      : `<button type="button" class="s4hh-ren${nx.canBuy ? ' can' : ''}" data-hh="renovate" aria-label="Renovate to ${esc(STAGE[tier + 1])}, ${money(nx.price)}${nx.canBuy ? '' : ': ' + esc(nx.why || '')}"><span class="t">${IC.hammer}<b>${nx.canBuy ? 'Renovate' : 'Next stage'}</b><em>${money(nx.price)}</em></span><i style="--p:${(pct * 100).toFixed(0)}%"></i></button>`;
    const inside = IO !== 'ext';
    const tn = !t ? '' : t.none ? `<div class="s4hh-tn"><div class="hd"><span class="k">Tonight · Week ${t.week}</span><b>Nothing you can afford tonight</b><small>Bank ${money(t.bank)}. Your phone has money matches and the rest of the week.</small></div><button type="button" class="s4hh-go" data-hh="next"><b>Play next</b><small>The Circuit finds your next match</small></button></div>`
      : t.live ? `<div class="s4hh-tn"><div class="hd"><span class="k">Tonight · ${esc(t.where || '')}</span><b>${esc(t.ev)}</b><small>${esc(t.line)}</small></div><button type="button" class="s4hh-go" data-hh="play"><b>${t.label}</b><small>You’re in · nothing more to pay</small></button><button type="button" class="s4hh-ch" data-hh="change">See the event</button></div>`
      : `<div class="s4hh-tn"><div class="hd"><span class="k">Tonight · Week ${t.week} · ${esc(t.where || '')}</span><b>${esc(t.ev)}</b></div><button type="button" class="s4hh-go" data-hh="book"><b>Play tonight · ${money(t.cost)}</b><small>Bank after entry: ${money(t.after)}</small></button><button type="button" class="s4hh-ch" data-hh="change">Change event</button></div>`;
    loadHot(id);
    return `<div class="s4hh${visits() <= 1 ? ' first' : ''}" data-stage="${tier}" data-home="${id}">
      <div class="s4hh-room ${inside ? 'in' : 'out'}"><div class="s4hh-stage"><img class="s4hh-pl" alt="" src="${pl}" decoding="async">
        ${inside ? `${glow}${spot('board')}${spot('shelf', tro ? `<span class="tro">${tro}</span>` : '')}${spot('cards', `<span class="cw">${cards.length ? cards.slice(0, 4).map(x => `<i data-r="${esc(x.r)}" data-card="${esc(x.id)}"></i>`).join('') : '<i class="bk"></i><i class="bk"></i>'}</span>`)}${spot('phone', PHONE)}` : ''}
        <img class="s4hh-me" alt="" ${me ? `src="${me}"` : 'hidden'}></div>
        <div class="s4hh-top"><span class="s4hh-stg">${tier + 1}/7 · ${esc(STAGE[tier])}</span>
          <button type="button" class="s4hh-io" data-hh="${inside ? 'ext' : 'int'}" aria-label="${inside ? 'See the outside' : 'Back inside'}">${inside ? IC.out : IC.inn}</button></div>
        ${ren}</div>${tn}</div>`;
  }
  // the room crops the picture to fit the phone: a hotspot whose label would leave the room slides back in (it still points at its prop)
  function fitSpots() { const room = document.querySelector('#rbApp .s4hh-room'); if (!room) return; const R = room.getBoundingClientRect();
    room.querySelectorAll('.s4hh-sp').forEach(sp => { sp.style.marginLeft = ''; sp.style.marginTop = ''; const r = sp.getBoundingClientRect(); let dx = 0, dy = 0;
      if (r.left < R.left + 8) dx = R.left + 8 - r.left; else if (r.right > R.right - 8) dx = R.right - 8 - r.right;
      if (r.top < R.top + 52) dy = R.top + 52 - r.top; else if (r.bottom > R.bottom - 60) dy = R.bottom - 60 - r.bottom;
      if (dx) sp.style.marginLeft = dx + 'px'; if (dy) sp.style.marginTop = dy + 'px'; }); }
  // the card wall's art loads after the room (the first paint stays one plate)
  function cardArt() { document.querySelectorAll('.s4hh-sp .cw i[data-card]:not([style])').forEach(i => { i.style.backgroundImage = `url(${asset('assets/cards/art/' + i.dataset.card + '.webp')})`; }); }
  /* ---------- actions ---------- */
  function sheet(html, onGo) { const app = $id('rbApp'); if (!app) return; const d = document.createElement('div'); d.className = 's4hh-sh'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div class="bx">${html}</div>`; app.appendChild(d); const prev = document.activeElement;
    const close = () => { d.remove(); document.removeEventListener('keydown', key, true); try { prev && prev.focus && prev.focus(); } catch (e) {} };
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); close(); } };
    document.addEventListener('keydown', key, true); d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-x]')) close(); const g = ev.target.closest('[data-ok]'); if (g) { close(); onGo(); } });
    try { d.querySelector('[data-x]').focus(); } catch (e) {} return d; }
  function render() { try { TOPS_RB.render(); } catch (e) {} }
  function book(btn) {
    const t = tonight(); if (!t || !t.id) return; const go = () => { if (btn) btn.disabled = true; LOG('s4hh_play', { id: t.id, cost: t.cost });
      const r = TOPS_S3.book(t.id); if (!r || !r.ok) { if (btn) btn.disabled = false; toast((r && r.why) || 'Could not enter'); render(); return; }
      try { persist(); } catch (e) {} setTimeout(() => { try { TOPS_S3.play(); } catch (e) { console.warn('s4 house play', e); render(); } }, 0); };
    if (t.cost > t.bank * .5) { sheet(`<span class="k">Tonight</span><h3>${esc(t.ev)}</h3><p>The entry is more than half your bank.</p><dl><div><dt>Entry and travel</dt><dd>${money(t.cost)}</dd></div><div><dt>Bank now</dt><dd>${money(t.bank)}</dd></div><div><dt>Bank after entry</dt><dd>${money(t.after)}</dd></div></dl><button type="button" class="ok" data-ok>Play tonight · ${money(t.cost)}</button><button type="button" class="no" data-x>Not tonight</button>`, go); return; }
    go();
  }
  function renovate() {
    const c = career(), hv = H.view(c), nx = hv.homes.find(h => h.state === 'next'); if (!nx) return; const tier = hv.tier;
    if (!nx.canBuy) { toast(nx.why || 'Not yet'); return; }
    sheet(`<span class="k">Renovate · stage ${tier + 2} of 7</span><h3>${esc(STAGE[tier + 1])}</h3>
      <div class="ba"><span style="background-image:url(${asset('s3/town/art/home/home_int_' + hv.home.id + '.webp')})"><small>Now</small></span><span style="background-image:url(${asset('s3/town/art/home/home_int_' + nx.id + '.webp')})"><small>Next</small></span></div>
      <dl><div><dt>Cost</dt><dd>${money(nx.price)}</dd></div><div><dt>Bank now</dt><dd>${money(hv.bank)}</dd></div><div><dt>Bank after</dt><dd>${money(hv.bank - nx.price)}</dd></div></dl>
      <p class="nt">Looks only: your trophies and cards come with you. Your tour money (${money(hv.reserve)}) always stays in the bank.</p>
      <button type="button" class="ok" data-ok>Renovate · ${money(nx.price)}</button><button type="button" class="no" data-x>Not yet</button>`, () => {
      const before = asset('s3/town/art/home/home_int_' + hv.home.id + '.webp'), r = H.buyHome(career(), nx.id); if (!r.ok) { toast(r.why || 'Not yet'); return; }
      try { persist(); } catch (e) {} LOG('s4hh_renovate', { to: nx.id, price: nx.price }); IO = 'int'; render(); reveal(before, asset('s3/town/art/home/home_int_' + nx.id + '.webp'), STAGE[tier + 1]); });
  }
  function reveal(a, b, name) { const room = document.querySelector('.s4hh-room'); if (!room) return; const d = document.createElement('div'); d.className = 's4hh-rv'; d.setAttribute('role', 'status');
    d.innerHTML = `<span class="a" style="background-image:url(${a})"></span><span class="b" style="background-image:url(${b})"></span><b>Renovated<small>${esc(name)}</small></b>`; room.appendChild(d);
    setTimeout(() => d.classList.add('go'), 60); setTimeout(() => d.classList.add('out'), 2100); setTimeout(() => d.remove(), 2600); }
  function toast(m) { const app = $id('rbApp'); if (!app) return; const o = app.querySelector('.s4hh-toast'); if (o) o.remove(); const t = document.createElement('div'); t.className = 's4hh-toast'; t.setAttribute('role', 'status'); t.textContent = m; app.appendChild(t); setTimeout(() => t.remove(), 2600); }
  /* the TAB on the phone (it lived in the street's TAB door): tonight's prices, a stake, the return; Career's rules (tc/tab.js) do it all */
  const MKN = { match: 'Win your next match', event: 'Win the event', whitewash: 'Win without losing a leg', '180': 'Hit a 180', co100: 'Checkout over 100' };
  const TB = { pick: null, stake: 0 };
  function tabBody() {
    const T = window.TOPS_TOWN, q = T && T.betQuote ? T.betQuote() : null, open = (window.TOPS_TAB && TOPS_TAB.open ? TOPS_TAB.open() : []), last = window.TOPS_TAB && TOPS_TAB.history ? TOPS_TAB.history().slice(-1)[0] : null;
    const slips = open.length ? `<span class="k">Your slips</span><ul class="rv">${open.map(b => `<li><b>${esc(String(b.line || '').replace(/Win tonight/, MKN.match))}</b><span>$${b.stake} → ${money(b.pays)}${b.inplay ? ' · in play' : ''}</span></li>`).join('')}</ul>` : '';
    const prev = last ? `<p class="nt">Last slip: ${esc(String(last.line || ''))} · ${last.won ? 'won ' + money(last.pays) : last.void ? 'stake back' : 'lost'}</p>` : '';
    if (!q) return `<p>Enter tonight first, then back yourself. Bets close when the match starts.</p>${slips}${prev}`;
    if (!q.markets || !q.markets.length) return `<p>No prices on this night.</p>${slips}${prev}`;
    if (!q.stake.can) return `<p>${q.stake.max <= 0 ? 'Keep your entry and travel: nothing spare to bet.' : 'The smallest bet here is $' + q.stake.min + '.'}</p>${slips}${prev}`;
    const ORD = ['match', 'event', 'whitewash', '180', 'co100'], ms = q.markets.slice().sort((a, b) => ORD.indexOf(a.id) - ORD.indexOf(b.id)), free = ms.filter(m => !m.taken);
    if (!free.length) return `<p>You’re on tonight already.</p>${slips}${prev}`;
    if (!free.find(m => m.id === TB.pick)) TB.pick = free[0].id; const chips = q.stake.chips; if (!(TB.stake >= q.stake.min && TB.stake <= q.stake.max)) TB.stake = chips[0];
    let sl = window.TOPS_TOWN.bet([TB.pick], TB.stake); if (!sl.ok && sl.maxStake >= q.stake.min && TB.stake > sl.maxStake) { TB.stake = sl.maxStake; sl = window.TOPS_TOWN.bet([TB.pick], TB.stake); }
    const nm = m => m.id === 'whitewash' && /set/.test(m.label || '') ? 'Win without losing a set' : MKN[m.id] || m.label;
    return `${slips}<div class="tb-m">${ms.map(m => `<button type="button" class="${m.id === TB.pick ? 'on' : ''}" data-tb="pick" data-m="${esc(m.id)}"${m.taken ? ' disabled' : ''}><b>${esc(nm(m))}</b><span>×${(+m.mult).toFixed(2)}</span></button>`).join('')}</div>
      <span class="k">Stake · max $${(sl.maxStake || q.stake.max).toLocaleString('en-NZ')} · ${money(q.stake.reserve)} kept for travel</span><div class="tb-s">${chips.map(x => `<button type="button" class="${TB.stake === x ? 'on' : ''}" data-tb="stake" data-s="${x}"${x > (sl.maxStake || q.stake.max) ? ' disabled' : ''}>$${x.toLocaleString('en-NZ')}</button>`).join('')}</div>
      ${sl.ok ? `<dl><div><dt>Return</dt><dd>${money(sl.pays)}</dd></div><div><dt>Profit</dt><dd>${money(sl.profit)}</dd></div></dl>${sl.home && sl.home.closer > 0 ? `<p class="nt">A win gets you ${money(sl.home.closer)} closer to your next renovation.</p>` : ''}<button type="button" class="ok" data-tb="place">Place $${TB.stake.toLocaleString('en-NZ')}</button>` : `<p>${esc(sl.why || 'Not on')}</p>`}
      <p class="nt">Game money only. Prices from your recent form against his; the TAB keeps its cut. The Circuit’s result settles it.</p>`;
  }
  function tabSheet() {
    const d = sheet(`<span class="k">My Phone · the TAB</span><h3>Back yourself</h3><div class="tb">${tabBody()}</div><button type="button" class="no" data-x>Back</button>`, () => {}); if (!d) return; d.classList.add('s4hh-tab');
    d.addEventListener('click', ev => { const b = ev.target.closest('[data-tb]'); if (!b || b.disabled) return; ev.stopPropagation(); const a = b.dataset.tb;
      if (a === 'pick') TB.pick = b.dataset.m; else if (a === 'stake') TB.stake = +b.dataset.s;
      else if (a === 'place') { b.disabled = true; const r = window.TOPS_TOWN.placeBet([TB.pick], TB.stake); if (!r || !r.ok) { toast((r && r.why) || 'Not placed'); } else { toast(`$${r.bet.stake} placed. Pays ${money(r.bet.pays)} if it lands.`); try { TOPS_RB.render(); } catch (e) {} } }
      const box = d.querySelector('.tb'); if (box) box.innerHTML = tabBody(); });
  }
  function mini(title, body) { sheet(`<span class="k">My Phone</span><h3>${esc(title)}</h3>${body}<button type="button" class="no" data-x>Back</button>`, () => {}); }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#rbApp [data-hh]'); if (!b || b.disabled) return; if (HELD && HELD === b) { HELD = null; ev.preventDefault(); return; } HELD = null; const a = b.dataset.hh; LOG('s4hh_' + a, {});
    if (b.classList.contains('s4hh-sp') && !b.dataset.go) { ev.preventDefault(); ev.stopPropagation(); const h = b.closest('.s4hh'); if (h) h.querySelectorAll('.g-' + a).forEach(g => g.classList.add('tap')); b.dataset.go = '1'; setTimeout(() => { b.click(); delete b.dataset.go; }, 170); return; }
    try {
      if (a === 'book') book(b);
      else if (a === 'play' || a === 'next') { b.disabled = true; setTimeout(() => { try { if (a === 'play') TOPS_S3.play(); else window.playNext(); } catch (e) { b.disabled = false; } }, 0); }
      else if (a === 'change' || a === 'phone') TOPS_RB.open('circuit');
      else if (a === 'board') TOPS_RB.open('practice');
      else if (a === 'shelf') TC_API.cabinet();
      else if (a === 'cards') TC_API.binder();
      else if (a === 'renovate') renovate();
      else if (a === 'int' || a === 'ext') { if (IO !== a) { IO = a; render(); } }
      else if (a === 'ph-events') { const e = document.querySelector('#rbMain .s4h-post, #rbMain [data-s3book]'); if (e) e.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      else if (a === 'ph-tab') { if (window.TOPS_TAB_SHUT) toast('The TAB opens in an update soon'); else tabSheet(); }
      else if (a === 'ph-rivals') { const L = window.TOPS_LIVING, rs = L && !L.off && L.rivals ? L.rivals() : null, list = rs ? (Array.isArray(rs) ? rs : Object.values(rs)) : [];
        mini('Rivals', list.length ? `<ul class="rv">${list.slice(0, 6).map(r => `<li><b>${esc(r.name || r.n || '')}</b><span>${r.won || 0}–${r.lost || 0}</span></li>`).join('')}</ul>` : '<p>Play the same player twice and they go on this list, with your head-to-head.</p>'); }
      else if (a === 'ph-back') { const L = window.TOPS_LIVING, ed = L && !L.off && L.latest ? L.latest() : null;
        mini('The Back Page', ed ? `<p class="bp">${esc(String((ed.lead && (ed.lead.h || ed.lead.t)) || ed.lead || ''))}</p>${(ed.stories || []).slice(0, 3).map(s => `<p>${esc(String(s.h || s.t || s))}</p>`).join('')}` : '<p>The first edition prints at the end of your first week.</p>'); }
    } catch (e) { console.warn('s4 house', e); } }, true);
  // hold a hotspot: its name shows (the first two visits show them all)
  let holdT = 0, HELD = null; document.addEventListener('pointerdown', ev => { const sp = ev.target.closest && ev.target.closest('#rbApp .s4hh-sp'); if (!sp) return; clearTimeout(holdT); holdT = setTimeout(() => { HELD = sp; sp.classList.add('show'); setTimeout(() => sp.classList.remove('show'), 1500); }, 420); }, true);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => clearTimeout(holdT), true));
  // after each draw: the Home and Phone icons in the bottom nav, the card art
  const _wire = UI.wire; UI.wire = function () { const r = _wire.apply(this, arguments); try {
      const h = document.querySelector('#rbTabs [data-t="home"]'); if (h && !h.querySelector('svg')) h.insertAdjacentHTML('afterbegin', IC.home);
      const p = document.querySelector('#rbTabs [data-t="circuit"]'); if (p && !p.dataset.s4ph) { p.dataset.s4ph = '1'; const s = p.querySelector('svg'); if (s) s.outerHTML = IC.phone.replace('<svg ', '<svg aria-hidden="true" '); else p.insertAdjacentHTML('afterbegin', IC.phone); }
      if (document.querySelector('#rbMain button.rb-row[data-drill]') && window.TOPS_S4HUB && TOPS_S4HUB.practice) TOPS_S4HUB.practice();   /* Practice is off the nav now (the dartboard opens it): its S4 look still applies */
      if (document.querySelector('.s4hh')) { $id('rbApp').classList.add('s4hh-on'); setTimeout(cardArt, 400); } else { const a = $id('rbApp'); if (a) a.classList.remove('s4hh-on'); }
    } catch (e) {} return r; };
  // a match starts: the room goes (its plate and card art are freed; the hub draws it again when you're back)
  if (typeof window.beginMatch === 'function') { const _bm = window.beginMatch; window.beginMatch = function () { try { const h = document.querySelector('#rbApp .s4hh'); if (h) { h.querySelectorAll('img').forEach(i => { i.removeAttribute('src'); }); h.remove(); } } catch (e) {} return _bm.apply(this, arguments); }; }
  window.TOPS_S4HOUSE = { on: true, tonight, npc, house, STAGE, open: () => { try { TOPS_RB.open('home'); } catch (e) {} } };
})();
