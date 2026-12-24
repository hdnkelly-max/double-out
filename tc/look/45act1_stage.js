/* TOPS ACTING, part 1: the stage manager (24 Dec, look-acting). Takes a performance (blender/perf/4*.js, written for the TOPS_MOTION solver of look-anim) and directs it: one clock for the
   body, the bobble, the face, the second person, the props, the camera and the cues for sound, light and hud. No DOM and no renderer in here: the game (47act3_play.js) and the offline playblasts
   (tools/act) run this same file.
   Stage frame: metres, floor at y 0, the performer stands at the origin and faces +z (the camera side), his left is +x. */
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports; if (!NODE && !root.TOPS_LOOK) return;
  const D = Math.PI / 180, cl = (x, a, b) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
  const EZ = { l: x => x, s: sm, o: x => 1 - Math.pow(1 - x, 3), i: x => x * x, oo: x => 1 - Math.pow(1 - x, 5) };
  const SEQ = {}, PROPS = {};
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  /* one actor on the stage. act = { g: the figure as the solver knows it, M: TOPS_MOTION } */
  function Actor(M, g, perf, o) {
    o = o || {}; const src = M.LIB[perf]; if (!src) throw new Error('no performance called ' + perf);
    const p = M.compile(perf, o.mir ? M.mirrorSrc(src) : src), st = M.state(); g.st = st; const R = rng((o.seed || 7) * 7919 + 11), blinks = []; let b = .6 + R() * 2; while (b < 20) { blinks.push(b); b += 3 + R() * 3; }
    const X = { g, st, p, src, perf, x: o.x || 0, z: o.z || 0, yaw: o.yaw || 0, t0: o.t0 || 0, hd: new Float64Array(6), nk: null, expr: {}, ext: { w: 0, p: 0, y: 0, r: 0, bp: 0, br: 0, by: 0 }, hit: [], u: 0, goal: null, soft: o.soft == null ? 1 : o.soft, look: o.look || null };
    X.step = (t, dt) => {
      const u = t - X.t0, tt = M.sample(p, u, st); X.u = tt; const c = st.c, CI = M.CI, ph = p.loop ? tt / p.dur * 2 * Math.PI : u * 1.55; // life under every hold: breath and a small drift, so nothing ever freezes
      c[CI.cp] += Math.sin(ph * (p.loop ? 1 : 1) + 1) * .7; c[CI.su] += Math.sin(ph) * .8; c[CI.ru] += Math.sin(ph) * .8; c[CI.hr] += Math.sin(ph * (p.loop ? 1 : .63) + 2) * .7; c[CI.py] += Math.sin(ph) * .003;
      // THE BOBBLE: the head hangs on a soft spring. Whatever the neck does (a stop, a landing, a stamp), the head answers a beat later: 2 to 3 swings and still
      const h = X.hd, n = 15; if (X.nk && dt > 1e-6) { const vx = (g.wp[n] - X.nk[0]) / dt, vy = (g.wp[n + 1] - X.nk[1]) / dt, vz = (g.wp[n + 2] - X.nk[2]) / dt; if (X.nv) { const k = 150 * X.soft * (src.bob == null ? 1 : src.bob); h[2] += cl(-(vz - X.nv[2]), -1.6, 1.6) * k + cl(vy - X.nv[1], -1.6, 1.6) * k * .75; h[3] += cl(-(vx - X.nv[0]), -1.6, 1.6) * k; X.nv[0] = vx; X.nv[1] = vy; X.nv[2] = vz; } else X.nv = [vx, vy, vz]; X.nk[0] = g.wp[n]; X.nk[1] = g.wp[n + 1]; X.nk[2] = g.wp[n + 2]; }
      const w = 2 * Math.PI * 2.7, z = .17; let q = dt; while (q > 1e-6) { const e = Math.min(q, 1 / 240); q -= e; for (let i = 0; i < 2; i++) { h[2 + i] += (-w * w * h[i] - 2 * z * w * h[2 + i]) * e; h[i] += h[2 + i] * e; if (Math.abs(h[i]) > 13) { h[i] = 13 * Math.sign(h[i]); h[2 + i] *= .5; } } }
      X.ext.bp = h[0]; X.ext.br = h[1]; st.goal = X.goal; M.solve(g, st, p, tt, X.ext); if (!X.nk) X.nk = [g.wp[n], g.wp[n + 1], g.wp[n + 2]];
      // the face: one expression at a time (docs/look/ANIM.md), reached in .13 s, a touch before the body lands; extras (tongue, puffed cheeks, eyes) ride on top; blinks by themselves
      const E = X.expr; for (const k in E) E[k] = 0; const L = src.face || []; let i = 0; while (i < L.length - 1 && L[i + 1][0] <= tt) i++; if (L.length) { const k = i ? sm((tt - L[i][0]) / .13) : 1; const add = (e, w) => { const a = (e[2] == null ? 1 : e[2]) * w; root.TOPS_FACE && root.TOPS_FACE.mix(e[1], a, E); }; add(L[i], k); if (i && k < 1) add(L[i - 1], 1 - k); }
      let bl = 0; for (const k of blinks) { const d = u - k; if (d >= 0 && d < .24) bl = Math.max(bl, d < .06 ? d / .06 : d < .13 ? 1 : 1 - (d - .13) / .11); } if (bl) { E.blinkL = Math.max(E.blinkL || 0, bl); E.blinkR = Math.max(E.blinkR || 0, bl); }
    };
    X.shapes = () => X.expr;
    X.bump = (pp, r) => { X.hd[2] += pp * 17; X.hd[3] += (r || 0) * 17; };
    // a point of the figure in the stage frame
    X.out = (v, o) => { const a = X.yaw * D, s = Math.sin(a), c = Math.cos(a); o = o || [0, 0, 0]; const x = v[0], z = v[2]; o[0] = X.x + x * c + z * s; o[1] = v[1]; o[2] = X.z - x * s + z * c; return o; };
    X.at = (i, o) => X.out([g.wp[i * 3], g.wp[i * 3 + 1], g.wp[i * 3 + 2]], o); X.H = g.top || 1.78; return X;
  }

  /* CAMERA. A shot is written the way an operator hears it, never in coordinates, so it lands on every body and in both windows:
       t      when it starts (it lasts until the next one)      az, el   degrees round from his front (+ = his left) and up; a pair moves
       lens   mm on a 36 x 24 sensor; a pair zooms                fr       what fills the height: [bottom, top] in his own heights (0 floor, 1 crown)
       w      metres that must fit across (arms wide, two people)  at       screen position of the middle: [x, y] -1..1
       roll   degrees; follow 0..1 of his travel; on 'foe'|'two'  ease     s soft, o fast then settling, i winding up, l even     hand  handheld amount */
  const pr = (v, k, d) => v == null ? d : Array.isArray(v) ? lerp(v[0], v[1], k) : v;
  function Camera(S, asp, opt) {
    const C = { pos: [0, 1, 4], look: [0, 1, 0], fov: 20, roll: 0, shot: -1, cut: true, plate: { z: 1, x: 0, y: 0, dim: 1, bl: 0, v: 0 }, sh: 0, f: null }; const tall = asp < .8;
    C.step = (t, dt, A) => {
      let i = 0; for (let k = 0; k < S.length; k++) if (t >= S[k].t - 1e-6) i = k; const s = tall && S[i].tall ? Object.assign({}, S[i], S[i].tall) : S[i], end = i + 1 < S.length ? S[i + 1].t : S.end; C.cut = i !== C.shot; C.shot = i;
      const k = (EZ[s.ease || 's'])(cl((t - s.t) / Math.max(.05, end - s.t), 0, 1)), a = A[0], b = A[1], who = s.on === 'foe' && b ? b : a, H = who.H, hp = who.at(0), h0 = who.g.rp[1];
      // follow the hips softly: sideways and forward fully if asked, up and down a third, so a jump is felt and a run is kept
      const fl = s.follow == null ? .85 : s.follow, T = [hp[0], hp[1] - h0, hp[2]]; if (s.on === 'two' && b) { const q = b.at(0); T[0] = (T[0] + q[0]) / 2; T[2] = (T[2] + q[2]) / 2; } if (C.cut || !C.f) C.f = T.slice(); else { const e = 1 - Math.exp(-dt * 7); for (let j = 0; j < 3; j++) C.f[j] += (T[j] - C.f[j]) * e; }
      if (C.cut) C.o = [who.x, 0, who.z]; const fx = lerp(C.o[0], C.f[0], fl), fy = C.f[1] * .35 * fl + (s.low ? 0 : 0), fz = lerp(C.o[2], C.f[2], fl);
      const lens = pr(s.lens, k, 65), fv = 2 * Math.atan(12 / lens), f0 = Array.isArray(s.fr && s.fr[0]) ? lerp(s.fr[0][0], s.fr[1][0], k) : (s.fr || [.45, 1.05])[0], f1 = Array.isArray(s.fr && s.fr[0]) ? lerp(s.fr[0][1], s.fr[1][1], k) : (s.fr || [.45, 1.05])[1], push = pr(s.push, k, 1);
      const sa = opt.safe || [0, 0], use = 1 - sa[0] - sa[1], span = (f1 - f0) * H / push / use, th = Math.tan(fv / 2), wide = pr(s.w, k, .74) / push; let d = Math.max(span / 2 / th, wide / 2 / (th * asp)); if (tall && !s.tall) d = Math.max(d, span * .62 / th / 1); const hv = d * th * 2; // height of the picture at him
      const az = pr(s.az, k, 0) * D + (s.on === 'foe' && b ? b.yaw * D : 0), el = pr(s.el, k, 0) * D, at = s.at || [0, 0], mid = (f0 + f1) / 2 * H, cy = mid + fy + (sa[1] - sa[0]) / 2 * hv * -1; const X = Math.sin(az), Z = Math.cos(az);
      let hx = 0, hy = 0; const hh = (s.hand == null ? .35 : s.hand) * .006 * d; hx = (Math.sin(t * 1.9 + i) + .5 * Math.sin(t * 4.3 + 2)) * hh; hy = (Math.sin(t * 2.3 + 1 + i) + .5 * Math.sin(t * 5.1)) * hh * .7; if (C.sh > .001) { hx += Math.sin(t * 71) * C.sh * d * .02; hy += Math.cos(t * 83) * C.sh * d * .02; C.sh *= Math.exp(-dt * 9); }
      // screen position: slide the camera and its aim together
      const ox = -at[0] * hv * asp / 2, oy = -at[1] * hv / 2, lx = fx + Z * ox, lz = fz - X * ox, ly = cy + oy;
      C.look = [lx + hx * .4, ly + hy * .4, lz]; C.pos = [lx + X * Math.cos(el) * d + Z * hx, Math.max(.06, ly + Math.sin(el) * d + hy), lz + Z * Math.cos(el) * d - X * hx]; C.fov = fv / D; C.roll = pr(s.roll, k, 0); C.d = d;
      // the room behind: a fixed picture, so the lens and a little slide stand in for the move; a new shot looks at another part of it
      const P = C.plate, pl = s.plate || {}; P.v = pl.v || 0; P.z = pr(pl.z, k, 1.12 * Math.pow(lens / 65, .5)) * (1 + (push - 1) * .5); P.z = Math.max(1.06, P.z); P.x = pr(pl.x, k, [0, .16, -.14, .1, -.18][i % 5]) + (pr(s.az, k, 0) - pr(s.az, 0, 0)) * -.004; P.y = (pl.y || 0) + pr(s.el, k, 0) * .006; P.dim = pr(pl.dim, k, 1); P.bl = pl.bl == null ? 1.2 : pl.bl;
    };
    return C;
  }

  /* a whole moment: actors + camera + props + cues on one clock */
  function Stage(M, seq, figs, o) {
    o = o || {}; const q = typeof seq === 'string' ? SEQ[seq] : seq; if (!q) throw new Error('no sequence called ' + seq); const asp = o.asp || 1.3, A = [], ev = (q.ev || []).slice().sort((a, b) => a.t - b.t);
    // a moment may change performance on a cut: perf: [[name, from], ...]. The second one starts posed, so a new grip or a new place is free
    const parts = (Array.isArray(q.perf) ? q.perf : [[q.perf, 0]]).map(([n, t]) => [Actor(M, figs[0], n, { mir: q.mir, seed: o.seed, yaw: q.yaw || 0, t0: t }), t]); let part = 0; A.push(parts[0][0]); if (q.foe && figs[1]) A.push(Actor(M, figs[1], q.foe.perf, { x: q.foe.at[0], z: q.foe.at[1], yaw: q.foe.yaw, t0: q.foe.t || 0, seed: (o.seed || 7) + 5, mir: q.foe.mir }));
    const S = q.shots.slice(); S.end = q.dur || parts[parts.length - 1][1] + parts[parts.length - 1][0].p.dur; const cam = Camera(S, asp, { safe: o.safe }); let ei = 0, pul = { a: 0, t: 0, d: 1 }; const pr_ = (q.props || []).map(p => Object.assign({}, p, { m: new Float64Array(16), vis: 0 }));
    const G = { name: q.name, q, A, cam, dur: S.end, t: 0, props: pr_, pulse: 0, cues: [], done: false, dots: [] };
    const run = (t, dt) => { G.t = t; G.cues.length = 0; if (part + 1 < parts.length && t >= parts[part + 1][1] - 1e-6) { A[0] = parts[++part][0]; figs[0].st = A[0].st; } while (ei < ev.length && ev[ei].t <= t + 1e-6) { const e = ev[ei++]; G.cues.push(e); if (e.bob) (A[e.who || 0] || A[0]).bump(e.bob[0], e.bob[1]); if (e.shake) cam.sh = Math.max(cam.sh, e.shake); if (e.pulse) pul = { a: e.pulse[1], t, d: (e.pulse[2] || 900) / 1000 }; }
      { const u = (t - pul.t) / pul.d; G.pulse = u >= 0 && u < 1 && pul.a ? (u < .08 ? u / .08 : Math.pow(1 - (u - .08) / .92, 2)) * pul.a : 0; }
      for (const p of pr_) if (PROPS[p.k] && PROPS[p.k].pre) PROPS[p.k].pre(p, t, dt, G, M); A.forEach(a => a.step(t, dt)); for (const p of pr_) PROPS[p.k].put(p, t, dt, G, M); cam.step(t, dt, A); if (t >= S.end) G.done = true; };
    // fixed small steps, so the bobble and the props come out the same at any frame rate
    G.to = t => { let u = G.t; if (!G.on) { G.on = 1; run(0, 0); for (let k = 0; k < 12; k++) A.forEach(a => { a.nv = null; }); u = 0; } while (u < t - 1e-6) { const e = Math.min(t - u, 1 / 60); u += e; const keep = G.cues.slice(); run(u, e); if (keep.length) G.cues = keep.concat(G.cues); } return G; };
    G.flush = () => { const c = G.cues; G.cues = []; return c; }; return G;
  }
  const API = { SEQ, PROPS, Actor, Camera, Stage, seq: (n, s) => { if (SEQ[n]) throw new Error('two sequences called ' + n); s.name = n; SEQ[n] = s; return s; }, util: { cl, sm, lerp, EZ, D, rng } };
  root.TOPS_ACT = Object.assign(root.TOPS_ACT || {}, API); if (NODE) module.exports = root.TOPS_ACT;
})(typeof window !== 'undefined' ? window : globalThis);
