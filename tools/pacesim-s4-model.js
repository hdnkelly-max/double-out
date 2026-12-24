// pacesim model for S4 (Career): opponents as the game actually plays them. The Circuit's nextOpp() average is the raw field figure; every
// Circuit match then maps it into the tier band around the level's field centre (v11.js shift, circuit flag), so a raw DPNZ final at 91 plays
// as ~81. This model applies the same shift with the S4 centres (FIELD_CEN_S4: Opens 74, Palace 100), keyed on the player's level (the
// match tier is the player's level, also for Q-School taken from the DPNZ Tour). Fixed by level and round, never the player.
// (calibration rows pass no career: the Worlds, level 6)
// usage: TOPS_S4=1 node tools/pacesim.js --model tools/pacesim-s4-model.js [--qschool]
const BAND = [[50, 58], [56, 64], [62, 70], [68, 76], [74, 82], [80, 90], [88, 100]], TAVG = [52, 65, 75, 85, 91, 95, 101];
const CEN = (process.env.TOPS_S4 === '1') ? [54.5, 65.5, 74, 76, 84, 91, 100] : [54.5, 65.5, 70, 76, 84, 91, 97];
const shift = (v, k) => { const [lo, hi] = BAND[k], c0 = CEN[k], adj = c0 - (lo + hi) / 2, dv = v - TAVG[k], deep = k === 6, rel = deep && dv < 0 ? Math.max(-14, dv) : Math.max(-10, Math.min(10, dv)) * .5;   /* v11.js shift */
  return Math.round(Math.max(Math.max(20, lo + adj - (k === 6 ? 8 : 0)), Math.min(hi + adj, c0 + rel))); };
let s = 7; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; }; const g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
module.exports = { oppAvg: (o, c) => shift(o.avg, o.tier != null ? o.tier : c ? c.level : 6) + 4 * g() };   // o.tier: S4 Pro Tour floor events play in the tier 5 band
// GROWTH=frozen: the player's average stops growing on arrival at the Palace (isolates the Palace season's extra matches from the calendar);
// GROWTH=slow: growth at the Palace runs at a third of the rate (diminishing returns for experienced players). Default: the harness's own curve.
if (process.env.GROWTH) {
  module.exports.playerAvg = (p, st) => { if (st.c.level >= 6 && st.palaceM == null) st.palaceM = st.matches;
    const k = process.env.GROWTH === 'frozen' ? 0 : 1 / 3, m = st.palaceM == null ? st.matches : st.palaceM + (st.matches - st.palaceM) * k;
    return p.avg0 + (p.cap - p.avg0) * (1 - Math.exp(-m / p.tau)) + 6 * g(); };
}
