/* THE SEASON'S SAVE LAYER + THE ONCE-ONLY ROLLOVER (written for Season 4: Career, wip/s4/launch-plan.md §3; Season 5's server side is sql/s5/B_s5_namespace.sql).
   SEASON 5: the same rules under this season's own names. Every key, table, function and stamp comes from tc/launch.js (TOPS_LAUNCH.ns, .f, .pre), so nothing here
   names a season. In the notes below "Season 4" reads "this season" and s4 / born4 / s3sum read s5 / born5 / s4sum. New in Season 5:
     A CAREER STARTED BEFORE THE SIGN-IN ANSWERED (slow or no network on the first open, no save on the server yet) becomes the account's career (born 'offline'); it
       used to be set aside. A career started signed out can be kept by any account that has no save this season yet, not only a brand-new one.
     LAST SEASON'S UNSENT PROGRESS on this phone (it was offline when the season closed) is sent once to tops_s4_late for a person to look at; it never
       changes the archive, the standings or this season's save.
     EARNED LOOKS (card wearables, celebrations, titles) stay with the season that earned them: the player and their look carry over, the rewards don't.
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
     reads at this device's base with data it can prove (see SAVE-V3), the player keeps this career or starts a new one on purpose, or the account changes. Reads continue, so a
     server that catches up ends the state by itself. Event: s4_server_version_regression.
   SAVE-V3 [ChatGPT review 95] Recovery is atomic and needs proof: a server row at or past this device's base does NOT clear the state by its
     version alone. At the same sv it clears only when the row is what this device last confirmed (tops_s4_conf:<id>), or equals this device's
     clean save or a clean backup of it. A higher sv while behind is 'unverified' and stays behind when this device has unsent progress (a version
     orders revisions, it doesn't prove the history); a clean device stores its own copy and follows the server, as one that was never behind does. Writes reopen in one synchronous step after the check, never before. Every deferred push/reconcile carries the
     sign-in generation it was scheduled in; an in-flight reply that lands while behind changes nothing. A missing row with a confirmed local
     base is 'missing': nothing is recreated. A new career while behind needs a stored backup first, then waits for a FRESH read (no cached
     server sv); a server that moved ahead meanwhile leaves the new career in place, behind. The way out: a notice with 'Keep my local
     career' (TOPS_S4SAVE.keepLocal): fetch, back up both copies (a failed backup stops it), then one compare-and-set write on the sv just read.
   SEASON 3 ARCHIVE (?s4=0): plays on the device only; no server writes.
   window.TOPS_S4SAVE: { active, state, pushNow, pull, conflicts, guestCareer } */
