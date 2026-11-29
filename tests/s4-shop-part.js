// S4 Slice 1 (a): David's "The shop said no" on a shaft (Android, 4.3x). A part that has just unlocked carries a "New" chip inside its
// name (v12 markNew), the new-look Shop found the game's row by name, so nothing was pressed and every buy of that part failed.
// Checks, in the Season 3 career with real taps on a phone viewport:
//  1. a shaft with the "New" chip buys: owned, equipped, charged exactly once at its price
//  2. a long press (700 ms touch hold, as on Android) on another new part buys it once, not twice, and not "said no"
//  3. a part you can't afford says how much more you need (never a bare "said no") and charges nothing
// usage: node tests/s4-shop-part.js [dir]
const { chromium } = require('playwright'); const path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });   // the once-per-device Season 3 welcome sits over the hub
  await p.goto('file://' + dir + '/index.html', { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 180000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'David'; newCareer(); career().bank = 900; C3.V3().lv = 14; save.tcWelSeen = 1; persist(); $('login').hidden = true; try { showHub(); } catch (e) {} });
  await p.waitForTimeout(2500); await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s3x-sheet,#s3Wel').forEach(e => e.remove()); });
  const pos = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const tap = async sel => { const pt = await pos(sel); if (!pt) throw new Error('no ' + sel); await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(900); };
  const hold = async (sel, ms) => { const pt = await pos(sel); if (!pt) throw new Error('no ' + sel); const c = await p.context().newCDPSession(p);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt[0], y: pt[1] }] }); await p.waitForTimeout(ms); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(1200); };
  const st = () => p.evaluate(() => ({ bank: career().bank, setup: Object.assign({}, save.setup || {}), owned: (save.ownedSetup || []).slice(), msg: ((document.querySelector('#rbApp [role="status"]') || {}).textContent || '').trim() }));
  const pick = key => p.evaluate(key => { const L = { shaft: SHAFTS, point: POINTS }[key]; const it = L.find(x => (key + ':' + x.id) in TOPS_GATE.PART_LV && !(save.ownedSetup || []).includes(key + ':' + x.id) && price(x.price) <= career().bank && !TOPS_GATE.gatePart(key, x.id)); if (!it) return null;   // a part that unlocks at a level, so its "New" chip is real (v12 validKey)
    save.v12new = (save.v12new || []).concat(key + ':' + it.id); persist(); return { id: it.id, cost: price(it.price) }; }, key);
    const f = [], out = {};
  const click = async sel => { const ok = await p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return false; e.click(); return true; }, sel); if (!ok) throw new Error('no ' + sel); await p.waitForTimeout(900); };
  await click('#rbTabs [data-t="shop"]'); await click('#rbApp [data-sub="setup"]');
  const blockers = await p.evaluate(() => { const r = document.querySelector('#rbTabs [data-t="shop"]').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? (e.id || e.className || e.tagName) : null; }); out.topAtTabs = blockers;
  // 1 a shaft that just unlocked ("New" chip)
  await click('#rbApp [data-acc="shaft"]'); const s1 = await pick('shaft'); out.s1 = s1;
  if (!s1) f.push('no buyable shaft in this save'); else {
    await p.evaluate(() => { showShop('setup', true); }); out.chip = await p.evaluate(k => { const r = document.querySelector(`#setupList .opt[data-v12id="${k}"] .v12new`); return !!r; }, 'shaft:' + s1.id);
    try { hubTab('shop'); } catch (e) {} await p.evaluate(() => TOPS_RB && TOPS_RB.render && TOPS_RB.render());
    const b0 = await st(); await tap(`#rbApp [data-part="shaft"][data-pid="${s1.id}"]`); const a = await st(); out.a = { b0: b0.bank, ...a };
    if (!out.chip) f.push('1 the test did not reproduce the "New" chip on the row');
    if (a.setup.shaft !== s1.id || !a.owned.includes('shaft:' + s1.id) || b0.bank - a.bank !== s1.cost || /said no/i.test(a.msg)) f.push('1 a "New" shaft did not buy cleanly ' + JSON.stringify(out.a)); }
  // 2 a long press on a new point
  await click('#rbApp [data-acc="point"]'); const s2 = await pick('point'); out.s2 = s2;
  if (s2) { await p.evaluate(() => TOPS_RB && TOPS_RB.render && TOPS_RB.render()); const b0 = await st(); await hold(`#rbApp [data-part="point"][data-pid="${s2.id}"]`, 700); const a = await st(); out.b = { b0: b0.bank, ...a };
    if (a.setup.point !== s2.id || !a.owned.includes('point:' + s2.id) || b0.bank - a.bank !== s2.cost || /said no/i.test(a.msg)) f.push('2 a long press did not buy once ' + JSON.stringify(out.b)); }
  // 3 can't afford: says how much more, charges nothing
  const s3 = await p.evaluate(() => { const it = SHAFTS.find(x => x.price > 0 && !(save.ownedSetup || []).includes('shaft:' + x.id) && !TOPS_GATE.gatePart('shaft', x.id)); if (!it) return null; career().bank = Math.max(0, price(it.price) - 7); persist(); return { id: it.id, cost: price(it.price) }; });
  out.s3 = s3;
  if (s3) { await click('#rbApp [data-acc="shaft"]').catch(() => {}); await p.evaluate(() => TOPS_RB && TOPS_RB.render && TOPS_RB.render()); await p.waitForTimeout(500);
    const r = await p.evaluate(id => { const bt = document.querySelector(`#rbApp [data-part="shaft"][data-pid="${id}"]`); return bt ? { dis: bt.getAttribute('aria-disabled'), txt: bt.textContent.replace(/\s+/g, ' ').trim() } : null; }, s3.id); out.c = r;
    const b0 = await st(); if (r && r.dis !== 'true') { await tap(`#rbApp [data-part="shaft"][data-pid="${s3.id}"]`); } const a = await st(); out.c2 = { b0: b0.bank, ...a };
    if (a.bank !== b0.bank || (r && r.dis !== 'true' && !/more|short/i.test(a.msg)) || (r && r.dis === 'true' && !/short|more|\$/i.test(r.txt))) f.push('3 an unaffordable part is not explained, or was charged ' + JSON.stringify({ r, a: out.c2 })); }
  if (pe.length) f.push('page errors ' + pe.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL ' + f.length + '\n- ' + f.join('\n- ') : 'PASS s4-shop-part', JSON.stringify(out));
  await b.close(); process.exit(f.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
