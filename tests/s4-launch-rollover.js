// S4 launch, the client (tc/launch.js + tc/rollover.js + the game4 launch edit) end to end against the REAL migrations on a LOCAL Postgres:
// the page's Supabase client is replaced by one that runs every call through Postgres as that player (role authenticated + JWT sub), so
// the rollover, saves, conflicts and pause meet the real functions and RLS. Needs a build with the game4 edit: TOPS_GAME4_LAUNCH=1 node build.js
//   0 launch off (no ?s4launch): nothing changes (TOPS_LAUNCH null, the Season 3 slot)
//   1 launch on, an old tester key tops_s4='0': Season 4 anyway, one decision for rules + slot; signed out = a local career from this device's
//     Season 3 save
//   2 sign-in: the server summary (not the device's older copy), the archive identity, a fresh career, base 1; the Season 3 device save
//     byte-identical; the First Night card and the Hall of Fame read the archive summary
//   3 saves: compare-and-set, server sv; one save in flight (three quick saves -> the last state on the server)
//   4 another device ahead: this session kept (server + local) before the server save is adopted; during a match it waits for the end
//   5 the pause: saving stops, progress kept, goes up on reopening; the between-match push (v16) goes through the layer
//   6 a reload resumes the same save; a server save without born4 is adopted, never reset
//   7 failures: tops_s3_mine or tops_init4 failing creates nothing and retries; a lost init reply re-sends the same seed (one save)
//   8 two tabs of one account signing in at once: one save; switching accounts moves unsent progress aside
//   9 ?s4=0: the Season 3 archive slot (seeded from the device's Season 3 save), no server writes
// usage: TOPS_PG=postgres://postgres@%2Ftmp:54329/postgres node tests/s4-launch-rollover.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
let pg; try { pg = require('pg'); } catch (e) { try { pg = require(path.join(process.env.PG_MODULE || '/home/claude/pgtest/node_modules', 'pg')); } catch (e2) { console.log('SKIP: the pg package is not installed'); process.exit(0); } }
const ADMIN = process.env.TOPS_PG || 'postgres://postgres@%2Ftmp:54329/postgres';
const f = []; const out = {}; const ok = (c, m, d) => { if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 600) : '')); };
const U = { u1: '11111111-1111-4111-8111-111111111111', u2: '22222222-2222-4222-8222-222222222222', u3: '33333333-3333-4333-8333-333333333333', u4: '44444444-4444-4444-8444-444444444444' };
const LB1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sqlf = n => fs.readFileSync(path.join(dir, 'sql/s4', n), 'utf8');
(async () => {
  if (!fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes("TOPS_LAUNCH?TOPS_LAUNCH.ns:")) { console.log('FAIL: build with TOPS_GAME4_LAUNCH=1 node build.js first'); process.exit(1); }
  let admin; try { admin = new pg.Client({ connectionString: ADMIN }); await admin.connect(); } catch (e) { console.log('SKIP: no local Postgres (' + e.message + ')'); process.exit(0); }
  if (/supabase\.co/.test(ADMIN)) { console.log('FAIL: refusing to run against Supabase'); process.exit(1); }
  const db = 'tops_s4_roll_' + process.pid; await admin.query(`create database ${db}`); const url = ADMIN.replace(/\/[^/?]*(\?|$)/, `/${db}$1`);
  const own = new pg.Client({ connectionString: url }); await own.connect();
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  // every page call, as that player, on its own connection
  const asCall = async (uid, kind, name, a) => { const c = new pg.Client({ connectionString: url }); await c.connect();
    try { await c.query('set role authenticated'); await c.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
      if (kind === 'rpc') { const names = Object.keys(a || {}); const r = await c.query(`select public.${name}(${names.map((k, i) => `${k} => $${i + 1}`).join(',')}) as r`, names.map(k => typeof a[k] === 'object' && a[k] !== null ? JSON.stringify(a[k]) : a[k])); return { data: r.rows[0].r, error: null }; }
      if (kind === 'sel') { const r = await c.query(`select data, sv from public.${name} where user_id = $1`, [a.v]); return { data: r.rows[0] ? { data: r.rows[0].data, sv: +r.rows[0].sv } : null, error: null }; }
    } catch (e) { return { data: null, error: { message: e.message } }; } finally { await c.end(); } };
  const pages = [];
  const open = async (qs, l3) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @' + String(e.stack || '').split('\n').slice(1, 3).join(' ').slice(0, 200))); p._errs = errs;
    await p.exposeFunction('__pg', asCall); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.addInitScript(l3 => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s4', '0'); if (l3 && !localStorage.getItem('doubleout_s3')) localStorage.setItem('doubleout_s3', l3); } catch (e) {} }, l3 || null);
    await p.goto('file://' + path.join(dir, 'index.html') + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await p.waitForTimeout(600); pages.push(ctx); return p; };
  // the page's Supabase client -> Postgres as NET.user (failures injectable: window.__fail[name] = n)
  const fake = p => p.evaluate(() => { window.__fail = {}; window.__calls = [];
    const call = (kind, name, a) => { window.__calls.push(name); if (window.__fail[name] > 0) { window.__fail[name]--; return Promise.reject(new Error('net down')); } return window.__pg(NET.user && NET.user.id, kind, name, a); };
    NET.sb = { rpc: (n, a) => call('rpc', n, a), from: t => ({ select: () => ({ eq: (c, v) => ({ maybeSingle: () => call('sel', t, { v }) }) }) }), auth: { getSession: async () => ({ data: {} }), signOut: async () => {} } }; });
  const signIn = (p, uid) => p.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: { full_name: 'Test' } }); for (let i = 0; i < 40 && !(window.TOPS_S4SAVE && TOPS_S4SAVE.active()); i++) await new Promise(r => setTimeout(r, 100)); return TOPS_S4SAVE.state(); }, uid);
  const dbRow = async uid => (await own.query(`select sv, data from public.tops_saves_s4 where user_id = $1`, [uid])).rows[0];
  const otherDevice = async (uid, change) => { const r = await dbRow(uid); const d = Object.assign({}, r.data, change, { base: +r.sv }); return asCall(uid, 'rpc', 'tops_save4_put', { p_data: d }); };
  const settle = p => p.evaluate(async () => { for (let i = 0; i < 50; i++) { const s = TOPS_S4SAVE.state(); if (!s.inflight && !s.unsent) break; await new Promise(r => setTimeout(r, 100)); } await new Promise(r => setTimeout(r, 200)); return TOPS_S4SAVE.state(); });
  try {
    await own.query(sqlf('test/00_supabase_scaffold.sql')); await own.query(sqlf('test/01_s3_as_live.sql'));
    for (const [k, id] of Object.entries(U)) await own.query(`insert into auth.users (id, email) values ($1, $2)`, [id, k + '@test']);
    const save1 = { sv: 41, season: 1, composure: 0, name: 'Hayden', look: { hair: 'frost', skin: 'k3' }, lb: { id: LB1, token: 'tok1tok1tok1tok1tok1' }, career: { t180: 37, best: { leg: 15 }, circuit: { level: 6,
      history: [{ id: 'dpnz_akl', fin: 'W' }, { id: 'worlds', fin: 'F' }, { id: 'pl_night', fin: 'W' }], titles: [{ ev: 'dpnz_akl', finish: 'W', season: 3 }, { ev: 'akl_open', finish: 'W', season: 3 }, { ev: 'pl_night', finish: 'W', season: 3 }] } } };
    const save4 = { sv: 5, season: 1, composure: 0, name: 'Phil', look: { hair: 'bald' }, career: { circuit: { level: 1, history: [{ id: 'pub_night', fin: 'W' }], titles: [{ ev: 'pub_night', finish: 'W', season: 3 }] } } };
    await own.query(`insert into public.tops_saves_s3 (user_id, data) values ($1, $2), ($3, $4)`, [U.u1, save1, U.u4, save4]);
    await own.query(sqlf('B_s4_namespace.sql')); await own.query(sqlf('A_close_s3.sql')); await own.query(`select public.tops_season_set('S4_ACTIVE', 'test')`);
    // this device's Season 3 save is OLDER than the archive (fewer titles) and the device has an old tester key '0'
    const local3 = Object.assign({}, save1, { sv: 30, career: { t180: 10, best: { leg: 20 }, circuit: { level: 5, history: [{ id: 'dpnz_akl', fin: 'W' }], titles: [{ ev: 'dpnz_akl', finish: 'W', season: 3 }] } } });
    const L3 = JSON.stringify(local3);

    // ---------- 0 launch off ----------
    { const p = await open('', L3); out.off = await p.evaluate(() => ({ L: window.TOPS_LAUNCH, key: TOPS_SAVE_NS.key, s4: !!window.TOPS_S4FLAG, save4: !!window.TOPS_S4SAVE }));
      ok(out.off.L === null && out.off.key === 'doubleout_s3' && !out.off.s4 && !out.off.save4, '0 launch off: nothing changes', out.off); }

    // ---------- 1 + 2 ----------
    const p = await open('?s4launch=1', L3);
    const d3before = await p.evaluate(() => localStorage.getItem('doubleout_s3'));
    out.one = await p.evaluate(() => ({ L: TOPS_LAUNCH, ns: TOPS_SAVE_NS.key, s3: TOPS_S3FLAG, s4: TOPS_S4FLAG, mods: { formats: !!window.TOPS_FORMATS, home: !!window.TOPS_HOME, living: !!(window.TOPS_LIVING && !TOPS_LIVING.off), town: !!window.TOPS_TOWN, hub: !!document.querySelector('[class*="s4h"],#s4hub,.s4hub') || null }, born: save.born4, frozen: Object.isFrozen(TOPS_LAUNCH) }));
    ok(out.one.L && out.one.L.s4 && out.one.ns === 'doubleout_s4' && out.one.s3 === true && out.one.s4 === true && out.one.frozen, '1 launch on with an old tops_s4=0: Season 4 rules + the Season 4 slot, one frozen decision', out.one);
    ok(out.one.mods.formats && out.one.mods.home && out.one.mods.living, '1 the Season 4 modules are on', out.one.mods);
    ok(out.one.born && out.one.born.from === 'local', '1 signed out: a local Season 4 career from this device', out.one.born);
    await fake(p); const st1 = await signIn(p, U.u1); const r1 = await dbRow(U.u1);
    out.two = await p.evaluate(() => ({ born: save.born4, s3sum: save.s3sum, name: save.name, look: save.look, lb: save.lb, career: save.career, base: save.base, sum: TOPS_LIVING.summary(), first: TOPS_LIVING.first(), d3: localStorage.getItem('doubleout_s3') }));
    ok(st1.ready && r1 && +r1.sv === 1 && out.two.base === 1, '2 signed in: one Season 4 save on the server, base 1', { st1, sv: r1 && r1.sv });
    ok(out.two.born.from === 'archive' && out.two.s3sum.titles === 2 && out.two.s3sum.worldsFurthest === 'F' && out.two.s3sum.mixed === true, '2 the summary is the server archive\'s (2 titles, Worlds final, test play), not this device\'s older copy', out.two.s3sum);
    ok(out.two.name === 'Hayden' && out.two.look.hair === 'frost' && out.two.lb.id === LB1 && !(out.two.career && out.two.career.circuit && (out.two.career.circuit.history || []).length), '2 the archive identity (name, look, leaderboard id) and a fresh career', { name: out.two.name, look: out.two.look });
    ok(out.two.d3 === d3before, '2 the Season 3 device save is byte-identical');
    ok(out.two.sum && out.two.sum.titles === 2 && out.two.sum.levelName && out.two.first.show === true, '2 First Night and the summary read the archive', { sum: out.two.sum, first: out.two.first });

    // ---------- 3 saves ----------
    await p.evaluate(() => { save.darts = 120; persist(); save.name = 'Hayden K'; persist(); save.composure = 3; persist(); TOPS_S4SAVE.pushNow(); });
    const st3 = await settle(p); const r3 = await dbRow(U.u1);
    ok(!st3.unsent && +r3.sv === st3.base && r3.data.composure === 3 && r3.data.name === 'Hayden K' && r3.data.sv === +r3.sv && !('base' in r3.data), '3 compare-and-set saves: the server has the last state, server sv in the JSON, no base stored', { st3, sv: r3.sv, json: r3.data.sv });

    // ---------- 4 another device ahead ----------
    const od = await otherDevice(U.u1, { composure: 77 }); ok(od.data.ok, '4 (setup) the other device saved', od);
    await p.evaluate(() => { save.composure = 5; persist(); TOPS_S4SAVE.pushNow(); }); const st4 = await settle(p);
    const cf4 = (await own.query(`select data from public.tops_s4_conflict where user_id = $1`, [U.u1])).rows; const loc4 = await p.evaluate(() => ({ keys: TOPS_S4SAVE.conflicts(), comp: save.composure, base: save.base }));
    ok(cf4.length === 1 && cf4[0].data.composure === 5 && loc4.keys.length === 1 && loc4.comp === 77 && loc4.base === +(await dbRow(U.u1)).sv, '4 stale: this session kept on the server and locally, then the other device\'s save adopted', { cf: cf4.length, loc4 });
    await otherDevice(U.u1, { composure: 88 });
    await p.evaluate(() => { window.TOPS_S4BUSY_TEST = true; save.composure = 6; persist(); TOPS_S4SAVE.pushNow(); }); await p.waitForTimeout(800);
    const mid = await p.evaluate(() => ({ comp: save.composure })); await p.evaluate(() => { save.composure = 7; persist(); window.TOPS_S4BUSY_TEST = null; return TOPS_S4SAVE.pull(); }); await settle(p);
    const cf4b = (await own.query(`select data from public.tops_s4_conflict where user_id = $1 order by id`, [U.u1])).rows; const after4 = await p.evaluate(() => save.composure);
    ok(mid.comp === 6 && cf4b.length === 2 && cf4b[1].data.composure === 7 && after4 === 88, '4 during a match it waits for the end: the kept copy has the whole match, then the server save', { mid, n: cf4b.length, kept: cf4b[1] && cf4b[1].data.composure, after4 });

    // ---------- 5 the pause ----------
    await own.query(`select public.tops_season_set('S4_PAUSED', 'test')`); const sv5 = +(await dbRow(U.u1)).sv;
    await p.evaluate(() => { save.composure = 9; persist(); TOPS_S4SAVE.pushNow(); }); await p.waitForTimeout(600); const st5 = await p.evaluate(() => TOPS_S4SAVE.state());
    ok(st5.paused && st5.unsent && +(await dbRow(U.u1)).sv === sv5, '5 paused: nothing saved, progress kept on the device', st5);
    await own.query(`select public.tops_season_set('S4_ACTIVE', 'reopen')`);
    const v16 = await p.evaluate(async () => { const r = await TOPS_S4SAVE.pushNow(); return r; }); const st5b = await settle(p); const r5 = await dbRow(U.u1);
    ok(v16 && v16.ok && !st5b.paused && !st5b.unsent && r5.data.composure === 9, '5 reopened: the kept progress goes up (through pushNow, the v16 between-match path)', { v16, st5b });

    // ---------- 6 reload, missing born4 ----------
    const p6 = await open('?s4launch=1'); await fake(p6); const st6 = await signIn(p6, U.u1); const s6 = await p6.evaluate(() => ({ comp: save.composure, base: save.base, born: save.born4 }));
    ok(st6.ready && s6.comp === 9 && s6.base === +r5.sv, '6 a reload resumes the same save', s6);
    await own.query(`update public.tops_saves_s4 set data = data - 'born4' - 'schema4' || '{"schema4":1}' where user_id = $1`, [U.u1]);
    const p6b = await open('?s4launch=1'); await fake(p6b); await signIn(p6b, U.u1); const s6b = await p6b.evaluate(() => ({ comp: save.composure, n: +(save.career && save.career.circuit ? 1 : 0) }));
    ok(s6b.comp === 9 && +(await own.query(`select count(*) n from public.tops_saves_s4 where user_id = $1`, [U.u1])).rows[0].n === 1, '6 a server save without born4 is adopted, never reset', s6b);

    // ---------- 7 failures (a brand-new account u3) ----------
    const p7 = await open('?s4launch=1'); await fake(p7);
    await p7.evaluate(() => { window.__fail.tops_s3_mine = 1; }); const st7 = await p7.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: {} }); return TOPS_S4SAVE.state(); }, U.u3);
    ok(!st7.ready && /archive/.test(st7.why || '') && !(await dbRow(U.u3)), '7 tops_s3_mine failing: nothing created, a retry is due', st7);
    await p7.evaluate(() => { window.__fail.tops_init4 = 1; }); const st7b = await p7.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: {} }); return TOPS_S4SAVE.state(); }, U.u3);
    const pend = await p7.evaluate(uid => localStorage.getItem('tops_s4_pending:' + uid), U.u3);
    ok(!st7b.ready && /init/.test(st7b.why || '') && !(await dbRow(U.u3)) && pend, '7 tops_init4 failing: nothing created, the seed kept for the retry', st7b);
    const st7c = await signIn(p7, U.u3); const r7 = await dbRow(U.u3); const s7 = await p7.evaluate(uid => ({ pend: localStorage.getItem('tops_s4_pending:' + uid), born: save.born4 }), U.u3);
    ok(st7c.ready && r7 && r7.data.born4.from === 'none' && r7.data.born4.at === JSON.parse(pend).born4.at && !s7.pend, '7 the retry sends the same seed: one save (born4 from none), the pending copy cleared', { born: r7 && r7.data.born4 });

    // ---------- 8 two tabs at once; switching accounts ----------
    for (const pp of [p6, p6b]) { if (pp._errs.length) f.push('page errors ' + pp._errs.slice(0, 2).join(' | ')); await pp.context().close(); }
    const a = await open('?s4launch=1'), c = await open('?s4launch=1'); await fake(a); await fake(c);
    const [sa, sc] = await Promise.all([signIn(a, U.u4), signIn(c, U.u4)]); const n8 = +(await own.query(`select count(*) n from public.tops_saves_s4 where user_id = $1`, [U.u4])).rows[0].n;
    const ba = await a.evaluate(() => save.born4.at), bc = await c.evaluate(() => save.born4.at);
    ok(sa.ready && sc.ready && n8 === 1 && ba === bc, '8 two tabs of one account signing in at once: one save, both on it', { n8, ba, bc });
    await a.evaluate(() => { save.composure = 42; persist(); clearTimeout(NET.pushT); });   // unsent
    await signIn(a, U.u3); const aside = await a.evaluate(uid => Object.keys(localStorage).filter(k => k.startsWith('tops_s4_acct:' + uid + ':')).map(k => JSON.parse(localStorage.getItem(k)).composure), U.u4);
    ok(aside.length === 1 && aside[0] === 42 && await a.evaluate(() => save.cloudUser.id) === U.u3, '8 switching accounts moves the unsent progress aside, never into the other account', aside);

    // ---------- 9 the Season 3 archive ----------
    const p9 = await open('?s4launch=1&s4=0', L3);
    await fake(p9); const s9 = await p9.evaluate(() => { const before = window.__calls.length; cloudPush(true); cloudPush(true); return { L: TOPS_LAUNCH, key: TOPS_SAVE_NS.key, copy: (() => { const a = JSON.parse(localStorage.getItem('tops_s3_archive_play') || '{}'), d = JSON.parse(localStorage.getItem('doubleout_s3') || '{}'); return a.name === d.name && a.career && d.career && (a.career.circuit.history || []).length === (d.career.circuit.history || []).length; })(), calls: window.__calls.length - before, s4: TOPS_S4FLAG }; });
    ok(s9.L.archive && s9.key === 'tops_s3_archive_play' && s9.copy && s9.calls === 0 && s9.s4 === false, '9 ?s4=0: the archive slot seeded from the Season 3 save, Season 4 off, no server writes', s9);
    for (const [nm, pp] of [['p', p], ['p7', p7], ['a', a], ['c', c], ['p9', p9]]) if (pp._errs.length) f.push('page errors ' + nm + ': ' + pp._errs.slice(0, 2).join(' | '));
  } catch (e) { f.push('crashed: ' + (e.stack || e.message)); }
  for (const ctx of pages) { try { await ctx.close(); } catch (e) {} } await b.close(); await own.end();
  try { await admin.query(`drop database ${db} with (force)`); } catch (e) {} await admin.end();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: launch off changes nothing; launch on = one frozen decision (an old tester key ignored), a local career signed out; sign-in rolls over from the server archive (summary, identity) into one fresh save with the Season 3 device save untouched; compare-and-set saves with one in flight; another device ahead = this session kept (server + local) then adopted, after the match; the pause keeps progress and sends it on reopening (v16 path); reload resumes, a missing born4 never resets; failures create nothing and the retry re-sends the same seed; two tabs = one save; switching accounts moves progress aside; ?s4=0 = the archive slot with no server writes');
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
