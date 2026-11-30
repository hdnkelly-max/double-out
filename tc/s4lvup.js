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
  const need = lv => { try { return C3x().lvNeed(lv); } catch (e) { return Math.round(150 + 25 * lv + .6 * lv * lv); } };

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
  function ups(v, from) { const n = v.lv - from; if (n <= 0) return []; const got = (v.unl || []).slice(-n).filter(r => r && r.lv > from); return got.length ? got : Array.from({ length: n }, (_, i) => ({ lv: from + 1 + i, k: 'lv', n: 'Level up' })); }
  const ICON = { cash: 'cash', flight: 'flights', shirt: 'shirt', title: 'title', pack: 'star', cel: 'star', item: 'star', job: 'star' };
  function tileArt(r) { try { if (C3x() && C3x().rIco) { const h = C3x().rIco(r); if (h) return h; } } catch (e) {} return `<span class="ri"><img src="assets/ui/ic_${ICON[r.k] || 'star'}.webp" alt=""></span>`; }
  // the tiles: one per reward the game granted (cash only when it paid), then the stat point(s); a pack/stat tile can act
  function tiles(list, pts) {
    const t = [];
    list.forEach(r => { if (r.k === 'lv') return; if (r.k === 'cash' && !(r.v > 0)) return;
      const lab = { cash: 'Cash', flight: 'Flights', shirt: 'Shirt', title: 'New title', pack: 'Card pack', cel: 'Celebration', item: 'Unlocked', job: 'House job' }[r.k] || 'Unlocked';
      t.push({ k: r.k, lab, n: r.k === 'cash' ? money(r.v) : String(r.n || '').replace(/^Title: /, ''), art: r.k === 'cash' ? '<span class="ri cash"><b>$</b></span>' : tileArt(r), big: !!r.big, cash: r.k === 'cash' ? r.v : 0, pack: r.k === 'pack' ? r.v : null }); });
    if (pts > 0) t.push({ k: 'point', lab: 'Stat point', n: pts > 1 ? `+${pts} to spend` : '+1 to spend', art: `<span class="ri pt"><b>+${pts}</b></span>` });
    const rank = x => ({ pack: 0, shirt: 1, title: 2, cel: 3, item: 4, job: 5, flight: 6, cash: 8, point: 9 }[x.k] != null ? { pack: 0, shirt: 1, title: 2, cel: 3, item: 4, job: 5, flight: 6, cash: 8, point: 9 }[x.k] : 7);
    t.sort((a, b) => rank(a) - rank(b)); if (t.length && t[0].k !== 'cash' && t[0].k !== 'point') t[0].hero = true;   /* the best reward leads, twice the size (ChatGPT P1) */
    { const rest = t.slice(0, 4).filter(x => !x.hero); if (rest.length % 2) rest[rest.length - 1].wide = true; }   /* an odd one out spans the row, no gap beside it */
    return t.slice(0, 4);
  }
  function teaser(lv) { try { const r = C3x().rewardAt(lv + 1); if (!r) return null; const nm = r.k === 'cash' ? 'Cash bonus' : String(r.n || '').replace(/^Title: /, 'Title: '); return { lv: lv + 1, n: nm, art: r.k === 'cash' ? '<span class="ri cash"><b>$</b></span>' : tileArt(Object.assign({ lv: lv + 1 }, r)) }; } catch (e) { return null; } }

  /* ---------- confetti: one canvas, ~1.2 s, then gone ---------- */
  function confetti(host, n, gold) {
    if (RM()) return; const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.className = 'cf'; cv.width = W * dpr; cv.height = H * dpr; host.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr); const cx = W / 2, cy = H * .34, cols = gold ? ['#f3d77a', '#d4af37', '#fff3c4', '#e1262d'] : ['#e1262d', '#ff6b70', '#f3d77a', '#ffffff'];
    const P = Array.from({ length: n }, () => { const a = Math.random() * Math.PI * 2, s = 260 + Math.random() * 520; return { x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 260, r: Math.random() * 6.28, vr: (Math.random() - .5) * 14, w: 5 + Math.random() * 6, h: 8 + Math.random() * 8, c: cols[(Math.random() * cols.length) | 0] }; });
    let t0 = 0; const step = t => { if (!t0) t0 = t; const el = (t - t0) / 1000; if (el > 1.4 || !cv.isConnected) { cv.remove(); return; } const dt = 1 / 60; g.clearRect(0, 0, W, H);
      P.forEach(p => { p.vy += 900 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - el / 1.4); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7))); g.restore(); });
      requestAnimationFrame(step); }; requestAnimationFrame(step);
  }

  /* ---------- the ring ---------- */
  const R = 86, CIRC = 2 * Math.PI * R;
  const ringSvg = () => `<svg class="ring" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${R}" class="bg"/><circle cx="100" cy="100" r="${R}" class="fg" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${CIRC.toFixed(1)}"/></svg>`;
  function fillRing(el, from, dur, done) { const fg = el.querySelector('.ring .fg'); if (!fg) return done(); if (RM() || dur <= 0) { fg.style.strokeDashoffset = '0'; return done(); }
    let t0 = 0; const step = t => { if (!t0) t0 = t; const k = Math.min(1, (t - t0) / dur), e = k * k * k; /* accelerating */ const p = from + (1.06 - from) * e; fg.style.strokeDashoffset = String(CIRC * (1 - Math.min(1, p))); el.style.setProperty('--glow', String(Math.min(1, p)));
      if (k < 1 && el.isConnected && !el.classList.contains('skip')) requestAnimationFrame(step); else { fg.style.strokeDashoffset = '0'; done(); } }; requestAnimationFrame(step); }

  /* ---------- the moment ---------- */
  function show(from, v) {
    const list = ups(v, from.lv), lv = v.lv, n = lv - from.lv, mile = list.some(r => r.lv % 5 === 0) || lv % 5 === 0, pts = (() => { try { return window.TOPS_ST2 && TOPS_ST2() ? n : 0; } catch (e) { return 0; } })();
    const T = tiles(list, pts), nx = teaser(lv); let hero = ''; try { hero = V.heroShot ? V.heroShot(save.look, save.name || 'You', career().tier | 0, save.flight) || '' : ''; } catch (e) {}
    const el = document.createElement('div'); el.id = 's4Lvl'; el.className = mile ? 'mile' : ''; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Level ${lv}`);
    el.innerHTML = `<div class="bgv"></div><div class="lv-stage">
        ${hero ? `<img class="lv-hero" src="${hero}" alt="">` : ''}
        <div class="lv-badge">${ringSvg()}<b class="lv-num">${from.lv}</b></div>
        <div class="lv-kick">${mile ? '<span class="lv-ms">Milestone</span>' : ''}<span>Level up</span></div>
      </div>
      <div class="lv-tiles">${T.map((t, i) => `<button type="button" class="lv-tile k-${t.k}${t.big ? ' big' : ''}${t.hero ? ' hero' : ''}${t.wide ? ' wide' : ''}" data-i="${i}" data-k="${t.k}"${t.pack ? ` data-pack="${esc(t.pack)}"` : ''}><span class="lv-face">${t.art}<span class="lv-tx"><small>${esc(t.lab)}</small><b>${esc(t.n)}</b></span></span></button>`).join('')}</div>
      ${nx ? `<div class="lv-next"><span class="lv-nk">Next · level ${nx.lv}</span>${nx.art}<b>${esc(nx.n)}</b></div>` : ''}
      <button type="button" class="lv-go">Continue</button>`;
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    const num = el.querySelector('.lv-num'), timers = []; const at = (ms, f) => timers.push(setTimeout(() => { if (el.isConnected && !el.classList.contains('skip')) f(); }, RM() ? Math.min(ms, 200) : ms));
    LOG('s4_lvup', { from: from.lv, to: lv, mile, tiles: T.map(t => t.k) });
    // 1 build-up
    const p0 = Math.max(0, Math.min(.95, from.xp / (from.need || need(from.lv)))), BUILD = RM() ? 0 : 800;
    SFX.rise(BUILD / 1000 || .3); fillRing(el, p0, BUILD, () => {
      if (el.classList.contains('skip')) return;
      // 2 hit-stop, then the slam (several levels: tick through them first)
      const ticks = Math.min(n - 1, 6); let k = 0; const tick = () => { if (k < ticks) { num.textContent = String(from.lv + 1 + k); SFX.tick(k); num.classList.remove('tk'); void num.offsetWidth; num.classList.add('tk'); k++; setTimeout(tick, 160); } else slam(); };
      setTimeout(tick, RM() ? 0 : 70);   /* the hit-stop: the riser cuts to silence, a beat of nothing */
    });
    function slam() { if (el.classList.contains('skip')) return; num.textContent = String(lv); el.classList.add('slam'); SFX.slam(); buzz(mile ? [40, 50, 90] : [30, 40, 60]);
      if (!RM()) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 420); }
      confetti(el, mile ? 200 : 110, mile); el.classList.add('burst', 'p' + ((Math.random() * 3) | 0)); if (mile) { SFX.chord(); SFX.crowd(); }   /* slam, bass and burst on the same frame */
      const r0 = mile ? 1000 : 700; T.forEach((t, i) => at(r0 + i * 300, () => flip(i)));
      at(r0 + T.length * 300 + 200, () => el.classList.add('chase')); }
    function flip(i) { const b = el.querySelector(`.lv-tile[data-i="${i}"]`); if (!b || b.classList.contains('in')) return; b.classList.add('in'); if (T[i] && T[i].hero) { SFX.reveal(); buzz(20); } else SFX.pop(0);
      const t = T[i]; if (t && t.cash) { const nb = b.querySelector('b'); SFX.cash(); const s = performance.now(), d = t.cash >= 500 ? 450 : 250; const cnt = now => { const kk = Math.min(1, (now - s) / d); nb.textContent = money(t.cash * kk); if (kk < 1 && b.isConnected) requestAnimationFrame(cnt); }; requestAnimationFrame(cnt); } }
    // tap: the first one jumps to the end, then a tap (or Continue) closes; a tile acts when it can
    const end = () => { if (el.classList.contains('skip')) return; el.classList.add('skip', 'slam', 'burst', 'chase'); num.textContent = String(lv); const fg = el.querySelector('.ring .fg'); if (fg) fg.style.strokeDashoffset = '0'; el.querySelectorAll('.lv-tile').forEach(b => b.classList.add('in')); el.querySelectorAll('.lv-tile.k-cash b').forEach((b, i) => { const t = T.filter(x => x.k === 'cash')[i]; if (t) b.textContent = money(t.cash); }); LOG('s4_lvup_skip', {}); };
    const close = why => { timers.forEach(clearTimeout); el.classList.add('out'); setTimeout(() => el.remove(), 260); LOG('s4_lvup_close', { why }); };
    el.addEventListener('click', ev => { ev.stopPropagation(); const tl = ev.target.closest('.lv-tile'), go = ev.target.closest('.lv-go');
      if (go) return close('continue');
      if (!el.classList.contains('chase')) return end();
      if (tl && tl.dataset.pack && window.TC_API && typeof TC_API.openPack === 'function') { close('pack'); try { TC_API.openPack(tl.dataset.pack); } catch (e) {} return; }
      if (!tl) close('tap'); }, true);
    M.shown = { el, end, close };
    return el;
  }
  // when the result screen shows (after Big Stage lets it), and this match levelled you up
  function check() { try { const app = document.getElementById('rbApp'); if (!app || !app.classList.contains('rb-resmode') || app.hidden || document.documentElement.classList.contains('bs-hold')) return;
      if (!M.start || M.shown || document.getElementById('s4Lvl')) return;
      /* money first, then the level (TOPS_S4CASH counts the prize into the bank; it fires s4cash:done) */
      if (window.TOPS_S4CASH) { try { TOPS_S4CASH.check(); } catch (e) {} if (TOPS_S4CASH.active()) return; }
      if (window.TOPS_S4BEST) { try { TOPS_S4BEST.check(); } catch (e) {} if (TOPS_S4BEST.active()) return; }   /* then NEW BEST, then the level */
      const v = V3(); if (!v || !(v.lv > M.start.lv)) return; M.shown = { pending: true }; show(M.start, v); } catch (e) { console.warn('s4 lvup', e); } }
  const watch = () => { const app = document.getElementById('rbApp'); if (!app) return setTimeout(watch, 500); new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['class', 'hidden'] });
    new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); };
  watch(); window.addEventListener('s4cash:done', () => setTimeout(check, 0)); window.addEventListener('s4best:done', () => setTimeout(check, 0));
  window.TOPS_S4LVUP = { show: (from, v) => show(from, v || V3()), check, M, tiles, teaser };
})();
