// S4 NOTICE QUEUE (tc/s4queue.js, backlog 60; default ON, ?queue=0 off). usage: node tests/s4-queue.js [dir]   (~90 s)
//  A. Three notices raised in one tick (a 100+ visit toast, an achievement/trophy toast, a sponsor note) show ONE AFTER THE OTHER, in the order raised, none dropped.
//  B. A full-screen moment (the level card) holds a notice behind it; it shows once the card is gone.
//  C. ?queue=0 is the old behaviour: the same three notices show together, and the module installs nothing.
//  D. ten notices across overlapping moments (card, busy lane, second card, hub and back): each shows exactly once, in arrival order, none lost.
//  D. Stills (390x844 and 360x640) to OUT (default /home/claude/out/queue): the level card with three notices waiting, then the first notice after Continue.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'), OUT = process.env.OUT || '/home/claude/out/queue';
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : /\.svg$/.test(u) ? 'image/svg+xml' : /\.png$/.test(u) ? 'image/png' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  fs.mkdirSync(OUT, { recursive: true });
  const open = async (qs, vp) => { const ctx = await b.newContext({ viewport: vp || { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(String(e.message || e)));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=1' + qs, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true;
      document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); TOPS_RB.open('home'); });
    await p.waitForTimeout(2500); return { ctx, p }; };
  // raise the three notices in one tick, the way a match end can: the real 100+ toast, a core-style achievement toast, a sponsor note
  const raise = p => p.evaluate(() => { TOPS_TOAST.show('Ton visit', 104);
    let h = document.getElementById('achToasts'); if (!h) { h = document.createElement('div'); h.id = 'achToasts'; h.className = 'ach-toasts'; document.body.appendChild(h); }
    const a = document.createElement('div'); a.className = 'ach-t tc-tier t-L'; a.innerHTML = '<i class="tc-medal tc-gold"><b>★</b></i><div><small>Title won</small><b>Kauri Arms Pub League</b><span>A new trophy for the cabinet</span></div>'; h.appendChild(a);
    const n = document.createElement('div'); n.className = 's4sp-note'; n.setAttribute('role', 'status'); n.textContent = 'Parcel on its way from your sponsor.'; document.body.appendChild(n); });
  // sample what is on screen every 80 ms: how many notices at once, and the order each first appeared
  const watch = (p, ms) => p.evaluate(ms => new Promise(res => { const seenK = [], max = { n: 0 }; const t0 = performance.now();
    const iv = setInterval(() => { const v = [...document.querySelectorAll('.ach-t:not(.out), .s4tt:not(.out), .s4sp-note')].filter(e => e.isConnected && e.getClientRects().length);
      max.n = Math.max(max.n, v.length); v.forEach(e => { const k = e.classList.contains('ach-t') ? 'ach' : e.classList.contains('s4tt') ? 'tt' : 'note'; if (!seenK.includes(k)) seenK.push(k); });
      if (performance.now() - t0 > ms) { clearInterval(iv); res({ max: max.n, order: seenK }); } }, 80); }), ms);
  const vis = p => p.evaluate(() => [...document.querySelectorAll('.ach-t:not(.out), .s4tt:not(.out), .s4sp-note')].filter(e => e.isConnected && e.getClientRects().length).length);

  { const { ctx, p } = await open('');
    out.on = await p.evaluate(() => !!(window.TOPS_QUEUE && TOPS_QUEUE.on)); if (!out.on) fail.push('default: the queue is on');
    // A
    await raise(p); out.A = await watch(p, 12500); const stA = await p.evaluate(() => TOPS_QUEUE.stats());
    if (out.A.max !== 1) fail.push('A: one notice at a time, saw ' + out.A.max); if (out.A.order.join() !== 'tt,ach,note') fail.push('A: all three, in order raised (tt,ach,note), got ' + out.A.order); if (stA.pending) fail.push('A: nothing left waiting');
    // B: the level card holds a notice, then it shows
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 's4Lvl'; d.style.cssText = 'position:fixed;inset:0;z-index:5'; document.body.appendChild(d); });
    await p.evaluate(() => { const h = document.getElementById('achToasts'); const a = document.createElement('div'); a.className = 'ach-t'; a.innerHTML = '<div><small>Achievement</small><b>Held one</b></div>'; h.appendChild(a); });
    await p.waitForTimeout(1500); out.B1 = await vis(p); if (out.B1 !== 0) fail.push('B: nothing shows over the level card, saw ' + out.B1);
    await p.evaluate(() => document.getElementById('s4Lvl').remove()); await p.waitForTimeout(700); out.B2 = await vis(p); if (out.B2 !== 1) fail.push('B: the held notice shows once the card is gone, saw ' + out.B2);
    if (p._pe.length) fail.push('A/B page errors ' + p._pe.slice(0, 2)); await ctx.close(); }
  { const { ctx, p } = await open('&queue=0');
    out.off = await p.evaluate(() => !!(window.TOPS_QUEUE && TOPS_QUEUE.on)); if (out.off) fail.push('C: ?queue=0 installs nothing');
    await raise(p); out.C = await watch(p, 1200); if (out.C.max < 2) fail.push('C: ?queue=0 is the old behaviour (notices together), saw max ' + out.C.max + ' ' + out.C.order);
    if (p._pe.length) fail.push('C page errors ' + p._pe.slice(0, 2)); await ctx.close(); }
  for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) { const { ctx, p } = await open('', vp), tag = vp.width + 'x' + vp.height;
    await p.evaluate(() => { const v = C3.V3(), from = { lv: v.lv, xp: 10, need: C3.lvNeed(v.lv) }; v.lv = v.lv + 1; try { TOPS_S4LVUP.show(from, v); } catch (e) {} });
    await p.waitForTimeout(500); await raise(p); await p.waitForTimeout(3600); out['lv' + tag] = { card: await p.evaluate(() => !!document.getElementById('s4Lvl')), notices: await vis(p) };
    if (!out['lv' + tag].card) fail.push(tag + ': level card up for the still'); if (out['lv' + tag].notices) fail.push(tag + ': no notice over the level card, saw ' + out['lv' + tag].notices);
    await p.screenshot({ path: path.join(OUT, `queue-levelcard-3-waiting-${tag}.png`) });
    await p.evaluate(() => { const g = document.querySelector('#s4Lvl .lv-go'); if (g) { g.click(); setTimeout(() => { const g2 = document.querySelector('#s4Lvl .lv-go'); g2 && g2.click(); }, 700); setTimeout(() => { const g3 = document.querySelector('#s4Lvl .lv-go'); g3 && g3.click(); }, 1400); } });
    await p.waitForTimeout(3000); out['after' + tag] = await vis(p); if (out['after' + tag] > 1) fail.push(tag + ': one notice after Continue, saw ' + out['after' + tag]);
    await p.screenshot({ path: path.join(OUT, `queue-after-continue-one-notice-${tag}.png`) }); await ctx.close(); }
  // D. ten notices across overlapping moments: a level card up, notices raised behind it and while the lane is busy, the card closed, a second card, a trip to the hub and back.
  //    Every notice shows exactly once, in the order it arrived, none lost.
  { const { ctx, p } = await open('');
    await p.evaluate(() => { window.__sn = []; window.__sw = new WeakSet(); window.__siv = setInterval(() => { document.querySelectorAll('.ach-t, .s4tt, .s4sp-note').forEach(e => { if (!e.isConnected || !e.getClientRects().length || window.__sw.has(e)) return; window.__sw.add(e); window.__sn.push(e.textContent.replace(/\s+/g, ' ').trim()); }); }, 40); });
    const card = () => p.evaluate(() => { if (document.getElementById('s4Lvl')) return; const d = document.createElement('div'); d.id = 's4Lvl'; d.style.cssText = 'position:fixed;inset:0;z-index:5'; document.body.appendChild(d); });
    const uncard = () => p.evaluate(() => { const d = document.getElementById('s4Lvl'); if (d) d.remove(); });
    const ach = (i, extra) => p.evaluate(i => { let h = document.getElementById('achToasts'); if (!h) { h = document.createElement('div'); h.id = 'achToasts'; h.className = 'ach-toasts'; document.body.appendChild(h); } const a = document.createElement('div'); a.className = 'ach-t'; a.innerHTML = '<div><small>Achievement</small><b>QA-ACH-' + i + '</b></div>'; h.appendChild(a); }, i);
    const note = i => p.evaluate(i => { const n = document.createElement('div'); n.className = 's4sp-note'; n.setAttribute('role', 'status'); n.textContent = 'QA-NOTE-' + i; document.body.appendChild(n); }, i);
    const ton = v => p.evaluate(v => TOPS_TOAST.show('Ton visit', v), v);
    const want = ['QA-ACH-1', '101', 'QA-NOTE-1', 'QA-ACH-2', '102', 'QA-NOTE-2', 'QA-ACH-3', '103', 'QA-NOTE-3', 'QA-ACH-4'];
    await card(); await ach(1); await ton(101); await note(1); await ach(2); await ton(102); await note(2);   // six arrive behind the card
    await p.waitForTimeout(1500); await uncard(); await p.waitForTimeout(400);
    await ach(3); await ton(103); await note(3); await ach(4);                                              // four more arrive while the lane is busy
    await p.waitForTimeout(2500); await card(); await p.waitForTimeout(2500);                                // a second card mid-flow
    await p.evaluate(() => { try { if (typeof showHub === 'function') showHub(); } catch (e) {} try { TOPS_RB.open('home'); } catch (e) {} });   // away to the hub and back
    await p.waitForTimeout(1500); await uncard();
    for (let i = 0; i < 160; i++) { const done = await p.evaluate(w => w.every(k => window.__sn.some(t => t.includes(k))), want); if (done) break; await p.waitForTimeout(500); }
    await p.waitForTimeout(1500);
    const seen = await p.evaluate(() => window.__sn.slice()); const st = await p.evaluate(() => TOPS_QUEUE.stats()); out.D = { seen, st };
    const idx = want.map(k => seen.findIndex(t => t.includes(k)));
    if (idx.some(i => i < 0)) fail.push('D: a notice was lost: ' + want.filter((k, i) => idx[i] < 0).join(',') + ' | saw ' + JSON.stringify(seen));
    else if (idx.some((v, i) => i && v <= idx[i - 1])) fail.push('D: not in arrival order: ' + JSON.stringify(seen));
    const dup = want.filter(k => seen.filter(t => t.includes(k)).length !== 1); if (dup.length) fail.push('D: not exactly once: ' + dup.join(',') + ' | saw ' + JSON.stringify(seen));
    if (st.pending) fail.push('D: left waiting ' + st.pending);
    if (p._pe.length) fail.push('D page errors ' + p._pe.slice(0, 2)); await ctx.close(); }
  // E. a level card that is mounted but hidden does not hold a notice back
  { const { ctx, p } = await open('');
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 's4Lvl'; d.hidden = true; d.style.display = 'none'; document.body.appendChild(d); });
    await p.evaluate(() => { const n = document.createElement('div'); n.className = 's4sp-note'; n.textContent = 'QA-HIDDEN-CARD'; document.body.appendChild(n); });
    await p.waitForTimeout(1200); out.E = await p.evaluate(() => [...document.querySelectorAll('.s4sp-note')].filter(e => e.isConnected && e.getClientRects().length && /QA-HIDDEN-CARD/.test(e.textContent)).length);
    if (out.E !== 1) fail.push('E: a hidden mounted level card held a notice back, saw ' + out.E); await ctx.close(); }
  await b.close(); srv.close(); console.log(JSON.stringify(out)); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('s4-queue ok');
})();
