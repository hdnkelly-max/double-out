// Flag combination check (Career, 11 Dec, TOPS 0 order). Hayden turns the off-by-default flags on one at a time: do two of them fight?
// Loads the real page with a flag set at 390x844 and 360x640, seeds a career, and checks
//   E  no page errors and no console errors   O  no NEW overlapping controls on hub, play, debrief (won and lost) and the level-up, against the same screens with no flags
//   M  the first 3 matches complete through the page's own beginMatch / endMatch path (won, lost, won with a level-up)   F  no flags: no flag marker on the page
// When the full set fails it leave-one-out bisects, then tests the pairs of the suspects, and names the exact pair.
// usage: node tests/s4-flag-combo.js [dir] [--only=a,b,c] [--no-bisect]
const { chromium } = require('playwright'); const path = require('path');
const args = process.argv.slice(2), dir = path.resolve(args.find(a => !a.startsWith('--')) || path.join(__dirname, '..')); const only = (args.find(a => a.startsWith('--only=')) || '').slice(7);
const BASE = 'file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1';
const ALL = (only ? only.split(',') : ['ui', 'play', 'scene', 'bench', 'spret', 's4return', 'vlit', 'castg', 'bsp', 'brandmarks', 'drought', 's4keep', 'rivalcard']).filter(Boolean);
let browser; const sizeArg = (args.find(a => a.startsWith('--size=')) || '').slice(7), LATE = args.includes('--late'); const SIZES = [[390, 844], [360, 640]].filter(s => !sizeArg || String(s[0]) === sizeArg);
const rectsJs = () => { const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 6 && r.height > 6 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > .05 && cs.pointerEvents !== 'none' && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && !e.closest('[aria-hidden="true"],[hidden],canvas'); };
  const sel = 'button,a[href],[role=button],input,select,textarea,.s4hh-go,.s4sc-fx,.s4sc-xp,.s4hh-hit,.s4keep-pill,.s4p-mini,.s4h-post'; const els = [...document.querySelectorAll(sel)].filter(vis); const sig = e => e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal === undefined ? e.className : '').split(/\s+/).filter(Boolean).slice(0, 2).join('.') + '|' + (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  const layer = e => { for (let n = e; n && n !== document.body; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.position === 'fixed') { const r = n.getBoundingClientRect(); if (r.width >= innerWidth * .9 && r.height >= innerHeight * .5 && +cs.zIndex >= 50) return n; } } return null; }; // a modal layer (scrim, sheet, card) over the page covers it on purpose: only controls on the SAME layer must not overlap
  const out = []; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i], b = els[j]; if (a.contains(b) || b.contains(a)) continue; if (layer(a) !== layer(b)) continue; const A = a.getBoundingClientRect(), B = b.getBoundingClientRect();
    const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top); if (w <= 2 || h <= 2) continue; const sm = Math.min(A.width * A.height, B.width * B.height); if (w * h / sm < .25) continue;
    const top = document.elementFromPoint((Math.max(A.left, B.left) + Math.min(A.right, B.right)) / 2, (Math.max(A.top, B.top) + Math.min(A.bottom, B.bottom)) / 2); out.push([sig(a), sig(b), Math.round(w * h / sm * 100) / 100, !!top && (a.contains(top) || b.contains(top))]); } return out; };
