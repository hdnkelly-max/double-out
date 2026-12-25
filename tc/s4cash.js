/* S4 PRIZE MONEY (Experience, behind ?s4=1). Dopamine map #2 (Producer 19:43, ChatGPT ranked): the prize used to just sit there as
   '+$1,500'. Now it's paid in front of you: on the result screen the prize counts up from $0 while gold coins fly out of it into the
   bank chip in the header, the bank ticks up with every coin that lands (each with its own little clink, rising), and the last one
   lands with a ka-ching, a gold flash on the bank and a short buzz.
     - only a real payout: '+$<n>' with n > 0 (not 'Pending', not 'Banked so far', not a loss)
     - waits for Big Stage's win cut (html.bs-hold), like the level-up
     - the level-up waits for this (TOPS_S4CASH.active(), the 's4cash:done' event), so the two never stack: money first, then the level
     - a tap anywhere skips to the end (and still lets Continue work); reduced motion: the end numbers, one ka-ching, no coins
     - ~1 to 1.8 s by the size of the prize; transforms and opacity only
   Nothing here changes the save: the money was paid by the game before this shows; this only counts it on screen. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const num = t => { const m = /^\s*\+\s*\$\s*([\d,]+)\s*$/.exec(t || ''); return m ? +m[1].replace(/,/g, '') : 0; };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };

  /* the game's own audio context (silent when sound is off) and its haptics setting */
  const au = () => { try { return typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; } catch (e) { return null; } };
  function osc(type, f0, f1, dur, gain, delay) { const c = au(); if (!c) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.02, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
  const SFX = {
    clink: i => { const f = 2200 + Math.min(i, 14) * 70; osc('triangle', f, f * 1.18, .07, .07); osc('sine', f * 2, f * 2.1, .05, .025, .01); },
    kaching: () => { osc('square', 1568, 1568, .09, .05); osc('square', 2093, 2093, .28, .06, .08); osc('triangle', 3136, 3300, .35, .05, .08); osc('sine', 110, 60, .18, .25); },
  };
  const buzz = p => { try { if (typeof save !== 'undefined' && save && save.haptics === false) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  const S = { on: false, end: null };
  const ease = t => 1 - Math.pow(1 - t, 3);

  const bankNow = () => { const e = $id('rbBank'); return e ? Math.max(0, num('+' + (e.textContent || '').trim())) : 0; };
  // the bank to pay into: the header chip when it's on screen; S4's result screen hides the header, so then a bank pill slides in
  // top right, catches the coins, and slides away once paid
  const shown = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  function pill(from) { let p = $id('s4cBank'); if (p) p.remove(); p = document.createElement('div'); p.id = 's4cBank'; p.setAttribute('aria-hidden', 'true');
    p.innerHTML = `<i class="s4c-ic"></i><span><small>Bank</small><b>${money(from)}</b></span>`; document.body.appendChild(p); try{const sc=document.querySelector('#rbApp .s4rs-scr');if(sc)sc.addEventListener('scroll',()=>{p.style.opacity='0'},{once:true,passive:true});}catch(e){} void p.offsetWidth; p.classList.add('in'); return p; }
  function run(cashEl, amt, bankTo) {
    const hdr = $id('rbBank'), usePill = !shown(hdr), pl = usePill && !RM() ? pill(Math.max(0, bankTo - amt)) : null;
    const bankEl = pl ? pl.querySelector('b') : hdr, bump = pl || hdr; const app = $id('rbApp');
    const bankFrom = Math.max(0, bankTo - amt);
    const cell = cashEl.closest('.rbw-cash') || cashEl;
    cashEl.classList.remove('s4c-pend'); const setCash = v => { cashEl.textContent = '+' + money(v); }, setBank = v => { if (bankEl) bankEl.textContent = money(v); if (pl && hdr) hdr.textContent = money(v); };
    S.on = true; document.documentElement.classList.add('s4cash'); cell.classList.add('s4c-cell');
    let done = false, raf = 0, timers = [], layer = null;
    const finish = how => { if (done) return; done = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = [];
      setCash(amt); setBank(bankTo); if (layer) layer.remove();
      cell.classList.remove('s4c-run'); cell.classList.add('s4c-paid');
      if (bump) { bump.classList.remove('s4c-hit'); void bump.offsetWidth; bump.classList.add('s4c-flash'); setTimeout(() => bump.classList.remove('s4c-flash'), 900); }
      if (pl) setTimeout(() => { pl.classList.remove('in'); setTimeout(() => pl.remove(), 400); }, how === 'tap' ? 700 : 1300);
      SFX.kaching(); buzz([14, 50, 22]);
      document.removeEventListener('pointerdown', skip, true);
      LOG('s4cash', { amt, how });
      // a beat for the eye to land on the bank before the level-up (if any) comes in
      setTimeout(() => { S.on = false; S.end = null; document.documentElement.classList.remove('s4cash'); try { window.dispatchEvent(new CustomEvent('s4cash:done', { detail: { amt } })); } catch (e) {} }, RM() ? 150 : 450); };
    const skip = () => finish('tap');
    S.end = finish;
    /* ChatGPT P1: the result screen going (Continue) ends it all at once: no coin, pill or timer carries into the next screen */
    const gone = () => { const a = $id('rbApp'); return !cashEl.isConnected || !a || a.hidden || !a.classList.contains('rb-resmode'); };
    const kill = () => { if (!gone()) return; mo.disconnect(); if (!done) finish('gone'); const p2 = $id('s4cBank'); if (p2) p2.remove(); if (layer) layer.remove(); };
    const mo = new MutationObserver(kill); if (app) mo.observe(app, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true, subtree: true });
    timers.push(setTimeout(() => mo.disconnect(), 6000));
    if (RM() || !bankEl || !app || app.hidden) { finish('still'); return; }
    setCash(0); setBank(bankFrom);
    document.addEventListener('pointerdown', skip, true);
    const dur = Math.round(Math.min(1800, Math.max(1000, 700 + Math.log10(Math.max(10, amt)) * 260)));
    const n = Math.max(4, Math.min(14, Math.round(1 + Math.log10(Math.max(1, amt)) * 3)));   // $5: 4 coins, $100: 7, $1,500: 11, $25k+: 14
    // the coins: from the prize to the bank chip, an arc up and over, staggered across the count
    const a = cell.getBoundingClientRect(), z = (pl ? pl.querySelector('.s4c-ic') : bankEl).getBoundingClientRect();
    layer = document.createElement('div'); layer.className = 's4c-layer'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height * .45, x1 = z.left + z.width / 2, y1 = z.top + z.height / 2;
    let landed = 0; const fly = dur - 520;   // (the pill's slide-in runs during the 350 ms lead and the first coin's flight)
    cell.classList.add('s4c-run');
    for (let i = 0; i < n; i++) { const at = Math.round(i * (fly / Math.max(1, n - 1)));
      timers.push(setTimeout(() => { if (done) return; const c = document.createElement('i'); c.className = 's4c-coin'; layer.appendChild(c);
        const jx = (Math.random() - .5) * 46, lift = 70 + Math.random() * 60, mx = (x0 + x1) / 2 + jx, my = Math.min(y0, y1) - lift, sp = (Math.random() < .5 ? -1 : 1) * (360 + Math.random() * 360);
        const k = c.animate([
          { transform: `translate(${x0 + jx * .4 - 9}px,${y0 - 9}px) scale(.5) rotate(0deg)`, opacity: 0 },
          { transform: `translate(${mx - 9}px,${my - 9}px) scale(1.15) rotate(${sp / 2}deg)`, opacity: 1, offset: .45 },
          { transform: `translate(${x1 - 9}px,${y1 - 9}px) scale(.6) rotate(${sp}deg)`, opacity: .9 }], { duration: 520, easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'forwards' });
        k.onfinish = () => { c.remove(); if (done) return; landed++; SFX.clink(landed); if (landed === 1 || landed % 3 === 0) buzz(6);
          bump.classList.remove('s4c-hit'); void bump.offsetWidth; bump.classList.add('s4c-hit'); };
      }, at)); }
    // the numbers: the prize counts up, the bank follows the coins (it reaches the total as the last coin lands)
    const t0 = performance.now();
    const step = t => { if (done) return; const p = Math.max(0, Math.min(1, (t - t0) / dur)) /* a frame can be stamped before the count began: "+$-6" */, e = ease(p);
      setCash(amt * Math.min(1, e * 1.08)); setBank(bankFrom + amt * Math.max(0, Math.min(1, (p * dur - 520) / Math.max(1, fly)) ));
      if (p >= 1) { finish('end'); return; } raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    timers.push(setTimeout(() => finish('safety'), dur + 1500));
  }

  let seen = null;   // one count per result screen (the prize element itself)
  function check() { try {
    const app = $id('rbApp'); if (!app || app.hidden || !app.classList.contains('rb-resmode') || document.documentElement.classList.contains('bs-hold')) return;
    const c = $id('rbRCash'); if (!c || c === seen || S.on) return;
    const amt = num(c.textContent); seen = c; if (!(amt > 0)) return;
    const to = bankNow();
    // start from nothing straight away (no flash of the full prize before the count), unless reduced motion shows the end at once
    if (!RM()) { c.textContent = '+$–'; c.classList.add('s4c-pend'); setTimeout(() => c.classList.remove('s4c-pend'), 2500);   /* S5 look hides the dash (60moments.css) */ const be = $id('rbBank'); if (be) be.textContent = money(Math.max(0, to - amt)); }   // ChatGPT P1: a dash, not $0, until the count starts
    clearTimeout(pend); pend = setTimeout(() => { pend = 0; if ($id('rbRCash') === c && c.isConnected) run(c, amt, to); else { c.textContent = '+' + money(amt); const be = $id('rbBank'); if (be) be.textContent = money(to); done0(); } }, 350);
  } catch (e) { console.warn('s4 cash', e); } }
  let pend = 0; const done0 = () => { try { window.dispatchEvent(new CustomEvent('s4cash:done', { detail: { amt: 0 } })); } catch (e) {} };
  // the result screen is drawn into #rbMain; dressing (s4set2) rewrites the cell's children, so watch both the app class and its content
  const watch = () => { const app = $id('rbApp'); if (!app) return setTimeout(watch, 500);
    new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true, subtree: true });
    new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); check(); };
  watch();
  window.TOPS_S4CASH = { active: () => S.on || !!pend, skip: () => S.end && S.end('api'), check, _reset: () => { seen = null; } };
})();
