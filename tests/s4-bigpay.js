// S4 big-score payoff (?bsp=1). usage: node tests/s4-bigpay.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const run = async (qs, fn) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + qs); await p.waitForFunction(() => window.TOPS_BSP && typeof flash === 'function' && typeof barrel === 'function', null, { timeout: 180000 }); await p.waitForTimeout(500);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; newCareer(); const id = TOPS_S3.view().calendar.map(e => e.id).find(x => /^pub_/.test(x) && !/killer|cricket/.test(x)); TOPS_S3.book(id); TOPS_S3._playNow(); });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p, null, { timeout: 60000 }); await p.waitForTimeout(1500);
    const r = await fn(p); r.errs = errs; await ctx.close(); return r; };
  const probe = p => p.evaluate(async () => { const o = {}; const w = ms => new Promise(r => setTimeout(r, ms)); const st = () => { const e = document.getElementById('bsPay'); return e && !e.hidden ? e.className : null; };
    o.on = TOPS_BSP.on(); o.kinds = ['60', '100', '139', '140', '179', '180', 'Bust', 'T20'].map(t => [t, TOPS_BSP.kindOf(t)]);
    flash('180', 'gold', null); o.s180 = st(); flash('45', '', null); o.s45 = st(); flash('100', '', null); o.s100 = st(); flash('140', '', null); o.s140 = st(); o.ptr = getComputedStyle(document.getElementById('bsPay') || document.body).pointerEvents;
    o.callout = document.getElementById('callout').className; await w(1100); o.after = st(); o.hidden = document.getElementById('bsPay') ? document.getElementById('bsPay').hidden : null; o.nKids = document.getElementById('bsPay') ? document.getElementById('bsPay').children.length : 0;
    return o; });
  const on = await run('?s3=1&s4=1&bsp=1', probe);
  if (!on.on) f.push('flag on but TOPS_BSP.on() false'); if (on.s45) f.push('a 45 got a payoff ' + on.s45); if (on.s100 !== 't100') f.push('100 -> ' + on.s100); if (on.s140 !== 't140') f.push('140 -> ' + on.s140); if (on.s180) f.push('180 belongs to s4max, got ' + on.s180);
  if (JSON.stringify(on.kinds) !== JSON.stringify([['60', null], ['100', 't100'], ['139', 't100'], ['140', 't140'], ['179', 't140'], ['180', null], ['Bust', null], ['T20', null]])) f.push('kinds ' + JSON.stringify(on.kinds));
  if (on.ptr !== 'none') f.push('payoff layer takes pointer events: ' + on.ptr); if (on.after || on.hidden !== true) f.push('payoff not removed after 1.1 s ' + on.after); if (!/show/.test(on.callout)) f.push('the callout itself stopped showing: ' + on.callout);
  if (on.errs.length) f.push('page errors ' + on.errs.slice(0, 2));
  const off = await run('?s3=1&s4=1', p => p.evaluate(() => { flash('180', 'gold', null); return { on: TOPS_BSP.on(), el: !!document.getElementById('bsPay'), callout: document.getElementById('callout').className }; }));
  if (off.on || off.el) f.push('flag off but the payoff ran ' + JSON.stringify(off)); if (!/show/.test(off.callout)) f.push('flag off: callout broken');
  const rm = await (async () => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1&bsp=1'); await p.waitForFunction(() => window.TOPS_BSP && typeof flash === 'function', null, { timeout: 180000 }); const r = await p.evaluate(() => ({ on: TOPS_BSP.on() })); await ctx.close(); return r; })();
  if (rm.on) f.push('reduced motion: payoff must be off');
  console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-bigpay (tiers 100 and 140, none for 180 (s4max owns it), no pointer events, removed after 0.9 s, off without the flag and under reduced motion, callout unchanged)'); await b.close(); process.exit(f.length ? 1 : 0);
})();
