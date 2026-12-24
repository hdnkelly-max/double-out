/* S5 LOOK: THE MATCH SHOT (24 Dec, look-light with look-anim; values in docs/look/THROW-SHOT.md, rules from the art direction).
   A TV throw camera: square to the line from player to board (board side = screen left), level, 65 mm, the same for player, opponent and online mate, sized to each body.
   Presentation only. It reads the state and the figure, never writes to either. While a throw is being timed or is in the air the camera does not move at all.
   TOPS_SHOT.cam(faceCam, figure, o) is called by game4.js straight after its own framing (o: aspect, hid = share of the pane under the dock, locked, dt, key = who is standing there).
   TOPS_SHOT.react(ms) cuts to a three-quarter close-up for ms (800 to 1500) and back; a pull ends it at once. */
(function () {
  if (!window.TOPS_LOOK) return;
  const T = window.THREE, CX = window.TOPS_LKCTX; if (!T || !CX) return;
  const C = { fov: 20.9, square: 7, headX: .60, air: .08, thigh: .13, reach: .98, react: { az: 47, frame: .80, headX: .56 } };   /* degrees, shares of the frame, metres on a 1.78 m figure */
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, _h = new T.Vector3(), _p = new T.Vector3(), _bx = new T.Box3();
  const s = { fig: null, key: null, hx: 0, hy: 0, hz: 0, m: 0, ph: 0, F: 1.5, rx: null, zoom: 1, cut: false };
  function measure(f) { const u = f.userData, B = u.B; f.updateMatrixWorld(true); _bx.setFromObject(f); const base = f.position.y; _h.setFromMatrixPosition(B.Head.matrixWorld); const H = Math.max(1.3, Math.min(2.1, _bx.max.y - base)); let hip = .55 * H / 1.78; if (B.Hips) { _p.setFromMatrixPosition(B.Hips.matrixWorld); hip = _p.y - base; }
    /* the bind-pose box gives the hair line; the head bone gives where the head is now: their gap is kept, so a raised arm or a lean never changes the size of the shot */
    return { H, k: H / 1.78, hip, off: Math.max(.2, Math.min(.75, H - (_h.y - base))), base }; }
  function matchDart() { try { const S = CX.S(); if (!S || S.done || S.practice || S.bull) return false; const p = S.p[S.cur], need = Math.ceil(S.bestOf / 2), n = p.score; return p.legs === need - 1 && ((n <= 40 && n > 1 && n % 2 === 0) || n === 50); } catch (e) { return false; } }
  function cam(c, f, o) { const u = f && f.userData, B = u && u.B; if (!B || !B.Head) return false;
    B.Head.updateWorldMatrix(true, false); _h.setFromMatrixPosition(B.Head.matrixWorld);
    if (s.fig !== f || s.key !== o.key || !u._sh) { s.fig = f; s.key = o.key; u._sh = measure(f); s.hx = _h.x; s.hy = _h.y; s.hz = _h.z; s.m = 0; s.rx = null; }
    const M = u._sh, dt = o.dt;
    if (!o.locked) { /* follow the head only when it has really moved (a new stance), slowly; ignore the bobble and the breathing */
      const k = 1 - Math.exp(-dt * 2.2), dz = _h.z - s.hz, dy = _h.y - s.hy, dx = _h.x - s.hx; if (Math.abs(dz) > .035) s.hz += dz * k; if (Math.abs(dy) > .03) s.hy += dy * k; if (Math.abs(dx) > .05) s.hx += dx * k;
      s.m += ((matchDart() ? 1 : 0) - s.m) * (1 - Math.exp(-dt * 1.6)); if (!RM) s.ph += dt; } else s.rx = null;
    const now = performance.now(), rx = s.rx && now < s.rx.end ? s.rx : (s.rx = null), vis = 1 - o.hid;
    const top = s.hy + M.off, foot = M.base + M.hip - C.thigh * M.k; let F = (top - foot) / (1 - C.air), headX = C.headX, az = C.square; const reach = C.reach * M.k;
    F = Math.max(F, reach / (headX * o.aspect * vis)); /* a narrow pane: step back until the straight arm fits */ F *= (1 - .08 * s.m) * (1 + .010 * Math.sin(s.ph * .55)); const F0 = F;
    let yTop = top + C.air * F, hz = s.hz, hx = s.hx;
    if (rx) { F = C.react.frame * M.k * (1 - .05 * (now - rx.t0) / (rx.end - rx.t0)); headX = C.react.headX; az = C.react.az; hx = _h.x; hz = _h.z; yTop = _h.y + M.off + .10 * F; }
    const full = F / vis, cy = yTop - full / 2, D = full / 2 / Math.tan(C.fov * Math.PI / 360), W = full * o.aspect, a = az * Math.PI / 180, side = (headX - .5) * W + .004 * F * Math.sin(s.ph * .37 + 1);
    /* screen right for a camera at angle a: (sin a, 0, cos a) reversed; slide camera and aim together so the head lands on its third */
    const rxv = -Math.sin(a), rzv = Math.cos(a), tx = hx - rxv * side, tz = hz - rzv * side; c.position.set(tx - Math.cos(a) * D, cy, tz - Math.sin(a) * D); c.lookAt(tx, cy, tz); c.fov = C.fov; s.F = F; s.zoom = F0 / F * (1 + .08 * s.m); return true; }
  window.TOPS_SHOT = { C, cam, state: s, zoom: () => s.zoom, react(ms) { if (RM) return; const n = performance.now(); s.rx = { t0: n, end: n + Math.max(500, Math.min(1500, ms || 1000)) }; }, clear() { s.rx = null; } };
})();
