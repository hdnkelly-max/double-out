// S4 M9 win-moment events + debrief data (no UI). usage: node tests/s4-events.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_DEBRIEF && typeof barrel === 'function', null, { timeout: 180000 }); await p.waitForTimeout(800);
  const none = await p.evaluate(() => JSON.stringify(TOPS_DEBRIEF.data())); if (JSON.parse(none).ok) f.push('data() before any match should be ok:false');
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; newCareer(); career().bank = 500; persist();
    const id = TOPS_S3.view().calendar.map(e => e.id).find(x => /^pub_/.test(x) && !/killer|cricket/.test(x)); TOPS_S3.book(id); TOPS_S3._playNow(); });
  await p.waitForFunction(() => S && S.bull, null, { timeout: 30000 }).catch(() => {});
  await p.evaluate(() => { if (S && S.bull) { S.bull = null; S.cur = 0; S.legStarter = 0; startTurn(); } const it = document.getElementById('intro'); if (it) it.classList.remove('show'); });
  await p.waitForTimeout(3000);
  // throw a scripted visit through the real land(): T20 aim, then a double aim
  const r = await p.evaluate(async () => { const out = {}; const w = ms => new Promise(r => setTimeout(r, ms));
    const aimAt = l => { const t = targetPoint(l); S.aim = { x: t.x, y: t.y }; S.aimLabel = l; S.aimWasDbl = scoreAt(t.x, t.y).dbl; return t; };
    S.cur = 0; S.dart = 1; const t = aimAt('T20'); S.lastTiming = 'Late'; S.relMs = 20; land(t.x + 3, t.y - 2); await w(60);
    const t2 = aimAt('T20'); S.lastTiming = 'Perfect'; S.relMs = 0; S.dart = Math.min(3, S.dart); land(t2.x + 30, t2.y + 5); await w(60);
    out.n = (S.dbf || []).length; out.d = TOPS_DEBRIEF.data(); out.mut = (() => { const a = TOPS_DEBRIEF.data(); a.darts.length = 0; a.summary.doubles.att = 99; return TOPS_DEBRIEF.data().darts.length; })(); return out; });
  if (r.n < 2) f.push('recorder: expected 2 darts got ' + r.n);
  const d = r.d; if (!d.ok) f.push('data not ok'); else {
    if (d.darts.length !== r.n) f.push('darts count ' + d.darts.length);
    const a = d.darts[0]; for (const k of ['i', 'leg', 'dart', 'aim', 'ax', 'ay', 'x', 'y', 'errMm', 'hit', 'score', 'before', 'bust', 'dblTry', 'dblHit', 'relMs', 'timing', 'nerves']) if (!(k in a)) f.push('dart missing ' + k);
    if (a.aim !== 'T20') f.push('aim label ' + a.aim); if (a.errMm < 3 || a.errMm > 4.1) f.push('errMm ' + a.errMm); if (a.timing !== 'Late') f.push('timing carried');
    if (d.summary.timing.late !== 1 || d.summary.timing.perfect !== 1) f.push('timing tally ' + JSON.stringify(d.summary.timing));
    for (const k of ['worstDouble', 'bestDouble', 'biasWord', 'lateShare', 'earlyShare', 'avgErrMm', 'doublePct', 'treblePct', 'nervesAvg']) if (!(k in d.insightInputs)) f.push('insight missing ' + k);
    if (d.summary.trebles.att !== 2) f.push('treble attempts ' + d.summary.trebles.att);
    if (r.mut !== d.darts.length) f.push('data() is not a copy');
  }
  // events: level up and trophy
  const ev = await p.evaluate(async () => { const got = []; ['tops-levelup', 'tops-trophy', 'tops-milestone'].forEach(n => addEventListener(n, e => got.push([n, e.detail])));
    try { TOPS_LVREW.apply({ lv: 5, k: 'title', n: 'x', parts: [] }, { noCash: true }); TOPS_LVREW.apply({ lv: 6, k: 'cash', v: 0, n: 'Level up', parts: [] }, { noCash: true }); } catch (e) { got.push(['err', String(e)]); } await new Promise(r => setTimeout(r, 150)); try { TOPS_LVREW.apply({ lv: 7, k: 'title', n: 'x', parts: [] }, { noCash: true }); } catch (e) {} await new Promise(r => setTimeout(r, 150)); try { TOPS_LVREW.apply({ lv: 8, k: 'title', n: 'x', parts: [] }, { noCash: true }); } catch (e) {} await new Promise(r => setTimeout(r, 600));
    const C = TOPS_CIRCUIT, e0 = C.LEVELS ? 0 : 0; const id = TOPS_S3.view().calendar[0].id; S.s3 = { id, round: 0, level: 0 };
    career().circuit = career().circuit || {}; (career().circuit.history = career().circuit.history || []).push({ fin: 'W' });
    window.dispatchEvent(new CustomEvent('tops:s3', { detail: { done: true, fin: 'W', prize: 120, up: { to: 1, n: 'Club', msg: 'Up', grant: 0 } } }));
    window.dispatchEvent(new CustomEvent('tops:s3', { detail: { done: true, fin: 'W', prize: 120, up: { to: 1, n: 'Club' } } }));
    return { got, recent: TOPS_EVENTS.recent().map(x => x.name), seq: TOPS_EVENTS.recent().map(x => x.detail.seq) }; });
  const names = ev.got.map(x => x[0]); if (!names.includes('tops-levelup')) f.push('no levelup ' + JSON.stringify(ev.got.filter(x => x[0] === 'err')));
  if (ev.got.filter(x => x[0] === 'tops-levelup').length !== 1) f.push('a burst of level-ups (5-6, 7, 8 across 300 ms) must be one event, got ' + ev.got.filter(x => x[0] === 'tops-levelup').length);
  const lu = ev.got.find(x => x[0] === 'tops-levelup'); if (lu && !(lu[1].from === 4 && lu[1].to === 8 && lu[1].levels.join() === '5,6,7,8' && lu[1].milestone === true && lu[1].milestoneLevels.includes(5))) f.push('levelup detail ' + JSON.stringify(lu[1]));
  if (!names.includes('tops-trophy')) f.push('no trophy'); const tr = ev.got.find(x => x[0] === 'tops-trophy'); if (tr && !(tr[1].fin === 'W' && tr[1].first === true && tr[1].prize === 120)) f.push('trophy detail ' + JSON.stringify(tr[1]));
  const kinds = ev.got.filter(x => x[0] === 'tops-milestone').map(x => x[1].kind); for (const k of ['level', 'first-title', 'promotion']) if (!kinds.includes(k)) f.push('milestone ' + k + ' missing ' + kinds);
  if (ev.got.filter(x => x[0] === 'tops-trophy').length !== 1) f.push('duplicate trophy on repeated result');
  if (ev.seq.some((s, i) => i && s <= ev.seq[i - 1])) f.push('seq not rising');
  // ---- full match: a real endMatch that crosses a level fires tops-levelup exactly once; AI darts, partner darts and bull-off darts are not recorded ----
  const fm = await p.evaluate(async () => { const o = {}; const got = []; addEventListener('tops-levelup', e => got.push(e.detail)); const w = ms => new Promise(r => setTimeout(r, ms));
    const aimAt = l => { const t = targetPoint(l); S.aim = { x: t.x, y: t.y }; S.aimLabel = l; S.aimWasDbl = scoreAt(t.x, t.y).dbl; return t; };
    const n0 = (S.dbf || []).length; S.cur = 1; if (S.p[1]) S.p[1].ai = true; const a = aimAt('T20'); try { land(a.x, a.y); } catch (e) {} o.aiAdded = (S.dbf || []).length - n0;
    S.cur = 0; S.mateTurn = true; const b = aimAt('T20'); try { land(b.x, b.y); } catch (e) {} S.mateTurn = false; o.mateAdded = (S.dbf || []).length - n0 - o.aiAdded;
    const keep = S.bull; S.bull = { me: null, op: null }; const c = aimAt('BULL'); try { land(c.x, c.y); } catch (e) {} S.bull = keep; o.bullAdded = (S.dbf || []).length - n0 - o.aiAdded - o.mateAdded;
    S.cur = 0; const v = C3.V3(); v.lv = 9; v.xp = C3.lvNeed(9) - 1; got.length = 0; S.p[0].legs = Math.ceil(S.bestOf / 2); S.p[1].legs = 0; S.done = false; endMatch(); await w(900);
    o.lv = v.lv; o.ups = got.length; o.detail = got[0] || null; endMatch.__x = 1; o.last = TOPS_DEBRIEF.data(); return o; });
  if (fm.aiAdded || fm.mateAdded || fm.bullAdded) f.push('recorder took non-human darts ' + JSON.stringify([fm.aiAdded, fm.mateAdded, fm.bullAdded]));
  if (fm.lv < 10) f.push('match did not cross a level (lv ' + fm.lv + ')'); else if (fm.ups !== 1) f.push('level-up events for one match: ' + fm.ups); else if (!(fm.detail.from === 9 && fm.detail.levels[0] === 10 && fm.detail.milestone === true)) f.push('real level-up detail ' + JSON.stringify(fm.detail));
  if (!fm.last.ok || !fm.last.final) f.push('debrief after endMatch should be final');
  // ---- P2s: two milestones in one jump; online/multiplayer excluded; the returned debrief is a copy that cannot corrupt the recorder ----
  const p2 = await p.evaluate(async () => { const o = {}; const w = ms => new Promise(r => setTimeout(r, ms)); const got = []; addEventListener('tops-milestone', e => got.push(e.detail));
    for (const l of [9, 10, 11]) TOPS_LVREW.apply({ lv: l, k: 'title', n: 'x', parts: [] }, { noCash: true }); await w(600); o.lvMiles = got.filter(g => g.kind === 'level').map(g => g.level);
    const aimAt = l => { const t = targetPoint(l); S.aim = { x: t.x, y: t.y }; S.aimLabel = l; S.aimWasDbl = false; return t; };
    const n0 = (S.dbf || []).length; const t = aimAt('T20'); S.cur = 0; S.online = true; try { land(t.x, t.y); } catch (e) {} S.online = false; S.mp = {}; try { land(t.x, t.y); } catch (e) {} delete S.mp; o.excl = (S.dbf || []).length - n0;
    const d1 = TOPS_DEBRIEF.data(); const n = d1.darts.length; d1.darts.forEach(x => { x.x = 9999; x.hit = 'ZZ'; }); d1.summary.doubles.att = 77; d1.insightInputs.worstDouble = 'x'; const d2 = TOPS_DEBRIEF.data(); o.copyOk = d2.darts.length === n && d2.darts.every(x => x.x !== 9999 && x.hit !== 'ZZ') && d2.summary.doubles.att !== 77 && d2.insightInputs.worstDouble !== 'x'; return o; });
  if (p2.lvMiles.join() !== '10') f.push('level milestones for 9..11 should be [10] ' + p2.lvMiles);
  if (p2.excl) f.push('online / multiplayer darts were recorded ' + p2.excl); if (!p2.copyOk) f.push('mutating the returned debrief changed the next read');
  { const two = await p.evaluate(async () => { const got = []; addEventListener('tops-milestone', e => got.push(e.detail)); for (const l of [4, 5, 6, 9, 10, 11]) TOPS_LVREW.apply({ lv: l, k: 'title', n: 'x', parts: [] }, { noCash: true }); await new Promise(r => setTimeout(r, 600)); return got.filter(g => g.kind === 'level').map(g => g.level); });
    if (two.join() !== '5,10') f.push('a jump over two milestones should list 5 and 10 ' + two); }
  // ---- ChatGPT P2: late XP is a new event by contract; a flush at match start delivers once, cancels the timer, and nothing fires a second time ----
  const lt = await p.evaluate(async () => { const got = []; addEventListener('tops-levelup', e => got.push(e.detail)); const w = ms => new Promise(r => setTimeout(r, ms)); const q = TOPS_EVENTS.levelQuietMs;
    TOPS_LVREW.apply({ lv: 20, k: 'title', n: 'x', parts: [] }, { noCash: true }); await w(q + 250); TOPS_LVREW.apply({ lv: 21, k: 'title', n: 'x', parts: [] }, { noCash: true }); await w(q + 250); const late = got.length;
    got.length = 0; TOPS_LVREW.apply({ lv: 30, k: 'title', n: 'x', parts: [] }, { noCash: true }); const bm = window.beginMatch; try { bm({ practice: true }); } catch (e) {} await w(q + 400); return { q, late, flushed: got.length, flag: got[0] && got[0].flushed, levels: got[0] && got[0].levels }; });
  if (lt.q !== 350) f.push('levelQuietMs contract ' + lt.q); if (lt.late !== 2) f.push('XP after the quiet gap should be its own event ' + lt.late); if (lt.flushed !== 1 || lt.flag !== true || String(lt.levels) !== '30') f.push('flush at match start: once, flagged ' + JSON.stringify(lt));
  // flag off: nothing fires
  if (errs.length) f.push('page errors: ' + errs.slice(0, 3).join(' | '));
  // ---- retainer-paid (Quality, 10 Dec): the debrief line needs the event in recent()/last(), not only on window; one window dispatch, no double ----
  { const src = require('fs').readFileSync(path.join(dir, 'tc/s3.js'), 'utf8'); if (!/TOPS_EVENTS\._emit\('tops-retainer-paid'/.test(src)) f.push('tc/s3.js must route tops-retainer-paid through TOPS_EVENTS._emit');
    const rp = await p.evaluate(() => { const got = []; addEventListener('tops-retainer-paid', e => got.push(e.detail)); const d = { amount: 40, sponsor: 'x', week: 3, level: 2, total: 40 }; TOPS_EVENTS._emit('tops-retainer-paid', d);
      const last = TOPS_EVENTS.last('tops-retainer-paid'); const rec = TOPS_EVENTS.recent(5).filter(x => x.name === 'tops-retainer-paid'); return { win: got.length, amount: got[0] && got[0].amount, last, rec: rec.length, seq: got[0] && got[0].seq }; });
    if (rp.win !== 1) f.push('retainer-paid window dispatches: ' + rp.win); if (!rp.last || rp.last.amount !== 40) f.push('retainer-paid missing from last() ' + JSON.stringify(rp.last)); if (rp.rec < 1) f.push('retainer-paid missing from recent()'); if (!(rp.seq > 0)) f.push('retainer-paid has no seq'); }
  console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-events (recorder, summary, copy, levelup, trophy, milestones, seq)'); await b.close(); process.exit(f.length ? 1 : 0);
})();
