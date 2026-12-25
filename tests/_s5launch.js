// Shared harness for the Season 5 launch page tests (s5-launch-flag, -conflict, -hof, -e2e). Not a test itself (CI skips files starting with _).
// - pages: the normal build (launched), OFF (LAUNCH_ON false), a STAGING page (the game4 launch edit + ?s4launch), a PRODUCTION page (LAUNCH_ON true, no staging) and the
//   MAINTENANCE page (MAINT on), derived
//   from double-out.html next to it so assets resolve, removed on exit
// - db(): a throwaway database on a LOCAL Postgres (never Supabase) with Seasons 3 and 4 as live, fixtures, Season 5's migrations B, A and C, the switch
// - fake(p): the page's Supabase client runs every call through Postgres as the signed-in player (role authenticated + JWT sub), resolving
//   the identity when the request goes out; failures (__fail), delays (__delay) and lost replies (__drop: committed, reply lost) injectable
const path = require('path'), fs = require('fs');
function need(name) { try { return require(name); } catch (e) { try { return require(path.join(process.env.PG_MODULE || '/home/claude/pgtest/node_modules', name)); } catch (e2) { return null; } } }
const U = { u1: '11111111-1111-4111-8111-111111111111', u2: '22222222-2222-4222-8222-222222222222', u3: '33333333-3333-4333-8333-333333333333', u4: '44444444-4444-4444-8444-444444444444',
  u5: '55555555-5555-4555-8555-555555555555', u6: '66666666-6666-4666-8666-666666666666' };
