/* S4 THROWANIM (backlog 34, "visible throwing mechanics"). DEFAULT ON, kill switch ?throwanim=0 (?throwanim=1/0 sticks for the tab). Presentation only.
   Off = src: window.TOPS_TA is never defined, so the three one-line hooks in game4.js (poseRigged, the spine lean in poseDarts, the end of poseDarts) do nothing.

   WHY THE OPPONENT LOOKED BETTER (read from the code, 11 Dec):
   - Both are Tripo figures posed by the same poseDarts. The opponent's arm is driven by a four-step sequence (pull 480, throw 130, follow 320, reset 220 ms) so it always
     shows a release, a follow-through and a recovery. The player's arm is driven from S.anim: 'throw' for 220 ms and then it STAYS 'throw' (k=1, dart still drawn in the
     closed hand) until the dart lands, because S.anim is only cleared by the landing callback; the 'follow' phase (which is what opens the hand and hides the held dart)
     is only reached when S.anim is null and S.flyingOwn is true, a state that never occurs. The dart leaves the hand 150 ms after the release, while the arm is still at
     68 % of the throw, so the frame shows a closed hand with the dart already in flight, and at the landing the arm snaps to idle (no follow-through, no recovery).
   - The opponent's follow pose uses the Lab release curls; Hayden's own model forces the hayden_grip_release clip, a loose curled fist, over it.
   This module changes what is DRAWN, from timestamps the game already has (S.anim.t0, S.flyingOwn, S.pulling). It reads the game, it never writes it: no timer gates the
   throw, the release moment, the flight, the landing or the score.
   1. oa(): the player's Tripo figure gets the opponent's sequence. The throw reaches full extension at the moment the dart leaves (S.flyingOwn), then follow (320 ms)
      and reset (220 ms), measured from that moment, even after the dart has landed; a new pull cuts it short.
   2. hand(): from the release the throw hand opens: index and middle straight, ring and pinky loosely curled, thumb out, then eases back to the grip over the reset.
   3. torso(): weight shift. A small coil on the pull, then the spine pitches forward and the shoulders turn through the throw, held in the follow-through and recovered. */
