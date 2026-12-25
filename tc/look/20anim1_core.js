/* TOPS MOTION, part 1: the solver (24 Dec). Pure maths, no three.js, no DOM: the game, the offline quality gate (tools/anim/qa.js) and the Blender playblasts (blender/lib/anim.py)
   all run THIS file, so what is judged is what ships.
   A performance is written on controls (pelvis, chest, head aim, hand targets on or near the body, foot plants, finger shapes, face, events), never on joint angles, and is solved here for each
   figure's own measured proportions: two-bone IK for legs and arms, soft near full reach, belly and head clearance, joint limits, planted feet.
   Frame: y up, the figure faces +z, his LEFT is +x, metres (figures are 1.78 m). Angles in degrees: pitch + = forward / down, yaw + = to his left, roll + = tips to his left.
   Format and authoring notes: docs/look/ANIM.md. */
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports; if (!NODE && !root.TOPS_LOOK) return;
  const D = Math.PI / 180, F = Float64Array, cl = (x, a, b) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  /* ---------- small vector and quaternion kit on flat arrays (offsets, no allocation) ---------- */
  const qm = (o, i, a, j, b, k) => { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]; o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; };
  const qmc = (o, i, a, j, b, k) => { const ax = -a[j], ay = -a[j + 1], az = -a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]; o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }; // conj(a) * b
  const qv = (o, i, q, j, v, k) => { const x = v[k], y = v[k + 1], z = v[k + 2], a = q[j], b = q[j + 1], c = q[j + 2], w = q[j + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[i] = x + w * tx + b * tz - c * ty; o[i + 1] = y + w * ty + c * tx - a * tz; o[i + 2] = z + w * tz + a * ty - b * tx; };
  const qvi = (o, i, q, j, v, k) => { const x = v[k], y = v[k + 1], z = v[k + 2], a = -q[j], b = -q[j + 1], c = -q[j + 2], w = q[j + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[i] = x + w * tx + b * tz - c * ty; o[i + 1] = y + w * ty + c * tx - a * tz; o[i + 2] = z + w * tz + a * ty - b * tx; };
  const qa = (o, i, x, y, z, a) => { const s = Math.sin(a / 2); o[i] = x * s; o[i + 1] = y * s; o[i + 2] = z * s; o[i + 3] = Math.cos(a / 2); };
  const qn = (o, i) => { const l = 1 / (Math.sqrt(o[i] * o[i] + o[i + 1] * o[i + 1] + o[i + 2] * o[i + 2] + o[i + 3] * o[i + 3]) || 1); o[i] *= l; o[i + 1] *= l; o[i + 2] *= l; o[i + 3] *= l; };
  const qnl = (o, i, a, j, b, k, t) => { const d = a[j] * b[k] + a[j + 1] * b[k + 1] + a[j + 2] * b[k + 2] + a[j + 3] * b[k + 3], s = d < 0 ? -t : t, r = 1 - t; o[i] = a[j] * r + b[k] * s; o[i + 1] = a[j + 1] * r + b[k + 1] * s; o[i + 2] = a[j + 2] * r + b[k + 2] * s; o[i + 3] = a[j + 3] * r + b[k + 3] * s; qn(o, i); };
  const len = (v, i) => Math.sqrt(v[i] * v[i] + v[i + 1] * v[i + 1] + v[i + 2] * v[i + 2]);
  const nrm = (v, i) => { const x = v[i], y = v[i + 1], z = v[i + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); v[i] = x * l; v[i + 1] = y * l; v[i + 2] = z * l; };
  const dot = (a, i, b, j) => a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2];
  const crs = (o, i, a, j, b, k) => { const x = a[j + 1] * b[k + 2] - a[j + 2] * b[k + 1], y = a[j + 2] * b[k] - a[j] * b[k + 2], z = a[j] * b[k + 1] - a[j + 1] * b[k]; o[i] = x; o[i + 1] = y; o[i + 2] = z; };
  const _E = new F(12);
  // yaw, then pitch, then roll (Y * X * Z): pitch + leans forward, roll + tips to his left (+x)
  const eul = (o, i, p, y, r) => { qa(_E, 0, 0, 1, 0, y * D); qa(_E, 4, 1, 0, 0, p * D); qa(_E, 8, 0, 0, 1, -r * D); qm(_E, 0, _E, 0, _E, 4); qm(o, i, _E, 0, _E, 8); };
  // quaternion of the frame (a = main axis, b = side axis made square to it)
  const _B = new F(12); const fr = (o, i, a, j, b, k) => { _B[0] = a[j]; _B[1] = a[j + 1]; _B[2] = a[j + 2]; nrm(_B, 0); const d = _B[0] * b[k] + _B[1] * b[k + 1] + _B[2] * b[k + 2]; _B[3] = b[k] - _B[0] * d; _B[4] = b[k + 1] - _B[1] * d; _B[5] = b[k + 2] - _B[2] * d; if (len(_B, 3) < 1e-6) { _B[3] = _B[1]; _B[4] = _B[2]; _B[5] = _B[0]; } nrm(_B, 3); crs(_B, 6, _B, 0, _B, 3);
    const a0 = _B[0], a1 = _B[1], a2 = _B[2], b0 = _B[3], b1 = _B[4], b2 = _B[5], c0 = _B[6], c1 = _B[7], c2 = _B[8], t = a0 + b1 + c2; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; o[i + 3] = s / 4; o[i] = (b2 - c1) / s; o[i + 1] = (c0 - a2) / s; o[i + 2] = (a1 - b0) / s; }
    else if (a0 > b1 && a0 > c2) { s = Math.sqrt(1 + a0 - b1 - c2) * 2; o[i + 3] = (b2 - c1) / s; o[i] = s / 4; o[i + 1] = (b0 + a1) / s; o[i + 2] = (c0 + a2) / s; }
    else if (b1 > c2) { s = Math.sqrt(1 + b1 - a0 - c2) * 2; o[i + 3] = (c0 - a2) / s; o[i] = (b0 + a1) / s; o[i + 1] = s / 4; o[i + 2] = (c1 + b2) / s; }
    else { s = Math.sqrt(1 + c2 - a0 - b1) * 2; o[i + 3] = (a1 - b0) / s; o[i] = (c0 + a2) / s; o[i + 1] = (c1 + b2) / s; o[i + 2] = s / 4; } };

  /* ---------- controls ---------- */
  // scalar channels: pelvis offset (x side, y up, z forward, in LEG lengths) and turn; chest turn ON TOP of the pelvis; head aim in the figure's own frame; shoulders; breath; look-at weight
  const CH = ['px', 'py', 'pz', 'pp', 'pw', 'pr', 'cp', 'cw', 'cr', 'hp', 'hw', 'hr', 'su', 'sf', 'ru', 'rf', 'hn', 'look', 'br', 'rx', 'rz', 'rw'], CI = {}; CH.forEach((c, i) => CI[c] = i); const NC = CH.length;
  const FING = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'];
  // finger shapes: 4 x [knuckle, middle, tip] degrees of curl from straight, then spread (deg), then thumb [across the palm, toward the index, tip curl]
  const SHAPE = {
    relax: [22, 28, 16, 27, 34, 20, 34, 42, 24, 40, 46, 26, 4, 18, 6, 14], open: [2, 6, 4, 0, 6, 4, 4, 8, 5, 8, 10, 6, 9, 0, -14, 4], flat: [4, 6, 3, 4, 6, 3, 5, 7, 4, 6, 8, 4, 1, 8, 6, 6],
    fist: [72, 86, 48, 76, 90, 50, 78, 90, 50, 78, 88, 48, 0, 46, 24, 42], loose: [44, 52, 30, 50, 60, 34, 56, 64, 36, 60, 66, 36, 1, 30, 14, 24], point: [4, 6, 3, 74, 88, 48, 78, 90, 50, 78, 88, 48, 0, 46, 24, 42],
    thumb: [74, 88, 48, 78, 90, 50, 78, 90, 50, 78, 88, 48, 0, -8, -30, -6], gun: [4, 6, 4, 70, 86, 46, 78, 90, 50, 78, 88, 48, 0, -6, -26, -4], two: [4, 6, 4, 4, 6, 4, 80, 92, 50, 82, 90, 50, 9, 52, 26, 46],
    shaka: [74, 88, 48, 78, 90, 50, 74, 84, 46, 6, 8, 5, 3, -8, -34, -6], cup: [30, 40, 22, 34, 44, 24, 38, 48, 26, 40, 50, 28, 2, 34, -4, 20], hold: [48, 58, 30, 52, 64, 34, 56, 68, 36, 58, 68, 36, 1, 40, 10, 30],
    grip: [34, 58, 26, 44, 62, 30, 62, 70, 38, 68, 74, 40, 2, 44, 14, 28], pinch: [40, 46, 24, 58, 62, 34, 66, 72, 38, 70, 74, 40, 2, 46, 16, 24], release: [3, 7, 4, 5, 9, 5, 18, 26, 14, 26, 34, 18, 6, 8, -6, 6],
    claw: [18, 58, 40, 18, 60, 42, 22, 62, 42, 26, 62, 42, 7, 16, -12, 30], clap: [8, 12, 7, 8, 12, 7, 10, 14, 8, 12, 16, 9, 1, 10, 4, 8], shake: [26, 34, 20, 28, 36, 22, 30, 38, 24, 32, 40, 24, 1, 6, -18, 14], spares: [58, 74, 40, 62, 78, 42, 66, 80, 44, 68, 80, 44, 0, 42, 18, 34],
    follow: [14, 17, 9, 15, 19, 10, 17, 21, 11, 19, 22, 12, 3, 16, 2, 14], glass: [26, 35, 26, 28, 42, 28, 26, 38, 28, 20, 24, 24, 3, 40, -8, 22]
  }; const NS = 16, SN = Object.keys(SHAPE), NW = SN.length;
  // the modelled hands know 12 shapes; the others are put together from them, finger by finger (index, middle, ring, little, thumb)
  const MADE = { flat: 'clap', pinch: 'grip', hold: 'cup', shake: 'relax', claw: 'loose', thumb: ['fist', 'fist', 'fist', 'fist', 'open'], gun: ['point', 'fist', 'fist', 'fist', 'open'], two: ['open', 'open', 'fist', 'fist', 'fist'], shaka: ['fist', 'fist', 'fist', 'open', 'open'] };
  function handSet(H, key) { const f = H && H.f && H.f[key]; if (!f) return null; return ['L', 'R'].map(s => { const c = H.c[s], o = f[s], q = new F(NW * 60), t = new F(4); SN.forEach((n, w) => { for (let k = 0; k < 5; k++) { const m = MADE[n] || n, src = Array.isArray(m) ? m[k] : m, own = o.own[src], v = own ? own[k] : c[src][k], z = w * 60 + k * 12; for (let e = 0; e < 12; e++) q[z + e] = v[e]; if (!own) { qm(t, 0, new F(o.b[k]), 0, new F(v), 0); for (let e = 0; e < 4; e++) q[z + e] = t[e]; } for (let e = 0; e < 12; e += 4) qn(q, z + e); } }); return { q, len: o.len, x: o.x, y: o.y, grip: o.grip, spares: o.spares }; }); }
  const FACES = ['neutral', 'happy', 'grin', 'shout', 'grit', 'gutted', 'wince', 'surprise', 'focus', 'smirk', 'talk', 'sad', 'angry', 'proud'];

  /* ---------- curves ---------- */
  // arrivals (how a key is reached): undefined = flowing spline, 'x' = flowing but stops dead here, 'l' linear, 'io' stop to stop, 'o' fast then soft, 'i' accelerates into it, 'oo' very fast then soft,
  // 'b' goes past and comes back, 'bb' further past, 'w' anticipates (backs off first), 'e' past and back twice (springy), 'h' holds the last value and steps
  const back = (u, s) => { u -= 1; return 1 + u * u * ((s + 1) * u + s); };
  // every fast arrival leaves its key from rest and is at speed two or three frames later (look-acting, 24 Dec): starting at full speed was a visible pop on each hit
  const spr = (a, b) => { const f = u => 1 - Math.exp(-a * u) * (Math.cos(b * u) + a / b * Math.sin(b * u)), r = f(1); return u => u >= 1 ? 1 : f(u) + (1 - r) * u * u; };
  const EASE = { l: u => u, io: u => u * u * (3 - 2 * u), o: u => 1 - (1 - u) * (1 - u) * (1 - u) * (1 + 3 * u), i: u => u * u * u, oo: u => 1 - Math.pow(1 - u, 5) * (1 + 5 * u), ii: u => u * u, b: spr(6, 8.2), bb: spr(5, 10), w: u => { const s = 1.5; return u * u * ((s + 1) * u - s); }, e: spr(4.2, 13), h: u => u >= 1 ? 1 : 0, x: null };
  const seg = (T, n, t) => { let a = 0, b = n - 1; if (t <= T[0]) return 0; if (t >= T[b]) return Math.max(0, b - 1); while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } return a; };
  // one scalar track -> {T, V, E, M (tangents)}
  function track(keys, dur, loop, sc) {
    let k = keys.map(a => Array.isArray(a) ? a : [0, a]).slice().sort((a, b) => a[0] - b[0]); if (loop && k.length > 1) { if (k[k.length - 1][0] >= dur - 1e-6 && k[0][0] < 1e-6) { const z = k.pop(); if (!k[0][2]) k[0][2] = z[2]; } const sh = (a, d) => [a[0] + d, a[1], a[2]], q = k; k = [...q.slice(-2).map(a => sh(a, -dur)), ...q, ...q.slice(0, 2).map(a => sh(a, dur))]; }
    const n = k.length, T = new F(n), V = new F(n), M = new F(n), E = k.map(a => a[2]); k.forEach((a, i) => { T[i] = a[0]; V[i] = a[1] * (sc || 1); });
    const sl = i => (V[i + 1] - V[i]) / Math.max(1e-6, T[i + 1] - T[i]), stop = i => E[i] === 'x' || (E[i] && E[i] !== 'l') || (E[i + 1] && E[i + 1] !== 'x' && E[i + 1] !== 'l' && i + 1 < n);
    const cyc = false;
    for (let i = 0; i < n; i++) { let a, b, ha, hb; if (i === 0 || i === n - 1) { if (!cyc) { M[i] = 0; continue; } a = sl(n - 2); b = sl(0); ha = T[n - 1] - T[n - 2]; hb = T[1] - T[0]; } else { a = sl(i - 1); b = sl(i); ha = T[i] - T[i - 1]; hb = T[i + 1] - T[i]; }
      if (stop(i)) { M[i] = 0; continue; } if (a * b <= 0) { M[i] = 0; continue; } const w1 = 2 * hb + ha, w2 = hb + 2 * ha; M[i] = (w1 + w2) / (w1 / a + w2 / b); } // never past a key the author did not ask to pass
    return { n, T, V, M, E };
  }
  function ev(tr, t) { const n = tr.n, T = tr.T, V = tr.V; if (n === 1 || t <= T[0]) return V[0]; if (t >= T[n - 1]) return V[n - 1]; const i = seg(T, n, t), h = T[i + 1] - T[i], u = (t - T[i]) / h, e = tr.E[i + 1]; if (e && EASE[e]) return V[i] + (V[i + 1] - V[i]) * EASE[e](u);
    const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * tr.M[i] + (3 * u2 - 2 * u3) * V[i + 1] + (u3 - u2) * h * tr.M[i + 1]; }
  // vector-key track (hands, feet, fingers): blend weights of up to 4 keys at time t -> W.i[], W.w[]. Catmull-Rom with chord-free (time) knots, tension .5 at sharp turns
  const KW = { u: -1, i0: 0, i1: 0, i2: 0, i3: 0, w0: 0, w1: 1, w2: 0, w3: 0 };
  function kw(tr, t) { const n = tr.n, T = tr.T; KW.u = -1; KW.w0 = KW.w3 = KW.w2 = 0; KW.w1 = 1; if (n === 1 || t <= T[0]) { KW.i0 = KW.i1 = KW.i2 = KW.i3 = 0; return; } if (t >= T[n - 1]) { KW.i0 = KW.i1 = KW.i2 = KW.i3 = n - 1; return; }
    const i = seg(T, n, t), h = T[i + 1] - T[i], u = (t - T[i]) / h, e = tr.E[i + 1]; KW.i1 = i; KW.i2 = i + 1; KW.i0 = i > 0 ? i - 1 : tr.cyc ? n - 2 : i; KW.i3 = i + 2 < n ? i + 2 : tr.cyc ? 1 : i + 1;
    if (e && EASE[e]) { const v = EASE[e](u); KW.w1 = 1 - v; KW.w2 = v; KW.u = v; return; }
    const u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * h, c = 3 * u2 - 2 * u3, d = (u3 - u2) * h; let w0 = 0, w1 = a, w2 = c, w3 = 0;
    if (!tr.S[i] && (i > 0 || tr.cyc)) { const hp = i > 0 ? T[i] - T[i - 1] : T[n - 1] - T[n - 2], m = b / (hp + h) * .92; w0 -= m; w2 += m; }
    if (!tr.S[i + 1] && (i + 2 < n || tr.cyc)) { const hn = i + 2 < n ? T[i + 2] - T[i + 1] : T[1] - T[0], m = d / (hn + h) * .92; w3 += m; w1 -= m; }
    KW.w0 = w0; KW.w1 = w1; KW.w2 = w2; KW.w3 = w3; }
  function vtrack(keys, dur, loop, mk) {
    let k = keys.map(a => Object.assign({}, a)); k.sort((a, b) => a.t - b.t); if (loop && k.length > 1) { if (k[k.length - 1].t >= dur - 1e-6 && k[0].t < 1e-6) { const z = k.pop(); if (!k[0].e) k[0].e = z.e; } const sh = (a, d) => Object.assign({}, a, { t: a.t + d }), q = k; k = [...q.slice(-2).map(a => sh(a, -dur)), ...q, ...q.slice(0, 2).map(a => sh(a, dur))]; } // two keys either side, so a loop flows through its seam
    const n = k.length, T = new F(n), E = k.map(a => a.e), S = k.map((a, i) => !!(a.e && a.e !== 'l') || !!(k[i + 1] && k[i + 1].e && k[i + 1].e !== 'x' && k[i + 1].e !== 'l')); k.forEach((a, i) => { T[i] = a.t; }); const cyc = false; if (!cyc) { S[0] = true; S[n - 1] = true; }
    return { n, T, E, S, cyc, K: k.map(mk) };
  }

  /* ---------- performances ---------- */
  // compile(src): the readable form (docs/look/ANIM.md) -> arrays the player reads. mirror: swap his left and right
  const SP = { u: 0, s: 1, m: 2, c: 3, h: 4, r: 5, o: 6, w: 7, p: 8, e: 9, g: 10 }, PT = { palm: 0, wrist: 1, tips: 2, fist: 3 };
  const FP = ['mouth', 'chin', 'nose', 'eyeL', 'eyeR', 'brow'];
  function handKey(a) { // {t, s:'u', p:[out,up,fwd], f:[..] fingers point, n:[..] palm faces, pt, sw, tw, e, arc:[..]}
    const k = { sp: SP[a.s || 'u'], p: new F(3), f: null, n: null, pt: PT[a.pt || 'palm'], sw: a.sw || 0, tw: a.tw == null ? 0 : a.tw, fl: a.fl || 0, dv: a.dv || 0, at: a.at ? FP.indexOf(a.at) : -1, auto: 1, arc: a.arc ? new F(a.arc) : null, cz: a.cz == null ? (a.s === 'h' || a.s === 'c' ? 0 : 1) : a.cz }; k.p.set(a.p || [0, -1, 0]); if (a.f && a.n) { k.f = new F(a.f); k.n = new F(a.n); k.auto = 0; } if (k.sp === 10) { k.f = new F(a.f || [0, 0, 1]); k.auto = 0; k.cz = a.cz || 0; } return k; }
  // a foot is seven plain curves off one list of keys: x z yaw travel with key.e, height and tilt with key.ep (default: smooth). A foot is planted while both keys round it are on the floor
  const FD = [1, 0, 0, 12, 0, 1, 0], FK = ['x', 'z', 'y', 'yaw', 'pitch', 'on', 'toe'];
  function footTrack(keys, dur, loop) { const k = keys.map(a => Object.assign({ t: 0 }, a)).sort((a, b) => a.t - b.t); return FK.map((n, i) => track(k.map(a => [a.t, i === 5 ? (a.y > 1e-4 || a.up ? 0 : 1) : a[n] == null ? FD[i] : a[n], i === 5 ? 'l' : i === 2 || i === 4 || i === 6 ? a.ep : a.e]), dur, loop)); }
  // 'dart' is not a fixed shape: it is replaced by the figure's own solved grip, by weight, when the fingers are posed (slot NS of a finger key)
  // a key's hand: the angles, how much of it is the dart grip, and how much of each named shape
  function shapeOf(v) { const o = new Array(NS + 1 + NW).fill(0); let W = null; if (v === 'dart') { W = { grip: 1 }; o[NS] = 1; } else if (typeof v === 'string') W = { [SHAPE[v] ? v : 'relax']: 1 }; else if (Array.isArray(v)) { for (let i = 0; i < NS; i++) o[i] = v[i]; o[NS + 1 + SN.indexOf('relax')] = 1; return o; } else W = v; let w = 0; for (const k in W) { w += W[k]; const s = SHAPE[k]; for (let i = 0; i < NS; i++) o[i] += s[i] * W[k]; o[NS + 1 + SN.indexOf(k)] += W[k]; } for (let i = 0; i < NS; i++) o[i] /= w || 1; for (let i = NS + 1; i < o.length; i++) o[i] /= w || 1; return o; }
  const MIR = { s: 1 };
  function mirrorSrc(p) { const q = Object.assign({}, p), neg = { px: 1, pw: 1, pr: 1, cw: 1, cr: 1, hw: 1, hr: 1, rx: 1, rw: 1 }, tr = {}; for (const c in p.c || {}) { const d = { su: 'ru', sf: 'rf', ru: 'su', rf: 'sf' }[c] || c; tr[d] = (Array.isArray(p.c[c]) ? p.c[c] : [[0, p.c[c]]]).map(k => Array.isArray(k) ? [k[0], neg[c] ? -k[1] : k[1], k[2]] : [0, neg[c] ? -k : k]); } q.c = tr;
    const at = a => a && a.at === 'eyeL' ? Object.assign({}, a, { at: 'eyeR' }) : a && a.at === 'eyeR' ? Object.assign({}, a, { at: 'eyeL' }) : a; q.L = p.R && p.R.map(at); q.R = p.L && p.L.map(at); q.fL = p.fR; q.fR = p.fL; q.footL = p.footR; q.footR = p.footL; q.ev = (p.ev || []).map(e => { const o = Object.assign({}, e); if (o.s === 'L') o.s = 'R'; else if (o.s === 'R') o.s = 'L'; return o; }); q.dL = p.dR; q.dR = p.dL; return q; }
  function compile(name, src) {
    const dur = src.dur || 1, loop = !!src.loop, c = { name, dur, loop, src, ch: [], mask: src.mask || null, mark: src.mark || {}, ev: (src.ev || []).slice().sort((a, b) => a.t - b.t), face: (src.face || []).slice(), stride: src.stride || 0, blend: src.blend == null ? .22 : src.blend, lag: Object.assign({ chest: 0, head: 0 }, src.lag || {}), layer: src.layer || null, stop: src.stop || null };
    for (const k in src.c || {}) { if (CI[k] == null) throw new Error(name + ': no control called ' + k); const v = src.c[k]; c.ch.push([CI[k], track(Array.isArray(v) ? v : [[0, v]], dur, loop)]); }
    const arr = v => Array.isArray(v) ? v : [v]; c.H = [null, null]; c.G = [null, null]; c.P = [null, null];
    [['L', 0], ['R', 1]].forEach(([s, i]) => { if (src[s]) c.H[i] = vtrack(arr(src[s]).map(a => Object.assign({ t: 0 }, a)), dur, loop, handKey);
      const g = src['f' + s]; if (g) c.G[i] = vtrack((Array.isArray(g) && typeof g[0] === 'object' ? g : [[0, g]]).map(a => Array.isArray(a) ? { t: a[0], v: a[1], e: a[2] || 'io' } : a), dur, loop, a => { const x = shapeOf(a.v), o = new F(NS + 1 + NW); o.set(x); return o; });
      const f = src['foot' + s]; if (f) c.P[i] = footTrack(arr(f), dur, loop); });
    c.slip = src.slip ? track(src.slip, dur, loop) : null; c.pit = src.pitch ? track(src.pitch, dur, loop) : null; c.glance = src.glance ? track(src.glance, dur, loop) : null; c.off = src.offer ? track(src.offer, dur, loop) : null; c.wl = src.wristMax ? [1, 2, 3].map(j => track(src.wristMax.map(k => [k[0], k[j], 'l']), dur, loop)) : null;
    c.dt = [src.dL || null, src.dR || null]; // what is in the hand: [[t, 'none'|'spares'|'grip'|'fist'|prop name]]
    return c;
  }

  /* ---------- a figure ---------- */
  // rest(name) -> [px,py,pz, qx,qy,qz,qw] canonical metres, or null; par(name) -> parent bone name or null; M = the measured proxies (rigs.json row)
  const BODY = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  const NAMES = BODY.slice(); ['Left', 'Right'].forEach(s => FING.forEach(f => [1, 2, 3].forEach(j => NAMES.push(s + 'Hand' + f + j)))); ['Left', 'Right'].forEach(s => { NAMES.push(s + 'ArmTwist', s + 'ForeArmTwist'); });
  const N = NAMES.length, IX = {}; NAMES.forEach((n, i) => IX[n] = i);
  const PAR = { Hips: null, Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck' }; ['Left', 'Right'].forEach(s => { PAR[s + 'Shoulder'] = 'Spine2'; PAR[s + 'Arm'] = s + 'Shoulder'; PAR[s + 'ForeArm'] = s + 'Arm'; PAR[s + 'Hand'] = s + 'ForeArm'; PAR[s + 'ArmTwist'] = s + 'Arm'; PAR[s + 'ForeArmTwist'] = s + 'ForeArm'; PAR[s + 'UpLeg'] = 'Hips'; PAR[s + 'Leg'] = s + 'UpLeg'; PAR[s + 'Foot'] = s + 'Leg'; PAR[s + 'ToeBase'] = s + 'Foot'; FING.forEach(f => { PAR[s + 'Hand' + f + 1] = s + 'Hand'; PAR[s + 'Hand' + f + 2] = s + 'Hand' + f + 1; PAR[s + 'Hand' + f + 3] = s + 'Hand' + f + 2; }); });
  const PI = NAMES.map(n => PAR[n] == null ? -1 : IX[PAR[n]]);
  const sub = (a, b) => new F([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), nv = v => { nrm(v, 0); return v; };
  function rig(rest, M, opt) {
    opt = opt || {}; const g = { has: new Uint8Array(N), rp: new F(N * 3), rq: new F(N * 4), M, off: new F(N * 3), lq: new Float32Array(N * 4), hip: new F(3), wp: new F(N * 3), wq: new F(N * 4), dq: new F(N * 4), key: opt.key || '' };
    NAMES.forEach((n, i) => { let r = rest(n); if (!r && /Twist$/.test(n)) { const b = rest(n.replace('Twist', '')); r = null; } g.has[i] = r ? 1 : 0; if (r) { for (let k = 0; k < 3; k++) g.rp[i * 3 + k] = r[k]; for (let k = 0; k < 4; k++) g.rq[i * 4 + k] = r[3 + k]; qn(g.rq, i * 4); } else { g.rq[i * 4 + 3] = 1; const p = PI[i]; if (p >= 0) for (let k = 0; k < 3; k++) g.rp[i * 3 + k] = g.rp[p * 3 + k]; if (p >= 0) for (let k = 0; k < 4; k++) g.rq[i * 4 + k] = g.rq[p * 4 + k]; } });
    const P = n => g.rp.subarray(IX[n] * 3, IX[n] * 3 + 3), dist = (a, b) => len(sub(P(a), P(b)), 0);
    for (let i = 1; i < N; i++) { const p = PI[i]; for (let k = 0; k < 3; k++) g.off[i * 3 + k] = g.rp[i * 3 + k] - g.rp[p * 3 + k]; }
    // legs
    const ey = M.hs || 1; g.leg = dist('LeftUpLeg', 'LeftLeg') + dist('LeftLeg', 'LeftFoot'); g.hw = Math.abs(P('LeftUpLeg')[0] - P('RightUpLeg')[0]) / 2; g.cx = (P('LeftUpLeg')[0] + P('RightUpLeg')[0]) / 2;
    g.hands = g.has[IX.RightForeArmTwist] ? handSet(API.HANDS, g.key) : null;
    g.S = ['Left', 'Right'].map((s, i) => { const m = i ? -1 : 1, hd = g.hands && g.hands[i], h0 = M[i ? 'hR' : 'hL'], hm = hd ? Object.assign({}, h0, { f: hd.x, n: hd.y, len: hd.len }) : h0, fm = M[i ? 'fR' : 'fL'], o = { s, m, U: IX[s + 'UpLeg'], K: IX[s + 'Leg'], A: IX[s + 'Foot'], T: IX[s + 'ToeBase'], C: IX[s + 'Shoulder'], Ar: IX[s + 'Arm'], Fo: IX[s + 'ForeArm'], H: IX[s + 'Hand'], At: IX[s + 'ArmTwist'], Ft: IX[s + 'ForeArmTwist'] };
      o.l1 = dist(s + 'UpLeg', s + 'Leg'); o.l2 = dist(s + 'Leg', s + 'Foot'); o.a1 = dist(s + 'Arm', s + 'ForeArm'); o.a2 = dist(s + 'ForeArm', s + 'Hand'); o.arm = o.a1 + o.a2;
      const f = new F(4), side = new F([0, 0, 1]); // rest frames
      o.fu = new F(4); fr(o.fu, 0, nv(sub(P(s + 'Leg'), P(s + 'UpLeg'))), 0, side, 0); o.fk = new F(4); fr(o.fk, 0, nv(sub(P(s + 'Foot'), P(s + 'Leg'))), 0, side, 0);
      o.du = nv(sub(P(s + 'ForeArm'), P(s + 'Arm'))); o.df = nv(sub(P(s + 'Hand'), P(s + 'ForeArm'))); const bk = new F([0, 0, -1]); o.fa = new F(4); fr(o.fa, 0, o.du, 0, bk, 0); o.ff = new F(4); fr(o.ff, 0, o.df, 0, bk, 0);
      o.hf = nv(new F(hm.f)); o.hn = new F(hm.n); const d = dot(o.hf, 0, o.hn, 0); for (let k = 0; k < 3; k++) o.hn[k] -= o.hf[k] * d; nrm(o.hn, 0); o.fh = new F(4); fr(o.fh, 0, o.hf, 0, o.hn, 0);
      // rest twist of the hand against the forearm: the palm normal with a straight wrist, thumb-up = 0
      o.palm = hm.palm * ey; o.hlen = hm.len * ey; o.tp = hm.tp * ey; o.tb = hm.tb * ey; o.hwid = hm.w * ey; o.toe = fm.toe; o.heel = Math.max(.05, fm.heel); o.fyaw = fm.yaw; o.ank = P(s + 'Foot')[1]; o.ax = P(s + 'Foot')[0]; o.az = P(s + 'Foot')[2]; o.ball = Math.max(.06, P(s + 'ToeBase')[2] - P(s + 'Foot')[2]); o.ballx = P(s + 'ToeBase')[0] - P(s + 'Foot')[0];
      o.footx = o.ax - g.cx; o.r1 = M[i ? 'aR' : 'aL'][0]; o.r2 = M[i ? 'aR' : 'aL'][1];
      // fingers: bend axis in world rest = across the hand, from the palm normal; what the bind pose already bends is taken off
      const lat = new F(3); crs(lat, 0, o.hf, 0, o.hn, 0); nrm(lat, 0); o.F = FING.map((fn, fi) => { const js = [1, 2, 3].map(j => IX[s + 'Hand' + fn + j]); const e = rest(s + 'Hand' + fn + '4'); const seg = []; let prev = null;
        for (let j = 0; j < 3; j++) { const a = js[j]; if (!g.has[a]) return null; let dv; if (j < 2 && g.has[js[j + 1]]) dv = sub(g.rp.subarray(js[j + 1] * 3, js[j + 1] * 3 + 3), g.rp.subarray(a * 3, a * 3 + 3)); else if (e) dv = sub(e, g.rp.subarray(a * 3, a * 3 + 3)); else dv = prev; if (len(dv, 0) < 1e-5) dv = prev || new F(o.hf); dv = nv(new F(dv)); prev = dv; seg.push(dv); }
        const fl = seg.map(v => Math.atan2(dot(v, 0, o.hn, 0), dot(v, 0, o.hf, 0)) / D), ab = Math.atan2(-m * dot(seg[0], 0, lat, 0), dot(seg[0], 0, o.hf, 0)) / D; return { js, rest: [fl[0], fl[1] - fl[0], fl[2] - fl[1]], ab, seg }; });
      o.lat = lat; return o; });
    g.end = {}; ['Left', 'Right'].forEach(q => FING.forEach(f => { const e = rest(q + 'Hand' + f + '4'), i = IX[q + 'Hand' + f + 3]; if (e && g.has[i]) g.end[q + f] = Math.hypot(e[0] - g.rp[i * 3], e[1] - g.rp[i * 3 + 1], e[2] - g.rp[i * 3 + 2]); })); g.arm = g.S[0].arm; g.sh = dist('LeftArm', 'RightArm') / 2; g.shy = (P('LeftArm')[1] + P('RightArm')[1]) / 2; g.shz = (P('LeftArm')[2] + P('RightArm')[2]) / 2; g.shx = (P('LeftArm')[0] + P('RightArm')[0]) / 2;
    const hs = M.headS || 1; g.hc = new F(M.head.c.map(x => x * hs)); g.hr = new F(M.head.r.map(x => x * hs)); g.hmap = new F(M.head.map.map(x => x * hs)); g.face = FP.map(n => new F(M.face[n].map(x => x * hs)));
    g.tor = M.torso; g.heavy = cl((Math.max(M.torso.s[2], M.torso.s[5], M.torso.s[8]) - .22) * .45, 0, .035); /* big men stand and walk wider */ g.hipP = opt.hipParentQ || new F([0, 0, 0, 1]); g.c = new F(NC); g.st = state(); g.iz = null; g.lend = 0; g.gw = 0; g.ls = new F(3); g.ask = new F(3); g.cz = new F([1, 1]); g.rec = { p: new F(6), q: new F(8), s: new F(2), b: new F(6), c: new F(8), s0: new F(2) }; return g;
  }
  const AZ = 24, EL = 9;
  // the head's surface distance from its centre in a direction (measured, hair included)
  const _R = new F(1); function headRa(g, v, i) { const x = v[i], y = v[i + 1], z = v[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1, q = y / l, e = (Math.asin(q < -1 ? -1 : q > 1 ? 1 : q) / D + 80) / 20, a = (Math.atan2(x, z) / D + 180) / 15, e0 = e < 0 ? 0 : e >= EL - 2 ? EL - 2 : e | 0, a0 = Math.floor(a), u = e - e0 < 0 ? 0 : e - e0 > 1 ? 1 : e - e0, v1 = a - a0, m = g.hmap, A = ((a0 % AZ) + AZ) % AZ, B = (A + 1) % AZ; _R[0] = (m[e0 * AZ + A] * (1 - v1) + m[e0 * AZ + B] * v1) * (1 - u) + (m[(e0 + 1) * AZ + A] * (1 - v1) + m[(e0 + 1) * AZ + B] * v1) * u; } // result in _R
  const _hv = new F(3); function headR(g, x, y, z) { _hv[0] = x; _hv[1] = y; _hv[2] = z; headRa(g, _hv, 0); return _R[0]; }
  // torso cross section at a rest height: [front, back, half width]
  const _T = new F(3), _ty = new F(1); function torsoAt(g, y) { _ty[0] = y; return torsoA(g); }
  function torsoA(g) { const t = g.tor; let u = (_ty[0] - t.y0) / (t.y1 - t.y0) * 8; u = u < 0 ? 0 : u > 7.999 ? 7.999 : u; const i = u | 0, f = u - i; for (let k = 0; k < 3; k++) _T[k] = t.s[i * 3 + k] * (1 - f) + t.s[(i + 1) * 3 + k] * f; return _T; }

  /* ---------- the solved state of one figure ---------- */
  function state() { return { c: new F(NC), hp: new F(6), hq: new F(8), sw: new F(2), cz: new F(2), foot: new F(14), fing: new F(NS * 2), fw: new F(NW * 2), grip: new F(2), slip: 1, pitch: 6, next: 1, offer: 0, plant: new F(2) }; }
  const FOOT = 7, MASK = { legs: 1, L: 2, R: 4, chest: 8, head: 16 }, CB = CH.map(c => /^(p|rx|rz|rw)/.test(c) ? 1 : /^s[uf]$/.test(c) ? 2 : /^r[uf]$/.test(c) ? 4 : /^c/.test(c) ? 8 : /^h|look/.test(c) ? 16 : 0);
  // sample a performance's controls at time t into st (scalars, feet, fingers). Hands are resolved later, once the body they sit on is posed
  function sample(p, t, st, keep, skip) {
    if (p.loop) { t %= p.dur; if (t < 0) t += p.dur; } else t = cl(t, 0, p.dur); const c = st.c; if (!keep) { c.fill(0); c[CI.br] = 1; c[CI.hn] = 1; }
    for (let i = 0; i < p.ch.length; i++) { const k = p.ch[i], id = k[0]; if (skip && (skip & CB[id])) continue; const lag = id >= 6 && id <= 8 ? p.lag.chest : id >= 9 && id <= 11 ? p.lag.head : 0; let tt = t - lag; if (lag && p.loop && tt < 0) tt += p.dur; c[id] = ev(k[1], tt); }
    if (p.off) st.offer = ev(p.off, t); else if (!keep) st.offer = 0; if (p.slip) st.slip = ev(p.slip, t); else if (!keep) st.slip = 1; if (p.pit) st.pitch = ev(p.pit, t); else if (!keep) st.pitch = 6;
    for (let i = 0; i < 2; i++) { const f = skip & 1 ? null : p.P[i], o = i * FOOT; if (f) { for (let k = 0; k < FOOT; k++) st.foot[o + k] = ev(f[k], t); st.foot[o + 2] = Math.max(0, st.foot[o + 2]); st.plant[i] = st.foot[o + 5] > .999 ? 1 : 0; } else if (!keep) { st.foot[o] = 1; st.foot[o + 1] = 0; st.foot[o + 2] = 0; st.foot[o + 3] = 12; st.foot[o + 4] = 0; st.foot[o + 5] = 1; st.foot[o + 6] = 0; st.plant[i] = 1; }
      const q = skip & (i ? 4 : 2) ? null : p.G[i], z = i * NS; if (q) { kw(q, t); const a = q.K[KW.i0], b = q.K[KW.i1], d = q.K[KW.i2], e = q.K[KW.i3]; for (let k = 0; k < NS; k++) st.fing[z + k] = a[k] * KW.w0 + b[k] * KW.w1 + d[k] * KW.w2 + e[k] * KW.w3; st.grip[i] = a[NS] * KW.w0 + b[NS] * KW.w1 + d[NS] * KW.w2 + e[NS] * KW.w3; for (let k = 0, y = i * NW, n = NS + 1; k < NW; k++, n++) st.fw[y + k] = a[n] * KW.w0 + b[n] * KW.w1 + d[n] * KW.w2 + e[n] * KW.w3; } else if (!keep) { for (let k = 0; k < NS; k++) st.fing[z + k] = SHAPE.relax[k]; for (let k = 0; k < NW; k++) st.fw[i * NW + k] = k === 0 ? 1 : 0; st.grip[i] = 0; } }
    return t;
  }
  /* pose the trunk, legs and head from st.c / st.foot. ext: optional {hp, hw, hr} additions (look-at, bobble) in degrees */
  const _a = new F(3), _b = new F(3), _c = new F(3), _d = new F(3), _e = new F(3), _g = new F(3), _h = new F(3), _i = new F(3), _q = new F(4), _r = new F(4), _s = new F(4), _t = new F(4), _u = new F(4);
  const setD = (g, i, q, j) => { for (let k = 0; k < 4; k++) g.dq[i * 4 + k] = q[j + k]; qm(g.wq, i * 4, g.dq, i * 4, g.rq, i * 4); };
  const place = (g, i) => { const p = PI[i]; qv(g.wp, i * 3, g.dq, p * 4, g.off, i * 3); for (let k = 0; k < 3; k++) g.wp[i * 3 + k] += g.wp[p * 3 + k]; };
  // two bones from S to E: returns the mid joint in o. Soft near full stretch so a knee or elbow never snaps straight
  function ik(o, S, si, E, ei, l1, l2, pole) { for (let k = 0; k < 3; k++) _g[k] = E[ei + k] - S[si + k]; let l = Math.sqrt(_g[0] * _g[0] + _g[1] * _g[1] + _g[2] * _g[2]) || 1; nrm(_g, 0); const mx = l1 + l2, so = mx * .035; if (l > mx - so) { const x = (l - (mx - so)) / so; l = mx - so + so * (1 - Math.exp(-x)) * .97; } const mn = Math.abs(l1 - l2) + mx * .1; if (l < mn) l = mn; for (let k = 0; k < 3; k++) E[ei + k] = S[si + k] + _g[k] * l; const d = dot(pole, 0, _g, 0); for (let k = 0; k < 3; k++) _h[k] = pole[k] - _g[k] * d; if (len(_h, 0) < 1e-5) { _h[0] = 0; _h[1] = -_g[2]; _h[2] = _g[1]; } nrm(_h, 0); const ca = cl((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), sa = Math.sqrt(1 - ca * ca); for (let k = 0; k < 3; k++) o[k] = S[si + k] + _g[k] * ca * l1 + _h[k] * sa * l1; }
  const bone = (g, i, frRest, dir, pole) => { fr(_q, 0, dir, 0, pole, 0); _r[0] = -frRest[0]; _r[1] = -frRest[1]; _r[2] = -frRest[2]; _r[3] = frRest[3]; qm(_s, 0, _q, 0, _r, 0); setD(g, i, _s, 0); };
  function footAt(g, st, i, W) { // where the ankle has to be for this foot, and the foot's own turn -> _d (ankle), _u (foot delta quat), W = world override or null
    const S = g.S[i], o = i * FOOT, f = st.foot, m = S.m, yaw = f[o + 3] * m, pit = f[o + 4]; let x = g.cx + m * (f[o] * Math.abs(S.footx) + g.heavy), z = S.az + f[o + 1] * g.leg, y = f[o + 2] * g.leg; if (W) { x = W[0]; z = W[1]; }
    const dy = yaw - S.fyaw * 1; eul(_u, 0, 0, dy, 0); // rest foot already points out by fyaw
    const piv = pit >= 0 ? S.ball : -S.heel * .75, th = pit * D; _a[0] = pit >= 0 ? S.ballx : 0; _a[1] = 0; _a[2] = piv; // pivot point on the floor, from the ankle's ground point
    qv(_b, 0, _u, 0, _a, 0); qa(_t, 0, 1, 0, 0, th); const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D); qa(_t, 0, cy, 0, -sy, th); qm(_u, 0, _t, 0, _u, 0);
    _c[0] = -_a[0]; _c[1] = S.ank; _c[2] = -_a[2]; qv(_d, 0, _u, 0, _c, 0); _d[0] += x + _b[0]; _d[1] += y; _d[2] += z + _b[2]; return pit; }
  function trunk(g, st, ext) {
    const c = st.c, L = g.leg; eul(_q, 0, c[CI.pp], c[CI.pw], c[CI.pr]); setD(g, 0, _q, 0); g.wp[0] = g.rp[0] + c[CI.px] * L; g.wp[1] = g.rp[1] + c[CI.py] * L; g.wp[2] = g.rp[2] + c[CI.pz] * L;
    // the hips come down (never up) until both planted feet are within reach
    let drop = 0; const T = g.tmpF || (g.tmpF = [new F(8), new F(8)]); for (let i = 0; i < 2; i++) { const S = g.S[i], pit = footAt(g, st, i, st.wf && st.wf[i]); const Q = T[i]; Q[0] = _d[0]; Q[1] = _d[1]; Q[2] = _d[2]; for (let k = 0; k < 4; k++) Q[3 + k] = _u[k]; Q[7] = pit; qv(_a, 0, g.dq, 0, g.off, S.U * 3); for (let k = 0; k < 3; k++) _a[k] += g.wp[k]; const dx = _a[0] - Q[0], dz = _a[2] - Q[2], mx = (S.l1 + S.l2) * .985, hh = dx * dx + dz * dz, ny = hh < mx * mx ? Q[1] + Math.sqrt(mx * mx - hh) : Q[1] + .05; if (st.foot[i * FOOT + 2] < .02) drop = Math.max(drop, _a[1] - ny); }
    g.wp[1] -= drop; g.drop = drop;
    for (let i = 0; i < 2; i++) { const S = g.S[i], Q = T[i]; place(g, S.U); const yaw = st.foot[i * FOOT + 3] * S.m; // knee over the foot, a little out
      qv(_e, 0, g.dq, 0, Z1, 0); const ky = (yaw * .75 + (Math.atan2(_e[0], _e[2]) / D) * .25 + S.m * 4) * D; _i[0] = Math.sin(ky); _i[1] = .12; _i[2] = Math.cos(ky); const kn = _c; ik(kn, g.wp, S.U * 3, Q, 0, S.l1, S.l2, _i); for (let k = 0; k < 3; k++) { _a[k] = kn[k] - g.wp[S.U * 3 + k]; _b[k] = Q[k] - kn[k]; } nrm(_a, 0); nrm(_b, 0); bone(g, S.U, S.fu, _a, _i); place(g, S.K); bone(g, S.K, S.fk, _b, _i); place(g, S.A); for (let k = 0; k < 4; k++) _u[k] = Q[3 + k]; setD(g, S.A, _u, 0); place(g, S.T);
      // toes stay on the floor when the heel lifts
      const pit = Q[7], bend = (pit > 0 ? -pit * .9 : 0) + st.foot[i * FOOT + 6]; const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D); qa(_t, 0, cy, 0, -sy, bend * D); qm(_t, 0, _t, 0, _u, 0); setD(g, S.T, _t, 0); }
    // spine: the chest turn is shared up the back, a little more at the top
    const W = SPW; let ap = 0, aw = 0, ar = 0; for (let j = 0; j < 3; j++) { ap += c[CI.cp] * W[j]; aw += c[CI.cw] * W[j]; ar += c[CI.cr] * W[j]; eul(_r, 0, ap, aw, ar); qm(_s, 0, _q0(g), 0, _r, 0); place(g, 1 + j); setD(g, 1 + j, _s, 0); }
    // head: aimed in the figure's own frame (so it stays level while the body works), eased back to the chest by hn < 1, limited against the chest
    const k = c[CI.hn], e = ext || ZE; eul(_r, 0, c[CI.hp], c[CI.hw], c[CI.hr]); if (k < 1) { eul(_t, 0, c[CI.hp], c[CI.hw], c[CI.hr]); qm(_t, 0, g.dq, 12, _t, 0); qnl(_r, 0, _t, 0, _r, 0, Math.max(0, k)); }
    if (e.w) { eul(_t, 0, e.p, e.y, e.r); qnl(_r, 0, _r, 0, _t, 0, e.w); } if (e.bp || e.br || e.by) { eul(_t, 0, e.bp, e.by, e.br); qm(_r, 0, _r, 0, _t, 0); }
    qmc(_t, 0, g.dq, 12, _r, 0); lim(_t, 46, 78, 34); // against the chest
    qnl(_s, 0, Q1, 0, _t, 0, .42); qm(_s, 0, g.dq, 12, _s, 0); place(g, 4); setD(g, 4, _s, 0); qm(_s, 0, g.dq, 12, _t, 0); place(g, 5); setD(g, 5, _s, 0);
  }
  const SPW = [.24, .34, .42], FAB = [1, .15, -.6, -1.35], Z1 = new F([0, 0, 1]), Q1 = new F([0, 0, 0, 1]), ZE = { w: 0, bp: 0, br: 0, by: 0 }, _qq = new F(4), _q0 = g => { for (let k = 0; k < 4; k++) _qq[k] = g.dq[k]; return _qq; };
  // clamp a relative turn: pitch, yaw, roll (degrees) with a soft shoulder
  const soft = (x, m) => { const a = Math.abs(x); if (a <= m * .8) return x; const s = m * .2; return Math.sign(x) * (m * .8 + s * (1 - Math.exp(-(a - m * .8) / s))); };
  function lim(q, mp, my, mr) { // read Y*X*Z angles back
    const x = q[0], y = q[1], z = q[2], w = q[3], m12 = 2 * (y * z - x * w), p = Math.asin(cl(-m12, -1, 1)), yw = Math.atan2(2 * (x * z + y * w), 1 - 2 * (x * x + y * y)), r = -Math.atan2(2 * (x * y + z * w), 1 - 2 * (x * x + z * z)); eul(q, 0, soft(p / D, mp), soft(yw / D, my), soft(r / D, mr)); }

  /* hands. A hand key gives a point (palm, wrist, fingertips or fist) in a space and, optionally, where the fingers point (f) and the palm faces (n). Side values are written for "out" = away from the body, so left and right read the same.
     u: from the shoulder, in ARM lengths, axes of the figure turned with the chest's yaw only | s: the same but riding the chest fully | m: from between the shoulders, x = gap to the midline in metres (clapping), y z in arm lengths
     e: the throwing arm by its joints, for a still elbow: [upper arm above level, out to the side, forearm from upright toward the front] in degrees, axes of the ROOM (the root faces the board)
     g: the pinch: this hand's solved dart grip exactly on the next spare in the other fist, [m drawn out along the dart, m above it, 0], f = the way the fingers point (the rest of the hand follows from the grip)
     c: on the shirt: [deg round from the front toward this side, height 0 belt..1 collar, gap m] | h: on the head: [deg round, deg up, gap m], or at:'mouth'.. + [side, up, gap] m | r: the room: metres from the figure's root [side out, up, fwd] scaled by height | o: the other palm, offset m | p: thigh/pocket: [deg round, down the thigh 0..1, gap] | w: world goal set by the game */
  const _hp = new F(3), _hq = new F(4), _n = new F(3), _f = new F(3), _o = new F(3), _w = new F(3), _x = new F(3), _y = new F(3);
  function yawOf(g, i, o) { qv(o, 0, g.dq, i * 4, Z1, 0); const a = Math.atan2(o[0], o[2]); qa(o === _e ? _t : _t, 0, 0, 1, 0, a); return _t; }
  // surface point of the trunk: angle round (deg, + = his left), rest height y -> pos _w, normal _n (world)
  function torsoPt(g, ang, y, gap) { const s = torsoAt(g, y), a = ang * D, fz = Math.cos(a), fx = Math.sin(a), rz = fz >= 0 ? s[0] : s[1], rx = s[2], t = 1 / Math.sqrt((fx / rx) * (fx / rx) + (fz / rz) * (fz / rz)); _n[0] = fx / rx / rx; _n[1] = 0; _n[2] = fz / rz / rz; nrm(_n, 0); const u = cl((y - g.rp[IX.Spine * 3 + 1]) / (g.rp[IX.Neck * 3 + 1] - g.rp[IX.Spine * 3 + 1]), 0, 1), b = u < .2 ? 0 : u < .5 ? 2 : 3, ref = b * 3; // which spine bone carries this height
    _w[0] = g.rp[0] + fx * t + _n[0] * gap - g.rp[ref]; _w[1] = y - g.rp[ref + 1]; _w[2] = 0 + fz * t + _n[2] * gap - g.rp[ref + 2]; qv(_w, 0, g.dq, b * 4, _w, 0); for (let k = 0; k < 3; k++) _w[k] += g.wp[ref + k]; qv(_n, 0, g.dq, b * 4, _n, 0); }
  // one key -> wrist position _hp and turn _hq (world). S = side, wantAuto: orientation comes from the arm
  function keyPose(g, st, S, i, k, other) {
    const m = S.m, C = 3 * 4, A = g.arm, p = k.p, sh = _x; let rot = null; qv(sh, 0, g.dq, C, SHO(g, S), 0); for (let q = 0; q < 3; q++) sh[q] += g.wp[9 + q]; // the shoulder joint with the collar bone at rest, on the posed chest
    let sp = k.sp, base = null; qv(_e, 0, g.dq, C, Z1, 0); const cy = Math.atan2(_e[0], _e[2]); qa(_t, 0, 0, 1, 0, cy); // chest yaw only
    if (sp === 0 || sp === 2) rot = _t; else if (sp === 1) { for (let q = 0; q < 4; q++) _t[q] = g.dq[C + q]; rot = _t; } else if (sp === 5 || sp === 7) { rot = null; } else rot = _t;
    if (sp === 0 || sp === 1) { _hp[0] = m * p[0] * A; _hp[1] = p[1] * A; _hp[2] = p[2] * A; qv(_hp, 0, rot, 0, _hp, 0); for (let q = 0; q < 3; q++) _hp[q] += sh[q]; }
    else if (sp === 2) { _o[0] = g.shx - g.rp[9]; _o[1] = g.shy - g.rp[10]; _o[2] = g.shz - g.rp[11]; qv(_o, 0, g.dq, C, _o, 0); _hp[0] = m * p[0]; _hp[1] = p[1] * A; _hp[2] = p[2] * A; qv(_hp, 0, rot, 0, _hp, 0); for (let q = 0; q < 3; q++) _hp[q] += _o[q] + g.wp[9 + q]; }
    else if (sp === 3 || sp === 8) { const y = sp === 3 ? g.rp[1] + (g.rp[13] - g.rp[1]) * p[1] : g.rp[1]; torsoPt(g, m * p[0], y, p[2]); if (sp === 8) { _w[1] -= p[1] * S.l1; } for (let q = 0; q < 3; q++) _hp[q] = _w[q]; }
    else if (sp === 4) { const hc = g.hc; if (k.at >= 0) { const f = g.face[k.at]; _w[0] = f[0] + m * p[0]; _w[1] = f[1] + p[1]; _w[2] = f[2] + p[2]; } else { const a = m * p[0] * D, e = p[1] * D, x = Math.sin(a) * Math.cos(e), y = Math.sin(e), z = Math.cos(a) * Math.cos(e), r = headR(g, x, y, z) + p[2]; _w[0] = hc[0] + x * r; _w[1] = hc[1] + y * r; _w[2] = hc[2] + z * r; } qv(_hp, 0, g.dq, 20, _w, 0); for (let q = 0; q < 3; q++) _hp[q] += g.wp[15 + q]; }
    else if (sp === 5) { const s = g.shy / 1.02; _hp[0] = m * p[0] * s; _hp[1] = p[1] * s; _hp[2] = p[2] * s; }
    else if (sp === 6 && other) { for (let q = 0; q < 3; q++) _w[q] = p[q]; _w[0] *= m; qv(_hp, 0, _t, 0, _w, 0); for (let q = 0; q < 3; q++) _hp[q] += other[q]; }
    else if (sp === 7) { const w = st.goal && st.goal[i]; for (let q = 0; q < 3; q++) _hp[q] = (w ? w[q] : sh[q]) + p[q]; }
    if (!k.auto) { // explicit hand frame: chest-yaw axes (or the head's / room's own)
      _f[0] = k.f[0] * m; _f[1] = k.f[1]; _f[2] = k.f[2]; _n[0] = k.n[0] * m; _n[1] = k.n[1]; _n[2] = k.n[2]; if (sp === 4) { qv(_f, 0, g.dq, 20, _f, 0); qv(_n, 0, g.dq, 20, _n, 0); } else if (sp === 1) { qv(_f, 0, g.dq, C, _f, 0); qv(_n, 0, g.dq, C, _n, 0); } else if (sp !== 5 && sp !== 7) { qa(_t, 0, 0, 1, 0, cy); qv(_f, 0, _t, 0, _f, 0); qv(_n, 0, _t, 0, _n, 0); }
      fr(_hq, 0, _f, 0, _n, 0); } else { _hq[0] = _hq[1] = _hq[2] = 0; _hq[3] = 1; }
  }
  const _sh = new F(3); function SHO(g, S) { for (let k = 0; k < 3; k++) _sh[k] = g.rp[S.Ar * 3 + k] - g.rp[9 + k]; return _sh; }
  // the point on the hand a key speaks about, from the wrist, for a hand frame quaternion q (f = x axis, n = y axis)
  const PO = new F(3); function ptOff(S, pt, q, o) { const pl = S.palm; PO[2] = 0; if (pt === 0) { PO[0] = pl * .78; PO[1] = S.tp * .45; } else if (pt === 1) { PO[0] = 0; PO[1] = 0; } else if (pt === 2) { PO[0] = S.hlen * .96; PO[1] = S.tp * .3; } else { PO[0] = pl * .95; PO[1] = S.tp * .5; } qv(o, 0, q, 0, PO, 0); }
  const NAT = new F(3), POL = new F(3), AQ = new F(4), HQ = new F(4), WR = new F(3), EL_ = new F(3), KP = new F(12), KQ = new F(16), SHJ = new F(3), DU = new F(3), DF = new F(3), OF = new F(3);
  function arm(g, st, tr, t, i, other, over) {
    const S = g.S[i], m = S.m, c = st.c, C = 12;
    let sw = 0, cz = 1, wa = 1, tw = 0, fl = 0, dv = 0, pt0 = 0; // blended key values
    if (tr) { kw(tr, t); g.we = 0; g.mix = 0; g.gw = 0; _ang[0] = _ang[1] = _ang[2] = 0; const id = _id, w = _w4; id[0] = KW.i0; id[1] = KW.i1; id[2] = KW.i2; id[3] = KW.i3; w[0] = KW.w0; w[1] = KW.w1; w[2] = KW.w2; w[3] = KW.w3; WR[0] = WR[1] = WR[2] = 0; OF[0] = OF[1] = OF[2] = 0; wa = 0; cz = 0; let have = 0; // position in key space, then the hand frame, then the wrist
      const pw = _w5; pw[0] = pw[1] = pw[2] = pw[3] = 0;
      { let e = 0, n = 0; g.ew = 0; for (let j = 0; j < 4; j++) if (Math.abs(w[j]) >= 1e-9) { n++; if (tr.K[id[j]].sp === 9) { e++; g.ew += w[j]; } } g.mix = e && e < n ? 1 : 0; }
      for (let j = 0; j < 4; j++) { if (Math.abs(w[j]) < 1e-9) continue; const k = tr.K[id[j]]; if (k.sp === 10) { g.gw += w[j]; pinchAt(g, st, k, _hp, _hq); for (let q = 0; q < 3; q++) WR[q] += _hp[q] * w[j]; } else if (k.sp === 9) { g.we += w[j]; for (let q = 0; q < 3; q++) _ang[q] += k.p[q] * w[j]; _hq[0] = _hq[1] = _hq[2] = 0; _hq[3] = 1; } else { keyPose(g, st, S, i, k, other); for (let q = 0; q < 3; q++) WR[q] += _hp[q] * w[j]; } sw += k.sw * w[j]; cz += k.cz * w[j]; tw += k.tw * w[j]; fl += k.fl * w[j]; dv += k.dv * w[j]; pw[k.sp >= 9 ? 1 : k.pt] += w[j]; const ww = cl(w[j], 0, 1); if (!k.auto) { if (!have) { for (let q = 0; q < 4; q++) HQ[q] = _hq[q]; have = ww; } else { have += ww; qnl(HQ, 0, HQ, 0, _hq, 0, ww / have); } } else wa += ww; }
      if (KW.u >= 0 && tr.K[KW.i2].arc) { const c2 = tr.K[KW.i2].arc, h = Math.sin(Math.PI * KW.u), b = h * h * g.arm; _hp[0] = m * c2[0] * b; _hp[1] = c2[1] * b; _hp[2] = c2[2] * b; for (let q = 0; q < 3; q++) WR[q] += _hp[q]; } // the path of an eased move bows by this much at its middle (out, up, forward, arm lengths)
      cz = cl(cz, 0, 1); g.cz[i] = cz; wa = have ? cl(wa / (wa + have), 0, 1) : 1; } else { for (let q = 0; q < 3; q++) WR[q] = over[q]; }
    if (g.we > 1e-6 || g.mix) { qv(SHJ, 0, g.dq, C, SHO(g, S), 0); for (let q = 0; q < 3; q++) SHJ[q] += g.wp[9 + q]; if (g.mix) mixJ(S, tr, WR); else byJoints(S, _ang, g.we, WR); }
    // collar bone: comes up and round as the hand goes up or across
    qv(SHJ, 0, g.dq, C, SHO(g, S), 0); for (let q = 0; q < 3; q++) SHJ[q] += g.wp[9 + q];
    const up = cl((WR[1] - SHJ[1]) / S.arm, -1, 1.2), sU = (up > -.2 ? (up + .2) * 17 : 0) + c[i ? CI.ru : CI.su], sF = c[i ? CI.rf : CI.sf]; qa(_r, 0, 0, 0, 1, m * sU * D); qa(_t, 0, 0, 1, 0, -m * sF * D); qm(_r, 0, _t, 0, _r, 0); qm(_s, 0, g.dq, C, _r, 0); place(g, S.C); setD(g, S.C, _s, 0); place(g, S.Ar); for (let q = 0; q < 3; q++) SHJ[q] = g.wp[S.Ar * 3 + q];
    qv(_e, 0, g.dq, C, Z1, 0); const cy = Math.atan2(_e[0], _e[2]); _cy[0] = cy; qa(_t, 0, 0, 1, 0, cy); NAT[0] = m * .62; NAT[1] = -.78; NAT[2] = -.42; qv(NAT, 0, _t, 0, NAT, 0); // natural elbow: down, out and a little back
    const pts = _w5; if (g.we > 1e-6 || g.mix) { for (let q = 0; q < 3; q++) WR[q] -= _js[q]; if (g.mix) mixJ(S, tr, WR); else byJoints(S, _ang, g.we, WR); }
    for (let it = 0; it < 4; it++) {
      // wrist from the hand point (the hand frame may come from the arm itself, hence the passes)
      if (it === 0) for (let q = 0; q < 4; q++) AQ[q] = HQ[q]; if (tr) { if (it === 0 && wa > .5) { OF[0] = OF[1] = OF[2] = 0; for (let q = 0; q < 3; q++) _a[q] = WR[q] - SHJ[q]; nrm(_a, 0); const r = (pts[0] * S.palm * .78 + pts[2] * S.hlen * .96 + pts[3] * S.palm * .95); for (let q = 0; q < 3; q++) OF[q] = _a[q] * r; } else { OF[0] = OF[1] = OF[2] = 0; for (let j = 0; j < 4; j++) if (pts[j]) { ptOff(S, j, AQ, _b); for (let q = 0; q < 3; q++) OF[q] += _b[q] * pts[j]; } } } else OF[0] = OF[1] = OF[2] = 0;
      for (let q = 0; q < 3; q++) g.wp[S.H * 3 + q] = WR[q] - OF[q];
      if (it === 3) { const R = g.rec, o = i * 3; for (let q = 0; q < 3; q++) _b[q] = g.wp[S.H * 3 + q] - g.wp[9 + q]; qvi(R.b, o, g.dq, C, _b, 0); qmc(R.c, i * 4, g.dq, C, AQ, 0); R.s0[i] = sw; } // before any join or push: what this clip asks for
      if (it === 3 && g.iz) { const I = g.iz, o = i * 3; _b[0] = I.p[o]; _b[1] = I.p[o + 1]; _b[2] = I.p[o + 2]; qv(_b, 0, g.dq, C, _b, 0); for (let q = 0; q < 3; q++) g.wp[S.H * 3 + q] += _b[q]; const an = Math.sqrt(I.r[o] * I.r[o] + I.r[o + 1] * I.r[o + 1] + I.r[o + 2] * I.r[o + 2]); if (an > 1e-5) { _b[0] = I.r[o] / an; _b[1] = I.r[o + 1] / an; _b[2] = I.r[o + 2] / an; qv(_b, 0, g.dq, C, _b, 0); qa(_t, 0, _b[0], _b[1], _b[2], an); qm(AQ, 0, _t, 0, AQ, 0); qn(AQ, 0); } sw += I.s[i]; }
      if (i === 0 && g.lend) for (let q = 0; q < 3; q++) g.wp[S.H * 3 + q] += g.ls[q];
      if (it === 3 && i === 1 && g.gw > .01) for (let q = 0; q < 3; q++) g.ask[q] = g.wp[S.H * 3 + q];
      if (cz > .01) clearHand(g, S, AQ, cz, st, i);
      let s2 = sw; const pe = _w6; for (let tries = 0; tries < 3; tries++) { for (let q = 0; q < 3; q++) { _b[q] = g.wp[S.H * 3 + q] - SHJ[q]; POL[q] = NAT[q]; } nrm(_b, 0); elbowDir(_b, m); if (g.we > 1e-6) { const e = cl(g.we, 0, 1); for (let q = 0; q < 3; q++) POL[q] = POL[q] * (1 - e) + _jp[q] * e; } qa(_t, 0, _b[0], _b[1], _b[2], m * s2 * D); const dp = dot(POL, 0, _b, 0); for (let q = 0; q < 3; q++) POL[q] -= _b[q] * dp; nrm(POL, 0); qv(POL, 0, _t, 0, POL, 0); for (let q = 0; q < 3; q++) pe[q] = g.wp[S.H * 3 + q]; ik(EL_, SHJ, 0, g.wp, S.H * 3, S.a1, S.a2, POL); if (tries === 2 || cz < .01) break; clearElbow(g, S, EL_, g.wp, S.H * 3); const pen = _pen[0]; if (pen < .004) break; s2 += cl(pen * 260, 0, 34) * cz; for (let q = 0; q < 3; q++) g.wp[S.H * 3 + q] = pe[q]; }
      for (let q = 0; q < 3; q++) { DU[q] = EL_[q] - SHJ[q]; DF[q] = g.wp[S.H * 3 + q] - EL_[q]; } nrm(DU, 0); nrm(DF, 0);
      // the arm's own hand frame: straight wrist, thumb side toward the crook of the elbow at tw = 0 (a handshake), + turns the palm down, - turns it up
      crs(_c, 0, DU, 0, DF, 0); const sn = len(_c, 0); _d[0] = -POL[0]; _d[1] = -POL[1]; _d[2] = -POL[2]; const dpf = dot(_d, 0, DF, 0); for (let q = 0; q < 3; q++) _d[q] -= DF[q] * dpf; nrm(_d, 0); // _d = thumb direction
      crs(_n, 0, _d, 0, DF, 0); if (m > 0) { _n[0] *= -1; _n[1] *= -1; _n[2] *= -1; } // palm faces the midline
      qa(_t, 0, DF[0], DF[1], DF[2], m * tw * D); qv(_n, 0, _t, 0, _n, 0); for (let q = 0; q < 3; q++) _f[q] = DF[q]; if (fl || dv) { crs(_i, 0, _f, 0, _n, 0); qa(_t, 0, _i[0], _i[1], _i[2], fl * D); qv(_f, 0, _t, 0, _f, 0); qv(_n, 0, _t, 0, _n, 0); if (dv) { qa(_t, 0, _n[0], _n[1], _n[2], m * dv * D); qv(_f, 0, _t, 0, _f, 0); } }
      fr(_u, 0, _f, 0, _n, 0); if (it === 3) break; /* the last pass only settles the wrist against the body for the hand as it now is */ if (wa >= 1) for (let q = 0; q < 4; q++) AQ[q] = _u[q]; else if (wa <= 0) for (let q = 0; q < 4; q++) AQ[q] = HQ[q]; else qnl(AQ, 0, HQ, 0, _u, 0, wa);
      if (!tr && over.q) for (let q = 0; q < 4; q++) AQ[q] = over.q[q];
      wristIn(AQ, DF, _u); if (it === 2) { g.wpull = g.wpull || new F(2); g.wpull[i] = _wo[0]; } // how many degrees the wrist was held back from what the clip asked
    }
    wristIn(AQ, DF, _u);
    // wrist limits: the hand may not bend past what a wrist does; the rest of the turn goes to the forearm
    bone(g, S.Ar, S.fa, DU, POL); place(g, S.Fo); bone(g, S.Fo, S.ff, DF, POL); g.tw = g.tw || new F(2);
    // hand turn = AQ * inv(rest hand frame)
    _r[0] = -S.fh[0]; _r[1] = -S.fh[1]; _r[2] = -S.fh[2]; _r[3] = S.fh[3]; qm(_s, 0, AQ, 0, _r, 0); // delta of the hand
    qmc(_t, 0, g.dq, S.Fo * 4, _s, 0); // relative to the forearm: split into twist about the forearm and swing
    const ax = S.df, d0 = _t[0] * ax[0] + _t[1] * ax[1] + _t[2] * ax[2]; let ta = 2 * Math.atan2(d0, _t[3]); if (ta > Math.PI) ta -= 2 * Math.PI; if (ta < -Math.PI) ta += 2 * Math.PI; const T0 = soft(ta / D, 112) * D; g.wrist = g.wrist || new F(2); g.wrist[i] = Math.acos(cl(dot(DF, 0, qv(_f, 0, AQ, 0, _fx, 0) || _f, 0), -1, 1)) / D;
    qa(_q, 0, ax[0], ax[1], ax[2], T0 - ta); qm(_t, 0, _q, 0, _t, 0); // a forearm that is turned as far as it goes takes the hand round with it, the bend of the wrist stays
    g.tw[i] = T0 / D; qm(_s, 0, g.dq, S.Fo * 4, _t, 0); setD(g, S.H, _s, 0);
    const tb = g.has[S.Ft]; if (tb) { qa(_q, 0, ax[0], ax[1], ax[2], T0 * .92); qm(_s, 0, g.dq, S.Fo * 4, _q, 0); place(g, S.Ft); setD(g, S.Ft, _s, 0); } else { qa(_q, 0, ax[0], ax[1], ax[2], T0 * .5); qm(_s, 0, g.dq, S.Fo * 4, _q, 0); setD(g, S.Fo, _s, 0); }
    if (g.has[S.At]) { // the sleeve side of the upper arm takes only part of the arm's roll
      qmc(_t, 0, g.dq, S.C * 4, g.dq, S.Ar * 4); const a2 = S.du, d2 = _t[0] * a2[0] + _t[1] * a2[1] + _t[2] * a2[2]; let tu = 2 * Math.atan2(d2, _t[3]); if (tu > Math.PI) tu -= 2 * Math.PI; if (tu < -Math.PI) tu += 2 * Math.PI; qa(_q, 0, a2[0], a2[1], a2[2], -tu * .7); qm(_s, 0, g.dq, S.Ar * 4, _q, 0); place(g, S.At); setD(g, S.At, _s, 0); }
    place(g, S.H); // exact (bones keep their lengths)
    for (let q = 0; q < 4; q++) st.hq[i * 4 + q] = AQ[q];
    { const R = g.rec, o = i * 3; for (let q = 0; q < 3; q++) _b[q] = g.wp[S.H * 3 + q] - g.wp[9 + q]; qvi(R.p, o, g.dq, C, _b, 0); qmc(R.q, i * 4, g.dq, C, AQ, 0); R.s[i] = sw; }
  }
  /* what a wrist can do: bend back WL[0], forward WL[1], to the side WL[2] degrees (a clip can set its own: wristMax). q = the hand frame wanted (x fingers, y palm), d = the way the forearm points. Past the limit the
     fingers swing back toward the line of the forearm by the shortest turn; the last fifth of each range gets softer, so nothing stops dead */
  const _wo = new F(1), WL = new F([45, 50, 20]), _wa = new F(3), _wb = new F(3), _wq = new F(4), _wr = new F(4);
  function wristIn(q, d, own) { qvi(_wa, 0, q, 0, d, 0); const back_ = (.17 - _wa[0]) / .85; /* asked further than any wrist goes (80 deg and on): it lets go of the asked hand and takes the arm's own straight one, so it never has to flip from one side to the other */ const a = Math.atan2(-_wa[1], _wa[0]) / D, s = Math.asin(cl(_wa[2], -1, 1)) / D; _wo[0] = 0; if (a > WL[0] * -.8 && a < WL[1] * .8 && s < WL[2] * .8 && s > WL[2] * -.8) return; const a2 = soft(a, a < 0 ? WL[0] : WL[1]) * D, s2 = soft(s, WL[2]) * D; if (Math.abs(a2 / D - a) + Math.abs(s2 / D - s) < 1e-7) { _wo[0] = 0; return; } _wo[0] = Math.abs(a2 / D - a) + Math.abs(s2 / D - s); const c = Math.cos(s2); _wa[0] = c * Math.cos(a2); _wa[1] = -c * Math.sin(a2); _wa[2] = Math.sin(s2); qv(_wa, 0, q, 0, _wa, 0);
    crs(_wb, 0, _wa, 0, d, 0); _wq[0] = _wb[0]; _wq[1] = _wb[1]; _wq[2] = _wb[2]; _wq[3] = Math.max(1e-4, 1 + dot(_wa, 0, d, 0)); qn(_wq, 0); qm(_wr, 0, _wq, 0, q, 0); for (let k = 0; k < 4; k++) q[k] = _wr[k]; qn(q, 0); if (back_ > 0) qnl(q, 0, q, 0, own, 0, sm(back_ > 1 ? 1 : back_)); }
  const _id = new Int32Array(4), _w4 = new F(4), _w5 = new F(4), _w6 = new F(3);
  /* where the elbow points (look-acting, 24 Dec). A fixed "down and out" direction lines up with an arm that hangs out and back, and the elbow flips there. Instead the elbow of a forward reach is
     carried round with the arm by the shortest turn: back when the arm hangs, down and back when it goes out, forward and out when it goes up. The one bad spot is behind and above his head */
  const _cy = new F(1), E0 = new F([0, -.42, .907]), E1 = new F([.52, -.775, -.359]), _ea = new F(3), _eb = new F(3), _eq = new F(4);
  function elbowDir(d, m) { const cy = _cy[0], s = Math.sin(cy), c = Math.cos(cy); _ea[0] = d[0] * c - d[2] * s; _ea[1] = d[1]; _ea[2] = d[0] * s + d[2] * c; const k = dot(E0, 0, _ea, 0); crs(_eb, 0, E0, 0, _ea, 0); _eq[0] = _eb[0]; _eq[1] = _eb[1]; _eq[2] = _eb[2]; _eq[3] = 1 + k; if (_eq[3] < 1e-4) _eq[3] = 1e-4; qn(_eq, 0); _ea[0] = E1[0] * m; _ea[1] = E1[1]; _ea[2] = E1[2]; qv(_ea, 0, _eq, 0, _ea, 0); POL[0] = _ea[0] * c + _ea[2] * s; POL[1] = _ea[1]; POL[2] = -_ea[0] * s + _ea[2] * c; }
  // move the wrist out of the head and trunk. AQ = hand frame. cz = how strongly (0 = the key means to touch)
  function clearHand(g, S, q, cz, st, i) { const W = g.wp, o = S.H * 3, z = i * NS, v = st.fing, L = S.hlen - S.palm; // wrist, palm, knuckles, the fingers as they are really curled, the thumb
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < 6; j++) { let x, y = 0, w = 0, rad; if (j < 3) { x = S.palm * (j === 0 ? .1 : j === 1 ? .7 : 1.1); rad = Math.max(S.tb, S.tp * .55) + .01; } else if (j < 5) { const f = j === 3 ? 0 : 6, c1 = v[z + f] * D, c2 = c1 + v[z + f + 1] * D; x = S.palm + L * (.45 * Math.cos(c1) + .5 * Math.cos(c2)); y = L * (.45 * Math.sin(c1) + .5 * Math.sin(c2)); w = j === 3 ? .7 : -.4; rad = .016; } else { x = S.palm * .85; y = S.tp * .5 + S.palm * .35 * Math.sin(cl(v[z + 13], 0, 60) * D); w = 1; rad = .016; }
      _a[0] = x; _a[1] = y; _a[2] = -S.m * w * S.hwid; qv(_a, 0, q, 0, _a, 0); for (let k = 0; k < 3; k++) _a[k] += W[o + k];
      _rad[0] = rad; clearP(g, _a); const pen = _pen[0]; if (pen > 0) for (let k = 0; k < 3; k++) W[o + k] += _n[k] * pen * cz; }
    // a gripped dart has a flight behind the hand: the hand stays far enough in front for it to clear his face
    if (i === 1 && st.grip[1] > .02 && S.grip && (g.we > 0 || g.mix)) { const g1 = sm(st.grip[1]) * (g.mix ? cl(g.ew, 0, 1) : 1); let fw = 0; for (let pass = 0; pass < 4; pass++) { let w = 0; const T = S.grip.seat; _cs[0] = T[0]; _cs[1] = T[1]; _cs[2] = -S.m * T[2]; qv(_cs, 0, q, 0, _cs, 0); for (let k = 0; k < 3; k++) _cs[k] += W[o + k]; dartLine(st, S, q, _cs, _cd);
      for (let j = 0; j < 4; j++) { const e = j >> 1, u = j & 1 ? .125 : .085; _a[0] = _cs[0] - _cd[0] * u - S.m * e * .03; _a[1] = _cs[1] - _cd[1] * u - .006; _a[2] = _cs[2] - _cd[2] * u; _rad[0] = .014; clearP(g, _a); const pen = _pen[0] * (1 - e * .45); if (pen > w) w = pen; }
      if (w <= 0) break; const f = Math.min(w * .5, Math.max(0, .022 - fw)); fw += f; W[o + 2] += f * g1; W[o] += S.m * (w - f) * .95 * g1; } } } // a little forward at most, the rest sideways: the dart slides past his cheek, the draw still comes back
  const _cs = new F(3), _cd = new F(3);
  // depth of a ball inside the head or trunk; _n = the way out (world)
  const _rad = new F(1), _pen = new F(1); function clearPt(g, p, rad) { _rad[0] = rad; clearP(g, p); return _pen[0]; }
  function clearP(g, p) { const rad = _rad[0]; _pen[0] = 0; // ball radius in _rad, depth out in _pen
    for (let k = 0; k < 3; k++) _b[k] = p[k] - g.wp[15 + k]; qvi(_b, 0, g.dq, 20, _b, 0); for (let k = 0; k < 3; k++) _b[k] -= g.hc[k]; const l = Math.sqrt(_b[0] * _b[0] + _b[1] * _b[1] + _b[2] * _b[2]) || 1e-6; headRa(g, _b, 0); const r = _R[0] + rad; if (l < r) { { const n1 = _b[1] * .35, q = 1 / (Math.sqrt(_b[0] * _b[0] + n1 * n1 + _b[2] * _b[2]) || 1); _n[0] = _b[0] * q; _n[1] = n1 * q; _n[2] = _b[2] * q; } const need = r - l; qv(_n, 0, g.dq, 20, _n, 0); _pen[0] = need * 1.05; return; }
    // trunk: in the chest's frame against the rest cross section at that height
    // the height decides which spine bones carry this slice, blended so nothing jumps as a hand travels up the shirt; it lets go gently below the hips
    const y0 = g.wp[1], y1 = g.wp[13], u = (p[1] - y0) / (y1 - y0); if (u < -.45 || u > 1.1) return; let f1 = (u + .45) / .25, f2 = (1.1 - u) / .12; f1 = f1 > 1 ? 1 : f1; f2 = f2 > 1 ? 1 : f2; const fade = f1 * f1 * (3 - 2 * f1) * f2 * f2 * (3 - 2 * f2), v = (u < 0 ? 0 : u > .999 ? .999 : u) * 3, b0 = v | 0, f = v - b0; _c[0] = _c[1] = _c[2] = 0;
    for (let e = 0; e < 2; e++) { const b = Math.min(3, b0 + e), w = e ? f : 1 - f; for (let k = 0; k < 3; k++) _b[k] = p[k] - g.wp[b * 3 + k]; qvi(_b, 0, g.dq, b * 4, _b, 0); for (let k = 0; k < 3; k++) _c[k] += (_b[k] + g.rp[b * 3 + k]) * w; }
    const x = _c[0] - g.rp[0], z = _c[2], tt = (_ty[0] = _c[1], torsoA(g)), s = _T, rx = s[2] + rad, rz = (z > 0 ? s[0] : s[1]) + rad, k = Math.sqrt((x / rx) * (x / rx) + (z / rz) * (z / rz)); if (k >= 1 || k < 1e-5) return; { const a = x / rx / rx, c = z / rz / rz, q = 1 / (Math.sqrt(a * a + c * c) || 1); _n[0] = a * q; _n[1] = 0; _n[2] = c * q; } const L = Math.sqrt(x * x + z * z), dn = (x * _n[0] + z * _n[2]) / L, need = (L / k - L) * dn; qv(_n, 0, g.dq, (f > .5 ? Math.min(3, b0 + 1) : b0) * 4, _n, 0); _pen[0] = (need > .3 ? .3 : need) * fade; }
  function clearElbow(g, S, E, W, wi) { let mx = 0; for (let j = 0; j < 3; j++) { const u = j * .32; for (let k = 0; k < 3; k++) _a[k] = E[k] * (1 - u) + W[wi + k] * u; _rad[0] = S.r2 * .8; clearP(g, _a); const p = _pen[0]; if (p > mx) mx = p; } _pen[0] = mx; }
  const _fq = new F(4), _fp = new F(4);
  // a modelled hand: every joint is the blend of the named shapes of this figure's own hand
  function handPose(g, st, i) { const S = g.S[i], Q = g.hands[i].q, y = i * NW; for (let f = 0; f < 5; f++) { const G = S.F[f]; if (!G) continue; let p = S.H * 4; for (let j = 0; j < 3; j++) { _fq[0] = _fq[1] = _fq[2] = _fq[3] = 0; for (let k = 0; k < NW; k++) { const w = st.fw[y + k]; if (w < 1e-4 && w > -1e-4) continue; const o = k * 60 + f * 12 + j * 4, s = _fq[0] * Q[o] + _fq[1] * Q[o + 1] + _fq[2] * Q[o + 2] + _fq[3] * Q[o + 3] < 0 ? -w : w; _fq[0] += Q[o] * s; _fq[1] += Q[o + 1] * s; _fq[2] += Q[o + 2] * s; _fq[3] += Q[o + 3] * s; } qn(_fq, 0); const id = G.js[j], e = id * 4; qm(_s, 0, g.wq, p, _fq, 0); _fp[0] = -g.rq[e]; _fp[1] = -g.rq[e + 1]; _fp[2] = -g.rq[e + 2]; _fp[3] = g.rq[e + 3]; qm(_t, 0, _s, 0, _fp, 0); place(g, id); setD(g, id, _t, 0); p = e; } } }
  function fingers(g, st, i) { if (g.hands) return handPose(g, st, i); const S = g.S[i], z = i * NS, v = st.fing, H = S.H * 4; for (let f = 0; f < 5; f++) { const G = S.F[f]; if (!G) continue; let q = g.dq, j0 = H; if (f < 4) { const sp = v[z + 12], ab = FAB[f] * sp, da = ab - G.ab * .75; let first = true;
        for (let j = 0; j < 3; j++) { const id = G.js[j], w = (v[z + f * 3 + j] - G.rest[j]) * D; qa(_q, 0, S.lat[0], S.lat[1], S.lat[2], w); if (first && da) { qa(_r, 0, S.hn[0], S.hn[1], S.hn[2], da * D * S.m); qm(_q, 0, _r, 0, _q, 0); } first = false; qm(_s, 0, q, j0, _q, 0); place(g, id); setD(g, id, _s, 0); j0 = id * 4; } }
      else { const ac = v[z + 13], to = v[z + 14], cu = v[z + 15]; for (let j = 0; j < 3; j++) { const id = G.js[j]; if (j === 0) { qa(_q, 0, S.hf[0], S.hf[1], S.hf[2], (ac - 14) * D * S.m * 1); qa(_r, 0, S.hn[0], S.hn[1], S.hn[2], -to * D * S.m); qm(_q, 0, _r, 0, _q, 0); } else { for (let k = 0; k < 3; k++) _b[k] = S.lat[k] * S.m * .8 + S.hn[k] * .5 + S.hf[k] * .15; crs(_a, 0, G.seg[j], 0, _b, 0); nrm(_a, 0); qa(_q, 0, _a[0], _a[1], _a[2], (cu - 8) * D * (j === 1 ? .8 : 1)); } qm(_s, 0, q, j0, _q, 0); place(g, id); setD(g, id, _s, 0); j0 = id * 4; } } } }
  // world -> engine locals
  function locals(g) { for (let i = 0; i < N; i++) { if (!g.has[i]) continue; const p = PI[i]; if (p < 0) qmc(_q, 0, g.hipP, 0, g.wq, i * 4); else qmc(_q, 0, g.wq, p * 4, g.wq, i * 4); qn(_q, 0); for (let k = 0; k < 4; k++) g.lq[i * 4 + k] = _q[k]; } g.hip[0] = g.wp[0]; g.hip[1] = g.wp[1]; g.hip[2] = g.wp[2]; }
  function hands(g, st, pL, pR, p, t, t2, first, P0) {
    for (let q = 0; q < 2; q++) { const i = q ? 1 - first : first, S = g.S[i], cp_ = i ? pR : pL, ct = cp_ === p ? t : t2, wl = i ? cp_.wl : null; if (wl) for (let k = 0; k < 3; k++) WL[k] = ev(wl[k], ct); else { WL[0] = 45; WL[1] = 50; WL[2] = 20; } arm(g, st, (i ? pR : pL).H[i] || REST[i], (i ? pR : pL) === p ? t : t2, i, q ? P0[1 - i] : null, null); for (let k = 0; k < 4; k++) _q[k] = st.hq[i * 4 + k]; ptOff(S, 0, _q, PO2); for (let k = 0; k < 3; k++) P0[i][k] = g.wp[S.H * 3 + k] + PO2[k]; fingers(g, st, i); } }
  // everything, once: controls already in st (sample, plus whatever the player layered on top)
  function solve(g, st, p, t, ext, p2, t2, skip) { trunk(g, st, ext); for (let i = 0; i < 2; i++) if (st.grip[i] > .001 && !g.hands) { const G = gripOf(g, g.S[i]).sh, w = cl(st.grip[i], 0, 1); for (let k = 0; k < NS; k++) st.fing[i * NS + k] += (G[k] - SHAPE.grip[k]) * w; } const pL = p2 && p2.H[0] && !(skip & 2) ? p2 : p, pR = p2 && p2.H[1] && !(skip & 4) ? p2 : p, a = pL.H[0]; let first = 0; if (a) for (let j = 0; j < a.n; j++) if (a.K[j].sp === 6) { first = 1; break; } for (let q = 0; q < 2 && !first; q++) { const b = q ? pR.H[1] : null; if (b) for (let j = 0; j < b.n; j++) if (b.K[j].sp === 10) first = 0; } const P0 = g.pal || (g.pal = [new F(3), new F(3)]);
    g.lend = 0; hands(g, st, pL, pR, p, t, t2, first, P0);
    if (g.gw > .01) for (let n = 0; n < 3; n++) { const H = g.S[1].H * 3; let e = 0; for (let k = 0; k < 3; k++) { const d = (g.wp[H + k] - g.ask[k]) * cl(g.gw, 0, 1); g.ls[k] = (g.lend ? g.ls[k] : 0) + d; e += d * d; } if (e < 1e-6) break; g.lend = 1; hands(g, st, pL, pR, p, t, t2, first, P0); } // short arms or a big belly: the other hand brings the darts the last few centimetres
    locals(g); }
  // the arm given by its joints: adds the wrist (weighted) to W and leaves the elbow's direction in _jp
  const _ang = new F(3), _jw = new F(3), _jp = new F(3), _ju = new F(3), _jf = new F(3);
  const _js = new F(3), _ja = new F(3), _pp = new F(3);
  function mixJ(S, tr, W) { _js[0] = _js[1] = _js[2] = 0; _pp[0] = _pp[1] = _pp[2] = 0; for (let j = 0; j < 4; j++) { const w = _w4[j], k = tr.K[_id[j]]; if (Math.abs(w) < 1e-9 || k.sp !== 9) continue; for (let q = 0; q < 3; q++) _ja[q] = 0; byJ(S, k.p, 1, _ja); for (let q = 0; q < 3; q++) { W[q] += _ja[q] * w; _js[q] += _ja[q] * w; if (w > 0) _pp[q] += _jp[q] * w; } } for (let q = 0; q < 3; q++) _jp[q] = _pp[q]; if (len(_jp, 0) > 1e-6) nrm(_jp, 0); }
  function byJoints(S, a, we, W) { byJ(S, a, we, W); for (let q = 0; q < 3; q++) _js[q] = _jw[q]; }
  function byJ(S, a, we, W) { const li = a[0] / we * D, ou = a[1] / we * D * S.m, ph = a[2] / we * D; _ju[0] = Math.sin(ou) * Math.cos(li); _ju[1] = Math.sin(li); _ju[2] = Math.cos(ou) * Math.cos(li); _jf[0] = Math.sin(ou * .35) * Math.sin(ph) - Math.sin(ou) * .45 * Math.cos(ph); _jf[1] = Math.cos(ph); _jf[2] = Math.sin(ph); nrm(_jf, 0);
    let d = 0; for (let k = 0; k < 3; k++) { _jp[k] = _ju[k] * S.a1; _jw[k] = (SHJ[k] + _ju[k] * S.a1 + _jf[k] * S.a2) * we; W[k] += _jw[k]; } _b[0] = _ju[0] * S.a1 + _jf[0] * S.a2; _b[1] = _ju[1] * S.a1 + _jf[1] * S.a2; _b[2] = _ju[2] * S.a1 + _jf[2] * S.a2; nrm(_b, 0); d = dot(_jp, 0, _b, 0); for (let k = 0; k < 3; k++) _jp[k] -= _b[k] * d; if (len(_jp, 0) < .004) { _jp[0] = S.m * .35; _jp[1] = -.9; _jp[2] = 0; } nrm(_jp, 0); }
  const FWD = -.017; // the barrel's middle sits this far (metres, + toward the point) from where he pinches it: he holds the front half, so the flights stay clear of the base of the thumb
  const AX = new F([-.23587, .69612, -.67807]); // the line of the dart in the gripping hand (fingers, palm, thumb side): look-chars' grip, the same on every figure
  /* the dart hand. gripOf: solved once a figure: thumb, index and middle pads on the barrel, ring and little finger tucked, from the hand's own bones. seat = the barrel's middle in the hand (x fingers, y palm, z across) */
  const BR = .0052;
  function tipIn(g, S, f, sh, o) { const st = GS, z = S.m > 0 ? 0 : NS; for (let k = 0; k < NS; k++) st.fing[z + k] = sh[k]; for (let k = 0; k < 4; k++) g.dq[S.H * 4 + k] = Q1[k]; g.wp[S.H * 3] = g.wp[S.H * 3 + 1] = g.wp[S.H * 3 + 2] = 0; fingers(g, st, S.m > 0 ? 0 : 1); const G = S.F[f], id = G.js[2], L = f === 4 ? S.tipT : S.tipL; qv(_a, 0, g.dq, id * 4, G.seg[2], 0); for (let k = 0; k < 3; k++) _a[k] = _a[k] * L + g.wp[id * 3 + k]; o[0] = dot(_a, 0, S.hf, 0); o[1] = dot(_a, 0, S.hn, 0); o[2] = -S.m * dot(_a, 0, S.lat, 0); } // z + = the index finger's side
  let GS = null;
  function gripOf(g, S) { if (S.grip) return S.grip; if (g.hands) { const q = g.hands[S.m > 0 ? 0 : 1].grip; return S.grip = { sh: new F(SHAPE.grip), seat: new F(q.slice(0, 3)), err: 0 }; } GS = GS || state(); const dq = g.dq.slice(), wp = g.wp.slice(), sh = SHAPE.grip.slice(), T = [new F(3), new F(3), new F(3)], wh = [4, 0, 1]; const fl = (n, d) => { const e = g.end && g.end[S.s + n]; return e ? e * .82 : d; }; S.tipL = fl('Index', Math.max(.012, (S.hlen - S.palm) * .24)); S.tipT = fl('Thumb', S.tipL * 1.05);
    // the barrel lies across the fingers (ax: out of the palm and away from the first finger), thumb pad under it, first and middle finger pads over it, 2 cm apart along it; everything else is free
    const ax = AX, pad = BR + .006, P = [S.palm + (S.hlen - S.palm) * .42, (S.hlen - S.palm) * .5, S.hwid * .55], base = sh.slice(), P0 = P.slice();
    const err = () => { if (sh[2] > Math.min(58, sh[1] - 3) || sh[5] > Math.min(58, sh[4] - 3) || sh[15] > 58) return 1; /* a fingertip never bends more than the joint before it */ let e = 0; for (let j = 0; j < 3; j++) { tipIn(g, S, wh[j], sh, T[j]); const al = j === 0 ? -.002 : j === 1 ? -.009 : .011, up = j ? pad : -pad; for (let k = 0; k < 3; k++) { const d = T[j][k] - P[k] - ax[k] * al - (k ? 0 : up); e += d * d; } } let r = 0; for (let k = 0; k < NS; k++) r += (sh[k] - base[k]) * (sh[k] - base[k]); for (let k = 0; k < 3; k++) e += .02 * (P[k] - P0[k]) * (P[k] - P0[k]); return e + r * 1.2e-9; };
    const V = [13, 14, 15, 0, 1, 2, 3, 4, 5], lo = [-20, -30, 0, 10, 20, 8, 10, 20, 8], hi = [85, 60, 80, 80, 100, 65, 85, 100, 65]; let st = 1, e = err(); for (let it = 0; it < 220 && st > .02; it++) { let imp = false; for (let v = 0; v < V.length + 3; v++) for (let q = -1; q < 2; q += 2) { const A = v < V.length ? sh : P, i = v < V.length ? V[v] : v - V.length, o = A[i], n = v < V.length ? cl(o + q * st * 14, lo[v], hi[v]) : o + q * st * .012; A[i] = n; const e2 = err(); if (e2 < e - 1e-12) { e = e2; imp = true; } else A[i] = o; } if (!imp) st *= .5; }
    let w = 0; err(); for (let j = 0; j < 3; j++) { const al = j === 0 ? -.002 : j === 1 ? -.009 : .011, up = j ? pad : -pad; let d2 = 0; for (let k = 0; k < 3; k++) { const d = T[j][k] - P[k] - ax[k] * al - (k ? 0 : up); d2 += d * d; } w = Math.max(w, Math.sqrt(d2)); } g.dq.set(dq); g.wp.set(wp); return S.grip = { sh: new F(sh), seat: new F(P), err: w }; }
  function spareAt(g, st, n, P, V) { const L = g.S[0]; if (g.hands) { const q = g.hands[0].spares[n]; _dp[0] = q[3]; _dp[1] = q[4]; _dp[2] = -L.m * q[5]; qv(V, 0, st.hq, 0, _dp, 0); _dp[0] = q[0]; _dp[1] = q[1]; _dp[2] = -L.m * q[2]; qv(P, 0, st.hq, 0, _dp, 0); const up = n === st.next ? st.offer * (L.hwid * .5 + .05) : 0; for (let k = 0; k < 3; k++) P[k] += g.wp[L.H * 3 + k] - V[k] * up; return; } // the thumb pushes the next one up out of the fist (offer 0..1)
    _dp[0] = -.16 - n * .2; _dp[1] = -.1 + n * .12; _dp[2] = L.m; qv(V, 0, st.hq, 0, _dp, 0); { const q = 1 / Math.sqrt(V[0] * V[0] + V[1] * V[1] + V[2] * V[2]); V[0] *= q; V[1] *= q; V[2] *= q; } _dp[0] = L.palm * (.98 + n * .1); _dp[1] = L.tp * (.6 - n * .06); _dp[2] = 0; qv(P, 0, st.hq, 0, _dp, 0); const up = L.hwid * .55 + .03; for (let k = 0; k < 3; k++) P[k] += g.wp[L.H * 3 + k] - V[k] * up; }
  // how the dart lies in the gripping hand (the barrel line the grip was solved for), and the hand turn that puts it along a given line with the fingers toward f
  const _fx = new F([1, 0, 0]), _q7 = new F(4), _q8 = new F(4), _gd = new F(3), _gp = new F(3), _gf = new F(3), _ge = new F(3), _gn = new F(3);
  function pinchAt(g, st, k, Pw, Q) { const S = g.S[1], G = gripOf(g, S), n = st.next; spareAt(g, st, n, _gp, _gd); for (let q = 0; q < 3; q++) _gf[q] = k.f ? k.f[q] : q === 2 ? 1 : 0; _gf[0] *= S.m; qv(_e, 0, g.dq, 12, Z1, 0); qa(_t, 0, 0, 1, 0, Math.atan2(_e[0], _e[2])); qv(_gf, 0, _t, 0, _gf, 0); _dp[0] = AX[0]; _dp[1] = AX[1]; _dp[2] = -S.m * AX[2]; fr(_q7, 0, _dp, 0, _fx, 0); fr(_q8, 0, _gd, 0, _gf, 0); _q7[0] = -_q7[0]; _q7[1] = -_q7[1]; _q7[2] = -_q7[2]; qm(Q, 0, _q8, 0, _q7, 0);
    _dp[0] = G.seat[0]; _dp[1] = G.seat[1]; _dp[2] = -S.m * G.seat[2]; qv(_ge, 0, Q, 0, _dp, 0); for (let q = 0; q < 3; q++) Pw[q] = _gp[q] - _gd[q] * (k.p[0] + (g.hands ? FWD : 0)) - _ge[q]; Pw[1] += k.p[1]; }
  const AIM0 = new F([0, 1.73, 2.37]), _du = new F(3), _dv = new F(3);
  function dartLine(st, S, Q, P, o) { const A = st.aim || AIM0, w = st.slip; _dp[0] = AX[0]; _dp[1] = AX[1]; _dp[2] = -S.m * AX[2]; qv(_du, 0, Q, 0, _dp, 0); if (w <= 0) { o[0] = _du[0]; o[1] = _du[1]; o[2] = _du[2]; return; } const x = A[0] - P[0], z = A[2] - P[2], h = 1 / (Math.sqrt(x * x + z * z) || 1), c = Math.cos(st.pitch * D); _dv[0] = x * h * c; _dv[1] = Math.sin(st.pitch * D); _dv[2] = z * h * c;
    let co = _du[0] * _dv[0] + _du[1] * _dv[1] + _du[2] * _dv[2]; co = co < -1 ? -1 : co > 1 ? 1 : co; const an = Math.acos(co), sn = Math.sin(an), a = sn < 1e-3 ? 1 - w : Math.sin((1 - w) * an) / sn, b = sn < 1e-3 ? w : Math.sin(w * an) / sn; for (let k = 0; k < 3; k++) o[k] = _du[k] * a + _dv[k] * b; nrm(o, 0); }
  const heldAt = (tr, t) => { if (!tr) return 'none'; let v = tr[0][1]; for (let i = 0; i < tr.length; i++) if (tr[i][0] <= t + 1e-9) v = tr[i][1]; return v; };
  // the darts in his hands after a solve: g.dart {on, p, d} (middle of the barrel, the way it points), g.sp[2]. aim: point the dart flies to (figure frame) or null; pitch: nose up, degrees
  const _dp = new F(3); const _hq1 = new F(4); function darts(g, st, held, spares, aim) { const X = g.dart || (g.dart = { on: 0, p: new F(3), d: new F([0, 0, 1]) }), Y = g.sp || (g.sp = [0, 1].map(() => ({ on: 0, p: new F(3), d: new F([0, 0, 1]) }))), R = g.S[1], G = gripOf(g, R); X.on = held === 'grip' || held === 'fist' ? 1 : 0; if (aim) st.aim = aim; for (let k = 0; k < 4; k++) _hq1[k] = st.hq[4 + k];
    if (held === 'fist') { _dp[0] = R.palm * .96; _dp[1] = R.tp * .62; _dp[2] = 0; qv(X.p, 0, _hq1, 0, _dp, 0); _dp[0] = .25; _dp[1] = .1; _dp[2] = -R.m; qv(X.d, 0, _hq1, 0, _dp, 0); nrm(X.d, 0); } else { _dp[0] = G.seat[0]; _dp[1] = G.seat[1]; _dp[2] = -R.m * G.seat[2]; qv(X.p, 0, _hq1, 0, _dp, 0); } for (let k = 0; k < 3; k++) X.p[k] += g.wp[R.H * 3 + k]; if (held !== 'fist') { dartLine(st, R, _hq1, X.p, X.d); if (g.hands) for (let k = 0; k < 3; k++) X.p[k] += X.d[k] * FWD; }
    for (let n = 0; n < 2; n++) { const y = Y[n]; y.on = n < spares ? 1 : 0; if (!y.on) continue; spareAt(g, st, n, y.p, y.d); continue; at(L, 0, L.palm * (.98 + n * .12), L.tp * (.62 - n * .05), .012, y.p); _dp[0] = .22 + n * .16; _dp[1] = .12 - n * .1; _dp[2] = -L.m; qv(y.d, 0, st.hq, 0, _dp, 0); nrm(y.d, 0); for (let k = 0; k < 3; k++) y.p[k] += y.d[k] * (.006 + L.hwid * .62); } } // points and barrels stand out of the thumb side of the fist
  const PO2 = new F(3), REST = [0, 1].map(() => vtrack([{ t: 0, s: 'u', p: [.16, -.93, .1], pt: 'wrist', sw: -8 }], 1, false, handKey));
  // convenience for the offline tools: a full pose at time t
  function poseAt(g, p, t, ext) { const tt = sample(p, t, g.st); solve(g, g.st, p, tt, ext); return g; }
  const LIB = root.TOPS_PERF || (root.TOPS_PERF = {}); // name -> readable performance
  const API = { HANDS: null, NW, SN, CH, CI, NC, NS, N, NAMES, IX, PI, BODY, SHAPE, FACES, EASE, compile, mirrorSrc, rig, state, sample, solve, trunk, arm, fingers, locals, darts, spareAt, dartLine, AX, gripOf, heldAt, MASK, FOOT, poseAt, headR, torsoAt, clearPt, track, ev, vtrack, kw, KW, LIB, math: { qm, qmc, qv, qvi, qa, qn, qnl, eul, fr, len, nrm, dot, crs, cl, sm, soft }, FP };
  root.TOPS_MOTION = API; if (NODE) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
