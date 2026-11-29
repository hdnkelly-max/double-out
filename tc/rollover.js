/* SEASON 4 SAVE LAYER + THE ONCE-ONLY ROLLOVER (Career, wip/s4/launch-plan.md §3; sql/s4/B_s4_namespace.sql is its server side).
   Inert unless tc/launch.js turned the launch on (window.TOPS_LAUNCH). Then:
   SEASON 4 (TOPS_LAUNCH.s4)
   - Signing in runs the rollover, in this order, and nothing in the career can start until it's done:
       1 read your Season 4 save: there -> adopt it (never reset, whatever stamps it has or lacks)
       2 confirmed absent -> tops_s3_mine(): your frozen Season 3 summary and identity (found) or none
       3 a seed: a fresh career + the identity allow-list (name, look, leaderboard id; from the archive, never a device copy) + schema4 +
         born4; kept locally (tops_s4_pending:<uid>) before the call, so a crash or a lost reply re-sends the same seed
       4 tops_init4(seed): adopt what comes back (it may be another device's save)
     Any failure at any step creates nothing: "Can't load your Season 4 save", retried every 15 s. A network error is never "no save" or
     "no history".
   - Saves: compare-and-set. Every save carries base (the sv the server last acknowledged); the server sets the new sv. One save in flight;
     a change made meanwhile goes in the next one. "Saved" (NET.cloudAt) only after the server's ok.
   - Stale (another device was ahead): this device's session is kept FIRST (server tops_s4_conflict, and a local copy
     tops_s4_conflict:<uid>:<time>, the last 5), then the server save is adopted. If neither copy can be kept, saving stops and nothing is
     replaced. During a match it waits for the match to end, so the match is in the kept copy.
   - Paused (tops_season S4_PAUSED): saving stops, progress stays on this device and goes up when the season reopens (the base check makes
     that safe: if another device moved on meanwhile, it's a conflict, never an overwrite).
   - Coming back to the app: a newer server save is adopted, or (with unsent progress here) handled as a conflict.
   - Account-scoped: a different account's or a signed-out career found on this device is moved aside (tops_s4_acct:<id>:<time>,
     tops_s4_guest:<time>), never overwritten or imported.
   - Signed out: a local Season 4 career from the device's Season 3 save (born4.from 'local'); kept aside if you sign in.
   SEASON 3 ARCHIVE (?s4=0): plays on the device only; no server writes; it says so once.
   window.TOPS_S4SAVE: { active, state, pushNow, pull, rollover, conflicts, guestCareers } */
