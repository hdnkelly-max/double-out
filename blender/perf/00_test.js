// Test pose sheet: one held pose every 0.5 s. Used for weights, limits and hand shapes, never in the game.
(function (P) {
  const k = (t, o) => Object.assign({ t, e: 'h' }, o); const seq = a => a.map((o, i) => k(i * .5, o));
  P.rest_pose = { dur: .1, loop: true, L: { s: 'u', p: [.16, -.93, .1], pt: 'wrist' }, R: { s: 'u', p: [.16, -.93, .1], pt: 'wrist' }, fL: 'relax', fR: 'relax' };
  const arms = [ { p: [1.2, 0, 0] }, { p: [0, 0, 1.2] }, { p: [.35, 1.1, .1] }, { p: [.25, -.35, .75] }, { p: [.1, .2, .45] }, { p: [-.55, -.25, .75] }, { s: 'h', at: 'chin', p: [.03, -.01, .01], pt: 'tips', f: [-.3, 1, .1], n: [0, .2, -1] }, { s: 'c', p: [80, .02, .01], f: [-.6, -.7, .3], n: [-1, 0, 0] }, { s: 'm', p: [0, -.1, 1], f: [0, .5, .9], n: [-1, 0, 0], cz: 0 }, { s: 'h', p: [95, 20, .01], f: [-.2, .9, -.4], n: [-1, 0, 0] } ];
  P.test_pose = { dur: 5, L: seq(arms), R: seq(arms), fL: seq(['open', 'point', 'fist', 'relax', 'loose', 'fist', 'point', 'relax', 'clap', 'cup'].map(v => ({ v }))), fR: seq(['open', 'point', 'fist', 'relax', 'loose', 'fist', 'point', 'relax', 'clap', 'cup'].map(v => ({ v }))) };
  P.test_body = { dur: 5, c: { cw: [[0, 45, 'h'], [.5, 0, 'h']], cp: [[.5, 35, 'h'], [1, -18, 'h'], [1.5, 0, 'h']], cr: [[1.5, 20, 'h'], [2, 0, 'h']], hw: [[2, 70, 'h'], [2.5, 0, 'h']], hp: [[2.5, 35, 'h'], [3, -30, 'h'], [3.5, 0, 'h']], py: [[3, 0, 'h'], [3.5, -.35, 'h'], [4, 0, 'h']], px: [[4, .22, 'h'], [4.5, 0, 'h']], pr: [[4, 6, 'h'], [4.5, 0, 'h']] },
    footL: [{ t: 0 }, k(4, { x: 1 }), k(4.5, { z: .55, pitch: -25 })], footR: [{ t: 0 }, k(4, { x: 1.6, yaw: 30 }), k(4.5, { z: -.5, pitch: 40, x: 1 })] };
  const S = ['relax', 'open', 'flat', 'fist', 'loose', 'point', 'thumb', 'gun', 'two', 'shaka', 'cup', 'hold', 'grip', 'pinch', 'release', 'claw'];
  P.test_hand = { dur: 8, L: { s: 'u', p: [.35, -.1, .75], f: [0, 1, .1], n: [0, 0, 1] }, R: { s: 'u', p: [.35, -.1, .75], f: [0, 1, .1], n: [0, 0, 1] }, fL: seq(S.map(v => ({ v }))), fR: seq(S.map(v => ({ v }))) };
})(globalThis.TOPS_PERF);
