/* S4 PACK RIP (Experience, behind ?s4=1). Dopamine map #6: the pick screen dealt three cards straight away; the rarity reveals (the room
   going dark, the charge, the fanfare) were already good, but there was no pack. Now the picks arrive SEALED: a TOPS foil pack, crimped
   top, the count, a shimmer and a wobble that says tap me. Tap (anywhere on it) and you rip it: a squeeze, the tear runs across, the top
   flies off, light pours out of the opening with sparkles, and the cards fly out into the game's own deal. Rip sound + haptic. One rip
   per pack screen; the game's own pick flow, rarity reveals and Open later are untouched (Open later stays on top). ~1 s once tapped.
   Reduced motion: no pack, straight to the deal. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const au = () => { try { return typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; } catch (e) { return null; } };
  function osc(type, f0, f1, dur, gain, delay) { const c = au(); if (!c) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.02, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
  // the rip: a burst of filtered noise sweeping up (foil tearing), then a shimmer
  function ripSound(delay) { const c = au(); if (!c) return; try { const t = c.currentTime + (delay || 0), len = Math.floor(c.sampleRate * .34), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .3 ? 1 : .35);
      const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(5200, t + .3);
      const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .33);
      s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + .36); } catch (e) {}
    [1568, 2093, 2637, 3136].forEach((fq, i) => osc('sine', fq, fq * 1.02, .4, .035, (delay || 0) + .28 + i * .05)); }
  const buzz = p => { try { if (typeof save !== 'undefined' && save && save.haptics === false) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  function seal(ov) {
    if (ov.dataset.s4rip || RM()) return; ov.dataset.s4rip = '1';
    const n = (() => { const m = /of\s+(\d+)/.exec((ov.querySelector('.tcpk__count') || {}).textContent || ''); return m ? +m[1] : 1; })();
    ov.classList.add('s4rip-wait');
    const d = document.createElement('div'); d.className = 's4rip'; d.setAttribute('role', 'button'); d.setAttribute('tabindex', '0'); d.setAttribute('aria-label', `Rip open the pack: ${n} card pick${n > 1 ? 's' : ''}`);
    const sp = Array.from({ length: 12 }, (_, i) => `<i class="sp" style="--a:${(i * 30 + Math.random() * 14).toFixed(0)}deg;--r:${(90 + Math.random() * 70).toFixed(0)}px;animation-delay:${(.32 + Math.random() * .2).toFixed(2)}s"></i>`).join('');
    d.innerHTML = `<div class="pk"><div class="top"><i class="crimp"></i></div><div class="body"><i class="sheen"></i><span class="wm">TOPS</span><span class="ln">TOPS cards</span><b class="ct">${n}</b><span class="ln2">pick${n > 1 ? 's' : ''}</span></div>
      <i class="tear"></i><i class="glow"></i>${sp}</div><p class="cta">Tap to rip it open</p>`;
    ov.appendChild(d);
    let gone = false;
    const rip = how => { if (gone) return; gone = true; LOG('s4_rip', { n, how });
      d.classList.add('rip'); ripSound(.1); buzz([8, 24, 8, 24, 34]);
      setTimeout(() => { d.classList.add('out'); ov.classList.remove('s4rip-wait');
        // the game's own deal, played again now the cards are out of the pack
        const cs = [...ov.querySelectorAll('.tcpk__row .tc')]; cs.forEach(c => c.classList.add('is-dealing')); void ov.offsetWidth; requestAnimationFrame(() => cs.forEach(c => c.classList.remove('is-dealing')));
        osc('triangle', 300, 900, .18, .05); }, 620);
      setTimeout(() => d.remove(), 1150); };
    d.addEventListener('click', e => { e.stopPropagation(); rip('tap'); });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rip('key'); } });
    // Open later still works while sealed (it sits above the pack)
    const later = ov.querySelector('.tcpk__later'); if (later) later.addEventListener('click', () => { gone = true; d.remove(); }, { once: true });
  }
  new MutationObserver(ms => { for (const m of ms) for (const nd of m.addedNodes) if (nd.nodeType === 1 && nd.classList && nd.classList.contains('tcpk')) setTimeout(() => seal(nd), 0); })
    .observe(document.body, { childList: true });
  window.TOPS_S4RIP = { seal };
})();
