/* LOOK chars (24 Dec): one authored darts action for every Tripo figure, solved from its own bones. Off with ?look=0 (game4.js falls back to poseDarts).
   THE ACTION. Side-on stance, throwing shoulder to the board, weight on the front foot, slight lean. Elbow up in front of the shoulder and still; the forearm folds back beside the
   eye (pull), drives through (throw, speed peaks on the release frame), and the arm runs on out to the board at the same speed and dies away (follow). The hand opens the moment the
   dart goes and points at the treble; then a soft drop back to the set (reset). Head level on the board, body breathing, small eye-line drift, spares held in a real fist.
   TIMING is the exported constant TOPS_THROW: game4.js runs the opponent's sequence from it and launches the dart on the last frame of `throw`, from the dart in the hand (TOPS_LP.dartWorld).
   look-feel owns pacing: change the numbers here or set window.TOPS_THROW before this file; the pose reads the phase and k the game hands it and needs no other change. */
(function (root) {
  if (!root.TOPS_LOOK) return;
  const T = root.THREE, V3 = T.Vector3, Q = T.Quaternion, D = Math.PI / 180;
  const THROW = root.TOPS_THROW = Object.assign({ pull: 620, throw: 140, follow: 460, reset: 380, release: 1 /* k of `throw` at which the dart leaves */ }, root.TOPS_THROW || {});
  // degrees. lift: upper arm above level; out: elbow out to the throwing side; phi: forearm from upright toward the board; ext: wrist bent back (+) or flexed (-);
  // roll: palm turned in toward the face (90) or down the line (0); dart: nose up; lean / twist: spine; open: 0 grip, 1 open hand; lx/ly: hips toward the board / down (m)
  const K = {
    rest: { lift: -46, out: 26, phi: 52, ext: 12, roll: 62, dart: 16, lean: 3.5, twist: -2, open: 0, lx: .0, ly: 0, nod: 2, tail: 0.3 },
    set: { lift: 3, out: 12, phi: 35, ext: 24, roll: 52, dart: 5, lean: 7, twist: 0, open: 0, lx: .025, ly: .004, nod: 0, tail: 1 },
    back: { lift: 12, out: 31, phi: -14, ext: 36, roll: 56, dart: 12, lean: 5.6, twist: -4, open: 0, lx: .016, ly: .006, nod: -1, tail: 0.3 },
    rel: { lift: 15, out: 11, phi: 38, ext: 2, roll: 26, dart: 4, lean: 9, twist: 5, open: .15, lx: .04, ly: .003, nod: 0, tail: 0 },
    end: { lift: 27, out: 6, phi: 63, ext: -13, roll: 4, dart: 0, lean: 11.5, twist: 9, open: 1, lx: .05, ly: 0, nod: 1, tail: 0 }
  };
  // the match moments: what the body does when a visit lands, a dart is missed or a leg is lost. arm = the throwing arm's pose, left = how far the other arm goes up, nod / turn / shake: head, cam: how far the face comes round to the camera
  const MOOD = {
    celebrate: t => { const b = Math.exp(-t * 1.1) * Math.max(0, Math.sin(t * 15)), up = 1 - Math.exp(-t * 9); return { arm: { lift: -34 + 26 * b, out: 42, phi: -28 + 14 * b, ext: 2, roll: 78, dart: 0, lean: 3 - 7 * b, twist: 12, open: 0, lx: .01, ly: .015 * (1 - b), nod: 6 - 12 * b, tail: 0 }, fist: 1, left: .0, cam: .55 * up, shake: 0, rate: 55 }; },
    sig: t => { const b = Math.max(0, Math.sin(t * 9.5)) * Math.exp(-t * .5); return { arm: { lift: 46 + 9 * b, out: 58, phi: -26, ext: 0, roll: 60, dart: 0, lean: -5 - 2 * b, twist: 10, open: 0, lx: 0, ly: -.004 - .018 * b, nod: -9 - 4 * b, tail: 0 }, fist: 1, left: 1, cam: .7, shake: 0, rate: 80 }; },
    miss: t => ({ arm: Object.assign({}, K.rest, { lift: -72, phi: 118, out: 26, ext: 0, roll: 60, nod: 11, lean: 1.5, ly: .012 }), fist: .45, left: 0, cam: .25, shake: Math.sin(t * 7.5) * 9 * Math.exp(-t * 1.3), rate: 130 }),
    defeated: t => ({ arm: Object.assign({}, K.rest, { lift: -78, phi: 148, out: 20, ext: -4, roll: 70, nod: 19, lean: 5, ly: .02 }), fist: .4, left: 0, cam: .1, shake: 0, rate: 260 })
  };
  // Hayden's approved set (hand at the chin, elbow tucked): his own row, everyone else uses K.set
  const OWN = { hayden: { set: {}, back: {} } };
  const KEYS = Object.keys(K.set), P = {}, _t = [], cl = (x, a, b) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  for (let i = 0; i < 44; i++) _t.push(new V3());
  const UP = new V3(0, 1, 0), DN = new V3(0, -1, 0), _q1 = new Q(), _q2 = new Q(), _q3 = new Q(), _m1 = new T.Matrix4(), _m2 = new T.Matrix4(), _e = new T.Euler();
  let clock = () => performance.now(); const FIG = {};
  const wp = (o, b) => { b.updateWorldMatrix(true, false); return o.setFromMatrixPosition(b.matrixWorld); };
  const put = (b, w) => { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(w)); b.updateWorldMatrix(false, false); };
  // turn a bone so its rest direction d0 points along d and its rest side vector s0 lies toward s (all world, rest frame = figure facing -z)
  const _a = new V3(), _b = new V3(), _c = new V3(), _f = new V3(), _g = new V3(), _h = new V3();
  function aim(b, q0, d0, s0, d, s) {
    _a.copy(d0).normalize(); _b.copy(s0).addScaledVector(_a, -s0.dot(_a)).normalize(); _c.crossVectors(_a, _b); _m1.makeBasis(_a, _b, _c);
    _f.copy(d).normalize(); _g.copy(s).addScaledVector(_f, -s.dot(_f)).normalize(); _h.crossVectors(_f, _g); _m2.makeBasis(_f, _g, _h);
    put(b, _q1.setFromRotationMatrix(_m2.multiply(_m1.transpose())).multiply(q0));
  }
  const spin = (b, ax, a) => { b.parent.updateWorldMatrix(true, false); b.updateWorldMatrix(false, false); b.getWorldQuaternion(_q3); put(b, _q1.setFromAxisAngle(ax, a).multiply(_q3)); };

  // per figure, once: bone lengths, palm normals and the head / chest extents, all from the rest skeleton and mesh
  function calib(fig, B, R) {
    const u = fig.userData; if (u._lp && u._lp.B === B) return u._lp; const p = n => R[B[n].name].p, q = n => R[B[n].name].q, c = u._lp = { B, st: null, rhq: q('RightHand').clone() };
    const dir = (a, b2) => new V3().subVectors(p(b2), p(a)).normalize();
    for (const s of ['Right', 'Left']) {
      const h = s + 'Hand', I1 = p(h + 'Index1'), P1 = p(h + 'Pinky1') || p(h + 'Ring1'), M1 = p(h + 'Middle1'); const f = new V3().subVectors(M1, p(h)).normalize(), lat = new V3().subVectors(I1, P1).normalize();
      const n = new V3().crossVectors(f, lat).multiplyScalar(s === 'Right' ? -1 : 1); // the palm side
      c[s] = { L1: p(s + 'Arm').distanceTo(p(s + 'ForeArm')), L2: p(s + 'ForeArm').distanceTo(p(h)), Lh: p(h).distanceTo(M1), palm: n.normalize(), fing: f, up: dir(s + 'Arm', s + 'ForeArm'), fore: dir(s + 'ForeArm', h), wide: I1.distanceTo(P1) };
      const rs = n.clone(); const chk = new V3().subVectors(p(h + 'Index3'), I1).normalize(); if (chk.dot(rs) < -.25) rs.negate(); c[s].palm = rs;
    }
    c.shW = p('RightArm').distanceTo(p('LeftArm')); c.ground = 0; c.head = u.lpHead || headBox(fig, B, R); c.chestF = u.lpChest || (c.head && c.head.chest) || .14;
    c.legs = ['Right', 'Left'].map(s => ({ s, U: B[s + 'UpLeg'], K: B[s + 'Leg'], F: B[s + 'Foot'], a: p(s + 'UpLeg').distanceTo(p(s + 'Leg')), b: p(s + 'Leg').distanceTo(p(s + 'Foot')), hip: p(s + 'UpLeg').clone().sub(p('Hips')), foot: p(s + 'Foot').clone(), du: dir(s + 'UpLeg', s + 'Leg'), dk: dir(s + 'Leg', s + 'Foot') }));
    c.hipL = B.Hips.position.clone(); return c;
  }
  // head ellipsoid (rest frame, relative to the Head bone) and how far the chest stands out in front of the spine, from the skinned mesh
  function headBox(fig, B, R) {
    let m = null; fig.traverse(o => { if (o.isSkinnedMesh && o.geometry && o.geometry.attributes.skinIndex) (m = m || []).push(o); }); const r = { c: new V3(0, .2, -.02), r: new V3(.2, .27, .2), chest: .14 }; if (!m) return r;
    const lo = new V3(1e9, 1e9, 1e9), hi = new V3(-1e9, -1e9, -1e9), v = new V3(), w = new V3(), H = R[B.Head.name].p, sp = R[(B.Spine1 || B.Spine).name].p; let ch = 0;
    for (const o of m) {
      const g = o.geometry.attributes, sk = o.skeleton, n = g.position.count, hi0 = sk.bones.indexOf(B.Head), si = ['Spine', 'Spine1', 'Spine2', 'Hips'].map(k => sk.bones.indexOf(B[k])); if (hi0 < 0) continue;
      const mk = k => { const rr = R[sk.bones[k].name], s = sk.bones[k].getWorldScale(new V3()).divide(fig.getWorldScale(new V3())); return new T.Matrix4().compose(rr.p, rr.q, s).multiply(sk.boneInverses[k]).multiply(o.bindMatrix); }, MH = mk(hi0), MS = si.map(k => k < 0 ? null : mk(k));
      const one = g.skinWeight.normalized ? 65535 : 1, JX = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < n; i += 2) { let wh = 0, wt = 0, a = -1, wa = 0; for (const f of JX) { const j = g.skinIndex[f](i), w1 = g.skinWeight[f](i) / one; if (j === hi0) wh += w1; const q = si.indexOf(j); if (q >= 0) { wt += w1; if (w1 > wa) { wa = w1; a = q; } } }
        if (wh > .7) { v.fromBufferAttribute(g.position, i).applyMatrix4(MH).sub(H); lo.min(v); hi.max(v); } else if (wt > .75 && a >= 0) { v.fromBufferAttribute(g.position, i).applyMatrix4(MS[a]); if (Math.abs(v.y - sp.y) < .12) ch = Math.max(ch, -(v.z - sp.z)); } }
    }
    if (hi.x > lo.x) { r.c.addVectors(lo, hi).multiplyScalar(.5); r.r.subVectors(hi, lo).multiplyScalar(.5); r.c.y = Math.max(r.c.y, .12); } if (ch > .03) r.chest = ch; return r;
  }
  const poseOf = (ck, n) => { const o = OWN[ck] && OWN[ck][n]; return o ? Object.assign({}, K[n], o) : K[n]; };
  const copy = (o, a) => { for (const k of KEYS) o[k] = a[k]; return o; }, mix = (o, a, b, t) => { for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  // the parameters for this frame from the game's phase. Each phase starts from wherever the arm was, so nothing snaps whatever the order or the frame rate
  function params(c, ck, oa, now) {
    if (oa.mood) { let s = c.st; if (!s) s = c.st = { rt: -1e9, ph: '', t0: now, from: copy({}, poseOf(ck, 'set')), cur: copy({}, poseOf(ck, 'set')), last: now }; const a = 1 - Math.exp(-Math.min(120, now - (s.li || now)) / oa.mood.rate); for (const q of KEYS) s.cur[q] += (oa.mood.arm[q] - s.cur[q]) * a; s.li = s.last = now; s.ph = 'mood'; s.rt = -1e9; return s.cur; }
    let s = c.st; const ph = oa.phase === 'fly' ? 'follow' : oa.phase || 'idle'; if (!s) { s = c.st = { rt: -1e9, ph: '', t0: now, from: copy({}, poseOf(ck, 'set')), cur: copy({}, poseOf(ck, 'set')), last: now }; }
    if (now - s.last > 900 && ph === 'idle' && !oa.still) { copy(s.cur, K.rest); s.ph = ''; s.rt = -1e9; }          // back in view after a gap: the arm comes up from rest
    if (ph !== s.ph) { s.ph = ph; s.t0 = now; copy(s.from, s.cur); } s.last = now; const k = cl(oa.k || 0, 0, 1), set = oa.empty ? K.rest : poseOf(ck, 'set'), back = poseOf(ck, 'back'), C = s.cur;
    if (oa.still) return copy(C, set);
    if (ph === 'pull') { const p = cl(oa.pull || 0, 0, 1); mix(C, s.from, back, sm(p) * .75 + p * .25); }
    else if (ph === 'throw') { const e = Math.pow(k, 1.9); mix(C, s.from, K.rel, e); C.lift = s.from.lift + (K.rel.lift - s.from.lift) * k * k; C.lean = s.from.lean + (K.rel.lean - s.from.lean) * sm(k); }
    else if (ph === 'follow') { const t = now - s.t0, a = 1 - Math.exp(-t / 62), b = 1 - Math.exp(-t / 120); for (const q of KEYS) C[q] = K.rel[q] + (K.end[q] - K.rel[q]) * (q === 'lift' || q === 'lean' || q === 'twist' || q === 'lx' ? b : a); C.open = .15 + .85 * (1 - Math.exp(-t / 34)); C.phi += 1.6 * Math.exp(-t / 210) * Math.sin(t / 38) * (1 - Math.exp(-t / 90)); }
    else {      // the arm comes back on its own clock: a short `reset` runs on into the idle instead of snapping
      if (ph === 'reset' && s.rp !== s.t0) { s.rp = s.t0; s.rt = now; s.rf = copy(s.rf || {}, C); }
      const e = sm((now - s.rt) / THROW.reset); if (e < 1) { mix(C, s.rf, set, e); C.lift -= 9 * Math.sin(Math.PI * e); C.phi += 13 * Math.sin(Math.PI * e); C.open = s.rf.open * (1 - sm((now - s.rt) / 190)); }
      else { const a = 1 - Math.exp(-Math.min(120, now - (s.li || now)) / 150); for (const q of KEYS) C[q] += (set[q] - C[q]) * a; }
    }
    s.li = now; return C;
  }
  const FN = ['Index', 'Middle', 'Ring', 'Pinky'], OPEN = [[.02, .08, .06], [.10, .16, .10], [.34, .42, .26], [.46, .52, .32]], SPR = [[.95, 1.15, .6], [1.05, 1.2, .65], [1.1, 1.25, .7], [1.1, 1.25, .7]];
  function fingers(B, R, grip, ck, open) {
    const G = grip && grip.hold; if (G) { let done = false; if (ck !== 'hayden' && root.TOPS_TP) { let H = fingers.H; if (!H) { H = {}; for (const n in G) { const r = R['hayden_' + n]; if (r) H[n] = r.lq; } if (Object.keys(H).length) fingers.H = H; } done = root.TOPS_TP.apply(B, G, R, H); } if (!done) for (const n in G) if (n.indexOf('Right') === 0 && B[n]) B[n].quaternion.copy(G[n]); }
    if (open > 0) for (let i = 0; i < 4; i++) for (let j = 1; j <= 3; j++) { const b = B['RightHand' + FN[i] + j]; if (b) b.quaternion.slerp(_q1.copy(R[b.name].lq).multiply(_q3.setFromEuler(_e.set(OPEN[i][j - 1] - twist(R[b.name]), 0, 0))), open); }
    if (open > 0) for (let j = 1; j <= 3; j++) { const b = B['RightHandThumb' + j]; if (b) b.quaternion.slerp(R[b.name].lq, open * .8); }
    for (let i = 0; i < 4; i++) for (let j = 1; j <= 3; j++) { const b = B['LeftHand' + FN[i] + j]; if (b) b.quaternion.copy(R[b.name].lq).multiply(_q3.setFromEuler(_e.set(-(SPR[i][j - 1] - twist(R[b.name])), 0, 0))); }
    for (let j = 1; j <= 3; j++) { const b = B['LeftHandThumb' + j]; if (b) b.quaternion.copy(R[b.name].lq).multiply(_q3.setFromEuler(_e.set(j === 1 ? .25 : .4, 0, j === 1 ? .3 : 0))); }
  }
  const twist = r => { if (r.tw == null) { const q = r.lq, s = q.w < 0 ? -1 : 1; r.tw = Math.abs(2 * Math.atan2(s * q.x, s * q.w)); if (r.tw > .6) r.tw = .6; } return r.tw; };
  // finger tips onto the barrel: a few cyclic steps per joint, so thumb, index and middle really touch the dart whatever the hand's proportions
  const _k = []; for (let i = 0; i < 8; i++) _k.push(new V3());
  function tipOf(o, B, h, f) { const e = B[h + f + '4']; if (e) return wp(o, e); const a = wp(_k[5], B[h + f + '2']), b = wp(o, B[h + f + '3']); return o.addScaledVector(_k[6].subVectors(b, a), .85); }
  function reach(B, h, f, goal, w, n) { const J = [3, 2, 1].map(k => B[h + f + k]); if (J.some(x => !x)) return; for (let i = 0; i < (n || 4); i++) for (const j of J) { const q = wp(_k[0], j), t = tipOf(_k[1], B, h, f).sub(q).normalize(), g = _k[2].copy(goal).sub(q).normalize(), d = cl(t.dot(g), -1, 1); if (d > .99995) continue; const an = Math.min(Math.acos(d) * w, .35), ax = _k[3].crossVectors(t, g); if (ax.lengthSq() < 1e-10) continue; spin(j, ax.normalize(), an); } }
  function ik(S, H, pole, L1, L2, E) { const d = _t[30].subVectors(H, S), l0 = d.length(), l = cl(l0, Math.abs(L1 - L2) + .02, L1 + L2 - .004); d.divideScalar(l0 || 1); if (l !== l0) H.copy(S).addScaledVector(d, l); const p = _t[31].subVectors(pole, S); p.addScaledVector(d, -p.dot(d)).normalize(); const ca = cl((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1); return E.copy(S).addScaledVector(d, ca * L1).addScaledVector(p, Math.sqrt(1 - ca * ca) * L1); }

  function pose(fig, oa, target, ctx) {
    const u = fig.userData, B = u.B, R = ctx.R, ck = u.ck; if (!B || !B.RightArm || !B.LeftArm || !B.Head || !B.RightHandIndex1) return false; const now = clock(), c = calib(fig, B, R); u._pdT = now; if (u.fpv) FIG.me = fig; if (!oa || typeof oa !== 'object') oa = { phase: 'idle', still: true }; const md = oa.pers || (oa.phase === 'celebrate' ? (oa.big ? 'sig' : 'celebrate') : null), M = md && MOOD[md] ? MOOD[md](Math.max(0, (now - (oa.t0 || now)) / 1000)) : null; if (M) oa = { phase: 'idle', mood: M }; u._lpEmpty = !!(oa.empty || M); c.fist = (c.fist || 0) + ((M ? M.fist : oa.empty ? .45 : 0) - (c.fist || 0)) * .25; c.lu = (c.lu || 0) + ((M ? M.left : 0) - (c.lu || 0)) * .16; c.cam = (c.cam || 0) + ((M ? M.cam : 0) - (c.cam || 0)) * .12; u._lpP = params(c, ck, oa, now); const p = u._lpP, scale = fig.scale.y || 1;
    if (!c.all) c.all = Object.keys(B).filter(n => B[n] && B[n].isBone && R[B[n].name]).map(n => [B[n], R[B[n].name]]); for (const [b, r] of c.all) b.quaternion.copy(r.lq); B.Hips.position.copy(c.hipL); fig.updateWorldMatrix(true, true);
    fig.getWorldQuaternion(_q1); const Wq = c.wq || (c.wq = new Q()); Wq.copy(_q1); const hp = wp(_t[0], B.Hips), b = _t[1].subVectors(target, hp); b.y = 0; b.normalize(); const r = _t[2].set(-b.z, 0, b.x), t = now / 1000, seed = c.seed || (c.seed = (ck.charCodeAt(1) * 7 + ck.charCodeAt(ck.length - 1) * 13) % 17);
    const calm = oa.phase === 'idle' || !oa.phase ? 1 : oa.phase === 'pull' ? .35 : 0, br = Math.sin(t * 1.45 + seed) , sw = Math.sin(t * .62 + seed * 2);
    // hips: side-on, weight forward; the feet stay where they stand
    const yaw = (u.fpv ? 0 : 15) * D; spin(B.Hips, UP, yaw); { const par = B.Hips.parent, o = _t[3].copy(b).multiplyScalar(p.lx + .006 * sw * calm).addScaledVector(UP, -p.ly - .012); par.updateWorldMatrix(true, false); const w = wp(_t[4], B.Hips).add(o); par.worldToLocal(w); B.Hips.position.copy(w); B.Hips.updateWorldMatrix(false, true); }
    for (const L of c.legs) { if (!L.U || !L.K || !L.F) continue; const H0 = _t[5].copy(L.foot).multiplyScalar(scale).applyQuaternion(Wq).add(fig.position); if (fig.parent && !fig.parent.isScene) H0.copy(L.foot), fig.localToWorld(H0); const sgn = L.s === 'Right' ? 1 : -1; H0.addScaledVector(b, sgn * .035); const S = wp(_t[6], L.U), kn = _t[7].copy(S).add(_t[8].set(0, -.2, -.5).applyQuaternion(Wq)), E = ik(S, H0, kn, L.a * scale, L.b * scale, _t[9]), s0 = _t[10].set(0, 0, -1), s1 = _t[11].set(0, 0, -1).applyQuaternion(Wq).applyAxisAngle(UP, sgn > 0 ? -.35 : .28);
      aim(L.U, R[L.U.name].q, L.du, s0, _t[12].subVectors(E, S), s1); aim(L.K, R[L.K.name].q, L.dk, s0, _t[12].subVectors(H0, E), s1); put(L.F, _q1.setFromAxisAngle(UP, sgn > 0 ? -.35 : .28).multiply(Wq).multiply(R[L.F.name].q)); }
    // spine: lean toward the board and turn, shared up the back; breath
    const ax = _t[13].crossVectors(UP, b).normalize(), sp = ['Spine', 'Spine1', 'Spine2'].map(n => B[n]).filter(Boolean), n = sp.length || 1; for (const s of sp) { spin(s, ax, (p.lean + br * .45 * calm) / n * D); spin(s, UP, (p.twist + sw * .8 * calm) / n * D); }
    if (B.RightShoulder) spin(B.RightShoulder, _t[14].crossVectors(_t[15].subVectors(wp(_t[16], B.RightArm), wp(_t[17], B.RightShoulder)).normalize(), UP).normalize(), (cl(p.lift + 20, 0, 40) * .28 + br * .5 * calm) * D); if (B.LeftShoulder) spin(B.LeftShoulder, ax, br * .4 * calm * D); fig.updateWorldMatrix(true, true);
    // throwing arm
    const S = wp(_t[4], B.RightArm), A = c.Right, L1 = A.L1 * scale, L2 = A.L2 * scale, th = _t[5].subVectors(target, S); th.y = 0; th.normalize(); const wob = calm * (Math.sin(t * 2.1 + seed) * .7 + Math.sin(t * 3.7) * .3), lift = (p.lift + wob * .5) * D, out = p.out * D, phi = (p.phi + wob) * D;
    const dU = _t[6].copy(th).multiplyScalar(Math.cos(out)).addScaledVector(r, Math.sin(out)).multiplyScalar(Math.cos(lift)).addScaledVector(UP, Math.sin(lift)).normalize(), E = _t[7].copy(S).addScaledVector(dU, L1), tb = _t[8].subVectors(target, E); tb.y = 0; tb.normalize();
    const inn = p.out * .55 * D, dF = _t[9].copy(UP).multiplyScalar(Math.cos(phi)).addScaledVector(tb, Math.sin(phi)).addScaledVector(r, -Math.sin(inn)).normalize(), H = _t[10].copy(E).addScaledVector(dF, L2);
    // keep the hand and dart clear of the head: out of the head's own ellipsoid (measured), forward and to the side at the same height
    { const hw = wp(_t[11], B.Head), hc = _t[12].copy(c.head.c).multiplyScalar(scale); hc.applyAxisAngle(UP, Math.atan2(-b.x, -b.z)).add(hw); const m = .052 * scale, rx = c.head.r.x * scale + m, ry = c.head.r.y * scale + m, rz = c.head.r.z * scale + m; const tail = .108 * scale * p.tail, g = _t[13].copy(H).addScaledVector(dF, A.Lh * scale * 1.15).addScaledVector(b, -tail).sub(hc), x = g.dot(r) / rx, y = g.y / ry, z = -g.dot(b) / rz, h2 = x * x + z * z; if (y * y < .96 && h2 + y * y < 1) { const need = Math.sqrt(Math.max(1 - y * y - x * x, .0)); H.addScaledVector(b, (z + need) * rz); } }
    ik(S, H, E, L1, L2, E); dU.subVectors(E, S).normalize(); dF.subVectors(H, E).normalize(); const fw = _t[14].copy(tb).addScaledVector(dF, -tb.dot(dF)); if (fw.lengthSq() < .02) fw.copy(DN); fw.normalize(); if (p.phi > 55) fw.lerp(DN, cl((p.phi - 55) / 30, 0, 1) * .5).addScaledVector(dF, -fw.dot(dF)).normalize();
    const ex = p.ext * D, fin = _t[15].copy(dF).multiplyScalar(Math.cos(ex)).addScaledVector(fw, -Math.sin(ex)).normalize(), pn = _t[16].copy(fw).multiplyScalar(Math.cos(ex)).addScaledVector(dF, Math.sin(ex)).normalize(), side = _t[17].crossVectors(fin, pn).normalize(); if (side.dot(r) > 0) side.negate(); // side: across the hand, toward the thrower's left
    const ro = p.roll * D, palm = _t[18].copy(pn).multiplyScalar(Math.cos(ro)).addScaledVector(side, Math.sin(ro)).normalize(), fp = _t[19].copy(fw).multiplyScalar(Math.cos(ro * .6)).addScaledVector(side, Math.sin(ro * .6));
    aim(B.RightArm, R[B.RightArm.name].q, A.up, A.palm, dU, _t[20].copy(fw).multiplyScalar(.5).addScaledVector(side, .6)); aim(B.RightForeArm, R[B.RightForeArm.name].q, A.fore, A.palm, dF, fp); aim(B.RightHand, R[B.RightHand.name].q, A.fing, A.palm, fin, palm);
    // off arm: bent across the front, fist closed on the spares, clear of the shirt
    { const LA = c.Left, SL = wp(_t[21], B.LeftArm), bf = _t[22].set(0, 0, -1).applyQuaternion(Wq).applyAxisAngle(UP, yaw + p.twist * D), br2 = _t[23].set(-bf.z, 0, bf.x), sc = wp(_t[24], B.Spine1 || B.Spine), HL = _t[25].copy(sc).addScaledVector(bf, (c.chestF + .085) * scale).addScaledVector(br2, -.075 * scale).addScaledVector(UP, (.035 + .004 * br * calm) * scale), hi = _t[34].copy(SL).addScaledVector(br2, -.17 * scale).addScaledVector(bf, .06 * scale).addScaledVector(UP, .95 * (LA.L1 + LA.L2) * scale), _h0 = HL.lerp(hi, c.lu > .01 ? sm(c.lu) : 0), pl = _t[26].copy(SL).addScaledVector(UP, -.6).addScaledVector(br2, -.5).addScaledVector(bf, -.12), EL = ik(SL, HL, pl, LA.L1 * scale, LA.L2 * scale, _t[27]);
      const fl = _t[28].subVectors(HL, EL).normalize(), inw = _t[29].copy(bf).multiplyScalar(-.8).addScaledVector(br2, .1).addScaledVector(UP, .35); aim(B.LeftArm, R[B.LeftArm.name].q, LA.up, LA.palm, _t[32].subVectors(EL, SL), _t[33].copy(br2)); aim(B.LeftForeArm, R[B.LeftForeArm.name].q, LA.fore, LA.palm, fl, inw); aim(B.LeftHand, R[B.LeftHand.name].q, LA.fing, LA.palm, _t[32].copy(fl).addScaledVector(UP, .22).addScaledVector(bf, .18), inw); }
    c.fistNow = c.fist;
    fingers(B, R, ctx.grip, ck, p.open); if (c.fist > .02) for (let i = 0; i < 4; i++) for (let j = 1; j <= 3; j++) { const b = B['RightHand' + FN[i] + j]; if (b) b.quaternion.slerp(_q1.copy(R[b.name].lq).multiply(_q3.setFromEuler(_e.set(SPR[i][j - 1] * 1.1 - twist(R[b.name]), 0, 0))), Math.min(1, c.fist)); } fig.updateWorldMatrix(true, true);
    // head: level, eyes down the line of the dart
    { const hw = wp(_t[11], B.Head).addScaledVector(UP, c.head.c.y * scale), l = _t[12].subVectors(target, hw), y0 = Math.atan2(-l.x, -l.z), yb = Math.atan2(Math.sin(fig.rotation.y + yaw), Math.cos(fig.rotation.y + yaw)), y = y0 + Math.atan2(Math.sin(yb - y0), Math.cos(yb - y0)) * c.cam + (sw * 1.6 * calm + (M ? M.shake : 0)) * D, pt = cl(Math.atan2(l.y, Math.hypot(l.x, l.z)), -.3, .3) - p.nod * D + br * .3 * calm * D, axh = _t[13].set(Math.cos(y), 0, -Math.sin(y)); _q3.setFromAxisAngle(UP, y); const w = c.hq || (c.hq = new Q()); w.setFromAxisAngle(axh, pt * .8).multiply(_q3); const bz = _t[14].set(-Math.sin(y), 0, -Math.cos(y)); w.premultiply(_q1.setFromAxisAngle(bz, 3 * D)); const lead = root.TOPS_DF && root.TOPS_DF.on && ck === 'tdavid' ? 0 : 0; if (B.Neck) { B.Neck.getWorldQuaternion(_q1); const tgt = _q3.copy(w).multiply(R[B.Neck.name].q); put(B.Neck, _q1.slerp(tgt, .45).clone()); } put(B.Head, _q1.copy(w).multiply(R[B.Head.name].q).clone()); }
    fig.updateWorldMatrix(true, true); darts(fig, c, p, target, scale); return true;
  }
  /* standing at ease (home, title, hero pictures): weight on one leg, arms in, elbows soft, hands half closed */
  const REL = [[.30, .42, .26], [.38, .52, .32], [.46, .60, .36], [.52, .66, .40]];
  function stand(fig, ctx) {
    const u = fig.userData, B = u.B, R = ctx.R; if (!B || !B.RightArm || !B.RightHandIndex1) return false; const c = calib(fig, B, R), scale = fig.scale.y || 1, t = clock() / 1000, br = Math.sin(t * 1.4);
    if (!c.all) c.all = Object.keys(B).filter(n => B[n] && B[n].isBone && R[B[n].name]).map(n => [B[n], R[B[n].name]]); for (const [b, r] of c.all) b.quaternion.copy(r.lq); B.Hips.position.copy(c.hipL); fig.updateWorldMatrix(true, true);
    const Wq = new Q(); fig.getWorldQuaternion(Wq); const f = new V3(0, 0, -1).applyQuaternion(Wq), r = new V3(1, 0, 0).applyQuaternion(Wq), sp = ['Spine', 'Spine1', 'Spine2'].map(n => B[n]).filter(Boolean); spin(B.Hips, f, 2.2 * D); for (const s of sp) { spin(s, f, -2.6 / sp.length * D); spin(s, r, -(2 + br * .4) / sp.length * D); }
    for (const L of c.legs) { if (!L.U || !L.K || !L.F) continue; const sg = L.s === 'Right' ? 1 : -1, H0 = _t[5].copy(L.foot).multiplyScalar(scale).applyQuaternion(Wq).add(wp(_t[20], fig)); H0.addScaledVector(f, sg * -.02); const S = wp(_t[6], L.U), kn = _t[7].copy(S).addScaledVector(f, .5).addScaledVector(UP, -.2), E = ik(S, H0, kn, L.a * scale, L.b * scale, _t[9]), s0 = _t[10].set(0, 0, -1); aim(L.U, R[L.U.name].q, L.du, s0, _t[12].subVectors(E, S), f); aim(L.K, R[L.K.name].q, L.dk, s0, _t[12].subVectors(H0, E), f); put(L.F, _q1.setFromAxisAngle(UP, -sg * .16).multiply(Wq).multiply(R[L.F.name].q)); }
    fig.updateWorldMatrix(true, true); for (const s of ['Right', 'Left']) { const A = c[s], sg = s === 'Right' ? 1 : -1, wide = cl((c.chestF - .14) * 1.3, 0, .2), dU = _t[4].copy(DN).addScaledVector(r, sg * (.17 + wide)).addScaledVector(f, .02).normalize(), dF = _t[5].copy(DN).addScaledVector(r, sg * (.02 + wide * .4)).addScaledVector(f, s === 'Right' ? .42 : .50).normalize(), inn = _t[6].copy(r).multiplyScalar(-sg).addScaledVector(f, -.25);
      aim(B[s + 'Arm'], R[B[s + 'Arm'].name].q, A.up, A.palm, dU, inn); aim(B[s + 'ForeArm'], R[B[s + 'ForeArm'].name].q, A.fore, A.palm, dF, inn); aim(B[s + 'Hand'], R[B[s + 'Hand'].name].q, A.fing, A.palm, _t[7].copy(dF).addScaledVector(DN, .25), inn);
      for (let i = 0; i < 4; i++) for (let j = 1; j <= 3; j++) { const b = B[s + 'Hand' + FN[i] + j]; if (b) b.quaternion.copy(R[b.name].lq).multiply(_q3.setFromEuler(_e.set(sg * (REL[i][j - 1] - twist(R[b.name])), 0, 0))); } }
    for (let i = 0; i < 4; i++) for (let j = 1; j <= 3; j++) { const b = B['LeftHand' + FN[i] + j]; if (b) b.quaternion.copy(R[b.name].lq).multiply(_q3.setFromEuler(_e.set(-(SPR[i][j - 1] - twist(R[b.name])), 0, 0))); }
    fig.updateWorldMatrix(true, true); spares(fig, c, scale); if (B.Neck) spin(B.Neck, f, -1.6 * D); if (u.dt) u.dt.visible = false; fig.updateWorldMatrix(true, true); return true;
  }
  function darts(fig, c, p, target, scale) {
    const u = fig.userData, B = u.B, dt = u.dt; if (dt) {
      const A = c.Right, hd = wp(_t[4], B.RightHand), f0 = _t[5].copy(A.fing), n0 = _t[6].copy(A.palm); B.RightHand.getWorldQuaternion(_q1).multiply(_q2.copy(c.rhi || (c.rhi = c.rhq.clone().invert()))); f0.applyQuaternion(_q1); n0.applyQuaternion(_q1); const Lh = A.Lh * scale * (root.TOPS_CC ? 1 : 1), g = _t[7].copy(hd).addScaledVector(f0, Lh * 1.22).addScaledVector(n0, Lh * .52), d = _t[8].subVectors(target, g).normalize(); d.y += Math.tan(p.dart * D); d.normalize(); const sd = _t[12].crossVectors(f0, n0).normalize(), i1 = wp(_t[11], B.RightHandIndex1), p1 = wp(_t[13], B.RightHandPinky1 || B.RightHandRing1); if (sd.dot(_t[14].subVectors(i1, p1)) < 0) sd.negate(); g.addScaledVector(sd, Lh * .20);
      // the grip is solved once and kept in the hand's own space; it is solved again only when the dart turns more than 2.5 degrees in the hand (the drive), so a held pose costs nothing
      if (p.open < .16 && !u._lpEmpty) { const G = c.grip || (c.grip = { d: new V3(9, 9, 9), g: new V3(), b: ['Index', 'Middle', 'Thumb'].flatMap(n => [1, 2, 3].map(k => B['RightHand' + n + k])).filter(Boolean), q: [] }), dl = _t[19].copy(d).applyQuaternion(B.RightHand.getWorldQuaternion(_q2).invert());
        if (G.q.length && dl.distanceToSquared(G.d) < .0019) { G.b.forEach((x, i) => x.quaternion.copy(G.q[i])); g.copy(G.g); B.RightHand.localToWorld(g); B.RightHand.updateWorldMatrix(false, true); }
        else { const up2 = _t[15].copy(f0).addScaledVector(d, -f0.dot(d)).normalize(), rb = .0065 * scale, go = _t[16]; for (let z = 0; z < 2; z++) { reach(B, 'RightHand', 'Index', go.copy(g).addScaledVector(up2, rb).addScaledVector(d, .010 * scale), .6); reach(B, 'RightHand', 'Middle', go.copy(g).addScaledVector(up2, rb * .8).addScaledVector(sd, -rb * .9).addScaledVector(d, .026 * scale), .5); reach(B, 'RightHand', 'Thumb', go.copy(g).addScaledVector(up2, -rb).addScaledVector(sd, rb * .3).addScaledVector(d, -.004 * scale), .6, 5); if (!z) { const m = tipOf(_t[17], B, 'RightHand', 'Index').add(tipOf(_t[18], B, 'RightHand', 'Thumb')).multiplyScalar(.5).sub(g); m.addScaledVector(d, -m.dot(d)); g.add(m.clampLength(0, .03 * scale)); } } G.d.copy(dl); G.g.copy(g); B.RightHand.worldToLocal(G.g); G.q = G.b.map((x, i) => (G.q[i] || new Q()).copy(x.quaternion)); } } c.g = (c.g || new V3()).copy(g); c.dd = (c.dd || new V3()).copy(d);
      const w = _t[9].copy(g); fig.worldToLocal(w); dt.position.copy(w); _m1.lookAt(_t[10].copy(g).add(d), g, UP); fig.getWorldQuaternion(_q1); dt.quaternion.copy(_q1.invert().multiply(_q2.setFromRotationMatrix(_m1))); dt.rotateY(Math.PI); const k = 1.08 / scale; dt.scale.set(k, k, k); dt.visible = p.open < .2 && !u._lpEmpty; dt.updateMatrixWorld(true); }
    spares(fig, c, scale);
  }
  function spares(fig, c, scale) {
    const B = fig.userData.B;
    // the spares lie through the closed fist: barrels in the curled fingers, flights up past the thumb, leaning off the shirt
    const LH = B.LeftHand; if (LH) { const sp = LH.children.filter(o => o.userData && o.userData.spare); if (sp.length) { const m1 = wp(_t[4], B.LeftHandMiddle1), m2 = wp(_t[5], B.LeftHandMiddle2), hh = wp(_t[6], LH), i1 = wp(_t[11], B.LeftHandIndex1), k1 = wp(_t[12], B.LeftHandPinky1 || B.LeftHandRing1), a = _t[7].subVectors(i1, k1).normalize(), f = _t[8].subVectors(m1, hh).normalize(), pn = _t[9].crossVectors(a, f).normalize(); const ct = _t[10].copy(m1).lerp(m2, .5); if (_t[13].subVectors(wp(_t[14], B.LeftHandMiddle3), m1).dot(pn) < 0) pn.negate(); LH.getWorldQuaternion(_q2); const iq = _q2.invert().clone(), ls = LH.getWorldScale(_t[15]).x || 1;
      sp.forEach((o, i) => { const w = _t[16].copy(ct).addScaledVector(pn, .013 * scale).addScaledVector(f, (i ? -.010 : .006) * scale).addScaledVector(a, .016 * scale), d = _t[17].copy(a).addScaledVector(pn, -.10 + i * .16).addScaledVector(f, i ? -.12 : .10).normalize(); LH.worldToLocal(w); o.position.copy(w); _m1.lookAt(_t[18].copy(ct).add(d), ct, _t[19].copy(f)); o.quaternion.copy(iq).multiply(_q1.setFromRotationMatrix(_m1)); o.scale.setScalar(1.6 / ls); }); } }
  }
  root.TOPS_LP = { on: true, THROW, K, OWN, figs: FIG, pose, stand, takes: f => !!(f && f.userData && f.userData.B && f.userData.B.RightHandIndex1 && /^(hayden|t[a-z]+)$/.test(f.userData.ck || '')), info: f => f.userData._lp, get clock() { return clock; }, set clock(f) { clock = f; },
    reset(f) { if (f.userData._lp) f.userData._lp.st = null; }, dartWorld(f) { const c = f && f.userData && f.userData._lp; return c && c.g ? c.g.clone() : null; } };
})(typeof window !== 'undefined' ? window : globalThis);
