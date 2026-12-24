// Walks. One cycle = two steps, starting on the left heel. The player drives the clip by the distance the figure really covers, so feet never skate at any speed
(function (P, K) {
  P.walk_confident = K.gait({ T: 1.0, S: 1.75, lean: 1, headp: -2, shoulders: 1, armF: .45, armB: -.38, chest: 16, croll: 6, sway: .06 });
  P.walk_strut = K.gait({ T: 1.16, S: 1.8, st: .62, wide: .4, yaw: 14, sway: .1, twist: 13, hipr: 7, chest: 24, croll: 11, lean: -6, headp: -7, head: 5, hr: 4, armO: .34, armF: .4, armB: -.34, armY: -.76, bend: .1, sw: 22, tw: 34, shoulders: 5, sf: -4, bob: .042, lift: .2, off: 46, fist: 'loose', k: 1.2 });
  P.walk_nervous = K.gait({ T: .8, S: 1.1, st: .64, wide: .75, yaw: 3, heel: -10, off: 26, lift: .1, sway: .03, twist: 4, hipr: 2, chest: 6, croll: 2, lean: 9, headp: 5, bob: .016, armO: .16, armF: .46, armB: .22, armY: -.62, bend: .06, sw: 6, shoulders: 13, sf: 8, tw: 20, fist: 'fist', nod: 1, k: .6 });
  P.walk_tired = K.gait({ T: 1.38, S: 1.25, st: .67, wide: .95, yaw: 18, heel: -9, off: 26, lift: .09, drop: -.07, bob: .026, sway: .085, twist: 6, hipr: 5, chest: 9, croll: 9, lean: 14, headp: 17, nod: 4, hr: 4, armO: .12, armF: .24, armB: -.12, armY: -.93, bend: 0, shoulders: -7, sf: 8, fist: 'relax', k: .8 });
  P.jog = K.gait({ T: .62, S: 2.2, st: .42, wide: .5, yaw: 6, heel: -6, off: 48, lift: .3, drop: -.05, bob: -.05, sway: .03, twist: 11, hipr: 4, chest: 24, croll: 4, lean: 12, headp: 3, nod: 2.5, armO: .3, armF: .55, armB: -.12, armY: -.46, bend: .14, sw: 26, tw: -10, fist: 'fist', k: 1.4 });
})(globalThis.TOPS_PERF, globalThis.TOPS_KIT);
