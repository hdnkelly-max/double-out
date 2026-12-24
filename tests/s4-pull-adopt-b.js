// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// part 2 of 3: the push-stale reconcile path, 'use cloud', the ?pulladopt=0 kill switch, and the static check that every adopt() call site sits behind adoptHeld().
// usage: node tests/s4-pull-adopt-b.js [dir]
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

  // 5. the push-stale path (reconcile) is guarded too: the server answers 'stale' to a push while the creator is open
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { window.__other = window.__mk('Other device', 5000, 6); window.__ROWS[window.__UID] = { data: window.__other, sv: 6 }; window.__RPC = (n) => n === 'tops_save5_put' ? { data: { ok: false, err: 'stale', sv: 6, data: window.__other }, error: null } : n === 'tops_s5_conflict_put' ? { data: { ok: true }, error: null } : { data: {}, error: null }; showCreator(true); save.career.bank = 1234; persist(); });
    await p.evaluate(() => TOPS_S4SAVE.pushNow()); await settle(p, 1200); const d = await info(p);
    ok(d.name === 'Cloudy' && d.bank === 1234 && d.base === 5 && d.creator, 'push answered stale while the creator is open: reconcile adopts nothing', d); await goTitle(p); await p.waitForTimeout(17000); const e = await info(p);
    ok(e.name === 'Other device' && e.base === 6 && e.conflicts >= 1, 'then at the title the pending conflict adopts (copy kept first)', e); await ctx.close(); }

  // 6. use cloud copy (the behind way out): refused while an away screen other than its own question is open, runs from its own msg
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await serverMoves(p); await p.evaluate(() => { TOPS_S4SAVE._enterBehind('older', 4); showCreator(true); }); const r = await p.evaluate(() => TOPS_S4SAVE.useCloud()); const d = await info(p);
    ok(r && r.ok === false && r.why === 'busy' && d.name === 'Cloudy' && d.base === 5, 'useCloud() with the creator open: refused, nothing replaced', { r, d }); await goTitle(p); const r2 = await p.evaluate(() => TOPS_S4SAVE.useCloud()); const e = await info(p);
    ok(r2 && r2.ok === true && e.name === 'Other device', 'useCloud() at the title still works', { r2, e });
    // from its own confirm dialog (msg open): allowed
    await p.evaluate(() => { window.__ROWS[window.__UID] = { data: window.__mk('Third', 7000, 8), sv: 8 }; TOPS_S4SAVE._enterBehind('older', 4); showMsg({ from: 'Jonno', lines: ['confirm'], replies: [['Yes', 'yes']] }, () => {}); }); const r3 = await p.evaluate(() => TOPS_S4SAVE.useCloud()); const f = await info(p);
    ok(r3 && r3.ok === true && f.name === 'Third', 'useCloud() from its own confirm message is not blocked by that message', { r3, f }); await ctx.close(); }

  // 7. kill switch: ?pulladopt=0 restores the old behaviour (adopts under the creator)
  { const { p, ctx } = await open('?pulladopt=0'); await seedAndSignIn(p); await p.evaluate(() => showCreator(true)); await serverMoves(p); await p.evaluate(() => TOPS_S4SAVE.pull()); await settle(p, 900); const d = await info(p);
    ok(d.name === 'Other device' && d.base === 6 && d.creator, '?pulladopt=0: old behaviour (adopts while the creator is open)', d); await ctx.close(); }

  // 12. static lock-in: every adopt() call site in the save layer is preceded by the shared guard (held), so a new adoption path cannot be added without it
  { const src = fs.readFileSync(path.join(dir, 'tc/rollover.js'), 'utf8'); const calls = []; const re = /[^.\w]adopt\(/g; let m; while ((m = re.exec(src))) { if (/function\s+$/.test(src.slice(Math.max(0, m.index - 12), m.index + 1))) continue; calls.push(m.index); }
    const bad = calls.filter(i => !/adoptHeld\(/.test(src.slice(Math.max(0, i - 900), i))); ok(calls.length === 6 && bad.length === 0, 'static: all ' + calls.length + ' adopt() call sites sit behind adoptHeld()', { calls: calls.length, bad: bad.map(i => src.slice(i, i + 60)) }); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
