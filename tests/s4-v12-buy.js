// S4 Slice 1 (a) ChatGPT P2 (Producer 29 Nov 14:43): the game Store's part Buy buttons (v12 decorate, .v12buy) buy the part of their OWN
// category. On 4.32 every closure read the loop's shared key, which had moved on to 'point', so Buy on a shaft or flight row bought it as a point.
//   For every affordable, ungated, unowned part row in each category: one tap on its Buy adds exactly that row's tag (data-v12id,
//   e.g. 'shaft:carbon') to ownedSetup, sets that category in the setup, and charges its price once.
//   Checks shafts and flights (the categories the bug broke) and points (the last one, which always worked).
// usage: node tests/s4-v12-buy.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto('file://' + path.join(dir, 'index.html')); await p.waitForFunction(() => window.C3 && typeof showShop === 'function', null, { timeout: 120000 }); await p.waitForTimeout(1000);
  const res = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; $('login').hidden = true; newCareer(); try { C3.V3().lv = 40; } catch (e) {} persist();
    const out = []; const pick = () => [...document.querySelectorAll('#setupList .opt')].filter(el => el.dataset.v12id && el.querySelector('.v12buy:not(.poor)'));
    for (let guard = 0; guard < 30; guard++) { career().bank = 1e6; save.ownedSetup = save.ownedSetup || []; try { showShop('setup'); } catch (e) { out.push({ err: String(e) }); break; }
      const rows = pick().filter(el => !out.some(o => o.tag === el.dataset.v12id)); if (!rows.length) break; const el = rows[0], tag = el.dataset.v12id, [cat, id] = tag.split(':');
      const before = (save.ownedSetup || []).slice(), b0 = career().bank; el.querySelector('.v12buy').click();
      const added = (save.ownedSetup || []).filter(x => !before.includes(x)); out.push({ tag, added, set: (save.setup || {})[cat] === id, paid: b0 - career().bank }); }
    return out; });
  await b.close();
  const cats = new Set(res.filter(r => r.tag).map(r => r.tag.split(':')[0]));
  if (!cats.has('shaft') || !cats.has('flight') || !cats.has('point')) f.push('rows bought in every category ' + JSON.stringify([...cats]) + ' ' + JSON.stringify(res.slice(0, 3)));
  res.forEach(r => { if (r.err) f.push('showShop ' + r.err); else if (r.added.length !== 1 || r.added[0] !== r.tag || !r.set || !(r.paid > 0)) f.push('Buy on ' + r.tag + ' ' + JSON.stringify(r)); });
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: ' + res.length + ' part Buys (' + [...cats].join(', ') + '), each bought its own row: ' + res.map(r => r.tag).join(' '));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
