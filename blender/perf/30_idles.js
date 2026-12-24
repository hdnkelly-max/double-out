// Standing about, with somebody at home. Weight on one leg, hips and shoulders tipped against each other, one arm busy, the other quiet. All on long loops so a room full of them never lines up
(function (P) {
  const hang = (t, o) => Object.assign({ t, s: 'u', pt: 'wrist', p: [.17, -.9, .1], tw: 8, sw: 6 }, o), L = 'l';
  // a: weight rolls from the left leg to the right and back; the darts hand stays at the belt
  P.idle_a = { dur: 7.2, loop: true, blend: .35, lag: { chest: .06, head: .12 },
    c: { px: [[0, .15], [2.6, .15], [3.5, -.13], [6.3, -.13]], py: [[0, -.035], [3.05, -.075], [3.6, -.035], [6.75, -.075]], pz: .02, pr: [[0, -5], [2.6, -5], [3.5, 5], [6.3, 5]], pw: [[0, 5], [2.6, 4], [3.5, -5], [6.3, -4]], cr: [[0, 7], [2.7, 7], [3.7, -7], [6.4, -7]], cw: [[0, -4], [2.7, -2], [3.7, 5], [6.4, 3]], cp: [[0, -1], [3.1, 2], [3.8, -1], [6.8, 2]], hw: [[0, -6], [1.6, 4], [2.8, 2], [3.9, 14], [5.2, 10], [6.4, -4]], hp: [[0, 1], [1.7, -2], [3.2, 4], [4, -1], [6.6, 3]], hr: [[0, -3], [3.7, 4], [6.6, -2]] },
    L: [{ t: 0, s: 'c', p: [46, .2, .12], f: [-.72, -.12, .62], n: [-.45, .05, -.85], sw: 40 }, { t: 3.2, s: 'c', p: [44, .24, .125], f: [-.72, -.08, .62], n: [-.45, .05, -.85], sw: 40 }], R: [hang(0), hang(1.8, { p: [.19, -.89, .16] }), hang(3.6, { p: [.15, -.91, .06] }), hang(5.4, { p: [.17, -.89, .14] })],
    fL: 'spares', fR: [[0, 'relax'], [2.2, 'loose', 'io'], [4.4, 'relax', 'io']], dL: [[0, 'spares']], footL: [{ x: 1.15, z: .06, yaw: 14 }], footR: [{ x: 1.25, z: -.06, yaw: 24 }] };
  // b: chalks his fingers: thumb rubs across the fingertips in front of the belt, a look down, a look up
  P.idle_b = { dur: 6.4, loop: true, blend: .35, lag: { head: .06 },
    c: { px: [[0, -.13], [3.2, -.15]], py: [[0, -.04], [3, -.05]], pr: 4.5, pw: [[0, -6], [3.4, -3]], cr: [[0, -6], [3, -5]], cw: [[0, 4], [3, 7]], cp: [[0, 1], [1.2, 5], [3.8, 4], [4.6, 0]], hp: [[0, 0], [.9, 15, 'io'], [3.4, 13], [3.9, -3, 'io'], [5.4, -2]], hw: [[0, 6], [.9, -8, 'io'], [3.4, -5], [3.9, 12, 'io'], [5.4, 9]], hr: [[0, 2], [1, -3], [4, 3]] },
    R: [{ t: 0, s: 'u', p: [.1, -.5, .72], tw: -28, sw: 12 }, { t: 1, s: 'u', p: [.02, -.42, .82], tw: -38, sw: 14 }, { t: 3.3, s: 'u', p: [.04, -.44, .8], tw: -36, sw: 14 }, { t: 4.3, s: 'u', p: [.12, -.54, .7], tw: -24, sw: 12 }],
    L: [{ t: 0, s: 'c', p: [46, .2, .12], f: [-.72, -.12, .62], n: [-.45, .05, -.85], sw: 40 }], fL: 'spares', dL: [[0, 'spares']],
    fR: [0, .32, .64, .96, 1.28, 1.6, 1.92, 2.24, 2.56, 2.88].map((t, i) => [1 + t, i % 2 ? { pinch: .75, open: .25 } : { pinch: 1.05 }, 'io']).concat([[0, 'relax'], [4.4, 'relax', 'io']]).sort((a, b) => a[0] - b[0]), footL: [{ x: 1.2, z: .12, yaw: 20 }], footR: [{ x: 1.1, z: -.05, yaw: 18 }] };
  // c: hand on hip, sizes up the board, a slow nod to himself
  P.idle_c = { dur: 6.8, loop: true, blend: .4, lag: { chest: .05, head: .1 },
    c: { px: [[0, .16], [3.4, .18]], py: -.045, pr: -6, pw: [[0, 8], [3.4, 5]], cr: [[0, 8], [3.4, 9]], cw: [[0, -6], [2, -9], [4.6, -3]], cp: -2, hw: [[0, -14], [1.3, -16], [2.1, 10, 'io'], [4.8, 12], [5.8, -12, 'io']], hp: [[0, -3], [2.4, -4], [3, 5], [3.35, -3], [3.7, 4], [4.1, -3], [6, -2]], hr: [[0, -3], [2.2, 5, 'io'], [5.8, -3, 'io']] },
    L: [{ s: 'p', p: [68, .02, .035], f: [-.35, -.55, .75], n: [-.9, 0, -.4], sw: 30, cz: .3 }], fL: 'relax', R: [hang(0), hang(3.4, { p: [.19, -.88, .15] })], fR: [[0, 'loose'], [3.2, 'relax', 'io']], footL: [{ x: 1.05, z: 0, yaw: 10 }], footR: [{ x: 1.6, z: .16, yaw: 34 }] };
  // d: rocks on his heels, hands behind him, taking the room in
  P.idle_d = { dur: 6, loop: true, blend: .4, lag: { chest: .04, head: .09 },
    c: { px: [[0, .03], [3, -.03]], pz: [[0, .05], [1.5, -.06], [3, .05], [4.5, -.06]], py: [[0, -.02], [1.5, -.03], [3, -.02], [4.5, -.03]], pp: [[0, 2], [1.5, -2], [3, 2], [4.5, -2]], cp: [[0, -4], [1.6, 1], [3.1, -4], [4.6, 1]], cw: [[0, 6], [3, -6]], hw: [[0, 20], [1.8, 24], [2.7, -18, 'io'], [4.9, -22], [5.8, 18, 'io']], hp: [[0, -3], [3, -2]], hr: [[0, 3], [2.8, -3, 'io'], [5.9, 3, 'io']], sf: -12, rf: -12 },
    L: [{ s: 'c', p: [152, .02, .06], f: [-.75, -.5, .1], n: [.1, 0, -1], sw: 20 }], R: [{ s: 'c', p: [146, .06, .1], f: [-.75, -.5, .1], n: [.1, 0, -1], sw: 20 }], fL: 'relax', fR: 'loose', footL: [{ x: 1.25, yaw: 17 }], footR: [{ x: 1.25, yaw: 17 }] };
})(globalThis.TOPS_PERF);
