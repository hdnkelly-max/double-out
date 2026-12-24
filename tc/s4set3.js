/* S4 older screens, set 3 (Experience wip/s4/redesign/set3, ChatGPT 9.2): Locker > Cards, the card binder, Locker > Trophies and the
   trophy cabinet, built in by Engine behind the S4 test flag (?s4=1). The look only: every button is the game's own element (or presses
   one), and the data comes from the same places (TC_API.st(), TC_API.D), so collection, picks, trades, loadouts and trophies are unchanged.
   1 Locker > Cards: a pack panel (fanned card backs; OPEN n PICKS is the game's own Open; with none, PLAY YOUR NEXT MATCH opens the
     Circuit tab), Binder and Loadout tiles (the game's own buttons), What cards unlock · LOOKS ONLY (six loadout slots with what's on;
     each opens the game's loadout at that slot), and the line that cards never change how you throw. The old grid lives in the binder.
   2 Binder: a collection meter (n / total, one bar per set, How cards work), set chips, a three-column grid of the real cards.
   3 Locker > Trophies: the cabinet art hero with the count and Open the cabinet; one row per title (silhouette until it's this season's
     or won), the level code and a chevron that opens the cabinet.
   4 Cabinet: a framed wooden case, three lit shelves, the seven trophies Pub to Palace (won in colour, the next one lit with NEXT TITLE,
     the rest silhouettes); your best cards on a stand under it. Tapping a won trophy shows the game's own detail. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = () => window.TC_API;
  const LV = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tas', 'Tour card', 'Palace'];
  const SHOW = [['walkon', 'Walk-on'], ['max', '180 celebration'], ['win', 'Match win'], ['hat', 'Hat'], ['flight', 'Flights'], ['title', 'Title']];
  const slotOf = slot => { try { const L = save.look || {}; return (L.wear || {})[slot] || (L.cel || {})[slot] || (L.tkit || {})[slot] || (slot === 'title' ? L.title : null); } catch (e) { return null; } };
  const tierNow = () => { try { const c = career(); return c ? c.tier | 0 : 0; } catch (e) { return 0; } };   // as the Locker's own list
  const setShort = n => String(n || '').replace(/^Kauri Arms\s+/i, '');
  // the 2D cabinet is the one this design reshapes (and it costs nothing on a phone); the 3D one stays for ?s4=0
  window.TC_CAB2D = true;

  /* ---------- 1 Locker > Cards ---------- */
  function lockerCards(sc) {
    const api = T(); if (!api || !api.st() || sc.dataset.s4c3) return; const bi = sc.querySelector('#rbBinder'), lo = sc.querySelector('#rbLoad'); if (!bi || !lo) return;
    sc.dataset.s4c3 = '1'; sc.classList.add('s4c3');
    const t = api.st(), D = api.D, all = D.CARDS.filter(c => !c.exclusive), own = all.filter(c => t.own[c.id]).length, picks = t.picks.filter(p => p.chosen == null).length;
    const sets = D.SETS.filter(x => !x.exclusive && all.some(c => c.set === x.id)).length;
    const op = sc.querySelector('#rbOpen'), oldPack = op ? op.previousElementSibling : sc.querySelector('.rb-card');
    const pack = document.createElement('div'); pack.className = 's4c3-pack';
    pack.innerHTML = `<div class="s4c3-fan" aria-hidden="true"><i></i><i></i><i></i></div><div class="s4c3-px"><span class="s4c3-k">Card picks</span><b>${picks ? `${picks} pick${picks > 1 ? 's' : ''} waiting` : 'Nothing to open'}</b><span>${picks ? 'Choose one card from each. Every tier and title earns one too.' : 'Win matches to earn picks. Every tier and title earns one too.'}</span><div class="s4c3-pa"></div></div>`;
    const pa = pack.querySelector('.s4c3-pa');
    if (op) { op.classList.add('s4c3-open'); op.innerHTML = `<b>Open ${picks} pick${picks > 1 ? 's' : ''}</b>`; pa.appendChild(op); }
    else { const g = document.createElement('button'); g.type = 'button'; g.className = 's4c3-ghost'; g.id = 's4c3Play'; g.textContent = 'Play your next match ›';
      g.onclick = () => { const b = document.querySelector('#rbTabs [data-t="circuit"]') || document.querySelector('#rbTabs [data-t="tonight"]'); if (b) b.click(); }; pa.appendChild(g); }
    if (oldPack && oldPack.classList.contains('rb-card')) oldPack.replaceWith(pack); else sc.insertBefore(pack, sc.querySelector('.rb-g2'));
    // the two tiles: the game's own Binder and Loadout buttons, new faces
    const pick = all.find(c => t.own[c.id]) || all[0];
    bi.className = 's4c3-tile s4c3-bind'; bi.removeAttribute('style'); bi.innerHTML = `<span><b>Binder</b><small>${own} / ${all.length} · ${sets} sets · trades</small></span><i class="s4c3-ta" style="background-image:url(${esc(pick && pick.art || '')})"></i>`;
    lo.className = 's4c3-tile s4c3-load'; lo.removeAttribute('style'); lo.innerHTML = `<span><b>Loadout</b><small>Wear your unlocks</small></span><i class="s4c3-ta s4c3-back"></i>`;
    const g2 = bi.parentNode; if (g2) g2.className = 's4c3-tiles';
    // what cards unlock: six slots, each opens the game's loadout at that slot
    const cos = D.COS || {};
    const wear = document.createElement('div'); wear.className = 's4c3-wear';
    wear.innerHTML = `<div class="s4c3-lab"><span>What cards unlock</span><em>Looks only</em></div><div class="s4c3-slots">${SHOW.map(([k, n]) => { const cur = slotOf(k), nm = cur && cos[cur] ? cos[cur].n : '';
        return `<button type="button" class="s4c3-slot${cur ? ' on' : ''}" data-s4slot="${k}"><b>${esc(n)}</b><small>${cur ? esc(nm) : 'Empty'}</small></button>`; }).join('')}</div><p class="s4c3-note">Cards unlock wearables, celebrations and walk-ons. They never change how you throw.</p>`;
    // the loadout sheet comes up after the menus close; wait for its row (at most 1.5 s), then the game's own picker for that slot
    wear.querySelectorAll('[data-s4slot]').forEach(b => b.onclick = () => { const k = b.dataset.s4slot; lo.click(); let n = 0; const go = () => { const r = document.querySelector(`.tc-load .tc-lrow[data-slot="${k}"]`); if (r) r.click(); else if (++n < 30) setTimeout(go, 50); }; setTimeout(go, 0); });
    (g2 || bi).after(wear);
    // the old grid and its filter chips: the binder has the collection
    sc.querySelectorAll(':scope > .rb-fchips, :scope > .rb-grid').forEach(e => e.classList.add('s4c3-gone'));
  }

  /* ---------- 3 Locker > Trophies ---------- */
  function lockerTrophies(sc) {
    const api = T(); if (!api || !api.st() || sc.dataset.s4t3) return; const cab = sc.querySelector('#rbCab'); if (!cab) return;
    sc.dataset.s4t3 = '1'; sc.classList.add('s4t3');
    const t = api.st(), L = api.D.TROPHIES, won = L.filter(x => t.troph.some(y => y.id === x.id)).length, now = tierNow();
    const hero = sc.querySelector('.rb-hero');
    if (hero) { const tx = hero.querySelector('.rb-tx'); if (tx) tx.innerHTML = `<span class="s4t3-k">Trophy cabinet</span><b class="s4t3-h"><em>${won} of ${L.length}</em> titles</b>`;
      cab.className = 's4c3-ghost s4t3-open'; cab.removeAttribute('style'); cab.textContent = 'Open the cabinet ›'; (tx || hero).appendChild(cab); hero.classList.add('s4t3-hero'); }
    const rows = [...sc.querySelectorAll(':scope > .rb-row')];
    rows.forEach((r, i) => { const x = L[i]; if (!x) return; const g = t.troph.find(y => y.id === x.id), last = g && g.wins[g.wins.length - 1], cur = !g && i === now;
      const kick = g ? `Won${g.wins.length > 1 ? ' ×' + g.wins.length : ''}${last && last.season ? ' · ' + esc(last.season) : ''}` : cur ? 'To win · this season' : i < now ? 'Not won' : 'Locked';
      const sub = last && last.opp ? `<small class="s4t3-sub">Final v ${esc(last.opp)}${last.score ? ' · ' + esc(last.score) : ''}</small>` : '';
      const b = document.createElement('button'); b.type = 'button'; b.className = 's4t3-row' + (g ? ' won' : cur ? ' cur' : ' off');
      b.innerHTML = `<i class="s4t3-tr" style="background-image:url(${esc((window.TOPS_PROPS && TOPS_PROPS.url('trophies', x.img, 't')) || 'assets/cards/' + x.img + '.webp')})"></i><span class="s4t3-x"><small>${kick}</small><b>${esc(x.n)}</b>${sub}</span><span class="s4t3-lv">${esc(LV[i] || '')}</span><span class="s4t3-ch" aria-hidden="true">›</span>`;
      b.setAttribute('aria-label', `${x.n}, ${kick}. Open the cabinet`); b.onclick = () => cab.click(); r.replaceWith(b); });
  }

  /* ---------- 2 Binder ---------- */
  function binderShape(sh) {
    const api = T(); if (!api || !api.st() || sh.dataset.s4b3) return; const inn = sh.querySelector('.tc-sh-in'); if (!inn) return; sh.dataset.s4b3 = '1'; sh.classList.add('s4b3');
    const t = api.st(), D = api.D, all = D.CARDS.filter(c => !c.exclusive), own = all.filter(c => t.own[c.id]).length;
    const sets = D.SETS.filter(s => !s.exclusive && all.some(c => c.set === s.id));
    const m = document.createElement('div'); m.className = 's4b3-meter';
    // the first three sets (the pub's own: Regulars, Venues, Big Moments) as bars; the rest are counted, and listed under the grid as before
    m.innerHTML = `<div class="s4b3-mt"><b>${own}</b><span>/ ${all.length}</span></div><div class="s4b3-sets">${sets.slice(0, 3).map(s => { const cs = all.filter(c => c.set === s.id), h = cs.filter(c => t.own[c.id]).length;
        return `<div><b>${esc(setShort(s.name))}</b><small>${h} / ${cs.length}</small><i style="--p:${(h / cs.length * 100).toFixed(1)}%"></i></div>`; }).join('')}</div>${sets.length > 3 ? `<p class="s4b3-more">${sets.length - 3} more sets listed below your cards</p>` : ''}`;
    const what = inn.querySelector('#tcWhat'); if (what) m.querySelector('.s4b3-mt').appendChild(what);
    const prog = inn.querySelector('.tc-prog'); if (prog) prog.replaceWith(m); else inn.querySelector('.tc-h').after(m);
    const bar = inn.querySelector('.tc-progbar'); if (bar) bar.remove();
  }

  /* ---------- 4 Cabinet ---------- */
  function cabinetShape(sh) {
    const api = T(); if (!api || !api.st() || sh.dataset.s4k3) return; const lay = sh.querySelector('.tc-cablayer'); if (!lay) return; sh.dataset.s4k3 = '1'; sh.classList.add('s4k3');
    const t = api.st(), L = api.D.TROPHIES, won = L.filter(x => t.troph.some(y => y.id === x.id)).length, now = tierNow();
    const next = L.findIndex((x, i) => i >= now && !t.troph.some(y => y.id === x.id));
    const inn = sh.querySelector('.tc-sh-in');
    const tros = [...lay.querySelectorAll('.tc-tro')];   // the game's own trophy buttons (won ones), in Pub-to-Palace order
    const cell = (x, i) => { const g = t.troph.find(y => y.id === x.id), nx = i === next;
      return `<button type="button" class="s4k3-t${g ? ' won' : nx ? ' next' : ''}" data-i="${i}"${g ? '' : ' tabindex="-1" aria-disabled="true"'} aria-label="${esc(x.n)}${g ? ', won' + (g.wins.length > 1 ? ' ' + g.wins.length + ' times' : '') : nx ? ', next title' : ', not won'}"><span class="s4k3-spot"></span><img src="${esc((window.TOPS_PROPS && TOPS_PROPS.url('trophies', x.img, 't')) || 'assets/cards/' + x.img + '.webp')}" alt="">${nx ? '<em>Next title</em>' : ''}${g && g.wins.length > 1 ? `<em class="n">×${g.wins.length}</em>` : ''}<small>${esc(LV[i] || '')}</small></button>`; };
    const rows = [[0, 1, 2], [3, 4, 5], [6]];
    const box = document.createElement('div'); box.className = 's4k3';
    box.innerHTML = `<div class="s4k3-hd"><div><span class="s4k3-k">Trophy cabinet</span><h2>Your titles</h2></div><b class="s4k3-n"><em>${won}</em>/${L.length}</b></div>`
      + `<div class="s4k3-case">${rows.map(r => `<div class="s4k3-shelf">${r.map(i => cell(L[i], i)).join('')}</div>`).join('')}</div><div class="s4k3-stand" hidden><span class="s4k3-k">In the case</span><div class="s4k3-cards"></div></div>`;
    const wrap = sh.querySelector('.tc-cabwrap'); if (wrap) wrap.classList.add('s4k3-gone'); (inn || sh).insertBefore(box, (inn || sh).firstChild);
    // a won trophy shows the game's own detail (its own button, kept hidden)
    box.querySelectorAll('.s4k3-t.won').forEach(b => b.onclick = () => { const x = L[+b.dataset.i], own = tros.find(o => (o.querySelector('img') || {}).alt === x.n); box.querySelectorAll('.s4k3-t').forEach(o => o.classList.toggle('sel', o === b)); if (own) own.click(); const d = sh.querySelector('#tcCabDet'); if (d) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    // your best cards on a stand under the case (the game's own card elements, which open the card)
    const cards = [...lay.querySelectorAll('.tc.tc-incase')]; if (cards.length) { const st = box.querySelector('.s4k3-stand'); st.hidden = false; cards.forEach(k => { k.style.left = k.style.top = ''; k.classList.remove('tc-incase'); st.querySelector('.s4k3-cards').appendChild(k); }); }
  }

  /* ---------- hooks: the menus' main area (re-rendered per tab) and the game's sheets (appended to body) ---------- */
  function onMain() {
    const app = $id('rbApp'); if (!app || app.hidden || app.classList.contains('rb-resmode')) return; const sc = app.querySelector('#rbMain .rb-scr'); if (!sc) return;
    try { if (sc.querySelector('#rbBinder')) lockerCards(sc); else if (sc.querySelector('#rbCab')) lockerTrophies(sc); } catch (e) { console.warn('s4 set3 locker', e); }
  }
  function hookMain() { const main = $id('rbMain'); if (!main) return false; new MutationObserver(onMain).observe(main, { childList: true }); onMain(); return true; }
  if (!hookMain()) { const bo = new MutationObserver(() => { if (hookMain()) bo.disconnect(); }); bo.observe(document.body, { childList: true }); }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1 || !n.classList || !n.classList.contains('tc-sheet')) continue;
      try { if (n.classList.contains('tc-binder')) binderShape(n); else if (n.classList.contains('tc-cab')) cabinetShape(n); } catch (e) { console.warn('s4 set3 sheet', e); } } })
    .observe(document.body, { childList: true });
  window.TOPS_S4SET3 = { onMain };
})();
