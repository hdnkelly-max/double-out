// "Nothing new" never drops anything a player did (tc/rollover.js unchanged(), quiet()). Pure-JS server (tests/_s4v2.js), no Postgres.
//   1 the bookkeeping fields the comparison leaves out (sig(): funnel, sv, base, unsent, authSeen, cloudUser, owner, reset4, pn), one by one: a write with only that field changed is stored on the phone, sends nothing by itself, and goes up with the next real save; reset4 (the player asked for a new career) counts at once
//   2 every other field, one by one, and every field of the career: a change marks the save unsent
//   3 a write the phone can't store, with the push failing too: it stays marked, and the retry sends it, though nothing changes in between
//   4 a push that lands while something changed that nobody had stored yet: the next plain write still sends it    5 a server-made write (quiet) during a real edit: the edit still goes up
// usage: node tests/s4-quiet-save.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v3.js')(dir, 'qui'); const { ok, U, srv, J } = H;
  try {
    const p = await H.open2(''); await H.upTo(p, U.u1, 3); await H.ownSaves(p);
    const clean = () => p.evaluate(async () => { for (let i = 0, n = 0; i < 100 && n < 5; i++) { if (save.unsent && !TOPS_S4SAVE.state().inflight) await TOPS_S4SAVE.pushNow(); n = !save.unsent && !TOPS_S4SAVE.state().inflight ? n + 1 : 0; await new Promise(r => setTimeout(r, 60)); } clearTimeout(NET.pushT); return !save.unsent; });
    ok(await clean(), 'setup: clean'); const stored = () => p.evaluate(() => JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)));
    // 1
    for (const [k, v] of [['funnel', { zz: 1 }], ['authSeen', 'zz'], ['cloudUser', { id: U.u1, name: 'Zz' }], ['owner', 'zz'], ['pn', 'zz']]) {
      await clean(); const r = await p.evaluate(([k, v]) => { save[k] = v; persist(); return { u: !!save.unsent, slot: JSON.stringify(JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key))[k]) === JSON.stringify(v) }; }, [k, v]); ok(!r.u && r.slot, '1 ' + k + ': stored on the phone, nothing to send', r);
      const up = await p.evaluate(() => { save.career.bank += 1; persist(); return !!save.unsent; }); await p.evaluate(() => TOPS_S4SAVE.pushNow()); const d = srv.rows[U.u1].data; ok(up && d.career.bank === (await stored()).career.bank, '1 ' + k + ': the next real change goes up', up); if (k === 'funnel') ok(d.funnel && d.funnel.zz === 1, '1 funnel goes with it', d.funnel); }
    await clean(); { const r = await p.evaluate(() => { save.reset4 = save.base; persist(); const u = !!save.unsent; delete save.reset4; return u; }); ok(r === true, '1 reset4: a new career asked for is never "nothing new"', r); }
    // a whole new career, as the title's button does it: marked, sent, and it replaces the old one
    await clean(); { const was = srv.rows[U.u1].sv, r = await p.evaluate(async () => { newCareer(); const u = !!save.unsent; const x = await TOPS_S4SAVE.pushNow(); return { u, ok: x.ok, h: (career().circuit.history || []).length }; }); ok(r.u && r.ok && r.h === 0 && srv.rows[U.u1].sv > was && !(srv.rows[U.u1].data.career.circuit.history || []).length, '1 Start a new career lands', r); }
    // 2
    await clean(); const miss = await p.evaluate(() => { const out = [], slot = TOPS_SAVE_NS.key, SK = ['funnel', 'sv', 'base', 'unsent', 'authSeen', 'cloudUser', 'owner', 'reset4', 'pn'], keep = JSON.stringify(save), put = o => { for (const k in save) delete save[k]; Object.assign(save, JSON.parse(o)); }, bump = v => typeof v === 'number' ? v + 1 : typeof v === 'boolean' ? !v : typeof v === 'string' ? v + 'z' : Array.isArray(v) ? v.concat([{ zz: 1 }]) : Object.assign({}, v || {}, { zz: 1 }); let n = 0;
      const one = (o, k, name) => { put(keep); save.unsent = false; localStorage.setItem(slot, JSON.stringify(save)); const t = o(); t[k] = bump(t[k]); persist(); n++; if (!save.unsent) out.push(name); };
      const b = JSON.parse(keep); Object.keys(b).filter(k => !SK.includes(k) && k !== 'career').concat(['zzNew']).forEach(k => one(() => save, k, k)); Object.keys(b.career).concat(['zzNew']).forEach(k => one(() => save.career, k, 'career.' + k)); Object.keys(b.career.circuit).forEach(k => one(() => save.career.circuit, k, 'circuit.' + k)); put(keep); save.unsent = false; localStorage.setItem(slot, JSON.stringify(save)); clearTimeout(NET.pushT); return { n, out }; });
    ok(miss.n > 40 && !miss.out.length, '2 a change in any field of the save, the career or the Circuit marks it unsent', miss);
    // 3
    await clean(); srv.fail.tops_save4_put = 2; const f = await p.evaluate(async () => { window.__lsFail = /^doubleout_s4/; save.career.bank = 7001; save.career.circuit.bank = 7001; persist(); const a = !!save.unsent, r1 = await TOPS_S4SAVE.pushNow(); persist(); const b = !!save.unsent, r2 = await TOPS_S4SAVE.pushNow(); window.__lsFail = null; persist(); return { a, b, r1: r1.ok, r2: r2.ok, c: !!save.unsent, slot: JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)).career.bank }; });
    const re = await p.evaluate(() => TOPS_S4SAVE.pushNow()); ok(f.a && f.b && f.c && !f.r1 && !f.r2 && f.slot === 7001 && re.ok && H.bankOf(U.u1) === 7001, '3 neither the phone nor the server could take it: it stays marked, and the retry lands it', { f, re: re.ok, srv: H.bankOf(U.u1) });
    // 3b the phone can't store it, the server can: the slot is behind, the next write puts it right and nothing is lost
    await clean(); const g = await p.evaluate(async () => { window.__lsFail = /^doubleout_s4/; save.career.bank = 7002; save.career.circuit.bank = 7002; persist(); const r = await TOPS_S4SAVE.pushNow(); window.__lsFail = null; persist(); return { ok: r.ok, slot: JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)).career.bank }; }); ok(g.ok && g.slot === 7002 && H.bankOf(U.u1) === 7002, '3b stored on the next write', g);
    // 4
    await clean(); srv.delay.tops_save4_put = 700; await p.evaluate(async () => { save.career.bank = 7003; persist(); const q = TOPS_S4SAVE.pushNow(); await new Promise(r => setTimeout(r, 200)); save.career.pts = (save.career.pts || 0) + 55; await q; persist(); return TOPS_S4SAVE.pushNow(); }); const pts = await p.evaluate(() => save.career.pts); ok(srv.rows[U.u1].data.career.pts === pts, '4 a change nobody had stored while a save was on its way still goes up', [srv.rows[U.u1].data.career.pts, pts]);
    // 5
    await clean(); const q5 = await p.evaluate(async () => { save.career.bank = 7005; persist(); TOPS_S4SAVE.quiet(() => { save.tc = Object.assign({}, save.tc, { since: 3 }); persist(); }); const u = !!save.unsent; await TOPS_S4SAVE.pushNow(); return u; }); ok(q5 && H.bankOf(U.u1) === 7005 && srv.rows[U.u1].data.tc.since === 3, '5 a quiet write in the middle of a real edit takes nothing away', q5);
  } catch (e) { return H.crash(e); }
  return H.done('every bookkeeping field is stored and travels with the next real save, every other field marks the save, a failed write is retried until it lands, and quiet writes never hide an edit');
})();
