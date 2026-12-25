/* TOPS LOOK · 70 the screens nobody else owns (branch look-rest): shared bits. docs/look/INVENTORY.md lists every surface.
     TOPS_REST.face(name, kind, cls)  a player's picture: the studio still when it is in the build, else the game's own portrait, else initials on a dark disc
     TOPS_REST.fill(root)             puts the pictures in (runs again by itself when a model or a recolour lands)
     TOPS_REST.art(file)              s4/look/rest/<file>.webp, or '' when it is not in the build
     TOPS_REST.confirm({title, text, art, ok, no, onOk, onNo, bad})   the one confirm sheet */
(function () {
  if (!window.TOPS_LOOK) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(+n || 0)).toLocaleString('en-NZ');
  const art = f => window.TOPS_ART ? TOPS_ART('rest/' + f + '.webp') : '';
  const ini = n => String(n || '?').split(/\s+/).filter(w => !/^the$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const first = n => String(n || '').replace(/'[^']*'/g, '').trim().split(/\s+/)[0] || '';
  const me = n => { try { const u = String(n || '').toUpperCase(), s = String(save.name || '').toUpperCase(); return !!u && (u === 'YOU' || u === s || (!!s && u.split(' ')[0] === s)); } catch (e) { return false; } };
  const FRIEND = { DAVID: 1, LEE: 1, GENE: 1 };
  /* David, Lee and Gene are the mates; David Bowers on the DPNZ list is not */
  const friend = n => { const f = first(n).toUpperCase(); if (!FRIEND[f]) return false; if (String(n).trim().toUpperCase() === f) return true; try { return !TOPS_CASTPIN.key(n, null); } catch (e) { return true; } };
  /* kind: face | bust | hero | win. '' = nothing yet, ask again later */
  function url(name, kind) {
    const mine = me(name), n = mine ? ((() => { try { return save.name || 'You'; } catch (e) { return 'You'; } })()) : friend(name) ? first(name) : name;
    try { const C = window.TOPS_CASTART; if (C) { if (mine) { const u = C.me(kind); if (u) return u; } else { const k = C.keyFor(n, null); if (k && C.has(k, kind)) return C.url(k, kind); } } } catch (e) {}
    try { const lk = mine ? save.look : (typeof lookFor === 'function' ? lookFor(n) : null); if (!lk || typeof V === 'undefined') return ''; if (kind === 'face' || !V.heroShot) return V.portrait(lk, n, 0, 0) || ''; return V.heroShot(lk, n, 0, kind === 'hero' ? { stand: true, flight: '' } : '') || ''; } catch (e) { return ''; } }
  const face = (name, kind, cls) => `<span class="lkf ${cls || ''}" data-lkf="${esc(name)}" data-k="${kind || 'bust'}" aria-hidden="true"><em>${esc(ini(name))}</em></span>`;
  function fill(root) { let miss = 0; (root || document).querySelectorAll('[data-lkf]').forEach(e => { if (!e.isConnected) return; const u = url(e.dataset.lkf, e.dataset.k); if (!u) { miss++; return; } let im = e.querySelector('img'); if (im && im.dataset.u === u) return; if (!im) { im = new Image(); im.alt = ''; e.appendChild(im); im.onload = () => e.classList.add('on'); } im.dataset.u = u; e.classList.toggle('fb', !/look\/cast/.test(u)); im.src = u; }); return miss; }
  let t = 0, n = 0; const later = () => { clearTimeout(t); t = setTimeout(() => { if (document.querySelector('[data-lkf]') && fill() && n++ < 40) later(); }, 700); };
  const soon = root => { n = 0; if (fill(root)) later(); };
  document.addEventListener('tops-avatars', () => { if (document.querySelector('[data-lkf]')) soon(); });
  /* run f(node) for every match of sel added anywhere, before the browser paints it */
  const seen = []; let mo = null;
  function on(sel, f) { seen.push([sel, f]); const run = r => { if (r.nodeType !== 1) return; for (const [s, g] of seen) { if (r.matches(s)) try { g(r); } catch (e) { console.warn('look rest', s, e); } r.querySelectorAll(s).forEach(x => { try { g(x); } catch (e) { console.warn('look rest', s, e); } }); } };
    if (!mo) { mo = new MutationObserver(L => { for (const m of L) m.addedNodes.forEach(run); }); const go = () => { mo.observe(document.body, { childList: true }); const app = () => { const a = document.getElementById('rbApp'); if (!a) return setTimeout(app, 400); mo.observe(a, { childList: true }); }; app(); }; document.body ? go() : document.addEventListener('DOMContentLoaded', go); }
    document.querySelectorAll(sel).forEach(x => { try { f(x); } catch (e) {} }); }
  function confirmSheet(o) {
    const d = document.createElement('div'); d.className = 'lk-sheet lkr-cf'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', o.title); const A = o.art ? art(o.art) : '';
    d.innerHTML = `<div class="lk-sheet-in">${A ? `<div class="pic" style="background-image:url(${A})"></div>` : ''}<h2>${esc(o.title)}</h2><p>${esc(o.text)}</p><button type="button" class="lk-btn${o.bad ? ' is-2 bad' : ''}" data-y>${esc(o.ok || 'OK')}</button>${o.no === null ? '' : `<button type="button" class="lk-btn ${o.bad ? '' : 'is-2'}" data-n>${esc(o.no || 'Cancel')}</button>`}</div>`;
    const prev = document.activeElement, close = f => { d.remove(); document.removeEventListener('keydown', key, true); try { prev && prev.focus && prev.focus(); } catch (e) {} if (f) f(); }, key = e => { if (e.key === 'Escape') { e.preventDefault(); close(o.onNo); } };
    d.addEventListener('click', e => { if (e.target.closest('[data-y]')) close(o.onOk); else if (e.target === d || e.target.closest('[data-n]')) close(o.onNo); }); document.addEventListener('keydown', key, true); document.body.appendChild(d); try { d.querySelector(o.bad ? '[data-n]' : '[data-y]').focus({ preventScroll: true }); } catch (e) {} return d; }
  /* a focus ring is for people on a keyboard: a sheet that puts the focus on its button does not draw a white box round it */
  document.addEventListener('keydown', e => { if (e.key === 'Tab' || /^Arrow/.test(e.key)) document.documentElement.classList.add('kb'); }, true); document.addEventListener('pointerdown', () => document.documentElement.classList.remove('kb'), true);
  window.TOPS_REST = { esc, money, art, ini, first, me, url, face, fill: soon, on, confirm: confirmSheet, ic: (n2, c) => window.TOPS_ICON ? TOPS_ICON(n2, c) : '' };
})();
