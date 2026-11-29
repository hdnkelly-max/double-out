# dir-s4-faces: Director doc 100's two-hand overhead lift (TOPS_LIFT2H rules) in Engine's finals ceremony, behind ?s4=1
import sys
f=sys.argv[1];s=open(f).read()
LIB=r'''
  // ---------- Director doc 100: the two-hand overhead lift (TOPS_LIFT2H rules), behind the S4 test flag (?s4=1, read only) ----------
  // Both fists on the two ends of the plinth, the trophy upright and centred over the head, a strip of clear air above the hair, the
  // fists forward of the face. The toy arms can't reach over the toy head, so for this pose only the forearm and hand bones are pushed
  // out along the arm (the smallest stretch that reaches, k <= 2.4; most of the arm is hidden behind the head). Two-bone IK, elbows out.
  // TOPS_LIFT2H_CER=0 turns it off (Engine's one-hand hoist); C.l2.reset() puts the bones back (done in finish()).
  const L2ON = (() => { try { return localStorage.getItem('tops_s4') === '1' && window.TOPS_LIFT2H_CER !== 0; } catch (e) { return false; } })();
  const L2HAIR = { quiff: .06, spiky: .09, mohawk: .09, swept: .04, short: .03, curly: .05, buzz: .015, bald: .01, horseshoe: .01, mullet: .03, ponytail: .03, bun: .08 };
  function l2Half(tr) {   // the plinth half-width (trophy units): widest point of the bottom 8% of the trophy
    if (tr.userData.l2half) return tr.userData.l2half; const h = tr.userData.h || .3, v = new T.Vector3(); let m = 0; tr.updateMatrixWorld(true); const inv = new T.Matrix4().copy(tr.matrixWorld).invert();
    tr.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const a = o.geometry.attributes.position, M = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); if (v.y < .08 * h) m = Math.max(m, Math.abs(v.x), Math.abs(v.z)); } });
    return (tr.userData.l2half = m || .08); }
  function l2Hair(me) { let L = null; me.traverse(o => { if (!L && o.isMesh && o.material && o.material.userData && o.material.userData.v3m) L = o.material.userData.v3m.L; }); const k = L && (L.cap ? 'buzz' : L.hair || 'bald'); return L2HAIR[k] != null ? L2HAIR[k] : .03; }
  function l2Setup(C, B) {   // once: the bone offsets to stretch, and their rest
    if (C.l2) return C.l2; const O = {}; ['Right', 'Left'].forEach(sd => { O[sd + 'F'] = B[sd + 'ForeArm'].position.clone(); O[sd + 'H'] = B[sd + 'Hand'].position.clone(); });
    const setK = k => { ['Right', 'Left'].forEach(sd => { B[sd + 'ForeArm'].position.copy(O[sd + 'F']).multiplyScalar(k); B[sd + 'Hand'].position.copy(O[sd + 'H']).multiplyScalar(k); }); };
    return (C.l2 = { setK, reset: () => setK(1), hair: l2Hair(C.me), k: 1 }); }
  // w: 0..1 blend in. Returns the point between the fists (world) once posed
  function l2Pose(C, B, fr, tr, s, w) {
    const { S: Sv, U, F } = fr, L2 = l2Setup(C, B), W = n => B[n].getWorldPosition(new T.Vector3());
    const h = tr.userData.h || .3, half = l2Half(tr) * s, gripY = .035 * h * s, top = W(B.HeadTop_End ? 'HeadTop_End' : 'Head');
    const ctr = top.clone().addScaledVector(U, L2.hair + .07 + gripY).addScaledVector(F, .12);   // fists' line: clear air + hair above the head top, forward of the face
    const want = half + .022;   // each fist centre just outside a plinth end
    const tgt = { Right: ctr.clone().addScaledVector(Sv, -want), Left: ctr.clone().addScaledVector(Sv, want) };
    L2.setK(1); B.RightArm.parent.updateMatrixWorld(true);
    const a = W('RightForeArm').distanceTo(W('RightArm')), b = W('RightHand').distanceTo(W('RightForeArm')), g = gripPoint(B, 'Right').distanceTo(W('RightHand'));
    let need = 1; ['Right', 'Left'].forEach(sd => { const d = W(sd + 'Arm').distanceTo(tgt[sd]); need = Math.max(need, (d / .97 - g) / (a + b)); });
    const k = 1 + (Math.min(2.4, need) - 1) * w; L2.k = k; L2.setK(k); B.RightArm.parent.updateMatrixWorld(true);
    const A = a * k, Bl = b * k + g;
    ['Right', 'Left'].forEach(sd => { const sh = W(sd + 'Arm'), G = tgt[sd], d = Math.min(A + Bl - 1e-4, sh.distanceTo(G)), dir = G.clone().sub(sh).normalize();
      const out = Sv.clone().multiplyScalar(sd === 'Right' ? -1 : 1).addScaledVector(F, -.35).addScaledVector(U, -.25);   // elbows out, a little back and down
      const pole = out.addScaledVector(dir, -out.dot(dir)).normalize(), ca = Math.max(-1, Math.min(1, (A * A + d * d - Bl * Bl) / (2 * A * d))), sa = Math.sqrt(1 - ca * ca);
      const E = sh.clone().addScaledVector(dir, A * ca).addScaledVector(pole, A * sa);
      aimBone(B[sd + 'Arm'], B[sd + 'ForeArm'], E.clone().sub(sh), w); aimBone(B[sd + 'ForeArm'], B[sd + 'Hand'], G.clone().sub(W(sd + 'ForeArm')), w); });
    const mid = gripPoint(B, 'Right').add(gripPoint(B, 'Left')).multiplyScalar(.5);
    return mid.addScaledVector(U, -gripY); }
'''
R=[
("  function gripPoint(B, side) {","  function gripPoint(B, side) {"),
]
a="  // after the game's own posing, right before the frame renders: clip time, the pose, the trophy and pint in hand, confetti, pyro\n  function post() {"
assert s.count(a)==1;s=s.replace(a,LIB.rstrip('\n')+"\n"+a)
# pose: centred, no torso turn
a="    hoist: { r: [[-.25, .95, .15], [.1, .98, .1]], l: [[.5, .85, .1], [.1, .99, .1]], tw: .22, hb: .14, hr: .13 },          // up over the shoulder, the other fist up"
assert s.count(a)==1;s=s.replace(a,a+"\n    lift2: { hb: .04 },   // Director doc 100: two hands over the head (arms by l2Pose), torso square to the room")
a="if (t < tl.up) return 'chest'; return 'hoist';"
assert s.count(a)==1;s=s.replace(a,"if (t < tl.up) return 'chest'; return L2ON && !(C.l2 && C.l2.off) ? 'lift2' : 'hoist';")
# arms + trophy
a="      limb('r', B.RightArm, B.RightForeArm, B.RightHand); limb('l', B.LeftArm, B.LeftForeArm, B.LeftHand);"
assert s.count(a)==1
s=s.replace(a,a+"\n      let l2p = null; if (L2ON && !pub && st && t >= tl.up && B.RightForeArm && B.LeftForeArm && B.RightHand && B.LeftHand) { try { l2p = l2Pose(C, B, { S: Sv, U, F }, st.trophy, st.trophy.scale.y, sm((t - tl.up) / 450)); } catch (e) { l2p = null; if (C.l2) { C.l2.reset(); C.l2.off = 1; } } }")
a="        else if (!pub) { const kk = sm((t - tl.up) / 450); p = (C.trChest || C.trFrom).clone().lerp(up, kk); p.y += Math.sin(kk * Math.PI) * .08; tilt = .14 * kk; }"
assert s.count(a)==1
s=s.replace(a,"        else if (!pub && l2p) { const kk = sm((t - tl.up) / 450); p = (C.trChest || C.trFrom).clone().lerp(l2p, kk); tilt = 0; }   // Director doc 100: centred between the fists, upright\n"+a)
# reset on finish
a="      try { if (C.me) { C.me.userData.fpv = C.fpv0;"
assert s.count(a)==1
s=s.replace(a,"      try { if (C.l2) C.l2.reset(); } catch (e) {}\n"+a)
a="CER.did.end = 1; const C = CER; CER = null;"
s=s.replace(a,a+" try { if (C.l2) C.l2.reset(); } catch (e) {}")
open(f,'w').write(s);print('ok')
