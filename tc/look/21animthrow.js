/* TOPS MOTION, part 3: the match shot (24 Dec, Hayden: right camera angle, realistic throw). Needs 20anim1_core.js and 20anim3_rt.js; 20charpose.js stays underneath as the fallback.
   1 THROW. game4.js says {phase, pull, k}; the performance `throw` (blender/perf/20_throw.js) is read at the matching moment: address = mark set; the draw is set..back AT the thumb's pull, same frame, no lag;
     the release runs go..leave over the game's own release time, so the dart is out of the fingers on the frame the game launches it; then follow-through, the arm drops, the next dart is taken from the left hand.
     TOPS_LP.dartWorld gives the barrel in the fingers. No game number is read or written here beyond that phase.
   2 CAMERA. TOPS_SHOT.frame(fig) = the exact framing numbers (docs/look/THROW-SHOT.md); .apply(cam, ...) puts them on the pane camera.
   3 The old clip calls (playClip, the walk-on, ceremonies) are answered by the new performances where one exists. */
(function (root) {
  'use strict';
  const A = root.TOPS_ANIM, M = root.TOPS_MOTION; if (!A || !M) return; const T = root.THREE, D = Math.PI / 180, cl = M.math.cl, sm = M.math.sm, V3 = T.Vector3;
  const now = () => { const L = root.TOPS_LP; return L && L.clock ? L.clock() : performance.now(); };
  const angd = a => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
  const game = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } }; // the match state is a page-level let, not on window
  /* ---------- the throw ---------- */
  // how each man goes about it: pace between darts (1 = middling). And the three darts are not the same dart: the third is the slow, careful one
  const PACE = { tbigmal: .82, tgraham: .85, tkane: .88, tpete: .9, tpita: 1.12, tshazza: 1.18, tkayden: 1.25, tjosh: 1.15, tdave: .95, tlee: 1.05, tdavid: .95 }, DART = [{ pace: 1, tilt: -1.2, lean: 0, nod: 0 }, { pace: 1.04, tilt: 1.4, lean: .4, nod: -.8 }, { pace: .92, tilt: -3.2, lean: 1.8, nod: 1.6 }];
  const _w = new V3(), _z = new V3(), _x = new V3(), _y = new V3(), _m = new T.Matrix4(), _m2 = new T.Matrix4(), _q = new T.Quaternion(), aim = new Float64Array(3);
  function throwPose(fig, oa, target) {
    if (!A.ready()) { A.load(); return false; } const c = A.clip('throw'), t = A.mk(fig); if (!c || !t) return false; const K = c.mark, st = t.thr || (t.thr = { ph: '', last: 0, n: 0, face: '', rel: 0, sp: 2, w: 0, tilt: 0, lean: 0, nod: 0 }), n = now(); if (!oa || typeof oa !== 'object') oa = { phase: 'idle', still: true };
    // the root faces the board whatever way the game has turned the figure; the stance does the rest
    fig.updateWorldMatrix(true, false); const e = fig.matrixWorld.elements, fy = Math.atan2(-e[8], -e[10]), by = Math.atan2(target.x - e[12], target.z - e[14]); t.turn = angd(by - fy); t.hand = 3;
    let dt = st.last ? (n - st.last) / 1000 : 0; if (dt > .25 || dt < 0 || !st.ph) { dt = 0; st.fresh = true; } dt = Math.min(dt, .1); st.last = n; if (t.base !== c) { const was = !!t.base && !st.fresh; if (!was) { t.first = true; t.live = false; } A.play(fig, 'throw', { at: K.set, hold: true, fade: was ? .3 : .01 }); t.bt = K.set; if (st.fresh) st.at = K.set; } st.fresh = false; t.bs = 0; // this code moves the clip's clock
    let ph = oa.phase === 'fly' ? 'follow' : oa.phase || 'idle'; const mood = oa.pers || (ph === 'celebrate' ? (oa.big ? 'sig' : 'celebrate') : null); if (ph === 'celebrate') ph = 'idle'; let at = st.at == null ? K.set : st.at; const p = cl(oa.pull || 0, 0, 1), k = cl(oa.k || 0, 0, 1);
    // which dart of the visit is this: the landed ones, or one more while a thrown one is still in the air
    const G = game(), landed = G && G.visit ? G.visit.length : 0, resting = at >= K.r0, before = at < K.go - 1e-6; if (landed > st.rel) st.rel = Math.min(3, landed); else if (landed < st.rel && (before || resting) && ph !== 'throw' && ph !== 'follow') st.rel = landed; let won = false; try { const q = G && G.p && G.p[G.cur]; won = !!(q && q.score === 0 && landed > 0); } catch (e) {} const last = !!oa.empty || st.rel >= 3 || won; // three gone, or the leg is won with darts in hand: the arm goes down
    // his own pace, within 20% of the acted one, the third dart a little slower. Nothing in the game ever speeds the reload up; a new draw may cut in, on a smooth join
    const pace = cl((PACE[t.g.key] || 1) * DART[Math.min(2, st.rel)].pace, .8, 1.2);
    if (oa.still) at = K.set;
    else if (ph === 'pull') { if (st.ph !== 'pull') { const far = Math.abs(at - K.set) > .02; if (far) jump(t, c, K.set, at > K.near || before ? .16 : .3); } at = K.set + (K.back - K.set) * (p * .7 + sm(p) * .3); }
    else if (ph === 'throw') { if (st.ph !== 'throw') jump(t, c, K.go, .05); at = K.go + (K.leave - K.go) * k; }
    else { if (ph === 'follow' && st.ph !== 'follow') { if (at < K.leave || at > K.hold) at = K.leave; st.n++; st.rel = Math.min(3, st.rel + 1); } // from the release the arm runs on its own clock
      if (resting) { if (last || !(landed === 0 && st.rel === 0)) at = Math.min(K.r1, at + dt * pace); else at = 0; } // arm down after the third dart; at the next visit it comes up from there (0 and r1 are the same pose)
      else if (at >= K.go - 1e-6) { at += dt * (at < K.down ? 1 : pace); if (last && at >= K.down) at = K.r0 + (at - K.down); else if (at >= K.end) at = K.set; } // down = r0 and end = set, pose for pose
      else if (last) { at = K.r1; jump(t, c, at, .5); }
      else if (at < K.set) at = Math.min(K.set, at + dt * pace); else { if (st.ph === 'pull') jump(t, c, K.set, .28); at = K.set; } }
    const grabbed = c.ev[1].t; st.sp = Math.max(0, Math.min(2, last && !won ? 0 : at >= K.leave && at < grabbed ? 3 - st.rel : 2 - st.rel)); t.g.st.next = Math.max(0, Math.min(1, 2 - st.rel));
    if (at >= K.near && st.at < K.near && at < K.end) A.bobble(fig, .28, { x: 0, z: .5, y: .5 }); // one small nod of the big head as the arm settles
    st.ph = ph; st.at = at; t.bt = at; const loading = at >= K.down && at < K.near || resting; t.aimT = ph === 'pull' || ph === 'throw' ? 1 : loading || at < K.set - .15 ? .25 : ph === 'follow' ? .5 : .75; t.pre = vary; { const V = DART[Math.min(2, st.rel)], q = 1 - Math.exp(-dt * 5); st.tilt += (V.tilt - st.tilt) * q; st.lean += (V.lean - st.lean) * q; st.nod += (V.nod - st.nod) * q; } st.empty = last; st.phase = ph;
    // events the clip crosses on its own clock (the grab) are told; the release is told on its frame
    if (ph === 'follow' && st.told !== st.n) { st.told = st.n; A.fire(t, c.ev[0]); } if (A.throwFace) A.throwFace(t, ph, p, k, oa, mood, at, K);
    // eyes and head on the board; on a finish, or late in a decider, the face knows (read only)
    if (t.lookT !== target && target) { t.lookT = target; } st.glance = c.glance ? M.ev(c.glance, at) : 0; t.lookW = (last ? .35 : 1) * (1 - st.glance); try { const m = G && G.p && G.p[G.cur]; st.finish = !!(m && !G.done && m.score <= 170 && m.score > 0 && m.score !== 169 && m.score !== 168 && m.score !== 166 && m.score !== 165 && m.score !== 163 && m.score !== 162 && m.score !== 159); st.tense = !!(root.LOOK && root.LOOK.hush); } catch (x) {}
    A.tick(fig, dt); seat(t, target, at, c); return true;
  }
  function vary(t) { const c = t.g.st.c, s = t.thr; c[M.CI.hr] += s.tilt; c[M.CI.hp] += s.nod; c[M.CI.cr] -= s.lean; c[M.CI.pr] -= s.lean * .4; }
  function jump(t, c, at, fade) { t.bt = at; A.join(t, fade); }
  // the dart in the fingers and the spares in the other fist
  function seat(t, target, at, c) { const g = t.g, h = t.h, fig = t.fig, u = fig.userData, S = t.S, cy = Math.cos(t.wy), sy = Math.sin(t.wy), dx = (target.x - t.wp[0]) / S, dz = (target.z - t.wp[2]) / S; aim[0] = cy * dx - sy * dz; aim[1] = (target.y - t.wp[1]) / S; aim[2] = sy * dx + cy * dz; const held = t.thr.phase === 'pull' ? 'grip' : M.heldAt(c.dt[1], at), left = t.thr.sp;
    g.st.aim = aim; M.darts(g, g.st, held, left, aim); fig.updateMatrixWorld(true); const dt = u.dt; if (dt) { dt.visible = g.dart.on > 0 && t.thr.phase !== 'follow'; put(dt, fig, t, g.dart); }
    let n = 0; const L = t.B.LeftHand; if (L) for (let i = 0; i < L.children.length; i++) { const d = L.children[i]; if (d.userData.spare && n < 2) put(d, L, t, g.sp[n++]); } }
  function world(t, p, o) { const c = Math.cos(t.wy), s = Math.sin(t.wy); return o.set(t.wp[0] + (c * p[0] + s * p[2]) * t.S, t.wp[1] + p[1] * t.S, t.wp[2] + (-s * p[0] + c * p[2]) * t.S); }
  function put(d, parent, t, X) { world(t, X.p, _w); const c = Math.cos(t.wy), s = Math.sin(t.wy); _z.set(-(c * X.d[0] + s * X.d[2]), -X.d[1], -(-s * X.d[0] + c * X.d[2])).normalize(); _x.set(0, 1, 0).cross(_z); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x); const k = SHOT.dart; _m.makeBasis(_x.multiplyScalar(k), _y.multiplyScalar(k), _z.multiplyScalar(k)).setPosition(_w); _m2.copy(parent.matrixWorld).invert().multiply(_m).decompose(d.position, d.quaternion, d.scale); }
  /* ---------- the camera ---------- */
  const LS = root.TOPS_SHOT; /* look-light's 11shot.js: match-dart push, reaction cut, and the framing until a throw performance is loaded */
  const SHOT = root.TOPS_SHOT = { on: true, an: 8 /* degrees round toward his face from dead square */, lens: 65, sensor: 36, head: .588 /* across the frame */, top: .08, cut: .47 /* of the leg, from the floor: mid-thigh */, pad: .05, push: .08, dart: 1.4 /* the darts in his hands are drawn this much bigger, to read on a phone; the one in flight is not */, cam: null,
    // the numbers for one figure, in metres round his feet, x = toward the board, all from the solved performance: they do not change while he plays
    frame(fig) { const t = A.ready() && A.mk(fig), c = t && A.clip('throw'); if (!t || !c) return null; if (t.shot) return t.shot; const g = M.rig(n => { const r = g0(t, n); return r; }, t.g.M, { key: t.g.key }), K = c.mark; let top = 0, reach = 0, hz = 0, lo = 9; for (const x of [K.set, K.go, K.leave, K.hold]) { M.poseAt(g, c, x); let r = 0; for (let y = 40; y <= 90; y += 10) { const Y = Math.sin(y * D), Z = Math.cos(y * D); r = Math.max(r, M.headR(g, 0, Y, Z) * Y, M.headR(g, 0, Y, -Z) * Y); } top = Math.max(top, g.wp[16] + g.hc[1] + r); if (x === K.set) { hz = g.wp[17] + g.hc[2]; } const H = g.S[1]; reach = Math.max(reach, g.wp[H.H * 3 + 2] + H.hlen); }
      const h = t.h; return t.shot = { top: top * h, cut: (g.rp[M.IX.LeftLeg * 3 + 1] + g.leg * .24) * h, headX: hz * h, reach: (reach + .02) * h }; },
    // aspect = pane width / height; hid = share of the pane's height the score dock covers; k = 0..1 push-in for a match dart
    apply(cam, fig, board, aspect, hid, k) { const f = SHOT.on && fig && SHOT.frame(fig); if (!f) return false; const t = fig.userData.tm; if (!t.thr || t.base !== A.clip('throw')) return false; const S = t.S / t.h, vis = 1 - (hid || 0); let H = (f.top - f.cut) * S / (1 - SHOT.top); const need = (f.reach - f.headX) * S * (1 + SHOT.pad) / SHOT.head; let W = H / vis * aspect; if (W < need) { H *= need / W; W = need; }
      const full = H / vis; const n = now() / 1000, br = 1 - .006 * (1 + Math.sin(n * .7)); let z = br * (1 - SHOT.push * sm(k || 0)); const vf = 2 * Math.atan(SHOT.sensor / 2 / SHOT.lens), dist = (W * z / 2) / Math.tan(vf / 2), fw = Math.atan2(board.x - t.wp[0], board.z - t.wp[2]), bx = Math.sin(fw), bz = Math.cos(fw), a = SHOT.an * D; // b = toward the board, l = his open side (his left), where the camera stands
      const topY = t.wp[1] + f.top * S + SHOT.top * H * z - (1 - z) * H * .30, cy = topY - full * z / 2, cx = f.headX * S + (SHOT.head - .5) * W * z; const lx = bz, lz = -bx, dx = lx * Math.cos(a) + bx * Math.sin(a), dz = lz * Math.cos(a) + bz * Math.sin(a);
      cam.position.set(t.wp[0] + bx * cx + dx * dist, cy, t.wp[2] + bz * cx + dz * dist); cam.up.set(0, 1, 0); cam.lookAt(t.wp[0] + bx * cx, cy, t.wp[2] + bz * cx); cam.fov = 2 * Math.atan(full * z / 2 / dist) / D; SHOT.last = { dist, fov: cam.fov, cy, W, H: full }; return true; } };
  if (LS && LS.cam) { SHOT.C = LS.C; SHOT.state = LS.state; SHOT.react = LS.react; SHOT.clear = LS.clear; SHOT.zoom = LS.zoom;
    // the one call game4.js makes. LS.cam runs every frame, so its push and its reaction are always current; the exact throw framing then replaces it, except during a reaction cut
    SHOT.cam = (c, f, o) => { const r = LS.cam(c, f, o); if (LS.state.rx) return r; return SHOT.apply(c, f, o.board, o.aspect, o.hid, LS.state.m) || r; }; }
  const g0 = (t, n) => { const g = t.g, i = M.IX[n]; if (i == null) { const m = /^(Left|Right)Hand(\w+)4$/.exec(n); return null; } return g.has[i] ? [g.rp[i * 3], g.rp[i * 3 + 1], g.rp[i * 3 + 2], g.rq[i * 4], g.rq[i * 4 + 1], g.rq[i * 4 + 2], g.rq[i * 4 + 3]] : null; };
  if (root.TOPS_BPDARTS == null) root.TOPS_BPDARTS = 1; // the pane used to enlarge the held dart itself; it keeps only its glow
  /* the match-dart push: 2 s in, straight back out, never while he draws */
  let pk = 0, pt = 0; SHOT.want = null; SHOT.tick = (on, locked) => { const n = now(), d = Math.min(100, n - pt); pt = n; if (!locked) pk = cl(pk + (on ? d / 2000 : -d / 350), 0, 1); return pk; };
  /* ---------- install over the older pose code (loaded after this file) ---------- */
  // how long until this man is settled in his aim again (ms), 0 when he is. The game's opponent waits for it instead of starting his next draw with his hand at his belt
  function reloadMs(fig) { const t = fig && fig.userData.tm, s = t && t.thr, c = s && A.clip('throw'); if (!c || t.base !== c || s.at == null) return 0; const K = c.mark, pace = cl((PACE[t.g.key] || 1) * DART[Math.min(2, s.rel)].pace, .8, 1.2); if (s.rel >= 3 || s.at < K.leave - .001 || s.at >= K.end) return 0; return Math.max(0, (K.down - s.at)) * 1000 + (K.end - Math.max(s.at, K.down)) / pace * 1000; }
  A.reloadMs = reloadMs;
  function pacing() { const K = root.LOOK; if (!K || !K.pause || K._tm) return; K._tm = 1; const old = K.pause; K.pause = function (kind) { const ms = old.apply(this, arguments); if (kind !== 'ai' || ms < 190) return ms; /* under 190 = the player has tapped to hurry him on: then the draw cuts in on a smooth join */ try { const G = game(); if (G && !G.online) return Math.max(ms, Math.min(1900, reloadMs(root.TOPS_DBG && root.TOPS_DBG.opp ? root.TOPS_DBG.opp() : oppFig()))); } catch (e) {} return ms; }; }
  function oppFig() { for (let i = 0; i < A.LIVE.length; i++) { const t = A.LIVE[i]; if (t.thr && !t.fig.userData.fpv && t.fig.visible !== false) return t.fig; } return null; }
  function install() { pacing(); const L = root.TOPS_LP; if (!L || L._tm) return; L._tm = 1; const old = L.pose, dw = L.dartWorld; L.pose = function (fig, oa, target, ctx) { try { if (throwPose(fig, oa, target)) { if (fig.userData.fpv && L.figs) L.figs.me = fig; return true; } } catch (e) { if (!root.__tmE) { root.__tmE = e; console.error('throw', e); } } return old.apply(this, arguments); };
    L.dartWorld = function (fig) { const t = fig && fig.userData.tm; if (t && t.thr && t.g.dart && t.base === A.clip('throw')) return world(t, t.g.dart.p, new V3()); return dw.apply(this, arguments); }; }
  if (root.document && root.document.addEventListener) { if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', install); else setTimeout(install, 0); }
  /* ---------- the old clip names ---------- */
  const OLD = { idle: 'idle_a', breathe: 'idle_b', shift: 'idle_c', bored: 'idle_d', walk: 'walk_confident', talk: 'talk_a', pump: 'act_fist2', cheer: 'act_roar_turn', victory: 'act_roar_turn', happy: 'act_clench', clap: 'clap', drink: 'idle_sip', look: 'idle_c', no: 'act_nod', disappointed: 'lose_a', defeated: 'lose_a', argue: 'talk_a' };
  function legacy(fig, name, o) { const n = OLD[name]; if (!n || !A.ready() || !A.has(n)) return null; const t = A.mk(fig); if (!t) return null; t.turn = 0; if (!A.play(fig, n, { once: !!(o && o.once), fade: o && o.fade, at: o && o.t, hold: !!(o && o.once), treadmill: false })) return null; t.hand = 3;
    const u = fig.userData; if (!u.mixer || !u.mixer.tm) u.mixer = { tm: t, time: 0, update(d) { t.hand = 3; A.tick(fig, d); return this; }, stopAllAction() { return this; }, clipAction() { return u.act; }, uncacheRoot() {}, existingAction() { return null; } };
    const a = { tm: true, _clip: { duration: A.clip(n).dur, tracks: [] }, get time() { return t.bt; }, set time(v) { t.bt = v; }, get timeScale() { return t.bs; }, set timeScale(v) { t.bs = v; }, enabled: true, weight: 1, clampWhenFinished: false, loop: 0, getClip() { return this._clip; }, isScheduled: () => t.base === A.clip(n), isRunning: () => t.base === A.clip(n) }; for (const k of ['play', 'reset', 'stop', 'setLoop', 'fadeIn', 'fadeOut', 'crossFadeTo', 'crossFadeFrom', 'setEffectiveTimeScale', 'setEffectiveWeight']) a[k] = function () { return this; }; u.act = a; return a; }
  A.legacy = legacy; A.OLD = OLD; A.throwPose = throwPose; A.installThrow = install;
})(typeof window !== 'undefined' ? window : globalThis);