(function () {
  'use strict';
  const L = window.TOPS_LAUNCH; if (!L || !L.on) return;
  if (typeof NET === 'undefined' || typeof persist !== 'function') return;
  const say = (t, s) => { try { flash(t, s || ''); } catch (e) {} };
  // telemetry that never touches the save (the game's trackEv writes into save.funnel and persists, which would count as a career change)
  const N = L.now, T = L.ns, F = L.f, P = L.pre;   // this season's names (tc/launch.js)
  const ev = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, Object.assign({ sn: L.season }, d || {})); } catch (e) {} };   // sn: an old tab still logs its own season's events under the same names
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const lsKeys = pre => { try { return Object.keys(localStorage).filter(k => k.startsWith(pre)).sort(); } catch (e) { return []; } };
  const busy = () => (window.TOPS_TESTING === true && window.TOPS_S4BUSY_TEST != null ? !!window.TOPS_S4BUSY_TEST : (typeof S !== 'undefined' && S && !S.done) || lateAway());   // a match is on (the test hook only answers on a page a test marked with TOPS_TESTING)
  // the auth guard (NET.pullLate): a read that came late never swaps the save while the player is anywhere but the title or the login (creator, lesson, lobby, shop, skills, result, perk, hub, a match): adoption waits for the title
  const lateAway = () => { try { return !!(NET.pullLate && !st.asking && NET.playerOn && NET.playerOn()); } catch (e) { return false; } };   // st.asking: the layer's own guest question (a msg screen) is open or just closed
  /* PULL-ADOPT (pull-adopt-r1, ?pulladopt=0 or window.TOPS_PULLADOPT=0 is the kill switch): ONE rule for every path that replaces the career in play with a cloud copy
     (pull, the conflict adopt after a stale push, the sign-in and init adopts, 'use cloud', and the slot swap of a second account): adoptHeld() is true while a match is on or the player
     is on a screen that keeps its own state in memory (the creator and the other full screens). The copy then waits (pendConflict / the 5 s and 15 s retries) and is adopted at the title or
     the hub. Before this only a match (and, for a late read, any away screen) held an adoption, so an ordinary pull could swap the career under an open creator.
     own: the layer's own question (a 'msg' it opened itself) is not an away screen for the adoption that question asks for. lateOnly: the old rule of that call site when the switch is off. */
  const PA = !/[?&]pulladopt=0(&|$)/.test(location.search) && window.TOPS_PULLADOPT !== 0;
  const AWAY_IDS = ['creator', 'lesson', 'friends', 'shop', 'skills', 'result', 'perk', 'msg'];   // the same screens NET.playerOn counts (game4.js), without the hub and the title: an adoption is welcome there
  const awayScreen = own => { try { return AWAY_IDS.some(id => { if (id === 'msg' && (own || st.asking)) return false; const e = document.getElementById(id); return !!(e && !e.hidden); }); } catch (e) { return false; } };
  const adoptHeld = (own, lateOnly) => PA ? (busy() || awayScreen(own)) : (lateOnly ? !!NET.pullLate && busy() : busy());
  const clone = o => JSON.parse(JSON.stringify(o));
  const num = v => (v == null || v === '' ? null : Number(v));   // server versions are bigints: compared as numbers, never |0
  // a version we trust: a whole number >= 0 (a number or a digit string). Anything else (missing, NaN, 'abc', -1, 1.5, '') is not a version.
  const svOf = v => { if (typeof v === 'number') return Number.isSafeInteger(v) && v >= 0 ? v : null; if (typeof v === 'string' && /^\d{1,16}$/.test(v)) { const n = Number(v); return Number.isSafeInteger(n) ? n : null; } return null; };
  const hashOf = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36) + s.length.toString(36); };

  if (L.archive) {   // Season 3 archive (?s4=0 and the maintenance build): never write a season to the server
    let told = false;
    cloudPush = function () { if (told) return; told = true; say('Season 3 archive', 'Plays on this device only. Season 3 is closed on the server.'); };
    try { lbPost = async function () {}; } catch (e) {}   // the leaderboard upload (game4.js) has its own route: off too
    // every server call goes through one gate: the season and card writes are refused on the client (the server refuses them anyway);
    // reads, telemetry and friends-mode play pass (ChatGPT maint r1 P1)
    const BLOCK_RPC = /^(tops_save\d_put|tops_upsert\d|tops_init\d|tops_s\d_conflict_put|tops_s\d_late_put|tc_award|tc_grant|tc_choose|tc_import)$/;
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
  if (!(window.TOPS_SAVE_NS && TOPS_SAVE_NS === L.ns && TOPS_SAVE_NS.key.startsWith(L.slotOf('', N)))) {
    persist = function () {}; cloudPush = function () {};
    window.TOPS_S4SAVE = { active: () => false, state: () => ({ broken: true }) };
    ev('s4_broken_build', {}); setTimeout(() => say('This version can’t save Season ' + N, 'Please reload to update.'), 1500); return;
  }

  const FIN_ORDER = ['G', 'L128', 'L64', 'L32', 'L16', 'QF', 'SF', 'F', 'W'];
  const st = { uid: null, gen: 0, edits: 0, ready: false, inflight: null, again: false, paused: false, stopped: false, pendConflict: false, behind: null, retryT: null, why: null, q: Promise.resolve() };
  /* TWO TABS, ONE SLOT. Every write of the slot leaves a mark (<slot>:w = tab id : count). Before this tab writes, it reads the mark: one it neither wrote nor saw when it read the slot means another tab wrote since. That tab's
     career is put aside first when it holds something the server doesn't (one copy per tab, its newest), then this write goes on. The next sign-in sends the copies to the server's conflict box. */
  const TAB = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); let tabN = 0, tabSeen = null; const wKey = () => TOPS_SAVE_NS.key + ':w', tabPre = who => P + 'tabkeep:' + who + ':';
  const seeSlot = () => { tabSeen = lsGet(wKey()); };
  function claim() {
    const m = lsGet(wKey()); if (m != null && m !== tabSeen) { let o = null; try { o = JSON.parse(lsGet(TOPS_SAVE_NS.key) || 'null'); } catch (e) {}
      if (o && hasCareer(o) && (o.unsent || L.who() === 'guest') && sig(o) !== sig(save)) { if (!lsSet(tabPre(L.who()) + String(m).split(':')[0], JSON.stringify(o))) { ev('s4_tab_keep_failed', {}); say('Two tabs open', 'Close the other TOPS tab: this phone couldn’t store both.'); return false; } ev('s4_tab_kept', { base: o.base, mine: save.base }); } }
    const v = TAB + ':' + (++tabN); if (!lsSet(wKey(), v) || lsGet(wKey()) !== v) { if (!claim.told) { claim.told = 1; say('This phone is full', 'Your progress can’t be stored here. Free some space, and stay online so it saves.'); ev('s5_mark_failed', {}); } try { window.TOPS_PERSIST_FAIL = { at: Date.now(), n: ((window.TOPS_PERSIST_FAIL && window.TOPS_PERSIST_FAIL.n) || 0) + 1, err: 'mark' }; } catch (e) {} return false; }
    claim.told = 0; tabSeen = v; return true; }
  /* A write can't wait for a lock: the game saves in one step, also while the page is closing. So two tabs can still read the same mark in the same moment and both write. The one that lost finds out here: a moment later, one tab at a time
     (navigator.locks where the browser has it), it looks whether the slot still holds its own write. Another tab's mark, and another career: this tab's career is put aside, exactly as if the other had seen it. */
  let confT = 0, wrote = null; const keepMine = () => { const w = wrote; if (!w) return; const now = lsGet(w.key); if (now === w.raw) return; let mine = null, o = null; try { mine = JSON.parse(w.raw); o = JSON.parse(now || 'null'); } catch (e) {}
    if (mine && hasCareer(mine) && (mine.unsent || w.who === 'guest') && !(o && sig(o) === sig(mine))) { if (lsSet(tabPre(w.who) + TAB, w.raw)) ev('s5_tab_lost', { base: mine.base }); else say('Two tabs open', 'Close the other TOPS tab: this phone couldn’t store both.'); } wrote = null; };
  function confirmSlot(raw) { if (wrote && wrote.key !== TOPS_SAVE_NS.key) keepMine(); wrote = { key: TOPS_SAVE_NS.key, who: L.who(), raw }; clearTimeout(confT);
    confT = setTimeout(() => { const f = () => { try { keepMine(); } catch (e) {} }; try { if (navigator.locks && navigator.locks.request) { navigator.locks.request(P + 'slot', f).catch(f); return; } } catch (e) {} f(); }, 150); }
  addEventListener('storage', e => { try { if (wrote && e.key === wrote.key) keepMine(); } catch (x) {} });   // the browser tells this tab when another one writes the slot, however much later
  addEventListener('pagehide', () => { try { keepMine(); } catch (e) {} });
  const writeLocal = () => { if (!claim()) return false; const raw = JSON.stringify(save); if (!lsSet(TOPS_SAVE_NS.key, raw)) return false; confirmSlot(raw); return true; };
  // the copies other tabs left, for this account: to the server's conflict box, then gone. Not reached: they stay for the next sign-in
  async function sendTabs(uid, gen) { for (const k of lsKeys(tabPre(uid))) { if (gen !== st.gen || uid !== st.uid) return; const raw = lsGet(k); let d = null; try { d = JSON.parse(raw); } catch (e) {} if (!d) continue;
      try { const { data, error } = await agRead(NET.sb.rpc(T.conflict, { p_data: Object.assign({}, d, { owner: uid }), p_reason: 'another tab', p_server_sv: num(d.base) })); if (!error && data && data.ok && lsGet(k) === raw) lsDel(k); } catch (e) { return; } } }
  // one at a time: sign-in, conflicts, coming back
  let queued = 0; const serial = fn => { queued++; const r = st.q.then(fn, fn); st.q = r.catch(() => {}).then(() => { queued--; }); return r; };
  /* MAY THE PAGE LOAD AGAIN NOW? The one answer, for whoever wants to reload (tc/s5/pick.js). Yes only when nothing here is half done: no sign-in, conflict or read in the queue, no save on its way, no question open, and what the player has is on the phone. */
  const safe = () => !queued && !st.inflight && !st.pulling && !st.pendConflict && !st.guestRes && !st.asking && !st.stopped && (!(save && save.unsent) || writeLocal());
  const STALE = { stale: true };
  /* ?authguard=1: a cloud read that never answers must not hold the serial queue; it fails after 15 s and the normal retry runs it again. Guard off: the read is untouched. */
  const agRead = p => { if (!(typeof AUTHG !== 'undefined' && AUTHG.on)) return p; let t; return Promise.race([p, new Promise((_, j) => { t = setTimeout(() => j(new Error('read timeout')), 15000); })]).finally(() => clearTimeout(t)); };   // reads and writes of the save layer: a call that never answers fails after 15 s (timer cleared when it settles), so it cannot hold the serial queue
  // what the player's career is, without the bookkeeping fields (telemetry, versions)
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v);
  // key order doesn't matter (Postgres jsonb reorders keys), and the bookkeeping fields don't count
  const sig = o => { try { return canon(Object.assign({}, o, { funnel: 0, sv: 0, base: 0, unsent: 0, authSeen: 0, cloudUser: 0, owner: 0, [F.reset]: 0, pn: 0 })); } catch (e) { return String(Math.random()); } };

  // last season's save -> its summary, the server's rules (sql: tops_s4_summary), for the signed-out case. A Run in progress parks the career in slots.career.
  function localSummary(d) {
    const c = d && (d.slot === 'run' ? d.slots && d.slots.career && d.slots.career.career : d.career), k = c && c.circuit; if (!k) return null; const hist = Array.isArray(k.history) ? k.history : [], tit = Array.isArray(k.titles) ? k.titles : [];
    const wf = hist.filter(h => h && h.id === 'worlds').map(h => h.fin).concat(tit.filter(t => t && t.ev === 'worlds').map(t => t.finish)).filter(x => FIN_ORDER.includes(x)).sort((a, b) => FIN_ORDER.indexOf(b) - FIN_ORDER.indexOf(a))[0] || null;
    const leg = c.best && c.best.leg; return { name: d.name || null, level: k.level | 0, titles: tit.filter(t => t && t.finish === 'W').length,
      bestLeg: leg > 0 && leg < 99 ? leg | 0 : null, n180: c.t180 | 0, worldsFurthest: wf, events: hist.length, matches: (c.wins | 0) + (c.losses | 0) };
  }
  // a fresh save: the game's own fresh save + the identity allow-list (name, look without earned card looks, leaderboard id). Device settings (sound, caller)
  // live in their own device keys (doubleout_audio, ...), outside the save, so they carry over untouched.
  const plainLook = l => { const o = Object.assign({}, l); ['wear', 'cel', 'tkit', 'title'].forEach(k => delete o[k]); return o; };
  function seedFrom(identity, from, sum) {
    const s = JSON.parse(SAVE_FRESH); s.season = SEASON;
    if (identity) { if (identity.name) s.name = String(identity.name).slice(0, 40); if (identity.look && typeof identity.look === 'object') s.look = plainLook(identity.look); if (identity.vlook && typeof identity.vlook === 'object') s.vlook = identity.vlook; if (identity.lb && identity.lb.id) s.lb = identity.lb; }   // vlook: which player model they picked
    s[F.schema] = 1; s[F.born] = { at: new Date().toISOString(), from, v: 1 }; if (sum) s[F.sum] = sum; return s;
  }
  // a slot with a career in it (whatever its stamps say)
  const hasCareer = d => !!(d && ((d.career && typeof d.career === 'object') || (d.matches | 0) > 0));
  const readSlot = () => { try { const d = JSON.parse(lsGet(TOPS_SAVE_NS.key) || 'null'); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
  const blank = () => Object.assign(JSON.parse(SAVE_FRESH), { season: SEASON, authSeen: true });
  function repair(d) { if (d && !d[F.born] && hasCareer(d)) { d[F.born] = { at: new Date().toISOString(), from: 'repaired', v: 1 }; d[F.schema] = 1; ev('s4_repaired', {}); } return d; }

  let settling = false;
  /* A write that is not the player's progress: the server's own card list copied into the save (tc/core.js), the account's name put where it says 'You' (tc/s4house.js). It is stored on this phone and goes up with the next real save, never by itself: a phone that is
     only opened must not move the cloud save on and put a match on another phone behind it. Before the sign-in has its verdict, the window's baseline moves with it, so it doesn't look like an edit there either. */
  function quiet(fn) { const w = settling, clean = !save.unsent; settling = true; try { return fn(); } finally { settling = w; if (clean && !save.unsent && st.sw && !st.ready) st.sw.sig0 = wsig(save, st.sw.hadNext); } }
  // did this write change anything? Only asked while the save is clean: then the slot holds what was last written. (drift: a push that landed while something had changed without being stored: the next write counts, as it always did)
  const unchanged = () => { if (save.unsent || st.drift || save[F.reset] != null) { st.drift = false; return false; } const o = readSlot(); return !!o && !o.unsent && sig(o) === sig(save); };
  function adopt(data, sv, why, gen) {
    if (gen != null && gen !== st.gen) throw STALE;
    if (svOf(sv) == null) { ev('s4_adopt_refused', { why, sv: String(sv).slice(0, 20) }); return false; }   // never a save with a version we can't trust
    st.sw = null;   // the cloud copy is the baseline now: the migrations and the hub's own writes right after it are not the player's progress
    const keep = { authSeen: true, cloudUser: save.cloudUser }; setConf(data, sv);
    save = Object.assign({}, data, keep); save.base = num(sv); save.sv = num(sv); save.unsent = false; writeLocal();
    /* what the game itself puts into a career it has just been handed (migrations, the one-off XP for matches from before the XP fix, which the title's level line used to trigger later) happens here, in one step, and is not the player's progress:
       marked unsent, it could meet another phone's save as a conflict nobody caused */
    settling = true; try { window.TOPS_v11Migrate && TOPS_v11Migrate(); } catch (e) {} try { window.TOPS_S3 && TOPS_S3.view && TOPS_S3.view(); } catch (e) {} try { window.TOPS_S4NAME && TOPS_S4NAME.adopt(); } catch (e) {}   // the name last: tc/s4house.js puts the account's first name where the save says 'You', on a 2 s clock
    ev('s4_adopt', { why, sv: num(sv) });
    try { if (document.querySelector('#hub:not([hidden])')) showHub(); else if (document.querySelector('#title:not([hidden])')) showTitle(); } catch (e) {}
    settling = false; return true;
  }
  // ---------- SERVER BEHIND [save-v2, v3] ----------
  const vsig = o => sig(Object.assign({}, o, { [F.sum]: 0, [F.born]: 0 }));   // the server carries s3sum and born4 itself: they don't tell versions apart
  const confKey = uid => P + 'conf:' + uid, behindKey = uid => P + 'behind:' + uid, bkPre = uid => P + 'behind_bk:' + uid + ':';
  const KINDS = /^(older|diverged|malformed|unverified|missing)$/;
  const pushLater = () => { const g = st.gen; setTimeout(() => { if (g === st.gen) push(); }, 0); };   // a deferred push belongs to the sign-in that asked for it
  // what the server held at the last version this device confirmed (adopted or pushed): the same sv with other data is a conflict.
  // A record that can't be stored is removed, never left stale; recovery then has no proof and stays behind.
  function setConf(data, sv) { try { if (st.uid && svOf(sv) != null) { if (lsSet(confKey(st.uid), JSON.stringify({ sv: svOf(sv), h: hashOf(vsig(data)) }))) return true; lsDel(confKey(st.uid)); ev('s4_conf_failed', {}); } } catch (e) {} return false; }
  const confOf = uid => { try { const c = JSON.parse(lsGet(confKey(uid)) || 'null'); return c && typeof c.h === 'string' && svOf(c.sv) != null ? c : null; } catch (e) { return null; } };
  // A device with no record (it upgraded, or the record couldn't be stored) can only compare the career itself: the game's load-time migrations add fields
  // to a clean save without marking it unsent, and mirror the bank into the Circuit (a full or Circuit compare would flag such devices), so the core is
  // the bank, the match count and the Circuit's level, week and number of events.
  const core = o => { const c = o && o.career, k = c && c.circuit; return hashOf(canon({ b: c && c.bank, m: o && o.matches, lv: k && k.level, wk: k && k.week, h: k && Array.isArray(k.history) ? k.history.length : null })); };
  function diverged(uid, rsv, data) { try { const c = confOf(uid), h = hashOf(vsig(data));
    if (c && c.sv === rsv) return c.h !== h;
    // no record of what the server held at this sv: a clean save here is what the server last confirmed, so another career at the same sv is a conflict
    return !c && !save.unsent && svOf(save.base) === rsv && core(save) !== core(data); } catch (e) { return false; } }
  // proof that the server row at sv rsv is the history this device knows: what it confirmed at that sv, or this device's clean save, or a clean backup of it
  function lineageOk(uid, rsv, data) { try { const h = hashOf(vsig(data)), c = confOf(uid);
    if (c && c.sv === rsv) return c.h === h;
    if (!save.unsent && svOf(save.base) === rsv && core(save) === core(data)) return true;
    return lsKeys(bkPre(uid)).some(k => { try { const b = JSON.parse(lsGet(k)); return !!b && !b.unsent && svOf(b.base) === rsv && core(b) === core(data); } catch (e) { return false; } }); } catch (e) { return false; } }
  // a device with no record that goes to write unsent progress over a row at its own sv can't tell a restore that reused the sv from its own history: the
  // server's copy is stored first (nothing is adopted); if it can't be, the write waits (behind, unverified)
  function legacyKeep(uid, row, gen, where) {
    if (!save.unsent || confOf(uid) || !row || !row.data) return true;
    if (backupBehind(uid, clone(row.data)) !== 'failed') return true;
    enterBehind('unverified', svOf(row.sv), gen, where); return false; }
  const loadBehind = uid => { try { const b = JSON.parse(lsGet(behindKey(uid)) || 'null'); return b && typeof b === 'object' && KINDS.test(b.kind) ? b : null; } catch (e) { return null; } };
  const resetPending = () => !!save.unsent && save[F.reset] != null && svOf(save[F.reset]) != null && svOf(save[F.reset]) === svOf(save.base);   // the player asked for a new career and it hasn't landed yet (a stamp with nothing unsent has nothing to replace the server's row with)
  // the newest 3 distinct copies. A copy already held (same content, compared, not only the hash) isn't stored again; a hash collision with other
  // content is stored. Room is made BEFORE giving up on a full store. Returns 'dup' | 'stored' | 'failed'
  function backupBehind(uid, snap) {
    try { const val = JSON.stringify(snap), c0 = sig(JSON.parse(val)), h = hashOf(c0), pre = bkPre(uid), keys = lsKeys(pre);   // compared as stored: undefined fields don't survive JSON
      if (keys.some(k => { if (k.split(':')[3] !== h) return false; try { return sig(JSON.parse(lsGet(k))) === c0; } catch (e) { return false; } })) return 'dup';
      let t = Date.now(); while (keys.includes(pre + t + ':' + h)) t++;
      const key = pre + t + ':' + h, byAge = () => lsKeys(pre).sort((a, b) => Number(a.split(':')[2]) - Number(b.split(':')[2]));
      if (!lsSet(key, val)) { const old = byAge(); if (old.length >= 3) { lsDel(old[0]); if (!lsSet(key, val)) return 'failed'; } else return 'failed'; }   // at the cap the oldest would go anyway
      const all = byAge(); all.slice(0, Math.max(0, all.length - 3)).forEach(lsDel); return 'stored';
    } catch (e) { return 'failed'; }
  }
  // judge a server row against this device: ok, or the way it is behind. Never adopts, never writes. While behind, 'ok' needs proof (lineageOk):
  // a higher sv is not proof of anything
  function judge(row, uid) {
    const rsv = svOf(row && row.sv), lb = svOf(save.base);
    if (rsv == null) return { behind: true, kind: 'malformed', server: null };
    if (lb != null && rsv < lb) return { behind: true, kind: 'older', server: rsv };
    if (lb != null && rsv === lb && diverged(uid, rsv, row.data)) return { behind: true, kind: 'diverged', server: rsv };
    if (st.behind && lb != null) {
      // a higher sv is no proof. With progress here that the server doesn't have, it stays behind; a clean device loses nothing by following the
      // server (its own copy is in the backups), exactly as a device that was never behind does
      if (rsv > lb) return save.unsent ? { behind: true, kind: 'unverified', server: rsv } : { behind: false, rsv, lb };
      if (!lineageOk(uid, rsv, row.data)) return { behind: true, kind: 'diverged', server: rsv }; }
    return { behind: false, rsv, lb };
  }
  // ---- the notice: a small bar in the game's own colours, shown while the state holds and no match is on ----
  let pill = null;
  function notice() {
    try { const show = !!st.behind && !busy() && !st.stopped;
      if (!show) { if (pill) pill.hidden = true; return; }
      if (!pill) { if (!document.body) return; const sty = document.createElement('style');
        sty.textContent = '#s4hold{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9000;display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--panel,#0e1116);border:1px solid var(--line,rgba(243,239,230,.12));border-left:3px solid var(--gold,#d9a441);border-radius:10px;color:var(--fg,#f3efe6);font-size:13px;line-height:1.3;box-shadow:0 6px 24px rgba(0,0,0,.45)}#s4hold[hidden]{display:none}#s4hold span{flex:1}#s4hold small{display:block;color:var(--muted,#9aa3ad);font-size:11px}#s4hold button{flex:none;padding:8px 10px;border:0;border-radius:8px;background:var(--acc,#e8382c);color:#fff;font:inherit;font-weight:700}';
        document.head.appendChild(sty); pill = document.createElement('div'); pill.id = 's4hold'; pill.setAttribute('role', 'status'); pill.innerHTML = '<span><b></b><small></small></span><button type="button">Keep my local career</button>';
        pill.querySelector('button').onclick = () => askKeep(); document.body.appendChild(pill); }
      const miss = st.behind.kind === 'missing'; pill.querySelector('b').textContent = miss ? 'Cloud save not found' : 'Cloud save on hold';
      pill.querySelector('small').textContent = 'This phone’s career is safe and nothing is being replaced.'; pill.hidden = false; } catch (e) {}
  }
  function askKeep() {
    const hub = !!document.querySelector('#hub:not([hidden])'), back = () => { try { hub ? showHub() : showTitle(); } catch (e) {} };
    try { const miss = st.behind && st.behind.kind === 'missing';
      const lines = [miss ? 'Your cloud save is missing, so saving is on hold. Your career is safe on this phone.' : 'The cloud save looks older than this phone’s, so saving to the cloud is on hold.', 'Keep this phone’s career? Both copies are backed up on this phone first.'];
      const replies = miss ? [['Keep my local career', 'keep'], ['Not now', 'no']] : [['Keep my local career', 'keep'], ['Use cloud copy', 'cloud'], ['Not now', 'no']];   // never the default: it is the second choice and asks again
      showMsg({ from: 'Jonno', lines, replies }, a => {
        if (a === 'keep') keepLocal().then(back, back);
        else if (a === 'cloud') showMsg({ from: 'Jonno', lines: ['This replaces the career on this phone with the cloud copy.', 'This phone’s career is backed up first. Sure?'], replies: [['Yes, use the cloud copy', 'yes'], ['Cancel', 'no']] }, b => { if (b === 'yes') useCloud().then(back, back); else back(); });
        else back(); }); } catch (e) { back(); } }
  function enterBehind(kind, server, gen, where) {
    if (gen !== st.gen) throw STALE; const uid = st.uid; if (!uid || !NET.user || NET.user.id !== uid) throw STALE;   // the sign-in this read belonged to is still the current one
    const bk = resetPending() ? 'dup' : backupBehind(uid, clone(save)), was = st.behind, tag = kind + ':' + server, changed = st.rep !== tag; st.rep = tag;   // told once per page load and per change
    st.behind = { kind, server, base: svOf(save.base), at: was ? was.at : Date.now() }; const marked = lsSet(behindKey(uid), JSON.stringify(st.behind));
    clearTimeout(NET.pushT); st.again = false; st.pendConflict = false;
    if (changed) { ev('s4_server_version_regression', { kind, server, base: svOf(save.base), unsent: !!save.unsent, where, backup: bk, marked });
      say('Cloud save on hold', 'The server copy looks older than this phone’s. Your progress is kept here and nothing was replaced.'); }
    else if (bk === 'failed') ev('s4_behind_backup_failed', { where });
    if (!marked) ev('s4_behind_marker_failed', { where });   // held in memory for this session; a reload reads the server again
    notice();
  }
  function leaveBehind(why) { if (!st.behind) return; st.behind = null; st.rep = null; if (st.uid) lsDel(behindKey(st.uid)); ev('s4_server_behind_cleared', { why }); notice(); }
  // a career started here, and the server's newer save has none in it (two phones opened the new season; the other one only looked around). There is nothing there to lose: this one goes on top of it, that row backed up first
  const onlyHere = d => !!(save.unsent && hasCareer(save) && d && typeof d === 'object' && !hasCareer(d) && !(d.slots && d.slots.career && d.slots.career.career));
  // the player asked for a new career and the server row turned out older or other: the next save replaces its row on purpose. The server's row is stored
  // first (the career being replaced was stored when the new one was asked for); a backup that fails stops it. row = a FRESH server row {data, sv}. true = rebased.
  function rebaseReset(row, gen, where) {
    if (gen !== st.gen) throw STALE; const uid = st.uid; if (!uid || !NET.user || NET.user.id !== uid) throw STALE;
    const rsv = svOf(row && row.sv); if (rsv == null) { enterBehind('malformed', null, gen, where); return false; }
    const b2 = row.data ? backupBehind(uid, clone(row.data)) : 'dup';
    const keep = { base: save.base, sv: save.sv, [F.reset]: save[F.reset], unsent: save.unsent };
    if (b2 === 'failed') { ev('s4_behind_reset_blocked', { where, b2 }); if (!st.behind) enterBehind('unverified', rsv, gen, where); say('Cloud save on hold', 'This phone couldn’t store a backup, so nothing was replaced.'); return false; }
    save.base = rsv; save.sv = rsv; save[F.reset] = rsv; save.unsent = true;
    if (!writeLocal()) { Object.assign(save, keep); ev('s4_behind_reset_blocked', { where, local: false }); if (!st.behind) enterBehind('unverified', rsv, gen, where); return false; }
    leaveBehind('reset'); ev('s4_behind_reset_rebased', { server: rsv, where, backup: b2 }); pushLater(); return true;
  }

  // keep this device's session; true only when a copy is stored somewhere durable
  async function keepOnce(snap, reason, serverSv) {
    let server = false; const uid = st.uid, t = Date.now();
    /* pull-adopt r2: a held adoption retries (creator <-> title). The same local state is kept once: an existing copy of it that the server also holds ends the call; a local-only copy of it is not stored again */
    const dpre = P + 'conflict:' + uid + ':'; let dup = null; if (PA) { try { /* the same state = the full comparison, always: a home, a sponsor or a route picked meanwhile is progress, and one copy too many costs nothing */
      const c0 = sig(snap); dup = lsKeys(dpre).filter(k => { try { return sig(JSON.parse(lsGet(k))) === c0; } catch (e) { return false; } }); } catch (e) { dup = null; } if (dup && dup.some(k => k.endsWith(':s'))) { ev('s4_conflict_dup', { server: true }); return true; } }
    if (NET.user && NET.user.id === uid) { try { const { data, error } = await agRead(NET.sb.rpc(T.conflict, { p_data: Object.assign({}, snap, { owner: uid }), p_reason: reason, p_server_sv: serverSv })); server = !error && !!(data && data.ok); } catch (e) {} }
    const pre = P + 'conflict:' + uid + ':'; if (!server && dup && dup.length) { ev('s4_conflict_dup', { server: false }); return true; }
    const local = lsSet(pre + t + ':' + (server ? 's' : 'l'), JSON.stringify(snap));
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
  /* pn: this client instance's mark for this account (crypto random, made when the page first pushes for that account, never time based, never shared with another tab or account).
     The server keeps it with the save. "Our own save is the newest on the server" is then one comparison, whatever number of pushes were in flight or lost. A reload, a sign-out
     and a second tab all have another mark, so their unresolved pushes are conflicts, as before. */
  const mintPn = (uid, gen) => { if (!st.sent || st.sent.uid !== uid || st.sent.gen !== gen) { let n = ''; try { const a = new Uint8Array(16); crypto.getRandomValues(a); n = Array.prototype.map.call(a, x => (x < 16 ? '0' : '') + x.toString(16)).join(''); } catch (e) { n = ''; } st.sent = { uid, gen, n: n || null }; } return st.sent.n; };
  const ownPn = (uid, gen, n) => !!(n && st.sent && st.sent.uid === uid && st.sent.gen === gen && st.sent.n === n);
  /* the mark alone is not enough: an OLD client (no nonce code) that pulled this row and saved it back carries our pn forward with its own edit, and that save would read as ours.
     So the newest save on the server must also BE one of the saves this instance sent (its content hash, bookkeeping fields excluded), not just carry our mark. */
  const hashStr = x => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < x.length; i++) { const c = x.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16); };
  const noteSent = (uid, gen, o) => { try { if (!st.sent || st.sent.uid !== uid || st.sent.gen !== gen) return; const L = st.sent.h || (st.sent.h = []); /* the hash AND the base it was sent on: our save is the one that landed at exactly base + 1 */ L.push([hashStr(sig(o)), num(o.base)]); if (L.length > 64) L.shift(); } catch (e) {} };
  const sentSave = (uid, gen, o, sv) => { try { if (!(st.sent && st.sent.uid === uid && st.sent.gen === gen && st.sent.h)) return false; const h = hashStr(sig(o)), v = svOf(sv); return v != null && st.sent.h.some(e => e[0] === h && svOf(e[1]) != null && svOf(e[1]) + 1 === v); } catch (e) { return false; } };   // gen: a sign-out and back in is another sign-in, so another mark
  function reconcile(serverData, serverSv, gen, uid) {   // another device is ahead. gen/uid: the sign-in that saw it, not whichever is current when the queue gets here
    return serial(async () => {
      if (gen !== st.gen || uid !== st.uid) return;   // [save-v3] an earlier sign-in's reply never touches a later one
      if (st.behind) { st.pendConflict = false; return; }   // the server is behind this device: nothing is adopted from it
      if (adoptHeld()) { st.pendConflict = true; return; }   // after the match (or the creator), so what was done there is in the kept copy
      try { if (!(await keepStable('stale', serverSv, gen))) { stop('keep'); return; }
        if (st.behind) { st.pendConflict = false; return; }
        if (adoptHeld()) { st.pendConflict = true; return; }   // a match started while the copy was stored: adopt after it
        adopt(serverData, serverSv, 'conflict', gen); st.pendConflict = false; say('Your other device was ahead', 'This device’s last session is kept for review.'); } catch (e) { if (e !== STALE) throw e; }
    });
  }

  // ---------- saving ----------
  // the window's comparison: the career as the player left it, without the field the hub fills in by itself on opening (the next opponent). Progress the player makes (money, equipment, stat points, the creator) all show.
  /* The window's comparison ignores three things the game fills in by itself when a career is first shown (measured on a real career, test e 2b): the sponsor set (sp, v12), the home (career.home) and the next opponent (career.next).
     Each is ignored ONLY while the baseline (the slot as it was when the account's career came into play) did not have it: a baseline that had it counts any change to it as the player's. Low value, accepted: the player's very first
     route choice, first home purchase or first sponsor change made in a baseline that had none is ignored with the fill-in (money and equipment changes still show in the bank, owned items and the rest of the career). */
  const nonEmpty = v => !!v && (typeof v !== 'object' || Object.keys(v).length > 0);
  const hadNext = o => { const c = o && o.career && typeof o.career === 'object' ? o.career : null; return { next: nonEmpty(c && c.next), home: nonEmpty(c && c.home), sp: nonEmpty(o && o.sp) }; };   // what the baseline had (the name is kept: it is passed through as 'keep')
  const wsig = (o, keep) => { try { const k = keep || {}; let t = o; const c = o && o.career;
    if (c && typeof c === 'object' && ((!k.next && 'next' in c) || (!k.home && 'home' in c))) { const c2 = Object.assign({}, c); if (!k.next) delete c2.next; if (!k.home) delete c2.home; t = Object.assign({}, t, { career: c2 }); }
    if (!k.sp && t && 'sp' in t) { t = Object.assign({}, t); delete t.sp; }
    return sig(t); } catch (e) { return String(Math.random()); } };   /* a key is removed, not blanked: a baseline without it and a save that has it must compare equal */
  const _persist = persist;
<<<<<<< HEAD
  persist = function () { if (settling) { /* what the game itself writes while a career is being handed over */ }
    else if (st.ready && !st.stopped && unchanged()) { /* the hub and other screens store on opening: nothing new, nothing to send */ }
=======
  persist = function () { if (settling) { /* the game's own writes while a save is being adopted */ }
>>>>>>> 3371681797d1d227d3f95d5b4c0b07c6153e4e00
    else if ((st.ready || NET.pullLate || NET.offline || (NET.signedOut && !NET.user && L.who() !== 'guest')) && !st.stopped) { save.unsent = true; st.edits++; }
    /* pull-adopt r2 (?pulladopt=0 off): the window between switchSlot (the account's career is in play) and the sign-in read's verdict. Anything the player changes there (money, equipment, stat points, the creator)
       is unsent progress: the verdict then keeps it first (resume or a kept copy) and never adopts the cloud copy over it. Only a real change counts: the sign-in's own housekeeping writes do not. */
    else if (PA && st.sw && st.sw.gen === st.gen && !st.ready && !st.stopped) { try { if ((st.sw.had || hasCareer(save)) && wsig(save, st.sw.hadNext) !== st.sw.sig0) { save.unsent = true; st.edits++; } } catch (e) {} }   // a blank slot with no career yet has nothing to protect: its housekeeping writes are not progress
    if (!claim()) { if (NET.user) cloudPush(false); return; } const r = _persist.apply(this, arguments), raw = lsGet(TOPS_SAVE_NS.key); if (raw) confirmSlot(raw); return r; };   // NET.pullLate (the auth guard, ?authguard=1): the title opened on the device save while the sign-in read is still out. Changes made then count as unsent, so the read's verdict keeps them (resume or back up) and never adopts the cloud copy over them
  function push() {
    if (st.inflight) { st.again = true; return st.inflight; }
    if (st.behind) return Promise.resolve({ ok: false, err: 'server behind' });   // [save-v2] cloud writes are blocked until the server catches up
    if (!st.ready || st.stopped || st.pendConflict || !NET.user || !NET.sb) return Promise.resolve({ ok: false, err: 'not ready' });
    if (st.pulling) { st.again = true; return Promise.resolve({ ok: false, err: 'pulling' }); }   // a pull is deciding: this save goes right after
    if (NET.user.id !== st.uid) return Promise.resolve({ ok: false, err: 'account changed' });
    st.inflight = (async () => {
      const uid = st.uid, gen = st.gen, mark = st.edits, snap = clone(save); snap.base = num(save.base); snap.owner = uid;   // pn: this push's own mark, kept by the server with the save, so a reply lost after the server took it is recognised later even when the device has changed again
      { const pn = mintPn(uid, gen); if (pn) snap.pn = pn; else delete snap.pn; }   noteSent(uid, gen, snap);   // the server refuses it under any other account
      let r; try { const { data, error } = await agRead(NET.sb.rpc(T.rpc, { p_data: snap })); if (error) throw error; r = data || {}; } catch (e) { return { ok: false, err: 'net' }; }
      if (uid !== st.uid || gen !== st.gen) return { ok: false, err: 'account changed' };   // a reply for an earlier sign-in
      if (st.behind) return { ok: false, err: 'server behind' };   // [save-v3] the state began while this was in flight: its reply changes no base, flag or save
      if (r.err === 'stale' && same(r.data, snap)) r = { ok: true, sv: r.sv, lost: true };   // our own save, its ok lost on the way
      if (r.err === 'stale' && r.data && ownPn(uid, gen, r.data.pn) && !sentSave(uid, gen, r.data, r.sv)) ev('s4_pn_carried', {});   // our mark on a save we did not send (another build carried it): a real conflict, logged without any save contents
      if (r.err === 'stale' && r.data && ownPn(uid, gen, r.data.pn) && sentSave(uid, gen, r.data, r.sv) && svOf(r.sv) != null && svOf(snap.base) != null && svOf(r.sv) > svOf(snap.base)) {   // our own earlier push is the newest save on the server (its ok was lost) and this device has moved on since: that save is the base now, the newer edits go next
        setConf(r.data, r.sv); save.base = num(r.sv); save.sv = num(r.sv); save.unsent = true; st.again = true; writeLocal(); NET.cloudAt = Date.now(); ev('s4_lost_ok', {}); return { ok: true, sv: r.sv, lost: true, ahead: true }; }
      if (r.ok && svOf(r.sv) == null) { ev('s4_save_err', { err: 'bad version' }); return { ok: false, err: 'bad version' }; }   // an ok we can't place: nothing is marked saved
      if (r.ok) { setConf(snap, r.sv); if (snap[F.reset] != null && save[F.reset] === snap[F.reset]) delete save[F.reset]; else if (save[F.reset] != null && snap[F.reset] == null && save[F.reset] === snap.base) save[F.reset] = num(r.sv);   // a reset asked for while this save was in flight now replaces the save that just landed
        save.base = num(r.sv); save.sv = num(r.sv); if (st.edits === mark) { save.unsent = false; st.drift = !same(save, snap); } writeLocal(); NET.cloudAt = Date.now(); if (st.paused) { st.paused = false; say('Season ' + N + ' is back', 'Your progress is saved.'); } return r; }
      if (r.err === 'stale') {
        const rs = svOf(r.sv), b = svOf(snap.base);
        if (rs == null || (b != null && rs <= b)) {   // the server did not move forward of this device: never adopt from it
          try { if (rs != null && rs < b && resetPending()) { if (!rebaseReset({ sv: rs, data: r.data }, gen, 'push')) return { ok: false, err: 'server behind' }; } else enterBehind(rs == null ? 'malformed' : rs < b ? 'older' : 'diverged', rs, gen, 'push'); } catch (e) { if (e === STALE) return { ok: false, err: 'account changed' }; throw e; }
          return { ok: false, err: 'server behind' }; }
        if (onlyHere(r.data)) { try { rebaseReset({ sv: rs, data: r.data }, gen, 'push'); } catch (e) { if (e === STALE) return { ok: false, err: 'account changed' }; throw e; } return { ok: false, err: 'rebased' }; }
        if (resetPending()) {   // [save-v3] a new career is waiting and the server moved on: never adopted over it, never written over; the player decides
          try { enterBehind('unverified', rs, gen, 'push'); } catch (e) { if (e === STALE) return { ok: false, err: 'account changed' }; throw e; }
          return { ok: false, err: 'server behind' }; }
        st.pendConflict = true; reconcile(r.data, r.sv, gen, uid); return r; }   // queued, not awaited: a sign-in or pull waiting on this save can't deadlock it; no saves until it's done
      if (r.err === 'paused' || r.err === 'not open') { if (!st.paused) { st.paused = true; const kept = writeLocal(); say('Season ' + N + ' is paused for a fix', kept ? 'Your progress is safe on this device.' : 'Keep the app open: this phone couldn’t store your progress.'); ev('s4_paused', { kept }); } return r; }
      if (r.err === 'season closed') { if (!st.paused) { st.paused = true; writeLocal(); say('Season ' + N + ' has finished', 'Close the game and open it again for the new season.'); ev('s4_closed', {}); } return r; }
      ev('s4_save_err', { err: r.err }); return r;
    })().finally(() => { st.inflight = null; if (st.again && !st.pulling) { st.again = false; push(); } });
    return st.inflight;
  }
  cloudPush = function (now) { if (!st.ready || !NET.user || st.behind) return; clearTimeout(NET.pushT); if (now) push(); else NET.pushT = setTimeout(() => { if (save.unsent) push(); }, 2500); };   // a clean save has nothing to send: sending it anyway moved the server on and put another phone's match behind it
  async function pushNow() { clearTimeout(NET.pushT); if (st.inflight) { st.again = false; await st.inflight; } return push(); }

  // ---------- coming back to the app ----------
  // coming back: adoption only between matches, only if nothing changed here while the server was read, and no save starts meanwhile [r2-3]
  function pull() {
    return serial(async () => {
      if (!st.ready || !NET.user || st.stopped) return; if (st.inflight) { setTimeout(pull, 300); return; }
      const uid = st.uid, gen = st.gen, base0 = num(save.base), was = sig(save), wasBehind = !!st.behind; st.pulling = true;
      try {
        let data; try { const r = await agRead(NET.sb.from(T.table).select('data,sv').eq('user_id', uid).maybeSingle()); if (r.error) return; data = r.data; } catch (e) { return; }
        if (gen !== st.gen || uid !== st.uid || NET.user.id !== uid) return;
        if (!data) { if (svOf(save.base) != null && hasCareer(save)) enterBehind('missing', null, gen, 'pull'); return; }   // [save-v3] a row this device confirmed is gone: could be a restore or a bad read, never recreated from here
        const v = judge(data, uid);   // [save-v2] older, malformed or diverged: kept as is, writes blocked, nothing adopted
        if (v.behind) { if ((v.kind === 'older' || v.kind === 'diverged') && resetPending()) rebaseReset(data, gen, 'pull'); else enterBehind(v.kind, v.server, gen, 'pull'); return; }
        if (!(num(data.sv) > num(save.base))) { if (save.unsent && !legacyKeep(uid, data, gen, 'pull')) return; if (st.behind) leaveBehind('recovered'); if (save.unsent) pushLater(); return; }   // [save-v3] the proof (judge) is done: one step, no await between it and the writes reopening
        if (data.data && ownPn(uid, gen, data.data.pn) && sentSave(uid, gen, data.data, data.sv)) {   // SEASON 5: the newest save on the server is one this phone sent and its reply was lost (bad signal, then the app comes back). Nobody else is ahead: it is the base now, nothing is replaced, and what was done since goes up
          setConf(data.data, data.sv); save.base = num(data.sv); save.sv = num(data.sv); save.unsent = !same(save, data.data); writeLocal(); NET.cloudAt = Date.now(); ev('s4_lost_ok', { at: 'pull' }); if (st.behind) leaveBehind('recovered'); if (save.unsent) pushLater(); return; }
        if (onlyHere(data.data) && !st.behind) { rebaseReset(data, gen, 'pull'); return; }
        if (adoptHeld()) { st.pendConflict = true; return; }                               // never during a match or on an away screen (the creator...), clean or not
        if (num(save.base) !== base0) return;                                       // a save landed meanwhile: this read is out of date
        const clean = !save.unsent && sig(save) === was;
        if (clean) { if (wasBehind && backupBehind(uid, clone(save)) === 'failed') { ev('s4_behind_adopt_blocked', {}); return; }   // behind before: this career is stored before the server's replaces it
          adopt(data.data, data.sv, 'pull', gen); st.pendConflict = false; if (st.behind) leaveBehind('recovered'); return; }   // (behind with no base at all: nothing to prove, the copy below is kept first)
        if (!(await keepStable('behind', num(data.sv), gen))) { stop('keep'); return; }
        if (st.behind && !wasBehind) return;
        if (adoptHeld()) { st.pendConflict = true; return; }
        adopt(data.data, data.sv, 'conflict', gen); st.pendConflict = false; if (st.behind) leaveBehind('recovered'); say('Your other device was ahead', 'This device’s last session is kept for review.');
      } catch (e) { if (e !== STALE) throw e; }
      finally { st.pulling = false; if (st.again) { st.again = false; pushLater(); } }
    });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  setInterval(() => { try { notice(); if (st.pendConflict && !adoptHeld()) { st.pendConflict = false; pull(); } else if (st.behind && !busy()) pull(); else if (st.paused && !busy()) push(); } catch (e) {} }, 15000);

  // ---------- the rollover ----------
  function askGuest() {   // a brand-new account and a career started signed out: the player chooses
    st.asking = true; return new Promise(res => { st.guestRes = v => { st.guestRes = null; setTimeout(() => { st.asking = false; }, 1500); res(v); }; try { showMsg({ from: 'Jonno', lines: ['You started a career on this phone before you signed in.', 'Keep that one on your account, or start fresh? It stays on this phone either way.'], replies: [['Keep it', 'keep'], ['Start fresh', 'fresh']] }, a => st.guestRes && st.guestRes(a === 'keep')); } catch (e) { st.guestRes && st.guestRes(false); } });
  }
  const mainCircuit = d => { const c = d && (d.slot === 'run' ? d.slots && d.slots.career && d.slots.career.career : d.career); return c && c.circuit && typeof c.circuit === 'object' ? c.circuit : null; };
  const strip = o => { ['cloudUser', 'base', 'unsent', 'sv', 'pn', F.sum, F.reset].forEach(k => delete o[k]); return o; };
  const ownFirst = row => !!(hasCareer(save) && svOf(save.base) == null && save[F.born] && save[F.born].from === 'offline' && row && svOf(row.sv) === 1 && row.data && row.data[F.born] && row.data[F.born].at === save[F.born].at);
  /* last season's slot on this phone, once per account, after this season's save is safe. Progress it never sent goes to the server's late box (a person decides; nothing
     reads it by itself). The slot and its spare copies stay on the phone: they are small, and they are the last copy there is. */
  const lateId = () => { const k = P + 'late_id'; let v = lsGet(k); if (!v) { v = TAB; lsSet(k, v); } return v; };   // this phone, so the server's box keeps its newest and not every one
  let lateP = null; const lastSeason = (uid, gen) => lateP || (lateP = lastOnce(uid, gen).finally(() => { lateP = null; }));   // one run at a time
  // done = the fingerprint of the very career that was dealt with, never a yes for good: an old Season 4 tab can still finish a match after this. Looked at again on every sign-in, and when another tab changes that slot
  async function lastOnce(uid, gen) {
    const k = L.slotOf(uid, N - 1), mark = P + 'late:' + uid;
    for (let i = 0; i < 3; i++) { const raw = lsGet(k); if (raw == null) return; const h = hashOf(raw); if (lsGet(mark) === h) return;
      let d = null; try { d = JSON.parse(raw); } catch (e) { return; }
      if (d && d.unsent && hasCareer(d)) { let r; try { const { data, error } = await agRead(NET.sb.rpc('tops_s' + (N - 1) + '_late_put', { p_data: Object.assign({}, d, { owner: uid, lateId: lateId() }) })); if (error) throw error; r = data || {}; } catch (e) { return; }   // not reached: the next open tries again
        if (gen !== st.gen) return; if (!r.ok) { ev('s4_late_err', { err: r.err }); return; } ev('s4_late', { ok: true }); }   // only a yes ends it: refused or full, the next open asks again
      lsSet(mark, h); }   // round again: the slot may have changed while this one was on its way
  }
  addEventListener('storage', e => { if (st.ready && st.uid && e.key === L.slotOf(st.uid, N - 1) && e.newValue) setTimeout(() => { if (st.ready && st.uid) lastSeason(st.uid, st.gen); }, 1500); });
  async function rollover(uid, gen) {
    const sb = NET.sb, chk = () => { if (gen !== st.gen) throw STALE; };
    // 1
    let row; try { const { data, error } = await agRead(sb.from(T.table).select('data,sv').eq('user_id', uid).maybeSingle()); if (error) throw error; row = data; } catch (e) { chk(); return { ok: false, why: 'read' }; } chk();
    if (adoptHeld(false, true)) return { ok: false, why: 'busy' };   // a late read (guard on) never swaps the save under a match: it asks again in 15 s (pull-adopt: any read, not only a late one, and any away screen)
    if (row) {
      const v = judge(row, uid);   // [save-v2] a server copy older than this device's confirmed save (saved or unsent), malformed, or the same sv with other data
      if (v.behind) {
        if (v.kind === 'malformed' && !hasCareer(save) && !save.unsent) return { ok: false, why: 'bad version' };   // nothing here to protect: read again
        if ((v.kind === 'older' || v.kind === 'diverged') && resetPending()) { return rebaseReset(row, gen, 'signin') ? { ok: true, how: 'rebased' } : { ok: true, how: 'behind' }; }
        enterBehind(v.kind, v.server, gen, 'signin'); return { ok: true, how: 'behind' }; }
      // verified (while behind: lineageOk). The state ends in one step below, when nothing is left to wait for [save-v3]
      if (ownFirst(row)) { save.base = num(row.sv); save.sv = num(row.sv); save.unsent = true; setConf(row.data, row.sv); writeLocal(); st.ready = true; pushLater(); return { ok: true, how: 'resume' }; }   // this phone's own first save landed and its reply was lost: carry on from it
      if (save.unsent && num(save.base) === num(row.sv)) { if (!legacyKeep(uid, row, gen, 'signin')) return { ok: true, how: 'behind' }; if (st.behind) leaveBehind('recovered'); st.ready = true; pushLater(); return { ok: true, how: 'resume' }; }   // this device's unsent progress, on top of the server's save
      if (!st.behind && onlyHere(row.data)) return rebaseReset(row, gen, 'signin') ? { ok: true, how: 'rebased' } : { ok: true, how: 'behind' };
      if (save.unsent || (hasCareer(save) && save.base == null && !same(save, row.data))) {   // progress here the server doesn't have: kept first [r1-1]
        if (!(await keepStable('behind at sign-in', num(row.sv), gen))) return { ok: false, why: 'keep', fatal: true }; }
      if (adoptHeld(false, true)) return { ok: false, why: 'busy' };   // the awaits above (keep copy, guest question) took time: a player who moved to the creator, a lobby or a match meanwhile is never swapped; the retry adopts at the title
      adopt(row.data, row.sv, 'signin', gen); return { ok: true, how: 'adopt' }; }
    // [save-v3] no row but a career this device confirmed: not recreated (a restore, a deletion or a bad read). Local kept, writes blocked, the player decides.
    if (svOf(save.base) != null && hasCareer(save)) { enterBehind('missing', null, gen, 'signin'); return { ok: true, how: 'behind' }; }
    // 2
    let mine; try { const { data, error } = await agRead(sb.rpc(T.mine)); if (error) throw error; mine = data || {}; } catch (e) { chk(); return { ok: false, why: 'archive' }; } chk();
    if (mine.status !== 'found' && mine.status !== 'none') return { ok: false, why: 'archive ' + mine.status };
    // a career this account started here before the server answered, and the server has none: it is the account's career. A copy is kept first, as for any local career.
    const own = hasCareer(save) && svOf(save.base) == null && !!mainCircuit(save);
    if (save.unsent || hasCareer(save)) { if (!(await keepStable('local only at sign-in', null, gen))) return { ok: false, why: 'keep', fatal: true }; }   // a local career with no server copy: kept, never lost
    const n0 = hadNext(save), had0 = hasCareer(save); let s0 = wsig(save, n0);   // what was kept above; the awaits below (the guest question, the init call) are a gap in which the player can still change things
    // 3
    const pk = P + 'pending:' + uid; let seed = null; try { seed = JSON.parse(lsGet(pk) || 'null'); } catch (e) {}
    if (own) {   // always from the career as it is now (a seed kept from a failed try would be behind the player)
      if (!save[F.born] || save[F.born].from !== 'offline') save[F.born] = { at: new Date().toISOString(), from: 'offline', v: 1 }; save[F.schema] = 1; if (mine.identity && mine.identity.lb) save.lb = mine.identity.lb;   /* the player's own board id, also when the title made a new one while the server was silent: two ids would be two people on the board */ writeLocal(); s0 = wsig(save, n0); seed = strip(clone(save)); }   // s0 again: the birth stamp just set is this code's, not the player's
    else if (seed && seed[F.born] && seed[F.born].from === 'guest') {   // kept from a try that failed: the guest career as it is now, still the one the player chose
      try { const g2 = JSON.parse(lsGet(L.slotOf('guest')) || 'null'); if (hasCareer(g2)) { seed = strip(Object.assign(clone(g2), { [F.schema]: 1, [F.born]: seed[F.born] })); if (!lsSet(pk, JSON.stringify(seed))) return { ok: false, why: 'storage' }; } } catch (e) {} }
    else if (!seed || !seed[F.born]) {
      let g = null; try { g = JSON.parse(lsGet(L.slotOf('guest')) || 'null'); } catch (e) {}
      if (hasCareer(g) && await askGuest()) { chk(); try { const g2 = JSON.parse(lsGet(L.slotOf('guest')) || 'null'); if (hasCareer(g2)) g = g2; } catch (e) {} st.seededGuest = uid;   /* read again after the question: another tab may have played on */ seed = strip(Object.assign(clone(g), { [F.schema]: 1, [F.born]: { at: new Date().toISOString(), from: 'guest', v: 1 } })); }
      else { chk(); seed = seedFrom(mine.identity || { name: save.name, look: save.look, vlook: save.vlook }, mine.status === 'found' ? 'archive' : 'none', null); }
      if (!lsSet(pk, JSON.stringify(seed))) return { ok: false, why: 'storage' };
    }
    // 4
    if (NET.user.id !== uid) throw STALE;
    let r; try { const { data, error } = await agRead(sb.rpc(T.init, { p_seed: Object.assign({}, seed, { owner: uid }) })); if (error) throw error; r = data || {}; } catch (e) { chk(); return { ok: false, why: 'init' }; } chk();
    if (!r.ok) { ev('s4_init_fail', { err: r.err, why: r.why }); return { ok: false, why: r.err + (r.why ? ': ' + r.why : '') }; }
    if (svOf(r.sv) == null) return { ok: false, why: 'bad version' };
    if (own && r.created && r.data && r.data[F.born] && save[F.born] && r.data[F.born].at === save[F.born].at) {   // the career in play is what was just saved, plus anything done since: it stays, and the rest goes up as a normal save
      save[F.born] = r.data[F.born]; if (r.data[F.sum]) save[F.sum] = r.data[F.sum]; setConf(r.data, r.sv); save.base = num(r.sv); save.sv = num(r.sv); save.unsent = true; writeLocal(); lsDel(pk); ev('s4_init', { from: 'offline', created: true }); st.ready = true; pushLater(); return { ok: true, how: 'created' }; }
    if (PA && (had0 || hasCareer(save)) && wsig(save, n0) !== s0) { if (!(await keepStable('changed during sign-in', null, gen))) return { ok: false, why: 'keep', fatal: true }; chk(); }   // pull-adopt r4: progress made while the guest question and the init call were out is kept first (keepStable returns only on a stable copy; nothing awaits between it and the adopt below)
    if (adoptHeld(false, true)) return { ok: false, why: 'busy' };   // same: the row is made, the seed is kept (pending), the retry adopts it at the title
    adopt(r.data, r.sv, 'init', gen); lsDel(pk); ev('s4_init', { from: seed[F.born].from, created: !!r.created }); return { ok: true, how: r.created ? 'created' : 'adopt' };
  }
  function showFail(why) { st.why = why; if ((NET.pullLate || why === 'busy') && why !== 'keep' && why !== 'switch') return;   /* 'busy' (an adoption held for a match or an away screen) never throws the player to the login */   /* a storage failure (keep/switch) is told even when the title is already open on the device save */ /* late read (guard on): the title is open on the device save with the banner; never throw the player to the login */ try { showLogin(); const s = document.getElementById('loginStatus'); if (s) s.textContent = why === 'keep' || why === 'switch' ? 'Couldn’t keep this phone’s progress safely, so nothing was changed. Free some space or check your connection.' : /^(paused|not open)/.test(why || '') ? 'Season ' + N + ' is paused for a short fix. Your career is safe and nothing is lost. It opens here by itself.' : 'Can’t load your Season ' + N + ' save. Check your connection; trying again…'; } catch (e) {} }
  // [r1-2] switch the local slot to an account (or guest): the current career is written to its own slot first
  function switchSlot(who) {
    if (L.who() === who) return true;
    if (!writeLocal() && save.unsent) return false;
    if (!L.setWho(who)) return false; seeSlot(); save = repair(readSlot()) || blank(); return true;
  }
  netSignedIn = function (user, g) {
    NET.signedOut = 0; const gen = ++st.gen; st.behind = null; st.rep = null; notice(); if (st.guestRes) st.guestRes(false); st.ready = false; clearTimeout(st.retryT); clearTimeout(NET.pushT);   // anything still running for the old account is out of date now [r2-2]
    return serial(async () => {
      const bootStale = () => g != null && NET.bootGen !== g; if (bootStale() || gen !== st.gen) return;
      if (st.inflight) { try { await st.inflight; } catch (e) {} }
      if (gen !== st.gen) return;
      if (L.who() !== user.id && (PA ? adoptHeld() : (NET.pullLate && lateAway()))) { st.why = 'busy'; if (st.told !== user.id) { st.told = user.id; say('Your account is waiting', 'It opens when you finish here.'); } st.retryT = setTimeout(() => { if (gen === st.gen) netSignedIn(user); }, 5000); return; }   // a late sign-in never swaps the save slot under a player who is in the creator, a lobby or a match: it waits for the title
      if (!switchSlot(user.id)) { showFail('switch'); ev('s4_switch_blocked', {}); return; }
      st.uid = user.id; NET.user = user; st.sw = { gen, sig0: wsig(save, hadNext(save)), hadNext: hadNext(save), had: hasCareer(save) }; st.behind = loadBehind(user.id); notice(); st.stopped = false; st.paused = false; st.pendConflict = false;
      try { const el = document.getElementById('login'); if (el) el.hidden = true; } catch (e) {}
      let r; try { r = await rollover(user.id, gen); } catch (e) { if (e === STALE) return; throw e; }
      if (gen !== st.gen || bootStale()) return;
      if (r.ok && r.how !== 'behind' && r.how !== 'rebased' && st.behind) { leaveBehind('recovered'); if (save.unsent) pushLater(); }   // every check passed: the state ends here, in the same step that sets ready
      if (!r.ok) { showFail(r.why); if (!r.fatal) st.retryT = setTimeout(() => { if (NET.user && NET.user.id === user.id && gen === st.gen) netSignedIn(user); }, 15000); return; }
      const wasLate = !!NET.pullLate;   // captured first: agOnline clears it, and the screen guard below needs the late state
      st.ready = true; st.why = null; if (wasLate && typeof agOnline === 'function') { try { agOnline(); } catch (e) {} }   // a late read that this retry finished: clear the offline note now (the guard's own wait exits when a newer sign-in bumps the generation)
      save.cloudUser = { id: user.id, name: (typeof netUserName === 'function' ? netUserName() : null) }; writeLocal();
      if (!(wasLate && NET.playerOn && NET.playerOn())) showTitle(); notice(); setTimeout(() => { if (gen === st.gen && st.ready) sendTabs(user.id, gen).then(() => lastSeason(user.id, gen)); }, 4000);   // a late read does not move a player who is already in the hub or a match
      /* fast guest start: a career played as a guest stays in its own slot when the account already has one. The player is told once, so it never looks lost */
      try { let g = null; try { g = JSON.parse(lsGet(L.slotOf('guest')) || 'null'); } catch (e) {} const gk = P + 'guestnote:' + user.id;
        if (hasCareer(g) && st.seededGuest !== user.id && !lsGet(gk)) { window.__s4NotePending = gen;   /* one overlay at a time: the 'New look' card (rb/s3.js) waits while this is pending or up, and this waits while that card is up */
          let tries = 0; const go = () => { if (gen !== st.gen) { if (window.__s4NotePending === gen) window.__s4NotePending = 0; return; }   /* 25 Dec: signed out (or in as someone else) before the note opened: it is not true any more, and it held the next sign-in until it was closed. It is not marked as seen, so the account still gets it next time */
            if (document.getElementById('s3V3New') && ++tries < 150) return setTimeout(go, 400); lsSet(gk, '1'); window.__s4NotePending = 0; try { showMsg({ from: 'Your guest career is safe', lines: ['Your account career is now active.', 'Your guest career is still saved on this device.', 'Sign out to return to it.'], replies: [['Continue', 'ok']] }, () => { try { showTitle(); } catch (e) {} });   /* the note is a full screen: Continue has to leave it */ } catch (e) { say('Your guest career is safe', 'Sign out to return to it.'); } ev('s4_guest_kept_note', {}); }; setTimeout(go, 900); } } catch (e) {}
    });
  };
  // signing out: back to the guest slot (the account's career stays in its own)
  const _nso = typeof netSignOut === 'function' ? netSignOut : null;
  if (_nso) netSignOut = async function () {
    const gen = ++st.gen, wasReady = st.ready, wasBehind = st.behind, wasPend = st.pendConflict, wasSw = st.sw, wasUser = NET.user, sigAt = PA ? wsig(save, hadNext(save)) : null, hadN = hadNext(save); st.behind = null; st.pendConflict = false; clearTimeout(st.retryT); notice(); if (st.guestRes) st.guestRes(false); st.ready = false; clearTimeout(NET.pushT);
    const ok = await serial(async () => { if (st.inflight) { try { await st.inflight; } catch (e) {} } if (gen !== st.gen) return false;
      if (PA && sigAt !== null && (wasReady || hasCareer(save)) && wsig(save, hadN) !== sigAt) { save.unsent = true; st.edits++; ev('s4_signout_gap_edit', {}); }   // changed in the gap before this call ran: unsent, so a failing write blocks the switch (switchSlot) and the next sign-in keeps it
      if (!switchSlot('guest')) { st.why = 'signout'; return false; } st.uid = null; return true; });
    if (!ok) { if (gen === st.gen) { st.ready = wasReady; st.behind = wasBehind; st.pendConflict = wasPend; notice();
      /* still signed in: the sign-in this call superseded (its read, or its held retry) is run again under the new generation, and the window's baseline follows the generation, so edits made meanwhile stay marked */
      /* edits made in the gap (this call's await, before it was known to fail) were not marked: st.ready and the window's generation had both changed. They are now, before anything re-baselines */
      if (PA && sigAt !== null && (wasReady || hasCareer(save)) && !save.unsent && wsig(save, hadN) !== sigAt) { save.unsent = true; st.edits++; writeLocal(); }
      if (PA && wasSw) st.sw = Object.assign({}, wasSw, { gen });
      if (PA && !wasReady && wasUser && NET.user && NET.user.id === wasUser.id) { clearTimeout(st.retryT); st.retryT = setTimeout(() => { if (NET.user && NET.user.id === wasUser.id && gen === st.gen && !st.ready) netSignedIn(wasUser); }, 5000); } } say('Not signed out', 'This phone couldn’t keep your progress, so you’re still signed in. Free some space and try again.'); ev('s4_signout_blocked', {}); return; }
    return _nso.apply(this, arguments); };

  // an explicit career reset (the title's "Start a new career"): the next save tells the server it's deliberate (sql: reset4 = the base)
  if (typeof newCareer === 'function') { const _nc = newCareer; newCareer = function () {
    const was = st.behind, uid = st.uid;
    // [save-v3] a new career while the server is behind replaces this one: it is stored first, and if it can't be, nothing happens
    if (was && uid) { if (backupBehind(uid, clone(save)) === 'failed') { say('Cloud save on hold', 'This phone couldn’t store a backup of your career, so it wasn’t replaced. Free some space and try again.'); ev('s4_behind_reset_blocked', { where: 'newCareer' }); return; } }
    const r = _nc.apply(this, arguments);
    try { save[F.reset] = num(save.base); writeLocal(); } catch (e) {}   // the game's own newCareer stored the save before this stamp existed: store it again, or a reload loses the reset
    // while behind the base is NOT rebased from the old read (the server may have moved since): a fresh read decides, the new career waits, writes stay blocked
    if (was && uid === st.uid) setTimeout(() => { try { pull(); } catch (e) {} }, 0);
    return r; }; }

  // ---------- the way out [save-v3]: keep this phone's career as the cloud save ----------
  // fetch the server row now, store BOTH copies here (a copy that can't be stored stops everything), then one compare-and-set write on the sv just read.
  // A conflict, a refusal or a lost connection leaves the state as it was. A missing row is made again from this phone's career, only because the player asked.
  function keepLocal() {
    const gen0 = st.gen, uid0 = st.uid;
    return serial(async () => {
      if (!st.behind || gen0 !== st.gen || uid0 !== st.uid || !NET.user || NET.user.id !== uid0 || !NET.sb) return { ok: false, why: 'not behind' };
      if (busy()) { say('After your match', 'Finish the match, then keep your local career.'); return { ok: false, why: 'busy' }; }
      const gen = st.gen, uid = uid0, chk = () => { if (gen !== st.gen || uid !== st.uid || !NET.user || NET.user.id !== uid) throw STALE; };
      try {
        if (st.inflight) { try { await st.inflight; } catch (e) {} chk(); }
        let row; { const r = await agRead(NET.sb.from(T.table).select('data,sv').eq('user_id', uid).maybeSingle()); if (r.error) throw r.error; row = r.data; } chk();
        const snap = clone(save), mark = st.edits, b1 = backupBehind(uid, snap), b2 = row && row.data ? backupBehind(uid, clone(row.data)) : 'dup';
        if (b1 === 'failed' || b2 === 'failed') { ev('s4_keep_local', { ok: false, why: 'backup', b1, b2 }); say('Nothing was replaced', 'This phone couldn’t store a backup first. Free some space and try again.'); return { ok: false, why: 'backup' }; }
        if (!row) {   // the row is gone and the player asked for this career to be the cloud save: it is made again from here, through the same door a first career uses. Somebody else's row in the meantime is never written over
          if (!hasCareer(save) || !mainCircuit(save)) { ev('s4_keep_local', { ok: false, why: 'missing' }); say('Cloud save still missing', 'There is no career on this phone to put back.'); return { ok: false, why: 'missing' }; }
          const seed = strip(clone(snap)); seed[F.schema] = 1; seed[F.born] = { at: new Date().toISOString(), from: 'offline', v: 1 };
          const { data, error } = await agRead(NET.sb.rpc(T.init, { p_seed: Object.assign({}, seed, { owner: uid }) })); if (error) throw error; chk(); const r = data || {};
          if (r.ok && svOf(r.sv) != null && r.created) { save[F.born] = r.data[F.born]; if (r.data[F.sum]) save[F.sum] = r.data[F.sum]; delete save[F.reset]; setConf(r.data, r.sv); save.base = num(r.sv); save.sv = num(r.sv); save.unsent = st.edits !== mark; writeLocal(); NET.cloudAt = Date.now(); st.ready = true;
            leaveBehind('put back'); ev('s4_keep_local', { ok: true, put: true }); say('Career kept', 'This phone’s career is your cloud save again.'); if (save.unsent) pushLater(); return { ok: true, sv: num(r.sv) }; }
          if (r.ok) { enterBehind('unverified', svOf(r.sv), gen, 'keep'); say('Cloud save changed again', 'Nothing was replaced. Tap again to retry.'); return { ok: false, why: 'stale' }; }
          ev('s4_keep_local', { ok: false, why: r.err || 'refused' }); say('Nothing was replaced', 'Your career is kept on this phone. The cloud didn’t take it (' + (r.err || 'unknown') + ').'); return { ok: false, why: r.err || 'refused' }; }
        const rsv = svOf(row.sv); if (rsv == null) { ev('s4_keep_local', { ok: false, why: 'bad version' }); say('Nothing was replaced', 'The cloud save reads oddly. Try again later.'); return { ok: false, why: 'bad version' }; }
        const put = Object.assign({}, snap, { base: rsv, owner: uid }); if (snap[F.reset] != null) put[F.reset] = rsv; else delete put[F.reset];
        const { data, error } = await agRead(NET.sb.rpc(T.rpc, { p_data: put })); if (error) throw error; chk(); const r = data || {};
        if (r.ok && svOf(r.sv) != null) {
          setConf(put, r.sv); if (save[F.reset] != null && snap[F.reset] != null) delete save[F.reset];
          save.base = num(r.sv); save.sv = num(r.sv); if (st.edits === mark) save.unsent = false; writeLocal(); NET.cloudAt = Date.now();
          leaveBehind('keep local'); ev('s4_keep_local', { ok: true, sv: num(r.sv) }); say('Career kept', 'This phone’s career is now your cloud save.'); if (save.unsent) pushLater(); return { ok: true, sv: num(r.sv) }; }
        if (r.err === 'stale') { enterBehind('unverified', svOf(r.sv), gen, 'keep'); say('Cloud save changed again', 'Nothing was replaced. Tap again to retry.'); return { ok: false, why: 'stale' }; }
        ev('s4_keep_local', { ok: false, why: r.err || 'refused' }); say('Nothing was replaced', 'The cloud refused the save (' + (r.err || 'unknown') + ').'); return { ok: false, why: r.err || 'refused' };
      } catch (e) { if (e === STALE) return { ok: false, why: 'account changed' }; ev('s4_keep_local', { ok: false, why: 'net' }); say('Nothing was replaced', 'Couldn’t reach the cloud. Try again.'); return { ok: false, why: 'net' }; }
    });
  }

  // the other way out, only ever asked for behind a confirm: this phone's career is stored (and read back from storage) first, then the cloud row replaces it.
  // Needs a row that exists and reads as a version; with no row there is nothing to use.
  function useCloud() {
    const gen0 = st.gen, uid0 = st.uid;
    return serial(async () => {
      if (!st.behind || gen0 !== st.gen || uid0 !== st.uid || !NET.user || NET.user.id !== uid0 || !NET.sb) return { ok: false, why: 'not behind' };
      if (adoptHeld(true)) { if (busy()) say('After your match', 'Finish the match first.'); else say('Not now', 'Finish what you are doing on this screen first, then try again.'); return { ok: false, why: 'busy' }; }
      const gen = st.gen, uid = uid0, chk = () => { if (gen !== st.gen || uid !== st.uid || !NET.user || NET.user.id !== uid) throw STALE; };
      try {
        if (st.inflight) { try { await st.inflight; } catch (e) {} chk(); }
        let row; { const r = await agRead(NET.sb.from(T.table).select('data,sv').eq('user_id', uid).maybeSingle()); if (r.error) throw r.error; row = r.data; } chk();
        if (!row || !row.data || svOf(row.sv) == null) { ev('s4_use_cloud', { ok: false, why: 'no usable row' }); say('Nothing was replaced', 'There is no readable cloud copy to use.'); return { ok: false, why: 'no row' }; }
        const snap = clone(save), c0 = sig(JSON.parse(JSON.stringify(snap))), b1 = backupBehind(uid, snap), b2 = backupBehind(uid, clone(row.data));
        const held = lsKeys(bkPre(uid)).some(k => { try { return sig(JSON.parse(lsGet(k))) === c0; } catch (e) { return false; } });   // read back: a backup that is not in storage is no backup
        if (b1 === 'failed' || b2 === 'failed' || !held) { ev('s4_use_cloud', { ok: false, why: 'backup' }); say('Nothing was replaced', 'This phone couldn’t store a backup first. Free some space and try again.'); return { ok: false, why: 'backup' }; }
        if (sig(save) !== c0) { say('Nothing was replaced', 'Your career changed while saving the backup. Try again.'); return { ok: false, why: 'changed' }; }
        if (adoptHeld(true)) { say('Nothing was replaced', 'Finish what you are doing first, then try again.'); return { ok: false, why: 'busy' }; }   // the awaits above took time: same rule, checked in the step that adopts
        adopt(row.data, row.sv, 'use cloud', gen); leaveBehind('use cloud'); ev('s4_use_cloud', { ok: true, sv: svOf(row.sv) }); say('Cloud copy in use', 'This phone’s career is kept in your backups.'); return { ok: true, sv: svOf(row.sv) };
      } catch (e) { if (e === STALE) return { ok: false, why: 'account changed' }; ev('s4_use_cloud', { ok: false, why: 'net' }); say('Nothing was replaced', 'Couldn’t reach the cloud. Try again.'); return { ok: false, why: 'net' }; }
    });
  }

  seeSlot();
  // ---------- this device at load: repair a stampless career, start a local one only in an empty slot [r1-4] ----------
  if (!save[F.born]) {
    if (hasCareer(save)) { repair(save); writeLocal(); }
    else if (L.who() === 'guest') {
      let d = null; try { d = JSON.parse(lsGet(L.slotOf('guest', N - 1)) || 'null'); } catch (e) {}
      const s = seedFrom(d ? { name: d.name, look: d.look, vlook: d.vlook, lb: d.lb } : { name: save.name, look: save.look }, 'local', d ? localSummary(d) : null);
      save = Object.assign(s, { authSeen: save.authSeen, cloudUser: null }); writeLocal();
    }
  }

  window.TOPS_S4SAVE = { safe, quiet, active: () => st.ready, gen: () => st.gen, ready: () => !!(st.ready && NET.user && st.uid === NET.user.id), state: () => ({ ready: st.ready, uid: st.uid, who: L.who(), base: num(save.base), unsent: !!save.unsent, paused: st.paused, stopped: st.stopped, pendConflict: st.pendConflict, behind: st.behind ? { kind: st.behind.kind, server: st.behind.server, base: st.behind.base } : null, why: st.why, inflight: !!st.inflight }),
    /* SIGNED_OUT from the sign-in library (token revoked, refresh failed, another tab): back to the guest slot, the account career first written to its own slot (switchSlot). 'wait' while the player is in a match or another away screen (the caller retries at the title or login); 'failed' shows the storage message and changes nothing. Called by game4.js's SIGNED_OUT listener after invalidate(); ?authguard=0 never calls it. */
    guestSwitch: () => { try { if (L.who() === 'guest') return 'noop'; if (NET.playerOn && NET.playerOn()) return 'wait'; const was = save.unsent; if (hasCareer(save)) save.unsent = true; /* the account career is left in its own slot as unsent: the next sign-in keeps it (resume or back up) and never adopts an older cloud copy over it */ if (!switchSlot('guest')) { save.unsent = was; st.why = 'signout'; showFail('switch'); ev('s4_signedout_switch_blocked', {}); return 'failed'; } st.behind = null; st.uid = null; st.ready = false; st.pendConflict = false; st.sw = null; clearTimeout(st.retryT); NET.signedOut = 0; notice(); ev('s4_signedout_guest', {}); return 'done'; } catch (e) { return 'failed'; } },
    invalidate: () => { ++st.gen; st.ready = false; st.pendConflict = false; st.sw = null; clearTimeout(st.retryT); clearTimeout(NET.pushT); },   /* an outside sign-out (token revoked, another tab) supersedes a sign-in still in flight */
    pushNow, pull, keepLocal, useCloud, _svOf: svOf, _enterBehind: (kind, server) => enterBehind(kind, server, st.gen, 'test'), notice: () => { notice(); return !!(pill && !pill.hidden); }, _bk: snap => backupBehind(st.uid, snap), _lastSeason: () => lastSeason(st.uid, st.gen), _keepOnce: (snap, why, sv) => keepOnce(snap, why, sv), _hash: o => hashOf(sig(o)), _localSummary: localSummary, _same: (x, y) => sig(x) === sig(y),
    conflicts: () => lsKeys(P + 'conflict:' + st.uid + ':'), behindBackups: () => lsKeys(bkPre(st.uid)),
    guestCareer: () => { try { const g = JSON.parse(lsGet(L.slotOf('guest')) || 'null'); return hasCareer(g) ? g : null; } catch (e) { return null; } } };
})();
