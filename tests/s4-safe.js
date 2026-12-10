// S4 SAFE (backlog 61/62): with ?safe=1 no tappable bottom control (sticky footer, Continue, pull pad, bottom action bar) intersects the
// 34 px home-indicator inset at 390x844, 360x640 and 390x600, on login, title, creator, hub, shop, match and result; and after a simulated
// Safari toolbar (viewport height -86 px) on the same screens. Flag off must equal src: no body.s4safe, every s4safe rule is scoped under
// body.s4safe, and (when SRC=<dir of a src build> is given) the flag-off control rects match the src build's.
// usage: node tests/s4-safe.js [dir]    env: SRC=dir (src build to compare flag off against), STILLS=dir (screenshots), ONLY=login,hub, SIZES=390x844
// The backend is blocked: nothing here contacts supabase.co.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SRC = process.env.SRC ? path.resolve(process.env.SRC) : null, STILLS = process.env.STILLS || '';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean), INSET = 34, TOOLBAR = 86, ONLY = (process.env.ONLY || '').split(',').filter(Boolean), PROBE = process.env.PROBE === '1';
const SIZES = (process.env.SIZES || '390x844,360x640,390x600').split(',').map(s => s.split('x').map(Number));
// runs in the page: every visible tappable control whose box reaches into the bottom inset
const probe = ([inset]) => {
  const H = innerHeight, W = innerWidth, bad = [], rects = [];
  const canScroll = el => { for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + e.scrollTop + 2) return true; } return false; };
  const sel = 'button,a[href],[role=button],input:not([type=hidden]),select,[onclick],#pullArea,.pa,.tab,.rb-tab,.opt';
  const seen = new Set();
  for (const el of document.querySelectorAll(sel)) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05 || r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue;
    if (cs.pointerEvents === 'none' && el.id !== 'pullArea') continue;
    if (r.width >= W * .95 && r.height >= H * .8) continue;   // a full-screen layer is not a control
    const cx = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(cx, cy);
    if (!t || !(el === t || el.contains(t) || t.contains(el))) continue;   // covered by something else
    const id = (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') || el.tagName; const key = id + '@' + Math.round(r.left) + ',' + Math.round(r.top); if (seen.has(key)) continue; seen.add(key);
    const label = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    rects.push([id, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]);
    if (r.bottom > H - inset + .5 && !canScroll(el)) bad.push({ id, label, top: Math.round(r.top), bottom: Math.round(r.bottom), over: Math.round(r.bottom - (H - inset)) });
  }
  const mid = document.elementFromPoint(W / 2, H / 2), vis = [...document.querySelectorAll('.screen:not([hidden]),.overlay:not([hidden])')].map(e => e.id).join('|'); return { mid: mid ? (mid.id || mid.className) + ' in ' + vis : '', bad, rects, H, W, cls: document.body.className, lk: getComputedStyle(document.documentElement).getPropertyValue('--lk-pull') };
};
// the flag-off page must hold nothing the flag-on page would add outside body.s4safe
const scopeCheck = () => { const out = []; const walk = (rules, sh) => { for (const r of rules) { if (r.cssRules && !r.selectorText) { walk(r.cssRules, sh); continue; } if (sh.ownerNode && sh.ownerNode.id === 's4safe-css' && r.selectorText && !r.selectorText.split(',').every(s => /^\s*body\.s4safe\b/.test(s))) out.push(r.selectorText); } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules, sh); } catch (e) {} } return { out, has: !!document.getElementById('s4safe-css') }; };
(async () => {
  const srv = dir, srvSrc = SRC; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', ...(process.env.NO3D === '1' ? ['--disable-3d-apis', '--disable-gpu'] : []), '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] });
  const fails = [], notes = [], T0 = Date.now(), results = {}; let contacted = 0;
  const run = async (srvX, flag, W, H) => {
    const key = (srvX === srvSrc ? 'src' : flag ? 'on' : 'off') + ' ' + W + 'x' + H, ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), pe = [];
    p.on('pageerror', e => pe.push(e.message)); p.on('response', q => { if (/supabase\.co/.test(q.url())) contacted++; });
    const cdp = await ctx.newCDPSession(p); let sa = true; try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: INSET } }); } catch (e) { sa = false; }
    if (!sa) await p.addInitScript(I => { const f = s => s.replace(/env\(\s*safe-area-inset-bottom\s*(?:,[^)]*)?\)/g, I + 'px'); const sty = () => document.querySelectorAll('style').forEach(s => { if (/safe-area-inset-bottom/.test(s.textContent)) s.textContent = f(s.textContent); }); document.addEventListener('DOMContentLoaded', sty); addEventListener('load', sty); }, INSET);
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => r.abort());
    const base = `file://${srvX}/index.html?s4=1${flag ? '&safe=1' : ''}`;
    const rows = []; const should = n => !ONLY.length || ONLY.includes(n);
    const shot = async n => { if (STILLS) { fs.mkdirSync(STILLS, { recursive: true }); await p.screenshot({ path: path.join(STILLS, `${n}_${key.replace(/ /g, '_')}.png`) }); } };
    const audit = async (name, f, wait = 1500, toolbar = true) => {
      if (!should(name)) return; if (process.env.TRACE) console.log('  step', key, name);
      try { if (f) await p.evaluate(f); } catch (e) { rows.push({ name, err: e.message.slice(0, 200) }); console.log('  ERR', key, name, e.message.slice(0, 200)); return; }
      await p.waitForTimeout(wait); let a = await p.evaluate(probe, [INSET]); rows.push({ name, ...a }); if (PROBE) console.log('  rows', key, name, 'bad:', JSON.stringify(a.bad), 'lk-pull', a.lk, 'mid', a.mid, 'n', a.rects.length, JSON.stringify(a.rects.map(r => r[0] + ':' + r[4]))); await shot(name);
      if (toolbar && process.env.NOTOOLBAR !== '1') { await p.setViewportSize({ width: W, height: H - TOOLBAR }); await p.waitForTimeout(700); const t = await p.evaluate(probe, [INSET]); rows.push({ name: name + '+toolbar', ...t }); if (PROBE) console.log('  rows', key, name + '+toolbar', 'bad:', JSON.stringify(t.bad), 'H', t.H); await shot(name + '_toolbar'); await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(500); }
    };
    const clean = () => p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s3x-sheet').forEach(e => e.remove()); }).catch(() => {});
    try {
      await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && window.TC_API && window.C3, null, { timeout: 240000 }); await p.waitForTimeout(1500);
      const sc = await p.evaluate(scopeCheck); rows.push({ name: 'scope', scope: sc });
      await audit('login', () => { $('login').hidden = false; showScreen('login'); });
      await audit('title', () => { save.authSeen = true; $('login').hidden = true; showTitle(); });
      await p.evaluate(() => { save.name = 'Hayden'; save.matches = 30; newCareer(); const c = career(); c.tier = 1; c.bank = 640; c.wins = 3; c.losses = 2; c.pts = 2400; c.darts = 150; c.tierAvgs = [41, 45, 40, 48]; newSeason(c); save.tcWelSeen = 1; persist(); });
      await p.evaluate(() => showHub('play')); await p.waitForTimeout(3000); await clean(); await audit('hub', null, 800);
      await audit('shop', () => { const t = document.querySelector('#rbTabs [data-t="shop"],#rbTabs [data-t="kit"]'); if (t) t.click(); else hubTab('kit'); }, 1500); await clean();
      await audit('shop_old', () => { hubTab('kit'); showShop('setup', true); }, 1500); await clean();
      if (should('match') || should('result')) {
        await p.evaluate(() => { showHub('play'); const n = nextOpponent(); V.walkOn = () => {}; beginMatch({ mode: 'career', tier: 1, p0: 'Hayden', oppKey: n.oppKey, oppName: n.oppName, oppAvg: 40, legs: 3, start: 301 }); });
        await p.waitForTimeout(5000);
        await p.evaluate(() => { document.querySelectorAll('.tc-wk,#tcWalk,.tc-walk').forEach(e => e.remove()); document.querySelectorAll('#s4Intro').forEach(e => { const bt = e.querySelector('button'); if (bt) bt.click(); }); });
        try { await p.getByText('Tap to start').first().click({ timeout: 4000 }); } catch (e) {}
        await p.waitForTimeout(3500);
        await audit('match', null, 500);
        await audit('result', () => { try { S.p[0].legs = 2; S.p[1].legs = 0; S.done = false; endMatch(); } catch (e) { showScreen('result'); } }, 3500);
      }
      await audit('creator', () => showScreen('creator'));   // last: the 3D creator is the heaviest screen
    } catch (e) { rows.push({ name: "rig", err: String(e.message).split("\n")[0] }); console.log("rig error", key, String(e.message).split("\n")[0]); }
    if (pe.length) notes.push(`${key}: page errors ${pe.slice(0, 2).join(' | ')}`);
    results[key] = rows; try { await ctx.close(); } catch (e) {}
  };
  for (const [W, H] of SIZES) {
    for (const [srvX, flag] of [[srv, true], [srv, false], [srvSrc, false]]) { if (!srvX) continue; if (FLAGS.length && !FLAGS.includes(srvX === srvSrc ? 'src' : flag ? 'on' : 'off')) continue;
      for (let n = 0; n < 3; n++) { await run(srvX, flag, W, H); const k = (srvX === srvSrc ? 'src' : flag ? 'on' : 'off') + ' ' + W + 'x' + H; if (!results[k].some(r => r.name === 'rig')) break; console.log('retry', k); } }
  }
  await b.close();
  for (const [W, H] of SIZES) {
    const on = results[`on ${W}x${H}`] || [], off = results[`off ${W}x${H}`] || [], src = results[`src ${W}x${H}`];
    for (const r of on) { if (r.err) fails.push(`on ${W}x${H} ${r.name}: error ${r.err}`); else if (r.bad && r.bad.length) fails.push(`on ${W}x${H} ${r.name}: ` + r.bad.map(x => `${x.id} "${x.label}" bottom ${x.bottom} (${x.over}px into inset)`).join('; ')); }
    for (const r of off) { if (r.scope && (r.scope.out.length || !r.scope.has)) fails.push(`off ${W}x${H}: s4safe css ${r.scope.has ? 'has unscoped rules ' + r.scope.out.slice(0, 3) : 'missing'}`); if (r.cls != null && /s4safe/.test(r.cls)) fails.push(`off ${W}x${H} ${r.name}: body has s4safe with the flag off`); if (PROBE && r.bad && r.bad.length) notes.push(`off ${W}x${H} ${r.name}: ` + r.bad.map(x => `${x.id} "${x.label}" b${x.bottom}`).join('; ')); }
    if (src) for (const r of off) { const s = src.find(x => x.name === r.name); if (!s || !r.rects) continue; const j = a => JSON.stringify(a.filter(x => !/^#?(s4Ft|toast|banter)/.test(x[0]))); if (j(r.rects) !== j(s.rects)) fails.push(`flag off differs from src at ${W}x${H} ${r.name}`); }
    for (const r of on) { if (r.name && r.cls != null && r.name !== 'scope' && !/s4safe/.test(r.cls)) fails.push(`on ${W}x${H} ${r.name}: body class s4safe missing with ?safe=1`); }
  }
  if (contacted) fails.push(`${contacted} request(s) reached supabase.co`);
  console.log(`s4-safe: ${Object.keys(results).length} runs in ${Math.round((Date.now() - T0) / 1000)}s, inset ${INSET}px, toolbar ${TOOLBAR}px`);
  for (const [k, rows] of Object.entries(results)) console.log(k + ': ' + rows.filter(r => r.name !== 'scope').map(r => r.err ? r.name + ' ERR' : r.name + (r.bad.length ? ' x' + r.bad.length : ' ok')).join(', '));
  notes.forEach(n => console.log('NOTE ' + n)); fails.forEach(f => console.log('FAIL ' + f));
  if (fails.length) { console.log(`s4-safe FAIL (${fails.length})`); process.exit(1); } console.log('s4-safe PASS');
})();
