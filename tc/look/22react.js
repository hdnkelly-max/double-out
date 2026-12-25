/* S5 LOOK: THE REACTION CUT (look-light, 24 Dec). After a big visit the player's pane cuts to a three-quarter close-up of his face for about a second, creeps in 5%, and cuts back.
   It sits on top of look-anim's throw camera (tc/look/21animthrow.js, TOPS_SHOT.apply): that runs first, every frame, and is what shows again the moment the cut ends.
   TOPS_SHOT.react(ms) starts it (game4's lookReact calls it for 180s, big checkouts and wins). It ends at once if a throw is being timed or another player steps up. Reduced motion: no cut.
   The room behind him changes with it: tc/look/10light.js reads the camera's own angle, so the face-on plate is up on the same frame. */
(function () {
  const S = window.TOPS_SHOT, T = window.THREE; if (!window.TOPS_LOOK || !S || !S.apply || !T) return;
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, h = new T.Vector3(), C = S.CUT = { az: 40, frame: .92, headX: .54, fov: 20 }; let rx = null;   /* degrees round from his face, metres of him in the picture, head across the frame, lens */
  const tick = S.tick, apply = S.apply;
  S.tick = function (on, locked) { if (locked) rx = null; return tick.apply(this, arguments); };
  S.react = ms => { if (RM) return; const n = performance.now(); rx = { t0: n, end: n + Math.max(600, Math.min(1500, ms || 1100)), fig: null }; };
  S.clear = () => { rx = null; }; S.cutting = () => !!rx;
  S.apply = function (cam, fig, board, aspect, hid) { const r = apply.apply(this, arguments), n = performance.now(); if (!rx) return r; if (!(aspect > .2 && aspect < 8) || !board || !isFinite(board.x + board.z)) return r; /* no pane yet */ const B = fig && fig.userData && fig.userData.B;
    if (n >= rx.end || !B || !B.Head || (rx.fig && rx.fig !== fig)) { rx = null; return r; } rx.fig = fig; B.Head.updateWorldMatrix(true, false); h.setFromMatrixPosition(B.Head.matrixWorld);
    /* f = toward the board (where his face points), l = his open side, where the throw camera already stands: the cut stays on the same side of the line */
    const dx = board.x - h.x, dz = board.z - h.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, lx = fz, lz = -fx, a = C.az * Math.PI / 180, vx = fx * Math.cos(a) + lx * Math.sin(a), vz = fz * Math.cos(a) + lz * Math.sin(a), vis = Math.max(.3, Math.min(1, 1 - (+hid || 0)));
    const F = C.frame * (1 - .05 * (n - rx.t0) / (rx.end - rx.t0)), full = F / vis, W = full * aspect, D = full / 2 / Math.tan(C.fov * Math.PI / 360), side = (C.headX - .5) * W, fr = S.frame && S.frame(fig), tm = fig.userData.tm, top = fr && tm ? tm.wp[1] + fr.top * tm.S / tm.h : h.y + .5, cy = top + .06 * F - full / 2;   /* from the top of this figure's own hair down */
    const tx = h.x + vz * -side * -1, tz = h.z + vx * side * -1; cam.position.set(tx + vx * D, cy, tz + vz * D); cam.up.set(0, 1, 0); cam.lookAt(tx, cy, tz); cam.fov = C.fov; return true; };
})();
