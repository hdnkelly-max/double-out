/* S4 PROMOTION POLISH (Experience, behind ?s4=1). Dopamine map #9: moving up a level is a career milestone, and set 5's promotion card
   (s4set5 .s5promo, the game's own #s3Sheet and its See what's on button) arrived already finished. Now it lands like a broadcast:
   a red PROMOTED bar wipes across (the TV sting), the ladder lights up rung by rung to your new level, the headline slams in with gold
   rays behind it and the level crest (LEVEL n OF 7), a gold confetti burst, a brass sting and the crowd, a strong buzz, and the travel
   grant counts up. ~1.8 s, tap skips; the game's button works at any time. A drop down a level stays quiet (no celebration). Reduced
   motion: the end state with the sting. Nothing changes the save. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const au = () => { try { return typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; } catch (e) { return null; } };
  function osc(type, f0, f1, dur, gain, delay) { const c = au(); if (!c) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.03, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
  const SFX = {
    sting: () => { osc('sawtooth', 220, 440, .18, .03); osc('square', 880, 880, .07, .03, .12); osc('square', 1318, 1318, .07, .03, .2); },
    step: i => osc('triangle', 440 * Math.pow(1.122, i), 460 * Math.pow(1.122, i), .08, .07),
    slam: () => { osc('sine', 80, 35, .4, .55); [262, 330, 392, 523].forEach((f, i) => osc('sawtooth', f, f, .7, .04, i * .015)); [523, 659, 784, 1046].forEach((f, i) => osc('triangle', f, f, .8, .06, .12 + i * .06));
      try { typeof sfxCheer === 'function' && sfxCheer(true); } catch (e) {} },
    tick: () => osc('square', 2200, 2400, .04, .02),
  };
  const buzz = p => { try { if (typeof save !== 'undefined' && save && save.haptics === false) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  function confetti(host) { if (RM()) return; const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.className = 's4pm-cf'; cv.width = W * dpr; cv.height = H * dpr; host.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr); const cols = ['#f3d77a', '#d4af37', '#fff3c4', '#e1262d', '#ffffff'];
    const P = Array.from({ length: 220 }, (_, i) => { const L = i % 2, a = L ? -Math.PI * (.36 + Math.random() * .12) : -Math.PI * (.52 + Math.random() * .12), s = 800 + Math.random() * 700;
      return { x: L ? -6 : W + 6, y: H * .62, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: Math.random() * 6, vr: (Math.random() - .5) * 12, w: 5 + Math.random() * 6, h: 8 + Math.random() * 9, c: cols[(Math.random() * cols.length) | 0], ph: Math.random() * 6 }; });
    let t0 = 0, last = 0; const step = t => { if (!t0) t0 = last = t; const el = (t - t0) / 1000; if (el > 2.8 || !cv.isConnected) { cv.remove(); return; } const dt = Math.min(.033, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H);
      const fade = el > 2 ? Math.max(0, (2.8 - el) / .8) : 1; for (const p of P) { p.vy += 640 * dt; p.vx *= .988; p.vy *= .988; p.x += (p.vx + Math.sin(el * 3 + p.ph) * 40) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = fade; g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.3))); g.restore(); }
      requestAnimationFrame(step); }; requestAnimationFrame(step); }

  function polish(d) {
    if (!d || d.dataset.s4pm || !d.classList.contains('s5promo')) return; const low = d.querySelector('.low'), h1 = d.querySelector('h1'), lad = [...d.querySelectorAll('.lad > div')]; if (!low || !h1 || !lad.length) return;
    d.dataset.s4pm = '1'; const kick = (d.querySelector('.tagp') || {}).textContent || '', down = !/promot/i.test(kick);
    if (down) return;   // a drop stays quiet
    const nowI = lad.findIndex(x => x.classList.contains('now')), lvl = nowI + 1;
    d.classList.add('s4pm');
    d.insertAdjacentHTML('beforeend', `<div class="s4pm-bar" aria-hidden="true"><span>Promoted</span><i></i></div>`);
    low.insertAdjacentHTML('afterbegin', `<div class="s4pm-crest" aria-hidden="true"><i class="rays"></i><span><small>Level</small><b>${lvl}</b><small>of 7</small></span></div>`);
    // the ladder: dark, then lit rung by rung up to the new level
    lad.forEach(x => x.classList.add('s4pm-off'));
    const grantB = d.querySelector('.cells .gold b'), gAmt = grantB ? +(grantB.textContent.replace(/[^\d]/g, '')) || 0 : 0;
    const timers = []; let done = false;
    const end = how => { if (done) return; done = true; timers.forEach(clearTimeout); d.classList.add('s4pm-bar-go', 's4pm-slam', 's4pm-end'); lad.forEach(x => x.classList.remove('s4pm-off')); if (grantB && gAmt) grantB.textContent = '+$' + gAmt.toLocaleString('en-NZ'); d.removeEventListener('pointerdown', skip, true); LOG('s4_promo', { lvl, how }); };
    const skip = ev => { if (ev.target.closest && ev.target.closest('#s3Ok')) return; end('tap'); };
    if (RM()) { SFX.slam(); buzz([40, 60, 40]); end('still'); return; }
    d.addEventListener('pointerdown', skip, true);
    if (grantB && gAmt) grantB.textContent = '+$–';   // a dash until it counts (ChatGPT P1 on the prize)
    const at = (ms, f) => timers.push(setTimeout(() => { if (!done && d.isConnected) f(); }, ms));
    at(60, () => { d.classList.add('s4pm-bar-go'); SFX.sting(); buzz(10); });
    lad.slice(0, nowI + 1).forEach((x, i) => at(520 + i * 90, () => { x.classList.remove('s4pm-off'); SFX.step(i); }));
    lad.slice(nowI + 1).forEach(x => at(520, () => x.classList.remove('s4pm-off')));
    const slamAt = 520 + (nowI + 1) * 90 + 120;
    at(slamAt, () => { d.classList.add('s4pm-slam'); SFX.slam(); buzz([45, 50, 90]); confetti(d); });
    if (grantB && gAmt) at(slamAt + 350, () => { const t0 = performance.now(), D = 600; const f = now => { if (done) return; const k = Math.max(0, Math.min(1, (now - t0) / D)); grantB.textContent = '+$' + Math.round(gAmt * (1 - Math.pow(1 - k, 3))).toLocaleString('en-NZ'); if ((k * 10 | 0) % 2) SFX.tick(); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    at(slamAt + 1100, () => end('end'));
  }
  // set 5 shapes the sheet as it's added; dress it right after
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1 && n.id === 's3Sheet') setTimeout(() => { try { polish(n); } catch (e) { console.warn('s4 promo', e); } }, 0); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  window.TOPS_S4PROMO = { polish };
})();
