/* S4 DAVIDFIX (15 Dec, Hayden: "David's body is the wrong way round and his head looks big, fix it so it's the same model as me in orientation"). DEFAULT ON, kill switch ?davidfix=0
   (?davidfix=1/0 sticks for the tab through sessionStorage, never localStorage; a fresh tab is default on). Presentation only: no throw, release, flight or score code reads anything here.
   WHAT WAS MEASURED (tdavid.glb against hayden.glb, the reference, 15 Dec; tests/davidfix.js repeats it on the shipped files):
   1. Orientation. Both rigs face +z with the same Hips -90 deg yaw, and the game's aim pose (poseDarts: reset to rest, the 5 deg spine lean, aimBone on the Head) puts Hips and Spine2 on EXACTLY Hayden's
      world orientation (0.00 deg apart, at the pane yaw .8). The torso is not turned a different way. The one place the two rigs part is the Head: aimBone() swings the head so the bone axis
      Head -> HeadTop_End points up (+ .12 of the look direction), and the size of that swing is the bone axis's own rest lean. Hayden's axis leans 16.70 deg off vertical, David's 12.10 deg, so
      David's head ends 4.6 deg less tipped back than Hayden's (tlee 0.4 deg). Nothing in yaw or roll differs.
   2. Head size. The head bone is not a size measure (David's bone chain is longer, 0.181 against 0.129 m to HeadTop_End), the mesh is: skull plus hair, above the head bone, is 1.09 x as wide and 1.08 x as deep
      as Hayden's at about the same height (0.36 m): 1.18 x the volume. Hair is part of the skinned mesh, so the Head bone carries all of it. A uniform 0.94 on the Head bone brings width and depth to
      within 3 % of Hayden's and the volume to 0.98 x. (tlee is within 4 % on every axis: left alone.)
   WHAT THIS DOES (data in TBL, keyed like TRK in game4.js; Hayden has no entry and is never touched).
   head(root, key): the Head bone's own scale is remembered once (userData survives clone) and the table scale is always set from it, never multiplied onto the current value: idempotent, and the off switch restores it.
   rest(restMap, key): RIG.rest[<key>_HeadTop_End].p is turned about the lateral axis, about the Head bone, until its lean equals Hayden's 16.70 deg (the original is kept in dfP0 and the result is always computed from it).
   aimBone() reads that vector as the head's rest axis, so the head takes Hayden's carriage; every other reader of RIG.rest (arms, grips, hips) never looks at HeadTop_End. */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;   // <<< the one line a release flips; ?davidfix=1 / ?davidfix=0 override it for a tab
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('davidfix'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_davidfix', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_davidfix'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DEFAULT_ON; };
  const ON = readFlag();
  const REF = 'hayden';                                  // the owner's own character: the reference, never touched
  const REF_LEAN = 16.70 * Math.PI / 180;                // hayden.glb: Head -> HeadTop_End leans 16.70 deg off vertical (rest, measured)
  const TBL = { tdavid: { head: 0.94, lean: true } };
  const entry = k => (ON && k !== REF && TBL[k]) || null;
  // the Head bone's rest scale is kept on the bone itself; the table scale is always applied to it
  function head(rootObj, k) {
    const b = rootObj && rootObj.getObjectByName && rootObj.getObjectByName(k + '_Head'); if (!b || k === REF || !TBL[k]) return false;
    if (!b.userData.dfRest) b.userData.dfRest = b.scale.toArray();
    const e = entry(k), f = e ? e.head : 1, r = b.userData.dfRest; b.scale.set(r[0] * f, r[1] * f, r[2] * f); return true;
  }
  // rest = RIG.rest (name -> {q, p, lq}); p are THREE.Vector3 in the rest world frame (feet on the floor, the model turned to face -z): y up, z the forward lean
  function rest(R, k) {
    const h = R && R[k + '_Head'], t = R && R[k + '_HeadTop_End']; if (!h || !t || k === REF || !TBL[k]) return false;
    if (!t.dfP0) t.dfP0 = t.p.clone();
    const e = entry(k), v = t.dfP0.clone().sub(h.p);
    if (e && e.lean) {
      const len = Math.hypot(v.y, v.z), cur = Math.atan2(-v.z, v.y);          // lean (forward) off vertical, radians
      if (len > 1e-6 && cur > 0 && Math.abs(REF_LEAN - cur) < 15 * Math.PI / 180) { v.y = len * Math.cos(REF_LEAN); v.z = -len * Math.sin(REF_LEAN); }
    }
    t.p.copy(h.p).add(v); return true;
  }
  root.TOPS_DF = { on: ON, ref: REF, tbl: TBL, refLean: REF_LEAN, head, rest, scale(k) { const e = entry(k); return e ? e.head : 1; }, keys() { return Object.keys(TBL); }, DEFAULT_ON };
})(typeof window !== 'undefined' ? window : globalThis);
