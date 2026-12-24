/* TOPS LOOK · 71 choose your player and Edit look (#creator). A row of figures on lit stands; the one in front is yours. The old picker's own buttons do the choosing
   (tc/s4cr2.js), so the save, the model load and the button lock are the game's. First run is one screen: figure, name, one button. Edit look keeps its tabs and puts
   your figure on the stand in the shirt you wear. Looks only: nobody throws better than anybody else. */
(function () {
  if (!window.TOPS_LOOK || !window.TOPS_REST) return; const R = TOPS_REST, $id = id => document.getElementById(id);
  const LINE = { hayden: 'Throws like he has a meeting at nine.', tmatt: 'Quiet. Brings his own chalk.', taroha: 'Has never lost a meat raffle.', tgraham: 'Has a theory about your grip.', ttane: 'Bought a round in 2019. Still brings it up.', tpriya: 'Does the maths before you do.' };
  const NAME = { hayden: 'Hayden', tmatt: 'Matt', taroha: 'Aroha', tgraham: 'Graham', ttane: 'Tāne', tpriya: 'Priya' };
  const keys = () => (window.TOPS_PLAYERS && TOPS_PLAYERS.length ? TOPS_PLAYERS.slice() : Object.keys(NAME));
  const mine = () => { try { return TOPS_TRME(); } catch (e) { return null; } };
  let cur = '', dir = 1;
  const plate = k => R.art('pick_' + k) || R.art('pick_empty');
  function pick(k) { const b = document.querySelector(`#s4c2 .s4c2-p[data-k="${k}"]`); if (!b || k === mine()) return paint(); dir = keys().indexOf(k) >= keys().indexOf(mine()) ? 1 : -1; b.click(); paint(); }
  const step = d => { const K = keys(), i = K.indexOf(mine()); pick(K[(i + d + K.length) % K.length]); };
  function paint() {
    const cr = $id('creator'), box = $id('lkc'); if (!cr || !box) return; const k = mine(), edit = !cr.classList.contains('s4c2-first'); if (!k) return;
    cr.classList.toggle('lkc-edit', edit); box.querySelector('.nm').textContent = NAME[k] || k; box.querySelector('.ln').textContent = LINE[k] || '';
    document.querySelectorAll('#lkcRow button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    const own = edit || !R.art('pick_' + k), sig = k + own; if (cur === sig) return own ? figure(k) : 0; cur = sig;
    const u = own ? R.art('pick_empty') : plate(k), pl = box.querySelector('.pl'), im = document.createElement('i'); im.style.setProperty('--d', dir * 18 + 'px');
    const go = () => { pl.appendChild(im); requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add('on'))); setTimeout(() => { while (pl.children.length > 1) pl.firstChild.remove(); }, 420); };
    if (u) { const p = new Image(); p.onload = p.onerror = () => { im.style.backgroundImage = `url(${u})`; if (cur === sig) go(); }; p.src = u; } else go();
    figure(own ? k : null);
    /* the next one either side, so a swipe never waits */
    if (!own) setTimeout(() => { const K = keys(), i = K.indexOf(k); [1, -1].forEach(d => { const n = R.art('pick_' + K[(i + d + K.length) % K.length]); if (n) new Image().src = n; }); }, 600); }
  function figure(k) { const f = $id('lkcFig'); if (!f) return; if (!k) { f.innerHTML = ''; f.dataset.k = ''; return; }
    const C = window.TOPS_CASTART, set = (u, sh, live) => { if (!u || f.dataset.k === u) return; f.dataset.k = u; f.classList.toggle('fb', !!live); f.innerHTML = `${sh ? `<img class="sh" src="${sh}" alt="">` : ''}${u ? `<img src="${u}" alt="">` : ''}`; };
    if (C && C.has(k, 'hero')) { C.draw(k, 'hero', save.look).then(u => set(u, C.shadow(k, 'hero')), () => {}); return; }
    let n = 0; const ask = () => { if ($id('creator').hidden) return; let u = ''; try { u = V.heroShot(save.look, save.name || 'You', 0, { stand: true, flight: save.flight || '' }) || ''; } catch (e) {} if (u) set(u, '', !/look\/cast/.test(u)); else if (n++ < 60) setTimeout(ask, 500); }; ask(); }
  function build() {
    const cr = $id('creator'), st = cr && cr.querySelector('.cx-stage'); if (!st || !cr.classList.contains('s4cr2')) return; cr.classList.add('lkc-on');
    if (!$id('lkc')) {
      const d = document.createElement('div'); d.id = 'lkc'; d.innerHTML = `<div class="pl"></div><div class="fg" id="lkcFig"></div><div class="hd"><h1>Choose your player</h1></div><button type="button" class="ar l" aria-label="Previous player">${R.ic('back')}</button><button type="button" class="ar r" aria-label="Next player">${R.ic('next')}</button><div class="cp"><b class="nm"></b><span class="ln"></span></div>`;
      st.appendChild(d); d.querySelector('.l').onclick = () => step(-1); d.querySelector('.r').onclick = () => step(1);
      let x0 = null; d.addEventListener('pointerdown', e => { x0 = e.clientX; }); d.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 40) step(e.clientX < x0 ? 1 : -1); x0 = null; }); d.addEventListener('pointercancel', () => { x0 = null; });
      const look = cr.querySelector('.cx-sec[data-s="look"]'), row = document.createElement('div'); row.id = 'lkcRow'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Choose your player');
      row.innerHTML = keys().map(k => { const C = window.TOPS_CASTART, u = C && C.has(k, 'face') ? C.url(k, 'face') : '';   /* every pickable player has a face in the cast art; the old s3 pictures are gone */ return `<button type="button" data-k="${k}" aria-label="${R.esc(NAME[k] || k)}">${u ? `<img src="${u}" alt="">` : ''}</button>`; }).join(''); row.onclick = e => { const b = e.target.closest('[data-k]'); if (b) pick(b.dataset.k); };
      const nm = document.createElement('label'); nm.className = 'lkc-name'; nm.innerHTML = '<span>What do they call you?</span>'; look.prepend(row, nm); const p = document.createElement('p'); p.className = 'lkc-n'; p.textContent = 'Looks only. Nobody throws better than anybody else.'; nm.after(p); }
    const nm = cr.querySelector('.lkc-name'), i = $id('cName'); if (nm && i && i.parentNode !== nm) { nm.appendChild(i); i.placeholder = 'Your name'; }
    const h = $id('lkc').querySelector('h1'), x = $id('s4crX'), edit = !cr.classList.contains('s4c2-first'); h.textContent = edit ? 'Your look' : 'Choose your player'; if (x && x.parentNode.id !== 'lkc') $id('lkc').appendChild(x);
    paint(); }
  const hook = () => { if (typeof showCreator !== 'function' || showCreator.__lkc) return; const f = showCreator, w = function () { cur = ''; const r = f.apply(this, arguments); let n = 0; const go = () => { try { build(); } catch (e) { console.warn('look choose', e); } if (!($id('creator') || {}).hidden && n++ < 8 && !$id('lkc')) setTimeout(go, 120); }; go(); setTimeout(go, 400); return r; }; for (const k in f) w[k] = f[k]; w.__lkc = 1; window.showCreator = showCreator = w; };
  hook(); setTimeout(hook, 1500); document.addEventListener('tops-avatars', () => { const cr = $id('creator'); if (cr && !cr.hidden && $id('lkc')) paint(); });
  window.TOPS_CHOOSE = { pick, step, build };
})();
