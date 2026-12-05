/* SEASON 4 SAVE LAYER + THE ONCE-ONLY ROLLOVER (Career, wip/s4/launch-plan.md §3; sql/s4/B_s4_namespace.sql is its server side).
   Inert unless tc/launch.js turned the launch on (window.TOPS_LAUNCH). Rules (ChatGPT impl review r1 fixes marked [r1-n]):
   SLOTS [r1-2] Each account's career lives in its own local slot (doubleout_s4:<id>; doubleout_s4:guest signed out): TOPS_SAVE_NS.key
     follows the account in use. Switching account first writes the current career to its own slot (if that fails with unsent progress,
     the switch stops), then loads the new account's slot. Nothing is relabelled, set aside or imported; going back to an account finds its
     career where it was.
   ONE THING AT A TIME [r1-3] Sign-in, a conflict and coming back to the app run one at a time (a single queue). Every await is followed by
     a check that the same sign-in is still current; an old account's late reply changes nothing.
   SIGN-IN, in order: 1 read your Season 4 save (there: adopt, never reset, born4 or not; with unsent progress here on an older base it's
     a conflict first) 2 confirmed absent: tops_s3_mine() 3 a seed (fresh career + identity from the archive; a brand-new account can choose to
     keep the career it started signed out) kept as tops_s4_pending:<id> 4 tops_init4 and adopt what comes back. Any failure creates nothing
     and retries in 15 s.
   SAVES: compare-and-set on base; the server owns sv; one in flight; "Saved" only on the server's ok. A reply that says "stale" but carries
     exactly what was sent (a lost ok) counts as saved, not a conflict.
   CONFLICT [r1-1, r1-3] Kept before anything is replaced: the session goes to the server (tops_s4_conflict) and locally; if the player
     changed anything while that was being written, it's written again; only a stable, kept copy lets the server save in. If it can't be
     kept, saving stops and nothing is replaced. During a match it waits for the match to end.
   PAUSED: saving stops, progress stays on the device and goes up when the season reopens (the base check makes that safe).
   NO RESET [r1-4] A save without born4 that has a career is repaired (born4.from 'repaired'), never replaced; only an empty slot gets a new
     local career.
   FAIL CLOSED [r1-6] If the save slot isn't a Season 4 slot (the game4 launch edit missing), nothing is saved and the player is told.
   SERVER BEHIND [save-v2] A server row OLDER than this device's confirmed save (sv < base: a stale or rolled-back read), a malformed sv, or
     the same sv with different data than this device last confirmed is never adopted and never written over. The device enters an explicit
     SERVER-BEHIND state (st.behind, persisted per account in tops_s4_behind:<id>): local data stays as is (saved or unsent), cloud writes
     are blocked, a capped backup (3 newest, deduped by content hash, tops_s4_behind_bk:<id>:*) is stored, and it stays until the server
     reads at or past this device's base again, the player starts a new career on purpose, or the account changes. Reads continue, so a
     server that catches up ends the state by itself. Event: s4_server_version_regression.
   SEASON 3 ARCHIVE (?s4=0): plays on the device only; no server writes.
   window.TOPS_S4SAVE: { active, state, pushNow, pull, conflicts, guestCareer } */
