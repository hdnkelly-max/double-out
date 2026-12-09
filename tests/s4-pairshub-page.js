// Pairs hub on the real page (Career, 10 Dec): week 1 and 3 say nothing about pairs, weeks 2 and 4 name the partner once, and viewing never locks a partner.
// The Palace season screen (Experience wip/s4/palace-season; Career, rb/s4palace.js) on the Circuit tab, ?s4=1. usage: node tests/s4-palace-season.js [dir]
//  Palace week 9 with this year's real results: title + week 9/52; season so far from c.history (titles, money won, best finish); the year strip
//  (PL bar, World Cup / Grand Slam / Worlds pins, You at week 9); the hero is this week's big night with the real Book button (data-s3book),
//  and booking it books it; other events this week keep their own Book buttons; highlights and the Worlds countdown from Career's calendar.
//  Week 1 (only tour events on): the skip sits on the hero (Engine's data-s4skip). Peek: tapping the Grand Slam shows it (no Book button,
//  a Skip to Grand Slam), Back to now restores the wired hero and booking still works. Results tab, a live event, broke, a lower level and
//  ?s4=0 are left as they were. No page errors, no horizontal scroll at 390 and 360.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_CIRCUIT, null, { timeout: 240000 }); await p.waitForTimeout(1200); return { ctx, p }; };
  const at = async (p, week, bank, level) => { await p.evaluate(([week, bank, level]) => { document.querySelectorAll('.s4h-skc,.s4h-sktoast').forEach(e => e.remove()); save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.tier = level; const k = c.circuit; k.level = level; k.week = week; k.grants = { [level]: 1 }; k.card = level >= 5; k.bank = bank; c.bank = bank; persist(); $('login').hidden = true; showHub('play'); }, [week, bank, level]);
    await p.waitForTimeout(1500); await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('circuit'); }); await p.waitForTimeout(900); };
  const look = p => p.evaluate(() => ({ pairs: [...document.querySelectorAll('#rbMain .s4h-pairs')].map(x => x.textContent.trim()), txt: document.querySelector('#rbMain') ? document.querySelector('#rbMain').innerText.replace(/\s+/g, ' ') : '', fmt: [...document.querySelectorAll('#rbMain .fmt, #rbMain .s4h-meta')].map(x => x.textContent.trim()) }));
  try { const { ctx, p } = await open('?s4=1');

    for (const [wk, want] of [[1, false], [2, true], [3, false], [4, true]]) { await at(p, wk, 100, 0); await p.waitForTimeout(600); const r = await look(p); out['w' + wk] = r; if (process.env.SHOT_DIR) await p.screenshot({ path: path.join(process.env.SHOT_DIR, 'pairshub_w' + wk + '.png') });
      const line = r.pairs.length === 1 && r.pairs[0] === 'Pairs night: you and Tama take turns throwing. You share one score.', saysPairs = r.fmt.some(x => /^Pairs ·/.test(x)) || /Pairs · \d/.test(r.txt);
      if (want && !line) fail.push('week ' + wk + ': a pairs night shows the partner line once: ' + JSON.stringify(r.pairs)); if (!want && r.pairs.length) fail.push('week ' + wk + ': a singles night must not show the pairs line');
      if (!want && saysPairs) fail.push('week ' + wk + ': a singles night must not say Pairs (' + JSON.stringify(r.fmt) + ')'); }
    const lock = await p.evaluate(() => career().circuit.partner || null); if (lock) fail.push('showing the hub must not lock a partner: ' + JSON.stringify(lock));
    if (p._pe.length) fail.push('page errors: ' + p._pe.slice(0, 2).join(' | ')); await ctx.close();
  } catch (e) { fail.push('crash ' + e.message); }
  await b.close(); srv.close(); console.log(fail.length ? 's4-pairshub-page FAIL\n- ' + fail.join('\n- ') + '\n' + JSON.stringify(out).slice(0, 900) : 's4-pairshub-page PASS'); process.exit(fail.length ? 1 : 0);
})();
