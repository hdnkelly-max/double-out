// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// r3: the sign-in window's unsent marking (adopt re-baselines, housekeeping on a blank slot is not progress, a blocked sign-out keeps the window and its retry, ?pulladopt=0 turns it off, account B never inherits A's baseline).
// usage: node tests/s4-pull-adopt-e.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const MOCK = "window.__calls=[];window.__ROWS=window.__ROWS||{};window.supabase={createClient:function(){return{auth:{getSession:async function(){return{data:{session:window.__SESS||null}}},onAuthStateChange:function(cb){window.__cb=cb;return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}},signOut:async function(){return{}}},from:function(t){return{select:function(){return{eq:function(c,v){return{maybeSingle:async function(){window.__calls.push('read:'+t);if(window.__READ)return window.__READ(v);var r=window.__ROWS[v];return{data:r?{data:r.data,sv:r.sv}:null,error:null}}}}}},upsert:async function(){return{}}}},rpc:async function(n,a){window.__calls.push('rpc:'+n);if(window.__RPC)return window.__RPC(n,a);if(n==='tops_save4_put')return{data:{ok:false,err:'test'},error:null};if(n==='tops_s4_conflict_put')return{data:{ok:true},error:null};return{data:{},error:null}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};";
const UID = 'c3b1f2a4-5d6e-4f70-8a91-b2c3d4e5f607', UID2 = 'd4c2a3b5-6e7f-4a81-9ba2-c3d4e5f60718';
const mkSess = (id, name) => ({ user: { id, email: name + '@b.c', user_metadata: { name } } });
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.json$/.test(u) ? 'application/json' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--proxy-server=http://127.0.0.1:9'] }); const fail = [];
  const ok = (c, m, d) => { if (!c) fail.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 500) : '')); else console.log('ok  ' + m); };
  const open = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.TOPS_TESTING = true; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.addInitScript(m => { (0, eval)(m); }, MOCK); await p.addInitScript(([u, u2, s1, s2]) => { window.__UID = u; window.__UID2 = u2; window.__SESS1 = s1; window.__SESS2 = s2; }, [UID, UID2, mkSess(UID, 'Test'), mkSess(UID2, 'Other')]);
    await p.route(/supabase\.co|googleapis|gstatic|youtube|jsdelivr/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000, waitUntil: 'commit' }); await p.waitForFunction(() => window.TOPS_BOOTEND && window.TOPS_S4SAVE, null, { timeout: 150000 }); await p.waitForTimeout(800); return { p, ctx, errs }; };
  // what the page holds: the career in play, the screens, the slots
  const info = p => p.evaluate(([U, U2]) => { const v = e => !!e && !e.hidden && getComputedStyle(e).display !== 'none'; const ls = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    const a = ls('doubleout_s4:' + U), a2 = ls('doubleout_s4:' + U2), g = ls('doubleout_s4:guest'); const q = TOPS_S4SAVE.state();
    return { who: TOPS_LAUNCH.who(), name: save.name, bank: save.career && save.career.bank, base: save.base, sv: save.sv, unsent: !!save.unsent, creator: v(document.getElementById('creator')), title: v(document.getElementById('title')), hub: v(document.getElementById('hub')),
      pend: q.pendConflict, behind: q.behind && q.behind.kind, ready: q.ready, aName: a && a.name, aBank: a && a.career && a.career.bank, aUnsent: a && a.unsent, a2Name: a2 && a2.name, gName: g && g.name, gBank: g && g.career && g.career.bank, conflicts: TOPS_S4SAVE.conflicts().length, calls: window.__calls.length }; }, [UID, UID2]);
  // seed a guest career (Guesty, bank 111), then sign in to an account whose server row is Cloudy / bank 999 at sv 5. Settles on the title with the account career in play.
  const seedAndSignIn = async p => {
    await p.evaluate(() => { save.authSeen = true; save.matches = 2; save.totThrows = 30; save.darts = 30; save.name = 'Guesty'; save.career = { tier: 0, wins: 1, losses: 1, darts: 30, pts: 600, bank: 111 }; persist(); });
    await p.evaluate(() => { window.__mk = (name, bank, sv, extra) => Object.assign(JSON.parse(JSON.stringify(save)), { matches: 10, darts: 300, name, career: { tier: 2, wins: 5, losses: 3, darts: 100, pts: 3000, bank }, born4: { at: new Date().toISOString(), from: 'none', v: 1 }, schema4: 1, sv, base: sv, cloudUser: null, authSeen: true, unsent: false }, extra || {});
      window.__ROWS[window.__UID] = { data: window.__mk('Cloudy', 999, 5), sv: 5 }; window.__SESS = window.__SESS1; return netBoot(); });
    await p.waitForFunction(u => TOPS_LAUNCH.who() === u && save.name === 'Cloudy', UID, { timeout: 90000 });
    await p.waitForTimeout(1500); await p.evaluate(() => { try { showScreen(null); } catch (e) {} const m = document.getElementById('msg'); if (m) m.hidden = true; showTitle(); }); await p.waitForFunction(() => !NET.playerOn(), null, { timeout: 30000 }).catch(() => {});
    await p.evaluate(() => { clearTimeout(NET.pushT); save.unsent = false; save.base = 5; save.sv = 5; }); await p.waitForTimeout(400); };
  // the other device moves the server row on (sv 6): name 'Other device', bank 5000
  const serverMoves = p => p.evaluate(() => { window.__ROWS[window.__UID] = { data: window.__mk('Other device', 5000, 6), sv: 6 }; });
  const goTitle = p => p.evaluate(() => { try { showScreen(null); } catch (e) {} for (const id of ['msg']) { const m = document.getElementById(id); if (m) m.hidden = true; } showTitle(); });
  const settle = (p, ms) => p.waitForTimeout(ms || 700);

  // sign out (back to the guest slot) and clear the account slot's unsent mark: a clean, synced account slot (base 5) for the next sign-in
  const signOutClean = async p => { await p.evaluate(() => { window.__SESS = null; window.__cb('SIGNED_OUT', null); });
    /* the game waits with a signed-out switch while a full screen is up (its own 'Your guest career is safe' note can open late on a slow box): back to the title, as the player's Continue would, until it has switched */
    for (let i = 0; i < 120 && !(await p.evaluate(() => TOPS_LAUNCH.who() === 'guest')); i++) { if (await p.evaluate(() => !!(NET.playerOn && NET.playerOn()))) await goTitle(p); await p.waitForTimeout(500); }
    await p.waitForFunction(() => TOPS_LAUNCH.who() === 'guest', null, { timeout: 5000 }).catch(async () => { throw new Error('signed-out switch never ran: ' + JSON.stringify(await p.evaluate(() => ({ playerOn: !!NET.playerOn(), user: !!NET.user, fail: NET.soFail, signedOut: NET.signedOut, up: ['login', 'title', 'hub', 'creator', 'lesson', 'friends', 'shop', 'skills', 'result', 'perk', 'msg', 'rbApp'].filter(i => { const e = document.getElementById(i); return e && !e.hidden; }), msg: (document.getElementById('msg') || {}).innerText }))).slice(0, 500)); });
    await p.evaluate(u => { const k = 'doubleout_s4:' + u, a = JSON.parse(localStorage.getItem(k)); a.unsent = false; a.base = 5; a.sv = 5; localStorage.setItem(k, JSON.stringify(a)); }, UID); };
  // sign in again with the server read held: resolves when switchSlot has run (who === account) and the read is outstanding. window.__relRead(row) answers it.
  const signInHeld = async (p, two) => { await p.evaluate(two => { window.__relRead = null; window.__READ = () => new Promise(r => { window.__relRead = row => r({ data: row, error: null }); }); const ss = two ? window.__SESS2 : window.__SESS1; window.__SESS = ss; window.__cb('SIGNED_IN', ss); }, !!two);
    await p.waitForFunction(u => TOPS_LAUNCH.who() === u && !!window.__relRead, two ? UID2 : UID, { timeout: 20000 }); await p.waitForTimeout(300); };
  const copies = p => p.evaluate(u => Object.keys(localStorage).filter(k => k.startsWith('tops_s4_conflict:' + u + ':')).map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }), UID);
  const otherRow = () => ({ data: null, sv: 6 });

  const wnd = p => p.evaluate(() => { try { document.getElementById('login').hidden = true; } catch (e) {} });
  // a REAL career in an account's slot, made by the game itself (newCareer, the hub): the game's own migrations have nothing left to add to it, so a write in the window that changes nothing compares equal. Synced (base/sv 3, row on the server), no next opponent. The page's own (guest) save is wiped after, so no guest question is asked.
  const realSlot = (p, uid, name, bank) => p.evaluate(([u, n, bk]) => { newCareer(); showHub(); persist(); const s = JSON.parse(JSON.stringify(save)); s.name = n; s.career.bank = bk; if (s.career.circuit) s.career.circuit.bank = bk; delete s.career.next; s.base = 3; s.sv = 3; s.unsent = false; delete s.reset4; delete s.cloudUser;
    localStorage.setItem('doubleout_s4:' + u, JSON.stringify(s)); window.__ROWS[u] = { data: JSON.parse(JSON.stringify(s)), sv: 3 }; window.__preset = JSON.parse(JSON.stringify(s)); save.career = null; save.matches = 0; delete save.reset4; persist(); showTitle(); }, [uid, name, bank]);
  const deepDiff = p => p.evaluate(() => { const o = []; const w = (a, b, pa) => { if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) w(a[k], b[k], pa ? pa + '.' + k : k); } else if (JSON.stringify(a) !== JSON.stringify(b)) o.push(pa); }; w(window.__preset, save, ''); return o.filter(x => !/^(funnel|sv|base|unsent|authSeen|cloudUser|owner|pn|reset4)$/.test(x)); });
  // 1. adopt re-baselines: after a clean adopt in the window, the migrations and the hub's own writes are not marked unsent, so a later cross-device pull is a clean adopt (no kept copy)
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await signOutClean(p); await signInHeld(p); await wnd(p); await goTitle(p);
    await p.evaluate(() => { const f0 = persist; let was = JSON.stringify(save); window.__who = []; window.persist = persist = function () { const now = JSON.stringify(save), o = JSON.parse(was), d = Object.keys(save).filter(k => JSON.stringify(save[k]) !== JSON.stringify(o[k])).concat(Object.keys(save.career || {}).filter(k => JSON.stringify(save.career[k]) !== JSON.stringify((o.career || {})[k])).map(k => 'career.' + k)); was = now; window.__who.push([save.base, TOPS_S4SAVE.active(), d.join(), String(new Error().stack).split('\n').slice(2, 6).map(x => x.trim().replace(/\(?file:.*\/|\(?http.*\//, '')).join(' < ')]); return f0.apply(this, arguments); }; });
    await p.evaluate(() => window.__relRead({ data: window.__mk('Other device', 5000, 6), sv: 6 })); await p.waitForFunction(() => save.base === 6, null, { timeout: 40000 }).catch(() => {});
    const u0 = await p.evaluate(() => ({ unsent: !!save.unsent, ready: TOPS_S4SAVE.state().ready })); await p.waitForTimeout(1500); const a = await info(p);
    console.log('    writes after the adopt ' + JSON.stringify(await p.evaluate(() => window.__who)));
    ok(a.name === 'Other device' && a.base === 6 && a.conflicts === 0, 'clean sign-in adopt in the window: adopted, no kept copy', a); ok(u0.unsent === false, 'right after the adopt the migration/hub writes are not marked unsent', { wrote: await p.evaluate(() => window.__who.slice(-6)), u0 });
    // the failing sequence itself: the title's level line (tc/s4set1.js lvName) reads the career a moment after the adopt, whenever the page gets to it. A career from before the XP fix gets its one-off XP on the first such read, and that used to mark it unsent
    { const v = await p.evaluate(() => { save.unsent = false; const n = window.__who.length, xp = save.career.v3 && save.career.v3.s3xp; TOPS_S3.view(); return { unsent: !!save.unsent, wrote: window.__who.length - n, xp }; }); ok(v.unsent === false && v.wrote === 0 && v.xp === 1, 'the title reading the level after the adopt finds nothing left to write', v); }
    await p.evaluate(() => { window.__READ = null; window.__ROWS[window.__UID] = { data: window.__mk('Third device', 7000, 7), sv: 7 }; save.unsent = false; clearTimeout(NET.pushT); showTitle(); }); await p.evaluate(() => TOPS_S4SAVE.pull()); await p.waitForFunction(() => save.base === 7, null, { timeout: 20000 }).catch(() => {}); const b2 = await info(p); const v7 = await p.evaluate(() => { TOPS_S3.view(); return !!save.unsent; }); ok(v7 === false && b2.unsent === false, 'the same after a pull while signed in', { v7, b2: b2.unsent });
    ok(b2.name === 'Third device' && b2.conflicts === 0, 'a later cross-device pull is a clean adopt (no kept copy)', { b2, wrote: await p.evaluate(() => window.__who.slice(-8)) }); await ctx.close(); }

  // 2. a fresh (blank) account slot with an existing cloud row: housekeeping writes at the title and hub are not progress: nothing marked unsent, no kept copy, the cloud copy adopted cleanly
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(u2 => { localStorage.removeItem('doubleout_s4:' + u2); window.__ROWS[window.__UID2] = { data: window.__mk('Second acct', 222, 3), sv: 3 }; }, UID2);
    await signInHeld(p, true); await wnd(p); const pre = await p.evaluate(() => { showTitle(); persist(); const t = !!save.unsent; save.hubSeen = true; save.dailyShown = '2026-12-13'; persist(); return { t, h: !!save.unsent, career: !!save.career };   /* a blank slot has no hub (it needs a career): housekeeping flags written after the title are the stand-in */ });
    ok(pre.t === false && pre.h === false, 'blank slot: title housekeeping persists and flag writes are not marked unsent', pre);
    await goTitle(p); await p.evaluate(() => window.__relRead({ data: window.__mk('Second acct', 222, 3), sv: 3 })); await p.waitForFunction(u => save.name === 'Second acct' && TOPS_LAUNCH.who() === u, UID2, { timeout: 40000 }).catch(() => {}); const e = await info(p);
    ok(e.name === 'Second acct' && e.bank === 222 && e.base === 3 && e.conflicts === 0, 'blank slot + cloud row: adopted cleanly (the cloud career is in play), no kept copy', e); await ctx.close(); }
  // 2b. a slot WITH a real career: opening the title and the hub with no player edits. Prints what the game changes by itself (the list is the evidence); marked unsent only if something other than career.next changed
  /* ?authguard=0: with it on, a sign-in read held for 8 s degrades to the late-read mode (NET.pullLate), which marks EVERY persist unsent by itself; these two tests measure the window's own marking, so the degrade is off */
  { const { p, ctx } = await open('?authguard=0'); await realSlot(p, UID, 'Real career', 321); await p.evaluate(() => { window.__READ = () => new Promise(r => { window.__relRead = row => r({ data: row, error: null }); }); window.__SESS = window.__SESS1; window.__cb('SIGNED_IN', window.__SESS1); });
    await p.waitForFunction(u => TOPS_LAUNCH.who() === u && !!window.__relRead, UID, { timeout: 20000 }); await p.waitForTimeout(300); await wnd(p);
    const t = await p.evaluate(() => { showTitle(); return { u: !!save.unsent }; }); const td = await deepDiff(p); const h = await p.evaluate(() => { showHub(); return { u: !!save.unsent }; }); const hd = await deepDiff(p);
    ok(t.u === false && td.every(x => x === 'sp'), 'real career slot: the title changes nothing but the sponsor set (sp) and marks nothing', { t, td });
    ok(hd.every(x => ['sp', 'career.next', 'career.home'].includes(x)), 'real career slot: the keys the hub changes by itself are only sp, career.next, career.home (measured)', { hd }); ok(h.u === false, 'real career slot: opening the hub with no edits does not mark unsent', { h, hd }); await ctx.close(); }

  // 3. a BLOCKED sign-out while a sign-in read is outstanding: still signed in, the window keeps marking edits, and the sign-in is run again (not left ready=false with no retry)
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await signOutClean(p); await signInHeld(p); await wnd(p);
    await p.evaluate(() => { showCreator(true); save.name = 'Edit one'; persist(); window.__orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'doubleout_s4:' + window.__UID) throw new Error('quota'); return window.__orig.apply(this, arguments); }; return netSignOut(); }); await p.waitForTimeout(800);
    await p.evaluate(() => { Storage.prototype.setItem = window.__orig; }); const mid = await info(p); ok(mid.who === UID && mid.name === 'Edit one', 'blocked sign-out: still signed in on the account slot with the edit', mid);
    await p.evaluate(() => { save.name = 'Edit two'; persist(); }); const m2 = await info(p); ok(m2.unsent === true, 'an edit made after the blocked sign-out is still marked unsent (the window follows the new generation)', m2);
    await p.evaluate(() => { window.__READ = null; window.__ROWS[window.__UID] = { data: window.__mk('Other device', 5000, 6), sv: 6 }; }); await goTitle(p);
    await p.waitForFunction(() => TOPS_S4SAVE.state().ready && save.base === 6, null, { timeout: 45000 }).catch(() => {}); const e = await info(p); const cs = await copies(p);
    ok(e.ready === true && e.base === 6 && cs.some(c => c && c.name === 'Edit two'), 'the superseded sign-in is run again: the layer is ready, and the edits were kept before the cloud copy was adopted', { e, n: cs.map(c => c && c.name) }); await ctx.close(); }

  // 4. kill switch: ?pulladopt=0 has none of the window marking (old behaviour: an edit in the window is not unsent)
  { const { p, ctx } = await open('?pulladopt=0'); await seedAndSignIn(p); await signOutClean(p); await signInHeld(p); await wnd(p);
    const m = await p.evaluate(() => { showHub(); save.career.bank = 777; persist(); return { u: !!save.unsent, bank: save.career.bank }; }); ok(m.u === false && m.bank === 777, '?pulladopt=0: a window edit is not marked unsent (old behaviour)', m); await ctx.close(); }

  // 5. A -> B: B's window uses B's own baseline, never A's. Both slots hold REAL careers that differ; A is edited in its window, A signs out, B signs in
  { const { p, ctx } = await open(''); await realSlot(p, UID2, 'Second acct', 222); await seedAndSignIn(p); await signOutClean(p); await signInHeld(p); await wnd(p); await p.evaluate(() => { save.career.bank = 31337; save.name = 'A edited'; persist(); });
    const aMarked = await p.evaluate(() => !!save.unsent); ok(aMarked === true, 'setup: A\'s window edit is marked', { aMarked });
    await p.evaluate(() => { window.__SESS = null; window.__cb('SIGNED_OUT', null); }); await p.waitForFunction(() => TOPS_LAUNCH.who() === 'guest', null, { timeout: 30000 }).catch(() => {});
    await signInHeld(p, true); await wnd(p);
    await p.evaluate(() => { NET.pullLate = 0; NET.offline = 0; });   /* A's held read degraded to the late-read mode, which stays set until a sign-in completes; B's window is measured without it (the late mode marks every persist unsent by itself) */
    const r = await p.evaluate(() => { persist(); const u1 = !!save.unsent; save.career.bank = 5; persist(); return { who: TOPS_LAUNCH.who(), u1, u2: !!save.unsent, name: save.name, a: (() => { try { const a = JSON.parse(localStorage.getItem('doubleout_s4:' + window.__UID)); return { bank: a.career.bank, name: a.name }; } catch (e) { return null; } })() }; });
    ok(r.who === UID2 && r.name === 'Second acct' && r.a && r.a.bank === 31337 && r.a.name === 'A edited', 'B is in play on its own career, A\'s edited career sits in A\'s slot (the two baselines differ)', r);
    ok(r.u1 === false, 'account B in its window: a write with no change is not marked by A\'s baseline', r); ok(r.u2 === true, 'and B\'s own real edit is marked (the mechanism is live for B)', r); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
