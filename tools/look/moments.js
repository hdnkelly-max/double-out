// Stills of every payoff moment, each from a made-up match so they are the same every run. Called by shots.js: group "moments" (all) or "moments <a,b,c>".
// Names: win loss event title record lv2 lv5 lv15 lvmany promo msg msgjonno packclosed packtear packpick packcard   (SMALL=1 in QS env: 360x640 as well)
module.exports = async ({ open, boot, seed, shot, safe, log, arg }) => {
  const want = arg ? arg.split(',') : null, on = n => !want || want.includes(n);
  const p = await open(390, 844, 2, true); await boot(p); await seed(p); await boot(p);
  await p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }).catch(() => log.push('rig not ready'));
  await p.addStyleTag({ content: '#loading,#cardFog,#pullArea,.s4sp-note,.ach-toasts,.s4tt,#s4offline,.s4of,#s3Toast,.s4pk{display:none!important}' });
  await p.evaluate(() => { $('login').hidden = true; TOPS_RB.open('home'); });
  // the player's own model first, so no still catches an empty stage
  for (let i = 0; i < 60; i++) { if (await p.evaluate(() => { try { const r = V.homeShot(save.look, save.name, 3, 'win'); return !!(r && r.url); } catch (e) { return false; } })) break; await p.waitForTimeout(1000); if (i === 59) log.push('no player picture'); }
  const freeze = (ms, sel) => p.evaluate(([ms, sel]) => { document.getAnimations().forEach(a => { const e = a.effect && a.effect.target; if (e && e.closest && e.closest(sel)) { try { a.currentTime = ms; a.pause(); } catch (x) {} } }); }, [ms, sel]);
  const clean = () => p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s4Lvl,#s3Sheet,#s4cBank,.s4c-layer,.s4hh-sh,#s4deb').forEach(e => e.remove()); document.documentElement.classList.remove('bs-hold', 'mo-hold', 's4cash'); const a = document.getElementById('rbApp'); a.classList.remove('rb-resmode'); const m = $('msg'); if (m) m.hidden = true; const r = $('result'); if (r) r.hidden = true; S = null; try { delete TC_API.st().welPend; } catch (e) {} TOPS_RB.open('home'); });
  // a finished Circuit match. o: { id, level, round, won, legs, fin, prize, pts, me, op, name, xp }
  const res = o => p.evaluate(o => { const c = career(), k = c.circuit; k.level = o.level; c.tier = o.level; k.live = null; if (TOPS_S4CASH._reset) TOPS_S4CASH._reset();
    const mk = (legs, nm, x) => Object.assign({ name: nm, disp: nm, legs, pts: 1764, darts: 66, coAtt: 7, coHit: 3, hf: 84, t180: 1, bestVisit: 180, bestLeg: 17, look: save.look }, x || {});
    try { beginMatch(); } catch (e) {} document.querySelectorAll('.s4c-layer,#s4Intro,#s4intro,#intro').forEach(e => e.classList.remove('show'));
    S = { practice: false, done: true, won: !!o.won, p: [mk(o.legs[0], 'Hayden', o.me), mk(o.legs[1], o.name, Object.assign({ pts: 1533, darts: 63, t180: 0 }, o.op))], earned: o.prize || 0, tier: TIERS[o.level], s3: { id: o.id, round: o.round, level: o.level }, s3res: o.fin ? { done: true, fin: o.fin, finName: o.fin === 'W' ? 'Winner' : 'Quarter-final', prize: o.prize, pts: o.pts } : { next: true } };
    if (o.fin) { c.bank += o.prize || 0; k.pts = Object.assign({}, k.pts, { [TOPS_CIRCUIT.LEVELS[o.level].id]: 62 }); } else { const e = TOPS_CIRCUIT.eventOf(o.id), rs = TOPS_CIRCUIT.roundsFor(e.size), i = rs.indexOf(o.round); k.live = { id: o.id, week: k.week, rounds: rs, round: i + 1, results: rs.slice(0, i + 1).map(() => ({ won: true })), paid: 0 }; }
    const v = C3.V3(); v.xp = Math.max(0, Math.round(C3.lvNeed(v.lv) * .35)); try { v.xp += o.xp || 0; } catch (e) {}
    if (TOPS_S4LVUP) TOPS_S4LVUP.M.start = null; try { TOPS_S4BEST.M.b0 = o.best || null; } catch (e) {}
    showScreen(null); TOPS_RB_S3RESULT(); return { on: document.getElementById('rbApp').className, live: !!k.live }; }, o);
  const settle = async () => { await p.waitForFunction(() => document.querySelector('#rbApp .mo-in') && !TOPS_S4CASH.active(), null, { timeout: 15000 }).catch(() => log.push('result never settled')); await p.waitForTimeout(1800); };
  const R = {
    win: { id: 'dpnz_wlg', level: 3, round: 'QF', won: 1, legs: [4, 2], name: 'Pita Lelei', xp: 118 },
    loss: { id: 'dpnz_wlg', level: 3, round: 'QF', won: 0, legs: [2, 4], name: 'Pita Lelei', fin: 'QF', prize: 300, pts: 60, xp: 52, me: { pts: 1410, darts: 72, coHit: 2, coAtt: 11, hf: 0, t180: 0, bestVisit: 125 }, op: { pts: 1764, darts: 69 } },
    event: { id: 'kauri_cup', level: 0, round: 'F', won: 1, legs: [2, 1], name: 'Big Mal', fin: 'W', prize: 600, pts: 150, xp: 90 },
    title: { id: 'worlds', level: 6, round: 'F', won: 1, legs: [7, 4], name: 'Luke Littler', fin: 'W', prize: 1000000, pts: 0, xp: 700, me: { pts: 3006, darts: 87, hf: 121, t180: 9, coAtt: 14, coHit: 7 } },
    record: { id: 'club_night', level: 1, round: 'SF', won: 1, legs: [2, 0], name: 'Tama Rewiri', xp: 60, best: { avg: 61.2, leg: 21, hf: 64, visit: 140 }, me: { bestLeg: 15, hf: 96, pts: 1002, darts: 36 } }
  };
  for (const n of Object.keys(R)) if (on(n)) await safe(n, async () => { const o = await res(R[n]); console.log(n, JSON.stringify(o)); await p.waitForTimeout(n === 'title' || n === 'event' ? 1700 : 700); await shot(p, 'm_' + n + '_open'); await settle(); await shot(p, 'm_' + n);
    await p.evaluate(() => { const s = document.querySelector('#rbApp .rb-scr'); s && (s.scrollTop = 9999); }); await p.waitForTimeout(500); if (n === 'win' || n === 'event') await shot(p, 'm_' + n + '_end'); await clean(); await p.waitForTimeout(500); });
  // levels: the game's own gainLevels pays them, so the tiles are what a player really gets
  const lv = async (n, from, to, tier) => { if (!on(n)) return; await safe(n, async () => {
    await p.evaluate(([from, to, tier]) => { career().circuit.level = tier; career().tier = tier; const v = C3.V3(); v.lv = from; v.xp = 0; v.unl = (v.unl || []).filter(u => u.lv <= from); career().lvrew = from; try { const t = TC_API.st(); Object.keys(t.paid || {}).forEach(k => /^lvl:/.test(k) && delete t.paid[k]); } catch (e) {} let x = 0; for (let L = from; L < to; L++) x += C3.lvNeed(L); C3.gainLevels(v, x + 20, true); TOPS_S4LVUP.show({ lv: from, xp: C3.lvNeed(from) * .6, need: C3.lvNeed(from) }, v); }, [from, to, tier]);
    await p.waitForFunction(() => { const e = document.getElementById('s4Lvl'); return e && e.classList.contains('slam'); }, null, { timeout: 9000 }); await p.waitForTimeout(650); await shot(p, `m_${n}_slam`);
    await p.waitForFunction(() => document.getElementById('s4Lvl').classList.contains('chase'), null, { timeout: 9000 }); await p.waitForTimeout(700); await shot(p, `m_${n}_boxes`); await p.click('#s4Lvl .lv-go'); await p.waitForTimeout(2200); await shot(p, `m_${n}`); await p.click('#s4Lvl .lv-go').catch(() => {}); await p.waitForTimeout(500); await clean(); }); };
  await lv('lv2', 1, 2, 0); await lv('lv5', 4, 5, 0); await lv('lv15', 14, 15, 2); await lv('lvmany', 18, 22, 3);
  if (on('promo')) for (const to of [1, 6]) await safe('promo', async () => { await p.evaluate(to => { const c = career().circuit; c.level = to; career().tier = to; localStorage.setItem('tops_s3_seen', JSON.stringify({ h: (c.history || []).length, lv: to - 1, r: -1, id: '', g: 0 })); TOPS_RB.open('circuit'); }, to); await p.waitForSelector('#s3Sheet.s5promo', { timeout: 9000 }); await p.waitForFunction(() => document.querySelector('#s3Sheet.s4pm-end'), null, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(900); await shot(p, 'm_promo' + to); await clean(); });
  const say = (n, m) => on(n) && safe(n, async () => { await p.evaluate(m => { career().circuit.level = 0; career().tier = 0; showMsg(m, () => {}); }, m); await p.waitForTimeout(6500); await shot(p, 'm_' + n); await clean(); });
  await say('msg', { from: 'Deano Marsh', lines: ['Enjoy the view. It’s temporary.'], replies: [['We’ll see', 'ok']] });
  await say('msgjonno', { from: 'Jonno', lines: ['Heads up. You’ve drawn Deano Marsh Thursday.', 'Pub’s best player and he knows it. Mouth never stops.', 'Don’t bite. Just throw.'], replies: [['Not worried', 'ok'], ['How do I beat him?', 'time']] });
  if (['packclosed', 'packtear', 'packpick', 'packcard'].some(on)) await safe('pack', async () => { await p.evaluate(() => { const t = TC_API.st(); t.picks = []; for (let i = 0; i < 3; i++) TC_API.award('look' + i + Date.now(), 'level', 'Level 15'); career().circuit.level = 2; TC_API.openPack(TC_API.openPicks(), null); });
    await p.waitForSelector('.s4rip .mo-pk', { timeout: 9000 }); await p.waitForTimeout(1200); await freeze(1500, '.s4rip'); await shot(p, 'm_pack_closed'); await p.evaluate(() => document.getAnimations().forEach(a => a.play()));
    await p.evaluate(() => document.querySelector('.s4rip').click()); await p.waitForTimeout(60); await freeze(560, '.s4rip'); await shot(p, 'm_pack_tear'); await p.waitForTimeout(1800); await shot(p, 'm_pack_pick');
    await p.evaluate(() => document.querySelectorAll('.tcpk__row .tc')[1].click()); await p.waitForTimeout(4500); await shot(p, 'm_pack_card'); await clean(); });
};
