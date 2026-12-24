/* S4 creator v2 (Experience, 10 Dec, doc 152): "Choose your player".
   The old Start from / Skin / Build / Hair rows only changed a vinyl fallback figure, never the Tripo model you play. This replaces them with the
   truth: pick one of the six player models (save.vlook.me, read by trMeKey), your name on the stage, one red button. The hero is the game's own
   render of the chosen model (tc/s4set2.js crFigure), relaxed pose, matte stage. Existing saves have no vlook.me and keep their Hayden.
   Edit mode (from the Locker) keeps the Darts / Game / Walk-on tabs; first run is the single screen.
   Kit colour: not drawn until the game exposes a shirt tint (window.TOPS_KITTINT); a swatch that changes nothing would repeat the old promise.
   Behind the s4 flag and Tripo. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return false; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NAMES = { hayden: 'Hayden', tmatt: 'Matt', taroha: 'Aroha', tgraham: 'Graham', ttane: 'Tane', tpriya: 'Priya' };
  const asset = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const keys = () => (window.TOPS_PLAYERS && TOPS_PLAYERS.length ? TOPS_PLAYERS.slice() : Object.keys(NAMES));
  const mine = () => { try { return window.TOPS_TRME ? window.TOPS_TRME() : null; } catch (e) { return null; } };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const applies = () => { const k = mine(); return !!k && keys().includes(k); };   // Tripo on, and not a friend login (they have their own model)
  let pend = 0;

  function rowHtml(cur) {
    return keys().map(k => `<button type="button" class="s4c2-p" data-k="${k}" aria-pressed="${k === cur}" aria-label="${esc(NAMES[k] || k)}"><i><img alt="" src="${window.TOPS_CASTART && TOPS_CASTART.url(k, 'face') || asset('s3/assets/ui/pl_' + k + '.webp')}"></i><span>${esc(NAMES[k] || k)}</span></button>`).join('');
  }
  function mark(cur) { document.querySelectorAll('#s4c2 .s4c2-p').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === cur)); }

  /* the hero keeps the last figure (dimmed) until the new model has loaded and rendered */
  function waitFigure(old) {
    const fig = $id('s4crFig'); if (!fig) return; fig.classList.add('pend'); busy(true); clearInterval(pend); let n = 0;
    pend = setInterval(() => { const cr = $id('creator'); n++; if (!cr || cr.hidden || n > 60) { clearInterval(pend); fig.classList.remove('pend'); busy(false); return; }
      if (fig.dataset.u && fig.dataset.u.split('|')[0] !== old) { clearInterval(pend); fig.classList.remove('pend'); busy(false); } else if (n % 4 === 0) document.dispatchEvent(new Event('tops-avatars')); }, 300);
  }
  /* That's me waits while a newly picked model loads (a few seconds at most; released after 18 s whatever happens) */
  function busy(on) { const b = $id('btnCreate'); if (!b) return; if (on) { b.disabled = true; b.dataset.c2 = 1; } else if (b.dataset.c2) { b.disabled = false; delete b.dataset.c2; } }
  function pick(k) {
    if (!keys().includes(k) || k === mine()) return;
    const fig = $id('s4crFig'), old = fig && fig.dataset.u ? fig.dataset.u.split('|')[0] : '';
    try { const v = save.vlook || (save.vlook = { v: 1, base: 'ray', acc: [], at: Date.now() }); v.me = k; v.at = Date.now(); persist(); } catch (e) { return; }
    mark(k); try { window.TOPS_LOADCHAR && TOPS_LOADCHAR(k); } catch (e) {}
    LOG('s4_player_pick', { me: k });
    waitFigure(old); document.dispatchEvent(new Event('tops-avatars'));
  }

  function shape() {
    const cr = $id('creator'); if (!cr || !cr.classList.contains('s4cr')) return;
    if (!applies()) { cr.classList.remove('s4cr2'); window.__s4cr2 = 0; return; }
    cr.classList.add('s4cr2'); window.__s4cr2 = 1;
    if (!$id('s4c2Sm')) document.body.insertAdjacentHTML('beforeend', '<svg id="s4c2Sm" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="s4c2Edge" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/><feComponentTransfer in="b" result="a"><feFuncA type="linear" slope="4" intercept="-1.5"/></feComponentTransfer><feComposite in="SourceGraphic" in2="a" operator="in"/></filter></svg>');
    const bk = $id('btnCreatorBack'); cr.classList.toggle('s4c2-first', !bk || bk.hidden);
    const sec = cr.querySelector('.cx-sec[data-s="look"]'); if (!sec) return;
    let box = $id('s4c2');
    if (!box) {
      box = document.createElement('div'); box.id = 's4c2'; box.className = 's4c2';
      box.innerHTML = `<div class="s4c2-lab"><span>Choose your player</span></div><div class="s4c2-row" role="group" aria-label="Choose your player"></div>`;
      sec.insertBefore(box, sec.firstChild);
      box.querySelector('.s4c2-row').addEventListener('click', ev => { const b = ev.target.closest('.s4c2-p'); if (b) pick(b.dataset.k); });
    }
    const row = box.querySelector('.s4c2-row'), cur = mine();
    if (!row.firstChild) { row.innerHTML = rowHtml(cur); document.dispatchEvent(new Event('tops-avatars')); } else mark(cur);
  }

  /* the creator is wrapped by several modules in turn, so no wrapper order is relied on: while it is open, shape() runs (it is idempotent) */
  setInterval(() => { try { const cr = $id('creator'); if (cr && !cr.hidden && cr.classList.contains('s4cr')) shape(); } catch (e) { console.warn('s4 creator v2', e); } }, 300);
})();
