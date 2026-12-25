/* LOOK · sign-in and title on the stage (60stage.js). Every button is the game's own element, so actions, sign-in, saves and the boot are untouched: this file only dresses and places. */
(function () {
  if (!window.TOPS_LOOK || !window.TOPS_STAGE) return;
  const $id = id => document.getElementById(id), LOGO = 's4/look/brand/tops_logo.webp', LOGO2 = 's4/look/brand/tops_logo.svg';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const vis = e => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
  const mark = im => { if (!im || im.dataset.lk) return; im.dataset.lk = '1'; im.removeAttribute('style'); im.onerror = () => { im.onerror = null; im.src = LOGO2; }; im.src = LOGO; };
  /* the season is the launch's own answer (tc/launch.js), never written here: the wording turns over with the switch */
  const SN = (() => { try { return (window.TOPS_LAUNCH && +TOPS_LAUNCH.season) || 4; } catch (e) { return 4; } })();
  const SEASON = `<b>Season ${SN}</b> ${SN >= 5 ? 'The Great Hall' : 'From the Kauri to the Palace'}`;
  const who = () => { try { return (window.TOPS_TRME && TOPS_TRME()) || 'hayden'; } catch (e) { return 'hayden'; } };
  const has = () => { try { return !!career(); } catch (e) { return false; } };
  const shade = (host, z) => { if (!host.querySelector(':scope>.lkt-shade')) { const s = document.createElement('div'); s.className = 'lkt-shade'; host.insertBefore(s, host.firstChild); } };
  /* what the red button does next, in one line: tonight's match when there is one */
  function nextLine() { try { const H = window.TOPS_S4HOUSE, t = H && H.tonight && H.tonight(); if (t) { if (t.live) return t.line + (t.where ? ', ' + t.where : ''); if (t.ev) return 'Tonight: ' + String(t.ev).replace(/ · /g, ', '); if (t.rest) return t.next ? 'Rest week. Next up: ' + (t.next.n || t.next.ev || t.next) : 'Rest week'; } } catch (e) {}
    try { const n = career().next; if (n && n.oppName) return 'Next: ' + n.oppName; } catch (e) {} return 'Back to your career'; }
  function whoLine() { try { const v = window.TOPS_S3 && TOPS_S3.on && TOPS_S3.on() && TOPS_S3.view(); if (v) return `${esc(v.level.n)}, week ${v.week}`; } catch (e) {} return ''; }

  /* NOTHING MOVES UNDER A FINGER (25 Dec, firstdart: a tap on New career started The Run). The low block hangs from the bottom of the screen and the three tiles arrive up to 700 ms after the title
     (v10.js makes them on its own tick), so the red button used to jump up a tile's height and the middle tile, The Run, landed where it had been. Their space is held from the first frame, and the footer keeps one height. */
  function hold(t, low, foot) { if (!low) return; const mt = $id('mmTiles'); let h = low.querySelector('.lkt-hold');
    if (mt && low.contains(mt)) { if (h) h.remove(); } else { if (!h) { h = document.createElement('div'); h.className = 'lkt-hold'; h.setAttribute('aria-hidden', 'true'); } if (h.parentNode !== low || h.nextSibling !== foot) low.insertBefore(h, foot); }
    if (foot) foot.classList.toggle('two', [...foot.querySelectorAll('button')].filter(b => !b.hidden && b.id !== 'btnCalib' && getComputedStyle(b).display !== 'none').length > (innerWidth < 375 ? 3 : 4)); }
  function title() { const t = $id('title'); if (!t || t.hidden || !t.classList.contains('s4r')) return; shade(t); mark(t.querySelector('.hero .wm img'));
    const ws = t.querySelector('.wm-sub'); if (ws && !ws.dataset.lk) { ws.dataset.lk = '1'; ws.className = 'wm-sub lkt-season'; ws.innerHTML = SEASON; }
    t.classList.toggle('lkt-new', !has());
    const c = has(), nm = (() => { try { return save.name || ''; } catch (e) { return ''; } })(), low = t.querySelector('.s4r-low'), foot = t.querySelector('.s4r-foot'), nb = $id('btnNewCareer'), ct = $id('btnContinue');
    if (low) { let w = low.querySelector('.lkt-who'); if (!w) { w = document.createElement('div'); w.className = 'lkt-who'; low.prepend(w); } const h = c && nm ? `<b>${esc(nm)}</b><span>${whoLine()}</span>` : ''; if (w._h !== h) { w._h = h; w.innerHTML = h; w.hidden = !h; } if (low.firstChild !== w) low.prepend(w);
      if (nb) { nb.classList.toggle('lkt-quiet', c); const T = c ? 'New career' : 'Start your career'; if (nb.firstChild && nb.firstChild.nodeType === 3) { if (nb.firstChild.nodeValue !== T) nb.firstChild.nodeValue = T; } else nb.prepend(T);
        if (c && foot && nb.parentNode !== foot) foot.prepend(nb); else if (!c && nb.parentNode !== low) low.insertBefore(nb, $id('mmTiles') || foot); }
      const rs = $id('btnRestoreCareer'); if (rs && foot && rs.parentNode !== foot) foot.appendChild(rs); if (rs && rs.textContent !== 'Restore') { rs.textContent = 'Restore'; rs.setAttribute('aria-label', 'Bring back a previous career'); }
      const les = $id('btnLesson'); if (les && les.textContent !== 'How to throw') les.textContent = 'How to throw';
      if (ct && c) { const f = ct.firstChild; if (f && f.nodeType === 3 && f.nodeValue !== 'Continue career') f.nodeValue = 'Continue career'; ct.querySelectorAll('small:not(.s4r-sub)').forEach(x => x.remove()); const sm = ct.querySelector('.s4r-sub'), l = nextLine(); if (sm && sm.textContent !== l) sm.textContent = l; }
      const ns = nb && nb.querySelector('.s4r-sub'); if (ns && !c && ns.textContent !== 'First match tonight at the Kauri Arms') ns.textContent = 'First match tonight at the Kauri Arms';
      [['mmMate', 'Online, 2 to 5'], ['mmRun', 'Three lives'], ['mmThrow', 'Board and drills']].forEach(([id, s]) => { const e = $id(id), sm = e && e.querySelector('small'); if (sm && sm.textContent !== s) sm.textContent = s; }); }
    hold(t, low, foot);
    TOPS_STAGE.show(t, c ? { scene: 'palace', who: who(), name: nm || 'TOPS' } : { scene: 'kauri', who: null, name: 'TOPS' });
    if (!t.dataset.lkIn) { t.dataset.lkIn = '1'; t.classList.add('lkt-in'); setTimeout(() => t.classList.remove('lkt-in'), 1600); } }

  function login() { const l = $id('login'); if (!l || l.hidden || !l.classList.contains('s4r')) return; shade(l); const wm = l.querySelector('.lgn-wm'); mark(wm && wm.querySelector('img')); if (wm && !wm.querySelector('.lkt-season')) wm.insertAdjacentHTML('beforeend', `<span class="lkt-season">${SEASON}</span>`);
    l.querySelectorAll('.lgn-help').forEach((p, i, a) => { p.hidden = i !== a.length - 1; });
    const r = $id('btnRetry'); l.classList.toggle('lkt-off', !!r && !r.hidden); TOPS_STAGE.show(l, { scene: 'palace', who: 'group', name: 'TOPS' }); }

  /* the dress goes on in the same task as the screen, then again whenever an older layer moves a piece */
  let q = 0; const run = () => { q = 0; try { const l = $id('login'), t = $id('title'), w = $id('s3Wel'); if (w) { shade(w); TOPS_STAGE.show(w, { scene: 'kauri', who: null, name: 'TOPS' }); } else if (vis(l)) login(); else if (vis(t)) title(); else { if (t) delete t.dataset.lkIn; TOPS_STAGE.hide(); } } catch (e) { console.warn('look title', e); } };
  const soon = () => { if (!q) q = requestAnimationFrame(run); };
  /* a piece moved by an older layer is put back before that frame is painted: one frame with New career in the wrong block pushed Continue 81 px up, and the tap on it was lost (25 Dec, title-taps on a slow phone). At most twice in 60 ms, then the frame clock takes over, so two layers can never spin. */
  let nowT = 0, nowN = 0; const atOnce = () => { const t = performance.now(); if (t - nowT > 60) { nowT = t; nowN = 0; } if (++nowN > 2) return soon(); if (q) { cancelAnimationFrame(q); q = 0; } run(); };
  ['showTitle', 'showLogin'].forEach(n => { if (typeof window[n] !== 'function') return; const f = window[n], w = function () { const r = f.apply(this, arguments); run(); return r; }; Object.keys(f).forEach(k => { w[k] = f[k]; }); window[n] = w; try { if (n === 'showTitle') showTitle = w; else showLogin = w; } catch (e) {} });
  ['title', 'login'].forEach(id => { const e = $id(id); if (e) new MutationObserver(m => { const k = m.filter(x => !(x.target.closest && x.target.closest('.lkt-stage'))); if (k.some(x => x.type === 'childList' && x.target.closest && x.target.closest('.s4r-low'))) atOnce(); else if (k.length) soon(); }).observe(e, { attributes: true, attributeFilter: ['hidden', 'class'], childList: true, subtree: true }); });

  try { new MutationObserver(m => { if (m.some(x => [...x.addedNodes, ...x.removedNodes].some(n => n.id === 's3Wel'))) soon(); }).observe(document.body, { childList: true }); } catch (e) {}
  /* the player's own figure can be named a moment after the title opens (the save arrives, a look is chosen) */
  let lastWho = ''; setInterval(() => { try { const t = $id('title'); if (!t || t.hidden || document.hidden) return; const k = who() + '|' + (save.name || '') + has(); if (k !== lastWho) { lastWho = k; soon(); } } catch (e) {} }, 700);

  /* the bare 3D board must never be what a player looks at outside a match (seen in the rig: sign-in hidden, title not open). If no screen at all is up for 1.2 s after the boot, the title opens. */
  const SCR = ['title', 'login', 'hub', 'rbApp', 'creator', 'friends', 'skills', 'intro', 'msg', 'credits', 'perks', 'lesson', 'loading', 'cardDraft', 's4Town', 's3Wel', 's4Rw'];
  /* A match that has just ended is not a bare board: its result is on its way (The Run's comes 0.95 s after the last dart, and three looks at 0.4 s fit in that, which threw the player out of his run). Ten seconds, then the rule holds again. */
  let endS = null, endAt = 0; const ending = () => { const s = typeof S !== 'undefined' && S && S.done ? S : null; if (s !== endS) { endS = s; endAt = performance.now(); } return !!s && performance.now() - endAt < 10000; };
  let bare = 0; setInterval(() => { try { if (ending() || document.hidden || !window.TOPS_BOOTEND || (typeof S !== 'undefined' && S && !S.done) || window.TOPS_RESETTING || window.__mgPending) { bare = 0; return; }
      const L = $id('loading'); if (L && !L.classList.contains('gone')) { bare = 0; return; } const x = innerWidth / 2, y = innerHeight / 2, at = document.elementFromPoint(x, y), up = SCR.some(i => i !== 'loading' && vis($id(i))) || (at && at.tagName !== 'CANVAS' && at !== document.body && at !== document.documentElement && at.id !== 'app' && !/^(sceneBg|grade|grain|vig|nerve)$/.test(at.id));
      if (up) { bare = 0; return; } if (++bare >= 3) { bare = 0; try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log('look_bare_title', {}); } catch (e) {} showTitle(); } } catch (e) {} }, 400);
  setTimeout(run, 0); window.TOPS_LOOKTITLE = { run, title, login };
})();
