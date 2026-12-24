/* TOPS LOOK · 20 the inner screens (branch look-ui): shared drawing, then Circuit, Shop, Locker and Money in 21 to 24.
   Each screen is a function in window.TOPS_LOOK_VIEWS[tab](M, api, olderHtml) that returns the tab's HTML. rb/rb.js calls it, falls back to the
   older screen if it returns '' or throws, and hooks the same ids and data attributes as before, so every buy, booking and walk-on is still the
   game's own. Numbers are read from the save; nothing here writes one. */
(function () {
  if (!window.TOPS_LOOK) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(+n || 0)).toLocaleString('en-NZ');
  const s3 = u => { try { return window.TOPS_S3_IMG ? TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const IC = window.TOPS_ICON, ART = window.TOPS_ART;
  /* a level's picture: the new venue card when it is in the build, else the shipped plate */
  const VK = [['pub', 'kauri', 'kauri-arms', '0', 't0'], ['club', 'rsa', '1', 't1'], ['opens', 'regional', 'hall', '2', 't2'], ['dpnz', '3', 't3'], ['tt', 'tasman', 'transtasman', 'trans-tasman', '4', 't4'], ['tour', 'tc', 'protour', 'floor', '5', 't5'], ['palace', 'allypally', 'ally', '6', 't6']];
  const venue = i => { i = Math.max(0, Math.min(6, i | 0)); for (const k of VK[i]) if (ART.has('venues/' + k + '_card.webp')) return ART('venues/' + k + '_card.webp'); return ART('ui/lv_' + i + '.webp', `s3/assets/rb/venue_t${i}.jpg`); };
  /* the same room, cut to one thing you can read at 48 px wide (road), and the view from the oche for tonight's card (night) */
  const own = (n, i) => { i = Math.max(0, Math.min(6, i | 0)); return ART.has(`career/${n}_${i}.webp`) ? ART(`career/${n}_${i}.webp`) : ''; }, slice = i => own('road', i) || venue(i), night = i => own('night', i);
  const LV = ['Pub', 'Club', 'Opens', 'DPNZ', 'Tasman', 'Tour', 'Palace'];
  const face = (name, avg, lv) => { try { const C = window.TOPS_CASTART, k = C && C.keyFor && C.keyFor(name), u = k && C.url(k, 'face'); if (u) return u; } catch (e) {}
    try { const L = typeof oppLookFor === 'function' ? oppLookFor({ oppName: name, oppKey: name, oppAvg: avg }) : null; return L ? V.portrait(L, name, lv | 0, 0) || '' : ''; } catch (e) { return ''; } };
  const initials = n => String(n || '?').split(/\s+/).filter(w => !/^the$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const head = (name, avg, lv, cls) => { const u = face(name, avg, lv); return `<span class="lk-face ${cls || ''}"${u ? ` style="background-image:url(${u})"` : ''}>${u ? '' : esc(initials(name))}</span>`; };
  const facts = a => `<div class="lk-facts">${a.filter(Boolean).map(([b, s, c]) => `<div class="lk-stat${c ? ' ' + c : ''}"><b>${b}</b><small>${s}</small></div>`).join('')}</div>`;
  const h = (t, right) => `<div class="lk-h"><h3>${t}</h3>${right || ''}</div>`;
  const seg = (attr, list, cur, label) => `<div class="lk-seg rb-seg" role="tablist"${label ? ` aria-label="${label}"` : ''}>${list.map(([k, n]) => `<button type="button" role="tab" ${attr}="${k}" aria-selected="${k === cur}">${n}</button>`).join('')}</div>`;
  const bar = (p, cls) => `<span class="lk-bar ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, p)).toFixed(1)}%"></i></span>`;
  /* a dart's picture: the studio shot when it is in the build, else the game's own render of that barrel with your flights, drawn when it scrolls into view */
  const PR = (k, id, sz) => { try { return window.TOPS_PROPS ? TOPS_PROPS.url(k, id, sz) : ''; } catch (e) { return ''; } };
  /* your own dart keeps the live render once you have changed a part or a colour: the picture is always what you throw */
  const custom = id => { try { const q = setupParts(); return barrel().id === id && !!(save.flightCustom || (q.shaft && q.shaft.id !== 'med') || (q.fl && q.fl.id !== 'standard') || (q.pt && q.pt.id !== 'std')); } catch (e) { return false; } };
  const shotOf = (id, part, sz) => part || custom(id) ? '' : PR('darts', id, sz);
  const KEY = { shaft: 'shaft', flight: 'fl', point: 'pt' };
  const render = (id, part, pid) => { try { const b = BARRELS.find(x => x.id === id) || barrel(), sp = Object.assign({}, setupParts(), { barrel: b }); if (part) { const L = { shaft: SHAFTS, flight: FSHAPES, point: POINTS }[part], it = L && L.find(x => x.id === pid); if (it) sp[KEY[part]] = it; } return V.dartShot(save.flight, sp) || ''; } catch (e) { return ''; } };
  const dart = (id, cls, part, pid) => { const u = shotOf(id, part, /\b(xl|set)\b/.test(cls || '') ? (/\bset\b/.test(cls) ? 'set' : '') : 't'); return `<span class="lk-dart ${cls || ''}${u ? ' is-shot' : ''}" aria-hidden="true"><i ${u ? `style="background-image:url(${u})"` : `data-lkdart="${esc(id)}"${part ? ` data-lkpart="${part}" data-lkpid="${esc(pid)}"` : ''}`}></i></span>`; };
  /* the signature: a thing on a walnut plinth, its name engraved on the brass. on = the picture's markup */
  /* a card's new picture (look-cards); '' until it lands, and then the screen shows no card rather than an old one */
  const card = id => ART('cards/t/' + id + '.webp') || ART('cards/' + id + '.webp');
  /* the cup an event is played for */
  const cup = (id, big) => id ? PR('trophies', 'ev_' + id, big ? '' : 't') : '';
  /* the shirt he wears: a sponsor's kit, then his own colour, then the shirt his figure was photographed in */
  const shirtPic = hex => { try { const k = window.TOPS_SPONSORS && TOPS_SPONSORS.kit && TOPS_SPONSORS.kit(), u = k && k.id ? PR('shirts', 'sp_' + k.id) : ''; if (u) return u; const A = window.TOPS_CASTART; if (A && A.wear && A.me && A.me('hero')) { const w = A.wear(save.look, true); return PR('shirts', w && w.col ? w.col : '1c1c1c'); } } catch (e) {} return PR('shirts', hex); };
  const plq = t => { t = String(t || ''); return `<span class="plq" style="--n:${Math.max(6, t.length)}"><b>${esc(t)}</b></span>`; };
  const show = (on, plate, cls, base) => `<span class="lk-show ${cls || ''}"><i class="pl" style="background-image:url(${ART('ui/' + (base || 'plinth') + '.webp')})"></i>${on}${plate ? plq(plate) : ''}</span>`;
  let io = null, q = [], busy = 0;
  const pump = () => { const e = q.shift(); if (!e) { busy = 0; return; } busy = 1; if (e.isConnected && !e.dataset.on) { const u = render(e.dataset.lkdart, e.dataset.lkpart, e.dataset.lkpid); if (u) { e.dataset.on = '1'; e.style.backgroundImage = `url(${u})`; } } requestAnimationFrame(() => setTimeout(pump, 0)); };
  const darts = root => { const L = [...root.querySelectorAll('[data-lkdart]:not([data-on])')]; if (!L.length) return; if (io) io.disconnect(); const push = e => { if (!q.includes(e)) q.push(e); if (!busy) pump(); };
    if (!('IntersectionObserver' in window)) return L.forEach(push); io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); push(x.target); } }), { root: null, rootMargin: '300px' }); L.forEach(e => io.observe(e)); };
  document.addEventListener('tops-avatars', () => { const r = document.getElementById('rbMain'); if (r) darts(r); });
  const toast = (m, ms) => { const o = document.querySelector('.lk-toast'); if (o) o.remove(); const d = document.createElement('div'); d.className = 'lk-toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), ms || 2800); };
  const dName = b => b.n.replace(/ \d+g$/, '').replace(new RegExp('^' + String(b.brand).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' '), ''), dWt = b => (b.n.match(/(\d+)g$/) || [])[1];
  const X = window.TOPS_LOOK_UI = { esc, money, s3, IC, ART, venue, slice, night, LV, face, head, facts, h, seg, bar, dart, darts, custom, prop: PR, cup, card, shirtPic, show, render, toast, dName, dWt, wire: {} };
  /* Play online opens on the pub itself: the new room picture when it is in the build */
  try { if (typeof openMultiplayer === 'function') { const _o = openMultiplayer; openMultiplayer = function () { const r = _o.apply(this, arguments); try { const b = document.querySelector('#friends .s4r-band'), u = venue(0); if (b && /s4\/look\//.test(u)) { b.style.backgroundImage = `url(${u})`; b.classList.add('lk-new'); } } catch (e) {} return r; }; } } catch (e) {}
  window.TOPS_LOOK_VIEWS = window.TOPS_LOOK_VIEWS || {};
  window.TOPS_LOOK_WIRE = (tab, M, api) => { const r = document.getElementById('rbMain'); if (X.wire[tab]) X.wire[tab](r, M, api); darts(r); };
})();