async function probe(flags, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|ERR_FAILED|favicon|URL scheme "file"/.test(m.text())) errs.push('console: ' + m.text().slice(0, 140)); });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); const res = { flags, w, h, errs, screens: {}, matches: [], marks: null };
  await p.goto(BASE + flags.map(f => '&' + f + '=1').join('')); await p.waitForTimeout(7000);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); career().wins = 2; career().losses = 1; persist(); });
  if (LATE) await p.evaluate(() => { const c = career(), k = c.circuit; k.level = 3; k.week = 30; k.bank = c.bank = 20000; k.history = [{ id: 'pub_night', fin: 'W' }, { id: 'dpnz_akl', fin: 'SF' }, { id: 'dpnz_wlg', fin: 'QF' }]; k.pts = { dpnz: 300 }; c.tier = 3; c.wins = 14; c.losses = 6; const v = C3.V3(); v.lv = 8; v.xp = 10; save.trophies = [{ id: 'pub_night', at: 1 }]; persist(); });
  await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(8000);
  const snap = async name => { res.screens[name] = await p.evaluate(rectsJs); };
  res.marks = await p.evaluate(() => document.documentElement.className + ' ' + document.body.className);
  await p.evaluate(() => { document.querySelectorAll('#s4Hm').forEach(e => e.remove()); try { save.s4cheeky = { on: false }; } catch (e) {} }); if (process.env.COMBO_SELFTEST && flags.length) await p.evaluate(() => { for (const n of ['Selftest A', 'Selftest B']) { const b = document.createElement('button'); b.textContent = n; b.style.cssText = 'position:absolute;left:40px;top:300px;width:120px;height:44px;z-index:99999'; document.body.appendChild(b); } }); await snap('hub');
  for (let m = 1; m <= 3; m++) { const row = { m }; try {
      await p.evaluate(() => { document.querySelectorAll('#s4Hm,.tc-sheet,.tc-poster').forEach(e => e.remove()); try { showHub('play'); } catch (e) {} const c = career(); c.bank = Math.max(c.bank, 200); if (!c.circuit.live) TOPS_S3.book(TOPS_CIRCUIT.calendar(c.circuit).filter(e => !e.invite)[0].id); });
      await p.waitForTimeout(800); await p.evaluate(() => { V.walkOn = () => {}; TOPS_S3._playNow(); }); await p.waitForTimeout(5000);
      row.started = await p.evaluate(() => typeof S !== 'undefined' && S && !S.done && S.p && S.p.length === 2); if (m === 1) await snap('play');
      if (m === 3) await p.evaluate(() => { const v = C3.V3(); v.xp = Math.max(0, C3.lvNeed(v.lv) - 5); });
      const win = m !== 2; await p.evaluate(win => { const h = S.p.findIndex(q => !q.ai); S.p[h].legs = win ? 9 : 0; S.p[1 - h].legs = win ? 0 : 9; endMatch(); }, win); await p.waitForTimeout(4500);
      row.done = await p.evaluate(() => !!S.done); row.won = win; await snap('debrief-' + (win ? 'won' : 'lost') + (m === 3 ? '-levelup' : ''));
      if (m === 3) { await p.waitForTimeout(3000); await snap('levelup'); }
    } catch (e) { row.err = String(e.message || e).slice(0, 160); } res.matches.push(row); }
  await ctx.close(); return res; }
const key = x => x[0] + ' <> ' + x[1];
const newOverlaps = (r, base) => { const out = []; for (const [scr, list] of Object.entries(r.screens)) { const b = new Set(((base.screens[scr]) || []).map(key)); for (const o of list) if (!b.has(key(o)) && o[3]) out.push(scr + ': ' + key(o) + ' (' + o[2] + ')'); } return out; };
const verdict = (r, base) => { const f = []; if (r.errs.length) f.push('E ' + r.errs.slice(0, 2).join(' | ')); const no = newOverlaps(r, base); if (no.length) f.push('O ' + no.slice(0, 4).join(' ; ')); r.matches.forEach(m => { if (m.err || !m.started || !m.done) f.push('M match ' + m.m + ' ' + JSON.stringify(m)); }); return f; };
(async () => {
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] }); const fails = []; const log = s => console.log(s);
  const bases = {}; for (const [w, h] of SIZES) { bases[w] = await probe([], w, h); const b = bases[w]; const vf = verdict(b, b); if (vf.length) fails.push(w + ' no flags: ' + vf.join(' | ')); if (/s4keep-on|s4ret|bench-on|scene-on/.test(b.marks)) fails.push(w + ' F a flag marker is on with no flags: ' + b.marks); }
  const allRes = {}; for (const [w, h] of SIZES) { const r = allRes[w] = await probe(ALL, w, h); const vf = verdict(r, bases[w]); log(w + 'x' + h + ' all ' + ALL.length + ' flags: ' + (vf.length ? 'CONFLICT ' + vf.join(' | ') : 'clean')); if (vf.length) fails.push(w + ' all flags: ' + vf.join(' | ')); }
  if (fails.some(x => /all flags/.test(x)) && !args.includes('--no-bisect')) { const w = 390, h = 844, sus = [];
    for (const f of ALL) { const r = await probe(ALL.filter(x => x !== f), w, h); if (!verdict(r, bases[w]).length) sus.push(f); } log('removing one of these fixes it: ' + (sus.join(', ') || 'none (a pair outside any single removal, or a flaky run)'));
    const pool = sus.length >= 2 ? sus : ALL; outer: for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) { const r = await probe([pool[i], pool[j]], w, h), vf = verdict(r, bases[w]); if (vf.length) { fails.push('PAIR ' + pool[i] + ' + ' + pool[j] + ': ' + vf.join(' | ')); log('PAIR ' + pool[i] + ' + ' + pool[j] + ': ' + vf.join(' | ')); } } }
  await browser.close(); if (fails.length) { console.log('s4-flag-combo FAIL\n- ' + fails.join('\n- ')); process.exit(1); } console.log('s4-flag-combo PASS: ' + ALL.join(',') + ' together at ' + SIZES.map(s => s.join('x')).join(' and ') + (LATE ? ' (late-career seed)' : ''));
})().catch(e => { console.log('s4-flag-combo FAIL crash ' + e.message); process.exit(1); });
