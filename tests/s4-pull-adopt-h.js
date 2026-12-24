// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// r2 (P2 a/b from the r1 review): edits made in the window between switchSlot and the sign-in read's reply (creator, hub: money, equipment, stat points) are never overwritten; held retries die with the account generation; conflict copies are stored once per distinct local state.
// usage: node tests/s4-pull-adopt-h.js [dir]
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
  const signInHeld = async p => { await p.evaluate(() => { window.__relRead = null; window.__READ = () => new Promise(r => { window.__relRead = row => r({ data: row, error: null }); }); window.__SESS = window.__SESS1; window.__cb('SIGNED_IN', window.__SESS1); });
    await p.waitForFunction(u => TOPS_LAUNCH.who() === u && !!window.__relRead, UID, { timeout: 20000 }); await p.waitForTimeout(300); };
  const copies = p => p.evaluate(u => Object.keys(localStorage).filter(k => k.startsWith('tops_s4_conflict:' + u + ':')).map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }), UID);
  const otherRow = () => ({ data: null, sv: 6 });

  // 4. P2(b): bouncing creator <-> title while a pull keeps the local copy stores that copy once per distinct local state, not once per retry. The 'creator' is un-hidden by the mock (no save change), so the count is exact.
  for (const serverHolds of [false, true]) { const { p, ctx } = await open(''); await seedAndSignIn(p);
    await p.evaluate(sh => { window.__bounce = 4; window.__RPC = (n) => { if (n === 'tops_s4_conflict_put') { if (window.__bounce > 0) { window.__bounce--; document.getElementById('creator').hidden = false; } return { data: { ok: sh }, error: null }; } return n === 'tops_save4_put' ? { data: { ok: false, err: 'test' }, error: null } : { data: {}, error: null }; }; save.career.bank = 2468; persist(); }, serverHolds);
    const cnt = async () => (await copies(p)).filter(c => c && c.career && c.career.bank === 2468).length; await serverMoves(p);
    for (let i = 0; i < 4; i++) { await goTitle(p); await p.evaluate(() => TOPS_S4SAVE.pull()); await p.waitForTimeout(1200); }
    await goTitle(p); await p.waitForTimeout(500); const n1 = await cnt(); const puts = await p.evaluate(() => window.__calls.filter(c => c === 'rpc:tops_s4_conflict_put').length);
    if (n1 !== 1) { const cs = (await copies(p)).filter(c => c && c.career && c.career.bank === 2468), diff = (a, b, at, out) => { const ks = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]); for (const k of ks) { const x = (a || {})[k], y = (b || {})[k]; if (JSON.stringify(x) === JSON.stringify(y)) continue; if (x && y && typeof x === 'object' && typeof y === 'object') diff(x, y, at + '.' + k, out); else out.push(at + '.' + k + ': ' + String(JSON.stringify(x)).slice(0, 60) + ' -> ' + String(JSON.stringify(y)).slice(0, 60)); } return out; };
      console.log('copies differ in: ' + cs.slice(1).map(c => diff(cs[0], c, 'save', []).slice(0, 12).join(' | ')).join(' ## ')); }   // which part of the save changed under the bounce
    ok(n1 === 1, (serverHolds ? "server-held (':s')" : 'local-only (' + "':l')") + ' copy: four creator<->title bounces store the state exactly once', { n1, puts });
    if (serverHolds) ok(puts === 1, 'a copy the server already holds is not sent again on the next retry', { puts });
    await p.evaluate(() => { window.__bounce = 0; }); await p.evaluate(() => TOPS_S4SAVE.pull()); await p.waitForTimeout(1500); const e = await info(p); const n2 = await cnt();
    ok(e.name === 'Other device' && n2 === 1, 'and the cloud copy is still adopted once the bouncing stops', { e, n2 }); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
