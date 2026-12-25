/* S4 match intro (Experience, behind ?s4=1). Hayden's playtest 30 Nov: "When you go into a match it gives an overview before the match
   begins but it's a lot of text on screen, looks outdated and doesn't give you long enough to even read it."
   The old card (#intro + the scouting panel #introOpp) carried about a dozen pieces of text and hid itself after 3 s, often behind
   the loading card. This replaces it, in the TV-bug family (the walk-on's and the score bug's level trims), with three big lines:
     1. the event and round (where it is underneath),
     2. you v them: faces, names, one average each,
     3. the format ("FIRST TO 3 LEGS · 501"),
   plus ONE key fact (what's at stake for a mini boss, else the head-to-head, else 'First meeting'), and a visible TAP TO START.
   Timing: it never stacks. It waits for the loading card to go and for any walk-on (the 3D walk-out, the TV walk-on panel, an online
   mate's walk-on) to finish, so it works whether the walk-on comes first or after (it tells anything that waits for it when it's
   done: window event 's4intro:done', TOPS_S4INTRO.active()). Once up, it holds until the player taps (taps count from 1.2 s, so a
   carried-over tap can't skip it); a 30 s safety continues on its own so a match can never stick. No dart can be thrown while it's up.
   Every number is the game's own: the opponent's average is the one the old card showed (oppSeasonAvg, else the tier's rating), yours
   is Career's season average (TOPS_INTRO) when present, else your career average; missing = left out, never guessed. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG || typeof introCard !== 'function') return;
  document.documentElement.classList.add('s4in');   // the old #intro card stays hidden under S4 (s4intro.css)
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const TRIM = [1, 2, 3, 3, 4, 5, 6];
  const ROUND = { G: 'Group match', F: 'Final', SF: 'Semi-final', QF: 'Quarter-final', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128' };
  const local = w => String(w || '').replace(/\bHenderson RSA\b/g, 'Tūī Downs RSA');
  const num = v => typeof v === 'number' && isFinite(v) ? v : (typeof v === 'string' && v.trim() !== '' && isFinite(+v) ? +v : null);
  const first = n => String(n || '').split(' ')[0];
  const I = { el: null, on: false, pending: null, t0: 0, safe: 0, guard: 0 };

  function info(p0, p1, opts, t) {
    const o = { lv: 1, ev: '', round: '', at: '', me: '', them: '', meAvg: null, themAvg: null, fmt: '', fact: '', rule: '', boss: false };
    const c = (() => { try { return career(); } catch (e) { return null; } })();
    try { o.lv = Math.max(0, Math.min(6, opts.mode === 'career' ? (c && c.circuit ? c.circuit.level | 0 : opts.tier | 0) : 1)); } catch (e) {}
    const keep = x => /^(Big|Old|Little|Young|Mad|Wee) \S+$/.test(x);   /* 'Big Mal' is a name, not 'Big' (ChatGPT, 9 Dec) */
    const short = n => / & /.test(n) ? n.split(' & ').map(x => keep(x) ? x : typeof shortName === 'function' ? shortName(x) : first(x)).join(' & ') : n;
    o.me = short((p0 && (p0.disp || p0.name)) || save.name || 'You'); o.them = opts.practice ? '' : short((p1 && (p1.disp || p1.name)) || '');
    try { const C = window.TOPS_CIRCUIT; if (S && S.s3 && C) { const e = C.eventOf(S.s3.id); if (e) { o.ev = e.n.split(' · ')[0]; o.at = local(e.where || ''); } o.round = ROUND[S.s3.round] || ''; } } catch (e) {}
    if (!o.ev) { o.ev = opts.mode === 'career' ? (t && t.n) || '' : opts.online ? 'Online match' : 'Friendly'; o.at = o.at || (opts.mode === 'career' ? local(t && t.venue) : ''); }
    // the format: the match header's own words when a format board set them (sets, pairs), else from the match options
    const legs = opts.legs === 1 ? 'ONE LEG' : 'FIRST TO ' + Math.ceil((opts.legs || 3) / 2) + ' LEGS';
    o.fmt = [legs, String(opts.start || 501), opts.din ? 'DOUBLE IN' : '', opts.pairs ? 'PAIRS' : ''].filter(Boolean).join(' · ');
    try { const z = S && S.s4 && S.s4.sets; if (z && z.toWin) o.fmt = 'FIRST TO ' + z.toWin + ' SETS · ' + (opts.start || 501); } catch (e) {}   // a sets match carries 99 legs inside, so the card said 'first to 50 legs'
    try { const h = (document.querySelector('.s4m-ev span') || {}).textContent || ''; const m = h.match(/first to [^·]+/i); if (m && /set/i.test(m[0])) o.fmt = m[0].trim().toUpperCase() + ' · ' + (opts.start || 501); } catch (e) {}
    // pairs (Gene, 9 Dec: a partner visit read as the game throwing for him): say the rule on the card, in plain words
    if (opts.pairs) { const mt = (opts.mateName || (p0 && p0.mate && p0.mate.name) || 'Your partner').split(' ')[0]; o.rule = 'You and ' + mt + ' take turns throwing. You share one score.'; }
    if (opts.mode === 'career' && !opts.practice && p1) {
      try { o.themAvg = num(typeof oppSeasonAvg === 'function' ? oppSeasonAvg(c, p1.name, opts.oppAvg) : opts.oppAvg); } catch (e) { o.themAvg = num(opts.oppAvg); }
      try { const d = window.TOPS_INTRO && TOPS_INTRO.now && TOPS_INTRO.now(); if (d && d.you && num(d.you.avg) != null) o.meAvg = num(d.you.avg); } catch (e) {}
      if (o.meAvg == null) try { if (c && c.darts > 0) o.meAvg = Math.round(c.pts / c.darts * 3 * 10) / 10; } catch (e) {}
      // one key fact: a mini boss's stakes, else the head-to-head, else first meeting
      try { const n = c && c.next, boss = !!(c && c.run && n && n.boss && n.oppName === p1.name);
        if (boss) { o.boss = true; o.fact = c.tier >= 6 ? `Beat ${first(p1.name)} to finish the run` : `Beat ${first(p1.name)}: ${TIERS[c.tier + 1].n} unlocks`; }
        else { const h = c && c.h2h && c.h2h[p1.name]; if (h && h.res && h.res.length) { o.fact = h.w > h.l ? `You lead ${h.w}–${h.l} head to head` : h.l > h.w ? `${first(p1.name)} leads ${h.l}–${h.w} head to head` : `Level ${h.w}–${h.l} head to head`; } else o.fact = 'First meeting'; } } catch (e) {}
      try { const rf = window.TOPS_RIVALCARD && TOPS_RIVALCARD.introFact(p1.name); if (rf && !o.boss) o.fact = rf; } catch (e) {}   // the rival's line beats the plain head-to-head (flag off by default); a mini boss's stakes still win
    }
    return o;
  }
  const face = (look, name, tier) => { try { return typeof portraitImg === 'function' ? portraitImg(look, name, tier) : ''; } catch (e) { return ''; } };
  function html(o, p0, p1, opts) {
    const avg = v => v == null ? '' : `<span class="av"><small>${opts.pairs ? 'TEAM AVG' : 'AVG'}</small>${v.toFixed(1)}</span>`;
    const side = (cls, nm, look, a) => `<div class="pl ${cls}"><div class="ph">${face(look, nm, opts.tier)}</div><b class="nm${nm.length > 15 ? ' xl' : nm.length > 10 ? ' long' : ''}">${esc(nm)}</b>${avg(a)}</div>`;
    return `<div class="card" role="dialog" aria-label="Match intro"><div class="hdr"><span class="t">${esc(o.boss ? 'Mini boss' : o.round || 'Match')}</span><span class="ev">${esc(o.at)}</span></div>
      <div class="evn${o.ev.length > 24 ? ' long' : ''}">${esc(o.ev)}</div>
      <div class="vs">${side('me', o.me, save.look, o.meAvg)}${o.them ? `<i class="v">V</i>${side('op', o.them, p1 && p1.look, o.themAvg)}` : ''}</div>
      <div class="fm${o.fmt.length > 22 ? ' long' : ''}">${esc(o.fmt)}</div>${o.rule ? `<div class="rule">${esc(o.rule)}</div>` : ''}${o.fact ? `<div class="fact">${esc(o.fact)}</div>` : ''}
      <div class="go"><span>Tap to start</span></div></div>`;
  }
  const busy = () => { try { const ld = document.getElementById('loading'); if (ld && !ld.classList.contains('gone') && getComputedStyle(ld).display !== 'none' && +getComputedStyle(ld).opacity > .05) return 'loading';
      const b = document.body.classList; if (b.contains('tc-walking') || b.contains('tc-oppwalk') || document.getElementById('tcOppWalk')) return 'walk';
      const e = document.querySelector('#s4Ent'); if (e && !e.classList.contains('s4-out')) return 'walkpanel';
      if (typeof S !== 'undefined' && S && S.pulling) return 'pull';   /* a pull is held: the card waits, so its window-level capture never swallows the release (Engine 11 Dec) */ } catch (e) {} return null; };
  function show(args) {
    const [p0, p1, opts, t] = args, S0 = S; const o = info(p0, p1, opts, t);
    const el = I.el = document.createElement('div'); el.id = 's4Intro'; el.className = 'L' + TRIM[o.lv]; const look = window.TOPS_LOOK && window.TOPS_FACEOFF; el.innerHTML = look ? TOPS_FACEOFF.html(o, p0, p1, opts, face) : html(o, p0, p1, opts); document.body.appendChild(el); if (look) try { TOPS_FACEOFF.mount(el, o, p0, p1, opts); } catch (e) {}   /* S5 LOOK: the full-screen face-off (tc/look/40hud.js); the wait, the hold, the tap and the event order are this file's, unchanged */
    I.on = true; I.t0 = performance.now(); try { if (S) S.noPullUntil = performance.now() + 60000; } catch (e) {}
    requestAnimationFrame(() => el.classList.add('on')); setTimeout(() => { if (I.el === el) el.classList.add('ready'); }, 1200);
    /* blank portrait while loading (ChatGPT review, 8 Dec): V.portrait() returns '' until the opponent art is ready, which left an empty square on the versus card. Re-ask every 250 ms until each side has its face (6 s cap). */
    { let tries = 0; const fill = () => { if (I.el !== el) return; let miss = 0; try { [['.pl.me .ph', save.look, o.me], ['.pl.op .ph', p1 && p1.look, o.them]].forEach(([q, lk, nm]) => { const ph = el.querySelector(q); if (!ph || !nm || !ph.querySelector('span.pt')) return; const h = face(lk, nm, opts.tier); if (h && h.indexOf('<img') === 0) ph.innerHTML = h; else miss++; }); } catch (e) {} if (miss && ++tries < 24) setTimeout(fill, 250); }; setTimeout(fill, 120); }
    clearTimeout(I.safe); I.safe = setTimeout(() => close('safety'), 30000);
    LOG('s4_intro_show', { lv: o.lv, ev: o.ev, fmt: o.fmt, fact: o.fact, me: o.meAvg, them: o.themAvg });
    I.S = S0;
  }
  function close(why) {
    const el = I.el; if (!el) return; I.el = null; I.on = false; clearTimeout(I.safe); el.classList.remove('on'); el.classList.add('out'); setTimeout(() => el.remove(), 320);
    try { if (S) S.noPullUntil = performance.now() + 450; } catch (e) {}   // the tap that closes it never becomes a throw
    LOG('s4_intro_close', { why, ms: Math.round(performance.now() - I.t0) }); try { window.dispatchEvent(new Event('s4intro:done')); } catch (e) {}
  }
  // a tap anywhere closes it once it's ready (from 1.2 s); captured at the window so nothing underneath (the pull pad, the old card's
  // own skip) sees it
  const tap = ev => { if (!I.el) return; if ((ev.type === 'pointerup' || ev.type === 'touchend' || ev.type === 'pointercancel') && typeof S !== 'undefined' && S && S.pulling) return;   /* a held pull must still see its release */ ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); const at = ev.timeStamp > 0 && ev.timeStamp < performance.now() + 50 ? ev.timeStamp : performance.now(); if (at - I.t0 < 1200) return;   /* when the tap happened, not when a busy phone got to it */ if (ev.type === 'pointerdown' || ev.type === 'keydown' && /^(Space|Enter|Escape)$/.test(ev.code)) close(ev.type === 'keydown' ? 'key' : 'tap'); };
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'mousedown', 'mouseup'].forEach(t => window.addEventListener(t, tap, { capture: true, passive: false })); window.addEventListener('keydown', tap, true);
  // wait for the loading card and any walk-on, then show; the match ending first (or a new one) drops it
  function queue(args) {
    if (window.TOPS_S4INTRO_OFF) return;   // captures only: shows the old card for the old/new sheet
    const tok = (I.tok = (I.tok || 0) + 1), S0 = S, t0 = performance.now();
    const iv = setInterval(() => { let gone = false; try { gone = !S || S !== S0 || S.done || S.noCard;   /* noCard: back in a match that is already running (tc/look/61online.js) */ } catch (e) { gone = true; }
      if (tok !== I.tok || gone || performance.now() - t0 > 45000) { clearInterval(iv); return; }
      if (busy()) return; clearInterval(iv); try { show(args); } catch (e) { console.warn('s4 intro', e); } }, 150);
  }
  const _ic = introCard;
  introCard = function (p0, p1, opts) {
    const r = _ic.apply(this, arguments);
    try { if (I.el) close('replaced'); if (!(opts && (opts.money || opts.drill || opts.practice))) queue([].slice.call(arguments)); } catch (e) { console.warn('s4 intro', e); }
    return r;
  };
  window.TOPS_S4INTRO = { active: () => !!I.el || !!I.on, close, info, busy };
})();
