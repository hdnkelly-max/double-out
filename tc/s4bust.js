/* TOPS bust feedback and missed match dart beat (Engine, 11 Dec; backlog 37 and 38; DEFAULT ON, kill switch ?bust=0; ?bust=1 forces on).
   Bust (37): the game's red BUST callout is replaced by one short cue in the same spot: a red cross, BUST, one line saying why
   (over the score, would leave 1, not a double) and the score you are back on; the dock score plays the game's own restore animation (lk-restore); the game's 0.45 s bust band is replaced by the cue. 1.2 s, no tap, never blocks a throw.
   Missed match dart (38): a dart at a winning double (your legs one short of the match, score a one-dart finish) that neither wins nor busts gets a
   crowd groan from the game's own audio (sfxSwell, same shape the old groan had) and a small pill below the callout spot, 1.0 s. No timer in the game flow, so the next visit
   is never delayed.
   Rules: looks and sound only. No scoring rule, throw code, turn order or save is touched. Reuses the game's bust tone, caller line and groan as they are.
   One fixed element, pointer-events:none. If another overlay is up the beat is skipped and a bust falls back to the game's own callout.
   Every wrapper is try/catch; flag off adds no element, no style and no wrapper. */
(function () {
  'use strict';
  if (window.TOPS_BUST_LOADED) return;
  const BUST_DEFAULT_ON = true;   // <<< the one line a release flips. ?bust=1 / ?bust=0 in the page still override it (kill switch ?bust=0)
  const bustOn = () => { try { const q = new URLSearchParams(location.search).get('bust'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_bust', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_bust'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return BUST_DEFAULT_ON; };
  if (!bustOn()) return;
  window.TOPS_BUST_LOADED = true;
  const BUST_MS = 1200, MISS_MS = 1000, DBG = [];
  const css = `#bustCue{position:fixed;left:0;width:var(--lk-bw,100vw);top:calc(var(--lk-hdr,40px) + var(--lk-bh,50vh)*.34);z-index:47;display:flex;justify-content:center;pointer-events:none;contain:layout style}
#bustCue[hidden]{display:none}
#bustCue .bc{display:flex;align-items:center;gap:12px;max-width:min(92vw,340px);padding:10px 16px 10px 12px;border-radius:14px;background:rgba(12,13,16,.9);border:1px solid rgba(255,107,97,.55);box-shadow:0 8px 28px rgba(0,0,0,.6);font-family:var(--display,inherit);color:#fff;animation:bcIn .14s ease-out both}
#bustCue.bcx .bc{animation:bcOut .16s ease-in both}
#bustCue .bi{flex:0 0 auto;width:46px;height:46px;border-radius:50%;background:#ff6b61;display:flex;align-items:center;justify-content:center}
#bustCue .bi svg{width:24px;height:24px;stroke:#fff;stroke-width:3.4;stroke-linecap:round;fill:none}
#bustCue .bt{min-width:0}
#bustCue .bh{display:block;font-weight:800;font-size:26px;letter-spacing:.06em;line-height:1;text-transform:uppercase;color:#ff6b61}
#bustCue .bl{display:block;margin-top:4px;font-weight:600;font-size:14px;line-height:1.2;color:#e9e4d8}
#bustCue .bk{display:inline-block;margin-top:6px;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.12);font-weight:800;font-size:13px;letter-spacing:.08em;text-transform:uppercase}
#bustCue .bk b{font-size:17px;letter-spacing:.02em;margin-left:4px}
#bustCue.miss{top:calc(var(--lk-hdr,40px) + var(--lk-bh,50vh)*.34 + 70px)}
#bustCue.miss .bc{border-color:rgba(233,228,216,.4);padding:8px 16px}
#bustCue.miss .bh{font-size:20px;color:#e9e4d8}
#bustCue.miss .bi{display:none}
@keyframes bcIn{0%{opacity:0;transform:translateY(8px) scale(.96)}100%{opacity:1;transform:none}}
@keyframes bcOut{0%{opacity:1}100%{opacity:0}}
body.bustcue-on #s4Ft{opacity:0!important;transition:none!important}
@media (prefers-reduced-motion:reduce){#bustCue .bc,#bustCue.bcx .bc{animation:none}}`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const first = n => String(n || '').trim().split(/\s+/)[0] || 'He';
  let el = null, tm = 0, tm2 = 0, lastMissTurn = -1, shownAt = 0, curMs = BUST_MS;   /* curMs: how long the cue now up lives (the first busts of a new player run longer, tc/s4bustleg.js) */
  function ensure() {
    if (el) return el;
    const st = document.createElement('style'); st.id = 'bustCueCss'; st.textContent = css; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'bustCue'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el); return el;
  }
  /* any other overlay that sits in the board area: the cue never draws over it */
  const OTHERS = '#intro.show,.s4max,.s4nine,#s4Toasts>*,#bsCut.on,#banter.show,.tc-sheet,.tc-poster,#s4Moment,.s4mom.show';
  function vis(e) { try { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; } catch (x) { return false; } }
  /* where the cue will sit (same box the game's .mid callout uses): only an overlay that actually reaches this box blocks it */
  function spot(kind, xh) {
    /* S5 LOOK: the cue stands up from the split line (tc/look/40hud.css), full width of the board */
    if (window.TOPS_LAYOUT) { const v = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0, sy = v('--hu-sy'); if (sy) return { l: 0, r: v('--lk-bw') || innerWidth, t: sy - (kind === 'miss' ? 66 : 84 + (xh | 0)), b: sy }; }
    const cs = getComputedStyle(document.documentElement), n = (v, d) => { const x = parseFloat(cs.getPropertyValue(v)); return isFinite(x) ? x : d; };
    const bw = n('--lk-bw', innerWidth), hdr = n('--lk-hdr', 40), bh = n('--lk-bh', innerHeight * .5), w = Math.min(bw * .92, 340), t = hdr + bh * .34 + (kind === 'miss' ? 70 : 0);
    return { l: (bw - w) / 2, r: (bw + w) / 2, t: t - 4, b: t + (kind === 'miss' ? 64 : 92) + (xh | 0) };
  }
  function blocked(kind, xh) {
    try {
      const z = spot(kind, xh);
      const hit = [...document.querySelectorAll(OTHERS)].find(e => { if (!vis(e)) return false; const kids = e.classList && e.classList.contains('s4max') ? [...e.children].filter(c => vis(c) && c.getBoundingClientRect().width < innerWidth * .98) : [e];
        return kids.some(c => { const k = c.getBoundingClientRect(); return k.left < z.r && k.right > z.l && k.top < z.b && k.bottom > z.t; }); });
      if (hit) DBG.push('blocked:' + (hit.id || hit.className)); return !!hit;
    } catch (e) { return false; }
  }
  let dodgeMo = null, lastShow = 0, lastLife = null;   /* the cue's own clock (insertion to its timer firing), so a test or a trace is not at the mercy of a polling loop on a slow runner */
  function show(kind, html, msOv) {
    const e = ensure(); clearTimeout(tm); clearTimeout(tm2);
    shownAt = performance.now(); lastShow = shownAt; lastLife = null; e.className = kind; e.innerHTML = '<div class="bc">' + html + '</div>'; e.hidden = false; document.body.classList.add('bustcue-on');   /* the first-throws coach sits right under the cue on short phones: it steps aside for 1 s */
    const ms = kind === 'miss' ? MISS_MS : (msOv > 0 ? msOv : BUST_MS); curMs = ms;
    /* an achievement or tier toast on screen at the same moment (short phones: the toast reaches the cue's spot): the cue steps down under it, never beneath it. Checked again as the toast can arrive a beat after the cue */
    const dodge = () => { try { if (e.hidden) return; e.style.top = ''; const bc = e.querySelector('.bc'), ts = [...document.querySelectorAll('.ach-t:not(.out), .s4tt:not(.out)')].filter(t => t.isConnected && t.getClientRects().length);
      if (bc && ts.length) { const r = bc.getBoundingClientRect(); let lo = 0; ts.forEach(t => { const k = t.getBoundingClientRect(); if (k.bottom > r.top && k.top < r.bottom && k.right > r.left && k.left < r.right) lo = Math.max(lo, k.bottom + 8 - r.top); });
        if (lo > 0) e.style.top = (parseFloat(getComputedStyle(e).top) + lo) + 'px'; } } catch (x) {} };
    dodge(); [100, 250, 500, 800].concat(ms > 1500 ? [1100, 1500, 1900, 2300] : []).forEach(d => setTimeout(dodge, d));   /* a longer cue (tc/s4bustleg.js coaching) keeps checking for a late toast */
    try { if (dodgeMo) dodgeMo.disconnect(); dodgeMo = new MutationObserver(dodge); dodgeMo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => { if (dodgeMo) { dodgeMo.disconnect(); dodgeMo = null; } }, ms); } catch (x) {}
    tm2 = setTimeout(() => { e.classList.add('bcx'); }, ms - 160);
    tm = setTimeout(() => { lastLife = performance.now() - shownAt; document.body.classList.remove('bustcue-on'); e.hidden = true; e.className = ''; e.innerHTML = ''; }, ms);
  }
  function hide() { document.body.classList.remove('bustcue-on'); if (!el) return; if (!el.hidden && lastLife == null) lastLife = performance.now() - shownAt; clearTimeout(tm); clearTimeout(tm2); el.hidden = true; el.className = ''; el.innerHTML = ''; }
  const nice = l => l === 'BULL' ? 'Bull' : String(l);
  /* why the visit ended: same sums as the game's own visitReceipt */
  function why() {
    const vs = S.visitStart, done = S.visit.filter(v => !v.bust).reduce((a, v) => a + v.v, 0), bv = S.visit.find(v => v.bust); if (!bv) return null;
    const pre = vs - done, ns = pre - bv.v, l = nice(bv.label);
    const line = ns < 0 ? `${l} is more than the ${pre} left` : ns === 1 ? `${l} would leave you on 1` : `${l} is not a double`;
    return { line, back: vs, pre, ns };
  }
  const pulse = who => { try { const n = document.getElementById('score' + who); if (n) { n.classList.remove('lk-restore'); void n.offsetWidth; n.classList.add('lk-restore'); } } catch (e) {} };   /* the game's own restore animation on the dock score */
  /* one guard for both beats: a plain two-player match only (no practice, drill, online, local multiplayer or teams) */
  const plain = () => !(!S || S.bull || S.done || S.online || S.mp || S.practice || S.drill || S.teams || !S.p || S.p.length !== 2);
  function bustCue() {
    if (!plain()) { DBG.push('bust:state'); return false; }
    const w = why(); if (!w) return false;
    const me = S.p[S.cur], mine = !me.ai && !S.mateTurn;
    /* tc/s4bustleg.js (backlog 37, ?bustleg=0 off): own busts get the dart-by-dart recap and, for a new player's first busts, one line of why the rule exists and a longer hold */
    let x = null; try { const L = window.TOPS_BUSTLEG; if (mine && L && L.on) x = L.plan({ ns: w.ns, pre: w.pre, back: w.back, visit: S.visit }); } catch (e) { x = null; }
    if (blocked('bust', x ? x.h : 0)) return false;
    try { const c = document.getElementById('callout'); if (c) c.className = 'callout'; } catch (e) {}   /* the game's own callout must not also show */
    const who = mine ? 'BACK TO' : first(me.disp || me.name) + ' BACK TO';
    const pill = `<span class="bk">${esc(who)} <b>${w.back}</b></span>`;
    show('bust', `<span class="bi"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></span><span class="bt"><span class="bh">Bust</span><span class="bl">${esc(w.line)}</span>${x && x.chips ? `<span class="br">${x.chips}<span class="bar">&rarr;</span>${pill}</span>` : pill}${x && x.note ? `<span class="bw">${x.note}</span>` : ''}</span>`, x ? x.ms : 0);
    try { if (x) window.TOPS_BUSTLEG.commit(x); } catch (e) {}
    pulse(S.cur); return true;
  }
  /* a one-dart finish at the current score: even 2 to 40, or the bull */
  const winDbl = s => (s >= 2 && s <= 40 && s % 2 === 0) ? 'D' + s / 2 : s === 50 ? 'BULL' : null;
  function snap() {
    if (!plain()) { DBG.push('snap:state'); return null; }
    const me = S.p[S.cur]; if (!me) return null; const need = Math.ceil(S.bestOf / 2); if (me.legs + 1 < need) return null;
    if (S.din && !me.opened) return null;
    const d = winDbl(me.score); if (!d) return null;
    if (me.ai) { DBG.push('snap:ai'); return null; }   /* the computer's aim is not exposed, so its misses get no beat (its busts still get the cue) */
    if (S.aimLabel !== d) { DBG.push('snap:aim ' + S.aimLabel + ' vs ' + d); return null; }
    DBG.push('snap:ok'); return { me, cur: S.cur, legs: me.legs, turn: S.turnN };
  }
  function missBeat(p) {
    if (!S || S.done || S.p[p.cur] !== p.me || p.me.legs !== p.legs) { DBG.push('miss:state'); return; }
    const last = S.visit[S.visit.length - 1]; if (!last || last.bust) { DBG.push('miss:bust/none'); return; }   /* a bust has its own cue */
    if (p.me.score === 0 || p.turn === lastMissTurn) { DBG.push('miss:won/dup'); return; }
    if (blocked('miss')) return;
    lastMissTurn = p.turn;
    show('miss', '<span class="bt"><span class="bh">So close</span><span class="bl">Match dart missed</span></span>');
    try { if (typeof AU !== 'undefined' && AU.ctx && typeof sfxSwell === 'function' && window.LOOK && LOOK.crowdLevel) sfxSwell(LOOK.crowdLevel() * .5, .9, 320, 1.2, .03); } catch (e) {}
  }
  /* the cue never outlives its moment: a bust cue stays its full 1.2 s across the next turn start, any other cue is gone at it; a new match, quit or leave, any screen change, and when the page is hidden */
  /* startTurn: on phones quick mode starts the next turn 450 ms after a bust, so a bust cue younger than its full length stays (pointer-events:none, never blocks a throw) */
  const goneT = f => function () { try { if (!(el && el.className.indexOf('bust') === 0 && performance.now() - shownAt < curMs)) hide(); } catch (e) {} return f.apply(this, arguments); };
  const gone = f => function () { try { hide(); } catch (e) {} return f.apply(this, arguments); };
  try { if (typeof startTurn === 'function') { startTurn = goneT(startTurn); window.startTurn = startTurn; } } catch (e) {}
  try { if (typeof beginMatch === 'function') { beginMatch = gone(beginMatch); window.beginMatch = beginMatch; } } catch (e) {}
  try { if (typeof showScreen === 'function') { showScreen = gone(showScreen); window.showScreen = showScreen; } } catch (e) {}
  try { const q = document.getElementById('btnQuit'); if (q) q.addEventListener('click', () => { try { hide(); } catch (e) {} }, true); } catch (e) {}
  try { document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); }); } catch (e) {}
  window.TOPS_BUST = { on: true, dbg: DBG, hide, snap: () => { try { return snap(); } catch (e) { return null; } }, why: () => { try { return why(); } catch (e) { return null; } }, ms: { bust: BUST_MS, miss: MISS_MS }, clock: () => ({ shownAt: lastShow, life: lastLife }) };
  try {
    const _f = window.flash || (typeof flash === 'function' ? flash : null);
    if (_f) { const wf = function (txt, cls, sub) { try { if (txt === 'Bust' && bustCue()) return; } catch (e) {} return _f.apply(this, arguments); };
      window.flash = wf; try { flash = wf; } catch (e) {} }
  } catch (e) {}
  try {
    const _l = window.land || (typeof land === 'function' ? land : null);
    if (_l) { const wl = function () { let p = null; try { p = snap(); } catch (e) {} const r = _l.apply(this, arguments); try { if (p) missBeat(p); } catch (e) {} return r; };
      window.land = wl; try { land = wl; } catch (e) {} }
  } catch (e) {}
})();
