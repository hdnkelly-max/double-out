// Shared helpers for the save-v3 tests (s4-v3-*.js). Not a test itself (CI skips files starting with _). Builds on tests/_s4v2.js (pure-JS server, no Postgres).
const mk = require('./_s4v2.js'); mk.U.u9 = '99999999-9999-4999-8999-999999999999'; ['a', 'b', 'c', 'd'].forEach((c, i) => { mk.U['x' + i] = c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12); });
module.exports = async function harness(dir, tag) {
  const H = await mk(dir, tag); const { srv } = H; const J = o => JSON.parse(JSON.stringify(o));
  H.J = J;
  H.sv = uid => srv.rows[uid] && srv.rows[uid].sv; H.bankOf = uid => srv.rows[uid] && srv.rows[uid].data.career.bank;
  // the server row as it was at sv, with other career data
  H.rollBack = (uid, sv, bank) => { const r = J(srv.rows[uid]); r.sv = sv; r.data.sv = sv; r.data.career.bank = bank; srv.rows[uid] = r; return r; };
  H.flag = (p, uid) => p.evaluate(uid => localStorage.getItem('tops_s4_behind:' + uid), uid);
  H.confOf = (p, uid) => p.evaluate(uid => localStorage.getItem('tops_s4_conf:' + uid), uid);
  H.bks = (p, uid) => p.evaluate(uid => Object.keys(localStorage).filter(k => k.startsWith('tops_s4_behind_bk:' + uid + ':')).length, uid);
  H.pull = p => p.evaluate(() => TOPS_S4SAVE.pull());
  H.putsFor = uid => srv.puts.filter(x => x.uid === uid).length;
  H.state = p => p.evaluate(() => TOPS_S4SAVE.state());
  H.lsFail = (p, re) => p.evaluate(re => { window.__lsFail = re ? new RegExp(re) : null; }, re || null);
  // get a device to base >= n, then put the server at sv 3 (older than the device) and read it: SERVER-BEHIND (older). Returns { B, K, orig }
  H.goBehind = async (p, uid, n) => { const L = await H.upTo(p, uid, n || 5); const orig = J(srv.rows[uid]); H.rollBack(uid, 3, 300); await H.pull(p); await H.quiet(p, 200); return { B: L.base, K: L.bank, orig }; };
  return H;
};
module.exports.U = mk.U;
