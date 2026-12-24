// The virtual clock of the feel rig and tests/look-feel.js: every timer, rAF, performance.now, Date.now and CSS animation on one clock the script steps.
/* the clock: real until VC.stop(), then only VC.step(ms) moves it. VC.draw=false skips GL draws (fast forward) */
const CLOCK = () => {
  const pn = performance.now.bind(performance), dn = Date.now.bind(Date), st = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window); let on = false, t = 0, d0 = 0, id = 1000; const Q = new Map(), R = new Map();
  let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const now = () => on ? t : pn(); performance.now = now; Date.now = () => on ? d0 + t : dn();
  window.setTimeout = (f, ms, ...a) => { const i = ++id; Q.set(i, { f, a, at: now() + Math.max(0, +ms || 0) }); return i; }; window.setInterval = (f, ms, ...a) => { const i = ++id; const ev = Math.max(4, +ms || 0); Q.set(i, { f, a, at: now() + ev, ev }); return i; };
  window.clearTimeout = window.clearInterval = i => { Q.delete(i); }; window.requestAnimationFrame = f => { const i = ++id; R.set(i, f); return i; }; window.cancelAnimationFrame = i => { R.delete(i); };
  const call = (f, a) => { try { typeof f === 'function' ? f(...a) : (0, eval)(f); } catch (e) { window.dispatchEvent(new ErrorEvent('error', { message: 'rig: ' + e.message, error: e })); console.error('rigerr ' + (e.stack || e)); } };
  const due = lim => { for (let g = 0; g < 5000; g++) { let b = null, bi = 0; for (const [i, q] of Q) if (q.at <= lim && (!b || q.at < b.at)) { b = q; bi = i; } if (!b) return; if (g === 4999) console.error('rigerr runaway timer ' + String(b.f).slice(0, 200)); if (on && b.at > t) t = b.at; if (b.ev) b.at = Math.max(b.at + b.ev, now() - 50); else Q.delete(bi); call(b.f, b.a); } };
  const frame = () => { const l = [...R]; R.clear(); const n = now(); l.forEach(([, f]) => call(f, [n])); };
  const pump = () => { if (!on) due(pn()); st(pump, 4); }; pump(); const rl = () => { if (!on) frame(); raf(rl); }; raf(rl);
  const AN = new Map(); const anim = ms => { let l = []; try { l = document.getAnimations(); } catch (e) {} l.forEach(a => { try { let c = AN.get(a); if (c == null) { a.pause(); c = +a.currentTime || 0; } c += ms; AN.set(a, c); const e = a.effect && a.effect.getComputedTiming().endTime; if (e != null && isFinite(e) && c >= e) { AN.delete(a); a.finish(); } else a.currentTime = c; } catch (e) {} }); };
  const VC = window.VC = { draw: true, stop() { t = pn(); d0 = dn() - t; on = true; Math.random = rnd; }, now, seed(n) { seed = n; }, step(ms) { let left = ms; while (left > 0.01) { const d = Math.min(1000 / 60, left); left -= d; const to = t + d; due(to); t = to; anim(d); frame(); } } };
  for (const K of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (K) for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = K.prototype[m]; if (o) K.prototype[m] = function () { return VC.draw ? o.apply(this, arguments) : undefined; }; }
};
module.exports = CLOCK;
