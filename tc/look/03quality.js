/* QUALITY GOVERNOR (look-perf). Keeps the match at 60 frames a second on the phone in hand: effects go first, sharpness last, the throw never.
     TOPS_QUALITY.level            0 = everything on ... 4 = the plainest. Contact shadow, chin shadow, head bobble and a sharp room are never given up: shadow is a size, not a switch, and 1.5 is the floor for scale. The five levels are look-light's five rungs
     TOPS_QUALITY.fx.bloom         true | false    (also grain, particles, parallax); fx.shadow 1 | .5 ; fx.scale = the most the 3D pixel ratio may be
     TOPS_QUALITY.on(fn)           fn(level, fx) now and on every change. Changes happen only between darts.
   Any module may still call renderer.setPixelRatio(x): x is taken as "at most x" and this caps it. ?adapt=0 off, ?adapt=1 forces it on (software drawing is skipped otherwise:
   a test machine has no 60 to hold), ?q=0..4 pins a level. The level is kept for the session, so the fresh page after a match starts where the last one settled. */
(function () {
  if (!window.TOPS_LOOK) return; const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })(); const R = window.TOPS_R; if (!R || typeof V === 'undefined' || !V || typeof V.frame !== 'function') return;
  /* scale: the most pixels per point for the board; pane: the same for the player's picture under it, which is a soft photo and never needs the board's sharpness */
  const FX = [{ bloom: true, grain: true, particles: true, parallax: true, shadow: 1, scale: 3, pane: 3 }, { bloom: false, grain: false, particles: true, parallax: true, shadow: 1, scale: 3, pane: 1.6 }, { bloom: false, grain: false, particles: false, parallax: false, shadow: .5, scale: 2, pane: 1.5 },
    { bloom: false, grain: false, particles: false, parallax: false, shadow: .5, scale: 1.75, pane: 1.5 }, { bloom: false, grain: false, particles: false, parallax: false, shadow: .5, scale: 1.5, pane: 1.5 }], MAX = FX.length - 1;
  const soft = (() => { try { const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software/i.test(String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER))); } catch (e) { return false; } })();
  const pinQ = qs.get('q'), off = qs.get('adapt') === '0' || (soft && qs.get('adapt') !== '1' && pinQ == null); const KEY = 'tops_q';
  /* starts one step down (no glow pass, no grain) and stays there or below: look-all drew half the frames of the live game on the test machine, and no iPhone has measured it yet. START = 0 gives the full picture back */ const START = 1; let st = { l: START, floor: START, lock: 0 }; try { st = Object.assign(st, JSON.parse(sessionStorage.getItem(KEY) || 'null') || { l: !off && window.TOPS_AM && TOPS_AM.tier() === 'low' ? 2 : START }); } catch (e) {} if (off) st = { l: qs.get('adapt') === '0' ? 0 : START, floor: START, lock: 0 }; if (pinQ != null) st.l = Math.max(0, Math.min(MAX, pinQ | 0));
  const fns = [], Q = window.TOPS_QUALITY = { level: st.l, fx: FX[st.l], off, soft, on(f) { fns.push(f); try { f(Q.level, Q.fx); } catch (e) {} }, stats: { avg: 0, slow: 0, n: 0, changes: [] } };
  /* the pixel ratio: what a module asks for, capped by the level */
  const setPR = R.setPixelRatio.bind(R); let asked = R.getPixelRatio(); const eff = () => Math.min(asked, Q.fx.scale); R.setPixelRatio = v => { asked = v; const e = eff(); if (Math.abs(e - R.getPixelRatio()) > .001) setPR(e); };
  const root = document.documentElement; let want = st.l;
  function apply(l, why) { l = Math.max(0, Math.min(MAX, l)); const was = Q.level; Q.level = l; Q.fx = FX[l]; for (let i = 1; i <= MAX; i++) root.classList.toggle('q' + i, l >= i); const e = eff(); if (Math.abs(e - R.getPixelRatio()) > .001) setPR(e); fns.forEach(f => { try { f(l, Q.fx); } catch (x) { console.warn('quality', x); } });
    if (was !== l) { Q.stats.changes.push([Math.round(performance.now()), was, l, why]); try { window.TOPS_LOG && TOPS_LOG.log('quality', { from: was, to: l, why, avg: Q.stats.avg }); } catch (x) {} } st.l = l; try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (x) {} }
  apply(st.l, 'start'); if (off || pinQ != null) return;
  /* 0.8 s at a time: bad when over a third of the frames missed 60 a second. Two bad ones in a row = one step down, so a struggling phone is helped within 2 s; never while he pulls or his dart is on its way */
  let last = 0, n = 0, slow = 0, sum = 0, bad = 0, good = 0, from = 0, test = 0, threw = 0; const clear = () => { n = slow = sum = 0; last = 0; };
  const vf = V.frame; V.frame = function (now, s) {
    const live = s && !s.done; if (live && s.pulling) threw = now; if (!live || document.hidden) clear(); else if (want !== Q.level) { if (!s.pulling && now - threw > 900) { apply(want, test ? 'test' : 'pace'); clear(); } } else { const d = last ? now - last : 0; last = now; if (d > 0 && d < 2000) { n++; sum += d; if (d > 21) slow++; if (sum >= 800 && n >= 3) judge(); }/* a phone at 3 frames a second counts too: frames over 250 ms used to be thrown away, so the slowest phones were never helped */ }
    return vf.apply(this, arguments); };
  let upTo = -1;
  function judge() { const avg = sum / n, share = slow / n; Q.stats.avg = +avg.toFixed(1); Q.stats.slow = +share.toFixed(2); Q.stats.n++; clear();
    if (st.lock) return;   /* the phone itself holds 30 (low power mode): full looks, nothing to win */
    if (share > .33) { good = 0; if (++bad < 2) return; bad = 0; if (Q.level === upTo) st.floor = Q.level + 1;   /* a step up that did not hold is never tried again */
      if (!test) { test = 1; from = avg; } if (Q.level < MAX) { want = Q.level + 1; return; }
      if (avg > from * .92) { st.lock = 1; want = START; } test = 0; return; }   /* at the plainest level and no faster than at the start: the pace is not ours to fix */
    bad = 0; test = 0; if (share < .04 && Q.level > st.floor) { if (++good >= 50) { good = 0; upTo = want = Q.level - 1; } } else good = 0; }
})();
