/* TOPS LOOK · 22 Shop: a wall of darts, every one with its picture. What you throw now is on the lit stage; what you can buy and what the next
   levels open sit under it in level order; sponsor sets are their own shelf (they are never sold). Tap a set for its own page. Setup is one dart in
   four parts, seen on the dart. Buying and fitting press the game's own controls (rb/rb.js), so prices, gates, the bank and the save are the game's. */
(function () {
  const X = window.TOPS_LOOK_UI; if (!X) return; const { esc, money, IC, dart, dName, dWt, h, seg, show, prop } = X;
  let open = false, part = 'flight', pid = null;
  const PN = { flight: 'Flights', shaft: 'Shafts', point: 'Points', gear: 'Gear' };
  const bank = () => { try { return career().bank; } catch (e) { return 0; } };
  const top = sub => seg('data-sub', [['darts', 'Darts'], ['setup', 'Setup']], sub === 'setup' ? 'setup' : 'darts', 'Shop');
  const msg = api => { const m = api.takeMsg(); if (m) setTimeout(() => X.toast(m), 60); };
  /* what the line under a set says, one state each */
  const line = (b, s, lv) => s.eq ? `<em class="own">${IC('check')}On your oche</em>` : s.own ? `<em class="own">${IC('check')}Yours</em>` : s.sp ? `<em>${IC('deal')}Sponsor deal</em>` : s.lockLv || s.res ? `<em>${IC('lock')}Level ${s.lockLv || (s.g && s.g.lv)}</em>` : `<em class="pr${bank() < s.cost ? ' no' : ''}">${money(s.cost)}</em>`;
  const locked = s => !s.own && !!(s.lockLv || s.res || s.sp);
  const plate = b => `${b.brand} ${dWt(b)} g`;
  const card = (b, api, lv) => { const s = api.dState(b); return `<button type="button" class="lk-set${locked(s) ? ' locked' : ''}${s.eq ? ' eq' : ''}" data-bid="${esc(b.id)}" aria-label="${esc(b.n)}">${dart(b.id)}<b>${esc(dName(b))}</b><small>${esc(b.brand)}</small>${line(b, s, lv)}</button>`; };

  function list(M, api) {
    const lv = M.v.lv, all = BARRELS.map(b => [b, api.dState(b)]), eq = (all.find(x => x[1].eq) || all[0])[0];
    const sold = all.filter(([b, s]) => !s.own && !s.eq && !s.sp), now = sold.filter(([, s]) => !locked(s)).sort((a, b) => a[1].cost - b[1].cost), next = sold.filter(([, s]) => locked(s)).sort((a, b) => (a[1].lockLv || 99) - (b[1].lockLv || 99));
    const mine = all.filter(([b, s]) => s.own && !s.eq), deals = all.filter(([, s]) => s.sp && !s.own), cards = L => `<div class="lk-wall">${L.map(x => card(x[0], api, lv)).join('')}</div>`;
    return `<div class="lk-v lk-shop">${top('darts')}<button type="button" class="lk-stage lk-now" data-bid="${esc(eq.id)}"><span class="cap"><small>On your oche</small><b>${esc(dName(eq))}</b></span>${show(dart(eq.id, 'xl'), plate(eq))}</button>
      ${now.length ? h('In the shop', `<span>Every set throws the same</span>`) + cards(now) : ''}
      ${next.length ? h('Next levels', `<span>You are level ${lv}</span>`) + cards(next) : ''}
      ${mine.length ? h('Also yours', `<span>${mine.length + 1} sets</span>`) + cards(mine) : ''}
      ${deals.length ? h('Sponsor sets', '<span>Not for sale</span>') + `<div class="lk-rail">${deals.map(x => card(x[0], api, lv)).join('')}</div>` : ''}</div>`;
  }
  function detail(M, api) {
    const b = BARRELS.find(x => x.id === api.sel) || barrel(), s = api.dState(b), mine = barrel(), lv = M.v.lv, need = s.lockLv || (s.g && s.g.lv) || 0, i = BARRELS.indexOf(b), sib = d => BARRELS[(i + d + BARRELS.length) % BARRELS.length].id;
    const act = s.eq ? `<p class="lk-note own">${IC('check')} You throw these.</p>` : s.own ? `<button class="lk-btn" type="button" id="rbEquip"><span>Throw these</span><small>From your next match</small></button>`
      : s.sp ? `<p class="lk-note">${IC('deal')} Comes with the ${esc(b.brand)} deal. Sponsors make offers as you climb.</p>`
      : s.lockLv || s.res ? `<div class="lk-need"><div class="r"><b>Opens at level ${need}</b><span>You are level ${lv}</span></div>${X.bar(100 * lv / need)}<small>${money(s.cost)} when it opens</small></div>`
      : M.c.bank < s.cost ? `<div class="lk-need"><div class="r"><b>${money(s.cost - M.c.bank)} to go</b><span>${money(s.cost)}</span></div>${X.bar(100 * M.c.bank / s.cost, 'is-green')}</div>`
      : `<button class="lk-btn" type="button" id="rbBuy"><span>Buy · ${money(s.cost)}</span><small>Leaves ${money(M.c.bank - s.cost)}</small></button>`;
    return `<div class="lk-v lk-shop one"><div class="lk-bk"><button type="button" class="lk-btn is-q" data-lkback>${IC('back')} All darts</button><span><button type="button" class="lk-ibtn" data-bid="${esc(sib(-1))}" aria-label="Previous set">${IC('back')}</button><button type="button" class="lk-ibtn" data-bid="${esc(sib(1))}" aria-label="Next set">${IC('next')}</button></span></div>
      <div class="lk-2c"><div class="lk-stage tall${locked(s) ? ' locked' : ''}">${show(dart(b.id, 'xl'), plate(b))}</div>
      <div class="lk-dtx"><h2>${esc(dName(b))}</h2><p>${esc(api.copy(b.id, b))}</p><div class="lk-facts">${s.sp ? '' : `<div class="lk-stat"><b>${money(s.cost)}</b><small>${s.own ? 'you paid' : 'in the shop'}</small></div>`}${need && !s.own ? `<div class="lk-stat"><b>${need}</b><small>level to open</small></div>` : ''}</div>${act}
      ${s.eq ? '' : `<div class="lk-vs"><small>Yours now</small>${dart(mine.id)}<b>${esc(dName(mine))}</b></div>`}</div></div></div>`;
  }

  /* ---------- setup: one dart, four parts ---------- */
  const strip = n => String(n || '').replace(/^(Target|Harrows|Winmau|Red Dragon|Unicorn|Shot|L-Style) /, '');
  /* on the plinth: your whole dart when the part is the one you throw, else the part itself; a flight in your colour when you have picked one */
  const hero = (k, it, cur, b) => { let u = ''; if (k === 'flight' && it.id === 'standard' && save.flightCustom) u = prop('flights', save.flight); if (!u && (!cur || X.custom(b.id))) u = prop('parts', k + '_' + it.id); return u ? `<span class="lk-dart xl is-part" aria-hidden="true"><i style="background-image:url(${u})"></i></span>` : dart(b.id, 'xl'); };
  const partPic = (k, id, bid) => { const u = prop('parts', k + '_' + id); return u ? `<span class="lk-dart is-part" aria-hidden="true"><i style="background-image:url(${u})"></i></span>` : dart(bid, 'z-' + k, k, id); };
  function setup(M, api) {
    const L = Object.fromEntries(api.setupKeys().map(([k, , l]) => [k, l])), b = barrel(); if (!PN[part]) part = 'flight';
    const st = part === 'gear' ? null : (L[part] || []).map(it => [it, api.partState(part, it)]), cur = st && (st.find(x => x[1].cur) || st[0]), sel = st && (st.find(x => x[0].id === pid) || cur);
    const tabs = `<div class="lk-parts" role="tablist" aria-label="Part">${['flight', 'shaft', 'point', 'gear'].map(k => `<button type="button" role="tab" data-lkpt="${k}" data-s4part="${k}" aria-selected="${k === part}">${IC(k)}<span>${PN[k]}</span></button>`).join('')}</div>`;
    let body = '', act = '';
    if (part === 'gear') { const hide = api.gearHidden(), gear = (typeof GEAR !== 'undefined' ? GEAR : []).filter(g => !hide.includes(g.id));
      body = `<ul class="lk-list">${gear.map(g => { const n = gearCount(g.id), max = g.rep || 1, own = n >= max, short = !own && bank() < g.price; return `<li class="lk-row"><span class="lk-row-p lg" style="background-image:url(${g.id === 'shirt' && X.shirtPic(api.shirt()) || prop('gear', g.id) || prop('gear', 'case')})"></span><span class="lk-row-t"><b>${esc(g.n)}</b><small>${esc(api.copy('gear:' + g.id, g))}</small></span>${own ? `<span class="lk-row-e own">${IC('check')}Yours</span>` : `<button type="button" class="lk-btn is-2 is-sm" data-gear="${esc(g.id)}"${short ? ' aria-disabled="true"' : ''}>${money(g.price)}</button>`}</li>`; }).join('')}</ul>`; }
    else { const [it, p] = sel, left = bank() - p.cost;
      const pill = q => q.cur ? `<em class="own">${IC('check')}Fitted</em>` : q.own ? '<em>Yours</em>' : q.gate && q.gate.lv ? `<em>${IC('lock')}Level ${q.gate.lv}</em>` : `<em class="pr${q.short ? ' no' : ''}">${money(q.cost)}</em>`;
      const cols = part === 'flight' ? (() => { const F = (typeof FLIGHTS !== 'undefined' ? FLIGHTS : []).concat((window.C3 && C3.lvFlights ? C3.lvFlights() : []).filter(c => !FLIGHTS.includes(c))), fc = save.flightCustom ? save.flight : null; return h('Colour') + `<div class="lk-sw" role="group" aria-label="Flight colour"><button type="button" class="set" data-fl="set" aria-pressed="${!fc}">Set</button>${F.map(c => `<button type="button" data-fl="${esc(c)}" aria-pressed="${fc === c}" aria-label="${esc(c)}" style="--c:${esc(c)}"></button>`).join('')}</div>`; })() : '';
      body = `<div class="lk-opts">${st.map(([x, q]) => `<button type="button" class="lk-opt" data-lkopt="${esc(x.id)}" aria-pressed="${x.id === it.id}">${partPic(part, x.id, b.id)}<b>${esc(strip(x.n))}</b>${pill(q)}</button>`).join('')}</div>${cols}`;
      act = p.cur ? '' : p.own ? `<button type="button" class="lk-btn" data-part="${part}" data-pid="${esc(it.id)}"><span>Fit ${esc(strip(it.n))}</span></button>` : p.gate && p.gate.lv ? `<button type="button" class="lk-btn" disabled><span>Opens at level ${p.gate.lv}</span></button>` : p.short ? `<button type="button" class="lk-btn" disabled><span>${money(p.short)} short</span></button>` : `<button type="button" class="lk-btn" data-part="${part}" data-pid="${esc(it.id)}"><span>Buy and fit · ${money(p.cost)}</span><small>Leaves ${money(left)}</small></button>`; }
    const cap = sel ? `<span class="cap"><small>${sel[1].cur ? 'Fitted now' : 'Trying on'}</small><b>${esc(strip(sel[0].n))}</b><small>${esc(api.copy(part + ':' + sel[0].id, sel[0]))}</small></span>` : `<span class="cap"><small>Your set</small><b>${esc(dName(b))}</b></span>`;
    return `<div class="lk-v lk-shop lk-setup">${top('setup')}<div class="lk-2c"><div><div class="lk-stage">${cap}${part === 'gear' ? show(dart(b.id, 'xl'), dName(b)) : show(hero(part, sel[0], sel[1].cur, b), dName(b))}</div>${tabs}</div><div>${body}${act ? `<div class="lk-stick">${act}</div>` : ''}</div></div></div>`;
  }
  window.TOPS_LOOK_VIEWS.shop = (M, api) => { msg(api); return api.sub === 'setup' ? setup(M, api) : open && api.sel ? detail(M, api) : list(M, api); };
  const toTop = () => { const s = document.querySelector('#rbMain .rb-scr'); if (s) s.scrollTop = 0; }; let wallY = 0;
  X.wire.shop = (r, M, api) => {
    r.querySelectorAll('[data-bid]').forEach(b => b.onclick = () => { const s = r.querySelector('.rb-scr'); if (!open && s) wallY = s.scrollTop; open = true; api.sel = b.dataset.bid; api.render(); toTop(); });
    const bk = r.querySelector('[data-lkback]'); if (bk) bk.onclick = () => { open = false; api.render(); const s = document.querySelector('#rbMain .rb-scr'); if (s) s.scrollTop = wallY; };
    r.querySelectorAll('[data-sub]').forEach(b => { const f = b.onclick; b.onclick = () => { open = false; pid = null; f && f(); }; });
    const keep = f => { const s = r.querySelector('.rb-scr'), y = s ? s.scrollTop : 0; f(); api.render(); const n = document.querySelector('#rbMain .rb-scr'); if (n) n.scrollTop = y; };
    r.querySelectorAll('[data-lkpt]').forEach(b => b.onclick = () => keep(() => { part = b.dataset.lkpt; pid = null; }));
    r.querySelectorAll('[data-lkopt]').forEach(b => b.onclick = () => keep(() => { pid = b.dataset.lkopt; }));
  };
  /* leaving the Shop closes the set page, so the tab always opens on the wall */
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#rbTabs [data-t]'); if (t) { open = false; wallY = 0; pid = null; } }, true);
})();
