// auth guard round 5 (clean-context review, doc 167): offline edit on the known-player path survives a reload, late read mid-hub or mid-match changes nothing until the match ends, a failed read does not throw the player to the login, hung read then recovery, S4 retry clears the note, flag off, join-from-link, UA false positives. Mocked backend only. usage: node tests/s4-authguard2.js
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
const STUB = `window.__c={gs:0,oauth:0,chan:0,pull:0};window.__mode=window.__mode||'hang';window.__sess=window.__sess||null;
window.supabase={createClient:()=>({auth:{
 getSession:()=>{__c.gs++;const m=__mode;if(m==='sesshang'||m==='sessread')return Promise.resolve({data:{session:{access_token:'t',user:{id:'11111111-1111-1111-1111-111111111111',email:'a@b.c',user_metadata:{name:'Hayden'}}}},error:null});return m==='hang'?new Promise(()=>{}):m==='522'?new Promise((r,j)=>setTimeout(()=>j(new Error('522')),19000)):Promise.resolve({data:{session:__sess}});},
 signInWithOAuth:()=>{__c.oauth++;return __mode==='ok'?Promise.resolve({error:null}):new Promise(()=>{});},
 onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),stopAutoRefresh:()=>{window.__stop=(window.__stop||0)+1;return Promise.resolve();},startAutoRefresh:()=>{window.__start=(window.__start||0)+1;},signOut:()=>Promise.resolve()},
 from:()=>({select:()=>({eq:()=>({maybeSingle:()=>{__c.pull++;if(__mode==='ok')return Promise.resolve({data:null,error:null});return new Promise(r=>{window.__readRes=r;});}})})}),
 rpc:()=>new Promise(()=>{}),
 channel:()=>{__c.chan++;throw new Error('no realtime');}})};`;
