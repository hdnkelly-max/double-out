/* S4 TRIPOPOSE (13 Dec, owner: "make the other Tripo characters match my character: same finger curl, same throw pose, same framing"). DEFAULT ON, kill switch ?tripopose=0
   (?tripopose=1/0 sticks for the tab). Presentation only: no throw, release, flight or score code reads anything here.
   WHAT WAS WRONG (read from the code and the 28 GLBs, 13 Dec).
   1. Fingers. The Director's hayden_grip_hold / hayden_grip_release clips hold ABSOLUTE local rotations measured on Hayden's skeleton. poseDarts wrote them onto every Tripo model. Each model's
      own rest finger bones carry a different splay and twist (rest X-twist of Index1 runs 6..23 deg, the Y/Z part up to 47 deg on the ring and pinky), so on any other model the clip
      is an arbitrary rotation away from rest: measured on tbigmal Index1 the clip turned 28 deg about an axis 86% Z, i.e. sideways, which reads as the fingers curling backwards / outwards.
      Hayden's own clip is a pure curl about the bone's local X (all 12 finger bones, axis error 0.00), and in all 28 models local +X is the same physical curl direction (world axis dot
      with Hayden's >= 0.93, none mirrored), so the curl transfers as an angle about X, not as a quaternion.
   2. Pose. The player's pane figure raises its grip by 38 deg during the pull (TOPS_TS.lift) so the dart sits beside the jaw; an opponent got no lift and drew the dart at chest height, hand flat.
   WHAT THIS DOES. grip(): per finger bone the target is Hayden's absolute curl about X (twist of the clip quaternion), applied as rest * Rx(target - the bone's own rest twist), so every model
   ends on Hayden's curl and keeps its own splay. Thumb: Hayden's delta from his own rest, composed on the model's rest. lift: the same 38 deg during pull / throw for every non-player Tripo figure.
   Data lives in this file only (GRIP source = the loaded hayden clip, nothing per-model to maintain). Framing is untouched: the pane camera already follows each figure's head bone with the same TOPS_TRCAM
   for every Tripo model; tests/s4-tripopose.js asserts it. */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;   // <<< the one line a release flips; ?tripopose=1 / ?tripopose=0 override it for a tab
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('tripopose'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_tripopose', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_tripopose'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DEFAULT_ON; };
  const ON = readFlag();
  const FINGER = /^RightHand(Index|Middle|Ring|Pinky)([123])$/, THUMB = /^RightHandThumb([123])$/;
  // quaternions as plain [x,y,z,w] so the pure maths runs in node too
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const inv = a => [-a[0], -a[1], -a[2], a[3]];
  const twistX = q => { const s = q[3] < 0 ? -1 : 1; return 2 * Math.atan2(s * q[0], s * q[3]); };   // signed angle about local X, radians
  const rx = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
  // pure: the local rotation for one right-hand bone of a model. name = bone name without the model prefix; rest = the model's rest local quat, hayRest / hayGrip = Hayden's rest and clip pose for that bone.
  function bone(name, rest, hayRest, hayGrip) {
    if (FINGER.test(name)) return mul(rest, rx(twistX(hayGrip) - twistX(rest)));
    if (THUMB.test(name)) return mul(rest, mul(inv(hayRest), hayGrip));
    return null;   // anything else in the clip (the 4th joints) is left where the pose put it
  }
  const ARR = q => [q.x, q.y, q.z, q.w];
  // in the game: write the clip onto a model's right hand. GP = RIG.grip hold / release (THREE.Quaternions by bone name), R = RIG.rest, HR = hayden's rest lookup. Returns false when it did nothing (caller then writes the raw clip).
  function apply(B, GP, R, hayRest) {
    let n = 0;
    for (const nm in GP) {
      if (!FINGER.test(nm) && !THUMB.test(nm)) continue;
      const bn = B[nm], rs = bn && R[bn.name], hr = hayRest[nm]; if (!rs || !hr) continue;
      const o = bone(nm, ARR(rs.lq), ARR(hr), ARR(GP[nm])); if (!o) continue;
      bn.quaternion.set(o[0], o[1], o[2], o[3]).normalize(); n++;
    }
    return n > 0;
  }
  root.TOPS_TP = { on: ON, lift: 38, bone, apply, twistX, DEFAULT_ON, FINGER, THUMB };
})(typeof window !== 'undefined' ? window : globalThis);
