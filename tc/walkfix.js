/* WALKFIX (?walkfix=0 = off). Hayden, 11 Dec (iPhone, match walk-on): his body twisted and a dart came out of his face from behind his body.
   ROOT CAUSE. The walk-on plays Mixamo clips (walk, cheer, pump, idle from assets/anims.glb) on the player's Tripo figure by copying each bone's
   rotation straight across by name. A Mixamo rig and a Tripo rig do not use the same bone axes: the Tripo hips (and the hips' children) sit in a
   frame turned 90 degrees about the vertical (hayden, tdavid, tlee, tmatt, taroha, tgraham, tpriya, ttane: Hips rest rotation -90 deg yaw; tgene,
   tbigmal, tdave, tgaz, tpete, tshazza, ttama: the whole Armature is turned -90 deg), and the Tripo arms rest in an A pose, not the Mixamo T pose. A
   rotation copied across lands turned 90 degrees: the pelvis and legs face the side, the chest and arms face the camera, the head is in profile,
   and in the cheer the raised darts hand swings out beside and behind the head. OLD, not a release regression: the walk-on code, the clip file and the
   Tripo glb are byte-identical in rel-6.71 and rel-6.77 and the same frame shows in the rel-6.71 build; it surfaced when the 8 Dec fix made the walk
   clip arrive in time on a phone (before, the walk-on often skipped).
   FIX (presentation only). The clip is retargeted once per figure and clip, by pose, not by rotation value: for every bone, the Tripo bone is given
   the world orientation the Mixamo bone has in that frame, measured from each rig's own rest pose (Mixamo rest world rotations and bone directions
   are the table below, read from anims.glb; the Tripo rest is the skeleton's own inverse bind matrices). Each Tripo rest bone is first swung onto the
   Mixamo rest direction (A pose to T pose), so the same clip poses both. Then the world rotation is turned into a local one for the Tripo hierarchy.
   A figure whose bones already match Mixamo's (the Mixamo cast) is left exactly as it was: retarget returns null. Only the four walk-on clips go through
   this (tc/core.js clipOn calls TOPS_WALKFIX.retarget); the throw, poseq, v2Grip and every other clip user are untouched.
   Off = src: the module installs only window.TOPS_WALKFIX, whose retarget() returns null. */
