// Shared rig for tests/s4-hud.js and the HUD stills: static server, safe-area insets, three match starts (501, pairs night, money match).
// No test traffic reaches supabase.co (aborted at the route). usage: const R = await require('./_hud-rig').rig(dir)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const { safeArea } = require('./_safearea');
module.exports.rig = async function (dir) {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const ARGS = ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage']; let b = await chromium.launch({ args: ARGS });
  const hits = []; // any request to supabase.co is recorded (and aborted); the test fails if one was attempted by the page's own code
  const open = async (W, H, qs) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await safeArea(p, { top: 47, bottom: 34 });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/./, r => { const u = r.request().url(); if (/supabase\.co/.test(u)) { hits.push(u); return r.abort(); } if (/jsdelivr|googleapis|gstatic|youtube/.test(u)) return r.abort(); return r.continue(); });
    await p.goto(base + qs, { timeout: 180000, waitUntil: 'commit' });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    return { ctx, p };
  };
  const prep = (p, o = {}) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now();
    const c = career(); c.bank = o.bank || 500; if (o.level != null) { const k = c.circuit; c.tier = o.level; k.level = o.level; k.week = o.week || 1; k.grants = { [o.level]: 1 }; k.bank = c.bank; k.card = false; } persist();
    const l = $('login'); if (l) l.hidden = true; try { V.walkOn = () => {}; } catch (e) {} document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }, o);
  // wait until it is my throw: play the bull-up with a centre dart, skip intros
  const toMyThrow = async (p, ms = 240000) => { const t0 = Date.now(); let st = ''; while (Date.now() - t0 < ms) {
    st = await p.evaluate(() => { try { const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); const sk = document.querySelector('#s4Intro'); if (sk) { const bt = sk.querySelector('button,[data-a]'); if (bt) bt.click(); }
      if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.mateTurn) return 'my'; return 'wait'; } catch (e) { return 'err'; } });
    if (st === 'my') break; await p.waitForTimeout(400); } await p.evaluate(() => document.querySelectorAll('#s4Intro').forEach(e => e.remove())); await p.waitForTimeout(1200); return st; };   // the intro card is a full-screen overlay: it would swallow taps and show in stills
  const start = {
    async x501(p) { await prep(p); await p.evaluate(() => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[3]; beginMatch({ mode: 'career', tier: 3, p0: 'Hayden', oppKey: n.oppKey, oppName: 'Jonno Bell', oppAvg: T.avg, legs: T.legs, start: 501 }); }); return toMyThrow(p); },
    async money(p) { await prep(p, { bank: 60, level: 0 }); await p.evaluate(() => { showHub('play'); }); await p.waitForTimeout(1200); await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Sheet').forEach(e => e.remove()); });
      await p.evaluate(() => moneyMatch()); await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('#s4mm [data-a="play"]').click()); return toMyThrow(p); },
    async pairs(p) { await prep(p, { bank: 500, level: 0, week: 2 }); const r = await p.evaluate(() => { const x = TOPS_S3.book('pub_night'); if (!x.ok) return 'book ' + JSON.stringify(x); TOPS_S3._playNow(); return 'ok'; }); if (r !== 'ok') return r; return toMyThrow(p); },
  };
  // the shared box kills browsers under memory pressure ('Target crashed'): a fresh page is tried again, up to eight times, backing off
  const boot = async (W, H, qs, fmt) => { let last; for (let i = 0; i < 8; i++) { await new Promise(r => setTimeout(r, i * 8000)); let c = null; try { c = await open(W, H, qs); const st = await start[fmt](c.p); return { ctx: c.ctx, p: c.p, st }; } catch (e) { last = e; try { if (c) await c.ctx.close(); } catch (x) {} if (!/crash|closed|detached|ABORTED/i.test(String(e))) throw e; if (!b.isConnected()) b = await chromium.launch({ args: ARGS }); } } throw last; };
  return { base, get b() { return b; }, open, start, boot, hits, toMyThrow, close: async () => { try { await b.close(); } catch (e) {} srv.close(); } };
};
