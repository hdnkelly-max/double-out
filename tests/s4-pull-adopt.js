// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// part 1 of 3: an ordinary pull() on every away screen, the creator with edits unsent, a match, the title and the hub (one page).
// usage: node tests/s4-pull-adopt.js [dir]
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

  // 1-4 on ONE page (one sign-in, the server row moves on one sv at a time). cur = the career name this device holds; each step moves the server to a new name.
  { const { p, ctx } = await open(''); await seedAndSignIn(p); let cur = 'Cloudy', sv = 5;
    const next = async () => { sv++; const nm = 'Other ' + sv; await p.evaluate(([n, v]) => { window.__ROWS[window.__UID] = { data: window.__mk(n, 5000 + v, v), sv: v }; }, [nm, sv]); return nm; };
    const pullIt = async ms => { await p.evaluate(() => TOPS_S4SAVE.pull()); await settle(p, ms || 700); return info(p); };
    // 1. ordinary pull() while an away screen is open, nothing unsent: the career in play is not replaced; leaving to the title lets the pull adopt
    for (const id of ['creator', 'friends', 'shop', 'skills', 'result', 'perk', 'msg']) { await goTitle(p); await p.evaluate(() => { save.unsent = false; clearTimeout(NET.pushT); }); const nm = await next();
      await p.evaluate(id => { const f = { creator: () => showCreator(true), friends: () => showScreen('friends'), shop: () => showScreen('shop'), skills: () => showScreen('skills'), result: () => showScreen('result'), perk: () => showScreen('perk'), msg: () => showMsg({ from: 'Test', lines: ['An away screen'], replies: [['OK', 'ok']] }, () => {}) }; f[id](); }, id);
      const vis = await p.evaluate(id => { const e = document.getElementById(id); return !!e && !e.hidden; }, id); ok(vis, id + ': the screen is open', vis);
      await p.evaluate(() => { save.unsent = false; }); const d = await pullIt();
      ok(d.name === cur && d.base === sv - 1 && d.who === UID, id + ': pull() while open does NOT adopt the cloud copy (career, base unchanged)', d); ok(d.pend === true, id + ': the cloud copy waits (pendConflict)', d);
      await goTitle(p); const e = await pullIt(900); ok(e.name === nm && e.base === sv && e.pend === false, id + ': back at the title the waiting copy is adopted', e); cur = nm; }
    // 2. the creator open with edits UNSENT: the edits are kept (no adoption, no conflict copy taken under the open form) until the title, where the existing conflict rule runs
    { await goTitle(p); await p.evaluate(() => { save.unsent = false; clearTimeout(NET.pushT); }); const nm = await next(); await p.evaluate(() => { showCreator(true); save.name = 'Edited in creator'; persist(); }); const pre = await info(p); const c0 = pre.conflicts;
      ok(pre.unsent === true && pre.creator, 'setup: creator open, edit unsent', pre); const d = await pullIt();
      ok(d.name === 'Edited in creator' && d.unsent === true && d.base === sv - 1 && d.conflicts === c0, 'creator + unsent edit: pull() adopts nothing and stores no conflict copy yet', d);
      await goTitle(p); const e = await pullIt(1500); ok(e.name === nm && e.conflicts > c0 && e.base === sv, 'at the title: the unsent edit is kept as a conflict copy first, then the cloud copy is adopted (existing rule)', e); cur = nm; }
    // 3. a match on (existing rule): still blocked, adopted after
    { await p.evaluate(() => { save.unsent = false; clearTimeout(NET.pushT); }); const nm = await next(); await p.evaluate(() => { window.__S0 = typeof S !== 'undefined' ? S : null; S = { done: false, p: [], opts: {} }; }); const d = await pullIt();
      ok(d.name === cur && d.base === sv - 1 && d.pend === true, 'match on: pull() does not adopt (unchanged rule)', d); await p.evaluate(() => { S = window.__S0; }); await goTitle(p); const e = await pullIt(900); ok(e.name === nm, 'match over: adopted', e); cur = nm; }
    // 4. no regression: the title and the hub still adopt on an ordinary pull (the coming-back-to-the-app case)
    { await p.evaluate(() => { save.unsent = false; clearTimeout(NET.pushT); }); const nm = await next(); const d = await pullIt(900); ok(d.name === nm && d.base === sv && d.title, 'title: ordinary pull adopts a newer cloud copy', d); cur = nm; }
    await ctx.close(); }

  // 4b. the hub (its own page: the hub re-renders and persists on a timer): an ordinary pull is not held there (the hub is not an away screen). It adopts, or, when the hub's own persist made the
  //     save unsent in the meantime, takes the kept-copy conflict route; either way it is not parked in pendConflict. (The kept-copy route can end in stop('keep') on a hub that keeps changing the save
  //     during the write: that is the same with ?pulladopt=0, so it is not asserted here.)
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { showHub(); window.__ROWS[window.__UID] = { data: window.__mk('Other hub', 5006, 6), sv: 6 }; }); const pre = await info(p); const c0 = pre.conflicts;
    await p.evaluate(() => TOPS_S4SAVE.pull()); await p.waitForFunction(() => save.base === 6 || TOPS_S4SAVE.state().stopped, null, { timeout: 20000 }).catch(() => {}); const d = await info(p);
    ok(pre.hub && d.pend === false && (d.name === 'Other hub' || d.conflicts > c0), 'hub: ordinary pull is not held (adopts, or keeps a copy first)', { pre, d }); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