(async () => {
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; const fp = path.join(dir, decodeURIComponent(u === '/' ? '/index.html' : u)); fs.readFile(fp, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': T[path.extname(fp)] || 'application/octet-stream' }); s.end(d); }); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9'] });
  const MSG = UA => UA;
  const iabUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/450.0.0]';
  const open = async (qs, { ua, mode = 'hang', seen = false } = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...(ua ? { userAgent: ua } : {}) }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([m, seen]) => { window.TOPS_TESTING = true; window.__mode = m; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }, [mode, seen]);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await p.route(/jsdelivr.*supabase/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
    const t0 = Date.now(); await p.goto(`http://127.0.0.1:${port}/index.html${qs}`, { waitUntil: 'commit', timeout: 120000 }); return { ctx, p, errs, t0 }; };
  const st = p => p.evaluate(() => { const q = id => document.getElementById(id), vis = e => !!(e && !e.hidden && e.getClientRects().length); const ld = q('loading'); return { loading: !!(ld && !ld.classList.contains('gone')), login: vis(q('login')), title: vis(q('title')), banner: !!q('agOff'), status: (q('loginStatus') || {}).textContent, retry: vis(q('btnRetry')), retryTxt: q('btnRetry') && q('btnRetry').textContent, ldIab: !!q('ldIab'), c: window.__c }; });
  const waitFor = async (p, fn, ms, arg) => { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (e) { return false; } };
  const gone = () => { const l = document.getElementById('loading'); return !!(l && l.classList.contains('gone')); };
  const late = async qs => { const o = await open(qs, { mode: 'sessread' }); await waitFor(o.p, gone, 40000); await waitFor(o.p, () => window.__c && window.__c.pull >= 1 && !!window.NET && NET.pullLate, 20000); return o; };
  const row = (over) => `(() => { const d = JSON.parse(JSON.stringify(save)); Object.assign(d, ${JSON.stringify(over)}); delete d.unsent; return d; })()`;
  // 1: offline edit on the known-player path survives: outage at boot -> title on the device save -> edit -> reload with a reachable backend whose row is the OLD cloud copy (same sv)
  { const { ctx, p } = await open('?authguard=1&agfast=1', { mode: 'ok' }); await waitFor(p, () => typeof save !== 'undefined' && gone(), 40000);
    await p.evaluate(() => { save.name = 'Hayden'; save.base = 2; save.sv = 2; save.matches = 3; save.authSeen = true; save.unsent = false; persist(); localStorage.setItem('agSnap', JSON.stringify(save)); });
    await p.addInitScript(() => { window.__mode = '522'; }); await p.reload({ waitUntil: 'commit' }); const on = await waitFor(p, () => { const l = document.getElementById('loading'); return l && l.classList.contains('gone') && window.NET && NET.offline; }, 40000); console.log('1 dbg', on, await p.evaluate(() => ({ g: typeof save, off: window.NET && NET.offline, l: !!document.getElementById('loading') && document.getElementById('loading').className })));
    const e1 = await p.evaluate(() => { save.totThrows = 777; persist(); return { title: !document.getElementById('title').hidden, unsent: !!save.unsent, ls: JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key) || '{}').unsent }; });
    console.log('1 offline edit', on, JSON.stringify(e1)); if (!on) f.push('1: no offline state'); if (!e1.title) f.push('1: not on the title'); if (!e1.unsent || !e1.ls) f.push('1: the offline edit was not marked unsent');
    await p.addInitScript(() => { window.__mode = 'sessread'; }); await p.reload({ waitUntil: 'commit' }); await waitFor(p, gone, 40000); await waitFor(p, () => window.__c && window.__c.pull >= 1, 20000);
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('agSnap')); delete d.unsent; window.__readRes({ data: { data: d, sv: 2 }, error: null }); }); await p.waitForTimeout(3000);
    const r1 = await p.evaluate(() => { let g = {}; try { g = JSON.parse(localStorage.getItem('doubleout_s4:guest') || '{}'); } catch (e) {} return { thr: save.totThrows, guestThr: g.totThrows, who: TOPS_LAUNCH.who() }; }); console.log('1 after reload', JSON.stringify(r1)); /* a real account id: the layer moves to the account slot and the offline edit stays in the guest slot, untouched */ if (r1.guestThr !== 777) f.push('1: the offline edit is not in the guest slot ' + JSON.stringify(r1)); if (r1.who !== '11111111-1111-1111-1111-111111111111') f.push('1: not in the account slot ' + JSON.stringify(r1)); await ctx.close(); }
  // 2 + 3 + 4: late read lands while the player is in the hub, then mid-match; a failed read does not throw the player to the login; the save layer's retry clears the note
  { const { ctx, p } = await late('?authguard=1&agfast=1'); const cloud = { name: 'CloudHayden', matches: 9, base: 5, sv: 5 };
    await p.evaluate(() => { document.getElementById('hub').hidden = false; document.getElementById('title').hidden = true; });/* the player is in the hub (the gate under test is NET.playerOn) */
    // error (not timeout) while in the hub
    await p.evaluate(() => window.__readRes({ data: null, error: { message: 'boom' } })); await p.waitForTimeout(1500);
    const a = await p.evaluate(() => ({ login: !document.getElementById('login').hidden, hub: !document.getElementById('hub').hidden, late: !!NET.pullLate }));
    console.log('3 failed late read in hub', JSON.stringify(a)); if (a.login) f.push('3: a failed late read drew the login'); if (!a.hub) f.push('3: the hub was left'); if (!a.late) f.push('3: late state lost');
    // retry runs (15 s); a match is on: the answer must not swap the save
    await p.evaluate(() => { window.TOPS_S4BUSY_TEST = 1; });
    await waitFor(p, () => window.__c.pull >= 2, 40000); const keep = await p.evaluate(() => save.name);
    await p.evaluate(`(() => { const d = ${row(cloud)}; window.__readRes({ data: { data: d, sv: 5 }, error: null }); })()`); await p.waitForTimeout(2500);
    const m = await p.evaluate(() => ({ name: save.name, login: !document.getElementById('login').hidden, ready: !!TOPS_S4SAVE.ready(), hub: !document.getElementById('hub').hidden }));
    console.log('2 late read mid-match', JSON.stringify(m), 'was', keep); if (m.name !== keep) f.push('2: the save was swapped mid-match'); if (m.login) f.push('2: the login was drawn over the match'); if (m.ready) f.push('2: ready while a match is on');
    // match over: the next retry adopts, the note clears
    await p.evaluate(() => { window.TOPS_S4BUSY_TEST = null; }); await waitFor(p, () => window.__c.pull >= 3, 40000);
    // match over but the player is still in the hub: a late read adopts nothing until the title (r9)
    await p.evaluate(`(() => { const d = ${row(cloud)}; window.__readRes({ data: { data: d, sv: 5 }, error: null }); })()`); await p.waitForTimeout(2500);
    const hb = await p.evaluate(() => ({ name: save.name, late: !!NET.pullLate })); console.log('4a late read in the hub after the match', JSON.stringify(hb)); if (hb.name === 'CloudHayden') f.push('4a: the cloud save was adopted under a player in the hub'); if (!hb.late) f.push('4a: late state cleared in the hub');
    await p.evaluate(() => { document.getElementById('hub').hidden = true; document.getElementById('title').hidden = false; }); await waitFor(p, () => window.__c.pull >= 4, 40000);
    await p.evaluate(`(() => { const d = ${row(cloud)}; window.__readRes({ data: { data: d, sv: 5 }, error: null }); })()`); await waitFor(p, () => !NET.pullLate, 15000);
    const z = await p.evaluate(() => ({ name: save.name, late: !!NET.pullLate, note: !!document.getElementById('agOff'), ready: !!TOPS_S4SAVE.ready(), hub: !document.getElementById('hub').hidden, title: !document.getElementById('title').hidden }));
    console.log('4 retry clears the note', JSON.stringify(z)); if (z.late || z.note) f.push('4: note or late state stuck'); if (!z.ready) f.push('4: not ready'); if (z.name !== 'CloudHayden') f.push('4: cloud career not adopted after the match');  await ctx.close(); }
  // 5: a hung read times out (15 s) and the retry recovers when the stub answers the second call
  { const { ctx, p } = await late('?authguard=1&agfast=1'); const t = Date.now(); const ok = await waitFor(p, () => window.__c.pull >= 2, 45000);
    await p.evaluate(() => { const d = JSON.parse(JSON.stringify(save)); d.name = 'AfterHang'; d.matches = 7; d.base = 4; d.sv = 4; delete d.unsent; window.__readRes({ data: { data: d, sv: 4 }, error: null }); }); const rec = await waitFor(p, () => !NET.pullLate && TOPS_S4SAVE.ready(), 15000);
    console.log('5 hung read then recovery', ok, rec, Math.round((Date.now() - t) / 1000) + 's'); if (!ok) f.push('5: no second read after the hung one'); if (!rec) f.push('5: no recovery'); await ctx.close(); }
  // 6: kill switch ?authguard=0 (guard is default ON since r2): no offline state, no unsent from persist on a clean device, no banner (hung auth)
  { const { ctx, p } = await open('?authguard=0', { mode: 'hang' }); await p.waitForTimeout(8000); const o = await p.evaluate(() => { const u0 = !!save.unsent; persist(); return { off: !!NET.offline, late: !!NET.pullLate, banner: !!document.getElementById('agOff'), unsent: !!save.unsent && !u0 }; });
    console.log('6 flag off', JSON.stringify(o)); if (o.off || o.late || o.banner || o.unsent) f.push('6: flag off changed state'); await ctx.close(); }
  // 7: join-from-link with the session arriving late: no page error, boot ends
  { const { ctx, p, errs } = await open('?authguard=1&agfast=1&join=ABCD', { mode: 'hang' }); await p.waitForTimeout(4000); await p.evaluate(() => { window.__mode = 'sessread'; }); await p.waitForTimeout(8000);
    const o = await p.evaluate(() => ({ end: !!window.TOPS_BOOTEND })); console.log('7 join late session', JSON.stringify(o), (errs || []).length); if (!o.end) f.push('7: boot never ended'); if ((errs || []).length) f.push('7: page errors ' + errs.slice(0, 2).join('|')); await ctx.close(); }
  // 8: the in-app note: Android WebView shows it on a hung boot; a normal Safari UA does not
  { const wv = 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36';
    const saf = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    const A = await open('?authguard=1', { mode: 'hang', ua: wv }); const a = await waitFor(A.p, () => !!document.getElementById('ldIab'), 15000);
    const S = await open('?authguard=1', { mode: 'hang', ua: saf }); await S.p.waitForTimeout(8000); const s = await S.p.evaluate(() => !!document.getElementById('ldIab'));
    console.log('8 note', a, s); if (!a) f.push('8: no note in an Android WebView'); if (s) f.push('8: note in normal Safari'); await A.ctx.close(); await S.ctx.close(); }
  await b.close(); srv.close(); console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS'); process.exit(f.length ? 1 : 0);
})();
