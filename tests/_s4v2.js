// Shared harness for the save-v2 tests (s4-v2-server-behind.js, s4-v2-guards.js). Not a test itself (CI skips files starting with _).
// A pure-JS server for the Season 4 save lives in Node (no Postgres, never Supabase) and the page's Supabase client calls it through an
// exposed function, so the "server" survives page reloads. It mirrors tops_save4_put (sql/s4/B_s4_namespace.sql): compare-and-set on
// base, the server owns sv, a stale reply carries the stored row, a stored Circuit may only be replaced by one unless reset4 == base.
// Knobs: srv.readAs[uid] = row the SELECT shows (the PUT still meets the true row), srv.fail[name] = n throws, srv.delay[key] = ms once.
const base = require('./_s4launch.js');
const U = base.U; U.u7 = '77777777-7777-4777-8777-777777777777'; U.u8 = '88888888-8888-4888-8888-888888888888';
module.exports = async function harness(dir, tag) {
  const H = await base(dir, tag); const srv = H.srv = {
    rows: {}, puts: [], conflicts: [], readAs: {}, fail: {}, delay: {}, holdWork: {}, log: [],
    row(uid) { return this.rows[uid] || null; },
    // the server does its work when the call arrives; a delay holds the REPLY (a slow or late answer, as on a bad connection)
    async handle(uid, kind, name, a) {
      const dk = name + (a && a.v ? ':' + a.v : ''); if (this.holdWork && this.holdWork[name]) { const hw = this.holdWork[name]; delete this.holdWork[name]; await new Promise(r => setTimeout(r, hw)); }   /* holdWork[name] = ms: the request reaches the server that much later (a write that outlives its client's timeout) */
      const res = await this.work(uid, kind, name, a); const d = this.delay[dk] || this.delay[name];
      if (d) { delete this.delay[dk]; delete this.delay[name]; await new Promise(r => setTimeout(r, d)); } return res; },
    async work(uid, kind, name, a) {
      this.log.push(kind + ':' + name + ':' + (uid || '-'));
      if (this.fail[name] > 0) { this.fail[name]--; return { __throw: 'net down' }; }
      if (kind === 'sel') { const r = this.readAs[a.v] !== undefined ? this.readAs[a.v] : this.rows[a.v]; return r ? { data: r.data, sv: r.sv } : null; }
      if (name === 'tops_s3_mine') return { data: { status: 'none' }, error: null };
      if (name === 'tops_init4') { const s = a.p_seed; let r = this.rows[uid], created = false; if (!r) { r = this.rows[uid] = { sv: 1, data: Object.assign({}, JSON.parse(JSON.stringify(s)), { sv: 1 }) }; delete r.data.base; delete r.data.owner; created = true; } return { data: { ok: true, created, data: r.data, sv: r.sv }, error: null }; }
      if (name === 'tops_s4_conflict_put') { this.conflicts.push({ uid, reason: a.p_reason }); return { data: { ok: true, id: this.conflicts.length }, error: null }; }
      if (name === 'tops_save4_put') {
        const p = a.p_data, r = this.rows[uid]; this.puts.push({ uid, base: p.base, bank: p.career && p.career.bank });
        if (!r) return { data: { ok: false, err: 'no save' }, error: null };
        if (p.owner !== uid) return { data: { ok: false, err: 'wrong account' }, error: null };
        const b = p.base == null ? null : Number(p.base); if (b == null) return { data: { ok: false, err: 'no base' }, error: null };
        if (r.sv === b) {
          const circ = d => d && d.career && d.career.circuit;
          if (circ(r.data) && !circ(p) && Number(p.reset4) !== b) return { data: { ok: false, err: 'bad save', why: 'the career would be lost' }, error: null };
          const nd = Object.assign({}, p); delete nd.base; delete nd.owner; delete nd.reset4; nd.sv = r.sv + 1; if (r.data.born4) nd.born4 = r.data.born4; if (r.data.s3sum) nd.s3sum = r.data.s3sum;
          this.rows[uid] = { sv: r.sv + 1, data: JSON.parse(JSON.stringify(nd)) }; return { data: { ok: true, sv: r.sv + 1 }, error: null };
        }
        return { data: { ok: false, err: 'stale', sv: r.sv, data: r.data }, error: null };
      }
      return { data: { ok: true }, error: null };
    } };
  H.srvInstall = async p => { await p.exposeFunction('__srv', (uid, kind, name, a) => srv.handle(uid, kind, name, a)); };
  // (re)install the page's client; call after every load. Records every call name and (once) wraps TOPS_LOG to capture events.
  H.fake = p => p.evaluate(() => { window.__calls = []; window.__ev = window.__ev || [];
    const call = async (kind, name, a) => { window.__calls.push(name); const r = await window.__srv(NET.user && NET.user.id, kind, name, a); if (r && r.__throw) throw new Error(r.__throw); return kind === 'sel' ? { data: r, error: null } : r; };
    NET.sb = { rpc: (n, a) => call('rpc', n, a), from: t => ({ select: () => ({ eq: (c, v) => ({ maybeSingle: () => call('sel', t, { v }) }) }) }), auth: { getSession: async () => ({ data: {} }), signOut: async () => {} } };
    try { if (!TOPS_LOG.__w) { const l0 = TOPS_LOG.log; TOPS_LOG.log = function (k, d) { window.__ev.push([k, d]); return l0.apply(this, arguments); }; TOPS_LOG.__w = 1; } } catch (e) {} });
  // WHO SAVED: every save of the page (what changed against the slot, clean before or not, by whom) and every save sent, with the time. H.tail(p) = the last ones; the tests print it with a failure
  H.trace = p => p.evaluate(() => { window.__tr = []; const t0 = performance.now(), at = () => Math.round(performance.now() - t0), k = x => Object.keys(x || {}), J = JSON.stringify, f0 = persist, by = () => String(new Error().stack).split('\n').slice(3, 10).map(x => x.trim().replace(/^at /, '').replace(/\(?(file|http).*\//, '').replace(/\)$/, '')).join(' < ');
    window.persist = persist = function () { const u0 = !!save.unsent; let o = {}; try { o = JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key) || '{}'); } catch (e) {} const d = k(save).filter(q => q !== 'career' && J(save[q]) !== J(o[q])).concat(k(save.career).filter(q => J(save.career[q]) !== J((o.career || {})[q])).map(q => 'career.' + q)), r = f0.apply(this, arguments); window.__tr.push([at(), 'save', u0 ? 'was unsent' : save.unsent ? (save.career ? 'CLEAN NOW UNSENT' : 'a new account, no career yet') : 'stays clean', d.join() || 'nothing', by()]); return r; };
    const r0 = NET.sb.rpc; NET.sb.rpc = function (n, a) { if (/_put$/.test(n)) window.__tr.push([at(), 'sent', n, a.p_data && a.p_data.base, save.unsent ? 'unsent' : 'clean', by()]); return r0.apply(this, arguments); }; });
  H.tail = (p, n) => p.evaluate(n => [Math.round(performance.now())].concat((window.__tr || []).slice(-n)), n || 8);
  H.open2 = async (qs, init) => { const p = await H.open('prod', qs || '', init); await H.srvInstall(p); await H.fake(p); if (H.tracing) await H.trace(p); return p; };
  H.reload2 = async p => { await H.reload(p); await H.fake(p); if (H.tracing) await H.trace(p); };
  // sign in as uid (waits for ready); returns the save state
  H.sign = (p, uid) => p.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: { full_name: 'Test' } }); for (let i = 0; i < 40 && !(window.TOPS_S4SAVE && TOPS_S4SAVE.active()); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 200)); return TOPS_S4SAVE.state(); }, uid);
  H.quiet = (p, ms) => p.evaluate(async ms => { for (let i = 0; i < 80; i++) { const s = TOPS_S4SAVE.state(); if (!s.inflight) break; await new Promise(r => setTimeout(r, 50)); } await new Promise(r => setTimeout(r, ms || 400)); return TOPS_S4SAVE.state(); }, ms);
  // play: change the career (a visible number) and save; returns the reply of the push
  H.play = (p, bank) => p.evaluate(async bank => { if (!career()) newCareer(); const c = career(); c.bank = bank; if (!c.circuit) c.circuit = { level: 0, week: 2, bank, history: [{ id: 'pub_night', fin: 'SF' }] }; c.circuit.bank = bank; /* the game mirrors the bank into the Circuit after a load: both set here, so a reload does not make a second version of the same career */ persist(); try { return await TOPS_S4SAVE.pushNow(); } catch (e) { return { err: String(e) }; } }, bank);
  // the two things the game writes by itself after a sign-in, each sent as a save: the account's first name where the save says 'You' (tc/s4house.js, a 2 s clock) and the server's card list (tc/core.js, a 4 s clock). A test that edits the
  // server's row by hand waits for both first: one of them landing in between replaces the edited row, and the case tests nothing
  H.ownSaves = p => p.evaluate(async () => { for (let i = 0; i < 100; i++) { const t = window.TC_API && TC_API.st(); if (!/^\s*(you)?\s*$/i.test(save.name || '') && t && NET.user && t.srv === NET.user.id && !save.unsent && !TOPS_S4SAVE.state().inflight) break; await new Promise(r => setTimeout(r, 100)); } await new Promise(r => setTimeout(r, 200)); });
  // get a signed-in device to base N (N-1 pushes after the init at sv 1), bank = 100 * sv
  // (the game itself saves a little after a load, so the version can pass n: callers use the base they get back, not n)
  H.upTo = async (p, uid, n) => { await H.sign(p, uid); for (let i = 0; i < 12; i++) { const s = await H.quiet(p, 100); if (s.base >= n) break; await H.play(p, 100 * (s.base + 1)); } await H.ownSaves(p); await H.settle(p); await H.quiet(p, 300); return H.local(p); };
  H.bkBanks = p => p.evaluate(() => TOPS_S4SAVE.behindBackups().map(k => (JSON.parse(localStorage.getItem(k)).career || {}).bank));
  H.local = p => p.evaluate(() => ({ base: save.base, bank: (career() || {}).bank, unsent: !!save.unsent, st: TOPS_S4SAVE.state(), bk: TOPS_S4SAVE.behindBackups(), puts: window.__calls.filter(x => x === 'tops_save4_put').length, ev: window.__ev.filter(e => e[0] === 's4_server_version_regression').length, err: null }));
  // wait until the game has finished its own load-time changes to the save (migrations, the bank mirrored into the Circuit): 6 looks in a row 150 ms apart see the same save
  H.stable = p => p.evaluate(async () => { let last = '', same = 0; for (let i = 0; i < 80 && same < 6; i++) { const j = JSON.stringify(save); same = j === last ? same + 1 : 0; last = j; await new Promise(r => setTimeout(r, 150)); } return same >= 6; });
  H.evs = (p, k) => p.evaluate(k => window.__ev.filter(e => e[0] === k).map(e => e[1]), k);
  return H;
};
module.exports.U = U;
