/* S4 HOUSE PAYOFF (Experience, behind ?s4=1). Dopamine map #4 (Producer 20:41): spending your winnings on the house should feel like it.
   Every successful buy or fix (inside repairs, outside repairs, the Bee voucher, item buys, renovating) plays over the room view you're
   looking at: a gold shine wipes across the whole room, a sparkle, the badge pops (FIXED · FLOOR / BOUGHT · RUG / RENOVATED), the price
   floats off (−$250), a ka-ching and a buzz. The house's own work (the damage fade, the Done up stamp, the renovation reveal) is untouched:
   this sits on top. 'Done up' (the last job) gets the gold version and a chord. Never over another celebration (the level-up, the prize
   coins). Hooked on Career's own calls (TOPS_HOME.repair / useVoucher / buyCosmetic / renovate): it only reacts to what the game did,
   never changes it. Reduced motion: the badge and the sound, no wipe. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const au = () => { try { return typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; } catch (e) { return null; } };
  function osc(type, f0, f1, dur, gain, delay) { const c = au(); if (!c) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.02, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
  const SFX = {
    swish: () => { osc('sawtooth', 300, 2400, .32, .025); osc('triangle', 600, 3200, .3, .03); },
    pop: () => { osc('sine', 520, 980, .09, .14, .3); osc('triangle', 1400, 1800, .07, .05, .32); },
    kaching: d => { osc('square', 1568, 1568, .09, .05, d); osc('square', 2093, 2093, .3, .06, d + .08); osc('triangle', 3136, 3300, .35, .05, d + .08); osc('sine', 110, 60, .18, .25, d); },
    chord: d => [523, 659, 784, 1046].forEach((f, i) => osc('triangle', f, f, .7, .07, d + i * .05)),
  };
  const buzz = p => { try { if (typeof save !== 'undefined' && save && save.haptics === false) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const busy = () => !!(document.getElementById('s4Lvl') || document.querySelector('.s4c-layer') || document.documentElement.classList.contains('bs-hold'));
  const room = () => [...document.querySelectorAll('#rbApp .s4hh-room')].find(r => r.offsetParent !== null && r.getBoundingClientRect().height > 40) || null;
  const AREA = { walls: 'Walls', floor: 'Floor', ceiling: 'Ceiling', window: 'Window', power: 'Lights', clutter: 'Cleared', roof: 'Roof', fence: 'Fence', path: 'Path', lawn: 'Lawn', yard: 'Yard', facade: 'Front' };
  const itemName = id => { try { const B = window.TOPS_HOMEITEMS && TOPS_HOMEITEMS.BY; return (B && B[id] && (B[id].name || B[id].n)) || ''; } catch (e) { return ''; } };

  let last = 0;
  function play(kind, what, price, gold) {
    const now = Date.now(); if (now - last < 250) return; last = now;   // Fix + buy is one charge: one moment
    if (busy()) { LOG('s4hw_skip', { kind, why: 'busy' }); return; }
    /* ChatGPT 8.7 P1: three sizes by what it means to you (the spend against what you had), not the same show for $10 and $3,000 */
    let bankWas = 0; try { bankWas = (career().bank || 0) + (price || 0); } catch (e) {}
    const small = !gold && (!price || price < Math.max(40, bankWas * .08));
    const r = room(); if (small) { osc('triangle', 1760, 2093, .12, .06, RM() ? 0 : .3); buzz(10); } else { SFX.kaching(RM() ? 0 : .34); buzz(gold ? [18, 40, 26, 40, 40] : [12, 36, 18]); } if (gold) SFX.chord(.5);
    LOG('s4hw', { kind, gold: !!gold, price: price || 0 });
    // the header bank shows what you have now, with a tick (the money left it)
    try { const bk = document.getElementById('rbBank'); if (bk && price) { bk.textContent = money(career().bank); bk.classList.remove('s4w-paid'); void bk.offsetWidth; bk.classList.add('s4w-paid'); } } catch (e) {}
    if (!r) return;
    const old = r.querySelector('.s4w'); if (old) old.remove();
    const d = document.createElement('div'); d.className = 's4w' + (gold ? ' gold' : small ? ' sm' : '') + (RM() ? ' still' : ''); d.setAttribute('aria-hidden', 'true');
    const sp = Array.from({ length: small ? 4 : gold ? 14 : 10 }, (_, i) => `<i class="sp" style="left:${(8 + Math.random() * 84).toFixed(0)}%;top:${(10 + Math.random() * 76).toFixed(0)}%;animation-delay:${(.18 + i * .05).toFixed(2)}s"></i>`).join('');
    d.innerHTML = `<i class="fl"></i><i class="sh"></i>${sp}<b class="bd"><small>${esc(kind)}</small>${esc(what)}</b>${price ? `<em class="pr">−${money(price)}</em>` : ''}`;
    r.appendChild(d); if (!RM()) SFX.swish(); setTimeout(() => SFX.pop(), 0);
    const st = document.createElement('span'); st.className = 's4w-sr'; st.setAttribute('role', 'status'); st.textContent = `${kind} ${what}`; d.appendChild(st);
    /* Customise value (7 Dec): hold 0.5 s for a small item, 1.2 s for a premium one, 2.5 s for a room style, a set or a renovation; a tap anywhere on the room skips it */
    const hold = gold ? 2500 : small ? 500 : 1200; let gone = false;
    const fin = () => { if (gone) return; gone = true; d.classList.add('out'); setTimeout(() => d.remove(), 350); };
    d.addEventListener('click', e => { e.stopPropagation(); if (!gone) LOG('s4hw_skip', { kind, why: 'tap' }); fin(); }); setTimeout(fin, hold);
  }
  // Career's own calls: react to what they did, return exactly what they returned
  function hook() { const H = window.TOPS_HOME; if (!H || H.__s4hw) return !!(H && H.__s4hw); H.__s4hw = 1;
    const wrap = (k, f) => { if (typeof H[k] !== 'function') return; const o = H[k]; H[k] = function () { const res = o.apply(this, arguments); try { if (res && res.ok && !res.already) setTimeout(() => f(res, arguments), 30); } catch (e) {} return res; }; };
    const jobName = (c, id, area) => { try { const j = (H.repairs(c) || []).find(x => x.id === id); if (j && j.n) return j.n; } catch (e) {} return AREA[area] || 'Done'; };
    wrap('repair', (r, a) => play(r.doneUp ? 'Done up' : 'Fixed', jobName(a[0], r.job || a[1], r.area), r.charged, r.doneUp));
    wrap('useVoucher', (r, a) => play(r.doneUp ? 'Done up' : 'Fixed', jobName(a[0], r.job || a[1], r.area), 0, r.doneUp));
    wrap('buyCosmetic', (r, a) => r.charged > 0 && !(r.shelf && r.shelf.gained > 0 && window.TOPS_CAB && TOPS_CAB.on(TOPS_CAB.HOME)) /* a shelf upgrade in the Penthouse has its own reveal (tc/s4homecz.js TOPS_CAB): no second poster over the dartboard */ && play('Installed', itemName(r.equipped || a[1]) || 'New', r.charged, /^st_/.test(String(r.equipped || a[1] || ''))));
    wrap('buyBundleCosmetic', (r, a) => { let nm = ''; try { const b = (window.TOPS_HOMEITEMS.BUNDLES || []).find(x => x.id === a[1]); nm = b && (b.name || b.n); } catch (e) {} play('Installed', nm || 'New set', r.charged || r.price || 0, true); });   // a set: the big one
    wrap('renovate', r => setTimeout(() => play('Renovated', r.home || 'New stage', r.price || 0, true), 2300));   // after the house's own before/after reveal (2.1 s)
    return true; }
  // buyCosmetic is added to TOPS_HOME by the catalogue after it loads: hook once both are there
  let n = 0; const iv = setInterval(() => { const H = window.TOPS_HOME; if ((H && typeof H.buyCosmetic === 'function' && hook()) || ++n > 120) clearInterval(iv); }, 500);
  window.TOPS_S4HOUSEWOW = { play, hook };
})();
