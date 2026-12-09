// Day-2 return row on the real page (Career, 10 Dec; doc 149 section 5): OFF by default; with ?s4return=1 the Phone hub shows level progress and the next unlock under the hero for a player who has finished a match, nothing for a brand-new career, and writes nothing.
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

    const seed = (pp, lv, xp, wins) => pp.evaluate(([lv, xp, wins]) => { const k = career(); k.v3 = Object.assign(k.v3 || {}, { lv, xp }); k.wins = wins; }, [lv, xp, wins]);
    const bounce = async pp => { await pp.click('[data-s4p="results"]'); await pp.waitForTimeout(300); await pp.click('[data-s4p="now"]'); await pp.waitForTimeout(500); };
    const grab = pp => pp.evaluate(() => { const n = [...document.querySelectorAll('#rbMain .s4p-nu')]; return { n: n.length, txt: n.map(x => x.innerText.replace(/\s+/g, ' ')), prev: n[0] && n[0].previousElementSibling ? n[0].previousElementSibling.className : null, ov: document.documentElement.scrollWidth > 392 }; });
    await at(p, 2, 100, 0); await seed(p, 3, 42, 1); await bounce(p); const off = await grab(p); out.off = off; if (off.n) fail.push('off by default: no Next up row ' + JSON.stringify(off)); await ctx.close();
    const o2 = await open('?s4=1&s4return=1'), q = o2.p; await at(q, 2, 100, 0); await seed(q, 1, 0, 0); await bounce(q); const fresh = await grab(q); out.fresh = fresh; if (fresh.n) fail.push('a brand-new career (nothing finished) shows no Next up row');
    await seed(q, 3, 42, 1); await bounce(q); const on = await grab(q); out.on = on; if (process.env.SHOT_DIR) await q.screenshot({ path: path.join(process.env.SHOT_DIR, 'nextup.png') });
    if (on.n !== 1 || !/next up/i.test(on.txt[0]) || !/Level 3 · 42\/190 XP/.test(on.txt[0]) || !/Next unlock.*Level 4 ·/i.test(on.txt[0])) fail.push('on: one row with level progress and the next unlock: ' + JSON.stringify(on)); if (on.ov) fail.push('no horizontal scroll at 390');
    const before = await q.evaluate(() => JSON.stringify(career())); await bounce(q); await bounce(q); const afterS = await q.evaluate(() => JSON.stringify(career())); if (before !== afterS) fail.push('viewing the row writes nothing');
    await seed(q, 9, 236, 1); await bounce(q); await q.setViewportSize({ width: 360, height: 800 }); await q.waitForTimeout(400); const w360 = await q.evaluate(() => ({ ov: document.documentElement.scrollWidth > 362, txt: (document.querySelector('#rbMain .s4p-nu') || { innerText: '' }).innerText.replace(/\s+/g, ' ') })); out.w360 = w360; if (w360.ov) fail.push('no horizontal scroll at 360 with the longest unlock line: ' + w360.txt); if (process.env.SHOT_DIR) await q.screenshot({ path: path.join(process.env.SHOT_DIR, 'nextup360.png') }); await q.setViewportSize({ width: 390, height: 844 }); await q.waitForTimeout(300);
    await q.click('[data-s4p="results"]'); await q.waitForTimeout(300); if ((await grab(q)).n) fail.push('the row is on the This week tab only'); if (o2.p._pe.length) fail.push('page errors: ' + o2.p._pe.slice(0, 2).join(' | ')); await o2.ctx.close();
    if (p._pe.length) fail.push('page errors: ' + p._pe.slice(0, 2).join(' | ')); await ctx.close();
  } catch (e) { fail.push('crash ' + e.message); }
  await b.close(); srv.close(); console.log(fail.length ? 's4-return-page FAIL\n- ' + fail.join('\n- ') + '\n' + JSON.stringify(out).slice(0, 900) : 's4-return-page PASS'); process.exit(fail.length ? 1 : 0);
})();
