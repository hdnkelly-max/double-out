// Season 5 launch (first written for Season 4), the client (tc/launch.js + tc/rollover.js + the game4 launch edit) end to end against the REAL migrations on a LOCAL Postgres:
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
//   6 a reload resumes the same save; a server save without born5 is adopted, never reset
//   7 failures: tops_s4_mine or tops_init5 failing creates nothing and retries; a lost init reply re-sends the same seed (one save)
//   8 (part b, tests/s5-launch-accounts.js) two tabs, two devices buying at once, A -> B -> A, blocked switches, delayed replies; 8b conflict
//     failure paths; 8c a stampless career repaired; 10 the production build and a new account keeping its offline career
//   9 ?s4=0: the Season 3 archive slot (seeded from the device's Season 3 save), no server writes
// usage: TOPS_PG=postgres://postgres@%2Ftmp:54329/postgres node tests/s5-launch-rollover.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
// part a (this file): 0-7 and 9; part b (tests/s5-launch-accounts.js): 8, 8b, 8c, 10. Split so each fits CI's 10-minute test limit.
const PART = process.env.TOPS_S4L_PART || process.argv[3] || 'a';
// part c (tests/s5-launch-guards.js): section 11 (ChatGPT impl r2 regressions) and 10
let pg; try { pg = require('pg'); } catch (e) { try { pg = require(path.join(process.env.PG_MODULE || '/home/claude/pgtest/node_modules', 'pg')); } catch (e2) { console.log('' + (process.env.TOPS_ALLOW_SKIP ? 'SKIP' : 'FAIL') + ': the pg package is not installed'); process.exit(process.env.TOPS_ALLOW_SKIP ? 0 : 1); } }
const ADMIN = process.env.TOPS_PG || 'postgres://postgres@%2Ftmp:54329/postgres';
const f = []; const out = {}; const ok = (c, m, d) => { if (process.env.DBG) console.error((c ? 'ok   ' : 'FAIL ') + m); if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 600) : '')); };
const U = { u1: '11111111-1111-4111-8111-111111111111', u2: '22222222-2222-4222-8222-222222222222', u3: '33333333-3333-4333-8333-333333333333', u4: '44444444-4444-4444-8444-444444444444', u5: '55555555-5555-4555-8555-555555555555', u6: '66666666-6666-4666-8666-666666666666' };
const LB1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sqlf = n => fs.readFileSync(path.join(dir, 'sql/s4', n), 'utf8'), sql5 = n => fs.readFileSync(path.join(dir, 'sql/s5', n), 'utf8');
(async () => {
  // the staging page: today's build plus the game4 launch edit and the staging switch (exactly what TOPS_GAME4_LAUNCH=1 builds), written next
  // to index.html so its assets resolve; a build that already has them is used as it is
  const G = require(path.join(dir, 'tools/launch/game4_launch.js')); let html = require(path.join(dir, 'tools/launch/season5.js')).built(dir, true);
  if (G.status(html) === 'none') html = G.apply(html); html = html.replace('const STAGING = false;', 'const STAGING = true;').replace('const LAUNCH_ON = true;', 'const LAUNCH_ON = false;'); /* launch is live (LAUNCH_ON true) since 6.2x: the staging page starts with it off so case 0 means what it says; the prod page below switches it back on */
  if (G.status(html) !== 'applied' || !html.includes('const STAGING = true;')) { console.log('FAIL: could not make the staging page'); process.exit(1); }
  const PAGE = 'index_s5launch_test_' + PART + process.pid + '.html'; fs.writeFileSync(path.join(dir, PAGE), html); process.on('exit', () => { try { fs.unlinkSync(path.join(dir, PAGE)); } catch (e) {} });
  // the production page: the launch switched on in code, no staging override, no query parameter
  const PROD = 'index_s5launch_prod_' + PART + process.pid + '.html'; fs.writeFileSync(path.join(dir, PROD), html.replace('const STAGING = true;', 'const STAGING = false;').replace('const LAUNCH_ON = false;', 'const LAUNCH_ON = true;')); process.on('exit', () => { try { fs.unlinkSync(path.join(dir, PROD)); } catch (e) {} });
  let admin; try { admin = new pg.Client({ connectionString: ADMIN }); await admin.connect(); } catch (e) { console.log((process.env.TOPS_ALLOW_SKIP ? 'SKIP' : 'FAIL') + ': no local Postgres (' + e.message + ')'); process.exit(process.env.TOPS_ALLOW_SKIP ? 0 : 1); }
  if (/supabase\.co/.test(ADMIN)) { console.log('FAIL: refusing to run against Supabase'); process.exit(1); }
  const db = 'tops_s4_roll_' + PART + process.pid; await admin.query(`create database ${db}`); const url = ADMIN.replace(/\/[^/?]*(\?|$)/, `/${db}$1`);
  const own = new pg.Client({ connectionString: url }); await own.connect();
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  // every page call, as that player, on its own connection
  const asCall = async (uid, kind, name, a) => { const c = new pg.Client({ connectionString: url }); await c.connect();
    try { await c.query('set role authenticated'); await c.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
      if (kind === 'rpc') { const names = Object.keys(a || {}); const r = await c.query(`select public.${name}(${names.map((k, i) => `${k} => $${i + 1}`).join(',')}) as r`, names.map(k => typeof a[k] === 'object' && a[k] !== null ? JSON.stringify(a[k]) : a[k])); return { data: r.rows[0].r, error: null }; }
      if (kind === 'sel') { const r = await c.query(`select data, sv from public.${name} where user_id = $1`, [a.v]); return { data: r.rows[0] ? { data: r.rows[0].data, sv: +r.rows[0].sv } : null, error: null }; }
    } catch (e) { return { data: null, error: { message: e.message } }; } finally { await c.end(); } };
  const pages = [], allPages = [];
  const open = async (qs, l3, file) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; allPages.push(p); p.on('pageerror', e => errs.push(e.message + ' @' + String(e.stack || '').split('\n').slice(1, 3).join(' ').slice(0, 200))); p._errs = errs;
    await p.exposeFunction('__pg', asCall); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.addInitScript(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__lsFail && window.__lsFail.test(k)) throw new Error('QuotaExceededError'); return set.call(this, k, v); }; });
    await p.addInitScript(l3 => { window.TOPS_TESTING = true; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s4', '0'); if (l3) ['doubleout_s3', 'doubleout_s4:guest'].forEach(k => { if (!localStorage.getItem(k)) localStorage.setItem(k, l3); }); } catch (e) {} }, l3 || null);
    await p.goto('file://' + path.join(dir, file || (qs === '' ? PROD : PAGE)) + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await p.waitForTimeout(600); pages.push(ctx); return p; };
  // the page's Supabase client -> Postgres as NET.user (failures injectable: window.__fail[name] = n)
  const fake = p => p.evaluate(() => { window.__fail = {}; window.__delay = {}; window.__calls = [];
    const call = async (kind, name, a) => { window.__calls.push(name); if (window.__fail[name] > 0) { window.__fail[name]--; throw new Error('net down'); } if (window.__delay[name]) { const d = window.__delay[name]; window.__delay[name] = 0; await new Promise(r => setTimeout(r, d)); } return window.__pg(NET.user && NET.user.id, kind, name, a); };   // the session's identity when the request goes out, as Supabase does
    NET.sb = { rpc: (n, a) => call('rpc', n, a), from: t => ({ select: () => ({ eq: (c, v) => ({ maybeSingle: () => call('sel', t, { v }) }) }) }), auth: { getSession: async () => ({ data: {} }), signOut: async () => {} } }; });
  const signIn = (p, uid) => p.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: { full_name: 'Test' } }); for (let i = 0; i < 40 && !(window.TOPS_S4SAVE && TOPS_S4SAVE.active()); i++) await new Promise(r => setTimeout(r, 100)); return TOPS_S4SAVE.state(); }, uid);
  const dbRow = async uid => (await own.query(`select sv, data from public.tops_saves_s5 where user_id = $1`, [uid])).rows[0];
  const otherDevice = async (uid, change) => { const r = await dbRow(uid); const d = Object.assign({}, r.data, change, { base: +r.sv, owner: uid, pn: 'other-device' }); return asCall(uid, 'rpc', 'tops_save5_put', { p_data: d }); };
  // a new career fills itself in for a few seconds after the first sign-in (the next opponent, the sponsors, the home): wait until it is still, so the test's own change is the only one
  const calm = p => p.evaluate(async () => { const sig = () => { const o = JSON.parse(JSON.stringify(save)); ['funnel', 'sv', 'base', 'unsent', 'pn'].forEach(k => delete o[k]); return JSON.stringify(o); }; let was = sig(), still = 0; for (let i = 0; i < 60 && still < 10; i++) { await new Promise(r => setTimeout(r, 250)); const s = TOPS_S4SAVE.state(), n = sig(); if (n === was && !s.inflight && !s.unsent && !s.pendConflict) still++; else { still = 0; was = n; } } return still >= 10; });
  const settle = p => p.evaluate(async () => { for (let i = 0, n = 0; i < 250 && n < 15; i++) { const s = TOPS_S4SAVE.state(); n = !s.inflight && (!s.unsent || s.paused || s.stopped || s.behind) ? n + 1 : 0; await new Promise(r => setTimeout(r, 100)); } return TOPS_S4SAVE.state(); });
  try {
    await own.query(sqlf('test/00_supabase_scaffold.sql')); await own.query(sqlf('test/01_s3_as_live.sql'));
    for (const [k, id] of Object.entries(U)) await own.query(`insert into auth.users (id, email) values ($1, $2)`, [id, k + '@test']);
    const save1 = { sv: 41, season: 1, composure: 0, name: 'Hayden', look: { hair: 'frost', skin: 'k3', wear: { hat: 'wear_flatcap' }, cel: { max: 'cel_nuke' }, title: 'title_nuke' }, lb: { id: LB1, token: 'tok1tok1tok1tok1tok1' }, career: { t180: 37, best: { leg: 15 }, circuit: { level: 6,
      history: [{ id: 'dpnz_akl', fin: 'W' }, { id: 'worlds', fin: 'F' }, { id: 'pl_night', fin: 'W' }], titles: [{ ev: 'dpnz_akl', finish: 'W', season: 3 }, { ev: 'akl_open', finish: 'W', season: 3 }, { ev: 'pl_night', finish: 'W', season: 3 }] } } };
    const save4 = { sv: 5, season: 1, composure: 0, name: 'Phil', look: { hair: 'bald' }, career: { circuit: { level: 1, history: [{ id: 'pub_night', fin: 'W' }], titles: [{ ev: 'pub_night', finish: 'W', season: 3 }] } } };
    await own.query(sqlf('B_s4_namespace.sql')); await own.query(sqlf('A_close_s3.sql')); await own.query(`select public.tops_season_set('S4_ACTIVE', 'test')`);
    await own.query(sqlf('D_players_s4_read_grant.sql')); await own.query(sqlf('E_players_s4_friends_board.sql')); await own.query(sql5('test/01_beside_s4_as_live.sql'));
    await own.query(`insert into public.tops_saves_s4 (user_id, data, sv) values ($1, $2, 41), ($3, $4, 5)`, [U.u1, save1, U.u4, save4]);
    await own.query(sql5('B_s5_namespace.sql')); await own.query(sql5('A_close_s4.sql')); await own.query(sql5('C0_cards_copy.sql')); await own.query(sql5('C_cards_reset.sql')); await own.query(`select public.tops_season_set('S5_ACTIVE', 'test')`);
    // this device's Season 3 save is OLDER than the archive (fewer titles) and the device has an old tester key '0'
    const local3 = Object.assign({}, save1, { sv: 30, career: { t180: 10, best: { leg: 20 }, circuit: { level: 5, history: [{ id: 'dpnz_akl', fin: 'W' }], titles: [{ ev: 'dpnz_akl', finish: 'W', season: 3 }] } } });
    const L3 = JSON.stringify(local3);

    if (PART === 'a') {
    // ---------- 0 launch off ----------
    { const p = await open('', L3, PAGE); out.off = await p.evaluate(() => ({ L: window.TOPS_LAUNCH, key: TOPS_SAVE_NS.key, s4: !!window.TOPS_S4FLAG, save4: !!window.TOPS_S4SAVE }));
      ok(out.off.L === null && out.off.key === 'doubleout_s3' && !out.off.s4 && !out.off.save4, '0 launch off: nothing changes', out.off); }

    // ---------- 1 + 2 ----------
    const p = await open('?s4launch=1', L3);
    const d3before = await p.evaluate(() => localStorage.getItem('doubleout_s3') + localStorage.getItem('doubleout_s4:guest'));
    out.one = await p.evaluate(() => ({ L: TOPS_LAUNCH, ns: TOPS_SAVE_NS.key, s3: TOPS_S3FLAG, s4: TOPS_S4FLAG, mods: { formats: !!window.TOPS_FORMATS, home: !!window.TOPS_HOME, living: !!(window.TOPS_LIVING && !TOPS_LIVING.off), town: !!window.TOPS_TOWN, hub: !!document.querySelector('[class*="s4h"],#s4hub,.s4hub') || null }, born: save.born5, frozen: Object.isFrozen(TOPS_LAUNCH) }));
    ok(out.one.L && out.one.L.s4 && /^doubleout_s5:guest$/.test(out.one.ns) && out.one.s3 === true && out.one.s4 === true && out.one.frozen, '1 launch on with an old tops_s4=0: Season 4 rules + the Season 4 slot, one frozen decision', out.one);
    ok(out.one.mods.formats && out.one.mods.home && out.one.mods.living, '1 the Season 4 modules are on', out.one.mods);
    ok(out.one.born && out.one.born.from === 'local', '1 signed out: a local Season 4 career from this device', out.one.born);
    await fake(p); const st1 = await signIn(p, U.u1); const r1 = await dbRow(U.u1);
    out.two = await p.evaluate(() => ({ born: save.born5, s4sum: save.s4sum, name: save.name, look: save.look, lb: save.lb, career: save.career, base: save.base, sum: TOPS_LIVING.summary(), first: TOPS_LIVING.first(), d3: localStorage.getItem('doubleout_s3') + localStorage.getItem('doubleout_s4:guest') }));
    ok(st1.ready && r1 && +r1.sv === 1 && out.two.base === 1, '2 signed in: one Season 4 save on the server, base 1', { st1, sv: r1 && r1.sv });
    ok(out.two.born.from === 'archive' && out.two.s4sum.titles === 3 && out.two.s4sum.worldsFurthest === 'F' && out.two.s4sum.rank === 1 && out.two.s4sum.of === 2, '2 the summary is the server archive\'s (3 titles, Worlds final, first of two), not this device\'s older copy', out.two.s4sum);
    ok(out.two.name === 'Hayden' && out.two.look.hair === 'frost' && !out.two.look.wear && !out.two.look.cel && !out.two.look.title && out.two.lb.id === LB1 && !(out.two.career && out.two.career.circuit && (out.two.career.circuit.history || []).length), '2 the archive identity (name, look without the earned card looks, leaderboard id) and a fresh career', { name: out.two.name, look: out.two.look });
    ok(out.two.d3 === d3before, '2 the older seasons\' device saves are byte-identical');
    ok(out.two.sum && out.two.sum.titles === 3 && out.two.sum.levelName && out.two.first.show === true, '2 First Night and the summary read the archive', { sum: out.two.sum, first: out.two.first });

    // ---------- 3 saves ----------
    await p.evaluate(() => { save.darts = 120; persist(); save.name = 'Hayden K'; persist(); save.composure = 3; persist(); TOPS_S4SAVE.pushNow(); });
    const st3 = await settle(p); const r3 = await dbRow(U.u1);
    ok(!st3.unsent && +r3.sv === st3.base && r3.data.composure === 3 && r3.data.name === 'Hayden K' && r3.data.sv === +r3.sv && !('base' in r3.data), '3 compare-and-set saves: the server has the last state, server sv in the JSON, no base stored', { st3, sv: r3.sv, json: r3.data.sv });

    // ---------- 4 another device ahead ----------
    await calm(p); const od = await otherDevice(U.u1, { composure: 77 }); ok(od.data.ok, '4 (setup) the other device saved', od);
    await p.evaluate(() => { save.composure = 5; persist(); TOPS_S4SAVE.pushNow(); }); const st4 = await settle(p);
    const cf4 = (await own.query(`select data from public.tops_s5_conflict where user_id = $1`, [U.u1])).rows; const loc4 = await p.evaluate(() => ({ keys: TOPS_S4SAVE.conflicts(), comp: save.composure, base: save.base }));
    ok(cf4.length === 1 && cf4[0].data.composure === 5 && loc4.keys.length === 1 && loc4.comp === 77 && loc4.base === +(await dbRow(U.u1)).sv, '4 stale: this session kept on the server and locally, then the other device\'s save adopted', { cf: cf4.length, loc4 });
    await calm(p); await otherDevice(U.u1, { composure: 88 });
    await p.evaluate(() => { window.TOPS_S4BUSY_TEST = true; save.composure = 6; persist(); TOPS_S4SAVE.pushNow(); }); await p.waitForTimeout(800);
    const mid = await p.evaluate(() => ({ comp: save.composure })); await p.evaluate(() => { save.composure = 7; persist(); window.TOPS_S4BUSY_TEST = null; return TOPS_S4SAVE.pull(); }); await settle(p);
    const cf4b = (await own.query(`select data from public.tops_s5_conflict where user_id = $1 order by id`, [U.u1])).rows; const after4 = await p.evaluate(() => save.composure);
    ok(mid.comp === 6 && cf4b.length === 2 && cf4b[1].data.composure === 7 && after4 === 88, '4 during a match it waits for the end: the kept copy has the whole match, then the server save', { mid, n: cf4b.length, kept: cf4b[1] && cf4b[1].data.composure, after4 });

    // ---------- 5 the pause ----------
    await own.query(`select public.tops_season_set('S5_PAUSED', 'test')`); const sv5 = +(await dbRow(U.u1)).sv;
    await p.evaluate(() => { save.composure = 9; persist(); TOPS_S4SAVE.pushNow(); }); await p.waitForTimeout(600); const st5 = await p.evaluate(() => TOPS_S4SAVE.state());
    ok(st5.paused && st5.unsent && +(await dbRow(U.u1)).sv === sv5, '5 paused: nothing saved, progress kept on the device', st5);
    await own.query(`select public.tops_season_set('S5_ACTIVE', 'reopen')`);
    const v16 = await p.evaluate(async () => { const r = await TOPS_S4SAVE.pushNow(); return r; }); const st5b = await settle(p); const r5 = await dbRow(U.u1);
    ok(v16 && v16.ok && !st5b.paused && !st5b.unsent && r5.data.composure === 9, '5 reopened: the kept progress goes up (through pushNow, the v16 between-match path)', { v16, st5b });

    // ---------- 6 reload, missing born5 ----------
    const p6 = await open('?s4launch=1'); await fake(p6); const st6 = await signIn(p6, U.u1); const s6 = await p6.evaluate(() => ({ comp: save.composure, base: save.base, born: save.born5 }));
    ok(st6.ready && s6.comp === 9 && s6.base === +r5.sv, '6 a reload resumes the same save', s6);
    await own.query(`update public.tops_saves_s5 set data = data - 'born5' - 'schema5' || '{"schema5":1}' where user_id = $1`, [U.u1]);
    const p6b = await open('?s4launch=1'); await fake(p6b); await signIn(p6b, U.u1); const s6b = await p6b.evaluate(() => ({ comp: save.composure, n: +(save.career && save.career.circuit ? 1 : 0) }));
    ok(s6b.comp === 9 && +(await own.query(`select count(*) n from public.tops_saves_s5 where user_id = $1`, [U.u1])).rows[0].n === 1, '6 a server save without born5 is adopted, never reset', s6b);

    // ---------- 7 failures (a brand-new account u3) ----------
    const p7 = await open('?s4launch=1'); await fake(p7);
    await p7.evaluate(() => { window.__fail.tops_s4_mine = 1; }); const st7 = await p7.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: {} }); return TOPS_S4SAVE.state(); }, U.u3);
    ok(!st7.ready && /archive/.test(st7.why || '') && !(await dbRow(U.u3)), '7 tops_s4_mine failing: nothing created, a retry is due', st7);
    await p7.evaluate(() => { window.__fail.tops_init5 = 1; }); const st7b = await p7.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: {} }); return TOPS_S4SAVE.state(); }, U.u3);
    const pend = await p7.evaluate(uid => localStorage.getItem('tops_s5_pending:' + uid), U.u3);
    ok(!st7b.ready && /init/.test(st7b.why || '') && !(await dbRow(U.u3)) && pend, '7 tops_init5 failing: nothing created, the seed kept for the retry', st7b);
    const st7c = await signIn(p7, U.u3); const r7 = await dbRow(U.u3); const s7 = await p7.evaluate(uid => ({ pend: localStorage.getItem('tops_s5_pending:' + uid), born: save.born5 }), U.u3);
    ok(st7c.ready && r7 && r7.data.born5.from === 'none' && r7.data.born5.at === JSON.parse(pend).born5.at && !s7.pend, '7 the retry sends the same seed: one save (born5 from none), the pending copy cleared', { born: r7 && r7.data.born5 });

    // ---------- 9 the Season 3 archive ----------
    const p9 = await open('?s4launch=1&s4=0', L3);
    await fake(p9); const s9 = await p9.evaluate(() => { const before = window.__calls.length; cloudPush(true); cloudPush(true); return { L: TOPS_LAUNCH, key: TOPS_SAVE_NS.key, copy: (() => { const a = JSON.parse(localStorage.getItem('tops_s3_archive_play') || '{}'), d = JSON.parse(localStorage.getItem('doubleout_s3') || '{}'); return a.name === d.name && a.career && d.career && (a.career.circuit.history || []).length === (d.career.circuit.history || []).length; })(), calls: window.__calls.length - before, s4: TOPS_S4FLAG }; });
    ok(s9.L.archive && s9.key === 'tops_s3_archive_play' && s9.copy && s9.calls === 0 && s9.s4 === false, '9 ?s4=0: the archive slot seeded from the Season 3 save, Season 4 off, no server writes', s9);
    }
    if (PART === 'b') {
    // ---------- 8 two tabs at once; accounts ----------
    const a = await open('?s4launch=1'), c = await open('?s4launch=1'); await fake(a); await fake(c);
    const [sa, sc] = await Promise.all([signIn(a, U.u4), signIn(c, U.u4)]); const n8 = +(await own.query(`select count(*) n from public.tops_saves_s5 where user_id = $1`, [U.u4])).rows[0].n;
    const ba = await a.evaluate(() => save.born5.at), bc = await c.evaluate(() => save.born5.at);
    ok(sa.ready && sc.ready && n8 === 1 && ba === bc, '8 two tabs of one account signing in at once: one save, both on it', { n8, ba, bc });
    // two devices, different purchases at once: one wins, the other's session is kept, both end on the server's save
    ok(await calm(a) && await calm(c), '8 both devices are still before they buy'); await a.evaluate(() => TOPS_S4SAVE.pull()); await c.evaluate(() => TOPS_S4SAVE.pull()); await calm(a); await calm(c);
    const nC0 = +(await own.query(`select count(*) n from public.tops_s5_conflict where user_id = $1`, [U.u4])).rows[0].n;
    await Promise.all([a.evaluate(() => { save.darts = 111; save.owned = (save.owned || []).concat('flightA'); persist(); return TOPS_S4SAVE.pushNow(); }), c.evaluate(() => { save.darts = 222; save.owned = (save.owned || []).concat('flightC'); persist(); return TOPS_S4SAVE.pushNow(); })]);
    await settle(a); await settle(c); const r8 = await dbRow(U.u4); const copies = (await own.query(`select data, reason from public.tops_s5_conflict where user_id = $1 order by id`, [U.u4])).rows.slice(nC0), why8 = copies.map(x => x.reason), diff8 = copies.length > 1 ? Object.keys(Object.assign({}, copies[0].data, copies[1].data)).filter(k => JSON.stringify(copies[0].data[k]) !== JSON.stringify(copies[1].data[k])) : [], kept8 = copies.map(x => x.data.darts);
    const fa = await a.evaluate(() => save.darts), fc = await c.evaluate(() => save.darts);
    ok(kept8.length === 1 && [111, 222].includes(kept8[0]) && kept8[0] !== r8.data.darts && fa === r8.data.darts && fc === r8.data.darts, '8 two devices buying at once: one wins, the loser\'s session is kept, both end on the server save', { kept8, why8, diff8, server: r8.data.darts, fa, fc });
    // A -> B -> A: A's unsent progress waits in A's slot and goes up on return; B's slot never sees it
    await calm(c); await a.evaluate(() => TOPS_S4SAVE.pull()); await calm(a);
    await a.evaluate(() => { save.composure = 42; persist(); clearTimeout(NET.pushT); });
    await signIn(a, U.u3); const onB = await a.evaluate(() => ({ comp: save.composure, who: TOPS_LAUNCH.who(), uid: save.cloudUser && save.cloudUser.id }));
    ok(onB.who === U.u3 && onB.uid === U.u3 && onB.comp !== 42, '8 switching to B: B\'s own career, not A\'s progress', onB);
    await signIn(a, U.u4); const backA = await settle(a); const r8b = await dbRow(U.u4);
    ok(backA.ready && r8b.data.composure === 42 && await a.evaluate(() => save.composure) === 42, '8 back to A: A\'s unsent progress was waiting and goes up', { backA, server: r8b.data.composure });
    // a switch that can't keep A's unsent progress doesn't happen
    await a.evaluate(uid => { save.composure = 43; persist(); clearTimeout(NET.pushT); window.__lsFail = new RegExp('^doubleout_s5:' + uid); }, U.u4);
    const blocked = await a.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: {} }); return { st: TOPS_S4SAVE.state(), comp: save.composure, who: TOPS_LAUNCH.who() }; }, U.u3);
    await a.evaluate(() => { window.__lsFail = null; });
    ok(blocked.comp === 43 && blocked.who === U.u4 && blocked.st.why === 'switch', '8 a switch that can\'t keep A\'s progress is refused; A\'s career stays', blocked);
    await signIn(a, U.u4); await settle(a);
    // A's reply arriving after B has signed in can't touch B: one at a time, and the late reply is for A's sign-in
    const d = await open('?s4launch=1'); await fake(d);
    const both = await d.evaluate(async ([ua, ub]) => { window.__delay.tops_init5 = 1500; const pa = netSignedIn({ id: ua, user_metadata: {} }); const pb = netSignedIn({ id: ub, user_metadata: {} }); await Promise.all([pa, pb]);
      return { uid: save.cloudUser && save.cloudUser.id, who: TOPS_LAUNCH.who(), born: save.born5 && save.born5.from, slotA: JSON.parse(localStorage.getItem('doubleout_s5:' + ua) || 'null'), slotB: JSON.parse(localStorage.getItem('doubleout_s5:' + ub) || 'null') }; }, [U.u2, U.u3]);
    const r2 = await dbRow(U.u2);
    ok(both.uid === U.u3 && both.who === U.u3 && both.slotB && both.slotB.cloudUser.id === U.u3 && (!r2 || both.slotB.born5.at !== r2.data.born5.at) && (!both.slotA || !both.slotA.cloudUser || both.slotA.cloudUser.id === U.u2),
      '8 B signing in while A\'s sign-in is still waiting: A\'s is dropped (a newer sign-in wins), B ends on B\'s own save, nothing of A\'s in B\'s slot', { uid: both.uid, slotA: both.slotA && both.slotA.born5, slotB: both.slotB && both.slotB.born5 });
    if (d._errs.length) f.push('page errors d: ' + d._errs.slice(0, 2).join(' | ')); d._errsReported = true; await d.context().close();

    // ---------- 8b the conflict paths' failures ----------
    // a conflict whose copy takes a while: a change made meanwhile is in the kept copy too
    await otherDevice(U.u4, { composure: 500 }); const nK = +(await own.query(`select count(*) n from public.tops_s5_conflict where user_id = $1`, [U.u4])).rows[0].n;
    await a.evaluate(() => { window.__delay.tops_s5_conflict_put = 800; save.composure = 44; persist(); TOPS_S4SAVE.pushNow(); });
    await a.waitForTimeout(300); await a.evaluate(() => { save.darts = 777; persist(); }); await a.waitForTimeout(2500); await settle(a);
    const kept = (await own.query(`select data, reason from public.tops_s5_conflict where user_id = $1 order by id`, [U.u4])).rows.slice(nK).map(x => Object.assign(x.data, { _why: x.reason }));
    ok(kept.some(k => k.darts === 777 && k.composure === 44) && await a.evaluate(() => save.composure) === 500, '8b a change made while the conflict copy was being stored is kept too', kept.map(k => [k.composure, k.darts, k._why]));
    // pull and push together: one adoption, one kept copy
    await otherDevice(U.u4, { composure: 600 }); const nP = +(await own.query(`select count(*) n from public.tops_s5_conflict where user_id = $1`, [U.u4])).rows[0].n;
    await a.evaluate(() => { save.composure = 45; persist(); return Promise.all([TOPS_S4SAVE.pull(), TOPS_S4SAVE.pushNow(), TOPS_S4SAVE.pull()]); }); await settle(a);
    const nP2 = +(await own.query(`select count(*) n from public.tops_s5_conflict where user_id = $1`, [U.u4])).rows[0].n;
    ok(nP2 - nP === 1 && await a.evaluate(() => save.composure) === 600, '8b pull and push at once: one kept copy, then the server save', { kept: nP2 - nP });
    // sign-in behind the server with both copies failing: nothing replaced
    await a.evaluate(() => { save.composure = 46; persist(); clearTimeout(NET.pushT); }); await otherDevice(U.u4, { composure: 700 });
    const fatal = await a.evaluate(async uid => { window.__fail.tops_s5_conflict_put = 5; window.__lsFail = /^tops_s5_conflict:/; await netSignedIn({ id: uid, user_metadata: {} }); const r = { st: TOPS_S4SAVE.state(), comp: save.composure }; window.__lsFail = null; window.__fail.tops_s5_conflict_put = 0; return r; }, U.u4);
    ok(!fatal.st.ready && fatal.st.why === 'keep' && fatal.comp === 46, '8b sign-in behind the server, both copies failing: nothing replaced, the session stays', fatal);

    // ---------- 8c a career without born5 is repaired, never reset ----------
    const pz = await open('?s4launch=1'); await pz.evaluate(() => { localStorage.setItem('tops_s5_who', 'guest'); localStorage.setItem('doubleout_s5:guest', JSON.stringify({ composure: 5, season: 1, name: 'Old', look: {}, matches: 9, career: { tier: 0, wins: 5, losses: 4, bank: 80, circuit: { level: 1, week: 7, bank: 80, history: [{ id: 'pub_night', fin: 'W' }] } } })); });
    await pz.reload({ timeout: 180000 }); await pz.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await pz.waitForTimeout(600);
    const z = await pz.evaluate(() => ({ born: save.born5, name: save.name, h: save.career && save.career.circuit.history.length }));
    ok(z.born && z.born.from === 'repaired' && z.name === 'Old' && z.h === 1, '8c a stampless career on the device is repaired, never replaced', z);
    if (pz._errs.length) f.push('page errors pz: ' + pz._errs.slice(0, 2).join(' | ')); pz._errsReported = true; await pz.context().close();

    }
    if (PART === 'c') {
    // ---------- 11 ChatGPT impl r2 regressions ----------
    const q = await open('?s4launch=1'); await fake(q); await signIn(q, U.u1); await settle(q);
    // sign-out that can't keep the account's progress doesn't happen; once it can, the guest slot doesn't inherit it
    await q.evaluate(uid => { save.composure = 71; persist(); clearTimeout(NET.pushT); window.__lsFail = new RegExp('^doubleout_s5:' + uid); }, U.u1);
    const so1 = await q.evaluate(async () => { await netSignOut(); return { user: !!NET.user, who: TOPS_LAUNCH.who(), comp: save.composure, ready: TOPS_S4SAVE.active() }; });
    await q.evaluate(() => { window.__lsFail = null; }); const so2 = await q.evaluate(async () => { await netSignOut(); return { user: !!NET.user, who: TOPS_LAUNCH.who(), comp: save.composure, cu: save.cloudUser }; });
    const slot1 = await q.evaluate(uid => JSON.parse(localStorage.getItem('doubleout_s5:' + uid)).composure, U.u1);
    ok(so1.user && so1.who === U.u1 && so1.comp === 71 && so1.ready && !so2.user && so2.who === 'guest' && so2.comp !== 71 && slot1 === 71, '11 a sign-out that can\'t keep progress is refused; the later one leaves the guest slot clean and the progress in the account slot', { so1, so2, slot1 });
    await signIn(q, U.u1); await settle(q);
    // the real session changes during a save: the old account's career is refused under the new one
    const r3before = (await dbRow(U.u3)) || null;
    const ar = await q.evaluate(async uid => { window.__delay.tops_save5_put = 700; save.composure = 72; persist(); const pr = TOPS_S4SAVE.pushNow(); await new Promise(r => setTimeout(r, 200)); const was = NET.user; NET.user = { id: uid, user_metadata: {} }; const r = await pr; NET.user = was; return r; }, U.u3);
    const r3after = await dbRow(U.u3);
    ok(ar && ar.err === 'wrong account' && JSON.stringify(r3after ? r3after.data : null) === JSON.stringify(r3before ? r3before.data : null), '11 an auth change mid-save: the old account\'s payload is refused under the new session', ar);
    await settle(q); await q.evaluate(() => TOPS_S4SAVE.pushNow()); await settle(q);
    // a clean career in a match is never replaced by a newer cloud save until the match ends
    await otherDevice(U.u1, { composure: 900 });
    const c1 = await q.evaluate(async () => { window.TOPS_S4BUSY_TEST = true; await TOPS_S4SAVE.pull(); return save.composure; });
    const c2 = await q.evaluate(async () => { window.TOPS_S4BUSY_TEST = null; await TOPS_S4SAVE.pull(); return save.composure; });
    ok(c1 !== 900 && c2 === 900, '11 a clean career mid-match isn\'t replaced; after the match the newer save comes in', { c1, c2 });
    // a pull whose read is slow can't replace progress made meanwhile (it's saved, or kept and then the server's)
    await otherDevice(U.u1, { composure: 901 }); const nQ = +(await own.query(`select count(*) n from public.tops_s5_conflict where user_id = $1`, [U.u1])).rows[0].n;
    await q.evaluate(async () => { window.__delay.tops_saves_s5 = 700; const pp = TOPS_S4SAVE.pull(); await new Promise(r => setTimeout(r, 150)); save.darts = 4242; persist(); TOPS_S4SAVE.pushNow(); await pp; }); await q.waitForTimeout(1500); await settle(q);
    const kq = (await own.query(`select data from public.tops_s5_conflict where user_id = $1 order by id`, [U.u1])).rows.slice(nQ).map(x => x.data.darts), rq = await dbRow(U.u1);
    ok(rq.data.darts === 4242 || kq.includes(4242), '11 a slow pull can\'t lose progress made while it was reading (on the server or in the kept copy)', { server: rq.data.darts, kept: kq });
    // a deliberate new career goes through; an accidental empty career doesn't
    await q.evaluate(() => { save.career = { tier: 1, wins: 2, losses: 0, bank: 50, circuit: { level: 1, week: 4, bank: 50, history: [{ id: 'pub_night', fin: 'W' }] } }; persist(); return TOPS_S4SAVE.pushNow(); }); await settle(q);
    const acc = await q.evaluate(async () => { const keep = save.career; save.career = {}; persist(); const r = await TOPS_S4SAVE.pushNow(); save.career = keep; persist(); await TOPS_S4SAVE.pushNow(); return r; }); await settle(q);
    const nc = await q.evaluate(async () => { newCareer(); persist(); const r = await TOPS_S4SAVE.pushNow(); return r; }); await settle(q); const rn = await dbRow(U.u1);
    ok(acc.err === 'bad save' && nc.ok && !((rn.data.career && rn.data.career.circuit && rn.data.career.circuit.history) || []).length && !('reset5' in rn.data), '11 an accidental empty career is refused; "Start a new career" (newCareer) goes through', { acc, nc });
    // a new career asked for while another save is still in flight: the reset follows the save that lands
    await q.evaluate(() => { save.career = { tier: 1, wins: 1, losses: 0, bank: 50, circuit: { level: 1, week: 3, bank: 50, history: [{ id: 'pub_night', fin: 'W' }] } }; persist(); return TOPS_S4SAVE.pushNow(); }); await settle(q);
    const rif = await q.evaluate(async () => { window.__delay.tops_save5_put = 600; save.darts = 31; persist(); const p1 = TOPS_S4SAVE.pushNow(); await new Promise(r => setTimeout(r, 150)); newCareer(); persist(); const a = await p1; const b = await TOPS_S4SAVE.pushNow(); return { a, b }; }); await settle(q);
    const rr2 = await dbRow(U.u1);
    ok(rif.a.ok && rif.b.ok && !((rr2.data.career && rr2.data.career.circuit && rr2.data.career.circuit.history) || []).length, '11 a new career asked for mid-save goes through on the next save', rif);
    // the same save with its keys in another order is the same save (a lost ok)
    const sm = await q.evaluate(() => TOPS_S4SAVE._same({ a: 1, b: { c: 2, d: [1, { e: 3, f: 4 }] } }, { b: { d: [1, { f: 4, e: 3 }], c: 2 }, a: 1 }));
    ok(sm === true, '11 key order doesn\'t make two saves different', sm);
    if (q._errs.length) f.push('page errors q: ' + q._errs.slice(0, 2).join(' | ')); q._errsReported = true; await q.context().close();
    // ---------- 10 production mode; a new account keeping the career it started signed out ----------
    const pr = await open('', null, PROD); const prod = await pr.evaluate(() => ({ on: !!(window.TOPS_LAUNCH && TOPS_LAUNCH.on), staging: TOPS_LAUNCH && TOPS_LAUNCH.staging, key: TOPS_SAVE_NS.key, s4: TOPS_S4FLAG }));
    ok(prod.on && !prod.staging && /^doubleout_s5:/.test(prod.key) && prod.s4, '10 production build, launch on, no parameter: Season 4 on its own slot', prod);
    await pr.evaluate(() => { localStorage.setItem('tops_s5_who', 'guest'); localStorage.setItem('doubleout_s5:guest', JSON.stringify({ composure: 2, season: 1, name: 'Guesty', look: {}, matches: 3, schema5: 1, born5: { from: 'local', at: 'x', v: 1 },
      career: { tier: 0, wins: 2, losses: 1, bank: 75, circuit: { level: 0, week: 4, bank: 75, history: [{ id: 'pub_night', fin: 'SF' }] } } })); });
    await pr.reload({ timeout: 180000 }); await pr.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await pr.waitForTimeout(600); await fake(pr);
    const pick = pr.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), U.u5);
    let asked = false; for (let i = 0; i < 40 && !asked; i++) { asked = await pr.evaluate(() => [...document.querySelectorAll('button')].some(b => /keep it/i.test(b.textContent) && b.offsetParent)); if (!asked) await pr.waitForTimeout(250); }
    if (asked) await pr.evaluate(() => [...document.querySelectorAll('button')].find(b => /keep it/i.test(b.textContent) && b.offsetParent).click()); await pick; await settle(pr);
    // an auth change while the guest question is open settles it (no stuck queue)
    const pg2 = await open('', null, PROD); await pg2.evaluate(() => { localStorage.setItem('tops_s5_who', 'guest'); localStorage.setItem('doubleout_s5:guest', JSON.stringify({ composure: 1, season: 1, name: 'G2', look: {}, matches: 1, schema5: 1, born5: { from: 'local', at: 'y', v: 1 }, career: { tier: 0, wins: 0, losses: 0, bank: 60, circuit: { level: 0, week: 2, bank: 60, history: [] } } })); });
    await pg2.reload({ timeout: 180000 }); await pg2.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await pg2.waitForTimeout(600); await fake(pg2);
    const sw = await pg2.evaluate(async ([ua, ub]) => { const pa = netSignedIn({ id: ua, user_metadata: {} }); for (let i = 0; i < 40 && ![...document.querySelectorAll('button')].some(b => /keep it/i.test(b.textContent) && b.offsetParent); i++) await new Promise(r => setTimeout(r, 250));
      const asked = [...document.querySelectorAll('button')].some(b => /keep it/i.test(b.textContent) && b.offsetParent); const pb = netSignedIn({ id: ub, user_metadata: {} }); await Promise.race([Promise.all([pa, pb]), new Promise(r => setTimeout(r, 15000))]);
      return { asked, uid: save.cloudUser && save.cloudUser.id, ready: TOPS_S4SAVE.active() }; }, ['66666666-6666-4666-8666-666666666666', U.u1]);
    ok(sw.asked && sw.uid === U.u1 && sw.ready, '10 signing in as someone else while the guest question is open settles it; the new account carries on', sw);
    if (pg2._errs.length) f.push('page errors pg2: ' + pg2._errs.slice(0, 2).join(' | ')); pg2._errsReported = true; await pg2.context().close();
    const r10 = await dbRow(U.u5), g10 = await pr.evaluate(() => JSON.parse(localStorage.getItem('doubleout_s5:guest') || 'null'));
    ok(asked && r10 && r10.data.born5.from === 'guest' && r10.data.name === 'Guesty' && r10.data.career.circuit.history.length === 1 && g10 && g10.name === 'Guesty', '10 a brand-new account is asked, keeps its offline career; the guest copy stays on the phone', { asked, born: r10 && r10.data.born5 });
    // ---------- 12 fast guest start: a guest career and an account that already has one. The account wins, the guest career stays on the phone, the player is told once ----------
    const pk = await open('', null, PROD); await pk.evaluate(() => { localStorage.setItem('tops_s5_who', 'guest'); localStorage.setItem('doubleout_s5:guest', JSON.stringify({ composure: 3, season: 1, name: 'GuestKept', look: {}, matches: 4, schema5: 1, born5: { from: 'local', at: 'z', v: 1 }, career: { tier: 0, wins: 3, losses: 1, bank: 90, circuit: { level: 0, week: 5, bank: 90, history: [{ id: 'pub_night', fin: 'W' }] } } })); });
    await pk.reload({ timeout: 180000 }); await pk.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await pk.waitForTimeout(600); await fake(pk);
    await pk.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), U.u5); await settle(pk); await pk.waitForFunction(() => /Sign out to return to it/i.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {}); await pk.waitForTimeout(500);
    const k12 = await pk.evaluate(() => ({ name: save.name, who: TOPS_S4SAVE.state().who, guest: (JSON.parse(localStorage.getItem('doubleout_s5:guest') || 'null') || {}).name, note: document.body.innerText || '', btns: [...document.querySelectorAll('button')].filter(x => x.offsetParent).map(x => x.textContent.trim()), flag: Object.keys(localStorage).filter(k => /^tops_s5_guestnote:/.test(k)).length }));
    ok(k12.name === 'Guesty' && k12.guest === 'GuestKept' && /Your guest career is safe/i.test(k12.note) && /Your account career is now active/i.test(k12.note) && /still saved on this device/i.test(k12.note) && /Sign out to return to it/i.test(k12.note) && k12.btns.includes('Continue') && !k12.btns.some(x => /sign out/i.test(x)) && k12.flag === 1, '12 an account with its own career wins; the guest career stays on the phone and the player is told', k12);
    await pk.evaluate(() => { [...document.querySelectorAll('button')].filter(x => x.offsetParent && x.textContent.trim() === 'Continue').forEach(x => x.click()); }); await pk.waitForTimeout(500); await pk.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), U.u5); await settle(pk); await pk.waitForTimeout(1500);
    const k12b = await pk.evaluate(() => document.body.innerText || '');
    ok(!/Your guest career is safe/i.test(k12b), '12 the note shows once per account', k12b);
    // ---------- 12c one overlay at a time: the guest-kept note and the 'New look' card never show together (an iPhone stacked them); the note goes first, the card follows ----------
    { const q = await open('', null, PROD); await q.evaluate(() => { localStorage.setItem('tops_s5_who', 'guest'); localStorage.setItem('doubleout_s5:guest', JSON.stringify({ composure: 3, season: 1, name: 'GuestKept', look: {}, matches: 4, schema5: 1, born5: { from: 'local', at: 'z', v: 1 }, career: { tier: 0, wins: 3, losses: 1, bank: 90, circuit: { level: 0, week: 5, bank: 90, history: [{ id: 'pub_night', fin: 'W' }] } } })); });
      await q.reload({ timeout: 180000 }); await q.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await q.waitForTimeout(600); await fake(q);
      await q.evaluate(() => { window.__both = 0; window.__seen = { note: 0, card: 0 }; const vis = e => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); setInterval(() => { const card = vis(document.getElementById('s3V3New')), note = /Your guest career is safe/i.test(document.body.innerText || '') && vis(document.getElementById('msgThread')); if (card) window.__seen.card++; if (note) window.__seen.note++; if (card && note) window.__both++; }, 50); });
      await q.evaluate(uid => { delete save.v3NewLook; return netSignedIn({ id: uid, user_metadata: {} }); }, U.u5); await settle(q); await q.waitForTimeout(6000);
      await q.evaluate(() => { [...document.querySelectorAll('button')].filter(x => x.offsetParent && x.textContent.trim() === 'Continue').forEach(x => x.click()); }); await q.waitForTimeout(4000);
      const k12c = await q.evaluate(() => ({ both: window.__both, seen: window.__seen }));
      ok(k12c.both === 0 && k12c.seen.note > 0 && k12c.seen.card === 0, '12c the guest-kept note shows; the old New look card is retired for this season and never sits on it', k12c);
      if (q._errs.length) f.push('page errors q: ' + q._errs.slice(0, 2).join(' | ')); q._errsReported = true; await q.context().close(); }
    if (pk._errs.length) f.push('page errors pk: ' + pk._errs.slice(0, 2).join(' | ')); pk._errsReported = true; await pk.context().close();
    }
    for (const pp of allPages) if (pp._errs.length && !pp._errsReported) f.push('page errors: ' + pp._errs.slice(0, 2).join(' | '));
  } catch (e) { f.push('crashed: ' + (e.stack || e.message)); }
  for (const ctx of pages) { try { await ctx.close(); } catch (e) {} } await b.close(); await own.end();
  try { await admin.query(`drop database ${db} with (force)`); } catch (e) {} await admin.end();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : PART === 'c' ? 'PASS: a sign-out that can\'t keep progress is refused; an auth change mid-save is refused by the server; a clean career mid-match is never replaced; a slow pull can\'t lose progress; an accidental empty career is refused while Start a new career works; key order doesn\'t split a save; the production build runs Season 4 with no parameter; a new account can keep its offline career' : PART === 'b' ? 'PASS: two tabs of one account = one save; two devices buying at once = one wins, the loser kept; A -> B -> A keeps A\'s unsent progress in A\'s slot; a switch that can\'t keep progress is refused; a delayed A reply can\'t touch B; a change made while a conflict copy is stored is kept too; pull + push together = one kept copy; sign-in behind the server with both copies failing replaces nothing; a stampless career is repaired, never reset' : 'PASS: launch off changes nothing; launch on = one frozen decision (an old tester key ignored), a local career signed out; sign-in rolls over from the server archive (summary, identity) into one fresh save with the Season 3 device save untouched; compare-and-set saves with one in flight; another device ahead = this session kept (server + local) then adopted, after the match; the pause keeps progress and sends it on reopening (v16 path); reload resumes, a missing born5 never resets; failures create nothing and the retry re-sends the same seed; ?s4=0 = the archive slot with no server writes (part b: tests/s5-launch-accounts.js)');
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