(function () {
  'use strict';
  const L = window.TOPS_LAUNCH; if (!L || !L.on) return;
  if (typeof NET === 'undefined' || typeof persist !== 'function') return;
  const say = (t, s) => { try { flash(t, s || ''); } catch (e) {} };
  const ev = (k, d) => { try { trackEv(k, d || {}); } catch (e) {} };
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const busy = () => (window.TOPS_S4BUSY_TEST != null ? !!window.TOPS_S4BUSY_TEST : typeof S !== 'undefined' && S && !S.done);   // a match is on (tests set TOPS_S4BUSY_TEST)
  const clone = o => JSON.parse(JSON.stringify(o));

  if (L.archive) {   // Season 3 archive: never write to the server
    let told = false;
    cloudPush = function () { if (told) return; told = true; say('Season 3 archive', 'Plays on this device only. Season 3 is closed on the server.'); };
    window.TOPS_S4SAVE = { active: () => false, state: () => ({ archive: true }) };
    return;
  }

  const S4_ONLY = ['pub_killer', 'pub_cricket', 'pl_night', 'pl_playoffs', 'wc_pairs', 'pt_floor', 'pt_euro', 'grand_slam'];
  const FIN_ORDER = ['G', 'L128', 'L64', 'L32', 'L16', 'QF', 'SF', 'F', 'W'];
  const st = { uid: null, edits: 0, ready: false, inflight: null, again: false, paused: false, stopped: false, pendConflict: null, retryT: null, why: null };
  const writeLocal = () => lsSet(TOPS_SAVE_NS.key, JSON.stringify(save));

  // a Season 3 save -> its summary, the server's rules (sql: tops_s3_summary) for the signed-out case
  function localSummary(d) {
    const c = d && d.career, k = c && c.circuit; if (!k) return null; const hist = Array.isArray(k.history) ? k.history : [], tit = Array.isArray(k.titles) ? k.titles : [];
    const wf = hist.filter(h => h && h.id === 'worlds').map(h => h.fin).sort((a, b) => FIN_ORDER.indexOf(b) - FIN_ORDER.indexOf(a))[0] || null;
    const leg = c.best && c.best.leg; return { name: d.name || null, level: k.level | 0, titles: tit.filter(t => t && t.finish === 'W' && (t.season == null || t.season === 3) && !S4_ONLY.includes(t.ev)).length,
      bestLeg: leg > 0 && leg < 99 ? leg | 0 : null, n180: c.t180 | 0, worldsFurthest: wf, events: hist.length,
      mixed: hist.some(h => h && S4_ONLY.includes(h.id)) || tit.some(t => t && S4_ONLY.includes(t.ev)) || !!c.home || !!k.pl || !!d.s4 };
  }
  // a fresh Season 4 save: the game's own fresh save + the identity allow-list
  function seedFrom(identity, from, s3sum) {
    const s = JSON.parse(SAVE_FRESH); s.season = SEASON;
    if (identity) { if (identity.name) s.name = String(identity.name).slice(0, 40); if (identity.look && typeof identity.look === 'object') s.look = identity.look; if (identity.lb && identity.lb.id) s.lb = identity.lb; }
    s.schema4 = 1; s.born4 = { at: new Date().toISOString(), from, v: 1 }; if (s3sum) s.s3sum = s3sum; return s;
  }
  const hasProgress = d => !!(d && d.career && d.career.circuit && (d.career.circuit.history || []).length);
  // move a career that isn't this account's aside (never overwrite or import it)
  function setAside(prefix) { const k = prefix + Date.now(); if (lsSet(k, JSON.stringify(save))) ev('s4_aside', { k: prefix }); }

  function adopt(data, sv, why) {
    const keep = { authSeen: true, cloudUser: save.cloudUser };
    save = Object.assign({}, data, keep); save.base = sv; save.sv = sv; save.unsent = false; writeLocal();
    try { window.TOPS_v11Migrate && TOPS_v11Migrate(); } catch (e) {}
    ev('s4_adopt', { why, sv });
    try { if (document.querySelector('#hub:not([hidden])')) showHub(); else if (document.querySelector('#title:not([hidden])')) showTitle(); } catch (e) {}
  }
  // this device's session first, then the server's save
  async function keepConflict(snap, reason, serverSv) {
    let server = false, local = false; const uid = st.uid;
    try { const { data, error } = await NET.sb.rpc('tops_s4_conflict_put', { p_data: snap, p_reason: reason, p_server_sv: serverSv }); server = !error && data && data.ok; } catch (e) {}
    const pre = 'tops_s4_conflict:' + uid + ':'; local = lsSet(pre + Date.now(), JSON.stringify(snap));
    try { const ks = Object.keys(localStorage).filter(k => k.startsWith(pre)).sort(); ks.slice(0, Math.max(0, ks.length - 5)).forEach(lsDel); } catch (e) {}
    ev('s4_conflict', { reason, server, local }); return server || local;
  }
  async function onStale(serverData, serverSv) {
    if (busy()) { st.pendConflict = true; return; }   // after the match, so the match is in the kept copy
    st.pendConflict = null; const snap = clone(save);
    if (!(await keepConflict(snap, 'stale', serverSv))) { st.stopped = true; say('Saving stopped', 'This device couldn’t keep its own session safely, so nothing was replaced. Keep the app open and check your connection.'); ev('s4_stopped', {}); return; }
    adopt(serverData, serverSv, 'conflict'); say('Your other device was ahead', 'This device’s last session is kept for review.');
  }

  // ---------- saving ----------
  const _persist = persist;
  persist = function () { if (st.ready && !st.stopped) { save.unsent = true; st.edits++; } return _persist.apply(this, arguments); };
  function push() {
    if (st.inflight) { st.again = true; return st.inflight; }
    if (!st.ready || st.stopped || !NET.user || !NET.sb) return Promise.resolve({ ok: false, err: 'not ready' });
    st.inflight = (async () => {
      const uid = st.uid, mark = st.edits, snap = clone(save); snap.base = save.base;
      let r; try { const { data, error } = await NET.sb.rpc('tops_save4_put', { p_data: snap }); if (error) throw error; r = data || {}; } catch (e) { return { ok: false, err: 'net' }; }
      if (uid !== st.uid) return { ok: false, err: 'account changed' };   // a reply for the previous account
      if (r.ok) { save.base = r.sv; save.sv = r.sv; if (st.edits === mark) save.unsent = false; writeLocal(); /* a change made while this was in flight goes next */ NET.cloudAt = Date.now(); if (st.paused) { st.paused = false; say('Season 4 is back', 'Your progress is saved.'); } return r; }
      if (r.err === 'stale') { await onStale(r.data, r.sv); return r; }
      if (r.err === 'paused' || r.err === 'not open') { if (!st.paused) { st.paused = true; say('Season 4 is paused for a fix', 'Your progress is safe on this device.'); ev('s4_paused', {}); } return r; }
      ev('s4_save_err', { err: r.err }); return r;
    })().finally(() => { st.inflight = null; if (st.again) { st.again = false; push(); } });
    return st.inflight;
  }
  cloudPush = function (now) { if (!st.ready || !NET.user) return; clearTimeout(NET.pushT); if (now) push(); else NET.pushT = setTimeout(push, 2500); };
  async function pushNow() { clearTimeout(NET.pushT); if (st.inflight) { st.again = false; await st.inflight; } return push(); }

  // ---------- coming back to the app ----------
  async function pull() {
    if (!st.ready || st.inflight || !NET.user) return;
    try { const uid = st.uid; const { data, error } = await NET.sb.from('tops_saves_s4').select('data,sv').eq('user_id', uid).maybeSingle(); if (error || !data || uid !== st.uid) return;
      if (+data.sv > (save.base | 0)) { if (save.unsent) await onStale(data.data, +data.sv); else adopt(data.data, +data.sv, 'pull'); }
      else if (save.unsent && (st.paused || !st.inflight)) push();
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  setInterval(() => { try { if (st.pendConflict && !busy()) pull(); else if (st.paused && !busy()) push(); } catch (e) {} }, 15000);

  // ---------- the rollover ----------
  async function rollover(uid) {
    const sb = NET.sb;
    // 1
    let row; try { const { data, error } = await sb.from('tops_saves_s4').select('data,sv').eq('user_id', uid).maybeSingle(); if (error) throw error; row = data; } catch (e) { return { ok: false, why: 'read' }; }
    if (row) {
      if (save.cloudUser && save.cloudUser.id === uid && save.born4 && save.born4.from !== 'local' && save.unsent && (save.base | 0) === +row.sv) { st.ready = true; push(); return { ok: true, how: 'resume' }; }   // unsent progress from this device on top of the server's save
      if (save.cloudUser && save.cloudUser.id === uid && save.born4 && save.unsent && (save.base | 0) < +row.sv) await keepConflict(clone(save), 'behind at sign-in', +row.sv);
      adopt(row.data, +row.sv, 'signin'); return { ok: true, how: 'adopt' }; }
    // 2
    let mine; try { const { data, error } = await sb.rpc('tops_s3_mine'); if (error) throw error; mine = data || {}; } catch (e) { return { ok: false, why: 'archive' }; }
    if (mine.status !== 'found' && mine.status !== 'none') return { ok: false, why: 'archive ' + mine.status };
    // 3
    const pk = 'tops_s4_pending:' + uid; let seed = null; try { seed = JSON.parse(lsGet(pk) || 'null'); } catch (e) {}
    if (!seed || !seed.born4) { seed = seedFrom(mine.status === 'found' ? mine.identity : { name: save.name, look: save.look }, mine.status === 'found' ? 'archive' : 'none', null); lsSet(pk, JSON.stringify(seed)); }
    // 4
    let r; try { const { data, error } = await sb.rpc('tops_init4', { p_seed: seed }); if (error) throw error; r = data || {}; } catch (e) { return { ok: false, why: 'init' }; }
    if (!r.ok) { ev('s4_init_fail', { err: r.err, why: r.why }); return { ok: false, why: r.err + (r.why ? ': ' + r.why : '') }; }
    lsDel(pk); adopt(r.data, +r.sv, 'init'); ev('s4_init', { from: seed.born4.from, created: !!r.created }); return { ok: true, how: r.created ? 'created' : 'adopt' };
  }
  function showFail(why) {
    st.why = why; try { showLogin(); const s = document.getElementById('loginStatus'); if (s) s.textContent = 'Can’t load your Season 4 save. Check your connection; trying again…'; } catch (e) {}
  }
  const _nsi = netSignedIn;
  netSignedIn = async function (user, g) {
    const stale = () => g != null && NET.bootGen !== g; if (stale()) return;
    clearTimeout(st.retryT); st.ready = false; st.uid = user.id; NET.user = user;
    // a career on this device that isn't this account's goes aside first
    if (save.born4 && save.born4.from === 'local' && hasProgress(save)) setAside('tops_s4_guest:');
    else if (save.cloudUser && save.cloudUser.id && save.cloudUser.id !== user.id && save.unsent) setAside('tops_s4_acct:' + save.cloudUser.id + ':');
    save.cloudUser = { id: user.id, name: (typeof netUserName === 'function' ? netUserName() : null) }; writeLocal();
    try { const el = document.getElementById('login'); if (el) el.hidden = true; } catch (e) {}
    const r = await rollover(user.id); if (stale() || st.uid !== user.id) return;
    if (!r.ok) { showFail(r.why); st.retryT = setTimeout(() => { if (NET.user && NET.user.id === user.id) netSignedIn(user); }, 15000); return; }
    st.ready = true; st.why = null; save.cloudUser = { id: user.id, name: (typeof netUserName === 'function' ? netUserName() : null) }; writeLocal();
    if (!stale()) showTitle();
  };

  // ---------- signed out: a local Season 4 career from this device's Season 3 save ----------
  if (!save.born4) {
    let d3 = null; try { d3 = JSON.parse(lsGet('doubleout_s3') || 'null'); } catch (e) {}
    const sum = d3 ? localSummary(d3) : null; const s = seedFrom(d3 ? { name: d3.name, look: d3.look, lb: d3.lb } : { name: save.name, look: save.look }, 'local', sum);
    save = Object.assign(s, { authSeen: save.authSeen, cloudUser: null }); writeLocal();
  }

  window.TOPS_S4SAVE = { active: () => st.ready, state: () => ({ ready: st.ready, uid: st.uid, base: save.base, unsent: !!save.unsent, paused: st.paused, stopped: st.stopped, why: st.why, inflight: !!st.inflight }),
    pushNow, pull, rollover, _localSummary: localSummary,
    conflicts: () => { try { return Object.keys(localStorage).filter(k => k.startsWith('tops_s4_conflict:' + st.uid + ':')); } catch (e) { return []; } },
    guestCareers: () => { try { return Object.keys(localStorage).filter(k => k.startsWith('tops_s4_guest:')); } catch (e) { return []; } } };
})();
