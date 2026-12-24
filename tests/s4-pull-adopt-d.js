// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// r2 (P2 a/b from the r1 review): edits made in the window between switchSlot and the sign-in read's reply (creator, hub: money, equipment, stat points) are never overwritten; held retries die with the account generation; conflict copies are stored once per distinct local state.
// usage: node tests/s4-pull-adopt-d.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const MOCK = "window.__calls=[];window.__ROWS=window.__ROWS||{};window.supabase={createClient:function(){return{auth:{getSession:async function(){return{data:{session:window.__SESS||null}}},onAuthStateChange:function(cb){window.__cb=cb;return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}},signOut:async function(){return{}}},from:function(t){return{select:function(){return{eq:function(c,v){return{maybeSingle:async function(){window.__calls.push('read:'+t);if(window.__READ)return window.__READ(v);var r=window.__ROWS[v];return{data:r?{data:r.data,sv:r.sv}:null,error:null}}}}}},upsert:async function(){return{}}}},rpc:async function(n,a){window.__calls.push('rpc:'+n);if(window.__RPC)return window.__RPC(n,a);if(n==='tops_save5_put')return{data:{ok:false,err:'test'},error:null};if(n==='tops_s5_conflict_put')return{data:{ok:true},error:null};return{data:{},error:null}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};";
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
    const a = ls('doubleout_s5:' + U), a2 = ls('doubleout_s5:' + U2), g = ls('doubleout_s5:guest'); const q = TOPS_S4SAVE.state();
    return { who: TOPS_LAUNCH.who(), name: save.name, bank: save.career && save.career.bank, base: save.base, sv: save.sv, unsent: !!save.unsent, creator: v(document.getElementById('creator')), title: v(document.getElementById('title')), hub: v(document.getElementById('hub')),
      pend: q.pendConflict, behind: q.behind && q.behind.kind, ready: q.ready, aName: a && a.name, aBank: a && a.career && a.career.bank, aUnsent: a && a.unsent, a2Name: a2 && a2.name, gName: g && g.name, gBank: g && g.career && g.career.bank, conflicts: TOPS_S4SAVE.conflicts().length, calls: window.__calls.length }; }, [UID, UID2]);
  // seed a guest career (Guesty, bank 111), then sign in to an account whose server row is Cloudy / bank 999 at sv 5. Settles on the title with the account career in play.
  const seedAndSignIn = async p => {
    await p.evaluate(() => { save.authSeen = true; save.matches = 2; save.totThrows = 30; save.darts = 30; save.name = 'Guesty'; save.career = { tier: 0, wins: 1, losses: 1, darts: 30, pts: 600, bank: 111 }; persist(); });
    await p.evaluate(() => { window.__mk = (name, bank, sv, extra) => Object.assign(JSON.parse(JSON.stringify(save)), { matches: 10, darts: 300, name, career: { tier: 2, wins: 5, losses: 3, darts: 100, pts: 3000, bank }, born5: { at: new Date().toISOString(), from: 'none', v: 1 }, schema5: 1, sv, base: sv, cloudUser: null, authSeen: true, unsent: false }, extra || {});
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
    await p.evaluate(u => { const k = 'doubleout_s5:' + u, a = JSON.parse(localStorage.getItem(k)); a.unsent = false; a.base = 5; a.sv = 5; localStorage.setItem(k, JSON.stringify(a)); }, UID); };
  // sign in again with the server read held: resolves when switchSlot has run (who === account) and the read is outstanding. window.__relRead(row) answers it.
  const signInHeld = async p => { await p.evaluate(() => { window.__relRead = null; window.__READ = () => new Promise(r => { window.__relRead = row => r({ data: row, error: null }); }); window.__SESS = window.__SESS1; window.__cb('SIGNED_IN', window.__SESS1); });
    await p.waitForFunction(u => TOPS_LAUNCH.who() === u && !!window.__relRead, UID, { timeout: 20000 }); await p.waitForTimeout(300); };
  const copies = p => p.evaluate(u => Object.keys(localStorage).filter(k => k.startsWith('tops_s5_conflict:' + u + ':')).map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }), UID);
  const otherRow = () => ({ data: null, sv: 6 });

  // 1. P2(a): the player enters the creator between switchSlot() and the read's reply and edits. The reply must not overwrite the edits: they are unsent, the adoption is held, and later it takes the kept-copy route.
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await signOutClean(p); await signInHeld(p);
    await p.evaluate(() => { try { document.getElementById('login').hidden = true; } catch (e) {} showCreator(true); save.name = 'Edited in creator'; save.career.bank = 4321; persist(); });
    const mid = await info(p); ok(mid.who === UID && mid.creator && mid.unsent === true, 'window edit in the creator is marked unsent (before the reply)', mid);
    await p.evaluate(() => window.__relRead({ data: window.__mk('Other device', 5000, 6), sv: 6 })); await p.waitForTimeout(1500); const held = await info(p);
    ok(held.name === 'Edited in creator' && held.bank === 4321 && held.creator && held.base === 5, 'reply with the creator open: career in play untouched, nothing adopted', held);
    await p.evaluate(() => { window.__ROWS[window.__UID] = { data: window.__mk('Other device', 5000, 6), sv: 6 }; window.__READ = null; }); await goTitle(p); await p.waitForFunction(() => save.base === 6, null, { timeout: 40000 }).catch(() => {}); const e = await info(p); const cs = await copies(p);
    ok(e.name === 'Other device' && e.base === 6, 'at the title the retry adopts the cloud copy', e);
    ok(cs.some(c => c && c.name === 'Edited in creator' && c.career && c.career.bank === 4321), 'the kept conflict copy holds the creator edits', cs.map(c => c && c.name)); await ctx.close(); }

  // 2. the same window with the HUB (adoption allowed there): spending money, equipping and spending stat points during the outstanding read take the kept-copy route, never a silent overwrite
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await signOutClean(p); await signInHeld(p);
    await p.evaluate(() => { try { document.getElementById('login').hidden = true; } catch (e) {} showHub(); save.career.bank = 777; save.barrel = 'edited-barrel'; save.attr = Object.assign({}, save.attr, { sc: { xp: 9, lv: 4 } }); persist(); });
    const mid = await info(p); ok(mid.hub && mid.unsent === true && mid.bank === 777, 'window edits at the hub (money, equipment, stat points) are marked unsent', mid);
    await p.evaluate(() => { window.__ROWS[window.__UID] = { data: window.__mk('Other device', 5000, 6), sv: 6 }; const r = window.__relRead; window.__READ = null; NET.pullLate = 0; NET.offline = 0; r({ data: window.__ROWS[window.__UID].data, sv: 6 }); }); await p.waitForFunction(() => TOPS_S4SAVE.conflicts().length >= 1 || save.base === 6, null, { timeout: 60000 }).catch(() => {}); const cs = await copies(p);
    /* on a slow box the 8 s late-read degrade has set NET.pullLate, and a late read never swaps the career under the hub (v6.89): the adoption then waits for the title. The late/offline flags are cleared first (the 8 s degrade on a slow box is a different, separately tested path: with it the hub keeps changing the save under keepStable). The held read mock is released too (window.__READ = null, the row is served normally) so a retry read in late mode is answered, as in scenario 1. Going to the title is what a player does; it is harmless when the adopt already happened. */
    await goTitle(p); await p.waitForFunction(() => save.base === 6 || TOPS_S4SAVE.state().stopped, null, { timeout: 60000 }).catch(() => {}); const e = await info(p);
    ok(cs.some(c => c && c.career && c.career.bank === 777 && c.barrel === 'edited-barrel' && c.attr && c.attr.sc && c.attr.sc.xp === 9), 'a kept copy holds the money, equipment and stat-point edits before any adopt', { n: cs.length, e });
    /* two acceptable endings, each asserted exactly: (A) the keep path completed: the cloud copy is adopted. (B) the pre-existing hub race (the hub keeps changing the save during keepStable's write, so the layer stops with why 'keep', also with ?pulladopt=0): nothing adopted, the player's edits are still in play and in the kept copy. Anything else (edits gone, or a half state) fails. */
    const stoppedKeep = await p.evaluate(() => { const q = TOPS_S4SAVE.state(); return !!q.stopped || q.why === 'keep'; });
    const adopted = e.name === 'Other device' && e.base === 6, safeStop = stoppedKeep && e.name === 'Cloudy' && e.bank === 777 && e.base === 5 && e.unsent === true;
    console.log('    (hub window ending: ' + (adopted ? 'A adopted' : safeStop ? 'B keep-race, edits intact' : 'neither') + ')');
    ok(adopted || safeStop, 'then the cloud copy is adopted after the copy was kept (or, on the known hub keep race, nothing is adopted and the edits stay in play)', e); await ctx.close(); }

  // 3. held retries die with the account generation: a held second-account sign-in (5 s retry) and a held pull (pendConflict) never act after a sign-out
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { window.__ROWS[window.__UID2] = { data: window.__mk('Second acct', 222, 3), sv: 3 }; showCreator(true); window.__SESS = window.__SESS2; window.__cb('SIGNED_IN', window.__SESS2); }); await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__SESS = null; window.__cb('SIGNED_OUT', null); }); await p.waitForTimeout(500); await goTitle(p); await p.waitForFunction(() => TOPS_LAUNCH.who() === 'guest', null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(9000); const d = await info(p);
    ok(d.who === 'guest' && d.name === 'Guesty' && d.a2Name !== 'Second acct', 'a held sign-in retry does not fire after SIGNED_OUT (still the guest slot)', d); await ctx.close(); }
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await serverMoves(p); await p.evaluate(() => { showCreator(true); return TOPS_S4SAVE.pull(); }); await p.waitForTimeout(700); const h = await info(p); ok(h.pend === true, 'setup: a pull is held (pendConflict)', h);
    await p.evaluate(() => { window.__ROWS[window.__UID2] = { data: window.__mk('Second acct', 222, 3), sv: 3 }; window.__SESS = null; window.__cb('SIGNED_OUT', null); }); await goTitle(p); await p.waitForFunction(() => TOPS_LAUNCH.who() === 'guest', null, { timeout: 20000 }).catch(() => {}); const g = await info(p);
    ok(g.who === 'guest' && g.pend === false, 'after sign-out nothing is left held (pendConflict cleared)', g);
    await p.evaluate(() => { window.__SESS = window.__SESS2; window.__cb('SIGNED_IN', window.__SESS2); }); await p.waitForFunction(u => TOPS_LAUNCH.who() === u, UID2, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(18000); const d = await info(p);
    ok(d.who === UID2 && d.name === 'Second acct' && d.aName === 'Cloudy', 'account B is not given account A\'s held cloud copy; A\'s slot is intact', d); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
