/* TOPS REWARD DIRECTOR (Experience, doc 143 step 1). The one place that decides when a reward surface may start. Behind ?rwdir=1 (and ?s4=1); with the flag off
   this file does nothing and every surface runs exactly as today. It adds NO rules of its own: tier, duration, order, the 3 s gap between Majors, the toast
   cap and dedupe all come from Career's tested model (TOPS_RWTIERS.schedule). It only keeps the list and the clock.
     RWDIR.request({ id, kind, ctx, group }) -> handle     kind = a TOPS_RWTIERS moment id ('visit100', 'm180', 'checkout', 'level', 'promotion' ...)
     handle.onStart(cb)   cb({ tier, durationMs, art, motion, variant, skipAfterMs, beat }) when the surface may draw it (at once if it already may)
     handle.onEvict(cb)   a Micro toast pushed off by a third one: remove it now
     handle.end(skipped)  the surface is really gone: the real end time frees the slot (a skipped Major lets the next start 3 s later)
     handle.cancel()      the screen went away before it started
   Presentation only: nothing here grants, prices or stores anything. Telemetry through TOPS_LOG: rw_request, rw_start, rw_end, rw_evict, rw_drop. */
(function (root) {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search); return q.get('rwdir') === '1'; } catch (e) { return false; } })();
  const T = () => root.TOPS_RWTIERS;
  let clock = null;   /* tests drive time by hand */
  const now = () => clock ? clock() : (root.performance && performance.now) ? performance.now() : Date.now();
  const LOG = (k, d) => { try { root.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  const reduced = () => { try { return !!(root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  let list = [], iv = null, uid = 0;
  const live = () => !!(FLAG && T() && T().forMoment && T().schedule);
  function tick() {
    if (!list.length) { clearInterval(iv); iv = null; return; }
    const t = now();
    const res = T().schedule(list.map((e) => ({ id: e.key, moment: e.moment, at: e.at, endedAt: e.endedAt, group: e.group })));
    list.forEach((e) => {
      const r = res.find((x) => x.moment === e.moment); if (!r) return;
      if (r.dropped) { e.gone = true; LOG('rw_drop', { id: e.id, why: r.why || 'dropped' }); return; }
      e.plan = r;
      if (r.evicted && !e.evicted) { e.evicted = true; LOG('rw_evict', { id: e.id }); try { e.evCb && e.evCb(); } catch (x) {} }
      if (!e.started && !e.evicted && r.startMs != null && r.startMs <= t) { e.started = true; e.startedAt = t; LOG('rw_start', { id: e.id, tier: e.moment.tier, waitMs: Math.round(t - e.at) }); fire(e); }
      if (e.moment.tier === 'micro' && e.started && !e.endedAt && t >= r.endMs) { e.endedAt = t; }
    });
    // forget what is long over (the model only needs recent Majors for the 3 s gap)
    list = list.filter((e) => !e.gone && !(e.endedAt != null && t - e.endedAt > 6000) && !(e.plan && t - e.plan.endMs > 9000));
  }
  function fire(e) { if (!e.cb || e.fired) return; e.fired = true; const m = e.moment; try { e.cb({ tier: m.tier, durationMs: m.durationMs, art: m.art, motion: m.motion, variant: m.variant || null, skipAfterMs: m.skipAfterMs, beat: m.beat, gold: m.gold }); } catch (x) {} }
  function ensureTick() { if (!iv) iv = setInterval(tick, 250); }
  function request(o) {
    const handle = { onStart() { return handle; }, onEvict() { return handle; }, end() {}, cancel() {}, live: false };
    if (!live() || !o || !o.kind) return handle;
    const ctx = Object.assign({}, o.ctx || {}, { reduced: reduced() }), moment = T().forMoment(o.kind, ctx);
    if (!moment) return handle;
    const e = { key: (o.id != null ? String(o.id) : 'rw' + (++uid)), id: o.id != null ? o.id : o.kind, moment, at: now(), group: o.group, started: false };
    if (list.some((x) => x.key === e.key && !x.gone)) { LOG('rw_drop', { id: e.id, why: 'duplicate' }); return handle; }
    list.push(e); LOG('rw_request', { id: e.id, tier: moment.tier });
    handle.live = true;
    handle.onStart = (cb) => { e.cb = cb; if (e.started) fire(e); return handle; };
    handle.onEvict = (cb) => { e.evCb = cb; return handle; };
    handle.end = (skipped) => { if (e.endedAt == null) { e.endedAt = now(); LOG('rw_end', { id: e.id, skipped: !!skipped }); } };
    handle.cancel = () => { e.gone = true; };
    handle.moment = moment;
    tick(); ensureTick();
    return handle;
  }
  const API = { flag: FLAG, live, request, _list: () => list, _tick: tick, _clock: (f) => { clock = f; }, _reset: () => { list = []; } };
  root.TOPS_RWDIR = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
