/* S4 MOMENTS, round 2 (Builder wk-moments, behind ?moments=1 on top of ?s4=1; backlog 12 and 13). Extends tc/s4max.js, does not replace it.
   Flag off (or s4 off, or TOPS_S4MAX missing): this file returns on its first lines and nothing changes.
   1 YOUR 180: s4max's own overlay (routine 850 ms / first-ever 1.6 s) is stretched to 2.0 s, the word 'MAXIMUM' becomes three darts landing in a
     cluster, a gold edge pulse, a screen punch (the board canvas), a three-note synth chime under s4max's own boom. The next visit starts 1.0 s
     later than it does today (LOOK.pause), so the turn changes just as the picture clears.
   2 YOUR MATCH-WINNING DOUBLE: a ring of the board's 20 doubles lights in sequence and locks on the wedge you hit, the double in gold type inside
     it, the finishing darts as chips, a punch and a short fanfare. Cues stay quiet (AU.master has no compressor; a 180 already stacks caller, crowd, thunk and accent), and the payoff never depends on haptics (iPhone Safari has none): the punch and the picture carry it. The result screen waits for it (html.bs-hold, the same gate Big Stage uses,
     so the level-up, cash, best and rival cards wait too) and it never draws over the camera frame (Big Stage's win cut lives there).
   Visual and audio only: scores, saves and throws are untouched; nothing here touches Math.random. */
