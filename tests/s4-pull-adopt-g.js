// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// r4 (b): a real career.next change is caught, a typed name on a blank slot is not (documented), and the retry guards after a blocked sign-out.
// usage: node tests/s4-pull-adopt-g.js [dir]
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
  const signInHeld = async (p, two) => { await p.evaluate(two => { window.__relRead = null; window.__READ = () => new Promise(r => { window.__relRead = row => r({ data: row, error: null }); }); const ss = two ? window.__SESS2 : window.__SESS1; window.__SESS = ss; window.__cb('SIGNED_IN', ss); }, !!two);
    await p.waitForFunction(u => TOPS_LAUNCH.who() === u && !!window.__relRead, two ? UID2 : UID, { timeout: 20000 }); await p.waitForTimeout(300); };
  const copies = p => p.evaluate(u => Object.keys(localStorage).filter(k => k.startsWith('tops_s5_conflict:' + u + ':')).map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }), UID);
  const otherRow = () => ({ data: null, sv: 6 });

  const wnd = p => p.evaluate(() => { try { document.getElementById('login').hidden = true; } catch (e) {} });
  const unblock = p => p.evaluate(() => { Storage.prototype.setItem = window.__orig; });
  const block = p => p.evaluate(() => { window.__orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'doubleout_s5:' + window.__UID) throw new Error('quota'); return window.__orig.apply(this, arguments); }; });
  const blockedSignOut = async p => { await signOutClean(p); await signInHeld(p); await wnd(p); await p.evaluate(() => { save.name = 'Edit one'; persist(); save.unsent = true; }); await block(p);
    await p.evaluate(() => { window.__pr = netSignOut(); window.__relRead({ data: window.__mk('Other device', 5000, 6), sv: 6 }); return window.__pr; }); await unblock(p); await p.evaluate(() => { window.__calls.length = 0; }); };
  const reads = p => p.evaluate(() => window.__calls.filter(c => c === 'read:tops_saves_s5').length);

  // 1. a real change to career.next in the window is progress (a route choice) and is caught; the hub filling next in by itself (baseline had none) is not
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await signOutClean(p); await p.evaluate(u => { const k = 'doubleout_s5:' + u, a = JSON.parse(localStorage.getItem(k)); a.career.next = { id: 'orig' }; localStorage.setItem(k, JSON.stringify(a)); }, UID); await signInHeld(p); await wnd(p);
    const r = await p.evaluate(() => { persist(); const u0 = !!save.unsent; save.career.next = { id: 'changed' }; persist(); return { u0, u1: !!save.unsent, next: save.career.next }; }); ok(r.u0 === false && r.u1 === true, 'baseline had a next opponent: changing it is marked unsent (u0 false, u1 true)', r); await ctx.close(); }

  // 2. a real edit on a BLANK slot (no career yet). Chosen and documented behaviour: not marked. Nothing but a typed name exists to lose, and the cloud career wins; once a career exists in the window, edits are marked (see e: blank/had gate)
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(u2 => { localStorage.removeItem('doubleout_s5:' + u2); window.__ROWS[window.__UID2] = { data: window.__mk('Second acct', 222, 3), sv: 3 }; }, UID2); await signInHeld(p, true); await wnd(p);
    const r = await p.evaluate(() => { save.name = 'Typed name'; persist(); const u0 = !!save.unsent; save.career = { tier: 0, wins: 0, losses: 0, darts: 0, pts: 0, bank: 50 }; save.matches = 1; persist(); return { u0, u1: !!save.unsent }; });
    ok(r.u0 === false, 'blank slot: a typed name alone is not marked (documented)', r); ok(r.u1 === true, 'blank slot: once a career exists in the window, edits are marked', r); await ctx.close(); }

  // 3. the 5 s retry armed by a blocked sign-out re-runs the superseded sign-in only while it still applies (same account, same generation, still signed in). netSignedIn/netSignOut clear the timer, so
  //    the callback itself is captured when it is armed and driven directly with the state changed WITHOUT calling those: only the callback's own guards can stop it. A control run proves the callback does fire.
  const captured = async p => { await p.evaluate(() => { window.__tm = []; window.__cap = true; const o = window.setTimeout; if (!window.__stWrapped) { window.__stWrapped = true; window.setTimeout = function (f, d) { if (window.__cap && d === 5000) { window.__tm.push(f); return o.call(this, () => {}, d); } return o.apply(this, arguments); }; } });
    await blockedSignOut(p); await p.evaluate(() => { window.__cap = false; }); const n = await p.evaluate(() => window.__tm.length); return n; };
  const spy = p => p.evaluate(() => { window.__nsi = 0; window.__nsi0 = netSignedIn; netSignedIn = function () { window.__nsi++; return Promise.resolve(); }; });
  for (const c of ['control', 'account switched', 'signed out', 'generation changed']) { const { p, ctx } = await open(''); await seedAndSignIn(p); const n = await captured(p); ok(n >= 1, c + ': the retry was armed (captured ' + n + ')', { n }); await spy(p);
    await p.evaluate(c => { if (c === 'account switched') NET.user = { id: window.__UID2 }; else if (c === 'signed out') NET.user = null; else if (c === 'generation changed') TOPS_S4SAVE.invalidate(); window.__tm[window.__tm.length - 1](); }, c); await p.waitForTimeout(300); const nsi = await p.evaluate(() => window.__nsi);
    if (c === 'control') ok(nsi === 1, 'control: with nothing changed the retry callback runs the sign-in again', { nsi }); else ok(nsi === 0, c + ': the retry callback does nothing (its guard holds)', { nsi }); await ctx.close(); }
  // 3c. no double sign-in: after the block the sign-in is run exactly once more, and the old callback fired again afterwards adds nothing
  { const { p, ctx } = await open(''); await seedAndSignIn(p); const n = await captured(p); await p.evaluate(() => { window.__READ = null; window.__ROWS[window.__UID] = { data: window.__mk('Other device', 5000, 6), sv: 6 }; const f = window.__tm[window.__tm.length - 1]; window.__f = f; f(); }); await goTitle(p);
    await p.waitForFunction(() => TOPS_S4SAVE.state().ready, null, { timeout: 45000 }).catch(() => {}); const n1 = await reads(p); await p.evaluate(() => window.__f()); await p.waitForTimeout(6000); const n2 = await reads(p); const d = await info(p);
    ok(d.ready === true && d.who === UID && n1 === 1 && n2 === 1, 'the superseded sign-in completes once; the stale callback fired again adds no read', { n, n1, n2, d }); await ctx.close(); }

  // 4. a sign-out with healthy storage and a gap edit: the account slot is written unsent, and the next sign-in keeps the edit (the older cloud copy does not replace it)
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { save.unsent = false; save.base = 5; save.sv = 5; clearTimeout(NET.pushT); });
    await p.evaluate(() => { window.__pr = netSignOut(); save.career.bank = 4242; persist(); return window.__pr; }); await p.waitForFunction(() => TOPS_LAUNCH.who() === 'guest', null, { timeout: 30000 }).catch(() => {});
    const a = await p.evaluate(u => { try { const x = JSON.parse(localStorage.getItem('doubleout_s5:' + u)); return { bank: x.career.bank, unsent: x.unsent }; } catch (e) { return null; } }, UID); ok(a && a.bank === 4242 && a.unsent === true, 'account slot holds the gap edit as unsent', a);
    await p.evaluate(() => { window.__READ = null; window.__SESS = window.__SESS1; window.__cb('SIGNED_IN', window.__SESS1); }); await p.waitForFunction(u => TOPS_LAUNCH.who() === u && TOPS_S4SAVE.state().ready, UID, { timeout: 45000 }).catch(() => {}); const d = await info(p);
    ok(d.who === UID && d.bank === 4242, 'the next sign-in keeps the edit (the cloud copy at the same version does not replace it)', d); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
