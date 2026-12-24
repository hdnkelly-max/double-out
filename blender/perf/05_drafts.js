// Not good enough yet, so not packed for the game (files under 10 never are). The sip clips two faces; the wait is dull on big bellies
(function (P) {
  const hang = (t, o) => Object.assign({ t, s: 'u', pt: 'wrist', p: [.17, -.9, .1], tw: 8, sw: 6 }, o);
  // a pint: up, a proper swallow, down
  P.idle_sip = { dur: 6.6, loop: true, blend: .35, lag: { head: .05 }, ev: [{ t: 2.05, n: 'sip', s: 'R' }], dR: [[0, 'glass']],
    c: { px: [[0, -.12], [2, -.09], [4, -.14]], py: -.04, pr: 4, cr: [[0, -5], [2, -2], [4, -6]], cw: [[0, 5], [1.8, -4], [3.4, 6]], cp: [[0, 0], [1.5, 1], [2, -5], [2.8, -5], [3.4, 1]], hp: [[0, 0], [1.3, 5], [1.9, -14, 'io'], [2.8, -16], [3.3, 3, 'io'], [5, -1]], hw: [[0, 8], [1.6, 0], [3.4, 2], [4.4, 14]], hr: [[0, 2], [4.4, -2]] },
    R: [{ t: 0, s: 'u', p: [.12, -.4, .68], tw: 0, sw: 8 }, { t: 1.2, s: 'u', p: [.02, -.1, .72], tw: 0, sw: 16, e: 'io' }, { t: 1.8, s: 'h', at: 'mouth', p: [.05, -.085, .14], f: [-.75, .2, .35], n: [-.35, -.1, -.95], sw: 26, cz: .2 }, { t: 2.8, s: 'h', at: 'mouth', p: [.05, -.065, .14], f: [-.75, .35, .3], n: [-.35, -.2, -.92], sw: 30, cz: .2 }, { t: 3.7, s: 'u', p: [.12, -.36, .7], tw: 0, sw: 10, e: 'io' }], L: [hang(0), hang(3, { p: [.2, -.88, .14] })], fL: 'relax', fR: 'cup', footL: [{ x: 1.2, z: .1, yaw: 20 }], footR: [{ x: 1.15, yaw: 16 }] };
  // waiting for his turn at the side of the oche: darts turned in the fingers, eyes on the other man's throw
  P.wait_oche = { dur: 6, loop: true, blend: .35, lag: { chest: .05, head: .08 },
    c: { px: [[0, .14], [3, .16]], py: -.045, pr: -5, pw: [[0, 4], [3, 7]], cr: [[0, 6], [3, 7]], cw: [[0, -6], [3, -3]], cp: [[0, 3], [3, 5]], hp: [[0, 0], [1.8, 10, 'io'], [2.9, 9], [3.5, -2, 'io']], hw: [[0, 6], [1.8, -4, 'io'], [3.4, 8, 'io']], hr: [[0, -3], [3, 2]] },
    L: [{ t: 0, s: 'c', p: [42, .22, .15], f: [-.75, .1, .55], n: [-.45, .2, -.85], sw: 50 }], R: [{ t: 0, s: 'c', p: [22, .3, .2], tw: 20, sw: 30 }, { t: 1.5, s: 'c', p: [18, .33, .205], tw: 28, sw: 30 }, { t: 3, s: 'c', p: [24, .3, .21], tw: 18, sw: 30 }, { t: 4.5, s: 'c', p: [20, .34, .2], tw: 26, sw: 30 }], fL: 'spares', dL: [[0, 'spares']], fR: [[0, 'pinch'], [.7, 'grip', 'io'], [1.5, 'pinch', 'io'], [2.3, 'grip', 'io'], [3.1, 'pinch', 'io'], [4, 'grip', 'io'], [5, 'pinch', 'io']], footL: [{ x: 1.05, yaw: 12 }], footR: [{ x: 1.5, z: .14, yaw: 30 }] };
})(globalThis.TOPS_PERF);
