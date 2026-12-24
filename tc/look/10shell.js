/* TOPS LOOK · 10 the shell: one icon set on the five tabs and the menu sheet. Runs after every other layer's wire(). */
(function () {
  if (!window.TOPS_LOOK) return;
  const UI = window.TOPS_S3UI, IC = window.TOPS_ICON; if (!UI || !IC) return;
  function shell() {
    document.querySelectorAll('#rbTabs button[data-t]').forEach(b => { const s = b.querySelector('svg'); if (s && s.classList.contains('lk-ic')) return; if (s) s.outerHTML = IC(b.dataset.t); else b.insertAdjacentHTML('afterbegin', IC(b.dataset.t)); });
    const m = document.getElementById('rbMenu'); if (m && !m.querySelector('.lk-ic')) m.innerHTML = IC('menu');
    const bk = document.getElementById('rbBank'); if (bk && !bk.getAttribute('aria-label')) { bk.setAttribute('role', 'button'); bk.tabIndex = 0; bk.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bk.click(); } }; }
    if (bk) bk.setAttribute('aria-label', 'Money, ' + bk.textContent.trim());
  }
  const _w = UI.wire; UI.wire = function () { const r = _w.apply(this, arguments); try { shell(); } catch (e) { console.warn('look shell', e); } return r; };
  /* the menu sheet is built on each tap (tc/s4set1.js): its drawings swap to the set as it lands */
  const MAP = { lesson: 'play', google: 'cloud', credits: 'star' };
  new MutationObserver(() => { const d = document.getElementById('rbMenuSheet'); if (!d || !d.dataset.s4 || d.dataset.lk) return; d.dataset.lk = '1';
    d.querySelectorAll('[data-s4m]').forEach(r => { const i = r.querySelector('.ic'); if (i) i.innerHTML = IC(MAP[r.dataset.s4m] || 'star'); const c = r.querySelector('.ch'); if (c) c.innerHTML = IC('next'); });
    const mm = d.querySelector('[data-m="title"]'); if (mm) { const i = mm.querySelector('.ic'); if (i) i.innerHTML = IC('home'); const c = mm.querySelector('.ch'); if (c) c.innerHTML = IC('next'); }
    d.querySelectorAll('[data-s4k]').forEach(t => { const s = t.querySelector('svg'); if (s) s.outerHTML = IC(t.dataset.s4k === 'btnTSound' ? 'sound' : 'mic'); });
    /* the testers' switches are not for players: hidden unless ?dev=1, a local build, or five taps on the player's picture (stays open for that tab) */
    const dv = d.querySelector('.s4r-dev'); if (dv) { let ok = false; try { ok = /[?&]dev=1/.test(location.search) || /^(localhost|127\.)/.test(location.hostname) && !/[?&]dev=0/.test(location.search) || sessionStorage.getItem('tops_dev') === '1'; } catch (e) {} dv.hidden = !ok; let n = 0; const pic = d.querySelector('.s4r-prof :is(img,.av)'); if (pic && !ok) pic.addEventListener('click', () => { if (++n >= 5) { dv.hidden = false; try { sessionStorage.setItem('tops_dev', '1'); } catch (e) {} } }); }
    const x = d.querySelector('.s4r-x'); if (x) x.innerHTML = IC('close'); }).observe(document.body, { childList: true, subtree: true });
  /* one trophy wall: the old cabinet sheet and Locker > Trophies showed the same seven cups, so the cabinet opens the shelf */
  const cab = () => { const A = window.TC_API; if (!A || !A.cabinet || A.cabinet.__lk) return !!(A && A.cabinet); const old = A.cabinet; A.cabinet = function () { const a = document.getElementById('rbApp'); if (a && !a.hidden && !a.classList.contains('rb-resmode') && window.TOPS_LOOK_GO) { TOPS_LOOK_GO('locker', 'troph'); return; } return old.apply(this, arguments); }; A.cabinet.__lk = 1; return true; };
  if (!cab()) { let k = 0; const iv = setInterval(() => { if (cab() || ++k > 60) clearInterval(iv); }, 500); }
})();
