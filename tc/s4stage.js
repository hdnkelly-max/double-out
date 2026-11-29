/* The Big Stage, piece 1 (Experience wip/s4/big-stage/HANDOFF.md v2, ChatGPT 9.2 design): the caller ladder, the voice line and the
   crowd's reactions by level. Behind the S4 flag, only where the TV score bug is up (one-on-one against the computer, body.s4m).
   Who speaks climbs with you: Pub = a Barman rings you up and a Mate calls the big ones (Lee's 180 when it's loaded), Club = the Club ref,
   Regionals to the Tour = the Pro caller, the Palace = the Referee. The voice line is one caption at the top of the camera pane (role in the
   level's accent, the words in white) that says what was just said; it never sits on the board.
   The throw is sacred: everything here runs on match events (callVisit, beginMatch, startTurn), never on the frame loop. A caption appears
   only at the end of a visit, never while you aim; a touch on the throwing area clears it at once (no fade), and it's gone by the time
   control comes back to you unless it has had under 1.2 s on screen. No audio is decoded here (the bell, groan and boo are short noise
   shapes); the caller clips and crowd takes are the game's own, already loaded.
   Pieces 2-5 (cuts, crowd shots, MC, replay) build on TOPS_STAGE.stage(). */
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG || typeof callVisit !== 'function') return;

  // ---------- where are we: the seven looks (Experience's per-level table) ----------
  // TIERS 0..6 = Pub, Club, Regional, DPNZ, Trans-Tasman, Pro Tour, Worlds. Tier 5 is the floor (Players Championships, the Pro Tour floor
  // events, Q-School) except the European Tour; tier 6 is the Palace for the Worlds and the Tour look for the season's TV nights.
  const TOUR_T5 = { pt_euro: 1 };
  function stage(s0) {
    s0 = s0 || (typeof S !== 'undefined' ? S : null); if (!s0 || !s0.tier) return null;
    let ti = 0; try { ti = TIERS.indexOf(s0.tier); } catch (e) {} if (ti < 0) ti = 0;
    const id = s0.s3 && s0.s3.id;
    if (ti === 0) return 'pub'; if (ti === 1) return 'club'; if (ti <= 3) return 'regional'; if (ti === 4) return 'tasman';
    if (ti === 5) return TOUR_T5[id] ? 'tour' : 'floor';
    return !id || id === 'worlds' ? 'palace' : 'tour';
  }
  // the caller ladder (S.tier.caller is pub/club/pro today; this is the four-voice version for S4 matches)
  const CALLER = { pub: 'mate', club: 'ref', regional: 'pro', tasman: 'pro', tour: 'pro', floor: 'pro', palace: 'formal' };
  const ROLE = { mate: 'Mate', ref: 'Club ref', pro: 'Pro caller', formal: 'Referee', barman: 'Barman', crowd: 'Crowd' };
  function on() { try { return !!(window.TOPS_S4BUG && TOPS_S4BUG.active() && document.body.classList.contains('s4m')); } catch (e) { return false; } }

  const LOG = []; const log = (k, o) => { try { LOG.push(Object.assign({ k, t: Math.round(performance.now()) }, o || {})); if (LOG.length > 60) LOG.shift(); } catch (e) {} };
  const first = p => { const w = String((p && (p.disp || p.name)) || '').split(' '); return (w.length > 1 && /^(the|big|little|old|young|mad|mr|mrs)$/i.test(w[0]) ? w[1] : w[0]) || ''; };
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth'];
  // no Math.random here: the throw's random stream stays exactly as it was (a line pick and the boo's noise use their own little generator)
  let seed = 0x9e3779b9; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 100000) / 100000; };
  const pickOf = a => a[Math.floor(rnd() * a.length)];
  function need() { try { return Math.ceil(S.bestOf / 2); } catch (e) { return 2; } }
  function sw(n) { try { return String(words(n)).replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety) (one|two|three|four|five|six|seven|eight|nine)\b/g, '$1-$2'); } catch (e) { return String(n); } }

  // ---------- the voice line ----------
  let el = null, shownAt = 0, hideT = 0;
  function ensure() {
    if (el && el.isConnected) return el;
    el = document.createElement('div'); el.id = 's4vl'; el.className = 's4vl'; el.setAttribute('aria-live', 'polite'); el.setAttribute('role', 'status');
    el.innerHTML = '<b></b><span></span>'; document.body.appendChild(el); return el;
  }
  function show(role, text, ms) {
    if (!text) return; const e = ensure();
    e.firstChild.textContent = ROLE[role] || role; e.lastChild.textContent = text;
    e.classList.remove('gone'); e.classList.add('show'); shownAt = performance.now();
    try { const b = document.getElementById('banter'); if (b) b.classList.remove('show'); } catch (x) {}   // one line in the slot: the newest
    clearTimeout(hideT); hideT = setTimeout(() => hide(false), ms || 2200);
    log('line', { role, text });
  }
  function hide(now) {
    clearTimeout(hideT); if (!el || !el.classList.contains('show')) return;
    if (now) el.classList.add('gone');   // instant: no transition while you aim
    el.classList.remove('show');
  }
  // a touch on the throwing area (your aim) clears it at once
  document.addEventListener('pointerdown', ev => { try { if (!el || !el.classList.contains('show')) return; const pa = document.getElementById('pullArea'); if (pa && pa.contains(ev.target)) hide(true); } catch (e) {} }, { capture: true, passive: true });
  document.addEventListener('touchstart', ev => { try { if (!el || !el.classList.contains('show')) return; const pa = document.getElementById('pullArea'); if (pa && pa.contains(ev.target)) hide(true); } catch (e) {} }, { capture: true, passive: true });
  // control comes back to you: the line is gone unless it has only just appeared (then it goes at 1.2 s or on your first touch)
  if (typeof startTurn === 'function') {
    const _st = startTurn; startTurn = function () {
      const r = _st.apply(this, arguments);
      try { if (el && el.classList.contains('show') && S && S.p && S.p[S.cur] && !S.p[S.cur].ai) { const age = performance.now() - shownAt; if (age >= 1200) hide(true); else { clearTimeout(hideT); hideT = setTimeout(() => hide(true), 1200 - age); } } } catch (e) {}
      return r;
    };
  }
  // the opponent's banter takes the slot when it comes (one line at a time)
  if (typeof banter === 'function') { const _b = banter; banter = function () { hide(true); return _b.apply(this, arguments); }; }

  // ---------- voices ----------
  // the Mate and the Barman speak with the device voice (casual, a bit quicker); the Club ref, Pro caller and Referee are the recorded caller
  function voiceFor() { try { const vs = speechSynthesis.getVoices(); return vs.find(v => /en-(NZ|AU)/i.test(v.lang)) || vs.find(v => /en-GB/i.test(v.lang) && !/female/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)); } catch (e) { return null; } }
  function talk(text, how) {
    try { if (typeof AU === 'undefined' || !AU.on || !AU.caller || !('speechSynthesis' in window)) return false;
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); const v = voiceFor(); if (v) u.voice = v;
      u.rate = how === 'barman' ? 1.02 : 1.12; u.pitch = how === 'barman' ? .9 : 1.05; u.volume = .8; speechSynthesis.speak(u); return true; } catch (e) { return false; }
  }
  // the bar bell: two struck partials, no file
  function bell() {
    try { if (typeof AU === 'undefined' || !AU.on || !AU.ctx) return; const c = AU.ctx, t = c.currentTime;
      [[1318, .16, 1.6], [2637, .07, 1.0], [3950, .035, .6]].forEach(([f, a, d], i) => { [0, .42].forEach(off => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * (off ? 1.003 : 1); g.gain.setValueAtTime(0, t + off); g.gain.linearRampToValueAtTime(a * (off ? .8 : 1), t + off + .004); g.gain.exponentialRampToValueAtTime(.0008, t + off + d); o.connect(g); g.connect(AU.master || c.destination); o.start(t + off); o.stop(t + off + d + .05); }); });
    } catch (e) {}
  }
  // the away end at the Trans-Tasman: a low, wobbling boo
  function boo() {
    try { if (typeof AU === 'undefined' || !AU.on || !AU.ctx) return; const c = AU.ctx, t = c.currentTime, lv = Math.min(.5, ((S && S.tier && S.tier.crowd) || .5) * .55);
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * 1.6), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(190, t + 1.5);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.value = 18; lfo.connect(lg); lg.connect(f.frequency);
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + .25); g.gain.setValueAtTime(lv, t + 1.0); g.gain.linearRampToValueAtTime(0, t + 1.55);
      s.connect(f); f.connect(g); g.connect(AU.master || c.destination); s.start(t); s.stop(t + 1.6); lfo.start(t); lfo.stop(t + 1.6); } catch (e) {}
  }

  // ---------- what each voice says ----------
  // the recorded caller (Club ref, Pro caller, Referee): the line says what the clip says
  function callerLine(total, ctx) {
    if (ctx === 'bust') return 'No score.';
    if (ctx === 'gameshot') { const w = S.p[S.cur]; if (w.legs >= need()) return 'Game shot, and the match!'; const n = (typeof legsPlayed === 'function' ? legsPlayed() : 1) - 1; return 'Game shot, and the ' + (ORD[n] || 'next') + ' leg.'; }
    if (total === 180) return 'One hundred and eighty!';
    if (total === 0) return 'No score.';
    return cap(sw(total)) + (total >= 140 ? '!' : '.');
  }
  // the Mate: your mate on the chalk, only for the big ones, and on your side
  function mateLine(total, ctx) {
    const me = S.p[S.cur], mine = S.cur === 0 && !me.ai, nm = first(S.p[0]), op = first(S.p[1]);
    if (ctx === 'gameshot') {
      if (me.legs >= need()) return mine ? pickOf(['Get in! That’s the match, ' + nm + '!', 'Game shot! That’s the match! Get in!']) : 'That’s the match to ' + op + '. Next time.';
      const out = S.visitStart || 0; if (mine) return out >= 100 ? cap(sw(out)) + ' out! Get in!' : pickOf(['Game shot! Get in, ' + nm + '!', 'Game shot! Lovely, ' + nm + '.']);
      return 'Game shot to ' + op + '.';
    }
    if (ctx === 'bust') return mine ? pickOf(['Bust. Unlucky, mate.', 'Bust! Shake it off.']) : op + '’s bust!';
    if (total === 180) return mine ? pickOf(['Ton-eighty! Get in!', 'One-eighty! Get in there!', 'Maximum! Get in!']) : 'Ugh. One-eighty from ' + op + '.';
    if (total >= 100 && mine) { const r = total - 100; return total === 100 ? 'The ton! Lovely.' : 'Ton-' + sw(r) + (total >= 140 ? '! Get in!' : '. Lovely.'); }
    return null;   // a routine visit: the pub doesn't call it
  }

  // ---------- the caller hook (outermost: the game's own caller, Lee's 180, the championship call and the crowd run underneath) ----------
  let lastMp = -1;
  const _cv = callVisit; callVisit = function (total, ctx) {
    if (!on()) return _cv.apply(this, arguments);
    const st = stage(), who = CALLER[st] || 'pro'; let line = null, r;
    try {
      if (who === 'mate') {
        line = mateLine(total, ctx);
        // the recorded caller stays quiet at the Pub (the device voice is the Mate); Lee's 180 still plays (it doesn't ask the caller switch)
        const was = AU.caller; const lee = total === 180 && !ctx && !!window.__lee180 && AU.on && AU.ctx;
        AU.caller = false; try { r = _cv.apply(this, arguments); } finally { AU.caller = was; }
        if (line && !lee) talk(line, 'mate');
      } else { line = callerLine(total, ctx); r = _cv.apply(this, arguments); }
      if (line) show(who, line, ctx === 'gameshot' ? 2600 : 2200);
      crowdAfter(total, ctx, st);
    } catch (e) { if (r === undefined) try { r = _cv.apply(this, arguments); } catch (x) {} }
    return r;
  };
  // the crowd beyond what the game already does (claps on a ton, the roar on a 180 or a leg, Lee's takes as the bed):
  // a missed match dart groans (the away end boos at the Trans-Tasman)
  function crowdAfter(total, ctx, st) {
    if (ctx === 'gameshot' || S.cur !== 0 || S.p[0].ai) return;
    const me = S.p[0]; const mp = me.legs === need() - 1 && (S.visitStart || 999) <= 170 && !S.sets;
    if (!mp) return; const missed = ctx === 'bust' || !!S.lastMissDbl; if (!missed) return;
    const key = (typeof legsPlayed === 'function' ? legsPlayed() : 0) * 1000 + (S.turnN || 0); if (key === lastMp) return; lastMp = key;
    if (st === 'tasman') { boo(); log('crowd', { k2: 'boo' }); }
    else if (ctx !== 'bust' && total >= 20) { try { sfxGroan(); } catch (e) {} log('crowd', { k2: 'groan' }); }   // a bust or a low visit already groans
  }

  // ---------- the Barman rings you up at the Pub ----------
  if (typeof beginMatch === 'function') {
    const _bm = beginMatch; window.beginMatch = beginMatch = function () {
      const r = _bm.apply(this, arguments); hide(true);
      // the bug (and so the line's slot) comes up with the bull-off, a moment after the intro card: ring then, before any dart
      try { const s0 = S, t0 = performance.now(); const tick = () => { try { if (S !== s0 || S.done || performance.now() - t0 > 30000) return; if (!on()) { setTimeout(tick, 150); return; }
        if (stage() !== 'pub' || S.p.some(p => (p.darts || 0) > 0) || (S.bull && S.bull.me != null)) return;
        bell(); const line = 'You\u2019re up, ' + first(S.p[0]) + '!'; show('barman', line, 2400); setTimeout(() => { if (S === s0 && !S.done) talk(line, 'barman'); }, 350); } catch (e) {} }; setTimeout(tick, 300); } catch (e) {}
      return r;
    };
  }

  window.TOPS_STAGE = { stage, caller: () => CALLER[stage()] || null, role: () => ROLE[CALLER[stage()]] || null, on, show, hide, _log: LOG, _bell: bell, _boo: boo, _mate: mateLine, _caller: callerLine };
})();
