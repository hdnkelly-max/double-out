// Pairs night clarity (Gene, 9 Dec: "my next turn is automatically thrown"). A Pub pairs night (even weeks) must say so:
//   1 the intro card carries the rule line naming the partner ("You and Tama take turns throwing. You share one score.")
//   2 when the partner's visit starts, a banner names the partner ("PARTNER'S TURN / throwing for your team")
//   3 a singles night (odd week) shows neither: no rule line, no banner
// usage: node tests/s4-pairs-clarity.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const run = async week => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_S4MATCH && window.TOPS_FORMATS, null, { timeout: 180000 }); await p.waitForTimeout(1500);
    const st = await p.evaluate(week => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; newCareer(); const c = career(); c.bank = 500; Object.assign(c.circuit, { level: 0, week }); c.tier = 0; persist();
      window.__band = []; new MutationObserver(() => { const e = document.querySelector('.lk-band.lk-mate'); if (e && e.textContent && !window.__band.includes(e.textContent)) window.__band.push(e.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
      const r = TOPS_S3.book('pub_night'); if (!r.ok) return { err: r }; TOPS_S3._playNow(); return { pairs: !!S.pairs }; }, week);
    await p.waitForFunction(() => document.querySelector('#s4Intro .card'), null, { timeout: 60000 }).catch(() => {});
    const rule = await p.evaluate(() => { const e = document.querySelector('#s4Intro .rule'); return e ? e.textContent : null; });
    const intro = await p.evaluate(() => { const e = document.querySelector('#s4Intro .vs'); return e ? e.textContent : ''; });
    for (let i = 0; i < 300; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done'; const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click();
        if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1 && !S.mateTurn) { S.busy = true; const t = targetPoint(aimFor(S.p[0].score, 4 - S.dart)); land(t.x, t.y); } return window.__band.length + (S.sideVisit || 0) * 10; } catch (e) { return 'ERR'; } }).catch(() => 'nav');
      if (s === 'done') break; if (week % 2 === 0 && (await p.evaluate(() => window.__band.length)) >= 3) break; if (week % 2 === 1 && i > 120) break; await p.waitForTimeout(150); }
    const band = await p.evaluate(() => window.__band.slice()); await ctx.close(); return { st, rule, intro, band, errs }; };
  const a = await run(2), s = await run(1);
  if (!a.st.pairs) f.push('week 2 should be a pairs night ' + JSON.stringify(a.st));
  if (!a.rule || !/You and Tama take turns throwing. You share one score/.test(a.rule)) f.push('1 pairs intro rule line: ' + JSON.stringify(a.rule));
  if (!a.band.length || !/PARTNER'S TURN/.test(a.band[0]) || !/TAMA/.test(a.band[0]) || !/throwing for your team/i.test(a.band[0])) f.push("2 partner's visit banner: " + JSON.stringify(a.band));
  if (!a.band.some(x => /YOUR TURN/.test(x))) f.push('2b control returns: YOUR TURN banner ' + JSON.stringify(a.band));
  if (!/Gaz & Big Mal/.test(a.intro || '')) f.push("4 the opposing pair reads 'Gaz & Big Mal' on the intro: " + JSON.stringify(a.intro));
  if (s.st.pairs || s.rule || s.band.length) f.push('3 singles night must show no pairs rule or banner ' + JSON.stringify({ st: s.st, rule: s.rule, band: s.band }));
  if (a.errs.length || s.errs.length) f.push('page errors ' + a.errs.concat(s.errs).slice(0, 3).join(' | '));
  await b.close(); console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: pairs night says the rule on the intro card and names the partner on each partner visit; singles nights show neither');
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
