// S4 haptics on iPhone (Experience, tc/s4haptic.js, ?s4=1). usage: node tests/s4-haptic.js [dir]   (~20 s)
//  A. iPhone UA with no navigator.vibrate: vibrate is filled in; [30,40,60] = the 'on' segments as switch ticks (the 30 ms one once, the 60 ms one twice = 3).
//  B. save.haptics === false: no ticks.  C. A browser that has vibrate keeps its own.  D. ?s4=0: not filled in.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const fail = [], out = {};
  const open = async (flag, ios) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: ios ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' : undefined });
    const p = await ctx.newPage(); if (ios) await p.addInitScript(() => { try { delete Navigator.prototype.vibrate; } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => r.abort()); await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForTimeout(3000); return { ctx, p }; };
  { const { ctx, p } = await open('1', true);
    out.A = await p.evaluate(async () => { const has = typeof navigator.vibrate === 'function' && !!window.TOPS_S4HAPTIC; let clicks = 0; if (!has) return { has };
      navigator.vibrate([30, 40, 60]); await new Promise(r => setTimeout(r, 400)); clicks = TOPS_S4HAPTIC.ticks(); const sw = !!document.querySelector('input[switch]#s4HapSw');
      try { save.haptics = false; } catch (e) {} const c0 = TOPS_S4HAPTIC.ticks(); navigator.vibrate(40); await new Promise(r => setTimeout(r, 200)); const off = TOPS_S4HAPTIC.ticks() - c0; return { has, clicks, sw, off }; });
    if (!out.A.has || out.A.clicks !== 3 || !out.A.sw) fail.push('A iPhone: vibrate filled in, 3 ticks (30 = one, 60 = two) ' + JSON.stringify(out.A)); if (out.A.off) fail.push('B haptics off: no ticks ' + out.A.off); await ctx.close(); }
  { const { ctx, p } = await open('1', false); out.C = await p.evaluate(() => !window.TOPS_S4HAPTIC); if (!out.C) fail.push('C a browser with vibrate keeps its own'); await ctx.close(); }
  { const { ctx, p } = await open('0', true); out.D = await p.evaluate(() => !window.TOPS_S4HAPTIC && typeof navigator.vibrate !== 'function'); if (!out.D) fail.push('D ?s4=0: not filled in'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-haptic FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out)); process.exit(1); }
  console.log('s4-haptic PASS ' + JSON.stringify(out));
})();