(function () {
  'use strict';
  const L = window.TOPS_LAUNCH; if (!L || !L.on) return;
  if (typeof NET === 'undefined' || typeof persist !== 'function') return;
  const say = (t, s) => { try { flash(t, s || ''); } catch (e) {} };
  // telemetry that never touches the save (the game's trackEv writes into save.funnel and persists, which would count as a career change)
  const ev = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const lsKeys = pre => { try { return Object.keys(localStorage).filter(k => k.startsWith(pre)).sort(); } catch (e) { return []; } };
  const busy = () => (window.TOPS_S4BUSY_TEST != null ? !!window.TOPS_S4BUSY_TEST : typeof S !== 'undefined' && S && !S.done);   // a match is on (tests set TOPS_S4BUSY_TEST)
  const clone = o => JSON.parse(JSON.stringify(o));
  const num = v => (v == null || v === '' ? null : Number(v));   // server versions are bigints: compared as numbers, never |0
  // a version we trust: a whole number >= 0 (a number or a digit string). Anything else (missing, NaN, 'abc', -1, 1.5, '') is not a version.
  const svOf = v => { if (typeof v === 'number') return Number.isSafeInteger(v) && v >= 0 ? v : null; if (typeof v === 'string' && /^\d{1,15}$/.test(v)) return Number(v); return null; };
  const hashOf = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36) + s.length.toString(36); };

  if (L.archive) {   // Season 3 archive (?s4=0 and the maintenance build): never write a season to the server
    let told = false;
    cloudPush = function () { if (told) return; told = true; say('Season 3 archive', 'Plays on this device only. Season 3 is closed on the server.'); };
    try { lbPost = async function () {}; } catch (e) {}   // the leaderboard upload (game4.js) has its own route: off too
    // every server call goes through one gate: the season and card writes are refused on the client (the server refuses them anyway);
    // reads, telemetry and friends-mode play pass (ChatGPT maint r1 P1)
    const BLOCK_RPC = /^(tops_save3_put|tops_upsert3|tops_save4_put|tops_upsert4|tops_init4|tops_s4_conflict_put|tc_award|tc_grant|tc_choose|tc_import)$/;
    const OK_TABLE = /^(tops_log|tops_perf|tops_darts|tops_mp_results)$/;
    const refused = name => { ev('s4_archive_block', { name }); return Promise.resolve({ data: null, error: { message: 'archive: ' + name + ' is off' } }); };
    const gate = sb => { if (!sb || sb.__archiveGate) return sb; const g = Object.create(sb); g.__archiveGate = true;
      g.rpc = (name, args, o) => (BLOCK_RPC.test(String(name)) || /put|upsert|insert|grant|award/.test(String(name)) && !/^tops_ref_/.test(String(name))) ? refused(String(name)) : sb.rpc(name, args, o);
      g.from = t => { const q = sb.from(t); if (OK_TABLE.test(String(t))) return q; const w = Object.create(q); ['insert', 'upsert', 'update', 'delete'].forEach(m => { w[m] = () => { const r = refused(t + '.' + m); const ch = { select: () => ch, eq: () => ch, single: () => r, maybeSingle: () => r, then: (a, b) => r.then(a, b) }; return ch; }; }); return w; };
      return g; };
    try { let cur = gate(NET.sb); Object.defineProperty(NET, 'sb', { configurable: true, enumerable: true, get: () => cur, set: v => { cur = gate(v); } }); } catch (e) {}
    window.TOPS_S4SAVE = { active: () => false, state: () => ({ archive: true }) };
    return;
  }
  // [r1-6] fail closed: Season 4 rules must have a Season 4 slot
  if (!(window.TOPS_SAVE_NS && TOPS_SAVE_NS === L.ns && /^doubleout_s4:/.test(TOPS_SAVE_NS.key))) {
    persist = function () {}; cloudPush = function () {};
    window.TOPS_S4SAVE = { active: () => false, state: () => ({ broken: true }) };
    ev('s4_broken_build', {}); setTimeout(() => say('This version can’t save Season 4', 'Please reload to update.'), 1500); return;
  }

  const S4_ONLY = ['pub_killer', 'pub_cricket', 'pl_night', 'pl_playoffs', 'wc_pairs', 'pt_floor', 'pt_euro', 'grand_slam'];
  const FIN_ORDER = ['G', 'L128', 'L64', 'L32', 'L16', 'QF', 'SF', 'F', 'W'];
  const st = { uid: null, gen: 0, edits: 0, ready: false, inflight: null, again: false, paused: false, stopped: false, pendConflict: false, behind: null, retryT: null, why: null, q: Promise.resolve() };
  const writeLocal = () => lsSet(TOPS_SAVE_NS.key, JSON.stringify(save));
  // one at a time: sign-in, conflicts, coming back
  const serial = fn => { const r = st.q.then(fn, fn); st.q = r.catch(() => {}); return r; };
  const STALE = { stale: true };
  // what the player's career is, without the bookkeeping fields (telemetry, versions)
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v);
  // key order doesn't matter (Postgres jsonb reorders keys), and the bookkeeping fields don't count
  const sig = o => { try { return canon(Object.assign({}, o, { funnel: 0, sv: 0, base: 0, unsent: 0, authSeen: 0, cloudUser: 0, owner: 0, reset4: 0 })); } catch (e) { return String(Math.random()); } };

  // a Season 3 save -> its summary, the server's rules (sql: tops_s3_summary), for the signed-out case
  function localSummary(d) {
    const c = d && d.career, k = c && c.circuit; if (!k) return null; const hist = Array.isArray(k.history) ? k.history : [], tit = Array.isArray(k.titles) ? k.titles : [];
    const wf = hist.filter(h => h && h.id === 'worlds').map(h => h.fin).sort((a, b) => FIN_ORDER.indexOf(b) - FIN_ORDER.indexOf(a))[0] || null;
    const leg = c.best && c.best.leg; return { name: d.name || null, level: k.level | 0, titles: tit.filter(t => t && t.finish === 'W' && (t.season == null || t.season === 3) && !S4_ONLY.includes(t.ev)).length,
      bestLeg: leg > 0 && leg < 99 ? leg | 0 : null, n180: c.t180 | 0, worldsFurthest: wf, events: hist.length,
      mixed: hist.some(h => h && S4_ONLY.includes(h.id)) || tit.some(t => t && S4_ONLY.includes(t.ev)) || !!c.home || !!k.pl || !!d.s4 };
  }
  // a fresh Season 4 save: the game's own fresh save + the identity allow-list (name, look, leaderboard id). Device settings (sound, caller)
  // live in their own device keys (doubleout_audio, ...), outside the save, so they carry over untouched.
  function seedFrom(identity, from, s3sum) {
    const s = JSON.parse(SAVE_FRESH); s.season = SEASON;
    if (identity) { if (identity.name) s.name = String(identity.name).slice(0, 40); if (identity.look && typeof identity.look === 'object') s.look = identity.look; if (identity.lb && identity.lb.id) s.lb = identity.lb; }
    s.schema4 = 1; s.born4 = { at: new Date().toISOString(), from, v: 1 }; if (s3sum) s.s3sum = s3sum; return s;
  }
  // a slot with a career in it (whatever its stamps say)
  const hasCareer = d => !!(d && ((d.career && typeof d.career === 'object') || (d.matches | 0) > 0));
  const readSlot = () => { try { const d = JSON.parse(lsGet(TOPS_SAVE_NS.key) || 'null'); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
  const blank = () => Object.assign(JSON.parse(SAVE_FRESH), { season: SEASON, authSeen: true });
  function repair(d) { if (d && !d.born4 && hasCareer(d)) { d.born4 = { at: new Date().toISOString(), from: 'repaired', v: 1 }; d.schema4 = 1; ev('s4_repaired', {}); } return d; }

  function adopt(data, sv, why, gen) {
    if (gen != null && gen !== st.gen) throw STALE;
    if (svOf(sv) == null) { ev('s4_adopt_refused', { why, sv: String(sv).slice(0, 20) }); return false; }   // never a save with a version we can't trust
    const keep = { authSeen: true, cloudUser: save.cloudUser }; setConf(data, sv);
    save = Object.assign({}, data, keep); save.base = num(sv); save.sv = num(sv); save.unsent = false; writeLocal();
    try { window.TOPS_v11Migrate && TOPS_v11Migrate(); } catch (e) {}
    ev('s4_adopt', { why, sv: num(sv) });
    try { if (document.querySelector('#hub:not([hidden])')) showHub(); else if (document.querySelector('#title:not([hidden])')) showTitle(); } catch (e) {}
    return true;
  }
  // ---------- SERVER BEHIND [save-v2] ----------
  const vsig = o => sig(Object.assign({}, o, { s3sum: 0, born4: 0 }));   // the server carries s3sum and born4 itself: they don't tell versions apart
  const confKey = uid => 'tops_s4_conf:' + uid, behindKey = uid => 'tops_s4_behind:' + uid, bkPre = uid => 'tops_s4_behind_bk:' + uid + ':';
  // what the server held at the last version this device confirmed (adopted or pushed): the same sv with other data is a conflict
  function setConf(data, sv) { try { if (st.uid && svOf(sv) != null) lsSet(confKey(st.uid), JSON.stringify({ sv: svOf(sv), h: hashOf(vsig(data)) })); } catch (e) {} }
  function diverged(uid, rsv, data) { try { const c = JSON.parse(lsGet(confKey(uid)) || 'null'); return !!(c && c.sv === rsv && typeof c.h === 'string' && c.h !== hashOf(vsig(data))); } catch (e) { return false; } }
  const loadBehind = uid => { try { const b = JSON.parse(lsGet(behindKey(uid)) || 'null'); return b && typeof b === 'object' && /^(older|diverged|malformed)$/.test(b.kind) ? b : null; } catch (e) { return null; } };
  const resetPending = () => save.reset4 != null && svOf(save.reset4) != null && svOf(save.reset4) === svOf(save.base);   // the player asked for a new career and it hasn't landed yet
  // the newest 3 distinct copies; a copy already held (same content hash) isn't stored again. Returns 'dup' | 'stored' | 'failed'
  function backupBehind(uid, snap) {
    try { const h = hashOf(sig(snap)), pre = bkPre(uid), keys = lsKeys(pre); if (keys.some(k => k.split(':')[3] === h)) return 'dup';
      if (!lsSet(pre + Date.now() + ':' + h, JSON.stringify(snap))) return 'failed';
      const all = lsKeys(pre).sort((a, b) => Number(a.split(':')[2]) - Number(b.split(':')[2])); all.slice(0, Math.max(0, all.length - 3)).forEach(lsDel); return 'stored';
    } catch (e) { return 'failed'; }
  }
  // judge a server row against this device: ok, or the way it is behind. Never adopts, never writes.
  function judge(row, uid) {
    const rsv = svOf(row && row.sv), lb = svOf(save.base);
    if (rsv == null) return { behind: true, kind: 'malformed', server: null };
    if (lb != null && rsv < lb) return { behind: true, kind: 'older', server: rsv };
    if (lb != null && rsv === lb && diverged(uid, rsv, row.data)) return { behind: true, kind: 'diverged', server: rsv };
    return { behind: false, rsv, lb };
  }
  function enterBehind(kind, server, gen, where) {
    if (gen !== st.gen) throw STALE; const uid = st.uid; if (!uid || !NET.user || NET.user.id !== uid) throw STALE;   // the sign-in this read belonged to is still the current one
    const bk = backupBehind(uid, clone(save)), was = st.behind, tag = kind + ':' + server, changed = st.rep !== tag; st.rep = tag;   // told once per page load and per change
    st.behind = { kind, server, base: svOf(save.base), at: was ? was.at : Date.now() }; lsSet(behindKey(uid), JSON.stringify(st.behind));
    clearTimeout(NET.pushT); st.again = false; st.pendConflict = false;
    if (changed) { ev('s4_server_version_regression', { kind, server, base: svOf(save.base), unsent: !!save.unsent, where, backup: bk });
      say('Cloud save on hold', 'The server copy looks older than this phone’s. Your progress is kept here and nothing was replaced.'); }
    else if (bk === 'failed') ev('s4_behind_backup_failed', { where });
  }
  function leaveBehind(why) { if (!st.behind) return; st.behind = null; st.rep = null; if (st.uid) lsDel(behindKey(st.uid)); ev('s4_server_behind_cleared', { why }); if (save.unsent) setTimeout(push, 0); }
  // the player had already asked for a new career when the server turned out older: the next save replaces the server's row on purpose
  function rebaseReset(rsv, gen, where) {
    if (gen !== st.gen) throw STALE; const uid = st.uid; if (!uid || !NET.user || NET.user.id !== uid) throw STALE;
    const bk = backupBehind(uid, clone(save)); save.base = rsv; save.sv = rsv; save.reset4 = rsv; save.unsent = true; writeLocal(); leaveBehind('reset'); ev('s4_behind_reset_rebased', { server: rsv, where, backup: bk }); setTimeout(push, 0);
  }

  // keep this device's session; true only when a copy is stored somewhere durable
  async function keepOnce(snap, reason, serverSv) {
    let server = false; const uid = st.uid, t = Date.now();
    if (NET.user && NET.user.id === uid) { try { const { data, error } = await NET.sb.rpc('tops_s4_conflict_put', { p_data: Object.assign({}, snap, { owner: uid }), p_reason: reason, p_server_sv: serverSv }); server = !error && !!(data && data.ok); } catch (e) {} }
    const pre = 'tops_s4_conflict:' + uid + ':', local = lsSet(pre + t + ':' + (server ? 's' : 'l'), JSON.stringify(snap));
    // only copies the server also holds are trimmed (the newest 5 kept); a local-only copy is never deleted
    const srv = lsKeys(pre).filter(k => k.endsWith(':s')); srv.slice(0, Math.max(0, srv.length - 5)).forEach(lsDel);
    ev('s4_conflict', { reason, server, local }); return server || local;
  }
  // [r1-3] keep a STABLE copy: if the player changed anything while it was being stored, store again (up to 3 times)
  async function keepStable(reason, serverSv, gen) {
    for (let i = 0; i < 3; i++) { const snap = clone(save), was = sig(snap); if (!(await keepOnce(snap, reason, serverSv))) return false; if (gen != null && gen !== st.gen) throw STALE; if (sig(save) === was) return true; }
    return false;
  }
  function stop(why) { st.stopped = true; try { if (typeof beginMatch === 'function' && !beginMatch.__s4stop) { const bm = beginMatch; beginMatch = function () { if (st.stopped) { say('Saving has stopped', 'Matches are paused on this phone until your progress is safe.'); return; } return bm.apply(this, arguments); }; beginMatch.__s4stop = 1; } } catch (e) {}
    // and money can't move: home purchases (tc/home.js) too
    try { const H = window.TOPS_HOME; if (H && !H.__s4stop) { ['buyHome', 'buyItem'].forEach(k => { const f = H[k]; if (typeof f === 'function') H[k] = function () { if (st.stopped) return { ok: false, why: 'Saving has stopped' }; return f.apply(this, arguments); }; }); H.__s4stop = 1; } } catch (e) {}
    try { if (window.TOPS_TAB && TOPS_TAB.place && !TOPS_TAB.place.__s4stop) { const pl = TOPS_TAB.place; TOPS_TAB.place = function () { if (st.stopped) return { ok: false, why: 'Saving has stopped' }; return pl.apply(this, arguments); }; TOPS_TAB.place.__s4stop = 1; } } catch (e) {} say('Saving stopped', 'This device couldn’t keep its own session safely, so nothing was replaced. Keep the app open and check your connection.'); ev('s4_stopped', { why }); }
  const same = (a, b) => sig(a) === sig(b);
  function reconcile(serverData, serverSv) {   // another device is ahead
    return serial(async () => {
      if (st.behind) { st.pendConflict = false; return; }   // the server is behind this device: nothing is adopted from it
      if (busy()) { st.pendConflict = true; return; }   // after the match, so the match is in the kept copy
      const gen = st.gen;
      try { if (!(await keepStable('stale', serverSv, gen))) { stop('keep'); return; }
        if (st.behind) { st.pendConflict = false; return; }
        if (busy()) { st.pendConflict = true; return; }   // a match started while the copy was stored: adopt after it
        adopt(serverData, serverSv, 'conflict', gen); st.pendConflict = false; say('Your other device was ahead', 'This device’s last session is kept for review.'); } catch (e) { if (e !== STALE) throw e; }
    });
  }

  // ---------- saving ----------
  const _persist = persist;
  persist = function () { if (st.ready && !st.stopped) { save.unsent = true; st.edits++; } return _persist.apply(this, arguments); };
  function push() {
    if (st.inflight) { st.again = true; return st.inflight; }
    if (st.behind) return Promise.resolve({ ok: false, err: 'server behind' });   // [save-v2] cloud writes are blocked until the server catches up
    if (!st.ready || st.stopped || st.pendConflict || !NET.user || !NET.sb) return Promise.resolve({ ok: false, err: 'not ready' });
    if (st.pulling) { st.again = true; return Promise.resolve({ ok: false, err: 'pulling' }); }   // a pull is deciding: this save goes right after
    if (NET.user.id !== st.uid) return Promise.resolve({ ok: false, err: 'account changed' });
    st.inflight = (async () => {
      const uid = st.uid, gen = st.gen, mark = st.edits, snap = clone(save); snap.base = num(save.base); snap.owner = uid;   // the server refuses it under any other account
      let r; try { const { data, error } = await NET.sb.rpc('tops_save4_put', { p_data: snap }); if (error) throw error; r = data || {}; } catch (e) { return { ok: false, err: 'net' }; }
      if (uid !== st.uid || gen !== st.gen) return { ok: false, err: 'account changed' };   // a reply for an earlier sign-in
      if (r.err === 'stale' && same(r.data, snap)) r = { ok: true, sv: r.sv, lost: true };   // our own save, its ok lost on the way
      if (r.ok && svOf(r.sv) == null) { ev('s4_save_err', { err: 'bad version' }); return { ok: false, err: 'bad version' }; }   // an ok we can't place: nothing is marked saved
      if (r.ok) { setConf(snap, r.sv); if (snap.reset4 != null && save.reset4 === snap.reset4) delete save.reset4; else if (save.reset4 != null && snap.reset4 == null && save.reset4 === snap.base) save.reset4 = num(r.sv);   // a reset asked for while this save was in flight now replaces the save that just landed
        save.base = num(r.sv); save.sv = num(r.sv); if (st.edits === mark) save.unsent = false; writeLocal(); NET.cloudAt = Date.now(); if (st.paused) { st.paused = false; say('Season 4 is back', 'Your progress is saved.'); } return r; }
      if (r.err === 'stale') {
        const rs = svOf(r.sv), b = svOf(snap.base);
        if (rs == null || (b != null && rs <= b)) {   // the server did not move forward of this device: never adopt from it
          try { if (rs != null && rs < b && resetPending()) rebaseReset(rs, gen, 'push'); else enterBehind(rs == null ? 'malformed' : rs < b ? 'older' : 'diverged', rs, gen, 'push'); } catch (e) { if (e === STALE) return { ok: false, err: 'account changed' }; throw e; }
          return { ok: false, err: 'server behind' }; }
        st.pendConflict = true; reconcile(r.data, r.sv); return r; }   // queued, not awaited: a sign-in or pull waiting on this save can't deadlock it; no saves until it's done
      if (r.err === 'paused' || r.err === 'not open') { if (!st.paused) { st.paused = true; const kept = writeLocal(); say('Season 4 is paused for a fix', kept ? 'Your progress is safe on this device.' : 'Keep the app open: this phone couldn’t store your progress.'); ev('s4_paused', { kept }); } return r; }
      ev('s4_save_err', { err: r.err }); return r;
    })().finally(() => { st.inflight = null; if (st.again && !st.pulling) { st.again = false; push(); } });
    return st.inflight;
  }
  cloudPush = function (now) { if (!st.ready || !NET.user || st.behind) return; clearTimeout(NET.pushT); if (now) push(); else NET.pushT = setTimeout(push, 2500); };
  async function pushNow() { clearTimeout(NET.pushT); if (st.inflight) { st.again = false; await st.inflight; } return push(); }

  // ---------- coming back to the app ----------
  // coming back: adoption only between matches, only if nothing changed here while the server was read, and no save starts meanwhile [r2-3]
  function pull() {
    return serial(async () => {
      if (!st.ready || !NET.user || st.stopped) return; if (st.inflight) { setTimeout(pull, 300); return; }
      const uid = st.uid, gen = st.gen, base0 = num(save.base), was = sig(save); st.pulling = true;
      try {
        let data; try { const r = await NET.sb.from('tops_saves_s4').select('data,sv').eq('user_id', uid).maybeSingle(); if (r.error || !r.data) return; data = r.data; } catch (e) { return; }
        if (gen !== st.gen || uid !== st.uid || NET.user.id !== uid) return;
        const v = judge(data, uid);   // [save-v2] older, malformed or diverged: kept as is, writes blocked, nothing adopted
        if (v.behind) { if (v.kind === 'older' && resetPending()) rebaseReset(v.server, gen, 'pull'); else enterBehind(v.kind, v.server, gen, 'pull'); return; }
        if (st.behind) leaveBehind('recovered');
        if (!(num(data.sv) > num(save.base))) { if (save.unsent) setTimeout(push, 0); return; }
        if (busy()) { st.pendConflict = true; return; }                               // never during a match, clean or not
        if (num(save.base) !== base0) return;                                       // a save landed meanwhile: this read is out of date
        const clean = !save.unsent && sig(save) === was;
        if (clean) { adopt(data.data, data.sv, 'pull', gen); st.pendConflict = false; return; }
        if (!(await keepStable('behind', num(data.sv), gen))) { stop('keep'); return; }
        if (st.behind) return;
        if (busy()) { st.pendConflict = true; return; }
        adopt(data.data, data.sv, 'conflict', gen); st.pendConflict = false; say('Your other device was ahead', 'This device’s last session is kept for review.');
      } catch (e) { if (e !== STALE) throw e; }
      finally { st.pulling = false; if (st.again) { st.again = false; setTimeout(push, 0); } }
    });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  setInterval(() => { try { if (st.pendConflict && !busy()) { st.pendConflict = false; pull(); } else if (st.behind && !busy()) pull(); else if (st.paused && !busy()) push(); } catch (e) {} }, 15000);

  // ---------- the rollover ----------
  function askGuest() {   // a brand-new account and a career started signed out: the player chooses
    return new Promise(res => { st.guestRes = v => { st.guestRes = null; res(v); }; try { showMsg({ from: 'Jonno', lines: ['You started a career on this phone before signing in.', 'Keep that one on your account, or start fresh? The other one stays on this phone.'], replies: [['Keep it', 'keep'], ['Start fresh', 'fresh']] }, a => st.guestRes && st.guestRes(a === 'keep')); } catch (e) { st.guestRes && st.guestRes(false); } });
  }
  async function rollover(uid, gen) {
    const sb = NET.sb, chk = () => { if (gen !== st.gen) throw STALE; };
    // 1
    let row; try { const { data, error } = await sb.from('tops_saves_s4').select('data,sv').eq('user_id', uid).maybeSingle(); if (error) throw error; row = data; } catch (e) { chk(); return { ok: false, why: 'read' }; } chk();
    if (row) {
      const v = judge(row, uid);   // [save-v2] a server copy older than this device's confirmed save (saved or unsent), malformed, or the same sv with other data
      if (v.behind) {
        if (v.kind === 'malformed' && !hasCareer(save) && !save.unsent) return { ok: false, why: 'bad version' };   // nothing here to protect: read again
        if (v.kind === 'older' && resetPending()) { rebaseReset(v.server, gen, 'signin'); return { ok: true, how: 'rebased' }; }
        enterBehind(v.kind, v.server, gen, 'signin'); return { ok: true, how: 'behind' }; }
      if (st.behind) leaveBehind('recovered');
      if (save.unsent && num(save.base) === num(row.sv)) { st.ready = true; setTimeout(push, 0); return { ok: true, how: 'resume' }; }   // this device's unsent progress, on top of the server's save
      if (save.unsent || (hasCareer(save) && save.base == null && !same(save, row.data))) {   // progress here the server doesn't have: kept first [r1-1]
        if (!(await keepStable('behind at sign-in', num(row.sv), gen))) return { ok: false, why: 'keep', fatal: true }; }
      adopt(row.data, row.sv, 'signin', gen); return { ok: true, how: 'adopt' }; }
    if (st.behind) leaveBehind('no server row');   // the row is gone: the existing no-row path below keeps a copy first
    // 2
    let mine; try { const { data, error } = await sb.rpc('tops_s3_mine'); if (error) throw error; mine = data || {}; } catch (e) { chk(); return { ok: false, why: 'archive' }; } chk();
    if (mine.status !== 'found' && mine.status !== 'none') return { ok: false, why: 'archive ' + mine.status };
    if (save.unsent || hasCareer(save)) { if (!(await keepStable('local only at sign-in', null, gen))) return { ok: false, why: 'keep', fatal: true }; }   // a local career with no server copy: kept, never lost
    // 3
    const pk = 'tops_s4_pending:' + uid; let seed = null; try { seed = JSON.parse(lsGet(pk) || 'null'); } catch (e) {}
    if (!seed || !seed.born4) {
      let g = null; try { g = JSON.parse(lsGet('doubleout_s4:guest') || 'null'); } catch (e) {}
      if (mine.status === 'none' && hasCareer(g) && await askGuest()) { chk(); seed = Object.assign(clone(g), { schema4: 1, born4: { at: new Date().toISOString(), from: 'guest', v: 1 } }); delete seed.cloudUser; delete seed.base; delete seed.unsent; delete seed.s3sum; }
      else { chk(); seed = seedFrom(mine.status === 'found' ? mine.identity : { name: save.name, look: save.look }, mine.status === 'found' ? 'archive' : 'none', null); }
      if (!lsSet(pk, JSON.stringify(seed))) return { ok: false, why: 'storage' };
    }
    // 4
    if (NET.user.id !== uid) throw STALE;
    let r; try { const { data, error } = await sb.rpc('tops_init4', { p_seed: Object.assign({}, seed, { owner: uid }) }); if (error) throw error; r = data || {}; } catch (e) { chk(); return { ok: false, why: 'init' }; } chk();
    if (!r.ok) { ev('s4_init_fail', { err: r.err, why: r.why }); return { ok: false, why: r.err + (r.why ? ': ' + r.why : '') }; }
    if (svOf(r.sv) == null) return { ok: false, why: 'bad version' };
    adopt(r.data, r.sv, 'init', gen); lsDel(pk); ev('s4_init', { from: seed.born4.from, created: !!r.created }); return { ok: true, how: r.created ? 'created' : 'adopt' };
  }
  function showFail(why) { st.why = why; try { showLogin(); const s = document.getElementById('loginStatus'); if (s) s.textContent = why === 'keep' || why === 'switch' ? 'Couldn’t keep this phone’s progress safely, so nothing was changed. Free some space or check your connection.' : 'Can’t load your Season 4 save. Check your connection; trying again…'; } catch (e) {} }
  // [r1-2] switch the local slot to an account (or guest): the current career is written to its own slot first
  function switchSlot(who) {
    if (L.who() === who) return true;
    if (!writeLocal() && save.unsent) return false;
    L.setWho(who); save = repair(readSlot()) || blank(); return true;
  }
  netSignedIn = function (user, g) {
    const gen = ++st.gen; st.behind = null; st.rep = null; if (st.guestRes) st.guestRes(false); st.ready = false; clearTimeout(st.retryT); clearTimeout(NET.pushT);   // anything still running for the old account is out of date now [r2-2]
    return serial(async () => {
      const bootStale = () => g != null && NET.bootGen !== g; if (bootStale() || gen !== st.gen) return;
      if (st.inflight) { try { await st.inflight; } catch (e) {} }
      if (gen !== st.gen) return;
      if (!switchSlot(user.id)) { showFail('switch'); ev('s4_switch_blocked', {}); return; }
      st.uid = user.id; NET.user = user; st.behind = loadBehind(user.id); st.stopped = false; st.paused = false; st.pendConflict = false;
      try { const el = document.getElementById('login'); if (el) el.hidden = true; } catch (e) {}
      let r; try { r = await rollover(user.id, gen); } catch (e) { if (e === STALE) return; throw e; }
      if (gen !== st.gen || bootStale()) return;
      if (!r.ok) { showFail(r.why); if (!r.fatal) st.retryT = setTimeout(() => { if (NET.user && NET.user.id === user.id && gen === st.gen) netSignedIn(user); }, 15000); return; }
      st.ready = true; st.why = null; save.cloudUser = { id: user.id, name: (typeof netUserName === 'function' ? netUserName() : null) }; writeLocal();
      showTitle();
    });
  };
  // signing out: back to the guest slot (the account's career stays in its own)
  const _nso = typeof netSignOut === 'function' ? netSignOut : null;
  if (_nso) netSignOut = async function () {
    const gen = ++st.gen, wasReady = st.ready, wasBehind = st.behind; st.behind = null; if (st.guestRes) st.guestRes(false); st.ready = false; clearTimeout(NET.pushT);
    const ok = await serial(async () => { if (st.inflight) { try { await st.inflight; } catch (e) {} } if (gen !== st.gen) return false;
      if (!switchSlot('guest')) { st.why = 'signout'; return false; } st.uid = null; return true; });
    if (!ok) { if (gen === st.gen) { st.ready = wasReady; st.behind = wasBehind; } say('Not signed out', 'This phone couldn’t keep your progress, so you’re still signed in. Free some space and try again.'); ev('s4_signout_blocked', {}); return; }
    return _nso.apply(this, arguments); };

  // an explicit career reset (the title's "Start a new career"): the next save tells the server it's deliberate (sql: reset4 = the base)
  if (typeof newCareer === 'function') { const _nc = newCareer; newCareer = function () {
    const was = st.behind, pre = was ? clone(save) : null, uid = st.uid, r = _nc.apply(this, arguments);
    try { save.reset4 = num(save.base); } catch (e) {}
    // a new career on purpose while the server is behind: this session's last career is backed up, the base becomes what the server holds, and the next save replaces its row
    if (was && was.kind !== 'malformed' && svOf(was.server) != null && uid === st.uid) { try { backupBehind(uid, pre); save.base = was.server; save.sv = was.server; save.reset4 = was.server; save.unsent = true; writeLocal(); leaveBehind('reset'); } catch (e) {} }
    return r; }; }

  // ---------- this device at load: repair a stampless career, start a local one only in an empty slot [r1-4] ----------
  if (!save.born4) {
    if (hasCareer(save)) { repair(save); writeLocal(); }
    else if (L.who() === 'guest') {
      let d3 = null; try { d3 = JSON.parse(lsGet('doubleout_s3') || 'null'); } catch (e) {}
      const s = seedFrom(d3 ? { name: d3.name, look: d3.look, lb: d3.lb } : { name: save.name, look: save.look }, 'local', d3 ? localSummary(d3) : null);
      save = Object.assign(s, { authSeen: save.authSeen, cloudUser: null }); writeLocal();
    }
  }

  window.TOPS_S4SAVE = { active: () => st.ready, state: () => ({ ready: st.ready, uid: st.uid, who: L.who(), base: num(save.base), unsent: !!save.unsent, paused: st.paused, stopped: st.stopped, pendConflict: st.pendConflict, behind: st.behind ? { kind: st.behind.kind, server: st.behind.server, base: st.behind.base } : null, why: st.why, inflight: !!st.inflight }),
    pushNow, pull, _localSummary: localSummary, _same: (x, y) => sig(x) === sig(y),
    conflicts: () => lsKeys('tops_s4_conflict:' + st.uid + ':'), behindBackups: () => lsKeys(bkPre(st.uid)),
    guestCareer: () => { try { const g = JSON.parse(lsGet('doubleout_s4:guest') || 'null'); return hasCareer(g) ? g : null; } catch (e) { return null; } } };
})();
