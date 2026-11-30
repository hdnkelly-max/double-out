// The Season 4 cards in the real game (?s4=1, signed out = the game's local pack engine, tc/core.js award/rollOne):
//  300 awards x 3 options: about half the options are new Season 4 cards (within each rolled rarity), the rarity mix still follows the
//  odds table (commons ~60%), every option is a real card; ?s4=0: no Season 4 card ever; the Home Sweet Home prize: all 12 cards in the
//  collection -> the house owns wd_setcard once (free); 11 of 12 -> not yet. Server rolls (signed in) use sql/s4/C_cards4.sql, tested apart.
// usage: node tests/s4-cards4-page.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const open = async s4 => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); p._e = []; p.on('pageerror', e => p._e.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + '?s4=' + s4, { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.TC_DATA, null, { timeout: 180000 }); await p.waitForTimeout(800); return p; };
  const roll = p => p.evaluate(() => { save.authSeen = true; if (!career()) newCareer(); const t = TC_API.st(); t.picks = []; for (let i = 0; i < 300; i++) TC_API.award('test:s4roll:' + i, 'ach', 'test');
    const CARD = Object.fromEntries(TC_DATA.CARDS.map(c => [c.id, c])); const opts = [].concat(...TC_API.st().picks.map(p => p.opts)); const by = {}; opts.forEach(id => { const c = CARD[id]; by[c ? c.rarity : 'missing'] = (by[c ? c.rarity : 'missing'] || 0) + 1; });
    return { n: opts.length, s4: opts.filter(id => CARD[id] && CARD[id].s4).length, missing: opts.filter(id => !CARD[id]).length, by }; });
  try {
    const p = await open(1); const r = out.on = await roll(p);
    if (r.n !== 900 || r.missing || r.s4 / r.n < .42 || r.s4 / r.n > .58) f.push('S4: about half the options are new cards ' + JSON.stringify(r));
    if (Math.abs(r.by.common / r.n - .6) > .06) f.push('S4: the rarity mix still follows the odds ' + JSON.stringify(r.by));
    // the house prize from the collection
    out.prize = await p.evaluate(() => { const ids = TC_CARDS4.CARDS.filter(c => c.set === TC_CARDS4.houseSet()).map(c => c.id); const t = TC_API.st();
      ids.slice(0, 11).forEach(id => { t.own[id] = 1; }); const a = TOPS_HOMEITEMS.stateOf(career()).owned.includes('wd_setcard');
      t.own[ids[11]] = 1; const h = TOPS_HOMEITEMS.stateOf(career()); const b = h.owned.filter(x => x === 'wd_setcard').length; TOPS_HOMEITEMS.stateOf(career()); const c = TOPS_HOMEITEMS.stateOf(career()).owned.filter(x => x === 'wd_setcard').length;
      return { set: TC_CARDS4.houseSet(), n: ids.length, at11: a, at12: b, again: c, bank: career().bank }; });
    if (out.prize.n !== 12 || out.prize.at11 || out.prize.at12 !== 1 || out.prize.again !== 1) f.push('the Home Sweet Home prize: once, at 12 of 12 ' + JSON.stringify(out.prize));
    if (p._e.length) f.push('page errors ' + p._e.slice(0, 2).join(' | '));
    const q = await open(0); const r0 = out.off = await roll(q); if (r0.s4 || r0.missing || r0.n !== 900) f.push('?s4=0: no Season 4 card ' + JSON.stringify(r0));
  } catch (e) { f.push('crashed: ' + (e.stack || e.message)); }
  console.log(JSON.stringify(out)); await b.close();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: the real pack engine: ~half of options are new S4 cards, rarity mix per the odds, no missing cards; ?s4=0 none; the Home Sweet Home prize once at 12/12');
  process.exit(f.length ? 1 : 0);
})();
