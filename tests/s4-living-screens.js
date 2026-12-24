// The living circuit screens (rb/s4living.js; Experience wip/s4/living-circuit v2) in the hub, ?s4=1. Every number on screen = TOPS_LIVING.
//  seeded save: a match log across Pub -> Club (Tama: a semi + a decider = rival in the making; Kev: 4 meetings, leads 3-1 = nemesis),
//  two Back Page editions (Career's own buildEdition / pushEdition); the Season 3 rows (as live: David, Palace, World Championship 60-9;
//  Hayden, Opens, Regional rep 18-1) and Seasons 1-2 served for tops_history / tops_players_s3 (no live database)
//   1 Circuit tab: the Back Page card (latest headline, New), Rivals and Hall of Fame rows; none during a live event
//   2 the Back Page: week, editions, headline/standfirst/stories/form/ticker = latest(); a story = its lead; earlier edition; back
//   3 Rivals: one card per rival (kind, h2h, since, last 5); empty kinds explain the rule; profile kv + last 5 (week + round) + the next sledge
//      (looking never uses it up)
//   4 Hall of Fame: David gold (World champion), filters; S3: both frames, the final standings table from the real rows, n9 never shown;
//      David's plaque: WORLD CHAMPION · SEASONS 2 & 3, the Season 3 grid (60-9 ...)
//   5 first night back: shown once (Season 3 summary on the plaque), Into Tūī Downs marks it seen; a reload doesn't show it again
//   6 walk-on: before a match reset, the loading card gets the rival line and one sledge (it rotates and is saved)
//   no page errors; no sideways scroll at 390 / 360; ?s4=0: none of it
// usage: node tests/s4-living-screens.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const fail = []; const out = {};
const S3 = [{ name: 'David Fraser', tier: 6, title: 'World Championship', best_leg: 11, matches: 69, wins: 60, avg: 78.4, best_avg: 96.2, t180: 70, hf: 156 },
  { name: 'Hayden', tier: 2, title: 'Regional rep', best_leg: 12, matches: 19, wins: 18, avg: 61.3, best_avg: 74.0, t180: 5, hf: 110 }];
