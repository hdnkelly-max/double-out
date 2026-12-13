// Smallphone parity gate: the layout must not move for anyone the feature does not target.
//  A. Static: every selector in tc/s4smallphone.css (also each item of a comma list, also inside @media/@supports) starts with "html.sp", so
//     ?smallphone=0 (no class on <html>) matches none of it; the --sp-* tokens are defined only on html.sp and used nowhere else in the repo; every
//     dvh declaration is preceded, in the same rule, by the original vh declaration of that property (iOS before 15.4 keeps the old cap).
//  B. Browser, ZERO insets (desktop, iPad, Android, iPhone in a browser tab): the key screens are captured with ?smallphone=0 (BASE) and with the feature on,
//     and every button, header, panel, sheet and screen box must have the same geometry and the same padding / height / max-height / display.
//     At 400 px wide and under the menu-sheet switches are changed ON PURPOSE (icon hidden, smaller label): those boxes alone may differ there.
//     SRC=/path/to/a/src/build compares ?smallphone=0 on this build with an unmodified src build (proves the kill switch is src).
// usage: node tests/smallphone-parity.js [dir]      (default VIEWS=360x640,430x932, under 300 s; VIEWS=820x1180,1280x800,... for more, SRC=... for the src comparison; WARM=1 adds a discarded warm-up load)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SRC = process.env.SRC && path.resolve(process.env.SRC);
const fails = [];
// ---------- A. static
{
  const css = fs.readFileSync(path.join(dir, 'tc/s4smallphone.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const walk = (txt, depth) => { let i = 0; while (i < txt.length) { const o = txt.indexOf('{', i); if (o < 0) break; const head = txt.slice(i, o).trim(); let d = 1, j = o + 1; while (j < txt.length && d) { if (txt[j] === '{') d++; else if (txt[j] === '}') d--; j++; } const body = txt.slice(o + 1, j - 1);
    if (head.startsWith('@')) { if (/^@(media|supports)/.test(head)) walk(body, depth + 1); else fails.push('A: unexpected at-rule ' + head); }
    else { for (const sel of head.split(',')) if (!/^html\.sp[\s{:.#\[]|^html\.sp$/.test(sel.trim())) fails.push('A: selector not gated by html.sp: ' + sel.trim().slice(0, 80));
      const decls = body.split(';').map(x => x.trim()).filter(Boolean).map(x => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1)]);
      decls.forEach(([k, v], n) => { if (/dvh/.test(v) && !decls.slice(0, n).some(([k2, v2]) => k2 === k && /vh/.test(v2) && !/dvh/.test(v2))) fails.push('A: ' + k + ' uses dvh with no vh fallback before it in: ' + head.slice(0, 60)); }); }
    i = j; } };
  walk(css, 0);
  const rootTok = /(^|\})\s*(:root|html|body)\s*\{[^}]*--sp-/m.exec(css); if (rootTok && !/^\s*html\.sp\s*\{/.test(rootTok[0].replace(/^\}/, ''))) fails.push('A: --sp-* defined outside html.sp');
  const { execSync } = require('child_process'); let used = ''; try { used = execSync("grep -rl -e '--sp-' --include=*.js --include=*.css --include=*.html . | grep -v -e node_modules -e '^./index.html' -e '^./double-out' -e s4smallphone.css -e smallphone-parity.js || true", { cwd: dir }).toString().trim(); } catch (e) {}
  if (used) fails.push('A: --sp-* used outside the smallphone css: ' + used.replace(/\n/g, ' '));
  console.log('A static: ' + (fails.length ? 'FAIL' : 'ok'));
}
// ---------- B. geometry
const SNAP = () => {
  const vis = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; } const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const key = e => { const p = []; for (let x = e; x && x !== document.body; x = x.parentElement) { const sib = x.parentElement ? [...x.parentElement.children].filter(c => c.tagName === x.tagName).indexOf(x) : 0; p.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/).filter(c => !/^(on|show|open|pop)$/.test(c)).slice(0, 2).join('.') : '') + '[' + sib + ']'); if (x.id) break; } return p.join('>'); };
  const out = {}; for (const e of document.querySelectorAll('button,header,.hx-head,.rb-hd,.phone,.bub,.screen,#rbApp,#rbMenuSheet,#rbMenuSheet *,.bx,.rb-tabs,.rx-main,.cx-foot,.panel')) {
    if (!vis(e) || /typing/.test(e.className)) continue; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); out[key(e)] = [r.left, r.top, r.width, r.height].map(v => Math.round(v * 2) / 2).join(',') + '|' + [cs.paddingTop, cs.paddingBottom, cs.height, cs.maxHeight, cs.display, cs.fontSize].join(','); }   // box-sizing is not compared: the hub header went content-box -> border-box with the same 64px box
  return out;
};
async function capture(b, base, W, H, off) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: W < 900, hasTouch: W < 900, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co|jsdelivr|googleapis|gstatic|cdnjs|youtube|ytimg/, r => r.abort());
  const p = await ctx.newPage(); await p.addInitScript(() => { try { sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.goto('file://' + base + '/index.html?s4=1' + (off ? '&smallphone=0' : '')); await p.waitForFunction(() => window.TC_API && typeof S !== 'undefined' && window.C3, null, { timeout: 180000 }); await p.waitForTimeout(1500);
  const has = await p.evaluate(() => document.documentElement.classList.contains('sp')); const snaps = {};
  const clean = () => p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
  const shot = async (n, f, w = 700) => { try { await p.evaluate(f); } catch (e) { snaps[n] = { '(not reached)': String(e.message).slice(0, 60) }; return; } await p.waitForTimeout(w); if (/^hub_/.test(n)) await clean(); let a = await p.evaluate(SNAP), same = 0; for (let i = 0; i < 24 && same < 2; i++) { await p.waitForTimeout(700); if (/^hub_/.test(n)) await clean(); const c = await p.evaluate(SNAP); same = JSON.stringify(c) === JSON.stringify(a) ? same + 1 : 0; a = c; } snaps[n] = a; };   // settled: three snapshots in a row (1.4 s) agree, so a slow box does not catch a screen mid-animation
  const tap = t => `(() => { const b = [...document.querySelectorAll('button')].find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.top < innerHeight && x.textContent.replace(/\\s+/g, ' ').trim().toLowerCase() === ${JSON.stringify(t)}; }); if (!b) throw new Error('no button ${t}'); b.click(); })()`;
  await shot('creator', () => { $('login').hidden = true; try { showCreator(); } catch (e) { showScreen('creator'); } });
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.totThrows = 5; save.name = 'Hayden'; save.matches = 30; newCareer(); const c = career(); c.tier = 1; c.bank = 640; c.wins = 3; c.losses = 2; c.pts = 2400; c.darts = 150; newSeason(c); save.tcWelSeen = 1; persist(); $('login').hidden = true; });
  // hub_home: tc/s4hubsettle.js repaints the night block (.hs-prep, which moves #lfPts into a chip) on a DOM mutation, so one build can be caught before it and the
  // other after. The page is nudged with a throwaway node until the block is there (12 s at most), then both builds are compared in the same state.
  await shot('hub_home', async () => { showHub('play'); await new Promise(r => { const t0 = Date.now(), f = () => { if (document.querySelector('.hs-prep') || Date.now() - t0 > 12000) return r(); const d = document.createElement('i'); d.hidden = true; document.body.appendChild(d); setTimeout(() => d.remove(), 50); setTimeout(f, 500); }; setTimeout(f, 1500); }); }, 1500); await clean();
  for (const t of ['shop', 'locker']) { await shot('hub_' + t, tap(t)); await clean(); }
  await shot('hub_menu_open', () => document.getElementById('rbMenu').click(), 900); await p.evaluate(() => { const m = document.getElementById('rbMenuSheet'); if (m) m.remove(); showHub('play'); }); await p.waitForTimeout(800); await clean();
  await shot('result', () => showScreen('result'));
  await shot('message', async () => { S = null; startRun(); await new Promise(r => { const t0 = Date.now(), f = () => (document.querySelectorAll('#msgReplies button').length || Date.now() - t0 > 25000) ? r() : setTimeout(f, 200); f(); }); }, 1500);   // the thread types itself out; the screen is taken once the reply buttons (its last element) are there
  await shot('shop_stub', () => showScreen('shop'));
  await ctx.close(); return { snaps, has };
}
const diff = (a, b, W, noExempt) => { const d = [];
  for (const sc of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[sc] || {}, y = b[sc] || {}; if (x['(not reached)'] || y['(not reached)']) { if (!!x['(not reached)'] !== !!y['(not reached)']) d.push(sc + ': reached in only one build'); continue; }
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { if (x[k] === y[k]) continue; if (x[k] && y[k]) { const [ra, ca] = x[k].split('|'), [rb, cb] = y[k].split('|'); if (ca === cb && ra.split(',').every((v, i) => Math.abs(v - rb.split(',')[i]) <= (sc === 'hub_home' ? 2 : 1))) continue; }
      if (!noExempt && W <= 400 && /#rbMenuSheet/.test(k)) continue;   // the intended small-phone change (rule 5)
      d.push(sc + ' ' + k + ': ' + (x[k] || '(absent)') + '  ->  ' + (y[k] || '(absent)')); } }
  return d; };
(async () => {
  const VIEWS = (process.env.VIEWS || '360x640,430x932').split(',').map(s => s.split('x').map(Number));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  if (process.env.WARM) await capture(b, dir, 390, 700, true);   // warm-up, discarded: the first page a fresh browser loads settles ~1.5px differently on the hub (order check: SWAP=1)
  for (const [W, H] of VIEWS) {
    let base, mine;   // BASE: src build, or this build with the switch off. SWAP=1 captures the feature build first (order check)
    if (process.env.SWAP) { mine = await capture(b, dir, W, H, false); base = await capture(b, SRC || dir, W, H, !SRC); } else { base = await capture(b, SRC || dir, W, H, !SRC); mine = await capture(b, dir, W, H, false); }
    if (!mine.has) fails.push(`${W}x${H}: feature build has no html.sp class by default`);
    if (SRC) { const off = await capture(b, dir, W, H, true); const d2 = diff(base.snaps, off.snaps, W, true); console.log(`B ${W}x${H}: ?smallphone=0 against the src build: ${d2.length} differ`); d2.slice(0, 12).forEach(x => console.log('    ' + x)); if (d2.length) fails.push(`${W}x${H}: ?smallphone=0 differs from src in ${d2.length} box(es)`); if (off.has) fails.push(`${W}x${H}: ?smallphone=0 still sets html.sp`); }
    if (!SRC && base.has) fails.push(`${W}x${H}: ?smallphone=0 still sets html.sp`);
    const d = diff(base.snaps, mine.snaps, W); const n = Object.values(mine.snaps).reduce((s, o) => s + Object.keys(o).length, 0);
    console.log(`B ${W}x${H}: ${n} boxes over ${Object.keys(mine.snaps).length} screens, ${d.length} differ` + (SRC ? ' (against src)' : ' (against ?smallphone=0)')); d.slice(0, 12).forEach(x => console.log('    ' + x)); if (d.length) fails.push(`${W}x${H}: ${d.length} box(es) moved at zero inset`);
  }
  await b.close();
  console.log(fails.length ? 'smallphone-parity FAIL:\n  ' + fails.join('\n  ') : 'smallphone-parity PASS'); process.exit(fails.length ? 1 : 0);
})();
