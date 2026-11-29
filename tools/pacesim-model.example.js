// Example --model for tools/pacesim.js. Copy it and change what Slice 2 changes; anything left out keeps pacesim's default.
//   node tools/pacesim.js --model tools/pacesim-model.example.js
module.exports = {
  // kit stat-neutral: kit no longer adds to the average, so the player model is just skill growth + form.
  // (pacesim's default already has no kit bonus; a build that keeps one could add it here from st.c, e.g. +1.5 per upgrade owned.)
  playerAvg: (p, st) => p.avg0 + (p.cap - p.avg0) * (1 - Math.exp(-st.matches / p.tau)),
  // difficulty retune trial: opponents track the field, 3 points softer (o = circuit nextOpp: {round, avg, legs})
  oppAvg: o => o.avg - 3,
  // profiles: name, average at career start, average it grows to, tau (matches to cover ~63% of the growth)
  profiles: [{ name: 'flat100', avg0: 100, cap: 100, tau: 1 }],
};
