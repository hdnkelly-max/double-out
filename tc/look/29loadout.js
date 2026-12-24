/* TOPS LOOK · 29 Loadout sheet (tc/core.js opens it): your player as he stands in the locker, then only the slots you have something for. The locked ones
   are one line, not a list of empty boxes. While he wears a hat or a mask the live figure stays, so you see it on him. */
(function () {
  const X = window.TOPS_LOOK_UI; if (!X) return; const { IC } = X;
  const wears = () => { try { return Object.values((save.look && save.look.wear) || {}).some(Boolean); } catch (e) { return false; } };
  function stage(el) {
    const st = el.querySelector('.tc-load-stage'); if (!st) return; let f = st.querySelector('.lk-fig'); const u = wears() || !X.meStill ? '' : X.meStill(); el.classList.toggle('lk-still', !!u);
    if (!u) { if (f) f.remove(); return; }
    if (!f) { f = document.createElement('div'); f.className = 'lk-fig'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = `<i style="background-image:url(${X.room()})"></i><img alt="">`; st.prepend(f); }
    const im = f.querySelector('img'); if (im.getAttribute('src') !== u) { im.onload = () => im.classList.toggle('cast', /look\/cast\/|^(data|blob):/.test(u)); im.onerror = () => { f.remove(); el.classList.remove('lk-still'); }; im.src = u; }
  }
  function rows(el) {
    const L = [...el.querySelectorAll('.tc-lrow')]; let shut = 0;
    L.forEach(r => { const have = parseInt((r.querySelector('em') || {}).textContent, 10) || 0, none = !!r.querySelector('.tc-none'); r.hidden = !have && none; if (r.hidden) shut++; });
    const box = el.querySelector('.tc-load-list'); let p = box && box.querySelector('.lk-shut'); if (!box) return;
    if (!shut) { if (p) p.remove(); return; } if (!p) { p = document.createElement('p'); p.className = 'lk-shut'; box.appendChild(p); }
    const names = L.filter(r => r.hidden).map(r => r.querySelector('small').textContent.toLowerCase()), t = shut === L.length ? 'Cards unlock hats, walk-ons and celebrations. Win a match to open your first.' : 'Still in the packs: ' + names.join(', ') + '.'; if (p.dataset.t !== t) { p.dataset.t = t; p.innerHTML = IC('lock'); p.append(t); }
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList && n.classList.contains('tc-load')) { const go = () => { try { stage(n); rows(n); } catch (e) { console.warn('look loadout', e); } }; go(); const box = n.querySelector('.tc-load-list'); if (box) new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(x => x.classList && x.classList.contains('tc-lrow')))) go(); }).observe(box, { childList: true }); } }).observe(document.body, { childList: true });
  document.addEventListener('tops-avatars', () => { const n = document.querySelector('.tc-load'); if (n) stage(n); });
})();
