// tips (Hayden 11 Dec: no on-screen tutorial for an experienced player). Default on for a new career, off for totThrows >= 30 or a finished match; Settings toggle 'Tutorial tips' persists (localStorage tops_tips); ?tips=1 / ?tips=0 force. Hides coaching only; live game info stays; no change to throw maths. No backend: supabase.co is blocked. usage: node tests/s4-tips.js [dir]   env TIPS_SHOTS=<dir> writes stills
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, s) => { const fp = path.join(dir, decodeURIComponent(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); fs.readFile(fp, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': T[path.extname(fp)] || 'application/octet-stream' }); s.end(d); }); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
  const shotDir = process.env.TIPS_SHOTS || ''; if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  const open = async (qs, vw, tt, wins) => { const ctx = await b.newContext({ viewport: vw, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(`http://127.0.0.1:${port}/index.html${qs}`, { timeout: 480000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 480000 }); await p.waitForTimeout(1000);
    await p.evaluate(a => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = a.tt; if (a.wins) { const c = career(); c.wins = a.wins; } persist(); $('login').hidden = true; playNext(); }, { tt, wins: wins || 0 });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && document.getElementById('pullPad'), null, { timeout: 120000 });
    await p.waitForFunction(() => document.getElementById('s4Intro'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500);
    await p.evaluate(() => { if (document.getElementById('s4Intro')) window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' })); });
    await p.waitForFunction(() => !document.getElementById('s4Intro'), null, { timeout: 8000 }).catch(() => f.push('intro did not close'));
    await p.waitForFunction(() => S && !S.busy && S.bull !== undefined, null, { timeout: 60000 }).catch(() => {});
    await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); await w(300); } S.noPullUntil = 0; S.busy = false; if (S.pulling) cancelPull(); await w(1200); });
    return { ctx, p, errs }; };
  const read = p => p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); await w(700); feelPadTick(performance.now()); await w(200);
    const chip = document.getElementById('s4Ft'), hint = document.getElementById('hint'), lab = document.getElementById('paLabel');
    return { on: TOPS_TIPS.on(), src: TOPS_TIPS.chosen(), exp: TOPS_TIPS.experienced(), throws: save.totThrows, chip: !!(chip && chip.className.includes('on') && getComputedStyle(chip).display !== 'none'), chipText: chip && chip.className.includes('on') ? chip.textContent.replace(/\s+/g, ' ').trim() : '',
      hint: !!hint && getComputedStyle(hint).display !== 'none', label: lab.textContent, tut: document.body.classList.contains('lk-tut'), labShown: getComputedStyle(lab).display !== 'none' && lab.textContent.length > 0 && document.getElementById('pullArea').classList.contains('ready'), seen: document.body.classList.contains('s4m-seen'), stored: localStorage.getItem('tops_tips'),
      btn: [...document.querySelectorAll('[data-s4tips]')].map(x => x.textContent) }; });
  const shot = async (p, name) => { if (shotDir) await p.screenshot({ path: path.join(shotDir, name) }); };
  for (const vw of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    const tag0 = `${vw.width}x${vw.height}`;
    // 1 fresh career: tips on, chip + hint + pad lead-in
    { const tag = `${tag0} fresh`; const { ctx, p, errs } = await open('?s3=1&s4=1', vw, 0); const o = await read(p); console.log(tag, JSON.stringify(o)); await shot(p, `tips-${tag0}-fresh.png`);
      if (!o.on || o.src !== 'default' || o.exp) f.push(`${tag}: not default on ${JSON.stringify([o.on, o.src, o.exp])}`);
      if (!o.chip || !/Drag the board to aim/.test(o.chipText)) f.push(`${tag}: no coach chip ${o.chip} ${o.chipText}`);
      /* #hint is display:none on phones in src (head3.html .feel-phone), so it is only asserted off, never on */
      if (!/Drag board to aim/.test(o.label) || !o.tut) f.push(`${tag}: no pad lead-in ${o.label}`);
      // the same page: throw maths identical with tips on and off
      const m = await p.evaluate(() => { const a = JSON.stringify([throwParams(), currentSigma(), perfectWin()]); TOPS_TIPS.set(false); const c = JSON.stringify([throwParams(), currentSigma(), perfectWin()]); TOPS_TIPS.set(true); return [a, c]; });
      if (m[0] !== m[1]) f.push(`${tag}: throw maths changed with tips off`);
      // toggle in the match Menu: off, gone, stored
      await p.evaluate(() => document.getElementById('btnMenu').click()); await p.waitForTimeout(300); await shot(p, `tips-${tag0}-menu.png`);
      await p.evaluate(() => document.querySelector('#lkMenu [data-s4tips]').click()); await p.waitForTimeout(800); const o2 = await read(p);
      if (o2.on || o2.chip || o2.hint || /Drag board/.test(o2.label) || o2.labShown || o2.stored !== '0' || o2.src !== 'off') f.push(`${tag}: toggle off left tips ${JSON.stringify(o2)}`);
      if (o2.btn.join('|') !== 'Tutorial tips|Tutorial tips: Off') f.push(`${tag}: button text ${o2.btn}`);
      // persists across a reload (the setting is read before the career is)
      await p.reload({ timeout: 480000 }); await p.waitForFunction(() => window.TOPS_TIPS && document.querySelector('[data-s4tips]'), null, { timeout: 480000 }); const o3 = await p.evaluate(() => ({ on: TOPS_TIPS.on(), src: TOPS_TIPS.chosen(), stored: localStorage.getItem('tops_tips'), btn: [...document.querySelectorAll('[data-s4tips]')].map(x => x.textContent), cls: document.body.classList.contains('tips-off') }));
      console.log(tag, 'reload', JSON.stringify(o3)); if (shotDir) { await p.evaluate(() => { try { $('login').hidden = true; showHub(); } catch (e) {} }); await p.waitForTimeout(2500); await p.evaluate(() => { const m = document.getElementById('btnHubMenu'); if (m) m.click(); }); await p.waitForTimeout(500); await shot(p, `tips-${tag0}-hub-menu-off.png`); } if (o3.on || o3.stored !== '0' || !o3.cls) f.push(`${tag}: off did not survive reload ${JSON.stringify(o3)}`);
      if (errs.length) f.push(`${tag}: page errors ${errs.slice(0, 2)}`); await ctx.close(); }
    // 2 experienced save (totThrows 500): none of it; a finished match alone also counts
    for (const [tt, wins, name] of [[500, 0, 'exp'], [3, 2, 'exp-match']]) { const tag = `${tag0} ${name}`; const { ctx, p, errs } = await open('?s3=1&s4=1', vw, tt, wins); const o = await read(p); console.log(tag, JSON.stringify(o)); await shot(p, `tips-${tag0}-${name}.png`);
      if (o.on || !o.exp || o.src !== 'default') f.push(`${tag}: tips still on ${JSON.stringify([o.on, o.exp, o.src])}`);
      if (o.chip) f.push(`${tag}: coach chip shown ${o.chipText}`); if (o.hint) f.push(`${tag}: hint line shown`); if (/Drag board/.test(o.label) || o.tut || o.labShown) f.push(`${tag}: pad line ${o.label}`);
      if (name === 'exp') { // toggle ON in the Menu: the chip is back and it persists
        await p.evaluate(() => document.querySelector('#lkMenu [data-s4tips]').click()); await p.waitForTimeout(1500); const o2 = await read(p); await shot(p, `tips-${tag0}-exp-toggled-on.png`);
        if (!o2.on || !o2.chip || o2.stored !== '1') f.push(`${tag}: toggle on did not bring the chip ${JSON.stringify(o2)}`); await p.reload({ timeout: 480000 }); await p.waitForFunction(() => window.TOPS_TIPS, null, { timeout: 480000 }); const o3 = await p.evaluate(() => [TOPS_TIPS.on(), localStorage.getItem('tops_tips')]); if (!o3[0] || o3[1] !== '1') f.push(`${tag}: on did not survive reload ${o3}`); }
      if (errs.length) f.push(`${tag}: page errors ${errs.slice(0, 2)}`); await ctx.close(); }
    // 3 URL: ?tips=1 forces on for an experienced save, ?tips=0 off for a fresh one; both stick
    { const tag = `${tag0} ?tips=1`; const { ctx, p } = await open('?s3=1&s4=1&tips=1', vw, 500); const o = await read(p); console.log(tag, JSON.stringify(o)); if (!o.on || !o.chip || o.src !== 'on') f.push(`${tag}: not forced on ${JSON.stringify(o)}`); await ctx.close(); }
    { const tag = `${tag0} ?tips=0`; const { ctx, p } = await open('?s3=1&s4=1&tips=0', vw, 0); const o = await read(p); console.log(tag, JSON.stringify(o)); if (o.on || o.chip || o.hint || o.src !== 'off') f.push(`${tag}: not forced off ${JSON.stringify(o)}`); await ctx.close(); }
  }
  console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-tips (fresh career: coach chip, hint, pad lead-in; totThrows 500 or a finished match: none; Menu toggle persists across reload; ?tips=1/0 force; throw maths identical)'); await b.close(); srv.close(); process.exit(f.length ? 1 : 0);
})();
