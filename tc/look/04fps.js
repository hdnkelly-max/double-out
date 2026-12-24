/* SPEED READOUT (look-perf): ?fps=1 shows it and remembers, ?fps=0 takes it away. For reading real numbers off a real phone. It only counts frames; it never touches the drawing.
     line 1  frames a second now, and over this whole match        line 2  share of frames that missed 60, the longest gap, quality step and how often it moved
     line 3  pixels drawn, draw calls, time our own code takes per frame */
(function () {
  if (!window.TOPS_LOOK) return; const K = 'tops_fps'; let on = false; try { const v = new URLSearchParams(location.search).get('fps'); if (v === '1' || v === '0') localStorage.setItem(K, v); on = localStorage.getItem(K) === '1'; } catch (e) { on = /[?&]fps=1/.test(location.search); }
  if (!on || typeof V === 'undefined' || !V || typeof V.frame !== 'function') return; const R = window.TOPS_R, el = document.createElement('div'); el.id = 'lkFps'; el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:99999;padding:6px 9px;border-radius:6px;background:rgba(11,12,14,.82);color:#F4F0E8;font:600 13px/1.35 Barlow,sans-serif;font-variant-numeric:tabular-nums;white-space:pre;pointer-events:none'; document.body.appendChild(el);
  let last = 0, t0 = 0, n = 0, all = 0, ms = 0, slow = 0, gap = 0, js = 0, jn = 0, S0 = null, calls = 0; const f = V.frame;
  V.frame = function (now, s) { const live = s && !s.done; if (s !== S0) { S0 = s; all = ms = slow = gap = 0; last = 0; } if (live && last) { const d = now - last; if (d > 0 && d < 2000) { all++; ms += d; if (d > 21) slow++; if (d > gap) gap = d; } } last = live && !document.hidden ? now : 0; n++;
    const i = R.info, ar = i.autoReset, c0 = window.TOPS_RC ? TOPS_RC.n : 0, a = performance.now(); i.autoReset = false; i.reset(); try { return f.apply(this, arguments); } finally { js += performance.now() - a; jn++; calls = i.render.calls; i.autoReset = ar; void c0; } };
  setInterval(() => { const t = performance.now(), fps = t0 ? n * 1000 / (t - t0) : 0, Q = window.TOPS_QUALITY, g = R.getContext(); t0 = t; n = 0; const live = S0 && !S0.done;
    el.textContent = live ? `${fps.toFixed(0)} fps now   ${all ? (all * 1000 / ms).toFixed(0) : '-'} this match\n${all ? (slow / all * 100).toFixed(0) : 0}% slow   longest ${gap.toFixed(0)} ms   step ${Q ? Q.level : '-'} (${Q ? Q.stats.changes.length : 0} moves)\n${g.drawingBufferWidth}x${g.drawingBufferHeight}   ${calls} draws   ${jn ? (js / jn).toFixed(1) : 0} ms code` : 'Speed readout: start a match'; js = jn = 0; }, 1000);
})();
