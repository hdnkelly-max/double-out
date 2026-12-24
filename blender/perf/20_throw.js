// The throw. The root faces the BOARD (+z). Right-hander, side-on: chest 55 to 60 degrees round to his left, right foot on the oche with about 75% of the weight, head square to the board.
// Marks: set (address reached), back (fully drawn), go (drive starts), leave (the dart is out of the fingers: this exact frame), hold, down. The game plays set..back against the thumb and go..leave in the release time.
(function (P) {
  const lean = L => ({ p: L * .5, r: -L * .86 }); // toward the board, for a body turned 60 degrees
  const st = { footR: [{ t: 0, x: .35, z: .4, yaw: -38 }], footL: [{ t: 0, x: 1.25, z: -.36, yaw: 66, pitch: 9 }] };
  const T = { set: .7, back: 1.16, go: 1.22, leave: 1.33, str: 1.41, hold: 1.55, down: 1.85, end: 2.7 };
  const E = (t, l, o, ph, x) => Object.assign({ t, s: 'e', p: [l, o, ph], tw: 42, fl: -26 }, x);
  P.throw = Object.assign({ dur: T.end, loop: false, blend: .3, mark: T, fast: [[T.go, T.str]], ev: [{ t: T.leave, n: 'leave', s: 'R' }, { t: 2.42, n: 'grab', s: 'R' }],
    pitch: [[0, 8], [T.set, 6], [T.back, 15], [T.go, 15], [T.leave, 7]],
    dR: [[0, 'grip'], [T.leave, 'none'], [2.42, 'grip']], dL: [[0, 'spares'], [2.42, 'spare1']],
    fR: [[0, 'dart'], [T.leave - .012, 'dart'], [T.leave + .05, 'release', 'o'], [T.hold, 'release'], [T.down, 'relax'], [2.36, 'pinch'], [2.44, 'dart']], fL: 'spares',
    R: [E(0, -10, 16, 22, { fl: -16 }), E(T.set, 4, 9, 19, { fl: -24, e: 'x' }), E(T.back, 15, 12, -21, { fl: -42, tw: 34, e: 'x' }), E(T.go, 15.5, 12, -23, { fl: -45, tw: 34, e: 'x' }), E(T.leave, 21, 8, 27, { fl: -8, tw: 50 }), E(T.str, 28, 4, 53, { fl: 16, tw: 66 }), E(T.hold, 30, 3, 55, { fl: 34, tw: 78, e: 'x' }), E(T.down - .12, 28, 4, 57, { fl: 38, tw: 76 }), E(T.down + .2, -24, 24, 88, { fl: 4, tw: 30 }),
      { t: 2.4, s: 'o', p: [.06, .06, .115], tw: 24, fl: 6 }, { t: 2.5, s: 'o', p: [.075, .1, .125], tw: 24, fl: 0 }, E(T.end, -10, 16, 22, { fl: -16 })],
    L: [{ t: 0, s: 'c', p: [51, .18, .135], f: [-.72, -.12, .62], n: [-.45, .05, -.85], sw: 60 }, { t: T.set, s: 'c', p: [51, .18, .135], f: [-.72, -.12, .62], n: [-.45, .05, -.85], sw: 60 }, { t: 2.05, s: 'c', p: [51, .18, .135], f: [-.72, -.12, .62], n: [-.45, .05, -.85], sw: 60 }, { t: 2.4, s: 'c', p: [22, .52, .185], f: [-.75, .4, .5], n: [-.35, .25, -.9], sw: 60 }, { t: T.end, s: 'c', p: [51, .18, .135], f: [-.72, -.12, .62], n: [-.45, .05, -.85], sw: 60 }],
    c: { px: [[0, -.02], [T.end, -.02]], pz: [[0, .1], [T.set, .15], [T.go, .14], [T.leave, .19], [T.hold, .2], [T.end, .1]], py: [[0, -.045], [T.set, -.05], [T.leave, -.04], [T.hold, -.035], [T.end, -.045]],
      pp: [[0, 3], [T.set, 4], [T.end, 3]], pw: 46, pr: [[0, -3], [T.set, -4], [T.hold, -5], [T.end, -3]], cw: [[0, 10], [T.set, 12], [T.go, 14], [T.leave, 8], [T.hold, 5], [T.end, 10]], cp: [[0, 1], [T.hold, 2], [T.end, 1]], cr: [[0, -2], [T.set, -3], [T.go, -2], [T.leave, -4], [T.hold, -6], [T.end, -2]],
      hw: 2, hp: [[0, -3], [T.set, -4], [T.hold, -4], [T.down, -3], [2.3, 14], [2.5, 12], [T.end, -2]], hr: 0, ru: [[0, 0], [T.go, 0], [T.leave, 4], [T.hold, 7], [T.end, 0]], br: [[0, 1], [T.set, .3], [T.down, .3], [T.end, 1]] },
    face: [[0, 'neutral', 1], [.3, 'focus', 1]] }, st);
})(globalThis.TOPS_PERF);
