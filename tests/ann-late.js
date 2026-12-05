// doc 105 addendum: the 'event won' result sheet is not lost when the loading screen covers the page for more than 16 s (slow boot). rb/s3.js tryAnn
// used to give up after 16 s. Here the loader is held for 45 s on the page after the win; the sheet must show once it lifts. node tests/ann-late.js [dir]
const { chromium } = require('playwright'); const path = require('path'); const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  const pe = []; p.on('pageerror', e => pe.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); const fail = [];
  const boot = async (qs) => { await p.goto('file://' + dir + '/index.html' + qs, { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.C3, null, { timeout: 180000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; if (!save.career) newCareer(); const c = career(); if (!window.TOPS_S3FLAG) { c.stage = 'season'; if (!c.season) newSeason(c); } save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub('play'); }); await p.waitForTimeout(500); };
  const tap = async sel => { const pt = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!pt) return false; await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(500); return true; };
  await boot('?s3=1'); await p.evaluate(() => { localStorage.removeItem('tops_s3_seen'); newCareer(); const c = career(); c.stage = 'circuit'; persist(); }); await boot('?s3=1');
  await tap('#rbTabs [data-t="circuit"]'); await tap('#rbTabs [data-t="circuit"]'); if (!(await tap('#rbApp [data-s3book]'))) fail.push('could not book the event');
  await p.evaluate(() => { const k = career().circuit; k.bank = career().bank; let x; do { x = TOPS_CIRCUIT.result(k, true); } while (!x.done); career().bank = k.bank; career().tier = k.level; persist(); });
  /* the next page: the loading screen is held for 45 s (a slow boot) */
  await p.addInitScript(() => { const t0 = performance.now(); const iv = setInterval(() => { const l = document.getElementById('loading'); if (!l) return; if (performance.now() - t0 < 45000) { l.classList.remove('gone'); l.style.display = 'block'; } else { l.classList.add('gone'); l.style.display = ''; clearInterval(iv); window.__lifted = performance.now() - t0; } }, 50); });
  await p.goto('file://' + dir + '/index.html?s3=1', { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.C3, null, { timeout: 180000 });
  await p.evaluate(() => { save.authSeen = true; $('login').hidden = true; try { showHub('play'); } catch (e) {} });
  await p.waitForFunction(() => window.__lifted, null, { timeout: 120000 }); await p.waitForTimeout(4000);
  const sheet = await p.evaluate(() => (document.querySelector('#s3Sheet .s3-sbox') || {}).innerText || '');
  if (!/winner/i.test(sheet)) fail.push('no result sheet after a 45 s loader cover: ' + JSON.stringify(sheet.slice(0, 80)));
  if (pe.length) fail.push('page errors: ' + pe.slice(0, 2).join(' | '));
  await b.close(); console.log(fail.length ? 'ANN-LATE FAIL\n' + fail.join('\n') : 'ANN-LATE PASS'); process.exit(fail.length ? 1 : 0); })();
