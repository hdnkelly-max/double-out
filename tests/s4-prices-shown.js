// (Season 5: this is the old house, drawn only with ?look=0) SHOWN PRICE = CHARGED PRICE (Producer 30 Nov 20:52: Q&D saw 'Renovate · $60' charge $500). Through the real buttons, ?s4=1, 390x844:
//  every RENOVATE (shack -> ... -> beach, and the mansion for a World Champion), every inside REPAIR and every outside REPAIR (Fix · $X),
//  inside and outside ITEM BUYS (Buy · $X, Fix + buy · $X, a fence that replaces the broken one): the bank moves by exactly the $ on the
//  button that was tapped, once. Hard cap 280 s.
// usage: node tests/s4-prices-shown.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'), shots = process.argv[3] || null;
(async () => {
  if (!/TOPS_S4HOUSE/.test(fs.readFileSync(path.join(dir, 'double-out.html'), 'utf8'))) { console.log('SKIP s4-prices-shown: no house hub'); process.exit(0); }
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 400)); };
  const kill = setTimeout(() => { console.log('FAIL s4-prices-shown: over 280 s'); process.exit(1); }, 280000);
  const mk = async (qs) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p.pe = []; p.on('pageerror', e => p.pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 120000 }); await p.waitForFunction(() => window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 120000 }); await p.waitForTimeout(800); return p; };
  const home = async (p, o) => { await p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); const c = career(), k = c.circuit; Object.assign(k, o.k || {}); c.bank = o.bank; if (o.tier != null) c.home = { tier: o.tier }; save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }, o);
    await p.waitForTimeout(900); await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh'), null, { timeout: 20000 }); await p.waitForTimeout(400); };
  const $ = s => { const m = /\$([\d,]+)/.exec(s || ''); return m ? +m[1].replace(/,/g, '') : null; };
  const checked = { reno: 0, rep: 0, xrep: 0, buy: 0, xbuy: 0 };
  // tap a button in the page; return { shown, delta } (shown: the $ on its bold line; delta: bank before - bank after, 1.2 s later)
  const tap = async (p, sel) => p.evaluate(async sel => { const b = document.querySelector(sel); if (!b || b.disabled) return null; const t = (b.querySelector('b') || b).innerText;
    const b0 = career().bank; b.click(); await new Promise(r => setTimeout(r, 1200)); return { t, b0, b1: career().bank }; }, sel);
  const same = (r, what) => { if (!r) { f.push(what + ': no button'); return; } const s = $(r.t); ok(s != null && r.b0 - r.b1 === s, what + ': shown ' + r.t + ' = charged', r); };
  const sheet = async (p, tab) => { await p.evaluate(() => { const s = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (s) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip [data-hh="renovate"]').click()); await p.waitForTimeout(700);
    if (tab) { await p.evaluate(tb => { const b = document.querySelector('#rbApp .s4hs-sh [data-tb="' + tb + '"]'); if (b) b.click(); }, tab); await p.waitForTimeout(400); } };
  try {
    const p = await mk('?s4=1&look=0');
    // ---------- RENOVATE: every stage ----------
    for (let t = 0; t < 6; t++) { await p.evaluate(() => { const s = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (s) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(200); await home(p, { bank: 2000000 }); await p.evaluate(t => { const c = career(); c.home = { tier: t, stage: t, rv: 1, repair: {}, log: [], owned: [], equipped: {}, styles: ['classic'], style: 'classic' };
        if (t === 5) c.circuit.history.push({ id: 'worlds', fin: 'W', level: 6, week: 1 }); TOPS_RB.open('home'); }, t); await p.waitForTimeout(700);
      await sheet(p, 'rn'); same(await tap(p, '#rbApp .s4hs-sh [data-reno]'), 'renovate from stage ' + (t + 1)); checked.reno++; }
    // ---------- REPAIRS inside (Upgrade > Repairs) and outside (Fix up outside) ----------
    await p.evaluate(() => { const s = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (s) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(200); await home(p, { bank: 2000000 }); await p.waitForTimeout(500);
    for (let i = 0; i < 6; i++) { await sheet(p, 'rp'); const id = await p.evaluate(() => { const b = document.querySelector('#rbApp .s4hs-sh [data-fix]'); return b ? b.dataset.fix : null; }); if (!id) break;
      same(await tap(p, '#rbApp .s4hs-sh [data-fix]'), 'inside repair ' + id); checked.rep++; }
    await p.evaluate(() => { const s = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (s) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip [data-hh="ext"]').click()); await p.waitForTimeout(2500);
    for (let i = 0; i < 7; i++) { await p.evaluate(() => { const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); const b = document.querySelector('#rbApp .s4xo-btn'); if (b) b.click(); }); await p.waitForTimeout(400);
      const id = await p.evaluate(() => { const b = document.querySelector('#rbApp .s4xo-sh [data-xfix]'); return b ? b.dataset.xfix : null; }); if (!id) break;
      same(await tap(p, '#rbApp .s4xo-sh [data-xfix]'), 'outside repair ' + id); checked.xrep++; }
    // ---------- ITEM BUYS inside: a plain buy, and Fix + buy (paint while the walls are open) ----------
    await p.evaluate(() => { const s = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (s) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(200); await home(p, { bank: 2000000 }); await p.waitForTimeout(500); await p.evaluate(() => { const b = document.querySelector('#rbApp .s4hh-strip [data-hh="int"]'); if (b) b.click(); }); await p.waitForTimeout(500);
    const buyIn = async (grp, slot, pickFn, what) => { await sheet(p, 'cz'); await p.evaluate(([g, s]) => { const a = document.querySelector('#rbApp .s4hs-sh [data-gp="' + g + '"]'); if (a) a.click(); const b = document.querySelector('#rbApp .s4hs-sh .sl [data-sl="' + s + '"]'); if (b) b.click(); }, [grp, slot]); await p.waitForTimeout(300);
      const id = await p.evaluate(pickFn); if (!id) { f.push(what + ': no tile ' + JSON.stringify(await p.evaluate(() => ({ tb: (document.querySelector('#rbApp .s4hs-sh [data-tb][aria-selected="true"]') || {}).dataset, gp: [...document.querySelectorAll('#rbApp .s4hs-sh [data-gp]')].map(x => x.dataset.gp), tiles: [...document.querySelectorAll('#rbApp .s4hs-sh .rw [data-it]')].map(b => b.dataset.it + ':' + b.className) })))); return; } await p.evaluate(id => document.querySelector('#rbApp .s4hs-sh [data-it="' + id + '"]').click(), id); await p.waitForTimeout(400);
      const v = await p.evaluate(() => !!document.querySelector('#rbApp .s4hh-room.in')); ok(v, what + ': on the inside view'); same(await tap(p, '#rbApp .s4hs-sh [data-buy]'), what + ' ' + id); checked.buy++; };
    const firstBuy = () => { const t = [...document.querySelectorAll('#rbApp .s4hs-sh .rw [data-it]')].find(b => b.dataset.it && /hs-buy/.test(b.className)); return t ? t.dataset.it : null; };
    await buyIn('darts', 'board', firstBuy, 'inside buy (board)');
    await buyIn('decor', 'paint', firstBuy, 'inside Fix + buy (paint, walls open)');
    await buyIn('darts', 'oche', firstBuy, 'inside Fix + buy (oche, floor open)');
    // ---------- ITEM BUYS outside: Fix + buy (door, repaint open), a replacement (fence), garden ----------
    await p.evaluate(() => { const s = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (s) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(200); await home(p, { bank: 2000000 }); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip [data-hh="ext"]').click()); await p.waitForTimeout(2500);
    const buyOut = async (grp, slot, what) => { await p.evaluate(() => { const s = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (s) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip [data-hh="renovate"]').click()); await p.waitForTimeout(700);
      await p.evaluate(([g, s]) => { const a = document.querySelector('#rbApp .s4hs-sh [data-gp="' + g + '"]'); if (a) a.click(); const b = document.querySelector('#rbApp .s4hs-sh .sl [data-sl="' + s + '"]'); if (b) b.click(); }, [grp, slot]); await p.waitForTimeout(300);
      const id = await p.evaluate(firstBuy); if (!id) { f.push(what + ': no tile'); return; } await p.evaluate(id => document.querySelector('#rbApp .s4hs-sh [data-it="' + id + '"]').click(), id); await p.waitForTimeout(600);
      same(await tap(p, '#rbApp .s4hs-sh [data-buy]'), what + ' ' + id); checked.xbuy++; };
    await buyOut('front', 'ext_door', 'outside Fix + buy (door)');
    await buyOut('front', 'ext_fence', 'outside replacement (fence)');
    await buyOut('garden', 'ext_plants', 'outside Fix + buy (garden)');
    ok(checked.reno === 6 && checked.rep >= 5 && checked.xrep >= 6 && checked.buy === 3 && checked.xbuy === 3, 'every kind was checked', checked);
    ok(!p.pe.filter(e => !/THREE is not defined/.test(e)).length, 'no page errors', p.pe.slice(0, 3));
  } catch (e) { f.push('threw ' + e.message); }
  clearTimeout(kill); await b.close(); srv.close(); console.log(f.length ? 'FAIL s4-prices-shown\n - ' + f.join('\n - ') : 'PASS s4-prices-shown ' + JSON.stringify(checked)); process.exit(f.length ? 1 : 0);
})();