const HIST = [{ who: 'David Fraser', season: 2, tier: 6, title: 'World Championship', best_leg: 12, matches: 40 }, { who: 'Leemus', season: 1, tier: 3, title: '', best_leg: 21, matches: 40 }, { who: 'Joel P', season: 2, tier: 4, title: 'DPNZ Masters', best_leg: 14, matches: 51 }];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const open = async (s4, w, ctx0) => { const ctx = ctx0 || await b.newContext({ viewport: { width: w || 390, height: 844 } }); const p = await ctx.newPage(); p._e = []; p.on('pageerror', e => p._e.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.route(/supabase\.co\/rest\/v1\/tops_history/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(HIST) }));
    await p.route(/supabase\.co\/rest\/v1\/tops_players_s3/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(S3) }));
    await p.goto('file://' + path.join(dir, 'index.html') + '?s4=' + s4, { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_LIVING && window.TOPS_RB, null, { timeout: 180000 }); await p.waitForTimeout(800); return p; };
  const seed = p => p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.name = 'Hayden'; $('login').hidden = true; newCareer(); const c = career(), k = c.circuit, L = TOPS_LIVING; k.level = 2; k.week = 6; c.bank = 900; k.bank = 900;
    k.history = [{ week: 1, id: 'pub_night', fin: 'SF', level: 0 }]; save.s4 = { firstNightSeen: true };
    let i = 0; const m = (wk, lvl, ev, rd, opp, won, lg, ma, oa, x) => L.logMatch(k, Object.assign({ mid: 's' + (i++), wk, ev, evn: ev, lvl, rd, opp, won, lg, ma, oa, fmt: 'x01', bl: won ? 18 : 0, hc: 60, co: won ? 40 : 0 }, x || {}));
    m(2, 0, 'Kauri Cup', 'QF', 'Kev Marsh', 0, [1, 3], 48, 55); m(2, 0, 'Kauri Cup', 'SF', 'Tama Rewiri', 1, [3, 2], 52, 50);
    m(3, 0, 'Kauri Cup', 'QF', 'Kev Marsh', 0, [2, 3], 51, 53); m(4, 1, 'Club Champs', 'L16', 'Kev Marsh', 1, [3, 1], 56, 49);
    m(4, 1, 'Club Champs', 'QF', 'Tama Rewiri', 0, [2, 3], 50, 51); m(5, 1, 'Club Champs', 'L16', 'Kev Marsh', 0, [0, 3], 47, 60); m(5, 1, 'Club Champs', 'QF', 'Ana', 1, [3, 0], 58, 44);
    k.rivals = L.updateRivals(null, k.mlog); [4, 5].forEach(w => L.pushEdition(k, L.buildEdition(k, w, { name: 'Hayden', prev: (k.gazette || []).slice(-1)[0], rivals: k.rivals }))); persist(); showHub('play');
    try { TOPS_TOWNVIEW.close('test'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('circuit');
    return { rivals: k.rivals, latest: L.latest(), eds: L.editions().length }; });
  const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
  const click = async (p, sel) => { await p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel); await p.waitForTimeout(350); };
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('#rbApp .s4l-pane, #rbApp .s4l-ent')].some(e => e.scrollWidth > e.clientWidth + 1));
  const shot = async (p, n) => { if (!process.env.SHOT_DIR) return; await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(process.env.SHOT_DIR, n) }); };
  const p = await open(1); const S = out.seed = await seed(p); await p.waitForTimeout(1200); await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} TOPS_RB.open('circuit'); }); await p.waitForTimeout(500);
  try {
    if (!S.rivals.nemesis || S.rivals.nemesis.oppId !== 'Kev Marsh' || !S.rivals.emerging || S.rivals.emerging.oppId !== 'Tama Rewiri' || S.eds !== 2) fail.push('seed ' + JSON.stringify(S).slice(0, 400));
    // 1 entries
    out.ent = await p.evaluate(() => { const e = document.querySelector('#rbMain .s4l-ent'); return e ? { card: e.querySelector('.s4l-card .hl') && e.querySelector('.s4l-card .hl').textContent, isNew: !!e.querySelector('.s4l-card .mast em'), rv: e.querySelector('[data-s4l="rivals"]').innerText, hof: !!e.querySelector('[data-s4l="hof"]') } : null; });
    if (!out.ent || out.ent.card !== S.latest.lead.headline || !out.ent.isNew || !/2 made from your results/.test(out.ent.rv) || !out.ent.hof) fail.push('1 entries ' + JSON.stringify(out.ent));
    await shot(p, 'liv_circuit.png');
    // 2 the Back Page
    await click(p, '#rbMain .s4l-card'); const g = out.gaz = await p.evaluate(() => { const q = s => document.querySelector('#rbApp .s4l-pane ' + s); return { sh: q('.s4l-sh').innerText, hl: q('.s4l-lead .hl').textContent, sf: q('.s4l-lead .sf').textContent, st: [...document.querySelectorAll('#rbApp .s4l-pane .st b')].map(b => b.textContent),
      form: [...document.querySelectorAll('#rbApp .s4l-pane .fm b')].map(b => b.textContent), tk: [...document.querySelectorAll('#rbApp .s4l-pane .ticker li')].length, gnew: career().circuit.gazetteNew }; });
    const E = S.latest, f1 = x => (Math.round(x * 10) / 10).toFixed(1);
    if (!/Week 5 · 2 editions/.test(g.sh) || g.hl !== E.lead.headline || g.sf !== E.lead.standfirst || g.st.join('|') !== E.stories.filter(s => s.headline !== E.lead.headline).slice(0, 2).map(s => s.headline).join('|') || g.form.join() !== E.form.map(x => f1(x.avg)).join() || !g.tk || g.gnew != null) fail.push('2 Back Page = latest() ' + JSON.stringify(g));
    await shot(p, 'liv_gazette.png');
    await click(p, '#rbApp .s4l-pane .s4l-lead'); out.story = { h: await txt(p, '#rbApp .s4l-pane .art .hl'), by: await txt(p, '#rbApp .s4l-pane .art .by'), q: await txt(p, '#rbApp .s4l-pane .pull') };
    if (out.story.h !== E.lead.headline || !/Week 5/i.test(out.story.by) || !out.story.q || !out.story.q.includes(E.lead.quote.text)) fail.push('2 story = the lead ' + JSON.stringify(out.story));
    await p.waitForTimeout(900); out.storyBg = await p.evaluate(() => getComputedStyle(document.querySelector('#rbApp .s4l-pane .photo.s4l-tall')).backgroundImage); await shot(p, 'liv_story.png');
    await click(p, '#rbApp .s4l-pane [data-s4lback]'); await click(p, '#rbApp .s4l-pane [data-s4l="gazette"][data-a="0"]'); out.earlier = await txt(p, '#rbApp .s4l-pane .s4l-sh');
    if (!/Week 4/.test(out.earlier || '')) fail.push('2 earlier edition ' + out.earlier);
    await shot(p, 'liv_gazette_earlier.png'); await click(p, '#rbApp .s4l-pane [data-s4lclose]'); await p.waitForTimeout(400); await shot(p, 'liv_circuit.png'); if (await p.evaluate(() => { const x = document.querySelector('#rbApp .s4l-pane'); return x && !x.hidden; })) fail.push('2 Back to the Circuit closes');
    // 3 rivals
    await click(p, '#rbMain [data-s4l="rivals"]'); out.rv = await p.evaluate(() => ({ cards: [...document.querySelectorAll('#rbApp .s4l-pane .s4l-rc')].map(c => c.innerText.replace(/\s+/g, ' ')), empty: [...document.querySelectorAll('#rbApp .s4l-pane .lrow')].map(c => c.innerText.replace(/\s+/g, ' ')) }));
    const N = S.rivals.nemesis, M = S.rivals.emerging;
    if (out.rv.cards.length !== 2 || !/nemesis/i.test(out.rv.cards[0]) || !out.rv.cards[0].includes(`${N.h2h.w}–${N.h2h.l}`) || !out.rv.cards[0].includes(`week ${N.since.week}`) || !/rival in the making/i.test(out.rv.cards[1]) || !/Tama Rewiri/i.test(out.rv.cards[1])) fail.push('3 rival cards ' + JSON.stringify(out.rv));
    if (out.rv.empty.length !== 2 || !out.rv.empty.some(x => /Banker Nobody yet 4\+ meetings, you win 80%\+/i.test(x))) fail.push('3 empty kinds explain the rule ' + JSON.stringify(out.rv.empty));
    await shot(p, 'liv_rivals.png');
    const before = await p.evaluate(() => JSON.stringify(career().circuit.rivals.nemesis.sledged || []));
    await click(p, '#rbApp .s4l-pane [data-s4l="profile"][data-a="nemesis"]'); out.prof = await p.evaluate(() => ({ kv: [...document.querySelectorAll('#rbApp .s4l-pane .s4l-kv b')].map(b => b.textContent), meet: [...document.querySelectorAll('#rbApp .s4l-pane .meet')].map(m => m.innerText.replace(/\s+/g, ' ')), q: (document.querySelector('#rbApp .s4l-pane .s4l-q') || {}).textContent, sledged: JSON.stringify(career().circuit.rivals.nemesis.sledged || []) }));
    if (out.prof.kv.join() !== [`${N.h2h.w}–${N.h2h.l}`, `${N.legs.w}–${N.legs.l}`, f1(N.bestAvgMe), f1(N.bestAvgThem)].join() || out.prof.meet.length !== N.last5.length || !/wk 5 · L16/.test(out.prof.meet[0]) || !out.prof.q || out.prof.sledged !== before) fail.push('3 profile ' + JSON.stringify(out.prof));
    await shot(p, 'liv_profile.png');
    await click(p, '#rbApp .s4l-pane [data-s4lback]'); await click(p, '#rbApp .s4l-pane [data-s4lback]');
    // 4 Hall of Fame
    await click(p, '#rbMain [data-s4l="hof"]'); await p.waitForTimeout(800);
    out.hof = await p.evaluate(() => ({ fr: [...document.querySelectorAll('#rbApp .s4l-pane .fr')].map(f => f.className.replace('fr ', '') + ':' + f.innerText.replace(/\s+/g, ' ')), recs: [...document.querySelectorAll('#rbApp .s4l-pane .rec')].map(r => r.innerText.replace(/\s+/g, ' ')) }));
    if (!out.hof.fr.some(x => /^gold:(DF )?DAVID World champion$/i.test(x)) || !out.hof.fr.some(x => /YOU/.test(x)) || !out.hof.recs.some(r => /Furthest at the Worlds/i.test(r))) fail.push('4 the wall ' + JSON.stringify(out.hof));
    await shot(p, 'liv_hall.png');
    await click(p, '#rbApp .s4l-pane [data-s4l="hof"][data-a="s3"]'); out.s3 = await p.evaluate(() => ({ fr: [...document.querySelectorAll('#rbApp .s4l-pane .fr')].length, two: !!document.querySelector('#rbApp .s4l-pane .frames.two'), rows: [...document.querySelectorAll('#rbApp .s4l-pane .seas tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), page: document.querySelector('#rbApp .s4l-pane').innerText }));
    if (out.s3.fr !== 2 || !out.s3.two || out.s3.rows[0] !== 'David Palace 60–9 78.4 11 70 156' || !/^Hayden Opens 18–1 61\.3 12 5 110$/.test(out.s3.rows[1] || '') || /\bn9\b|nine-dart/i.test(out.s3.page)) fail.push('4 Season 3 ' + JSON.stringify(out.s3).slice(0, 600));
    await shot(p, 'liv_hall_s3.png');
    await click(p, '#rbApp .s4l-pane .fr.gold'); out.pl = await p.evaluate(() => ({ wc: (document.querySelector('#rbApp .s4l-pane .s4l-wc') || {}).textContent, kv: [...document.querySelectorAll('#rbApp .s4l-pane .s4l-kv b')].map(b => b.textContent), rows: [...document.querySelectorAll('#rbApp .s4l-pane .seas tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')) }));
    if (out.pl.wc !== 'WORLD CHAMPION · SEASONS 2 & 3' || out.pl.kv.join() !== '60–9,78.4,96.2,11,70,156' || out.pl.rows.length !== 2 || !/^S2 Palace World Championship 12 40$/.test(out.pl.rows[0])) fail.push('4 David\'s plaque ' + JSON.stringify(out.pl));
    await shot(p, 'liv_plaque.png');
    out.wide390 = await wide(p); if (out.wide390) fail.push('390: sideways scroll');
    await click(p, '#rbApp .s4l-pane [data-s4lback]'); await click(p, '#rbApp .s4l-pane [data-s4lback]');
    // tab change closes the pane
    await click(p, '#rbMain [data-s4l="rivals"]'); await p.evaluate(() => { const t = document.querySelector('#rbBank'); t && t.click(); }); await p.waitForTimeout(500);
    if (await p.evaluate(() => { const x = document.querySelector('#rbApp .s4l-pane'); return x && !x.hidden; })) fail.push('another tab closes the pane');
    await p.evaluate(() => { const t = document.querySelector('#rbTabs [data-t="circuit"]'); t && t.click(); }); await p.waitForTimeout(400);
    // 6 walk-on: prepared on the hub while the match is booked, once per match (the sledge rotates and is saved then, never at page exit)
    out.wo = await p.evaluate(() => { const k = career().circuit, n0 = (k.rivals.nemesis.sledged || []).length; sessionStorage.removeItem('tops_s4rv');
      const a = TOPS_S4LIVING.prep('6·club·1·Kev Marsh', 'Kev Marsh'), a2 = TOPS_S4LIVING.prep('6·club·1·Kev Marsh', 'Kev Marsh'), n1 = (career().circuit.rivals.nemesis.sledged || []).length;
      const b = TOPS_S4LIVING.prep('6·club·2·Kev Marsh', 'Kev Marsh'), n2 = (career().circuit.rivals.nemesis.sledged || []).length, none = TOPS_S4LIVING.prep('6·club·3·Ana', 'Ana');
      const left = sessionStorage.getItem('tops_s4rv'); window.dispatchEvent(new Event('pagehide')); return { rv: a && a.rv, same: JSON.stringify(a) === JSON.stringify(a2), n0, n1, n2, none, left, nextKey: b && b.key }; });
    if (!out.wo.rv || out.wo.rv.kind !== 'nemesis' || out.wo.rv.w !== N.h2h.w || !out.wo.rv.sl || !out.wo.same || out.wo.n1 !== out.wo.n0 + 1 || out.wo.n2 !== out.wo.n0 + 2 || out.wo.none !== null || out.wo.left !== null) fail.push('6 walk-on rival line, once per match ' + JSON.stringify(out.wo));
    // a live event: no entries
    out.live = await p.evaluate(() => { const r = TOPS_S3.book(TOPS_CIRCUIT.calendar(career().circuit)[0].id); TOPS_RB.open('circuit'); return { ok: r && r.ok, ent: !!document.querySelector('#rbMain .s4l-ent') }; });
    if (out.live.ok && out.live.ent) fail.push('a live event: no living entries');
    // 5 first night back, once
    await p.evaluate(() => { const k = career().circuit; k.live = null; k.booked = null; k.history = [{ week: 3, id: 'pub_night', fin: 'W', level: 0 }, { week: 9, id: 'opens', fin: 'SF', level: 2 }]; career().t180 = 5; career().best = { leg: 12 }; save.s4 = {}; window.TOPS_S5OPEN = null;   /* the plain plaque (?look=0): the Season 5 opening replaces it otherwise, tests/s5-opening.js */
      save[TOPS_LAUNCH.f.sum] = { name: 'Hayden', level: 2, titles: 1, bestLeg: 12, n180: 5, events: 2, worldsFurthest: null }; persist(); TOPS_RB.open('circuit'); });
    await p.waitForTimeout(700); out.first = await p.evaluate(() => { const d = document.querySelector('.s4l-first'); return d ? { pl: d.querySelector('.plaque').innerText.replace(/\s+/g, ' '), modal: d.getAttribute('aria-modal'), focus: document.activeElement && document.activeElement.hasAttribute('data-s4lfirst') } : null; });
    if (!out.first || !/Hall of Fame · Season 4/i.test(out.first.pl) || !/12/.test(out.first.pl) || !/5 × 180/.test(out.first.pl) || out.first.modal !== 'true' || !out.first.focus) fail.push('5 first night back ' + JSON.stringify(out.first));
    await shot(p, 'liv_first.png');
    await click(p, '.s4l-first [data-s4lfirst]'); out.first2 = await p.evaluate(() => ({ gone: !document.querySelector('.s4l-first'), seen: !!(save.s4 && save.s4.firstNightSeen) }));
    await p.evaluate(() => TOPS_RB.open('circuit')); await p.waitForTimeout(600); out.first3 = await p.evaluate(() => !!document.querySelector('.s4l-first'));
    if (!out.first2.gone || !out.first2.seen || out.first3) fail.push('5 once only ' + JSON.stringify([out.first2, out.first3]));
    if (p._e.length) fail.push('page errors ' + p._e.slice(0, 3).join(' | '));
    // 360
    const p3 = await open(1, 360); await seed(p3); await p3.waitForTimeout(900); await click(p3, '#rbMain [data-s4l="hof"]'); await p3.waitForSelector('#rbApp .s4l-pane [data-s4l="hof"][data-a="s3"]', { timeout: 10000 }); await click(p3, '#rbApp .s4l-pane [data-s4l="hof"][data-a="s3"]');
    out.wide360 = await wide(p3); if (out.wide360) fail.push('360: sideways scroll'); await click(p3, '#rbApp .s4l-pane [data-s4lback]'); await click(p3, '#rbMain [data-s4l="gazette"]'); if (await wide(p3)) fail.push('360 gazette: sideways scroll');
    if (p3._e.length) fail.push('page errors 360 ' + p3._e.slice(0, 2).join(' | '));
    // off
    const p0 = await open(0); out.off = await p0.evaluate(() => { try { save.authSeen = true; $('login').hidden = true; newCareer(); showHub('play'); TOPS_RB.open('circuit'); } catch (e) {} return { ent: !!document.querySelector('.s4l-ent'), api: !!window.TOPS_S4LIVING }; });
    if (out.off.ent || out.off.api) fail.push('?s4=0: off ' + JSON.stringify(out.off));
  } catch (e) { fail.push('crashed: ' + (e.stack || e.message)); }
  console.log(JSON.stringify(out).slice(0, 2500)); await b.close();
  console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: living circuit screens = TOPS_LIVING (entries, Back Page + story + earlier, rivals + profile with the next sledge unspent, Hall of Fame gold world champion, Season 3 standings from the real rows, David\'s plaque, first night once, walk-on rival line + one saved sledge, no live-event entries, 390/360, off with ?s4=0)');
  process.exit(fail.length ? 1 : 0);
})();
