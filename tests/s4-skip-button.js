// The Palace's "Skip to {next big night}" on the Circuit tab (?s4=1; Career's TOPS_CIRCUIT.skipPlan / skipTo own the rules). usage: node tests/s4-skip-button.js [dir]
//  Palace, week 1, a full tour budget: the hero poster has Skip to Premier League · week 6 (5 rest weeks, nothing to pay); a routine-only skip
//  asks too (5 tour weeks skipped, cost $0; Stay has the focus); Skip: week 6, bank and history unchanged, nothing booked, a toast, the PL night leads.
//  Week 22: the skip to the World Cup passes the play-offs, so it asks first; Escape keeps week 22; Skip goes to week 23 with the World Cup first.
//  A tour budget under the Worlds trip: the button is off and says why. A week with a big night on, a lower level, or ?s4=0: no button.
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
  const btn = p => p.evaluate(() => { const s = document.querySelector('#rbMain .s4h-skip'); if (!s) return null; return { id: s.dataset.s4skip || null, off: s.disabled, t: s.textContent.replace(/\s+/g, ' ').trim(), inRec: !!s.closest('.s4h-post.rec') || !document.querySelector('.s4h-post.rec') }; });
  const st = p => p.evaluate(() => { const k = career().circuit; return { week: k.week, bank: k.bank, cbank: career().bank, h: (k.history || []).length, booked: !!k.booked, live: !!k.live, rec: (() => { const r = document.querySelector('#rbMain .s4h-post.rec h3'); return r ? r.textContent : null; })(), toast: (document.querySelector('.s4h-sktoast') || {}).textContent || null, dlg: !!document.querySelector('.s4h-skc') }; });
  { const { p, ctx } = await open('?s4=1');
    await at(p, 1, 300000, 6); const a = out.w1 = { btn: await btn(p), before: await st(p) };
    if (!a.btn || a.btn.id !== 'pl_night' || a.btn.off || !/Skip to Premier League · week 6/.test(a.btn.t) || !/5 rest weeks, nothing to pay/.test(a.btn.t) || !a.btn.inRec) fail.push('week 1 button ' + JSON.stringify(a.btn));
    await p.evaluate(() => document.querySelector('[data-s4skip]').click()); await p.waitForTimeout(500);
    a.ask = await p.evaluate(() => { const d = document.querySelector('.s4h-skc'); return d ? { rows: [...d.querySelectorAll('li')].map(x => x.textContent), focus: document.activeElement && document.activeElement.className } : null; });
    if (!a.ask || !a.ask.rows.some(r => /Tour weeks skipped\s*5/.test(r)) || !a.ask.rows.some(r => /Cost\s*\$0/.test(r)) || a.ask.focus !== 's4h-skno') fail.push('week 1 asks ' + JSON.stringify(a.ask));
    await p.keyboard.press('Enter'); await p.waitForTimeout(300); a.enter = await st(p); if (a.enter.week !== 1 || a.enter.dlg) fail.push('Enter on Stay keeps week 1 ' + JSON.stringify(a.enter));
    await p.evaluate(() => document.querySelector('[data-s4skip]').click()); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('.s4h-skgo').click()); await p.waitForTimeout(700); a.after = await st(p);
    if (a.after.dlg || a.after.week !== 6 || a.after.bank !== a.before.bank || a.after.cbank !== a.before.cbank || a.after.h !== a.before.h || a.after.booked || a.after.live || !/Week 6/.test(a.after.toast || '') || !/Premier League/i.test(a.after.rec || '')) fail.push('week 1 skip ' + JSON.stringify(a));
    out.w6 = await btn(p); if (out.w6) fail.push('a big night is on: no skip ' + JSON.stringify(out.w6));
    await at(p, 22, 300000, 6); const c = out.w22 = { btn: await btn(p) };
    if (!c.btn || c.btn.id !== 'wc_pairs' || !/week 23/.test(c.btn.t) || !/passes the play-offs/.test(c.btn.t)) fail.push('week 22 button ' + JSON.stringify(c.btn));
    await p.evaluate(() => document.querySelector('[data-s4skip]').click()); await p.waitForTimeout(500);
    c.ask = await p.evaluate(() => { const d = document.querySelector('.s4h-skc'); return d ? { h: d.querySelector('h3').textContent, rows: [...d.querySelectorAll('li')].map(x => x.textContent), focus: document.activeElement && document.activeElement.className, modal: d.getAttribute('aria-modal') } : null; });
    if (!c.ask || !/Skip to the World Cup\?/.test(c.ask.h) || !c.ask.rows.some(r => /play-offs/i.test(r)) || c.ask.focus !== 's4h-skno' || c.ask.modal !== 'true') fail.push('week 22 asks ' + JSON.stringify(c.ask));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); c.esc = await st(p); if (c.esc.dlg || c.esc.week !== 22) fail.push('Escape keeps week 22 ' + JSON.stringify(c.esc));
    await p.evaluate(() => document.querySelector('[data-s4skip]').click()); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('.s4h-skgo').click()); await p.waitForTimeout(700);
    c.after = await st(p); if (c.after.dlg || c.after.week !== 23 || !/World Cup/.test(c.after.rec || '') || !/Week 23\. The World Cup is on/.test(c.after.toast || '')) fail.push('week 22 skip ' + JSON.stringify(c.after));
    await at(p, 3, 300, 6); out.low = await btn(p); if (!out.low || !out.low.off || !/Keep \$3,000 for the Worlds trip\. Your budget: \$300\./.test(out.low.t)) fail.push('low budget: off with why ' + JSON.stringify(out.low));
    await at(p, 3, 300000, 3); out.lower = await btn(p); if (out.lower) fail.push('lower level: no skip ' + JSON.stringify(out.lower));
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await open('?s4=0'); await at(p, 1, 300000, 6); out.off = await btn(p); if (out.off) fail.push('off ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-skip-button'); })();
