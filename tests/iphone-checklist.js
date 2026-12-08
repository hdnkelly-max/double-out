// REAL-iPHONE RELEASE CHECKLIST (Quality, 8 Dec). One command, about 4 minutes:  node tests/iphone-checklist.js [dir]
// Hayden's iPhone is the only thing that has caught Safari toolbar, safe-area, short-screen and framing bugs, so this rig tries to
// catch them first. For each of 390x844, 390x600 and 360x640, with a real 34 px bottom safe-area inset (CDP
// Emulation.setSafeAreaInsetsOverride, which the game reads as env(safe-area-inset-bottom)), it opens the Season 4 hub, the Shop, a
// career match intro, the match start (the walk-on window; the headless rig shows the intro card there, the walk-on picture itself is not rendered) and the match in play, then repeats each screen after a simulated 86 px
// dynamic Safari toolbar (the viewport height drops by 86 px and the page relayouts, as on the phone).
// Per screen and state it reports:
//   BAND     a near-black strip at the top or bottom edge (8+ rows, median luminance <= 8, 8+ darker than the content next to it) that sits against brighter content: FAIL
//   INSET    a button/link whose centre lies inside the 34 px home-indicator zone (cannot be tapped reliably on the phone): FAIL
//   OVERLAP  (match in play) a tutorial pill or toast over the scoreboard (#s4bug): FAIL; over the player pane by more than 12 px: WARN
//   IMG      a visible image that failed to load: WARN (can be a rig asset gap, check on the phone)
//   TAP      visible tap targets with a side under 44 px: WARN (listed, smallest first); STRICT_TAPS=1 makes them FAIL
//   DOCK     (match in play) the scoreboard must run to the very bottom edge of the screen: FAIL otherwise
// Screenshots go to $SHOTS (default /tmp/iphone-checklist). Known limits: it cannot reproduce Safari's real 100vh/100dvh
// behaviour or the compositor, so a PASS here is necessary, not sufficient: Hayden's phone stays the final check.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = null; }
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS || '/tmp/iphone-checklist'; fs.mkdirSync(SH, { recursive: true });
const INSET = 34, TOOLBAR = 86, STRICT_TAPS = process.env.STRICT_TAPS === '1';
const SIZES = (process.env.SIZES || '390x844,390x600,360x640').split(',').map(s => s.split('x').map(Number));
const rows = [], fails = [], warns = [];
const lum = (r, g, b) => .299 * r + .587 * g + .114 * b;
async function bands(file) {   // returns {top, bottom}: rows of near-black against brighter content at each edge (0 when none)
  if (!sharp) return { top: 0, bottom: 0, nosharp: true };
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }); const w = info.width, h = info.height, xs = [0, .12, .25, .4, .5, .6, .75, .88, .99].map(f => Math.floor(f * (w - 1)));
  const rowLum = y => { const v = xs.map(x => { const i = (y * w + x) * 3; return lum(data[i], data[i + 1], data[i + 2]); }).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };   // median sample on the row, so text and icons do not count
  const edge = (from, step) => { let n = 0, y = from; while (y >= 0 && y < h && n < Math.floor(h / 4) && rowLum(y) <= 8) { n++; y += step; } if (n < 8) return 0; const next = y >= 0 && y < h ? rowLum(y) : 0; return next - 8 >= 8 ? n : 0; };
  return { top: edge(0, 1), bottom: edge(h - 1, -1) };
}
const probe = (inset) => {   // runs in the page
  const H = innerHeight, W = innerWidth, vis = e => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .05 && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; };
  const covered = e => { const r = e.getBoundingClientRect(), x = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(x, y); return !(t && (e === t || e.contains(t) || t.contains(e))); };
  const name = e => (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') || e.tagName.toLowerCase();
  const label = e => (e.getAttribute('aria-label') || e.textContent || e.title || '').replace(/\s+/g, ' ').trim().slice(0, 22);
  const cand = new Set([...document.querySelectorAll('button, a[href], [role=button], [onclick], input:not([type=hidden]), select, .opt, .tab')]); document.querySelectorAll('div, span, li, img, svg, label, canvas').forEach(e => { try { if (e.__tap || e.onclick || getComputedStyle(e).cursor === 'pointer' && !(e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer')) cand.add(e); } catch (x) {} });   /* click handlers on plain elements show as cursor:pointer */
  const taps = [...cand].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.width < W * .9 || r.height < H * .5; }).filter(e => !covered(e)).map(e => { const r = e.getBoundingClientRect(); return { n: name(e), t: label(e), w: Math.round(r.width), h: Math.round(r.height), cy: Math.round(r.top + r.height / 2), b: Math.round(r.bottom) }; });
  const small = taps.filter(t => Math.min(t.w, t.h) < 44).sort((a, b) => Math.min(a.w, a.h) - Math.min(b.w, b.h));
  const inzone = taps.filter(t => inset > 0 && t.cy > H - inset && t.cy <= H);   /* a centre below H is scroll content cut off by the screen, not a control sitting in the zone */
  const broken = [...document.images].filter(i => vis(i) && i.complete && i.naturalWidth === 0).map(i => (i.id ? '#' + i.id + ' ' : '') + (i.getAttribute('src') || '').slice(-48));   /* a visible image that failed to load */
  const bug = document.getElementById('s4bug'), br = bug && vis(bug) ? bug.getBoundingClientRect() : null, pa = document.getElementById('pullArea'), pr = pa ? pa.getBoundingClientRect() : null;
  const ov = (a, b) => Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) * Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) > 0 ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : 0;
  const prompts = [...document.querySelectorAll('#s4Ft .pk, #toast, .tc-toast, .s4-toast, .rw-toast, #banter')].filter(vis).map(e => ({ n: name(e), r: e.getBoundingClientRect() }));
  const onBug = br ? prompts.filter(p => ov(p.r, br) > 0 ).map(p => p.n + ' over scoreboard by ' + Math.round(ov(p.r, br)) + 'px') : [];
  const onPlayer = pr ? prompts.filter(p => true).map(p => ({ n: p.n, d: Math.round(ov(p.r, pr)) })).filter(x => x.d > 12).map(x => x.n + ' into player pane ' + x.d + 'px') : [];
  return { broken, prompts: prompts.length, all: taps, H, W, taps: taps.length, small: small.slice(0, 6), nsmall: small.length, inzone, bug: br ? [Math.round(br.top), Math.round(br.bottom)] : null, onBug, onPlayer };
};
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.woff2$/.test(u) ? 'font/woff2' : /\.svg$/.test(u) ? 'image/svg+xml' : /\.png$/.test(u) ? 'image/png' : /\.jpe?g$/.test(u) ? 'image/jpeg' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const T0 = Date.now();
  if (!sharp) warns.push('sharp not installed: pixel band checks skipped');
  for (const [W, H] of SIZES) {
    const sz = W + 'x' + H, ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), pe = []; p.on('pageerror', e => pe.push(e.message));
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: INSET } });
    await p.addInitScript(() => { try { const A = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (t, f, o) { try { if (this.nodeType === 1 && /^(click|pointerdown|pointerup|touchstart|touchend|mousedown)$/.test(t)) this.__tap = 1; } catch (e) {} return A.call(this, t, f, o); }; } catch (e) {} try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    const clear = () => p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s3x-sheet').forEach(e => e.remove()); }).catch(() => {});
    const check = async (screen, state) => {   // screenshot and run every check on the current page state
      await clear();
      await p.waitForTimeout(state === 'toolbar' ? 900 : 500); const file = path.join(SH, `${sz}_${screen}_${state}.png`); await p.screenshot({ path: file });
      const bd = await bands(file), pr = await p.evaluate(probe, state === 'toolbar' ? 0 : INSET), id = `${sz} ${screen} ${state}`, res = [];
      if (bd.bottom) res.push(['FAIL', `BAND bottom ${bd.bottom}px near-black`]); if (bd.top) res.push(['FAIL', `BAND top ${bd.top}px near-black`]);
      if (pr.inzone.length) res.push(['FAIL', `INSET ${pr.inzone.length} control(s) centred in the home-indicator zone: ` + pr.inzone.slice(0, 3).map(t => `${t.n} "${t.t}" cy ${t.cy}`).join('; ')]);
      if (screen === 'play') { if (!pr.bug) res.push(['FAIL', 'DOCK scoreboard (#s4bug) not showing']); else if (Math.abs(pr.bug[1] - pr.H) > 1) res.push(['FAIL', `DOCK ends at ${pr.bug[1]} of ${pr.H}`]); pr.onBug.forEach(o => res.push(['FAIL', 'OVERLAP ' + o])); pr.onPlayer.forEach(o => res.push(['WARN', 'OVERLAP ' + o])); }
      if (pr.broken.length) res.push(['WARN', `IMG ${pr.broken.length} visible image(s) failed to load: ` + pr.broken.slice(0, 3).join('; ')]);
      if (pr.nsmall) res.push([STRICT_TAPS ? 'FAIL' : 'WARN', `TAP ${pr.nsmall}/${pr.taps} targets under 44px, smallest: ` + pr.small.slice(0, 4).map(t => `${t.n} "${t.t}" ${t.w}x${t.h}`).join('; ')]);
      if (process.env.TAPS) console.log(id, JSON.stringify(pr.all.map(t => `${t.n}|${t.t}|${t.w}x${t.h}`)));
      rows.push({ id, res, prompts: pr.prompts, taps: pr.taps, nsmall: pr.nsmall }); res.forEach(([k, m]) => (k === 'FAIL' ? fails : warns).push(`${id}: ${m}`));
    };
    /* toolbar state: Safari's bottom bar is showing, so the page is 86 px shorter AND the bar covers the home indicator, so env(safe-area-inset-bottom) is 0 (assumption: checked against what Safari does, not against Hayden's phone yet) */
    const both = async screen => { await check(screen, 'normal'); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 0 } }); await p.setViewportSize({ width: W, height: H - TOOLBAR }); await check(screen, 'toolbar'); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: INSET } }); await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(500); };
    try {
      await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
      await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 5; save.matches = 30; newCareer(); career().bank = 900; save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; try { showHub(); } catch (e) {} });
      if (process.env.PASS2) {   // PASS2=1: the second pass, other screens: title, penthouse, customise, friends board (Mates)
        const tapSel = async sel => { const pt = await p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!pt) return false; await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(2200); return true; };
        const tapNav2 = async txt => { const pt = await p.evaluate(t => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim().toLowerCase() === t); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, txt); if (!pt) return false; await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(2000); return true; };
        await p.waitForTimeout(2500); await clear(); await both('hub');
        await p.evaluate(() => { try { showTitle(); } catch (e) {} }); await p.waitForTimeout(2000); await clear(); await both('title');
        await p.evaluate(() => { const c = career(); c.bank = 200000; c.home = c.home || {}; c.home.tier = 4; c.home.stage = 4; c.level = 4; try { TOPS_HOME.setAlt(c, 'penthouse'); } catch (e) {} persist(); document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hs-sh').forEach(e => e.remove()); try { TOPS_RB.open('home'); } catch (e) {} });
        await p.waitForSelector('#rbApp .s4hh-pl', { timeout: 30000 }).catch(() => warns.push(sz + ': penthouse home view did not open')); await p.waitForTimeout(2200); await clear(); await both('penthouse');
        if (await tapSel('.rn.can')) { await clear(); await both('customise'); } else warns.push(sz + ': Customise button not found');
        await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(b => /^(×|✕|✖|x)$/i.test(b.textContent.trim()) || /close/i.test(b.getAttribute('aria-label') || '')); if (x) x.click(); try { showHub(); } catch (e) {} }); await p.waitForTimeout(2000); await clear();
        if (await tapNav2('mates')) { await clear(); await both('friends'); } else warns.push(sz + ': Mates tab not found');
      } else {
      await p.waitForTimeout(2500); await clear(); await both('hub');
      const tapNav = async txt => { const pt = await p.evaluate(t => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim().toLowerCase() === t); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, txt); if (!pt) return false; await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(1800); return true; };
      if (!(await tapNav('shop'))) warns.push(sz + ': no Shop tab found, shop screen not checked'); await clear(); await both('shop'); await tapNav('home'); await clear();
      await p.evaluate(() => { try { document.querySelector('#shop .back,#shopBack,.shop-back')?.click(); } catch (e) {} try { showHub(); } catch (e) {} });
      // match: the walk-on window first (walk not yet seen), then the intro card, then play
      await p.evaluate(() => { sessionStorage.removeItem('tcWalkSeen'); try { localStorage.removeItem('tops_ft_aim'); localStorage.removeItem('tops_ft_pull'); } catch (e) {} const c = career(); c.next = null; const n = nextOpponent(), T = TIERS[3]; beginMatch({ mode: 'career', tier: 3, p0: 'Hayden', oppKey: n.oppKey, oppName: 'Jonno Bell', oppAvg: T.avg, legs: T.legs, start: 501 }); });
      await p.waitForTimeout(2500); await both('start');
      let st = ''; const t0 = Date.now(); while (Date.now() - t0 < 60000) { st = await p.evaluate(() => { try { const i = document.getElementById('s4Intro'); if (i && i.className.indexOf('on') > -1) return 'intro'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'intro' || st === 'my') break; await p.waitForTimeout(400); }
      if (st === 'intro') { await both('intro'); await p.evaluate(() => { const i = document.getElementById('s4Intro'); const bt = i && i.querySelector('button,[class*=start],[class*=tap]'); if (bt) bt.click(); }); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelectorAll('#s4Intro').forEach(e => e.remove())); }
      const t1 = Date.now(); while (Date.now() - t1 < 60000) { st = await p.evaluate(() => { try { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
      if (st !== 'my') fails.push(`${sz}: match never reached my turn (${st})`); else { await p.waitForTimeout(1500); await both('play'); }
      }
    } catch (e) { fails.push(`${sz}: rig error ${String(e.message).split('\n')[0]}`); }
    if (pe.length) warns.push(`${sz}: page errors ${pe.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`iphone-checklist: ${rows.length} screen states in ${Math.round((Date.now() - T0) / 1000)}s, inset ${INSET}px, toolbar ${TOOLBAR}px, shots in ${SH}`);
  rows.forEach(r => console.log((r.res.some(x => x[0] === 'FAIL') ? 'FAIL ' : r.res.length ? 'warn ' : 'ok   ') + r.id + `  (${r.taps} taps, ${r.nsmall} under 44px${r.id.indexOf(' play ') > -1 ? ', ' + r.prompts + ' prompt(s) checked' : ''})` + (r.res.length ? '  ' + r.res.map(x => x[1].split(':')[0]).join(', ') : '')));
  warns.forEach(w => console.log('WARN ' + w)); fails.forEach(f => console.log('FAIL ' + f));
  if (fails.length) { console.log(`iphone-checklist FAIL (${fails.length})`); process.exit(1); } console.log(`iphone-checklist PASS (${warns.length} warning(s))`);
})();
