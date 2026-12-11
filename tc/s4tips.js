/* S4 TIPS (Hayden, 11 Dec: "I don't need the tutorial on screen"). DEFAULT ON for new careers, OFF for experienced saves. Presentation only:
   no throw timing, scoring, save-schema or money change. One new localStorage key, tops_tips ('1' on, '0' off).
   WHAT IS A TUTORIAL (this switch hides it): the first-throw coach chip (tc/s4first.js: 'Drag the board to aim' / 'Hold your player to pull back'),
   the match hint line under the board (#hint, 'Drag the board to aim · hold the pad below ...'), the pad's 'Drag board to aim · ' lead-in and its
   lk-tut look, the first-darts pad line (tc/s4bug.js 'Hold here to throw' label), the 'Release at the smallest ring. Red means late.' hint
   (tc/s4ring.js) and the 'How to throw' lesson that Practice opens.
   WHAT STAYS (live game information, not teaching): checkout routes, 'Let go at the smallest ring' / 'Now · let go' while you pull, the bust cue,
   the DECIDING LEG banner, the Golden Fry form tips (your own stats).
   Rule: the setting if you have made one (the Settings toggle or ?tips=0 / ?tips=1, which is stored the same way), else OFF for an experienced save
   (totThrows >= 30, or any finished match or Circuit history) and ON for a new one. A new career therefore fades its own tips after 30 darts.
   Other files read window.TOPS_TIPS.on() when they draw; none of them caches it. If this file is missing they fall back to the old rules. */
(function (root) {
  'use strict';
  const KEY = 'tops_tips', EXP_THROWS = 30;
  let mem = null;   // when localStorage is unavailable (private mode), the choice still holds for the page
  const store = {
    get() { try { const v = root.localStorage.getItem(KEY); if (v === '1' || v === '0') return v; } catch (e) {} return mem; },
    set(v) { mem = v; try { root.localStorage.setItem(KEY, v); } catch (e) {} } };
  try { const q = new URLSearchParams(root.location.search).get('tips'); if (q === '1' || q === '0') store.set(q); } catch (e) {}
  function experienced() {
    try { if ((save.totThrows | 0) >= EXP_THROWS) return true; } catch (e) {}
    try { const c = career(); if (c) { if (((c.wins | 0) + (c.losses | 0)) > 0) return true; const k = c.circuit; if (k && k.history && k.history.length) return true; } } catch (e) {}
    return false;
  }
  const chosen = () => store.get();
  const on = () => { const s = chosen(); return s === '1' ? true : s === '0' ? false : !experienced(); };
  const api = { KEY, EXP_THROWS, on, experienced, chosen: () => { const s = chosen(); return s === '1' ? 'on' : s === '0' ? 'off' : 'default'; },
    set(v) { store.set(v ? '1' : '0'); sync(true); return on(); }, toggle() { return api.set(!on()); } };
  root.TOPS_TIPS = api;
  if (!root.document) return;
  const doc = root.document, LABEL = kind => kind === 'm' ? 'Tutorial tips' : 'Tutorial tips: ' + (on() ? 'On' : 'Off');   // the match Menu draws its own ON/OFF pill from aria-pressed, the hub Menu says it in words
  function sync(fromToggle) {
    try { doc.body && doc.body.classList.toggle('tips-off', !on()); } catch (e) {}
    doc.querySelectorAll('[data-s4tips]').forEach(b => { b.textContent = LABEL(b.getAttribute('data-s4tips')); b.setAttribute('aria-pressed', String(on())); });
    if (fromToggle) { try { if (typeof setHint === 'function') setHint(); } catch (e) {} try { root.dispatchEvent(new Event('tops:tips')); } catch (e) {} }
  }
  const css = doc.createElement('style'); css.id = 'tips-css';
  css.textContent = 'body.tips-off #hint{display:none!important}body.tips-off .pa.ready #paLabel{display:none!important}';   /* the resting pad line (Hold here to throw) is teaching; the pulling / window / busy lines are live and stay */
  doc.head.appendChild(css);
  function addBtn(host, cls, before, kind) {
    if (!host || host.querySelector('[data-s4tips]')) return;
    const b = doc.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('data-s4tips', kind); b.textContent = LABEL(kind); b.setAttribute('aria-pressed', String(on()));
    b.addEventListener('click', ev => { ev.stopPropagation(); api.toggle(); }); const ref = before && host.querySelector(before); if (ref) host.insertBefore(b, ref); else host.appendChild(b); }
  function boot() {
    addBtn(doc.getElementById('lkMenu'), 'ghost', '#btnQuit', 'm');   // the match Menu, above Quit
    addBtn(doc.getElementById('hubPop'), '', '#btnHubTitle', 'h');     // the hub Menu, above Main menu
    sync(false);
    // the state changes with play (30 darts, a finished match): re-check the body class about once a second, cheap and no throw path touched
    setInterval(() => sync(false), 1000); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : globalThis);
