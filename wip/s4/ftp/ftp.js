// ftp.js <siteDir> <w> <h> <outDir> [qs] : first-time-player run, the way a new player would go: fresh device, real taps only,
// always the most obvious call to action on screen. Records every step (screenshot + what's on screen + what was tapped + seconds
// since first open) until a first match is under way and one dart has been thrown. Sign-in (Google) can't be done headless and is
// counted separately: the run starts as a freshly signed-in new player (authSeen, no career).
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [d0, W, H, out, qs = '?s4=1'] = process.argv.slice(2); const dir = path.resolve(d0); fs.mkdirSync(out, { recursive: true });
const n404 = []; const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { n404.push(u); r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.mp3$/.test(u) ? 'audio/mpeg' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
// what a player reads as "the button to press", most specific first
const CTA = [/^open my picks/i, /^keep\b/i, /^done\b/i, /^start your career/i, /^that['’]s me/i, /^let['’]s go/i, /^play your first match/i, /^start here/i, /tap to walk/i, /^book it/i, /^book\b/i, /^walk on/i, /^play now/i, /^play\b/i, /^continue career/i, /^continue/i, /^next/i, /^go\b/i, /^ok\b/i, /^got it/i, /^yes\b/i, /^skip/i, /^tap to start/i, /^close/i];
(async () => { await new Promise(r => srv.on('listening', r)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: +W, height: +H }, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message.slice(0, 160)));
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const T0 = Date.now(); const sec = () => +((Date.now() - T0) / 1000).toFixed(1);
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html${qs}`, { timeout: 180000 });
  await p.waitForFunction(() => typeof save !== 'undefined' && window.TOPS_S3 && document.getElementById('login'), null, { timeout: 240000 });
  const tLoad = sec(); await p.waitForTimeout(1500);
  const R = { vp: W + 'x' + H, qs, loadS: tLoad, signIn: 'skipped (Google, not testable headless): counted as 1 tap + the Google sheet', steps: [] };
  // signed in, brand new: the game shows the title (and, on a fresh device, the Season 3 welcome card over it)
  await p.evaluate(() => { save.authSeen = true; try { persist(); } catch (e) {} const l = document.getElementById('login'); if (l) l.hidden = true; showTitle(); });
  let taps = 0, last = '', same = 0;
  for (let i = 0; i < 110; i++) {
    await p.waitForTimeout(1600);
    const st = await p.evaluate(CTAsrc => { const CTA = CTAsrc.map(s => new RegExp(s.slice(1, s.lastIndexOf('/')), s.slice(s.lastIndexOf('/') + 1)));
      const roots = [document]; const tw = document.getElementById('s4Town'); if (tw && tw.shadowRoot) roots.unshift(tw.shadowRoot);
      const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || cs.pointerEvents === 'none') return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; const rn = e.getRootNode(); const top = (rn.elementFromPoint ? rn : document).elementFromPoint(x, y); return !!top && (top === e || e.contains(top) || top.contains(e)); };
      const els = []; roots.forEach(rt => rt.querySelectorAll('button, [role="button"], a[href], .s4t-hint, #hint, [data-go], [data-s3book]').forEach(e => { if (vis(e)) els.push(e); }));
      const txt = e => (e.innerText || e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      let pick = null, why = ''; for (const re of CTA) { const c = els.find(e => re.test(txt(e))); if (c) { pick = c; why = String(re); break; } }
      if (!pick) { const dl = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], .sheet, .tc-sheet, .s3x-sheet')].filter(e => e.offsetParent !== null); const c = els.find(e => dl.some(d => d.contains(e)) && txt(e) && !/^[✕×x]$/i.test(txt(e))); if (c) { pick = c; why = 'button on the open sheet'; } }
      if (!pick) { const scr = [...document.querySelectorAll('.screen')].filter(e => !e.hidden); const c = els.find(e => scr.some(sc => sc.contains(e)) && !e.closest('#cxSteps,[role=tablist],#rbTabs,.cx-steps') && !e.hasAttribute('aria-pressed') && txt(e) && !/sound|caller|menu|back|credits|timing|sign in|google|install|how to throw/i.test(txt(e))); if (c) { pick = c; why = 'first button on the screen'; } }
      const live = typeof S !== 'undefined' && S && !S.done; const lesson = !!(document.getElementById('lesson') && !document.getElementById('lesson').hidden);
      const screen = [...document.querySelectorAll('.screen')].filter(e => !e.hidden).map(e => e.id).join(',') + (tw && tw.offsetParent !== null ? '+town' : '') + (lesson ? '+lesson' : '') + (live ? '+MATCH' : '');
      const heads = [...roots].flatMap(rt => [...rt.querySelectorAll('h1,h2,h3,.s4t-hint b, #hint b')]).filter(vis).map(txt).filter(Boolean).slice(0, 4);
      let at = null; if (pick) { const r = pick.getBoundingClientRect(); at = [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; }
      return { screen, heads, buttons: els.map(txt).filter(Boolean).slice(0, 10), pick: pick ? txt(pick).slice(0, 40) : null, why, at, live, lesson, aim: live && S.view === 0 && S.cur === 0 && !S.busy }; }, CTA.map(String));
    const f = `${String(i).padStart(2, '0')}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 70 });
    const step = { t: sec(), screen: st.screen, heads: st.heads, buttons: st.buttons, tap: st.pick, shot: f }; R.steps.push(step);
    if (st.live) { // a match is on: segment 1 ends at the first match, segment 2 at the second (after the town)
      if (!R.firstMatchS) { R.firstMatchS = sec(); R.firstMatchTaps = taps; R.lessonInFirst = st.lesson; step.tap = 'FIRST MATCH (timer stops)';
        // finish it by script (a real player throws ~15 visits); then carry on as a player from the result
        await p.evaluate(() => new Promise(res => { let n = 0; const iv = setInterval(() => { try { n++; if (!S || S.done || n > 4000) { clearInterval(iv); return res(); } const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click();
          if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return; } if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { const sc = S.p[0].score; S.busy = true; if (sc > 60) land(0, -135); else { if (sc !== 40) S.p[0].score = 40; land(0, -166); } } } catch (e) {} }, 80); }));   /* single 20s (60 a visit, a Pub debut) to the finish, then D20: a plausible first match (an absurd one unlocks every card) */
        await p.waitForTimeout(2500); R.seg2T0 = sec(); R.seg2Taps0 = taps; continue; }
      if (R.firstMatchS && R.seg2T0 != null && sec() > R.seg2T0) { R.secondMatchS = +(sec() - R.seg2T0).toFixed(1); R.secondMatchTaps = taps - R.seg2Taps0; step.tap = 'SECOND MATCH (after the town)'; break; } }
    const key = st.screen + '|' + st.pick; if (key === last) same++; else same = 0; last = key;
    if (!st.pick) { // like a player: nothing obvious on screen, so swipe up to look for it (scroll the panel the off-screen button is in)
      const sw = await p.evaluate(CTAsrc => { const CTA = CTAsrc.map(s => new RegExp(s.slice(1, s.lastIndexOf('/')), s.slice(s.lastIndexOf('/') + 1))); const txt = e => (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ');
        const off = [...document.querySelectorAll('button')].find(e => e.offsetParent && CTA.some(re => re.test(txt(e))) && e.getBoundingClientRect().top > innerHeight - 20);
        if (!off) return null; let sc = off.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 10 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; const tgt = sc || document.scrollingElement; tgt.scrollBy(0, Math.round(innerHeight * .7)); return txt(off).slice(0, 30); }, CTA.map(String));
      if (sw) { R.swipes = (R.swipes || 0) + 1; step.tap = 'swipe up (looking for ' + sw + ')'; step.stuck = 'main button off screen: ' + sw; continue; } }
    if (!st.pick || same >= 3) { // nothing obvious to press (or pressing it does nothing): note it, then tap the screen centre once
      step.stuck = st.pick ? 'tapped ' + st.pick + ' 3 times, nothing changed' : 'no obvious button'; if (same >= 6 || (!st.pick && R.steps.filter(s => s.stuck).length > 14)) break;
      await p.touchscreen.tap(Math.round(+W / 2), Math.round(+H / 2)); taps++; continue; }
    await p.touchscreen.tap(st.at[0], st.at[1]); taps++;
  }
  R.taps = taps; R.totalS = sec(); R.pageErrors = pe.slice(0, 5); R.n404 = [...new Set(n404)].filter(u => !/sw\.js/.test(u));
  fs.writeFileSync(path.join(out, 'run.json'), JSON.stringify(R, null, 1));
  console.log(`${R.vp}: load ${R.loadS}s · FIRST MATCH at ${R.firstMatchS || '-'}s after ${R.firstMatchTaps} taps (+1 sign-in) (lesson: ${R.lessonInFirst}) · then result -> SECOND MATCH in ${R.secondMatchS || '-'}s, ${R.secondMatchTaps == null ? '-' : R.secondMatchTaps} taps · ${R.swipes || 0} swipes · ${R.steps.filter(s => s.stuck).length} stuck steps · errors ${pe.length}`);
  R.steps.forEach(s => console.log(`  ${s.t}s ${s.screen} ${s.heads.join(' / ').slice(0, 60)} -> ${s.tap || '-'}${s.stuck ? ' [' + s.stuck + ']' : ''}`));
  await b.close(); srv.close(); })();