(function (root) {
  'use strict';
  const WALKFIX_DEFAULT_ON = true;   // <<< the one line a release flips. ?walkfix=1 / ?walkfix=0 in the page still override it for a test
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('walkfix'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_walkfix', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_walkfix'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return WALKFIX_DEFAULT_ON; };
  const ENABLED = readFlag();
  const ARM_OUT = 0.75;   // radians (43 degrees): the most a raised arm is opened out
  // Mixamo rest pose, from assets/anims.glb: bone -> [qx, qy, qz, qw] world rotation, then (if it has a next bone down the chain) the unit direction to it
  const MIX = {"LeftToe_End":[-0.00615,0.71171,0.70242,0.00607],"LeftToeBase":[-0.00615,0.71171,0.70242,0.00607,-0.0173,0.0131,0.9998],"LeftFoot":[0.01708,0.41137,0.91052,-0.0378,0.0829,-0.6587,0.7478],"LeftLeg":[-8e-05,-0.03007,0.99954,-0.0025,0.005,-0.9982,-0.0601],"LeftUpLeg":[2e-05,-0.00886,0.99996,0.00251,-0.005,-0.9998,-0.0177],"RightToe_End":[-0.04941,0.70945,0.70132,0.04884],"RightToeBase":[-0.04941,0.70945,0.70132,0.04884,-0.1386,0.0114,0.9903],"RightFoot":[-0.01989,0.41508,0.90852,0.04354,-0.0956,-0.6516,0.7525],"RightLeg":[0.00011,-0.0302,0.99954,0.00334,-0.0067,-0.9982,-0.0604],"RightUpLeg":[2e-05,0.00591,0.99998,-0.00337,0.0067,-0.9999,0.0118],"LeftHandIndex4":[0.50006,0.50006,-0.49994,0.49994],"LeftHandIndex3":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,-0.0],"LeftHandIndex2":[0.50005,0.50006,-0.49994,0.49995,1.0,0.0,-0.0],"LeftHandIndex1":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,-0.0],"LeftHandMiddle4":[0.50006,0.50006,-0.49994,0.49994],"LeftHandMiddle3":[0.50006,0.50006,-0.49994,0.49994,1.0,0.0,-0.0],"LeftHandMiddle2":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,-0.0],"LeftHandMiddle1":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,-0.0],"LeftHandPinky4":[0.50006,0.50006,-0.49994,0.49994],"LeftHandPinky3":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,0.0],"LeftHandPinky2":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,0.0],"LeftHandPinky1":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,0.0],"LeftHandRing4":[0.50006,0.50006,-0.49994,0.49994],"LeftHandRing3":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,-0.0],"LeftHandRing2":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,-0.0],"LeftHandRing1":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,0.0],"LeftHandThumb4":[0.67727,0.20345,-0.5147,0.48477],"LeftHandThumb3":[0.67727,0.20344,-0.5147,0.48477,0.7746,-0.4472,0.4472],"LeftHandThumb2":[0.67726,0.20345,-0.5147,0.48478,0.7746,-0.4472,0.4472],"LeftHandThumb1":[0.67727,0.20344,-0.5147,0.48477,0.7746,-0.4472,0.4472],"LeftHand":[0.50006,0.50006,-0.49994,0.49994,1.0,-0.0,-0.0],"LeftForeArm":[0.5,0.5,-0.5,0.5,1.0,0.0,-0.0],"LeftArm":[0.5,0.5,-0.5,0.5,1.0,0.0,-0.0],"LeftShoulder":[0.4523,0.54353,-0.5299,0.46819,0.9879,0.0293,-0.1525],"HeadTop_End":[0.14184,-0.00332,-0.02318,0.98961],"LeftEye":[0.14184,-0.00332,-0.02318,0.98961],"RightEye":[0.14184,-0.00332,-0.02318,0.98961],"Head":[0.14184,-0.00332,-0.02318,0.98961,0.0039,0.9623,0.2719],"Neck":[0.14184,-0.00332,-0.02318,0.98961,0.0449,0.9587,0.2809],"RightHandIndex4":[0.50003,-0.50003,0.49997,0.49997],"RightHandIndex3":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandIndex2":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandIndex1":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandMiddle4":[0.50003,-0.50003,0.49997,0.49997],"RightHandMiddle3":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandMiddle2":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandMiddle1":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandPinky4":[0.50003,-0.50003,0.49997,0.49997],"RightHandPinky3":[-0.50002,0.50003,-0.49997,-0.49998,-1.0,0.0,0.0],"RightHandPinky2":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandPinky1":[-0.50002,0.50003,-0.49998,-0.49997,-1.0,0.0,0.0],"RightHandRing4":[0.50003,-0.50003,0.49997,0.49997],"RightHandRing3":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandRing2":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandRing1":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightHandThumb4":[0.67724,-0.20342,0.51474,0.48478],"RightHandThumb3":[0.67725,-0.20342,0.51474,0.48478,-0.7746,-0.4472,0.4472],"RightHandThumb2":[0.67724,-0.20342,0.51473,0.48478,-0.7746,-0.4472,0.4472],"RightHandThumb1":[0.67724,-0.20342,0.51473,0.48478,-0.7746,-0.4472,0.4472],"RightHand":[0.50003,-0.50003,0.49997,0.49997,-1.0,0.0,0.0],"RightForeArm":[0.5,-0.5,0.5,0.5,-1.0,0.0,0.0],"RightArm":[0.5,-0.5,0.5,0.5,-1.0,0.0,0.0],"RightShoulder":[-0.44197,0.55196,-0.5442,-0.45149,-0.9793,0.017,-0.2017],"Spine2":[0.06021,-0.00056,-0.00921,0.99814,0.0183,0.9926,0.1202],"Spine1":[-0.02148,-4e-05,0.00196,0.99977,-0.0039,0.9991,-0.0429],"Spine":[-0.05003,-0.00029,0.00575,0.99873,-0.0114,0.9949,-0.0999],"Hips":[-0.0,0.0,0.0,1.0,-0.0097,0.9812,-0.1927]};
  const NEXT = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', Head: 'HeadTop_End' };
  ['Left', 'Right'].forEach(s => { NEXT[s + 'Shoulder'] = s + 'Arm'; NEXT[s + 'Arm'] = s + 'ForeArm'; NEXT[s + 'ForeArm'] = s + 'Hand'; NEXT[s + 'Hand'] = s + 'HandMiddle1';
    ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].forEach(f => { for (let k = 1; k <= 3; k++) NEXT[s + 'Hand' + f + k] = s + 'Hand' + f + (k + 1); });
    NEXT[s + 'UpLeg'] = s + 'Leg'; NEXT[s + 'Leg'] = s + 'Foot'; NEXT[s + 'Foot'] = s + 'ToeBase'; NEXT[s + 'ToeBase'] = s + 'Toe_End'; });
  const rigOf = (T, me) => {
    const u = me && me.userData; if (!u) return null; if (u._wfRig !== undefined) return u._wfRig;
    u._wfRig = null; const ck = u.ck; if (!ck) return null;
    let sm = null; me.traverse(o => { if (!sm && o.isSkinnedMesh && o.skeleton) sm = o; }); if (!sm) return null;
    const pre = ck + '_', B = {}, bones = sm.skeleton.bones, inv = sm.skeleton.boneInverses;
    bones.forEach((b, i) => { if (!b.name.startsWith(pre)) return; const n = b.name.slice(pre.length); if (!MIX[n] || !inv[i]) return;
      const p = new T.Vector3(), q = new T.Quaternion(); new T.Matrix4().copy(inv[i]).invert().decompose(p, q, new T.Vector3()); B[n] = { n, b, p, q, par: null, kids: [] }; });
    if (!B.Hips || !B.LeftUpLeg || !B.RightUpLeg) return null;
    // some Tripo files (tgene, tbigmal, tdave, tgaz, tpete, tshazza, ttama) keep the inverse bind matrices in a frame turned about the vertical against the node
    // chain (a node above the Armature turns it back). The inverse bind poses are turned onto the Mixamo frame (left = +x) by the yaw that puts the figure's own
    // left-right leg line there, which is the frame the bones really are in when they are at rest.
    { const sd = new T.Vector3().subVectors(B.LeftUpLeg.p, B.RightUpLeg.p); sd.y = 0; const G = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2 - Math.atan2(sd.x, sd.z));
      for (const n in B) { B[n].q.premultiply(G); B[n].p.applyQuaternion(G); } }
    for (const n in B) { const pn = B[n].b.parent && B[n].b.parent.name.startsWith(pre) ? B[n].b.parent.name.slice(pre.length) : null; if (pn && B[pn]) { B[n].par = pn; B[pn].kids.push(n); } }
    // the frame the Hips rotation is local to: the glTF scene root's own space, taken from the live parent (the Tripo files differ: Armature turned, or a node above it)
    let sc = B.Hips.b.parent; while (sc && !sc.isGroup) sc = sc.parent; if (!sc || !B.Hips.b.parent) return null;   // the first Group above the node chain is the glTF scene root (named Scene in some files, unnamed in others)
    me.updateWorldMatrix(true, true);
    const root = sc.getWorldQuaternion(new T.Quaternion()).invert().multiply(B.Hips.b.parent.getWorldQuaternion(new T.Quaternion()));
    // how far the Tripo rest frames are from Mixamo's: none (a Mixamo cast figure) means nothing to retarget
    const mq = n => new T.Quaternion(MIX[n][0], MIX[n][1], MIX[n][2], MIX[n][3]);
    const need = ['Hips', 'LeftUpLeg'].some(n => B[n] && B[n].q.angleTo(mq(n)) > .35);
    const order = [], walk = n => { order.push(n); B[n].kids.forEach(walk); }; walk('Hips');
    order.forEach(n => { const m = MIX[n], x = B[n]; x.mq = mq(n); x.mqi = x.mq.clone().invert();
      let S = new T.Quaternion(); const c = NEXT[n] && B[NEXT[n]];
      if (c && m.length > 4) { const d = new T.Vector3().subVectors(c.p, x.p).normalize(); S.setFromUnitVectors(d, new T.Vector3(m[4], m[5], m[6])); }
      x.rest = S.multiply(x.q.clone()); });   // the Tripo bone's rest world rotation, swung to the Mixamo rest direction
    order.forEach(n => { const x = B[n]; x.mloc = x.par ? B[x.par].mq.clone().invert().multiply(x.mq) : x.mq.clone();
      x.off = x.par ? new T.Vector3().subVectors(x.p, B[x.par].p).applyQuaternion(B[x.par].q.clone().invert()) : new T.Vector3(); });   // the bone's rest offset in its parent's own rest frame
    // the arms: every bone under LeftArm / RightArm turns together when the arm is raised (see ARM_OUT); armLen scales the "is the hand up" test to this rig
    ['Left', 'Right'].forEach(sd => { const a = B[sd + 'Arm'], h = B[sd + 'Hand']; if (!a || !h) return; const sub = n => { B[n].side = sd; B[n].kids.forEach(sub); }; sub(sd + 'Arm'); a.armLen = h.p.distanceTo(a.p) || 1; });
    return u._wfRig = { ck, pre, B, order, root, need, k: sc.scale.x || 1 };
  };
  // a copy of the clip (hayden_<Bone>.quaternion tracks) that poses the Tripo figure the way the Mixamo clip poses a Mixamo one; null = nothing to fix
  function retarget(T, me, clip) {
    if (!ENABLED || !clip || !T || !me) return null;
    try {
      const R = rigOf(T, me); if (!R || !R.need) return null;
      const tr = {}; let times = null;
      clip.tracks.forEach(t => { if (t.name.startsWith(R.pre) && /\.quaternion$/.test(t.name)) { const n = t.name.slice(R.pre.length, -11); if (R.B[n]) { tr[n] = t; if (!times || t.times.length > times.length) times = t.times; } } });
      if (!times || !tr.Hips) return null;
      const F = times.length, out = {}, W = {}, qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion();
      const tmp = new Float32Array(4);
      R.order.forEach(n => { out[n] = new Float32Array(F * 4); });
      const samp = {}; for (const n in tr) { const t = tr[n]; if (t.times.length === F) samp[n] = t.values; else { const it = t.createInterpolant(), v = new Float32Array(F * 4); for (let f = 0; f < F; f++) { v.set(it.evaluate(times[f]), f * 4); } samp[n] = v; } }
      const pos = {}, up = new T.Vector3(0, 0, 1), ro = [new T.Quaternion(), new T.Quaternion()], v3 = new T.Vector3(), hv = new T.Vector3(), sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
      R.order.forEach(n => { pos[n] = new T.Vector3(); W[n] = { m: new T.Quaternion(), t: new T.Quaternion(), a: new T.Quaternion() }; });
      const LK = [0, 1].map(() => ({ q: new T.Quaternion(), e: new T.Quaternion(), g: 0, fist: 0 })), XA = new T.Vector3(1, 0, 0), LQ = new T.Quaternion(), FI = { Index: 0, Middle: 1, Ring: 2, Pinky: 3, Thumb: 4 }, RELAX = [[.30, .42, .26], [.38, .52, .32], [.46, .60, .36], [.52, .66, .40]], FIST = [[1.0, 1.25, .7], [1.1, 1.3, .7], [1.15, 1.3, .75], [1.15, 1.3, .75]];
      for (let f = 0; f < F; f++) {
        R.order.forEach(n => { const x = R.B[n];
          const loc = samp[n] ? qa.fromArray(samp[n], f * 4) : qa.copy(x.mloc);
          W[n].m.copy(x.par ? qb.copy(W[x.par].m).multiply(loc) : qb.identity().multiply(loc));   // the Mixamo bone's world rotation this frame
          W[n].t.copy(W[n].m).multiply(x.mqi).multiply(x.rest);                                    // the same turn from rest, applied to the Tripo bone's rest
          if (x.par) pos[n].copy(x.off).applyQuaternion(W[x.par].t).add(pos[x.par]); else pos[n].set(0, 0, 0); });
        // a hand raised above the shoulder (the cheer, the pump) comes up beside a Mixamo head; the Tripo head is far bigger, so the raised arm is opened out
        // sideways (about the figure's front-to-back axis) by up to ARM_OUT, in step with how high the hand is, so the hand and the darts in it clear the face
        ['Left', 'Right'].forEach((sd, i) => { const a = R.B[sd + 'Arm'], h = R.B[sd + 'Hand']; let k = 0; if (a && h && a.armLen) { k = sm(((pos[sd + 'Hand'].y - pos[sd + 'Arm'].y) / a.armLen - .1) / .6);
            // and a hand that comes near the head at any height (a pump to the chin): opened out by how far inside 0.55 m of the head's centre (0.19 m above the Head bone) it is
            const hc = pos.Head ? v3.copy(pos.Head).add(hv.set(0, .19 / R.k, 0)) : null; if (hc) k = Math.max(k, sm((.55 - pos[sd + 'Hand'].distanceTo(hc) * R.k) / .25)); }
          ro[i].setFromAxisAngle(up, (sd === 'Left' ? -1 : 1) * ARM_OUT * k); });
        // LOOK (24 Dec, critic: arms hang out like a mannequin, open claw hands): a hand that is down comes in to the body, the elbow bends, and the fingers curl from the model's own rest; ?look=0 = as before
        if (root.TOPS_LOOK) ['Left', 'Right'].forEach((sd, i) => { const a = R.B[sd + 'Arm']; LK[i].g = 0; if (!a || !a.armLen || !pos[sd + 'ForeArm'] || !pos[sd + 'Hand']) return; const s = sd === 'Left' ? 1 : -1, up_ = sm(((pos[sd + 'Hand'].y - pos[sd + 'Arm'].y) / a.armLen + .55) / .45), g = 1 - up_;
          v3.subVectors(pos[sd + 'ForeArm'], pos[sd + 'Arm']); const outA = Math.atan2(v3.x * s, -v3.y), want = .20; LK[i].g = g; LK[i].fist = up_; ro[i].premultiply(LK[i].q.setFromAxisAngle(up, -s * Math.max(0, outA - want) * g));
          v3.subVectors(pos[sd + 'Hand'], pos[sd + 'ForeArm']).applyQuaternion(ro[i]).normalize(); const flex = Math.atan2(v3.z, -v3.y), add = Math.max(0, .52 - flex) * g, inA = Math.max(0, Math.atan2(v3.x * s, -v3.y) - .02) * g; LK[i].e.setFromAxisAngle(XA, -add).premultiply(LK[i].q.setFromAxisAngle(up, -s * inA)); });
        R.order.forEach(n => { const x = R.B[n]; W[n].a.copy(W[n].t); if (x.side) W[n].a.premultiply(ro[x.side === 'Left' ? 0 : 1]); if (root.TOPS_LOOK && x.side && x.par) { const L = LK[x.side === 'Left' ? 0 : 1], fm = /Hand(Index|Middle|Ring|Pinky|Thumb)([123])$/.exec(n); if (!/Arm$/.test(n) || /ForeArm$/.test(n)) W[n].a.premultiply(L.e);
            if (fm) { const sg = x.side === 'Left' ? -1 : 1, fi = FI[fm[1]], j = +fm[2] - 1; if (!x.lr) { x.lr = R.B[x.par].q.clone().invert().multiply(x.q); const w = x.lr.w < 0 ? -1 : 1; x.tw = 2 * Math.atan2(w * x.lr.x, w * x.lr.w); if (Math.abs(x.tw) > .7) x.tw = 0; } const c = fi < 4 ? RELAX[fi][j] + (FIST[fi][j] - RELAX[fi][j]) * Math.max(L.fist, x.side === 'Left' ? .75 : 0) : 0;
              W[n].a.copy(W[x.par].a).multiply(x.lr); if (fi < 4) W[n].a.multiply(LQ.setFromAxisAngle(XA, sg * c - x.tw)); } }
          qc.copy(x.par ? W[x.par].a : R.root).invert().multiply(W[n].a);
          if (f > 0) { const o = (f - 1) * 4, d = out[n][o] * qc.x + out[n][o + 1] * qc.y + out[n][o + 2] * qc.z + out[n][o + 3] * qc.w; if (d < 0) qc.set(-qc.x, -qc.y, -qc.z, -qc.w); }
          qc.toArray(out[n], f * 4); });
      }
      const ri = R.root.clone().invert(), pv = new T.Vector3();
      const tracks = clip.tracks.map(t => {
        // the Hips position track (cheer, pump, idle sway): metres in the Mixamo frame, but the Tripo Hips parent is turned (root) and the file is 1/k of the figure's size (the scene is scaled by k)
        if (t.name === R.pre + 'Hips.position') { const v = t.values.slice(), a = v.slice(0, 3); for (let i = 0; i < v.length; i += 3) { pv.set(v[i] - a[0], v[i + 1] - a[1], v[i + 2] - a[2]).applyQuaternion(ri).divideScalar(R.k); v[i] = a[0] + pv.x; v[i + 1] = a[1] + pv.y; v[i + 2] = a[2] + pv.z; } return new T.VectorKeyframeTrack(t.name, Array.from(t.times), Array.from(v)); }
        if (!t.name.startsWith(R.pre) || !/\.quaternion$/.test(t.name)) return t.clone(); const n = t.name.slice(R.pre.length, -11);
        return R.B[n] && out[n] && tr[n] ? new T.QuaternionKeyframeTrack(t.name, Array.from(times), Array.from(out[n])) : t.clone(); });
      return new T.AnimationClip(clip.name, clip.duration, tracks);
    } catch (e) { try { console.warn('walkfix', e); } catch (x) {} return null; }
  }
  // cheap, cached per figure: does this figure need its clips retargeted (so clipOn can look its cache up before building anything)
  const applies = (T, me) => { if (!ENABLED || !T || !me) return false; try { const R = rigOf(T, me); return !!(R && R.need); } catch (e) { return false; } };
  // the throwing dart (u.dt) lies at a Tripo figure's feet during the walk-on: hidden for its duration, then given back as found
  const hideDart = me => { const u = me && me.userData; if (!ENABLED || !u || !u.dt || u._wfDt !== undefined) return; u._wfDt = !!u.dt.visible; u.dt.visible = false; };
  const showDart = me => { const u = me && me.userData; if (!u || u._wfDt === undefined) return; if (u.dt) u.dt.visible = u._wfDt; delete u._wfDt; };
  root.TOPS_WALKFIX = { on: () => ENABLED, retarget, applies, hideDart, showDart, DEFAULT_ON: WALKFIX_DEFAULT_ON };
})(typeof window !== 'undefined' ? window : globalThis);
