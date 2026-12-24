/* TOPS LOOK · 76 the changing room: you in the mirror, wearing it. Opens where the Loadout list opened (TC_API.loadout) and equips through the game's own TC_API.equip.
   Only what you own is on the rail; what is still to come is one line. Looks only. */
(function () {
  if (!window.TOPS_LOOK || !window.TOPS_REST) return; const R = TOPS_REST, esc = R.esc, api = () => window.TC_API;
  /* off until the hats and glasses are photographed on each player (s4/look/rest/on_<player>_<item>.webp): a mirror that shows nothing is worse than the list. window.TOPS_WARDROBE_ON = 1 before boot to look at it */
  if (!window.TOPS_WARDROBE_ON && !R.art('on_hayden_flatcap')) return;
  const GROUP = [['wear', 'Wear', ['hat', 'face', 'mouth', 'hair', 'shoulder']], ['darts', 'Darts', ['flight', 'barrel']], ['noise', 'Celebrate', ['max', 'checkout', 'win', 'walkon']], ['name', 'Title', ['title']]];
  const SAY = { max: 'Hit a 180', checkout: 'Big checkout', win: 'Win a match', walkon: 'Walk on', flight: 'Flights', barrel: 'Barrel', title: 'Under your name', hat: 'Head', face: 'Face', mouth: 'Mouth', hair: 'Hair', shoulder: 'Shoulder' };
  const cur = s => { const L = save.look || {}; return (L.wear || {})[s] || (L.cel || {})[s] || (L.tkit || {})[s] || (s === 'title' ? L.title : null) || null; };
  const key = () => { try { return TOPS_TRME(); } catch (e) { return ''; } };
  const srcOf = id => { const D = api().D, c = D.CARDS.find(x => x.cosmetic === id); if (c) return `on the ${c.name} card`; const s = D.SETS.find(x => x.reward === id); if (s) return `for finishing ${s.name}`; const l = D.LEGENDS.find(x => x.cos === id); if (l) return `for beating ${l.name}`; return ''; };
  let G = 'wear', el = null;
  function mirror() { const f = el.querySelector('.fig'), k = key(), C = window.TOPS_CASTART, L = save.look || {}; const on = Object.values(L.wear || {}).map(id => R.art('on_' + k + '_' + id.replace(/^wear_/, ''))).filter(Boolean);
    const put = u => { if (!u || !el) return; const sig = u + on.join(); if (f.dataset.s === sig) return; f.dataset.s = sig; f.innerHTML = `<img src="${u}" alt="">${on.map(o => `<img class="on" src="${o}" alt="">`).join('')}`; };
    if (C && C.has(k, 'hero')) C.draw(k, 'hero', L).then(put, () => {}); else { let n = 0; const go = () => { if (!el) return; const u = R.url(save.name || 'You', 'hero'); if (u) put(u); else if (n++ < 40) setTimeout(go, 500); }; go(); } }
  const pic = (slot, id, c) => { const u = R.art('it_' + id.replace(/^(wear|barrel)_/, '')); if (u) return `<i style="background-image:url(${u})"></i>`; if (slot === 'flight' && c.flight) return `<i class="fl" style="--c:${esc(c.flight)}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 96V6l30 20v34L50 74z"/><path class="d" d="M50 96V6L20 26v34l30 14z"/></svg></i>`; return ''; };
  function body() { const t = api().st(), D = api().D, slots = GROUP.find(g => g[0] === G)[2]; const all = slots.map(s => [s, Object.entries(D.COS).filter(([, c]) => c.slot === s)]);
    const row = ([s, L]) => { const own = L.filter(([id]) => t.unl[id]), now = cur(s); if (!own.length) return ''; const word = s === 'title' || ['max', 'checkout', 'win', 'walkon'].includes(s);
      return `<section><h3>${esc(SAY[s] || s)}</h3><div class="${word ? 'wd' : 'rl'}"><button type="button" data-w="${s}" data-id="" aria-pressed="${!now}">${word ? '<b>Nothing</b>' : '<i class="no"></i><b>Nothing</b>'}</button>${own.map(([id, c]) => `<button type="button" data-w="${s}" data-id="${esc(id)}" aria-pressed="${now === id}">${word ? '' : pic(s, id, c)}<b>${esc(c.n.replace(/ (flights|walk-on|on 180|180|barrel finish)$/i, ''))}</b></button>`).join('')}</div></section>`; };
    const locked = [].concat(...all.map(([, L]) => L.filter(([id]) => !t.unl[id]))), nx = locked[0];
    const h = all.map(row).join(''); el.querySelector('.bd').innerHTML = (h || `<div class="none"><b>${G === 'wear' ? 'Nothing but the shirt' : 'Nothing yet'}</b></div>`) + (nx ? `<p class="lkl-p">${locked.length} more to find. ${esc(nx[1].n)} is ${esc(srcOf(nx[0]) || 'a special reward')}.</p>` : ''); el.querySelectorAll('.lk-seg button').forEach(b => b.setAttribute('aria-selected', b.dataset.g === G)); }
  function open(slot) {
    if (el) el.remove(); if (slot) { const g = GROUP.find(x => x[2].includes(slot)); if (g) G = g[0]; } el = document.createElement('div'); el.className = 'lkw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Changing room'); const m = R.art('mirror');
    el.innerHTML = `<div class="mr"${m ? ` style="background-image:url(${m})"` : ''}><div class="gl"><div class="fig"></div></div></div><button type="button" class="x" data-x aria-label="Close">${R.ic('close')}</button><div class="pn"><div class="lk-seg" role="tablist">${GROUP.map(([k, n]) => `<button type="button" role="tab" data-g="${k}">${n}</button>`).join('')}</div><div class="bd"></div></div>`;
    document.body.appendChild(el); body(); mirror(); const prev = document.activeElement;
    const close = () => { if (!el) return; const e = el; el = null; e.remove(); document.removeEventListener('keydown', k, true); try { TOPS_RB.render(); } catch (x) {} try { prev && prev.focus && prev.focus(); } catch (x) {} }, k = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } }; document.addEventListener('keydown', k, true);
    el.addEventListener('click', e => { if (e.target.closest('[data-x]')) return close(); const g = e.target.closest('[data-g]'); if (g) { G = g.dataset.g; body(); el.querySelector('.bd').scrollTop = 0; return; } const b = e.target.closest('[data-w]'); if (!b) return; const s = b.dataset.w, now = cur(s), id = b.dataset.id; if ((now || '') === id) return; if (now) api().equip(now, true); if (id) { api().equip(id); const c = api().D.COS[id]; if (c && c.kind === 'cel') try { api().FX.run(id, save.name); } catch (x) {} } body(); mirror(); });
    try { el.querySelector('[data-x]').focus({ preventScroll: true }); } catch (e) {} }
  document.addEventListener('tops-avatars', () => { if (el) mirror(); });
  const hook = () => { const a = api(); if (!a || !a.loadout || a.loadout.__lk) return !!(a && a.loadout); a.loadout = Object.assign(() => open(), { __lk: 1 }); return true; };
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 60) clearInterval(iv); }, 300); }
  /* the buttons that open the old list go through its own function, so catch the sheet itself too */
  R.on('.tc-sheet.tc-load', d => { d.style.display = 'none'; const x = d.querySelector('.tc-x'); setTimeout(() => { if (x) x.click(); open(window.__lkSlot); window.__lkSlot = null; }, 0); });
  window.TOPS_WARDROBE = { open, close: () => { const x = el && el.querySelector('[data-x]'); if (x) x.click(); } };
})();