(function (root) {
  'use strict';
  const TA_DEFAULT_ON = true;   // <<< the one line a release flips. ?throwanim=1 / ?throwanim=0 in the page still override it for a test
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('throwanim'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_throwanim', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_throwanim'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return TA_DEFAULT_ON; };
  if (!readFlag()) return;

  const REL_MS = 150;     // the game launches the dart this long after the release press (release(): setTimeout 150); the throw reaches full extension in this time
  const relMs = () => root.TOPS_FEEL && root.TOPS_FEEL.REL || REL_MS;   // look 30feel lets the dart go sooner; the arm reaches full stretch with it
  const FOLLOW = 320, RESET = 220;   // the opponent's own follow and reset durations
  const rad = Math.PI / 180;
  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const outQ = x => 1 - Math.pow(1 - clamp01(x), 2);
  const sNow = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };

  const cur = { t0: 0, rel: 0 };   // the throw being drawn: its start stamp and the moment its dart left (0 = not yet)

  // the frame's throw phase for the player's figure. Returns an oa for poseRigged, or the game's own oa with a marker when nothing is changed
  let last = null;   // the last phase handed to the pose (QA reads it)
  const NOTA = { tr: -1 };   // shared marker: no allocation per frame
  const withTa = o => { _w.phase = o.phase; _w.pull = o.pull; _w.k = o.k; _w.t0 = o.t0; _w.big = o.big; _w.ta = NOTA; return _w; };
  const _w = { phase: 'idle', pull: 0, k: 0, ta: NOTA };
  const _f = { phase: 'follow', pull: 1, k: 0, ta: { tr: 0 } }, _t = { phase: 'throw', pull: 1, k: 0, ta: NOTA }, _id = { phase: 'idle', pull: 0, k: 0, ta: NOTA };
  const follow = (ph, k, tr) => { _f.phase = ph; _f.pull = ph === 'follow' ? 1 : 0; _f.k = k; _f.ta.tr = tr; return _f; };
  let lastFig = null, lastS = null;
  function oa(fig, o) { return (last = oa0(fig, o)); }
  function oa0(fig, o) {
    if (o && (o.celebrate || o.pers || o.phase === 'celebrate')) return o;   // a match moment (miss, celebrate, 180) is the game's, untouched
    if (root.TOPS_DEBUGHOOKS && typeof root.TOPS_TA_T === 'number') {   // QA stills: draw the frame at this many ms from the release (negative = before it, in the throw)
      const tr = root.TOPS_TA_T;
      if (tr < 0) { _t.k = clamp01(1 + tr / relMs()); return _t; }
      if (tr < FOLLOW) return follow('follow', tr / FOLLOW, tr);
      if (tr < FOLLOW + RESET) return follow('reset', (tr - FOLLOW) / RESET, tr);
      return withTa(o);
    }
    const s = sNow(), now = performance.now(); if (!s) { cur.t0 = 0; cur.rel = 0; return withTa(o); }
    if (s !== lastS || fig !== lastFig) { lastS = s; lastFig = fig; cur.t0 = 0; cur.rel = 0; }   // a new match or a rebuilt figure starts clean
    if (s.pulling) { cur.t0 = 0; cur.rel = 0; return withTa(o); }
    const a = s.anim;
    if (a && a.kind === 'throw' && a.t0 !== cur.t0) { cur.t0 = a.t0; cur.rel = 0; }
    // the release is the frame in which the dart is seen in the air (S.flyingOwn): the game launches it REL_MS after the press, and a slow frame must not skip the opening
    if (cur.rel === 0 && a && a.kind === 'throw' && s.flyingOwn) cur.rel = now;
    if (cur.rel > 0) {
      const tr = now - cur.rel;
      if (tr < FOLLOW) return follow('follow', tr / FOLLOW, tr);
      if (tr < FOLLOW + RESET) return follow('reset', (tr - FOLLOW) / RESET, tr);
      cur.rel = -1;   // this throw is drawn out
    }
    if (cur.rel < 0) {
      // a long flight (the cine follow cam, 2.4 s) outlasts the follow-through: stay on the finished recovery until the dart lands, so the held dart is not drawn back in the hand
      if (s.flyingOwn) return follow('reset', 1, FOLLOW + RESET);
      return a && a.kind === 'throw' && a.t0 === cur.t0 ? _id : withTa(o);   // a slow frame can outlast the landing callback: stay on the set
    }
    if (a && a.kind === 'throw') { _t.k = clamp01((now - a.t0) / relMs()); return _t; }   // full extension lands on the release
    return withTa(o);
  }

  // tunables (QA): finger rotations about the bone's local X, radians, positive curls on the right hand; thumb is [z, x] on the first joint and x on the others
  const P = root.TOPS_TA_P = root.TOPS_TA_P || {
    f: { Index: [-.6, -.5, -.35], Middle: [-.55, -.45, -.3], Ring: [.5, .45, .3], Pinky: [.6, .5, .35] },
    th: [.5, .4, .3, .2]
  };
  const _q = new THREE.Quaternion(), _e = new THREE.Euler();

  // the throw hand opens at the release. Applied after the pose and after the dart is seated, so the grip on the dart is untouched until the dart has left.
  // Each frame before the release the grip is remembered, and the open starts from THAT grip (not from the pose the game switches to at the release), so
  // the fingers visibly peel off the dart over OPEN_MS instead of snapping.
  const OPEN_MS = 80, FING = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'];
  const ts = fig => !!(root.TOPS_TS && root.TOPS_TS.same(fig));   // throwsame: the player's pane figure runs the cast path (Kayden's), these overrides stand down
  // throwsame: Hayden's own hand keeps the Director's hayden_grip_release clip (index and middle out, ring and pinky curled, which reads as a pointing fist on his mesh) and
  // opens from it toward the rest hand (flat, fingers out) after the release, so it opens as Kayden's and the other two Tripo hands do. The other models take the clip as it is.
  const OPEN_REST = 0.7;
  function handSame(fig, B, o, R) {
    const tr = o.ta.tr; if (tr < 0 || fig.userData.ck !== 'hayden') return;
    const w = OPEN_REST * (tr < FOLLOW ? outQ(tr / 90) : 1 - ease((tr - FOLLOW) / RESET)); if (w <= 0) return;
    let L = fig.userData._tsB; if (!L || L.B !== B) { L = fig.userData._tsB = { B, a: [] }; for (const n of FING) for (let j = 1; j <= 3; j++) { const b = B['RightHand' + n + j]; if (b) L.a.push(b); } }
    for (const b of L.a) { const rs = R[b.name]; if (rs) b.quaternion.slerp(rs.lq, w); }
    B.RightHand.updateWorldMatrix(false, true);
  }
  function hand(fig, B, o, R) {
    if (!B.RightHand) return;
    if (ts(fig)) { handSame(fig, B, o, R); return; }
    if (root.TOPS_DEBUGHOOKS) root.TOPS_TA._R = R;
    const tr = o.ta.tr, wIn = tr < 0 ? 0 : tr < FOLLOW ? outQ(tr / 90) : 1, back = tr > FOLLOW ? ease((tr - FOLLOW) / RESET) : 0;
    let L = fig.userData._taB; if (!L || L.B !== B) { L = fig.userData._taB = { B, a: [] }; for (const n of FING) for (let j = 1; j <= 3; j++) { const b = B['RightHand' + n + j]; if (b) L.a.push({ b, n, j }); } }   // the finger bones, looked up once per figure
    if (tr < 0) { for (const e of L.a) (e.b.userData._taq || (e.b.userData._taq = new THREE.Quaternion())).copy(e.b.quaternion); return; }
    for (const e of L.a) {
      const b = e.b, n = e.n, j = e.j, rs = R[b.name]; if (!rs) continue;
      _q.copy(rs.lq);
      if (n === 'Thumb') { if (j === 1) _q.multiply(_e2q(P.th[1], 0, P.th[0])); else _q.multiply(_e2q(P.th[j], 0, 0)); }
      else _q.multiply(_e2q(P.f[n][j - 1], 0, 0));
      const g = b.userData._taq;
      if (g && tr < OPEN_MS) b.quaternion.copy(g);
      b.quaternion.slerp(_q, wIn); if (back > 0 && g) b.quaternion.slerp(g, back);
    }
    B.RightHand.updateWorldMatrix(false, true);
  }
  function _e2q(x, y, z) { return _q2.setFromEuler(_e.set(x, y, z, 'XYZ')); }
  const _q2 = new THREE.Quaternion();

  // spine: pitch forward and shoulder turn, as degrees by phase. Called inside the lean block of poseDarts, before the arm is solved, so the hand and the dart follow it
  const _Y = new THREE.Vector3(0, 1, 0);
  function torso(fig, B, sp, o, rt0) {
    if (ts(fig)) return;
    const ph = o.phase, k = o.k || 0, p = o.pull || 0; let lean = 0, yaw = 0;
    const COIL = -3, DRIVE = 2.5, THRU = 4;   // yaw: negative turns the throwing shoulder back (coil), positive brings it through
    if (ph === 'pull') { lean = -1.2 * outQ(p); yaw = COIL * outQ(p); }
    else if (ph === 'throw') { const e = Math.pow(clamp01(k), 1.6); lean = -1.2 + (3.5 + 1.2) * e; yaw = COIL + (DRIVE - COIL) * e; }
    else if (ph === 'follow') { const e = outQ(k); lean = 3.5 + 1.5 * e; yaw = DRIVE + (THRU - DRIVE) * e; }
    else if (ph === 'reset') { const e = ease(k); lean = 5 * (1 - e); yaw = THRU * (1 - e); }
    else return;
    sp.rotateOnWorldAxis(rt0, -lean * rad); sp.rotateOnWorldAxis(_Y, yaw * rad);
    const lo = B.Spine; if (lo && lo !== sp) { lo.rotateOnWorldAxis(rt0, -lean * .3 * rad); lo.rotateOnWorldAxis(_Y, yaw * .25 * rad); }   // hips and lower back go with it: weight onto the front foot
  }

  root.TOPS_TA = { oa, hand, torso, state: cur, last: () => last, REL_MS, FOLLOW, RESET };
})(typeof window !== 'undefined' ? window : this);
