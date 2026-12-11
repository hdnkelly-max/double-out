// The hub is DOM and 2D plates, so the page runs with WebGL off (no 3D rig): less memory and the same hub.
// Backlog 46, hub first (Builder, 11 Dec). node tests/s4-hubtokens.js [builtDir] [srcDir|-] [stillsDir]
//  (rel4: on by default, ?hubtk=0 forces off) the default puts class hubtk on <body>; tc/s4hubtk.css (every rule under body.hubtk) then applies the design tokens to the hub:
//  every tappable hub element is >= 44 px tall at 390x844 and 360x640, no hub text under 12 px (computed), selected tile / row / tab are not gold.
//  Flag off: the computed styles of every hub element equal src (srcDir = a clean build of src; skipped when not given).
//  No request leaves the machine: every host except 127.0.0.1 (supabase.co, fonts, cdn) is aborted, and any response from one fails the test.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), srcDir = process.argv[3] && process.argv[3] !== '-' ? path.resolve(process.argv[3]) : null, stills = process.argv[4] ? path.resolve(process.argv[4]) : null;
if (stills) fs.mkdirSync(stills, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
const serve = d => new Promise(res => { const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(d, u), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1', () => res(s)); });
// gold = hue 32-52, saturated, not dark (white, grey, green and red are never gold)
const isGold = c => { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(c || ''); if (!m) return false; const a = m[4] === undefined ? 1 : +m[4]; if (a < .25) return false;
  const r = +m[1] / 255, g = +m[2] / 255, b = +m[3] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < .12) return false;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; const l = (mx + mn) / 2, s = d / (1 - Math.abs(2 * l - 1)); return h >= 32 && h <= 52 && s >= .4 && l >= .35; };
const goldIn = s => (String(s || '').match(/rgba?\([^)]*\)/g) || []).some(isGold);
(async () => {
  const fail = [], out = {}, external = [];
  const ARGS = ['--disable-gpu', '--disable-3d-apis', '--disable-software-rasterizer', '--disable-dev-shm-usage', '--disable-extensions', '--disable-background-networking'];
  let b = await chromium.launch({ args: ARGS });
  // the sandbox shares 8 GB between many workers and kills Chromium now and then: a phase that loses its browser is run again (up to 4 times), never skipped
  const phase = async fn => { let err; for (let i = 0; i < 4; i++) { try { return await fn(); } catch (e) { err = e; if (!/crash|closed|Target/i.test(String(e && e.message))) throw e; try { await b.close(); } catch (x) {} b = await chromium.launch({ args: ARGS }); } } throw err; };
  const boot = async (d, qs, W, H) => {
    const srv = await serve(d); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = [];
    p.on('pageerror', e => pe.push(e.message)); p.on('crash', () => console.log('PAGE CRASH')); b.on('disconnected', () => console.log('BROWSER GONE')); p.on('response', q => { const u = q.url(); if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u)) external.push(u); });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(u => !/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u.href), r => r.abort());
    await p.goto(base + qs, { timeout: 300000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => typeof showHub === 'function' && typeof newCareer === 'function' && window.TOPS_HSLOT && window.TOPS_S4HOUSE && window.TOPS_RB, null, { timeout: 400000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 3000; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
    return { srv, ctx, p, pe };
  };
  const clean = async p => { await p.evaluate(() => { const x = document.querySelector('.s4hs-sh .x, .s4hh-sh [data-x]'); if (x) x.click(); }); await p.waitForTimeout(500); await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); try { TOPS_RB.open('circuit'); } catch (e) {} }); await p.waitForTimeout(300); };
  const home = async p => { await clean(p); await p.evaluate(() => TOPS_RB.open('home')); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh-room .s4hh-me'), null, { timeout: 60000 }); await p.waitForTimeout(1200); };
  // in-page: one record per visible hub element
  const snapFn = () => {
    const roots = ['#rbApp', '.s4hh-sh', '#rbMenuSheet'].flatMap(s => [...document.querySelectorAll(s)]), seenEl = new Set(), recs = [];
    const TAP = 'button,a[href],[role="button"],[role="tab"],[data-hh],[data-tb],[data-cmp],[data-nh],summary,input,select';
    const vis = e => { const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1) return false; for (let a = e; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; } return true; };
    const clipped = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/(hidden|auto|scroll|clip)/.test(s.overflowX) || /(hidden|auto|scroll|clip)/.test(s.overflowY)) { const r = a.getBoundingClientRect(), q = e.getBoundingClientRect(); if (q.right < r.left + 1 || q.left > r.right - 1 || q.bottom < r.top + 1 || q.top > r.bottom - 1) return true; } } return false; };
    const key = e => { const parts = []; for (let a = e; a && a !== document.body && parts.length < 7; a = a.parentElement) { const sib = a.parentElement && a.parentElement !== document.body ? [...a.parentElement.children].indexOf(a) : 0;   /* body's own child count differs by the flag's style and script nodes */ parts.unshift(a.tagName.toLowerCase() + (typeof a.className === 'string' && a.className ? '.' + a.className.trim().split(/\s+/).join('.') : '') + ':' + sib); } return parts.join('>'); };
    for (const r of roots) for (const e of [r, ...r.querySelectorAll('*')]) {
      if (seenEl.has(e) || e.closest('svg') || /^(script|style|svg|img|source|template|noscript|canvas)$/i.test(e.tagName)) continue; seenEl.add(e);
      if (!vis(e)) continue;
      const cs = getComputedStyle(e), q = e.getBoundingClientRect(), text = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length);
      recs.push({ k: key(e), tap: e.matches(TAP), clipped: clipped(e), text, fs: parseFloat(cs.fontSize), h: Math.round(q.height * 10) / 10, w: Math.round(q.width * 10) / 10, dis: !!e.disabled,
        sel: e.matches('.sel,.on,[aria-selected="true"],[aria-pressed="true"],[aria-checked="true"]'), cls: (typeof e.className === 'string' ? e.className : '').slice(0, 60), tag: e.tagName.toLowerCase(), t: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24),
        css: { color: cs.color, bg: cs.backgroundColor, bc: cs.borderTopColor, bw: cs.borderTopWidth, sh: cs.boxShadow, fs: cs.fontSize, mh: cs.minHeight, ph: cs.height, mw: cs.minWidth, fw: cs.fontWeight, ol: cs.outlineColor, bgi: cs.backgroundImage.replace(/127\.0\.0\.1:\d+/g, 'H').slice(0, 80), ls: cs.letterSpacing, ps: cs.padding } });
    }
    return recs;
  };
  const states = async (p, W, H, shot) => {
    const seen = [], snaps = {};
    const grab = async name => { seen.push(name); snaps[name] = await p.evaluate(snapFn); if (shot) await p.screenshot({ path: path.join(stills, `${shot}-${W}x${H}-${name}.png`) }); };
    await home(p); await grab('home'); out['homeFit' + W] = await p.evaluate(() => { const last = [...document.querySelectorAll('#rbApp .s4hh-tn, #rbApp .s4hh-strip')].map(e => e.getBoundingClientRect().bottom).sort((a, b) => b - a)[0], nav = document.querySelector('#rbTabs').getBoundingClientRect().top; return { contentBottom: Math.round(last), navTop: Math.round(nav) }; }); if (out['homeFit' + W].contentBottom > out['homeFit' + W].navTop) fail.push(`${W}: home content runs under the tab bar ${JSON.stringify(out['homeFit' + W])}`);
    out['model' + W] = await p.evaluate(() => [...document.querySelectorAll('#rbApp .s4hh-me, #rbApp .s4hh-pl')].map(i => (i.currentSrc || i.src || i.className || '').split('/').slice(-3).join('/')));
    const opened = await p.evaluate(() => { const r = document.querySelector('.s4hh-strip .rn'); if (!r) return false; r.click(); return true; }); await p.waitForTimeout(900);
    if (opened) {
      await p.evaluate(() => { const t = document.querySelector('.s4hs-sh [data-tb="cz"]'); if (t) t.click(); }); await p.waitForTimeout(500);
      await grab('customise');
      try { await p.locator('.s4hs-sh .rw .hs-tl:not(.hs-locked):not(.sel)').first().tap({ timeout: 4000 }); } catch (e) {} await p.waitForTimeout(700);
      await grab('customise-pick');
      await p.evaluate(() => { const g = document.querySelector('.s4hs-sh .gp button:not([aria-selected="true"])'); if (g) g.click(); }); await p.waitForTimeout(500);
      await grab('customise-group');
    }
    await clean(p);
    const hs = await p.evaluate(() => { const h = document.querySelector('[data-hh="homes"]'); if (!h) return false; h.click(); return true; }); await p.waitForTimeout(700);
    if (hs && await p.evaluate(() => !!document.querySelector('.s4hh-hrow'))) await grab('homes'); await clean(p);
    await p.evaluate(() => { const t = document.querySelector('#rbTabs [data-t="shop"]'); if (t) t.click(); }); await p.waitForTimeout(1000);
    if (await p.evaluate(() => !!document.querySelector('.s4h-fl button'))) await grab('shop');
    return { seen, snaps };
  };
  // one boot per build and size (the rig is heavy): the flag is the body class, so flag off = the class removed on the same page
  const ONLY = process.argv[5] || process.env.HUBTK_W, SIZES = [[390, 844], [360, 640]].filter(z => !ONLY || String(z[0]) === String(ONLY)), R = { on: {}, off: {}, src: {} };
  for (const [W, H] of SIZES) {
    await phase(async () => {
      const off0 = await boot(dir, '?s4=1&hubtk=0', W, H);
      try { if (await off0.p.evaluate(() => document.body.classList.contains('hubtk'))) fail.push(`${W}: ?hubtk=0 still put hubtk on body`); } finally { try { await off0.ctx.close(); } catch (e) {} off0.srv.close(); }
      const on = await boot(dir, '?s4=1', W, H);
      try {
        if (!await on.p.evaluate(() => document.body.classList.contains('hubtk'))) fail.push('no param did not put hubtk on body (default on)');
        // flag off first: same fresh page state as src (the sheet remembers its last tab), then the class goes on
        await on.p.evaluate(() => document.body.classList.remove('hubtk')); R.off[W] = await states(on.p, W, H, stills ? 'off' : null);
        await on.p.evaluate(() => document.body.classList.add('hubtk')); R.on[W] = await states(on.p, W, H, stills ? 'on' : null);
        if (on.pe.length) fail.push(`${W}: page errors ${on.pe.slice(0, 2).join(' | ')}`);
      } finally { try { await on.ctx.close(); } catch (e) {} on.srv.close(); }
    });
    if (srcDir) await phase(async () => {
      const sb = await boot(srcDir, '?s4=1', W, H);
      try { if (await sb.p.evaluate(() => document.body.classList.contains('hubtk'))) fail.push('src page has hubtk'); R.src[W] = await states(sb.p, W, H, null); }
      finally { try { await sb.ctx.close(); } catch (e) {} sb.srv.close(); }
    });
  }
  for (const [W, H] of SIZES) {
    const st = R.on[W]; out['on' + W] = st.seen;
    for (const need of ['home', 'customise', 'shop']) if (!st.seen.includes(need)) fail.push(`${W}: state ${need} not reached (${st.seen})`);
    const tapBad = [], fsBad = [], goldBad = [];
    for (const [name, recs] of Object.entries(st.snaps)) for (const r of recs) {
      if (r.tap && !r.clipped && r.h < 43.5) tapBad.push(`${name}:${r.tag}.${r.cls.split(' ')[0]}[${r.t}] ${r.h}px`);
      if (r.text && !r.clipped && r.fs > 0 && r.fs < 11.99) fsBad.push(`${name}:${r.tag}.${r.cls.replace(/ /g, '.')}[${r.t}] ${r.fs}px`);
      if (r.sel && (isGold(r.css.bc) || isGold(r.css.bg) || isGold(r.css.color) || goldIn(r.css.sh))) goldBad.push(`${name}:${r.tag}.${r.cls.split(' ')[0]}[${r.t}] c=${r.css.color} bg=${r.css.bg} bc=${r.css.bc} sh=${r.css.sh.slice(0, 40)}`);
    }
    out[`tapBad${W}`] = tapBad.length; out[`fsBad${W}`] = fsBad.length; out[`goldBad${W}`] = goldBad.length;
    if (tapBad.length) fail.push(`${W}x${H}: ${tapBad.length} tappable under 44px: ${[...new Set(tapBad)].slice(0, 10).join(' | ')}`);
    if (fsBad.length) fail.push(`${W}x${H}: ${fsBad.length} text under 12px: ${[...new Set(fsBad.map(x => x.replace(/^[a-z-]+:/, '')))].slice(0, 30).join(' | ')}`);
    if (goldBad.length) fail.push(`${W}x${H}: ${goldBad.length} selected states gold: ${[...new Set(goldBad)].slice(0, 6).join(' | ')}`);
    if (srcDir) {
      const ss = R.src[W], so = R.off[W], diffs = []; if (JSON.stringify(ss.seen) !== JSON.stringify(so.seen)) diffs.push('states ' + ss.seen + ' vs ' + so.seen);
      for (const name of ss.seen) { const A = ss.snaps[name], B = so.snaps[name] || []; if (A.length !== B.length) { diffs.push(`${name}: ${A.length} vs ${B.length} elements`); continue; }
        A.forEach((a, i) => { const c = B[i]; if (a.k !== c.k) { diffs.push(`${name}#${i} key ${a.k.slice(-70)} vs ${c.k.slice(-70)}`); return; } for (const p of Object.keys(a.css)) if (a.css[p] !== c.css[p]) diffs.push(`${name} ${a.k.split('>').pop()} ${p}: ${a.css[p]} vs ${c.css[p]}`); if (a.tap && a.h !== c.h) diffs.push(`${name} ${a.k.split('>').pop()} height ${a.h} vs ${c.h}`); }); }
      out['srcDiff' + W] = diffs.length; if (diffs.length) fail.push(`${W}x${H}: flag off differs from src (${diffs.length}): ${diffs.slice(0, 5).join(' | ')}`);
    }
  }
  if (external.length) fail.push('a response came from outside 127.0.0.1: ' + [...new Set(external)].slice(0, 3));
  await b.close();
  console.log(JSON.stringify(out).slice(0, 1500));
  console.log(fail.length ? 's4-hubtokens FAIL: ' + fail.join('; ') : 's4-hubtokens PASS (tap >= 44, text >= 12, no gold selection at 390x844 and 360x640' + (srcDir ? '; flag off equals src' : '; src compare skipped') + ')');
  process.exit(fail.length ? 1 : 0);
})();
