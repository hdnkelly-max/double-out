// pull-adopt-r1: every path that adopts a cloud copy honours the same away/busy rule (ordinary pull, conflict pull, push-stale reconcile, 'use cloud', a second account's slot swap).
//  An ordinary pull() (not the late-read path) used to adopt the cloud career while the player was in the creator (or lesson, shop, skills, lobby, result, perk, a msg) or with edits unsent,
//  replacing the career (name, look, bank) under the open screen. Now it waits (st.pendConflict) and adopts at the title or the hub. ?pulladopt=0 restores the old behaviour.
//  Mocks only: every supabase.co request is aborted and Chromium runs with a dead proxy. Never touches the live project.
// r4 (a): the kill switch for the blocked-sign-out re-run, an edit in the gap of a failing sign-out, progress made while the rollover's init call was out.
// usage: node tests/s4-pull-adopt-f.js [dir]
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
  const unblock = p => p.evaluate(() => { Storage.prototype.setItem = window.__orig; });
  const block = p => p.evaluate(() => { window.__orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'doubleout_s4:' + window.__UID) throw new Error('quota'); return window.__orig.apply(this, arguments); }; });
  // a blocked sign-out while the sign-in read is outstanding: unsent edit in the window, storage failing, netSignOut called, the held read released so the queue moves. Resolves after the sign-out reported blocked.
  const blockedSignOut = async p => { await signOutClean(p); await signInHeld(p); await wnd(p); await p.evaluate(() => { save.name = 'Edit one'; persist(); save.unsent = true; }); await block(p);
    await p.evaluate(() => { window.__pr = netSignOut(); window.__relRead({ data: window.__mk('Other device', 5000, 6), sv: 6 }); return window.__pr; }); await unblock(p); await p.evaluate(() => { window.__calls.length = 0; }); };

  // 1. kill switch: ?pulladopt=0 has none of the blocked-sign-out re-run (old behaviour: the superseded sign-in is not run again)
  { const { p, ctx } = await open('?pulladopt=0'); await seedAndSignIn(p); await blockedSignOut(p); await p.evaluate(() => { window.__READ = null; window.__ROWS[window.__UID] = { data: window.__mk('Other device', 5000, 6), sv: 6 }; }); await goTitle(p); await p.waitForTimeout(9000); const d = await info(p);
    ok(d.who === UID && d.ready === false && d.base === 5, '?pulladopt=0: after a blocked sign-out the superseded sign-in is NOT re-run (no 5 s retry)', d); await ctx.close(); }

  // 2. an edit in the gap of a sign-out that then fails (ready layer, nothing unsent before): marked unsent before anything re-baselines, never lost, still signed in
  { const { p, ctx } = await open(''); await seedAndSignIn(p); await p.evaluate(() => { save.unsent = false; clearTimeout(NET.pushT); }); await block(p);
    await p.evaluate(() => { window.__pr = netSignOut(); save.career.bank = 4242; persist(); return window.__pr; }); await unblock(p); await p.waitForTimeout(500); const d = await info(p);
    ok(d.who === UID && d.bank === 4242 && d.unsent === true, 'gap edit during a sign-out that fails: still signed in, the edit is in play and marked unsent', d);
    await p.evaluate(() => persist()); await p.waitForTimeout(300); const ls = await p.evaluate(u => { try { const a = JSON.parse(localStorage.getItem('doubleout_s4:' + u)); return { bank: a.career.bank, unsent: a.unsent }; } catch (e) { return null; } }, UID); ok(ls && ls.bank === 4242, 'and it reaches the account slot once storage works', ls); await ctx.close(); }

  // 3. rollover init path. initGap(edit): the init call is held, `edit` runs in the page while it is out, then it is released. Returns the page state and the kept copies.
  /* ?authguard=0: on a slow box a sign-in read held for 8 s degrades to the late-read mode, whose recovery probes re-run the sign-in (a second init call the mock never answers); these cases measure the rollover's own gap handling, so the degrade is off */
  const initGap = async (edit, keepNext) => { const { p, ctx } = await open('?authguard=0'); await p.evaluate(kn => { window.__ev = []; if (!window.TOPS_LOG) window.TOPS_LOG = {}; const lo = TOPS_LOG.log; TOPS_LOG.log = function (k, d) { window.__ev.push(k); return lo ? lo.apply(this, arguments) : undefined; }; /* a real career in the account slot: made by the game itself (newCareer, the hub), so the game's own migrations have nothing left to add; no next opponent in it (the hub fills one in later) */ newCareer(); showHub(); persist(); const s = JSON.parse(JSON.stringify(save)); Object.assign(s, { name: 'Local career' }); s.career.bank = 555; if (s.career.circuit) s.career.circuit.bank = 555; if (kn) s.career.next = { id: 'baseline next' }; else delete s.career.next; delete s.base; delete s.sv; delete s.unsent; delete s.reset4; delete s.cloudUser; save.career = null; save.matches = 0; delete save.reset4; persist(); showTitle(); localStorage.setItem('doubleout_s4:' + window.__UID2, JSON.stringify(s));
      window.__relInit = null; window.__RPC = (n) => { if (n === 'tops_s3_mine') return { data: { status: 'none' }, error: null }; if (n === 'tops_s4_conflict_put') return { data: { ok: true }, error: null };
        if (n === 'tops_init4') return new Promise(r => { window.__relInit = () => r({ data: { ok: true, sv: 1, created: true, data: Object.assign(JSON.parse(JSON.stringify(save)), { name: 'Fresh cloud', career: { tier: 0, wins: 0, losses: 0, darts: 0, pts: 0, bank: 100 }, matches: 0, sv: 1, base: 1, born4: { at: new Date().toISOString(), from: 'none', v: 1 }, schema4: 1, unsent: false }) }, error: null }); });
        return { data: {}, error: null }; }; window.__SESS = window.__SESS2; window.__cb('SIGNED_IN', window.__SESS2); }, !!keepNext);
    await p.waitForFunction(() => !!window.__relInit, null, { timeout: 30000 }).catch(() => {}); const held = await p.evaluate(() => !!window.__relInit); ok(held, 'setup: the init call is outstanding', held);
    await p.evaluate(edit, null); const mid = await info(p);
    await p.evaluate(() => window.__relInit()); await p.waitForFunction(() => save.name === 'Fresh cloud', null, { timeout: 40000 }).catch(() => {}); const e = await info(p); const cs = await p.evaluate(u => Object.keys(localStorage).filter(k => k.startsWith('tops_s4_conflict:' + u + ':')).map(k => JSON.parse(localStorage.getItem(k))), UID2); const evs = await p.evaluate(() => window.__ev.slice()); await ctx.close(); return { mid, e, cs, evs }; };
  { const { mid, e, cs } = await initGap(() => { save.career.bank = 999; save.name = 'Gap edit'; persist(); });
    ok(mid.who === UID2 && mid.unsent === true && mid.bank === 999, 'setup: the gap edit is in play and marked unsent', mid); ok(e.name === 'Fresh cloud', 'the seed is adopted', e);
    ok(cs.some(c => c && c.name === 'Gap edit' && c.career && c.career.bank === 999), 'a kept copy holds the progress made while the init call was out', cs.map(c => c && c.name)); }
  // 3b. the hub filling career.next in by itself during the init call (baseline had none) is not progress: the 'changed during sign-in' keep is never entered (no keep event for it, and no dedupe event: the dedupe must not be what hides it)
  { const { e, cs, evs } = await initGap(() => { save.career.next = { id: 'filled by the hub' }; persist(); });
    const n = k => evs.filter(x => x === k).length;
    ok(e.name === 'Fresh cloud', 'the seed is adopted', e); ok(cs.length === 1 && cs[0].name === 'Local career', 'a next opponent filled in during the init call stores no extra copy', { n: cs.length, differ: cs.length > 1 && [...new Set([...Object.keys(cs[0]), ...Object.keys(cs[1]), ...Object.keys(cs[0].career || {}).map(k => 'career.' + k), ...Object.keys(cs[1].career || {}).map(k => 'career.' + k)])].filter(k => { const g = o => k.startsWith('career.') ? (o.career || {})[k.slice(7)] : o[k]; return k !== 'career' && JSON.stringify(g(cs[0])) !== JSON.stringify(g(cs[1])); }) });
    ok(n('s4_conflict') === 1 && n('s4_conflict_dup') === 0, 'and keepStable was entered once only (the \'local only\' keep): no second keep, no dedupe swallowing one', { evs: evs.filter(x => /conflict/.test(x)) }); }
  // 3c. the baseline HAD a next opponent: changing it during the init call is the player's choice, a second copy is stored (the first and second differ only in next: the dedupe must not swallow it)
  { const { e, cs, evs } = await initGap(() => { save.career.next = { id: 'changed by the player' }; persist(); }, true);
    ok(e.name === 'Fresh cloud', 'the seed is adopted', e); const nx = cs.map(c => c && c.career && c.career.next && c.career.next.id).sort();
    ok(cs.length === 2 && nx.includes('baseline next') && nx.includes('changed by the player'), 'baseline had next: both states are kept (two copies differing only in next)', { nx, evs: evs.filter(x => /conflict/.test(x)) }); }

  await b.close(); srv.close();
  if (fail.length) { console.log('\nFAIL (' + fail.length + ')'); fail.forEach(f => console.log(' - ' + f)); process.exit(1); } console.log('\nALL PASS');
})().catch(e => { console.error(e); process.exit(2); });
