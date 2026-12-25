// ONLY OPENING THE GAME SENDS NOTHING. A save handed over with the name 'You' (tc/s4house.js fills in the account's first name on a 2 s clock) and the card list copied from the server on every open (tc/core.js) must not put another phone's match behind them. Pure-JS server, no Postgres.
//   phone A opens an account whose career is still called 'You'. It changes nothing. Phone B, on the same save, finishes a match 6 s later: B's match is the cloud save, in play on B, no copy set aside; A then takes it over, with the name
// usage: node tests/s4-name-adopt.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v3.js')(dir, 'nam'); const { ok, U, srv, J } = H; H.tracing = true;
  try {
    const b = await H.open2(''); await H.upTo(b, U.u1, 3); const row = J(srv.rows[U.u1]); row.data.name = 'You'; srv.rows[U.u1] = row; const base = row.sv;
    // B is on that very version, clean: the phone in the player's hand, in a match
    const b0 = await H.local(b); ok(b0.base === base && !b0.unsent, 'setup: B is clean, on the cloud save', b0);
    const a = await H.open2(''); const puts = H.putsFor(U.u1); await H.sign(a, U.u1); await a.waitForTimeout(6000);
    const at = await a.evaluate(() => ({ name: save.name, unsent: !!save.unsent, base: save.base })); ok(at.name === 'Test' && !at.unsent && at.base === base && H.putsFor(U.u1) === puts && H.sv(U.u1) === base, 'A only looked: it shows the name, has nothing to send and the cloud save has not moved', { at, sv: H.sv(U.u1), base, puts: H.putsFor(U.u1) - puts, who: await H.tail(a, 5) });
    const c0 = srv.conflicts.length, r = await H.play(b, 4321); await H.quiet(b, 400); const L = await H.local(b); ok(r.ok && H.bankOf(U.u1) === 4321 && L.bank === 4321 && srv.conflicts.length === c0 && !L.st.pendConflict, 'B\'s match is the cloud save, still in play on B, nothing set aside', { r, bank: H.bankOf(U.u1), L: L.bank, c: srv.conflicts.slice(c0) });
    await H.pull(a); await H.quiet(a, 400); const A = await H.local(a); ok(A.bank === 4321 && !A.unsent && srv.conflicts.length === c0, 'A follows', A);
    // the hub, twice, and a plain write: nothing new
    await a.evaluate(() => { showHub(); }); await H.stable(a); for (let i = 0, n = 0; i < 100 && n < 20; i++) { n = await a.evaluate(() => !save.unsent && !TOPS_S4SAVE.state().inflight) ? n + 1 : 0; await a.waitForTimeout(200); } const hub = await H.tail(a, 6), sv1 = H.sv(U.u1); await a.evaluate(() => { persist(); showHub(); persist(); }); await a.waitForTimeout(3500); ok(H.sv(U.u1) === sv1, 'opening the hub again sends nothing', { sv1, now: H.sv(U.u1), who: await H.tail(a, 6) }); console.log('    HUB first open ' + JSON.stringify(hub).slice(0, 1500)); const h = await a.evaluate(() => { const u = !!save.unsent; clearTimeout(NET.pushT); save.career.bank += 1; persist(); const v = !!save.unsent; save.career.bank -= 1; persist(); clearTimeout(NET.pushT); return [u, v]; }); ok(h.join() === 'false,true', 'a write with nothing new marks nothing; a change does', h);
  } catch (e) { return H.crash(e); }
  return H.done('a phone that only opens a career called You names it for itself and sends nothing; the match on the other phone stands');
})();
