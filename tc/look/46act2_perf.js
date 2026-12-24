/* TOPS ACTING, part 2: the performances (24 Dec, look-acting). Written on controls for TOPS_MOTION (look-anim, docs/look/ANIM.md), never on joint angles, so one line fits Lee and Big Mal alike.
   Every action: anticipation .12 to .25 s, a fast stroke, past it, settle; hips lead, chest follows, head last; weight on one leg; the two arms never do the same thing at the same time. */
(function (root) {
  'use strict';
  const A = root.TOPS_ACT; if (!A) return; const P = A.perf;
  // hands at ease, elbows soft, a touch different left and right
  const RL = { s: 'u', p: [.22, -.88, .16], pt: 'wrist', sw: 0 }, RR = { s: 'u', p: [.26, -.84, .22], pt: 'wrist', sw: 6 }, at = (t, o, e) => Object.assign({ t }, o, e ? { e } : {});

  P('clench', { dur: 2.2, bob: 1,
    c: { py: [[0, -.015], [.16, -.09, 'o'], [.34, .0, 'o'], [.44, -.05, 'o'], [.78, -.02], [.90, -.055, 'o'], [1.3, -.015], [2.2, -.015]], px: [[0, .06], [.34, .10, 'io'], [1.4, .08], [2.2, .06]], pr: [[0, 3], [.34, 5], [2.2, 3]], pw: [[0, -6], [.18, -14, 'o'], [.40, 10, 'o'], [1.4, 4], [2.2, -4]],
      cp: [[0, 2], [.16, 12, 'o'], [.36, -5, 'o'], [.46, 8, 'o'], [.78, 3], [.90, 9, 'o'], [1.4, 1], [2.2, 2]], cw: [[0, -4], [.18, -14, 'o'], [.42, 12, 'b'], [1.4, 6], [2.2, -2]], cr: [[0, -2], [.42, -6, 'o'], [2.2, -2]],
      hp: [[0, 2], [.18, 14, 'o'], [.44, -4, 'o'], [.56, 8, 'o'], [.82, 2], [.96, 9, 'o'], [1.5, -3], [2.2, 0]], hw: [[0, 0], [.2, -10], [.5, 8, 'o'], [1.5, 4], [2.2, 0]], hr: [[0, 0], [.46, -7, 'o'], [1.5, 4], [2.2, 0]] },
    R: [at(0, RR), { t: .17, s: 'u', p: [.36, -.62, .30], e: 'o' }, { t: .36, s: 'u', p: [.42, .06, .72], pt: 'fist', tw: -20, sw: 10, e: 'o' }, { t: .46, s: 'u', p: [.34, -.16, .62], pt: 'fist', tw: -30, sw: 6, e: 'o' }, { t: .80, s: 'u', p: [.38, -.04, .64], pt: 'fist', tw: -25, sw: 8 }, { t: .92, s: 'u', p: [.32, -.24, .58], pt: 'fist', tw: -30, sw: 6, e: 'o' }, { t: 1.45, s: 'u', p: [.32, -.30, .54], pt: 'fist', tw: -20 }, at(2.2, RR, 'io')],
    L: [at(0, RL), { t: .20, s: 'u', p: [.30, -.72, -.10], pt: 'wrist', e: 'o' }, { t: .46, s: 'u', p: [.42, -.66, .10], pt: 'wrist', e: 'o' }, { t: 1.4, s: 'u', p: [.30, -.80, .12], pt: 'wrist' }, at(2.2, RL)],
    fR: [[0, 'relax'], [.26, 'fist', 'o'], [1.6, 'fist'], [2.1, 'loose']], fL: [[0, 'relax'], [.34, 'fist'], [1.5, 'loose'], [2.2, 'relax']], footL: { t: 0, x: 1.05, yaw: 14 }, footR: { t: 0, x: 1.15, z: -.06, yaw: 22 },
    face: { grit: [[0, 0], [.14, .5, 'o'], [.36, 1, 'o'], [1.0, .9], [1.4, 0]], browDown: [[0, 0], [.2, .8, 'o'], [1.2, .5], [1.6, 0]], happy: [[1.1, 0], [1.6, .7], [2.2, .5]] } });
})(typeof window !== 'undefined' ? window : globalThis);