(function () {
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('moments'); if (q === '1' || q === '0') sessionStorage.setItem('tops_moments', q); return sessionStorage.getItem('tops_moments') === '1'; } catch (e) { return false; } })();
  if (!FLAG || !window.TOPS_S4MAX || typeof achVisit !== 'function') return;
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOGF = (e, d) => { try { window.LOG && LOG(e, d); } catch (x) {} };
  const EXTRA180 = 1000;   /* ms added to the pause before the next visit after your own 180 (the brief's ceiling) */
  const DUR180 = 2000, DURWIN = 2000;
  /* ---- the sound: a short WebAudio chime through the game's own master bus (no asset files); silent while the context is not running ---- */
  function chime(freqs, gain, step, type) {
    try { if (typeof AU === 'undefined' || !AU.ctx || AU.ctx.state === 'suspended') return; const c = AU.ctx;
      freqs.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * step;
        o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .42);
        o.connect(g); g.connect(AU.master || c.destination); o.start(t); o.stop(t + .46); }); } catch (e) {} }
  const punch = (k) => { try { if (still()) return; const sc = document.getElementById('scene'); if (!sc) return; sc.classList.remove('mm-punch', 'mm-punch2'); void sc.offsetWidth; sc.classList.add(k || 'mm-punch'); setTimeout(() => sc.classList.remove('mm-punch', 'mm-punch2'), 420); window.__mmPunches = (window.__mmPunches || 0) + 1; } catch (e) {} };
  const dartSvg = '<svg viewBox="0 0 24 60" aria-hidden="true"><path d="M12 58 L9.4 40 H14.6 Z" fill="#e8eef2"/><rect x="9.2" y="18" width="5.6" height="22" rx="2" fill="#ffd66b"/><path d="M12 18 L3 2 L12 9 L21 2 Z" fill="#e53a2f"/><path d="M12 9 V18" stroke="#8a1a12" stroke-width="1.2"/></svg>';
  /* ---- 1 YOUR 180 ---- */
  function decorate180(el) {
    try { el.classList.add('mm'); el.insertAdjacentHTML('afterbegin', '<i class="mm-vg"></i>');
      const nm = el.querySelector('.mx-nm'); if (nm) nm.insertAdjacentHTML('beforeend', '<span class="mm-ds">' + [0, 1, 2].map(i => `<i style="--r:${(i - 1) * 14}deg;--d:${(.22 + i * .14).toFixed(2)}s">${dartSvg}</i>`).join('') + '</span>');
      setTimeout(() => { punch('mm-punch'); chime([784, 988, 1319], .045, .075); }, 170);
      LOGF('s4_mm_180', { big: el.classList.contains('mx-big') });
    } catch (e) {}
  }
  try { new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { try { if (n.nodeType === 1 && n.classList.contains('s4max') && !n.classList.contains('mx-opp') && !n.classList.contains('s4co') && !n.classList.contains('s4n9') && !n.classList.contains('mm')) { const b = n.querySelector('.mx-nm b'); if (b && /^180$/.test(b.textContent)) decorate180(n); } } catch (e) {} }))).observe(document.body, { childList: true }); } catch (e) {}
  /* the next visit: a pause hook, not a new timer, so the game's own order of events is untouched */
  const mineNow = () => { try { return !!(S && S.p && S.cur === 0 && S.p[0] && !S.p[0].ai && !S.p[0].remote && !S.online && !S.drill); } catch (e) { return false; } };
  if (typeof LOOK !== 'undefined' && LOOK.pause) { const P = LOOK.pause; LOOK.pause = function (kind, gained) { let v = P.apply(this, arguments); try { if (kind === 'visit' && gained === 180 && mineNow()) v += EXTRA180; } catch (e) {} return v; }; }
  /* ---- 2 YOUR MATCH-WINNING DOUBLE ---- */
  const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const pol = (r, a) => [(r * Math.sin(a * Math.PI / 180)).toFixed(2), (-r * Math.cos(a * Math.PI / 180)).toFixed(2)];
  function ringSvg(hitNum, bull) {
    const w = ORDER.map((n, i) => { const a0 = i * 18 - 8.2, a1 = i * 18 + 8.2, o0 = pol(94, a0), o1 = pol(94, a1), i1 = pol(74, a1), i0 = pol(74, a0);
      const hit = !bull && n === hitNum; return `<path class="mm-w${hit ? ' mm-hit' : ''}" style="--i:${i}" d="M${o0} A94 94 0 0 1 ${o1} L${i1} A74 74 0 0 0 ${i0} Z"/>`; }).join('');
    return `<svg class="mm-sv" viewBox="-100 -100 200 200" aria-hidden="true">${w}${bull ? '<circle class="mm-w mm-hit mm-bl" r="14" style="--i:0"/>' : ''}</svg>`;
  }
  let win = null, held = false, TQ = [];
  const need = () => Math.ceil((S.bestOf || 1) / 2);
  function release() { held = false; try { document.documentElement.classList.remove('bs-hold'); } catch (e) {} const q = TQ.splice(0); q.forEach(([f, ctx, a], i) => setTimeout(() => { try { f.apply(ctx, a); } catch (e) {} }, 250 + i * 350)); }
  function endWin(d) { if (win !== d || window.__mmHold) return; d.remove(); win = null; document.body.classList.remove('mm-on'); release(); }
  function drawWin(who, labels, out) {
    try {
      if (win) { win.remove(); win = null; }
      const g = TOPS_S4MAX.geo(), last = String((labels && labels[labels.length - 1]) || ''), bull = /^(BULL|DB|D25|50)$/i.test(last), num = bull ? 0 : (parseInt(last.replace(/^D/i, ''), 10) || 0);
      const dia = Math.max(150, Math.min(g.W * .8, g.area * .94)), d = document.createElement('div'); d.className = 's4mm mm-win'; d.setAttribute('aria-hidden', 'true');
      const chips = (labels || []).slice(0, 3).map((l, i) => `<em style="animation-delay:${(.5 + i * .12).toFixed(2)}s">${esc(l)}</em>`).join('');
      d.innerHTML = `<i class="mm-fl"></i><i class="mm-vg"></i><div class="mm-bd" style="width:${dia}px;height:${dia}px">${ringSvg(num, bull)}<i class="mm-rg"></i><div class="mm-lab"><small>GAME SHOT</small><b>${esc(bull ? 'BULL' : last || 'OUT')}</b><span class="mm-ch">${chips}</span></div></div>`;
      d.style.setProperty('--mm-mid', g.mid + 'px'); d.style.setProperty('--mm-bot', g.bot + 'px');
      document.body.appendChild(d); document.body.classList.add('mm-on'); win = d; held = true; document.documentElement.classList.add('bs-hold');
      /* the double cue game4.js never gets (its accent comes after land returns): two quick pings at the winning dart */
      chime([1175, 1760], .04, .06, 'sine');
      setTimeout(() => { punch('mm-punch2'); chime([523, 659, 784, 1046], .05, .09); try { if (typeof thump === 'function') { thump(58, .26, .55); thump(92, .14, .35, .03); } } catch (e) {} try { if (!still() && navigator.vibrate) navigator.vibrate([40, 60, 40]); } catch (e) {} }, 330);
      setTimeout(() => { chime([1319, 1568, 2093], .035, .08); try { if (typeof V !== 'undefined' && V.lookReact) V.lookReact(1000); window.dispatchEvent(new CustomEvent('tops:s4celebrate', { detail: { kind: 'matchwin', mine: true, big: true } })); } catch (e) {} }, 520);
      const ok = () => endWin(d); d.querySelector('.mm-lab').addEventListener('animationend', ev => { if (ev.target === ev.currentTarget) ok(); }); setTimeout(ok, DURWIN + 500);
      LOGF('s4_mm_win', { out: out | 0, last });
    } catch (e) { held = false; document.documentElement.classList.remove('bs-hold'); }
  }
  /* Big Stage's release() takes html.bs-hold off when its own cut ends; the hold is ours while the moment plays, so it goes back on */
  try { new MutationObserver(() => { if (held && win && win.isConnected && !document.documentElement.classList.contains('bs-hold')) document.documentElement.classList.add('bs-hold'); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
  /* achievement toasts raised while the moment plays wait for it, then come in order (same rule as s4max's) */
  if (typeof achToast === 'function') { const _a = achToast; window.achToast = achToast = function () { if (win && win.isConnected) { TQ.push([_a, this, arguments]); return; } return _a.apply(this, arguments); }; }
  const _av = achVisit;
  window.achVisit = achVisit = function (tc, R, vs0) {
    const r = _av.apply(this, arguments);
    try { if (typeof S !== 'undefined' && S && !S.drill && !S.practice && !S.online && !S.sets && !S.setsTo && R && !R.bust && R.won && tc === 0) { const me = S.p[0];
      /* achVisit runs after the leg was counted, so the match is won when the legs reach the target */
      if (me && !me.ai && !me.remote && (me.legs || 0) >= need()) drawWin(me.disp || me.name, R.labels, vs0); } } catch (e) {}
    return r;
  };
  window.TOPS_MOMENTS = { on: true, dur180: DUR180, durWin: DURWIN, extra180: EXTRA180, win: (labels, out) => drawWin('You', labels || ['T20', 'T20', 'D16'], out || 112), live: () => !!(win && win.isConnected) };
})();
