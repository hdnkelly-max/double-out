/* S4 LEVEL UP (Experience, behind ?s4=1). Hayden 30 Nov 19:42: "Level up animation and what you get with that level should be more
   exciting and more dopamine." Levelling up was a small 'Level 12 unlocked' card on the result screen. Now it's the best 5 seconds in the
   game, over the result screen when a match levelled you up (after Big Stage's win cut, never over it):
     1 build-up   the XP ring fills from where you were, speeds up and overshoots past full, a rising sting
     2 hit-stop   a beat of stillness, then the new level slams in huge with a screen shake and a haptic buzz
     3 burst      red and gold confetti from behind the number, your player jumping up behind it
     4 rewards    tiles flip in one at a time with their own pop: what this level gave (the game's own gainLevels rewards: flights, a
                  shirt, a title, cash, a card pack, ... as Career's table sets them) and the stat point(s) to spend
     5 the chase  'Next level: <reward>' from the game's own rewardAt(), so there is always something to play for
   Every 5th level is a MILESTONE: gold, double confetti, a longer slam, the crowd. Several levels in one match tick up in one sequence.
   Tap skips to the end; Continue (or a second tap) closes. ~5 s; transforms and one short-lived canvas only; reduced motion: no shake, no
   confetti, no build-up. Nothing here changes the save: the rewards were granted by the game before this shows. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const C3x = () => window.C3 || null;
  const V3 = () => { try { return C3x() && C3x().V3 ? C3x().V3() : (window.c3State ? c3State() : null); } catch (e) { return null; } };
  const need = lv => { try { return C3x().lvNeed(lv); } catch (e) { return lv === 1 ? 120 : lv === 2 ? 160 : lv === 3 ? 190 : Math.round(150 + 25 * lv + .6 * lv * lv); } };

  /* ---------- sound + haptics (the game's own audio context; silent when sound is off) ---------- */
  const au = () => { try { return typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; } catch (e) { return null; } };
  function osc(type, f0, f1, dur, gain, delay) { const c = au(); if (!c) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.04, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
  const SFX = {
    rise: d => { osc('sawtooth', 180, 880, d, .05); osc('triangle', 360, 1760, d, .04); },
    slam: () => { osc('sine', 140, 38, .32, .5); osc('square', 90, 45, .12, .12); try { typeof sfxLevel === 'function' && sfxLevel(); } catch (e) {} },
    tick: i => osc('triangle', 520 + i * 90, 700 + i * 90, .09, .12),
    pop: i => { osc('triangle', 660 + i * 110, 990 + i * 110, .1, .14); osc('sine', 1320 + i * 220, 1980 + i * 220, .06, .05, .02); },
    cash: () => [0, .06, .12, .18].forEach((d, i) => osc('square', 1900 + i * 140, 2400 + i * 140, .05, .03, d)),
    reveal: () => { osc('triangle', 880, 1320, .16, .16); osc('sine', 1760, 2640, .22, .07, .05); },
    chord: () => [523, 659, 784, 1046].forEach((f, i) => osc('triangle', f, f, .6, .08, i * .05)),
    crowd: () => { try { typeof sfxCheer === 'function' && S && S.tier && sfxCheer(true); } catch (e) {} },
  };
  const buzz = p => { try { if (save.haptics !== false && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

  /* ---------- what this match did: the level and XP when it started, the rewards gainLevels granted ---------- */
  const M = { start: null, shown: null };
  if (typeof beginMatch === 'function') { const _bm = beginMatch; window.beginMatch = beginMatch = function () { try { const v = V3(); M.start = v ? { lv: v.lv, xp: v.xp, need: need(v.lv) } : null; M.shown = null; } catch (e) {} return _bm.apply(this, arguments); }; }
  /* S5 look: a level's record carries every part it paid (tc/levelrewards.js). The tiles used the record's joined name ('Racing green shirt + 2 card picks + $200 bonus' on a shirt tile, cut off,
     and with a bonus Season 4 never pays), and slice(-n) could drop a level's title when a shirt was copied in after it. Now: one reward per part, its own name, nothing that was not given */
  function parts(r) { const out = []; (r.parts || []).forEach((p, i) => { if (!p) return; const base = { lv: r.lv, k: p.k, v: i === 0 && r.k === p.k ? r.v : p.v, n: p.n, big: r.big, why: p.why || (i === 0 ? r.why : '') };
      if (p.k === 'cash') { const c = +p.paid || (i === 0 && +r.v) || 0; if (c > 0) out.push(Object.assign(base, { v: c })); return; }
      if (p.k === 'pick') { const n = p.got == null ? p.v : p.got; if (n > 0) out.push(Object.assign(base, { v: n, n: n === 1 ? '1 card pick' : n + ' card picks' })); return; }
      if (p.k === 'voucher') { if (!p.no) out.push(Object.assign(base, { n: 'Working bee' })); return; }
      if (p.k === 'flight' && p.options) { const o = p.options.find(x => x.v === base.v); if (o) base.n = o.n; }
      out.push(base); }); return out; }
  function ups(v, from) { const n = v.lv - from; if (n <= 0) return []; const all = (v.unl || []).filter(r => r && r.lv > from && r.lv <= v.lv), full = new Set(all.filter(r => r.parts).map(r => r.lv));
    const got = all.reduce((a, r) => a.concat(r.parts ? parts(r) : full.has(r.lv) ? [] : [r]), []); return got.length || full.size ? got : Array.from({ length: n }, (_, i) => ({ lv: from + 1 + i, k: 'lv', n: 'Level up' })); }
  const ICON = { cash: 'cash', flight: 'flights', shirt: 'shirt', title: 'title', pack: 'star', cel: 'star', item: 'star', job: 'star', pick: 'star', voucher: 'star', cos: 'star' };
  function tileFb(h) { try { const m = /class="sw" style="background:([^";]+)/.exec(h); return m ? String(h).replace('<span class="ri"', `<span class="ri" style="background:${m[1]}"`) : h; } catch (e) { return h; } }   /* a flat colour behind the picture: a tile is never blank */
  function tileArt(r) { return tileFb(tileArt0(r)); }
  function tileArt0(r) { try { const a = window.TOPS_MO && TOPS_MO.art ? TOPS_MO.art(r) : ''; if (a) return a; } catch (e) {} try { if (C3x() && C3x().rIco) { const h = C3x().rIco(r); if (h) return String(h).replace(/<img /g, '<img onerror="this.style.visibility=\'hidden\'" '); } } catch (e) {} return `<span class="ri"><img src="assets/ui/ic_${ICON[r.k] || 'star'}.webp" alt="" onerror="this.style.visibility='hidden'"></span>`; }
  // the tiles: one per reward the game granted (cash only when it paid), then the stat point(s); a pack/stat tile can act
  function tiles(list, pts) {
    const t = [];
    list = list.map(r => r && r.k === 'cash' ? Object.assign({}, r) : r); { const cs = list.filter(r => r.k === 'cash' && r.v > 0); if (cs.length > 1) { const tot = cs.reduce((a, r) => a + r.v, 0); let first = true; list = list.filter(r => { if (r.k !== 'cash' || !(r.v > 0)) return true; if (first) { first = false; r.v = tot; return true; } return false; }); } }
    list.forEach(r => { if (r.k === 'lv') return; if (r.k === 'cash' && !(r.v > 0)) return;
      const lab = { cash: 'Cash', flight: 'Flights', shirt: 'Shirt', title: 'New title', pack: 'Card pack', cel: 'Celebration', item: 'Unlocked', job: 'House job', pick: 'Card pick', voucher: 'Working bee', cos: 'Level-only' }[r.k] || 'Unlocked';
      t.push({ k: r.k, lab, n: r.k === 'cash' ? money(r.v) : String(r.n || '').replace(/^Title: /, ''), art: r.k === 'cash' && !window.TOPS_MO ? '<span class="ri cash"><b>$</b></span>' : tileArt(r), why: r.why ? String(r.why) : '', big: !!r.big, cash: r.k === 'cash' ? r.v : 0, pack: r.k === 'pack' ? r.v : null }); });
    if (pts > 0) t.push({ k: 'point', lab: 'Stat point', n: window.TOPS_MO ? `${pts} stat point${pts > 1 ? 's' : ''}` : pts > 1 ? `+${pts} to spend` : '+1 to spend', art: (window.TOPS_MO && TOPS_MO.art({ k: 'point' })) || `<span class="ri pt"><b>+${pts}</b></span>` });
    if (window.TOPS_MO) { const pk = t.filter(x => x.k === 'pick'); if (pk.length > 1) { const n = list.filter(r => r.k === 'pick').reduce((a, r) => a + (+r.v || 1), 0); pk[0].n = n + ' card picks'; pk.slice(1).forEach(x => t.splice(t.indexOf(x), 1)); } }   /* several levels at once: one pack of picks, not one tile a level */
    const rank = x => ({ cos: 0, pack: 0, pick: 1, shirt: 1, title: 2, cel: 3, item: 4, job: 5, voucher: 5, flight: 6, cash: 8, point: 9 }[x.k] != null ? { cos: 0, pack: 0, pick: 1, shirt: 1, title: 2, cel: 3, item: 4, job: 5, voucher: 5, flight: 6, cash: 8, point: 9 }[x.k] : 7);
    t.sort((a, b) => rank(a) - rank(b)); if (t.length && t[0].k !== 'cash' && t[0].k !== 'point') t[0].hero = true;   /* the best reward leads, twice the size (ChatGPT P1) */
    { const rest = t.filter(x => !x.hero); if (rest.length % 2) rest[rest.length - 1].wide = true; }   /* an odd one out spans the row, no gap beside it */
    return t;   /* a multi-level run keeps every reward: all tiles show, the grid scrolls if it must (doc 142) */
  }
  /* the chase: the next level that gives you something. In S4 a cash level pays nothing (gainLevels noCash: the Circuit purses are the
     prize money), so a 'Cash bonus' teaser would promise money that never comes (Producer 20:12 #6): skip to the next real reward and say
     how far it is; off S4 a cash level says its amount */
  function teaser(lv) { const a = teaser0(lv); let b = null; try { const x = window.TOPS_LVREW && TOPS_LVREW.chase ? TOPS_LVREW.chase(lv) : null; if (x) b = { lv: x.lv, away: x.away, n: x.n, art: tileArt(x) }; } catch (e) {} return !a ? b : !b ? a : b.lv < a.lv ? b : a; }
  function teaser0(lv) { try { const C = C3x(); for (let L = lv + 1; L <= lv + 12; L++) { const r = C.rewardAt(L); if (!r) continue;
        if (r.k === 'cash') { const amt = (() => { try { return typeof CASHR !== 'undefined' && typeof tierOf === 'function' ? CASHR[tierOf()] : 0; } catch (e) { return 0; } })(); const s4 = !!(window.TOPS_S4FLAG || document.documentElement.classList.contains('s4'));
          if (s4 || !(amt > 0)) continue; return { lv: L, away: L - lv, n: money(amt) + ' cash bonus', art: '<span class="ri cash"><b>$</b></span>' }; }
        return { lv: L, away: L - lv, n: String(r.n || '').replace(/^Title: /, 'Title: '), art: tileArt(Object.assign({ lv: L }, r)) }; } } catch (e) {} return null; }

  /* ---------- confetti v2 (Producer 20:12 #3): a heavy burst that fills the screen: a blast from behind the number and two cannons from
     the bottom corners, slow fall with sway, ~3 s; one canvas, rects only ---------- */
  function confetti(host, n, gold, delay) {
    if (RM()) return; const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.className = 'cf'; cv.width = W * dpr; cv.height = H * dpr; host.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr); const cols = gold ? ['#f3d77a', '#d4af37', '#fff3c4', '#e1262d', '#ffffff'] : ['#e1262d', '#ff6b70', '#f3d77a', '#ffffff', '#d4af37'];
    const mk = (x, y, a0, a1, s0, s1) => { const a = a0 + Math.random() * (a1 - a0), sp = s0 + Math.random() * (s1 - s0), long = Math.random() < .18;
      return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 6.28, vr: (Math.random() - .5) * 12, w: long ? 3 : 6 + Math.random() * 6, h: long ? 18 + Math.random() * 10 : 9 + Math.random() * 8, c: cols[(Math.random() * cols.length) | 0], ph: Math.random() * 6.28, t0: 0 }; };
    const P = [], cy = H * .2;
    for (let i = 0; i < n * .45; i++) P.push(mk(W / 2, cy, 0, Math.PI * 2, 250, 820));                                  // the blast behind the number
    for (let i = 0; i < n * .275; i++) P.push(mk(-6, H + 6, -Math.PI * .47, -Math.PI * .37, 900, 1550));                 // bottom-left cannon
    for (let i = 0; i < n * .275; i++) P.push(mk(W + 6, H + 6, -Math.PI * .63, -Math.PI * .53, 900, 1550));   // steep, up the sides, so the two don't meet in the middle             // bottom-right cannon
    const LIFE = 3.2; let t0 = 0, last = 0;
    const step = t => { if (!t0) t0 = last = t; const el = (t - t0) / 1000 - (delay || 0); if (el > LIFE || !cv.isConnected) { cv.remove(); return; }
      const dt = Math.min(.033, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H); if (el < 0) { requestAnimationFrame(step); return; }
      const fade = el > LIFE - .8 ? Math.max(0, (LIFE - el) / .8) : 1;
      for (const p of P) { p.vy += 620 * dt; p.vx *= .988; p.vy *= .988; p.x += (p.vx + Math.sin(el * 3 + p.ph) * 40) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        if (p.y > H + 40) continue; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = fade; g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.3))); g.restore(); }
      requestAnimationFrame(step); }; requestAnimationFrame(step);
  }

  /* ---------- the moment, v2 (Producer 20:12): the whole screen. Top: light rays behind an oversized number that counts up from the old
     level and slams; middle: you, out in front and big, celebrating; below: a big card per reward (a large picture of the thing), dealt
     face down with a pop, tap one to flip and claim it; the next real reward; one button (Claim all, then Continue). A milestone is its
     own bigger layout: gold takeover, MILESTONE banner, a bigger number, two confetti waves, the crowd. ---------- */
  /* 8 Dec, reward hierarchy (exp-rw-queue): one celebration on screen at a time, and two Majors never back to back. A level card waits while a promotion sheet or another level card is up, then waits a further 3 s after a promotion closes. */
  let _lastMajor = 0;
  const _busy = () => { const pr = document.querySelector('.s5promo'); if (pr && pr.getClientRects().length) { _lastMajor = Date.now(); return true; } return !!document.getElementById('s4Lvl') || (Date.now() - _lastMajor < 3000 && _lastMajor > 0); };
  /* ?rwdir=1 (doc 143 step 2): the reward director replaces _busy / _lastMajor. Same behaviour as v6.25: the card waits for a promotion sheet or another card, then 3 s after it
     REALLY closes. The promotion sheet is watched, not driven: it keeps its own timing and the game's own button. */
  let _rq = null, _rqOn = false, _ph = null, _pw = null, _seq = 0;
  const _promoTick = () => { try { const D = window.TOPS_RWDIR, pr = document.querySelector('.s5promo'), up = !!(pr && pr.getClientRects().length);
    if (up && !_ph) { _ph = D.request({ id: 'promo' + (++_seq), kind: 'promotion' }); } else if (!up && _ph) { _ph.end(); _ph = null; } } catch (e) {} };
  const _promoWatch = () => { _promoTick(); if (_pw) return; _pw = setInterval(_promoTick, 100); };
  function show(from, v, _try) {
    /* loop flag (?bench=1): a non-milestone level leads in with a 2.4 s medium plate (tc/s4mom.js), then this screen runs as normal. _try is only undefined on the first call from check(). */
    if (_try == null && window.TOPS_MOM && TOPS_MOM.lead) { try { if (TOPS_MOM.lead(from, v, () => show(from, v, 1))) return; } catch (e) {} }
    const D = window.TOPS_RWDIR;
    if (D && D.live()) {
      _promoWatch();
      if (!_rq) { _rqOn = false; _rq = D.request({ id: 'lv' + (++_seq), kind: 'milestoneLevel' }); _rq.onStart(() => { _rqOn = true; }); }
      if ((!_rqOn || document.getElementById('s4Lvl')) && (_try || 0) < 120) { setTimeout(() => show(from, v, (_try || 0) + 1), 150); return; }
    } else
    if ((_try || 0) < 40 && _busy()) { setTimeout(() => show(from, v, (_try || 0) + 1), 400); return; } _lastMajor = Date.now();
    const list = ups(v, from.lv).concat((() => { try { return window.TOPS_LVREW && TOPS_LVREW.extras ? TOPS_LVREW.extras(from.lv, v.lv) : []; } catch (e) { return []; } })()), lv = v.lv, n = lv - from.lv, mile = list.some(r => r.lv % 5 === 0) || lv % 5 === 0, pts = (() => { try { return window.TOPS_ST2 && TOPS_ST2() ? n : 0; } catch (e) { return 0; } })();
    const T = tiles(list, pts), nx = teaser(lv); let hero = ''; if (!window.TOPS_MO) try { hero = V.heroShot ? V.heroShot(save.look, save.name || 'You', career().tier | 0, save.flight) || '' : ''; } catch (e) {}
    const p0 = Math.max(0, Math.min(.95, from.xp / (from.need || need(from.lv))));
    const el = document.createElement('div'); el.id = 's4Lvl'; el.className = 'v2' + (mile ? ' mile' : '') + (hero ? ' has-hero' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Level ${lv}`);
    const card = (t, i) => `<button type="button" class="lv-tile k-${t.k}${t.hero ? ' hero' : ''}${t.wide ? ' wide' : ''}" data-i="${i}" data-k="${t.k}"${t.pack ? ` data-pack="${esc(t.pack)}"` : ''} aria-label="${esc(t.lab + ': ' + t.n)}">
        <span class="lv-in"><span class="lv-back"><i class="lv-q">?</i><small>${window.TOPS_MO ? 'Tap to open' : 'Tap to claim'}</small></span><span class="lv-face">${t.art}<span class="lv-tx"><small>${esc(t.lab)}</small><b>${esc(t.n)}</b>${t.why ? `<em class="lv-why">${esc(t.why)}</em>` : ''}</span><i class="lv-ok" aria-hidden="true">Claimed</i></span></span></button>`;
    el.innerHTML = `<div class="bgv"></div><div class="lv-rays" aria-hidden="true"></div>${mile ? '<div class="lv-frame" aria-hidden="true"></div>' : ''}
      <div class="lv-top">
        <div class="lv-bar" aria-hidden="true"><i style="width:${(p0 * 100).toFixed(1)}%"></i></div>
        ${mile ? `<div class="lv-ribbon"><span>Milestone</span></div>` : ''}
        <b class="lv-num">${from.lv}</b>
        <div class="lv-kick"><span>Level up</span>${n > 1 ? `<em>+${n} levels</em>` : ''}</div>
      </div>
      <div class="lv-stage">${hero ? `<img class="lv-hero" src="${hero}" alt="">` : ''}</div>
      <div class="lv-tiles n${T.length}">${T.map(card).join('')}</div>
      ${nx ? `<div class="lv-next"><span class="lv-nk">Next${nx.away > 1 ? ` · in ${nx.away} levels` : ''}<b>Level ${nx.lv}</b></span>${nx.art}<b class="lv-nn">${esc(nx.n)}</b></div>` : ''}
      <button type="button" class="lv-go">${T.length ? (window.TOPS_MO ? (T.length > 1 ? 'Open them' : 'Open it') : 'Claim all') : 'Continue'}</button>`;
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); try { window.TOPS_MO && TOPS_MO.level(el, { lv, mile }); } catch (e) { console.warn('look level', e); }
    const num = el.querySelector('.lv-num'), bar = el.querySelector('.lv-bar i'), go = el.querySelector('.lv-go'), timers = [];
    const at = (ms, f) => timers.push(setTimeout(() => { if (el.isConnected && !el.classList.contains('skip')) f(); }, RM() ? Math.min(ms, 150) : ms));
    LOG('s4_lvup', { from: from.lv, to: lv, mile, tiles: T.map(t => t.k), v: 2 });
    // 1 build-up: the XP bar runs out past full with a riser, the old number sits there
    const BUILD = RM() ? 0 : window.TOPS_MO ? 620 : 900; SFX.rise(BUILD / 1000 || .3);
    if (bar) { bar.style.transition = `width ${BUILD}ms cubic-bezier(.55,0,.9,.4)`; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = '100%'; })); }
    el.style.setProperty('--glow', '0'); at(BUILD * .6, () => el.style.setProperty('--glow', '.5'));
    // 2 the count-up from the old level, a hit-stop, then the slam
    at(BUILD, () => { el.classList.add('full'); const ticks = Math.min(n - 1, 8); let k = 0;
      const tick = () => { if (el.classList.contains('skip')) return; if (k < ticks) { num.textContent = String(from.lv + 1 + k); SFX.tick(k); num.classList.remove('tk'); void num.offsetWidth; num.classList.add('tk'); k++; setTimeout(tick, 140); } else setTimeout(slam, RM() ? 0 : 90); };
      tick(); });
    function slam() { if (el.classList.contains('skip')) return; num.textContent = String(lv); el.classList.add('slam'); el.style.setProperty('--glow', '1'); SFX.slam(); buzz(mile ? [50, 60, 110, 60, 50] : [35, 45, 70]);
      if (!RM()) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), mile ? 620 : 440); }
      if (window.TOPS_MO) TOPS_MO.burst(el, mile); else { confetti(el, mile ? 360 : 200, mile); if (mile) confetti(el, 300, true, .65); }
      if (mile) { SFX.chord(); SFX.crowd(); }
      el.classList.add('burst', 'p' + ((Math.random() * 3) | 0));
      const r0 = window.TOPS_MO ? (mile ? 800 : 520) : mile ? 1100 : 750; T.forEach((t, i) => at(r0 + i * 170, () => deal(i)));
      at(r0 + T.length * 170 + 250, () => el.classList.add('chase')); }
    function deal(i) { const b = el.querySelector(`.lv-tile[data-i="${i}"]`); if (!b || b.classList.contains('in')) return; b.classList.add('in'); SFX.pop(i); buzz(8); }
    // 3 claim: a tap flips a card; Claim all flips the rest one after another
    const claimed = () => el.querySelectorAll('.lv-tile.flip').length;
    function claim(i, quiet) { const b = el.querySelector(`.lv-tile[data-i="${i}"]`); if (!b || b.classList.contains('flip')) return; b.classList.add('in', 'flip'); const t = T[i];
      if (!quiet) { if (t && t.hero) { SFX.reveal(); buzz([18, 30, 18]); } else { SFX.pop(i + 2); buzz(12); } }
      if (t && t.cash) { const nb = b.querySelector('.lv-tx b'); if (!quiet) SFX.cash(); const s0 = performance.now(), d = quiet ? 0 : t.cash >= 500 ? 450 : 260; const cnt = now => { const kk = d ? Math.max(0, Math.min(1, (now - s0) / d)) : 1; nb.textContent = money(t.cash * kk); if (kk < 1 && b.isConnected) requestAnimationFrame(cnt); }; requestAnimationFrame(cnt); }
      if (claimed() >= T.length) { go.textContent = 'Continue'; el.classList.add('all'); } }
    /* the button changes at the first tap: it said 'Claim all' over tiles already marked Claimed for up to 5 s on a big run */
    const claimAll = () => { go.textContent = 'Continue'; const left = T.map((_, i) => i).filter(i => !el.querySelector(`.lv-tile[data-i="${i}"]`).classList.contains('flip')); left.forEach((i, j) => setTimeout(() => claim(i, j > 4), RM() ? 0 : j * Math.min(160, 900 / left.length))); };
    // tap before the cards are dealt: jump to the end (dealt, face down, ready to claim)
    const end = () => { if (el.classList.contains('skip')) return; el.classList.add('skip', 'full', 'slam', 'burst', 'chase'); timers.forEach(clearTimeout); num.textContent = String(lv); if (bar) { bar.style.transition = 'none'; bar.style.width = '100%'; } el.style.setProperty('--glow', '1'); el.querySelectorAll('.lv-tile').forEach(b => b.classList.add('in')); LOG('s4_lvup_skip', {}); };
    const close = why => { timers.forEach(clearTimeout); try { if (_rq) { _rq.end(why === 'skip'); _rq = null; _rqOn = false; } } catch (e) {} el.classList.add('out'); setTimeout(() => el.remove(), 260); LOG('s4_lvup_close', { why, claimed: claimed() }); };
    el.addEventListener('click', ev => { ev.stopPropagation(); const tl = ev.target.closest('.lv-tile'), g2 = ev.target.closest('.lv-go');
      if (!el.classList.contains('chase')) { end(); return; }
      if (g2) { if (claimed() < T.length) claimAll(); else close('continue'); return; }
      if (tl) { const i = +tl.dataset.i; if (!tl.classList.contains('flip')) return claim(i);
        if (tl.dataset.pack && window.TC_API && typeof TC_API.openPack === 'function') { close('pack'); try { TC_API.openPack(tl.dataset.pack); } catch (e) {} } return; }
      if (claimed() >= T.length) close('tap'); }, true);
    M.shown = { el, end, close, claimAll };
    return el;
  }
  // when the result screen shows (after Big Stage lets it), and this match levelled you up
  function check() { try { const app = document.getElementById('rbApp'); if (!app || !app.classList.contains('rb-resmode') || app.hidden || document.documentElement.classList.contains('bs-hold')) { try { window.TOPS_FEEL && TOPS_FEEL.wonHold(0); } catch (e) {} return; }
      const wh = window.TOPS_FEEL && TOPS_FEEL.wonHold(1);   /* look 30feel: WON stands on its own for 2.5 s first */
      if (!M.start || M.shown || document.getElementById('s4Lvl')) return;
      /* money first, then the level (TOPS_S4CASH counts the prize into the bank; it fires s4cash:done) */
      if (window.TOPS_S4CASH) { try { TOPS_S4CASH.check(); } catch (e) {} if (TOPS_S4CASH.active()) return; }
      if (wh) return;
      if (window.TOPS_S4BEST) { try { TOPS_S4BEST.check(); } catch (e) {} if (TOPS_S4BEST.active()) return; }   /* then NEW BEST, then the level */
      if (window.TOPS_S4RIVAL) { try { TOPS_S4RIVAL.check(); } catch (e) {} if (TOPS_S4RIVAL.active()) return; }   /* then RIVAL BEATEN */
      const v = V3(); if (!v || !(v.lv > M.start.lv)) return; M.shown = { pending: true }; show(M.start, v); } catch (e) { console.warn('s4 lvup', e); } }
  const watch = () => { const app = document.getElementById('rbApp'); if (!app) return setTimeout(watch, 500); new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['class', 'hidden'] });
    new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); };
  watch(); window.addEventListener('s4cash:done', () => setTimeout(check, 0)); window.addEventListener('feel:won', () => setTimeout(check, 0)); window.addEventListener('s4best:done', () => setTimeout(check, 0)); window.addEventListener('s4rival:done', () => setTimeout(check, 0));
  window.TOPS_S4LVUP = { show: (from, v) => show(from, v || V3(), 0), check, M, tiles, teaser };
})();
