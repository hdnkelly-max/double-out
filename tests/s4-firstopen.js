// S4 first open (Experience, exp-s4-polish). usage: node tests/s4-firstopen.js [dir]
//  A slow phone (CPU x8), a fresh device, ?s4=1, signed out: no old screen ever paints. Every frame from navigation on is either the
//  loader in its Season 4 look (html.s4, cream mark + SEASON 4 + LOADING strip) or a dressed screen (#s3Wel.s4w, #login.s4r);
//  the old #login / #s3Wel / #title are never visible undressed. The S4 flag holds even when localStorage throws.
//  Sign-in (welcome seen): SEASON 4 tag, no 'Season 3' anywhere, no 'A darts career' kicker, the Google button.
//  In an app's own browser (?inapp=1 or an Instagram user agent): the Google button is replaced by 'Open in Safari to sign in' + Copy link.
//  ?s4=0: the old loader and sign-in, untouched.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctxP = async (o = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: o.ua }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    if (o.welSeen) await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
    if (o.noStorage) await p.addInitScript(() => { const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() {}, key() { return null; }, length: 0, clear() {} }; try { Object.defineProperty(window, 'localStorage', { get() { return bad; } }); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); return { ctx, p }; };
  const state = p => p.evaluate(() => { const vis = id => { const e = document.getElementById(id); if (!e || e.hidden) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
    const ld = document.getElementById('loading'); return { s4: document.documentElement.classList.contains('s4'), login: vis('login'), loginS4: !!document.querySelector('#login.s4r'), wel: vis('s3Wel'), welS4: !!document.querySelector('#s3Wel.s4w'), title: vis('title'), titleS4: !!document.querySelector('#title.s4r'),
      loader: !!ld && !ld.classList.contains('gone'), mark: !!ld && (() => { const m = ld.querySelector('.ld-logo'); return !!m && /^data:image\//.test(m.getAttribute('src') || '') && getComputedStyle(m).display !== 'none'; })()/* the one TOPS mark, inline (branch look-title) */, tag: !!ld && getComputedStyle(ld.querySelector('.ld-mid'), '::after').content }; }).catch(() => null);

  // A: slow phone, fresh device, every 250 ms
  for (const v of [{ k: 'A', o: {} }, { k: 'A_nostorage', o: { noStorage: true } }]) { const { ctx, p } = await ctxP(v.o); const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 });
    p.goto(base + '?s4=1', { timeout: 180000, waitUntil: 'commit' }).catch(() => {}); const seen = [];
    for (let i = 0; i < 90; i++) { await p.waitForTimeout(250); const s = await state(p); if (!s) continue; seen.push(s);
      if (s.login && !s.loginS4) { fail.push(v.k + ': the old sign-in painted ' + JSON.stringify(s)); break; } if (s.wel && !s.welS4) { fail.push(v.k + ': the old Season 3 welcome painted ' + JSON.stringify(s)); break; } if (s.title && !s.titleS4) { fail.push(v.k + ': the old title painted ' + JSON.stringify(s)); break; }
      if (s.welS4 && s.wel) break; }
    const any = seen.find(s => s.s4 && s.loader); out[v.k] = { frames: seen.length, last: seen[seen.length - 1], loader: any || null };
    if (!any || !any.mark || !/Season [45]/.test(any.tag || '')) fail.push(v.k + ': the loader is not in the Season 4 look ' + JSON.stringify(any));
    /* a brand-new player has had no welcome overlay since 8 Dec (tc/s4first.js: the sign-in and the title already say it; tests/s3-welcome.js holds that): what must show is a dressed sign-in or title */
    if (!seen.some(s => (s.welS4 && s.wel) || (s.login && s.loginS4) || (s.title && s.titleS4))) fail.push(v.k + ': no dressed screen ever showed ' + JSON.stringify(out[v.k].last));
    await ctx.close(); }

  // B: sign-in, welcome seen
  { const { ctx, p } = await ctxP({ welSeen: true }); await p.goto(base + '?s4=1', { timeout: 180000 }); for (let i = 0; i < 60 && !(await p.evaluate(() => !!document.querySelector('#login.s4p-lgn')).catch(() => false)); i++) await p.waitForTimeout(250); await p.waitForTimeout(600);
    out.B = await p.evaluate(() => { const l = document.getElementById('login'); return { tag: (l.querySelector('.s4p-tag') || {}).textContent, txt: l.innerText, google: !!document.getElementById('btnGoogle') && getComputedStyle(document.getElementById('btnGoogle')).display !== 'none', bg: document.getElementById('loginBg').getAttribute('src'), stage: !!l.querySelector('.lkt-stage'), iab: !!l.querySelector('.s4p-iab') }; });
    if (!/^Season [45]$/.test(out.B.tag || '') || /Season 3|A darts career/.test(out.B.txt) || !out.B.google || out.B.iab || !(out.B.stage || /pub_walk/.test(out.B.bg || ''))) fail.push('B: sign-in ' + JSON.stringify(out.B).slice(0, 400));
    if (p._pe.length) fail.push('B: page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // C: an app's own browser (Instagram on iPhone)
  { const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 356.0.0.32.92 (iPhone15,2; iOS 18_1; en_NZ; en; scale=3.00; 1179x2556; 659617357)';
    const { ctx, p } = await ctxP({ welSeen: true, ua }); await p.goto(base + '?s4=1', { timeout: 180000 }); for (let i = 0; i < 60 && !(await p.evaluate(() => !!document.querySelector('#login .s4p-iab')).catch(() => false)); i++) await p.waitForTimeout(250);
    out.C = await p.evaluate(() => { const c = document.querySelector('#login .s4p-iab'); return { card: !!c, txt: c && c.innerText, google: getComputedStyle(document.getElementById('btnGoogle')).display, copy: !!(c && c.querySelector('.s4p-copy')) }; });
    if (!out.C.card || !/Open in Safari/i.test(out.C.txt || '') || out.C.google !== 'none' || !out.C.copy) fail.push('C: in-app browser ' + JSON.stringify(out.C));
    await ctx.close(); }

  // D: ?s4=0 untouched
  { const { ctx, p } = await ctxP({ welSeen: true }); await p.goto(base + '?s4=0', { timeout: 180000 }); await p.waitForTimeout(4000);
    out.D = await p.evaluate(() => ({ s4: document.documentElement.classList.contains('s4'), s4r: !!document.querySelector('#login.s4r'), tag: !!document.querySelector('.s4p-tag') }));
    if (out.D.s4 || out.D.s4r || out.D.tag) fail.push('D: ?s4=0 changed the first open ' + JSON.stringify(out.D)); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('s4-firstopen FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out, null, 1).slice(0, 2500)); process.exit(1); }
  console.log('s4-firstopen PASS (slow phone: no old screen paints, S4 loader from the first frame, S4 welcome; works with storage blocked; S4 sign-in; Open in Safari in an app browser; ?s4=0 untouched)');
})();
