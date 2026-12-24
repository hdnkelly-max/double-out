// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// part 3 of 3: a second account's slot swap under the creator, SIGNED_OUT during an outstanding cloud write, rapid sign-out/in with two UUIDs, a storage failure inside switchSlot.
// usage: node tests/s4-pull-adopt-c.js [dir]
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

  // 8. a second account signs in while the creator is open: the slot is not swapped under the player; it swaps at the title
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { window.__ROWS[window.__UID2] = { data: window.__mk('Second acct', 222, 3), sv: 3 }; showCreator(true); window.__SESS = window.__SESS2; window.__cb('SIGNED_IN', window.__SESS2); }); await p.waitForTimeout(2500); const d = await info(p);
    ok(d.who === UID && d.name === 'Cloudy' && d.creator, 'second account SIGNED_IN with the creator open: slot and career unchanged', d);
    await goTitle(p); await p.waitForFunction(u => TOPS_LAUNCH.who() === u, UID2, { timeout: 20000 }).catch(() => {}); await settle(p, 900); const e = await info(p);
    ok(e.who === UID2 && e.name === 'Second acct' && e.aName === 'Cloudy' && e.aBank === 999, 'at the title the second account takes over; the first account career is intact in its slot', e); await ctx.close(); }

  // 9. edge: SIGNED_OUT while a cloud write is outstanding. The late reply lands on a guest slot that has moved on and changes nothing there.
  { const { p, ctx } = await open(''); await seedAndSignIn(p);
    await p.evaluate(() => { window.__rel = null; window.__RPC = (n) => n === 'tops_save4_put' ? new Promise(r => { window.__rel = () => r({ data: { ok: true, sv: 6 }, error: null }); }) : { data: { ok: true }, error: null }; save.career.bank = 1500; persist(); TOPS_S4SAVE.pushNow(); });
    await p.waitForFunction(() => !!window.__rel, null, { timeout: 5000 }).catch(() => {}); const held = await p.evaluate(() => !!window.__rel); ok(held, 'setup: a cloud write is outstanding', held);
    await p.evaluate(() => { window.__SESS = null; window.__cb('SIGNED_OUT', null); }); await p.waitForFunction(() => TOPS_LAUNCH.who() === 'guest', null, { timeout: 20000 }).catch(() => {}); await settle(p, 500); const pre = await info(p);
    ok(pre.who === 'guest' && pre.name === 'Guesty' && pre.aBank === 1500 && pre.aUnsent === true, 'SIGNED_OUT mid-write: guest slot in play, account progress kept in its slot as unsent', pre);
    await p.evaluate(() => window.__rel()); await settle(p, 800); const d = await info(p);
    ok(d.who === 'guest' && d.name === 'Guesty' && d.gBank === 111 && d.aBank === 1500 && d.aUnsent === true && d.base !== 6, 'the late ok changes neither the guest career nor the account slot (still unsent, base not moved)', d); await ctx.close(); }

  // 10. edge: rapid sign-out, then in as a DIFFERENT account, then the first again: every career stays in its own slot, no cross-writes
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { window.__ROWS[window.__UID2] = { data: window.__mk('Second acct', 222, 3), sv: 3 }; window.__SESS = null; window.__cb('SIGNED_OUT', null); });
    await p.waitForFunction(() => TOPS_LAUNCH.who() === 'guest', null, { timeout: 20000 }).catch(() => {}); await p.evaluate(() => { window.__SESS = window.__SESS2; window.__cb('SIGNED_IN', window.__SESS2); }); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__SESS = null; window.__cb('SIGNED_OUT', null); }); await p.waitForTimeout(300); await p.evaluate(() => { window.__SESS = window.__SESS1; window.__cb('SIGNED_IN', window.__SESS1); }); await p.waitForFunction(u => TOPS_LAUNCH.who() === u && TOPS_S4SAVE.state().ready, UID, { timeout: 40000 }).catch(() => {}); await p.waitForTimeout(500); const d = await info(p);   /* polls for the sign-in instead of a fixed 6 s: the box's load made that flaky */
    ok(d.who === UID && d.name === 'Cloudy' && d.bank === 999 && d.a2Name !== 'Cloudy' && d.gName === 'Guesty' && d.gBank === 111, 'rapid out/in/out/in with two UUIDs: each career in its own slot, final account in play', Object.assign(d, { msg: await p.evaluate(() => { const m = document.getElementById('msg'); return m && !m.hidden ? m.innerText.slice(0, 80) : null; }) }));
    /* 25 Dec: the second account signed out half a second in, before its 'Your guest career is safe' note (about 1 s) opened: that note must never open, and is still owed. It used to open over the next sign-in and hold it */
    const n = await p.evaluate(([a, b]) => ({ second: localStorage.getItem('tops_s4_guestnote:' + b), first: localStorage.getItem('tops_s4_guestnote:' + a) }), [UID, UID2]); ok(n.second === null, 'the note of an account that signed out before it opened is not shown', n); await ctx.close(); }

  // 11. edge: storage failure inside the slot switch while a second account signs in: nothing is swapped, the first career is not lost
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { save.career.bank = 1777; persist(); window.__ROWS[window.__UID2] = { data: window.__mk('Second acct', 222, 3), sv: 3 }; window.__orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'doubleout_s4:' + window.__UID) throw new Error('quota'); return window.__orig.apply(this, arguments); }; window.__SESS = window.__SESS2; window.__cb('SIGNED_IN', window.__SESS2); });
    await p.waitForTimeout(3000); const d = await info(p); ok(d.who === UID && d.name === 'Cloudy' && d.bank === 1777, 'storage failure in switchSlot with unsent progress: the switch stops, career in play untouched', d);
    await p.evaluate(() => { Storage.prototype.setItem = window.__orig; }); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
