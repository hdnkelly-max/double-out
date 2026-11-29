// S4 living circuit in the page (tc/living.js glue, ?s4=1): a whole Kauri Arms league night (QF, SF, F) through the game's own result path
// (endLeg -> endMatch -> careerAfterMatch -> the Circuit). Each match's numbers are set before the last leg ends, so the log can be
// checked against them exactly.
//   1 one log line per match, written after the match: week, event, round, opponent, both averages, legs, result, checkout, best leg, 180s
//   2 the week moves on when the night ends -> one Back Page edition for that week; its lead is the final; the "new edition" marker is set
//   3 rivals are read from the log (TOPS_LIVING.rivals) and no Circuit state changes because of them
//   4 first night back: shown once per account (the flag is saved)
//   5 ?s4=0: the glue doesn't run (TOPS_LIVING.off, no match log)
// usage: node tests/s4-living-page.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = async s4 => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=' + s4); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_LIVING, null, { timeout: 180000 }); await p.waitForTimeout(800); return { p, errs }; };
  // one match: start it, skip the bull-up, set the numbers, end it through the game's own endLeg
  const play = (p, x) => p.evaluate(async x => { const w = ms => new Promise(r => setTimeout(r, ms)); TOPS_S3._playNow(); for (let i = 0; i < 60 && !(S && S.bull); i++) await w(100);
    if (S.bull) { S.bull = null; S.cur = 0; startTurn(); } const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2), opp = op.disp || op.name;
    Object.assign(me, { pts: x.mp, darts: x.md, hf: x.hc, bestLeg: x.bl, t180: x.t }); Object.assign(op, { pts: x.op, darts: x.od });
    if (x.won) { me.legs = need; op.legs = x.ol; S.lastLegWinner = { name: me.disp || me.name, out: x.co, darts: x.bl }; } else { op.legs = need; me.legs = x.ml; S.lastLegWinner = { name: opp, out: 40, darts: 20 }; }
    const k = career().circuit, wk = k.week, rd = k.live.rounds[k.live.round]; endLeg(); await w(300); return { opp, rd, wk, done: !!S.done, need }; }, x);
  { const { p, errs } = await page(1);
    out.c = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.name = 'Hayden'; $('login').hidden = true; V.walkOn = () => {}; newCareer(); const c = career(); c.bank = 500; c.circuit.week = 3; c.circuit.level = 0;
      c.circuit.history = [{ week: 1, id: 'pub_night', fin: 'QF', level: 0 }]; persist(); const r = TOPS_S3.book('pub_night'); return { ok: r.ok, rounds: career().circuit.live && career().circuit.live.rounds, first: TOPS_LIVING.first(), sum: TOPS_LIVING.summary() }; });
    const X = [{ won: 1, mp: 900, md: 54, op: 800, od: 51, hc: 64, bl: 15, t: 1, co: 32, ol: 1 }, { won: 1, mp: 1000, md: 57, op: 950, od: 54, hc: 81, bl: 18, t: 0, co: 40, ol: 0 }, { won: 0, mp: 700, md: 45, op: 760, od: 45, hc: 56, bl: 0, t: 0, ml: 1 }];
    out.m = []; for (const x of X) out.m.push(await play(p, x));
    out.after = await p.evaluate(() => { const k = career().circuit; return { mlog: k.mlog, week: k.week, gaz: k.gazette, gnew: k.gazetteNew, rivals: TOPS_LIVING.rivals(), hist: k.history.length, latest: TOPS_LIVING.latest() }; });
    const L = out.after.mlog || [];
    if (!out.c.ok || !out.c.rounds || out.c.rounds.join() !== 'QF,SF,F') f.push('set up: an 8-player league night ' + JSON.stringify(out.c));
    if (L.length !== 3) f.push('1 one log line per match ' + JSON.stringify(L));
    else { X.forEach((x, i) => { const l = L[i], m = out.m[i]; const ex = { wk: 3, ev: 'pub_night', rd: m.rd, opp: m.opp, ma: Math.round(x.mp / x.md * 30) / 10, oa: Math.round(x.op / x.od * 30) / 10, won: x.won, hc: x.hc, co: x.won ? x.co : 0, bl: x.bl, t180: x.t };
        Object.keys(ex).forEach(key => { if (l[key] !== ex[key]) f.push(`1 match ${i + 1} ${key}: ${JSON.stringify(l[key])} (expected ${JSON.stringify(ex[key])})`); });
        if (l.lg[0] !== (x.won ? m.need : x.ml) || l.lg[1] !== (x.won ? x.ol : m.need)) f.push(`1 match ${i + 1} legs ${l.lg}`); }); }
    if (out.after.week !== 4 || !out.after.gaz || out.after.gaz.length !== 1 || out.after.gnew !== 3 || !out.after.latest || out.after.latest.lead.src.rd !== 'F') f.push('2 the night ends -> one edition for week 3 (a singles week), lead = the final ' + JSON.stringify({ week: out.after.week, n: out.after.gaz && out.after.gaz.length, gnew: out.after.gnew, lead: out.after.latest && out.after.latest.lead }));
    if (!out.after.rivals || Object.keys(out.after.rivals).join() !== 'nemesis,banker,shadow,emerging') f.push('3 rival state read from the log ' + JSON.stringify(out.after.rivals));
    if (!out.c.first || !out.c.first.show || !out.c.sum || out.c.sum.level !== 0) f.push('4 an S3 player (history) sees the first night back; summary from the save ' + JSON.stringify(out.c));
    out.first2 = await p.evaluate(() => { TOPS_LIVING.markFirst(); return { now: TOPS_LIVING.first(), saved: JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key) || '{}').s4 }; });
    if (out.first2.now.show || !out.first2.saved || !out.first2.saved.firstNightSeen) f.push('4 shown once: the flag is in the saved save ' + JSON.stringify(out.first2));
    if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  { const { p, errs } = await page(0);
    out.off = await p.evaluate(async () => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; newCareer(); const c = career(); c.bank = 500; c.circuit.week = 2; persist(); TOPS_S3.book('pub_night');
      TOPS_S3._playNow(); for (let i = 0; i < 60 && !(S && S.bull); i++) await new Promise(r => setTimeout(r, 100)); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); } S.p[0].legs = Math.ceil(S.bestOf / 2); endLeg(); await new Promise(r => setTimeout(r, 300));
      return { off: !!TOPS_LIVING.off, mlog: career().circuit.mlog || null }; });
    if (!out.off.off || out.off.mlog) f.push('5 ?s4=0: no living circuit ' + JSON.stringify(out.off));
    if (errs.length) f.push('page errors (off) ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  await b.close();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: a league night through the real result path logs 3 matches with exact numbers, the week moves on and prints one edition led by the final, rivals read from the log, first night back once (saved), off without ?s4=1');
  console.log(JSON.stringify({ lead: out.after && out.after.latest && out.after.latest.lead.headline, log: out.after && out.after.mlog }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