let H_MAINT_OK = false;
module.exports = async function harness(dir, tag) {
  const f = [], allPages = [], ctxs = [], files = [];
  const ok = (c, m, d) => { if (process.env.DBG) console.error((c ? 'ok   ' : 'FAIL ') + m); if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 600) : '')); };
  const G = require(path.join(dir, 'tools/launch/game4_launch.js')); const S5 = require(path.join(dir, 'tools/launch/season5.js')); let html = S5.built(dir, true);   // the Season 5 page, whichever way the switch in build.js is
  if (G.status(html) === 'none') html = G.apply(html);
  const off = html.replace('const LAUNCH_ON = true;', 'const LAUNCH_ON = false;');   // the game before any launch
  const stg = off.replace('const STAGING = false;', 'const STAGING = true;'), prod = stg.replace('const STAGING = true;', 'const STAGING = false;').replace('const LAUNCH_ON = false;', 'const LAUNCH_ON = true;');
  if (G.status(stg) !== 'applied' || !stg.includes('const STAGING = true;') || !prod.includes('const LAUNCH_ON = true;')) throw new Error('could not make the staging/production pages');
  // the MAINTENANCE build (TOPS_MAINT=1): the edit + MAINT on, never staging
  const maint = prod.replace('const LAUNCH_ON = true;', 'const LAUNCH_ON = false;').replace('const MAINT = false;', 'const MAINT = true;');
  H_MAINT_OK = maint.includes('const MAINT = true;');   // checked by the test that opens it
  const PAGES = { normal: 'index_s5launch_' + tag + process.pid + '_n.html', staging: 'index_s5launch_' + tag + process.pid + '_s.html', prod: 'index_s5launch_' + tag + process.pid + '_p.html', maint: 'index_s5launch_' + tag + process.pid + '_m.html', old: 'index_s5launch_' + tag + process.pid + '_o.html', auto: 'index_s5launch_' + tag + process.pid + '_a.html', off: 'index_s5launch_' + tag + process.pid + '_f.html' };
  // LAST SEASON'S GAME, as a phone with an old tab still runs it: the build with the Season 5 switch off, which is today's live game
  const old = S5.built(dir, false); if (S5.has5(old) || !old.includes('const LAUNCH_ON = true;')) throw new Error('could not make the Season 4 page');
  // the real artifact when given (TOPS_MAINT_ARTIFACT = a TOPS_MAINT=1 build's index.html), else derived the same way
  const maintSrc = process.env.TOPS_MAINT_ARTIFACT ? fs.readFileSync(process.env.TOPS_MAINT_ARTIFACT, 'utf8') : maint; if (process.env.TOPS_MAINT_ARTIFACT) H_MAINT_OK = /const MAINT = true;/.test(maintSrc);
  fs.writeFileSync(path.join(dir, PAGES.staging), stg); fs.writeFileSync(path.join(dir, PAGES.prod), prod); fs.writeFileSync(path.join(dir, PAGES.maint), maintSrc); fs.writeFileSync(path.join(dir, PAGES.old), old); fs.writeFileSync(path.join(dir, PAGES.off), off); fs.writeFileSync(path.join(dir, PAGES.normal), html); fs.writeFileSync(path.join(dir, PAGES.auto), S5.built(dir, 'auto')); files.push(PAGES.normal, PAGES.auto, PAGES.staging, PAGES.prod, PAGES.maint, PAGES.old, PAGES.off);
  process.on('exit', () => files.forEach(x => { try { fs.unlinkSync(path.join(dir, x)); } catch (e) {} }));
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  let pg = null, admin = null, url = null, own = null, dbName = null;
  const H = { f, ok, U, b, PAGES, own: () => own, url: () => url, maintOk: () => H_MAINT_OK };
  H.files = require('./_s5sql.js')(dir);   // the season's files in the runbook's order
  H.sql5 = n => fs.readFileSync(path.join(dir, 'sql/s5', n), 'utf8');
  // ---------- the database ----------
  H.db = async ({ s4saves = [], s4players = [], preseason = true, launch = true, namespace = true, cards = true, before = null } = {}) => {
    pg = need('pg'); const ADMIN = process.env.TOPS_PG || 'postgres://postgres@%2Ftmp:54329/postgres';
    if (!pg) throw new Error('FAILDEP the pg package is not installed (npm i --no-save pg)');
    if (/supabase\.co/.test(ADMIN)) throw new Error('refusing to run against Supabase');
    admin = new pg.Client({ connectionString: ADMIN }); try { await admin.connect(); } catch (e) { throw new Error('FAILDEP no local Postgres (' + e.message + ')'); }
    dbName = 'tops_s5l_' + tag + process.pid; await admin.query(`create database ${dbName}`); url = ADMIN.replace(/\/[^/?]*(\?|$)/, `/${dbName}$1`);
    own = new pg.Client({ connectionString: url }); await own.connect();
    const sqlf = n => fs.readFileSync(path.join(dir, 'sql/s4', n), 'utf8'), sql5 = H.sql5;
    await own.query(sqlf('test/00_supabase_scaffold.sql')); await own.query(sqlf('test/01_s3_as_live.sql'));
    for (const [k, id] of Object.entries(U)) await own.query(`insert into auth.users (id, email) values ($1, $2)`, [id, k + '@test']);
    if (preseason) { await own.query(`insert into public.tops_players_preseason1 (id, token, name, tier, matches, best_avg, best_leg) values (gen_random_uuid(), 't', 'Leemus', 3, 40, 61.2, 21)`);
      await own.query(`insert into public.tops_players_preseason3 (id, token, name, tier, matches, best_avg, best_leg, title) values (gen_random_uuid(), 't', 'Hayden', 6, 210, 88.1, 14, 'World Champion')`); }
    // the road to today: Season 3 closed, Season 4 played (its saves and leaderboard as given), then Season 5's migrations as the runbook runs them
    await own.query(sqlf('B_s4_namespace.sql')); await own.query(sqlf('A_close_s3.sql')); await own.query(`select public.tops_season_set('S4_ACTIVE', 'test')`);
    await own.query(sqlf('D_players_s4_read_grant.sql')); await own.query(sqlf('E_players_s4_friends_board.sql')); await own.query(sql5('test/01_beside_s4_as_live.sql'));
    for (const [uid, d] of s4saves) await own.query(`insert into public.tops_saves_s4 (user_id, data, sv) values ($1, $2, $3)`, [uid, d, d.sv || 1]);
    for (const p of s4players) await own.query(`insert into public.tops_players_s4 (id, token, name, tier, matches, wins, avg, best_avg, best_leg, t180, hf, title, trophies) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [p.id, p.token, p.name, p.tier, p.matches, p.wins || 0, p.avg || 0, p.best_avg || 0, p.best_leg || null, p.t180 || 0, p.hf || 0, p.title || '', p.trophies == null ? null : p.trophies]);
    if (before) await before(own);
    if (namespace !== false) await own.query(sql5('B_s5_namespace.sql'));
    if (launch) { await H.files.close(own); if (cards) await H.files.cards(own); await own.query(`select public.tops_season_set('S5_ACTIVE', 'test')`); }
    return own;
  };
  // every call is a web request, as through the live API: the headers say which page sent it. opt.hdr = a Season 5 page (TOPS_LAUNCH.hdr); without it, a Season 4 one
  H.S5 = { hdr: { 'X-Client-Info': 'tops-s5' } };
  H.as = async (uid, kind, name, a, opt) => { const c = new pg.Client({ connectionString: url }); await c.connect();
    try { await c.query(`select set_config('request.headers', $1, false)`, [JSON.stringify(Object.fromEntries(Object.entries(Object.assign({ 'X-Client-Info': 'supabase-js-web/2.49.1' }, opt && opt.hdr)).map(([k, v]) => [k.toLowerCase(), v])))]); if (uid === 'anon') await c.query('set role anon'); else { await c.query('set role authenticated'); await c.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]); }
      if (kind === 'rpc') { const names = Object.keys(a || {}); const r = await c.query(`select public.${name}(${names.map((k, i) => `${k} => $${i + 1}`).join(',')}) as r`, names.map(k => typeof a[k] === 'object' && a[k] !== null ? JSON.stringify(a[k]) : a[k])); return { data: r.rows[0] ? r.rows[0].r : null, error: null }; }
      if (kind === 'sel') { const r = await c.query(`select data, sv from public.${name} where user_id = $1`, [a.v]); return { data: r.rows[0] ? { data: r.rows[0].data, sv: +r.rows[0].sv } : null, error: null }; }
      if (kind === 'rest') { const r = await c.query(a.sql); return { data: r.rows, error: null }; }
    } catch (e) { return { data: null, error: { message: e.message } }; } finally { await c.end(); } };
  H.row = async uid => { const r = (await own.query(`select sv, data from public.tops_saves_s5 where user_id = $1`, [uid])).rows[0]; return r ? { sv: +r.sv, data: r.data } : null; };
  H.otherDevice = async (uid, change) => { const r = await H.row(uid); return H.as(uid, 'rpc', 'tops_save5_put', { p_data: Object.assign({}, r.data, change, { base: r.sv, owner: uid, pn: 'other-device' }) }); };
  H.conflicts = async uid => (await own.query(`select data, reason from public.tops_s5_conflict where user_id = $1 order by id`, [uid])).rows;
  // ---------- pages ----------
  H.open = async (page, qs, init) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); ctxs.push(ctx); const p = await ctx.newPage(); const errs = []; p._errs = errs; allPages.push(p);
    p.on('pageerror', e => errs.push(e.message + ' @' + String(e.stack || '').split('\n').slice(1, 2).join(' ').slice(0, 160)));
    if (pg) await p.exposeFunction('__pg', H.as);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.route(/rpc\/tops_season_now/, async r => { const st = H.season ? await H.season() : null; if (st == null) return r.abort(); return r.fulfill(st === 404 ? { status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' } : { status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(st) }); });   // the release's one question (tc/s5/pick.js): H.season answers, else offline
    await p.addInitScript(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__lsFail && window.__lsFail.test(k)) throw new Error('QuotaExceededError'); return set.call(this, k, v); }; });
    await p.addInitScript(init => { window.TOPS_TESTING = true; try { localStorage.setItem('tops_s3_welcome', '1'); for (const [k, v] of Object.entries(init || {})) if (localStorage.getItem(k) == null) localStorage.setItem(k, v); } catch (e) {} }, init || {});
    await p.goto('file://' + path.join(dir, PAGES[page] || page) + (qs || ''), { timeout: 180000 });
    await p.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await p.waitForTimeout(600); return p; };
  // another page of the same phone (same storage)
  H.tab = async (p0, page, qs) => { const p = await p0.context().newPage(); const errs = []; p._errs = errs; allPages.push(p); p.on('pageerror', e => errs.push(e.message)); if (pg) await p.exposeFunction('__pg', H.as);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await p.addInitScript(() => { window.TOPS_TESTING = true; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__lsFail && window.__lsFail.test(k)) throw new Error('QuotaExceededError'); return set.call(this, k, v); }; });
    await p.goto('file://' + path.join(dir, PAGES[page] || page) + (qs || ''), { timeout: 180000 }); await p.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await p.waitForTimeout(600); return p; };
  H.goto = async (p, page, qs) => { await p.goto('file://' + path.join(dir, PAGES[page] || page) + (qs || ''), { timeout: 180000 }); await p.waitForFunction(() => typeof netSignedIn === 'function' && window.TOPS_LAUNCH !== undefined, null, { timeout: 180000 }); await p.waitForTimeout(800); };
  H.reload = async p => { await p.reload({ timeout: 180000 }); await p.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await p.waitForTimeout(600); };
  H.fake = p => p.evaluate(() => { window.__fail = {}; window.__delay = {}; window.__drop = {}; window.__calls = [];
    const call = async (kind, name, a) => { window.__calls.push(name); if (window.__fail[name] > 0) { window.__fail[name]--; throw new Error('net down'); }
      if (window.__delay[name]) { const d = window.__delay[name]; window.__delay[name] = 0; await new Promise(r => setTimeout(r, d)); }
      const r = await window.__pg(NET.user && NET.user.id, kind, name, a, { hdr: (window.TOPS_LAUNCH && TOPS_LAUNCH.hdr) || null });
      if (window.__drop[name] > 0) { window.__drop[name]--; throw new Error('reply lost'); }   // the server did it; the phone never heard
      return r; };
    NET.sb = { rpc: (n, a) => call('rpc', n, a), from: t => ({ select: () => ({ eq: (c, v) => ({ maybeSingle: () => call('sel', t, { v }) }) }) }), auth: { getSession: async () => ({ data: {} }), signOut: async () => {} } }; });
  H.signIn = (p, uid) => p.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: { full_name: 'Test' } }); for (let i = 0; i < 40 && !(window.TOPS_S4SAVE && TOPS_S4SAVE.active()); i++) await new Promise(r => setTimeout(r, 100)); return TOPS_S4SAVE.state(); }, uid);
  // a career fills itself in for a few seconds after it is first shown (the next opponent, the sponsors, the home) and each fill-in is a save: wait until this device is still and on the server's newest save, so a test's own change is the only one
  H.still = p => p.evaluate(async () => { const sig = () => { const o = JSON.parse(JSON.stringify(save)); ['funnel', 'unsent', 'pn'].forEach(k => delete o[k]); return JSON.stringify(o); }; let was = sig(), n = 0; for (let i = 0; i < 80 && n < 8; i++) { await new Promise(r => setTimeout(r, 250)); const s = TOPS_S4SAVE.state(), now = sig(); if (now === was && !s.inflight && !s.unsent && !s.pendConflict) n++; else { n = 0; was = now; } } return n >= 8; });
  H.level = async (uid, ...ps) => { for (let i = 0; i < 6; i++) { for (const p of ps) { await H.still(p); await p.evaluate(() => TOPS_S4SAVE.pull && TOPS_S4SAVE.pull()); await H.still(p); } const r = await H.row(uid), b = await Promise.all(ps.map(p => p.evaluate(() => save.base))); if (b.every(x => x === r.sv)) return true; } return false; };
  // settled = nothing in flight and nothing unsent, and it stays so for 1.5 s: the game's own fill-ins after a career is first shown are saves too. Up to 25 s
  H.settle = p => p.evaluate(async () => { for (let i = 0, n = 0; i < 250 && n < 15; i++) { const s = TOPS_S4SAVE.state(); n = !s.inflight && (!s.unsent || s.paused || s.stopped || s.behind) && !s.pendConflict ? n + 1 : 0; await new Promise(r => setTimeout(r, 100)); } return TOPS_S4SAVE.state(); });
  H.done = async (passMsg) => {
    for (const p of allPages) if (p._errs.length) f.push('page errors: ' + p._errs.slice(0, 2).join(' | '));
    for (const c of ctxs) { try { await c.close(); } catch (e) {} } try { await b.close(); } catch (e) {}
    if (own) { try { await own.end(); } catch (e) {} } if (admin) { try { await admin.query(`drop database ${dbName} with (force)`); } catch (e) {} try { await admin.end(); } catch (e) {} }
    console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: ' + passMsg); process.exit(f.length ? 1 : 0); };
  H.crash = async e => { if (/^FAILDEP /.test(e.message)) { const skip = !!process.env.TOPS_ALLOW_SKIP; console.log((skip ? 'SKIP: ' : 'FAIL: ') + e.message.slice(8)); try { await b.close(); } catch (x) {} process.exit(skip ? 0 : 1); }
    f.push('crashed: ' + (e.stack || e.message)); return H.done(''); };
  return H;
};
module.exports.U = U;
