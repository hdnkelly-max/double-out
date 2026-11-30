// S4 launch: one decision, never a mixed state (tc/launch.js + the game4 launch edit). No database needed.
// For every row: Season 4 rules ON <=> the Season 4 slot (doubleout_s4:<who>) <=> every S4 module on; or all of them off. Rows:
//   launch off (today's build): no param -> Season 3 as today; ?s4=1 -> the S4 test flag as today (Season 3 slot); ?s4launch=1 ignored
//   production (LAUNCH_ON true): no param -> S4; an old tops_s4='0' -> S4; an old '1' -> S4; ?s4=0 -> the Season 3 archive (S4 off, its own
//   slot), and the next normal open -> S4 again (never sticky); ?s4launch=0 can't switch a production launch off
//   staging build: ?s4launch=1 -> S4 (sticks for testers); ?s4launch=0 -> off again
//   ceremonies (tops_s4cer) behave the same in every row (their own switch, untouched by the launch)
// usage: node tests/s4-launch-flag.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4launch.js')(dir, 'flag'); const { ok } = H;
  try {
    const look = p => p.evaluate(() => { const C = window.TOPS_CIRCUIT;
      return { L: window.TOPS_LAUNCH ? { on: TOPS_LAUNCH.on, s4: TOPS_LAUNCH.s4, archive: TOPS_LAUNCH.archive, staging: TOPS_LAUNCH.staging, frozen: Object.isFrozen(TOPS_LAUNCH) } : null,
        key: TOPS_SAVE_NS.key, s3: !!window.TOPS_S3FLAG, s4: !!window.TOPS_S4FLAG,
        mods: { formats: !!window.TOPS_FORMATS, home: !!window.TOPS_HOME, living: !!(window.TOPS_LIVING && !TOPS_LIVING.off), town: !!window.TOPS_TOWN, kit: !!window.TOPS_KIT_NEUTRAL, circuit: !!(C && C.isS4 && C.isS4()), phone: !!window.TOPS_S4PHONE, form: !!window.TOPS_S4FORM, intro: !!window.TOPS_S4INTRO, bigstage: !!window.TOPS_BIGSTAGE, lvup: !!window.TOPS_S4LVUP, outside: !!window.TOPS_S4OUT },
        layer: !!window.TOPS_S4SAVE, cer: !!(window.TOPS_S4 || window.TOPS_CEREMONY) }; });
    const allOn = m => Object.values(m).every(Boolean), allOff = m => !Object.values(m).some(Boolean);
    const rows = [];
    const row = async (name, page, qs, init, expect) => { const p = await H.open(page, qs, init); const r = await look(p); rows.push([name, r]); expect(r, name); await p.context().close(); return r; };
    // launch off: today's behaviour
    await row('off, no param', 'normal', '', {}, (r, n) => ok(r.L === null && r.key === 'doubleout_s3' && !r.s4 && allOff(r.mods) && !r.layer, n + ': Season 3 as today', r));
    await row('off, ?s4=1', 'normal', '?s4=1', {}, (r, n) => ok(r.L === null && r.key === 'doubleout_s3' && r.s4 && !r.layer, n + ': the S4 test flag as today (no launch, no save layer)', r));
    await row('off, ?s4launch=1 on a production-type build', 'normal', '?s4launch=1', {}, (r, n) => ok(r.L === null && r.key === 'doubleout_s3', n + ': ignored outside staging builds', r));
    // production
    const s4row = (r, n) => ok(r.L && r.L.on && r.L.s4 && !r.L.archive && !r.L.staging && r.L.frozen && /^doubleout_s4:guest$/.test(r.key) && r.s3 && r.s4 && allOn(r.mods) && r.layer, n + ': Season 4, its own slot, every S4 module on', r);
    await row('prod, no param', 'prod', '', {}, s4row);
    await row('prod, old tops_s4=0', 'prod', '', { tops_s4: '0' }, s4row);
    await row('prod, old tops_s4=1', 'prod', '', { tops_s4: '1' }, s4row);
    await row('prod, ?s4launch=0', 'prod', '?s4launch=0', {}, s4row);
    const pa = await H.open('prod', '?s4=0'); const ra = await look(pa); rows.push(['prod, ?s4=0', ra]);
    ok(ra.L && ra.L.archive && !ra.L.s4 && ra.key === 'tops_s3_archive_play' && !ra.s4 && allOff(ra.mods), 'prod, ?s4=0: the Season 3 archive, every S4 module off, its own slot', ra);
    await pa.goto(pa.url().replace('?s4=0', ''), { timeout: 180000 }); await pa.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await pa.waitForTimeout(600);
    const rb = await look(pa); s4row(rb, 'prod, the next normal open after ?s4=0 (not sticky)'); await pa.context().close();
    // staging
    const ps = await H.open('staging', '?s4launch=1'); const rs = await look(ps); ok(rs.L && rs.L.s4 && rs.L.staging && /^doubleout_s4:/.test(rs.key) && allOn(rs.mods), 'staging ?s4launch=1: Season 4 for testers', rs);
    await ps.goto(ps.url().replace('?s4launch=1', ''), { timeout: 180000 }); await ps.waitForFunction(() => window.TC_API, null, { timeout: 180000 }); await ps.waitForTimeout(500);
    const rs2 = await look(ps); ok(rs2.L && rs2.L.s4, 'staging: it sticks for the tester', rs2);
    await ps.goto(ps.url().split('?')[0] + '?s4launch=0', { timeout: 180000 }); await ps.waitForFunction(() => window.TC_API, null, { timeout: 180000 }); await ps.waitForTimeout(500);
    const rs3 = await look(ps); ok(rs3.L === null && rs3.key === 'doubleout_s3', 'staging ?s4launch=0: off again', rs3); await ps.context().close();
    // ceremonies: their own switch, the same everywhere
    const cer = rows.map(([n, r]) => r.cer); ok(cer.every(c => c === cer[0]), 'ceremonies (tops_s4cer) are the same in every row', rows.map(([n, r]) => [n, r.cer]));
  } catch (e) { return H.crash(e); }
  return H.done('launch off = today (no param, ?s4=1, an ignored ?s4launch); production = Season 4 on its own slot with every S4 module on, whatever old tester key; ?s4=0 = the archive with every S4 module off, never sticky; staging ?s4launch on/off; ceremonies unchanged; no row mixes rules and slots');
})();
