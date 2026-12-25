// Two or more phones on one machine, joined by tests/_fakenet.js. Shared by tests/online-*.js and tools/look/online.js. Never touches a live service.
const http = require('http'), fs = require('fs'), path = require('path');
const { createNet, USERS } = require('./_fakenet.js');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
async function rig(o) {
  o = Object.assign({ root: path.join(__dirname, '..'), out: null, dsf: 1, qs: '', w: 390, h: 844 }, o || {});
  const { chromium } = require('playwright'); const root = path.resolve(o.root);
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; let f = path.join(root, u); if (!fs.existsSync(f) && fs.existsSync(path.join(root, 's3', u))) f = path.join(root, 's3', u);
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
  const net = createNet(o.net); const phones = []; const t0 = Date.now(); const log = m => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + 's  ' + m);
  const R = { net, b, base, phones, log, USERS, shots: [] };
  // one phone. user: a USERS key (signed in with Google) or null; name: the saved name; fresh: nothing stored at all (a mate who has never opened the game)
  R.phone = async (id, p) => { p = Object.assign({ user: null, name: null, fresh: false, w: o.w, h: o.h }, p || {});
    const ctx = await b.newContext({ viewport: { width: p.w, height: p.h }, deviceScaleFactor: o.dsf, hasTouch: true, isMobile: p.w < 700, serviceWorkers: 'block' });
    await net.attach(ctx, { id, user: p.user ? USERS[p.user] : null });
    if (!p.fresh) await ctx.addInitScript(() => { try { ['tops_s3_welcome', 'tops_s3_firstnight'].forEach(k => localStorage.setItem(k, '1')); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await ctx.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; });
    const pg = await ctx.newPage(); pg.setDefaultTimeout(60000); const P = { id, ctx, pg, errs: [], warns: [], opt: p, name: p.name };
    pg.on('pageerror', e => P.errs.push(e.message)); pg.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') P.warns.push(m.text().slice(0, 200)); });
    pg.on('dialog', d => { P.errs.push('dialog ' + d.message().slice(0, 60)); d.dismiss().catch(() => {}); });
    P.go = async (join) => { await pg.goto(base + '?s3=1&s4=1' + o.qs + (join ? '&join=' + join : ''), { waitUntil: 'domcontentloaded', timeout: 240000 });
      await pg.waitForFunction(() => window.TOPS_S3 && window.TOPS_RB && window.TOPS_SYNC && typeof openMultiplayer === 'function' && typeof V !== 'undefined', null, { timeout: 240000 }); await P.hook(); };
    /* the game opens a fresh page for a match after a match: the hooks go on every new page */
    pg.on('domcontentloaded', () => { pg.waitForFunction(() => window.TOPS_S3 && window.TOPS_RB && typeof landFrom === 'function' && typeof V !== 'undefined', null, { timeout: 200000 }).then(() => P.hook()).catch(() => {}); });
    P.hook = () => pg.evaluate(() => { if (window.__rigHook) return; window.__rigHook = 1; window.TOPS_SHOTSEC = 3600; /* the shared machine draws a frame a second at worst: the 60 s shot clock is not what is being tested */ window.TOPS_S4_CARDGATE = () => false; /* the 'cards are here' sheet covers whatever is being looked at */ const lf = landFrom; landFrom = function () { if (window.__aim) return { x: window.__aim.x, y: window.__aim.y, e: 0 }; return lf.apply(this, arguments); }; boDecide = () => false; try { flyMaybe = () => {}; } catch (e) {} setInterval(() => { try { if (window.__nopick) return; const c = document.querySelector('#cardDraft:not([hidden]) .cd-card'); if (c) c.click(); } catch (e) {} }, 700); });
    P.ev = (f, a) => pg.evaluate(f, a); P.wait = ms => pg.waitForTimeout(ms);
    P.until = (f, a, ms) => pg.waitForFunction(f, a, { timeout: ms || 30000, polling: 100 }).then(() => true, () => false);
    // a player who has played before: name set, lesson and welcome done
    P.seed = () => P.ev(n => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; if (n) save.name = n; if (!save.career && typeof newCareer === 'function') newCareer(); save.walkon = save.walkon || 'off'; save.s4 = Object.assign({}, save.s4, { firstNightSeen: true }); persist(); }, p.name);
    P.shot = async n => { if (!o.out) return; try { await pg.screenshot({ path: path.join(o.out, n + '.png') }); R.shots.push(n); log('shot ' + n); } catch (e) { log('shot failed ' + n + ' ' + e.message.split('\n')[0]); } };
    P.st = () => P.ev(() => { if (!S) return { none: 1, view: window.TOPS_ONLINE ? TOPS_ONLINE.O.view : null, res: !document.getElementById('result').hidden, lob: !document.getElementById('onLobby').hidden && !document.getElementById('friends').hidden, fr: !document.getElementById('friends').hidden, title: !document.getElementById('title').hidden, status: document.getElementById('onStatus').textContent };
      return { on: !!S.online, done: !!S.done, cur: S.p[S.cur] && S.p[S.cur].key, mine: S.cur === 0, dart: S.dart, busy: !!S.busy, bull: !!S.bull, legs: legsPlayed(), p: Object.fromEntries(S.p.map(p => [p.name, { s: p.score, l: p.legs, d: p.darts, a: +avg(p).toFixed(1), left: !!p.left }])), q: NET.queue.length, res: !document.getElementById('result').hidden, fixes: window.TOPS_ONLINE ? TOPS_ONLINE.O.fix || 0 : -1, n: window.TOPS_ONLINE && TOPS_ONLINE.O.M ? TOPS_ONLINE.O.M.list.length : 0, view: window.TOPS_ONLINE ? TOPS_ONLINE.O.view : null }; });
    // throw one real dart (pull, release, send, fly, land) that lands on a bed; false when it is not this phone's go
    P.dart = async lbl => { const ok = await P.until(() => { try { return S && (S.done || (S.cur === 0 && !S.busy && !S.pulling && S.view !== 1 && !S.p[0].ai && !S.netAnim && !(S.noPullUntil && performance.now() < S.noPullUntil) && !document.getElementById('intro').classList.contains('show') && !V.walking() && !(window.TOPS_cardHold && TOPS_cardHold()))); } catch (e) { return false; } }, null, P.slow || 45000); if (!ok) return 'not my go';
      const r = await P.ev(l => { if (S.done) return 'done'; const n = S.throwsMade || 0, t = l === 'MISS' ? { x: 0, y: -200 } : Array.isArray(l) ? { x: l[0], y: l[1] } : targetPoint(l); window.__aim = t; startPull('key'); if (!S.pulling) return 'no pull ' + JSON.stringify({ b: S.busy, v: S.view, br: !!S.breathe }); setTimeout(() => release(null, 'key'), 300); return n; }, lbl); if (typeof r === 'string') return r;
      const went = await P.until(n => S && (S.throwsMade || 0) > n, r, 25000); await P.until(() => !S || S.done || !S.flyingOwn && !S.anim, null, 25000); if (!went) log('  ' + P.id + ' stuck: ' + await P.ev(() => new Promise(r => { let f = 0, n = 0; const t = performance.now(), k = () => { f++; if (performance.now() - t < 3000) requestAnimationFrame(k); }; requestAnimationFrame(k); const i = setInterval(() => n++, 100); setTimeout(() => { clearInterval(i); r(JSON.stringify({ frames: f, ticks: n, ms: Math.round(performance.now() - t), pull: S && S.pulling, src: S && S.pullSrc, anim: S && S.anim && S.anim.kind, own: S && S.flyingOwn, busy: S && S.busy, late: window.TOPS_ONLINE && TOPS_ONLINE.O.late })); }, 3000); }))); return went ? 'ok' : 'stuck'; };
    P.visit = async (...l) => { const r = []; for (const x of l) { const q = await P.dart(x); r.push(q); if (q !== 'ok') break; } return r.join(','); };
    P.close = () => ctx.close().catch(() => {}); P.reload = async () => { await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => window.TOPS_S3 && window.TOPS_RB && window.TOPS_SYNC && typeof openMultiplayer === 'function', null, { timeout: 240000 }); await P.hook(); };
    phones.push(P); return P; };
  R.end = async () => { await b.close().catch(() => {}); srv.close(); };
  return R; }
// a check list that never stops at the first fault: the point is the whole list
function checks() { const L = []; const C = (ok, name, info) => { L.push({ ok: !!ok, name, info }); console.log((ok ? '  ok    ' : '  FAULT ') + name + (info != null && !ok ? '   ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 420) : '')); return !!ok; }; C.list = L; C.bad = () => L.filter(x => !x.ok); return C; }
module.exports = { rig, checks };
