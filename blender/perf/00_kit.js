// Authoring helpers. They run offline only: what ships is the plain keys they produce.
(function (G) {
  const K = G.TOPS_KIT = {};
  const w = (t, T) => ((t % T) + T) % T, key = (a, T) => a.map(k => Array.isArray(k) ? [w(k[0], T), k[1], k[2]] : Object.assign({}, k, { t: w(k.t, T) })).sort((x, y) => (Array.isArray(x) ? x[0] - y[0] : x.t - y.t));
  // a repeating step. T seconds a cycle (two steps), S stride in leg lengths a cycle, st share of the cycle a foot is down
  K.gait = o => {
    o = Object.assign({ T: 1, S: 1.7, st: .6, wide: .62, yaw: 9, heel: -20, off: 40, lift: .17, drop: -.055, bob: .03, sway: .055, twist: 9, hipr: 4, chest: 15, croll: 5, lean: 3, armF: .42, armB: -.36, armO: .16, armY: -.86, bend: .1, head: 0, headp: 0, nod: 1.5, hr: 0, sw: -6, tw: 10, shoulders: 0, sf: 0, fist: 'loose', br: .4 }, o);
    const T = o.T, a = o.S * o.st / 2, foot = d => key([
      { t: 0 + d, z: a, pitch: o.heel, e: 'x' }, { t: .1 * T + d, z: a - o.S * .1, pitch: 0, e: 'l', ep: 'x' }, { t: (o.st - .26) * T + d, z: a - o.S * (o.st - .26), pitch: 0, e: 'l', ep: 'x' }, { t: o.st * T + d, z: -a, pitch: o.off, e: 'l' },
      { t: (o.st + (1 - o.st) * .42) * T + d, z: -a * .12, y: o.lift, pitch: o.off * .55 }, { t: (o.st + (1 - o.st) * .82) * T + d, z: a * .98, y: o.lift * .32, pitch: o.heel * .8 }].map(k => Object.assign({ x: o.wide, yaw: o.yaw }, k)), T);
    const two = (A, B, ph) => key([[ph * T, A], [(ph + .5) * T, B]], T), four = (hi, lo, ph) => key([[ph * T, lo], [(ph + .25) * T, hi], [(ph + .5) * T, lo], [(ph + .75) * T, hi]], T);
    const arm = d => key([{ t: .03 * T + d, s: 'u', pt: 'wrist', p: [o.armO, o.armY + o.bend * 1.6, o.armF], sw: o.sw, tw: o.tw }, { t: .28 * T + d, s: 'u', pt: 'wrist', p: [o.armO + .05, o.armY - .06, .06], sw: o.sw, tw: o.tw }, { t: .53 * T + d, s: 'u', pt: 'wrist', p: [o.armO + .06, o.armY + o.bend * .3, o.armB], sw: o.sw, tw: o.tw }, { t: .78 * T + d, s: 'u', pt: 'wrist', p: [o.armO + .05, o.armY - .04, .06], sw: o.sw, tw: o.tw }], T);
    return { dur: T, loop: true, stride: o.S, loco: 1, blend: .25, lag: { chest: .03 * T, head: .07 * T }, footL: foot(0), footR: foot(T / 2), R: arm(0), L: arm(T / 2), fL: o.fistL || o.fist, fR: o.fist, dL: o.dL ? [[0, 'spares']] : null,
      c: Object.assign({ py: four(o.drop + o.bob, o.drop - o.bob, .06), px: two(o.sway, -o.sway, .31), pw: two(-o.twist, o.twist, .02), pr: two(-o.hipr, o.hipr, .28), pp: o.pp || 0, cp: four(o.lean - 1, o.lean + 1, .04), cw: two(o.chest, -o.chest, .02), cr: two(o.croll, -o.croll, .28), hp: four(o.headp - o.nod, o.headp + o.nod, .1), hw: two(o.head, -o.head, .1), hr: two(o.hr, -o.hr, .3), su: four(o.shoulders + 2, o.shoulders - 2, .1), ru: four(o.shoulders + 2, o.shoulders - 2, .1), sf: o.sf, rf: o.sf, br: o.br }, o.c || {}),
      ev: [{ t: 0, n: 'step', s: 'L', k: o.k || 1 }, { t: T / 2, n: 'step', s: 'R', k: o.k || 1 }] };
  };
})(globalThis);
