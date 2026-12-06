// ENG-MODEL-GATE: a match never starts with the stand-in for the player's own Tripo model. beginMatch waits (loading card, 12 s cap) for it,
// and starts at once if the file is dead. usage: node tests/model-gate.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(dir, u === '/' ? 'index.html' : u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fails = [], out = {}; let baseCnt = null;
  for (const mode of ['slow', 'dead', 'fast', 'stuck', 'dup']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const pe = [], logs = []; p.on('pageerror', e => pe.push(e.message)); p.on('console', m => { if (/match_gate/.test(m.text())) logs.push(m.text()); });
    await p.addInitScript(() => { try { window.__MG_FORCE=1;localStorage.setItem('tops_q20_app', 'noreset'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    let held = true; if (mode !== 'fast') await p.route(/chars\/hayden\.glb/, async r => { if (mode === 'dead') { r.abort(); return; } while (held) await new Promise(s => setTimeout(s, 100)); r.continue(); });
    await p.goto(base); await p.waitForFunction(() => window.TC_API && typeof S !== 'undefined' && window.C3 && window.TOPS_RIGS, null, { timeout: 180000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; save.totThrows = 400; save.s3WelSeen = 1; save.tcWelSeen = 1; $('login').hidden = true; newCareer(); const c = career(); c.tier = 0; c.bank = 640; persist(); });
    const pre = await p.evaluate(() => ({ tripo: !!window.TOPS_TRIPO, me: window.TOPS_TRME && TOPS_TRME(), have: TOPS_RIGS().ids.includes('hayden') }));
    if (!pre.tripo || pre.me !== 'hayden') { fails.push(mode + ': Tripo player not on (' + JSON.stringify(pre) + ')'); await p.close(); continue; }
    if (pre.have && mode !== 'fast') { fails.push(mode + ': hayden already loaded before the match, cannot test the gate'); await p.close(); continue; }
    const start = () => p.evaluate(() => { const n = nextOpponent(); V.walkOn = () => {}; if (!window.__cnt) { window.__cnt = 0; window.__last = null; setInterval(() => { if (typeof S !== 'undefined' && S && S !== window.__last) { window.__last = S; window.__cnt++; } }, 10); } beginMatch({ mode: 'career', tier: 0, p0: 'Hayden', oppKey: n.oppKey, oppName: n.oppName, oppAvg: 40, legs: 3, start: 301 }); });
    const live = () => p.evaluate(() => !!(typeof S !== 'undefined' && S && !S.done && S.p)), card = () => p.evaluate(() => { const e = document.getElementById('mgLoad'); return !!e && !e.hidden; });
    await start(); if (mode === 'dup') { await start(); await start(); }
    await p.waitForTimeout(1800); const mid = { started: await live(), card: await card() };
    if (mode === 'slow' || mode === 'dup') { if (mid.started) fails.push(mode + ': the match started before the player model landed'); if (!mid.card) fails.push(mode + ': no loading card while waiting'); held = false;
      await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p, null, { timeout: 20000 }).catch(() => fails.push(mode + ': match never started after the file landed')); const have = await p.evaluate(() => TOPS_RIGS().ids.includes('hayden')); if (!have) fails.push(mode + ': started without hayden in RIGS');
      if (mode === 'dup') { await p.waitForTimeout(800); const n = await p.evaluate(() => window.__cnt); if (n !== baseCnt) fails.push('dup: ' + n + ' opponent builds for 3 calls (one call builds ' + baseCnt + ')'); } }
    else if (mode === 'stuck') { if (mid.started) fails.push('stuck: started before the cap'); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p, null, { timeout: 14000 }).catch(() => fails.push('stuck: the 12 s cap did not start the match')); }
    else if (mode === 'dead') { if (!mid.started) fails.push('dead: a dead file must not hold the match'); }
    else if (!mid.started) fails.push('fast: match did not start'); else baseCnt = await p.evaluate(() => window.__cnt);
    await p.waitForTimeout(600); if (await card()) fails.push(mode + ': loading card still up after the start');
    out[mode] = { mid, logs: logs.slice(0, 2), err: pe.slice(0, 2) }; await p.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out)); console.log(fails.length ? 'model-gate: FAIL\n' + fails.join('\n') : 'model-gate: PASS'); process.exit(fails.length ? 1 : 0);
})();
