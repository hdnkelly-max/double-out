// Stills for the surfaces nobody else owns (branch look-rest). Called from shots.js as "rest <part>", parts:
//   new    first run: choose your player, Jonno, first match, the lesson
//   wear   wardrobe: Edit look tabs, shirts, walk-on
//   pop    everything that pops up over the home: house moment, keep safe, move offer, money match, exhibition, promotion, new look, welcome
//   deal   sponsor offers, contract, signed, parcel, bets
//   circ   rivals, a rival, the paper, a story, hall of fame, a plaque, partner picker, practice, calendar
//   sys    offline, update, on hold, conflict, restore, confirm, name, resume, timing, credits, no 3D, loader
//   run    The Run: opening, draft, route, hub, over
//   share  the app icon, the link picture, the offline page
// Each still has a name; a missing control is logged, never fatal. 360x740 and 1280x800 with "rest <part> 360" or "rest <part> 1280".
const fs = require('fs'), path = require('path');
module.exports = async ({ arg, args, open, boot, shot, safe, log, out, url, root }) => {
  const part = args[0] || 'pop', W = +args[1] || 390, H = W === 360 ? 740 : W > 900 ? 800 : 844, mob = W < 900, pre = part + (W === 390 ? '' : W) + '_';
  const audit = [];
  const check = async (p, n) => { const r = await p.evaluate(() => { const o = [], W = innerWidth, seen = new Set(), vis = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility !== 'hidden' && +c.opacity > .05 && r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight; };
      const cl = e => e.tagName + '#' + e.id + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).split(' ').slice(0, 2).join('.') + ' "' + (e.textContent || '').trim().slice(0, 24) + '"';
      const top = e => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(Math.max(1, Math.min(W - 2, r.left + r.width / 2)), Math.max(1, Math.min(innerHeight - 2, r.top + r.height / 2))); return h && (e.contains(h) || h.contains(e)); };
      if (document.documentElement.scrollWidth > W + 1) o.push('PAGE SCROLLS SIDEWAYS ' + document.documentElement.scrollWidth);
      for (const e of document.querySelectorAll('body *')) { if (!vis(e) || !top(e)) continue; const c = getComputedStyle(e); const own = [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim());
        if (own) { const f = parseFloat(c.fontSize), fam = c.fontFamily.split(',')[0].replace(/["']/g, ''); let k = f > 0 && f < 12 ? 'SMALL ' + f + ' ' + cl(e) : ''; if (!/^(Barlow|Bebas Neue)$/.test(fam)) k = 'FONT ' + fam + ' ' + cl(e); if (/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test([...e.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent).join(''))) k = 'EMOJI ' + cl(e); if (/\u2014/.test(e.textContent)) k = 'EMDASH ' + cl(e); if (k && !seen.has(k)) { seen.add(k); o.push(k); } }
        const bg = c.backgroundImage; if (/url\(/.test(bg) && !/data:|blob:/.test(bg)) { const k = 'ART ' + bg.replace(/.*url\("?https?:\/\/[^/]+\/([^"?)]*).*/, '$1'); if (!/^ART s4\/look\//.test(k) && !seen.has(k)) { seen.add(k); o.push(k); } }
        if (e.tagName === 'IMG' && e.currentSrc && !/^(data|blob):/.test(e.currentSrc)) { const k = (e.naturalWidth ? 'ART ' : 'BROKEN ') + e.currentSrc.replace(/^https?:\/\/[^/]+\//, '').split('?')[0]; if (!/^ART s4\/look\//.test(k) && !seen.has(k)) { seen.add(k); o.push(k); } } }
      for (const e of document.querySelectorAll('button,[role=button],a[href],input')) { if (!vis(e) || !top(e)) continue; const r = e.getBoundingClientRect(); if (r.height < 43 || r.width < 43) { const k = 'TAP ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + cl(e); if (!seen.has(k)) { seen.add(k); o.push(k); } } }
      return o.slice(0, 40); }).catch(e => ['audit failed ' + e.message]); audit.push('== ' + n + '\n' + r.join('\n')); };
  if (part === 'tests') { /* this branch's own browser tests, their words kept as a file: "rest tests look-creator s3-creator look-sw" */
    for (const t of args.slice(1)) { const r = require('child_process').spawnSync('node', [path.join(root, 'tests', t + '.js'), root], { cwd: root, encoding: 'utf8', timeout: 540000 }); fs.writeFileSync(path.join(out, `test_${t}.txt`), `exit ${r.status}\n${r.stdout || ''}\n${String(r.stderr || '').slice(-3000)}`); log.push(`${t}: exit ${r.status}`); } return; }
  const p = await open(W, H, mob ? 2 : 1, mob);
  const cap = async (n, keep) => { if (!keep) await p.evaluate(() => document.querySelectorAll('#s4Hm,.s4sp-note').forEach(e => e.remove())); await shot(p, pre + n); await safe('audit ' + n, () => check(p, n)); };
  const step = (n, f, wait, keep) => safe(n, async () => { const r = await f(); if (r === false) { log.push(pre + n + ': no control'); return; } await p.waitForTimeout(wait || 1500); await cap(n, keep); });
  const ev = (f, a) => p.evaluate(f, a);
  const click = (sel, n) => ev(([s, n]) => { const e = [...document.querySelectorAll(s)].filter(x => x.getClientRects().length)[n || 0]; if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, [sel, n]);
  const clear = () => ev(() => { document.getElementById('login').hidden = true; try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s4Hm,.s4hh-sh,#s4Keep,#s4mm,#s3V3New,.s4l-first,#s3Sheet,#carSheet,#verGate,#vgPill,#nameGate,#sgResume,#sgNote,#calib,#s4Maint,.s4pk,#s4spSheet,#s4spParcel,#s4spReveal,.lk-sheet').forEach(e => e.remove()); });
  const rig = () => p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 200000 }).catch(() => log.push('rig not ready'));
  const seed = o => ev(o => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; save.v3NewLook = 1; save.name = 'Hayden'; if (!save.career || o.fresh) newCareer(); const c = career(), k = c.circuit; c.stage = 'circuit'; const lv = o.level == null ? 3 : o.level; c.tier = lv; c.bank = 5600;
    if (k) { k.level = lv; k.week = o.week || 15; k.bank = 5600; k.pts = k.pts || {}; k.pts.dpnz = 220; if (o.hist) { const mk = (wk, ev, rd, opp, ma, oa, won, lg, hc, t) => ({ wk, ev, evn: 'DPNZ Tour · ' + ({ 9: 'Auckland', 10: 'Wellington', 11: 'Auckland', 12: 'Wellington', 13: 'Rotorua', 14: 'Hamilton' })[wk], lvl: 3, rd, opp, ma, oa, won, lg, hc, co: won ? 40 : 0, bl: won ? 17 : 0, t180: t || 0 }); const evs = Object.keys(k).length && window.TOPS_CIRCUIT ? TOPS_CIRCUIT.calendar(k).map(e => e.id) : ['dpnz_akl'];
        k.mlog = [mk(9, evs[0], 'QF', 'Cody Harris', 58.2, 61.1, 0, [2, 4], 54), mk(9, evs[0], 'F', 'Tama Brown', 61.4, 60.2, 1, [4, 3], 81), mk(10, evs[1] || evs[0], 'SF', 'Cody Harris', 55.9, 63.8, 0, [1, 4], 40), mk(11, evs[0], 'QF', 'Pita Lelei', 64.3, 52.9, 1, [4, 1], 96, 1), mk(11, evs[0], 'SF', 'Cody Harris', 60.1, 62.4, 0, [3, 4], 62), mk(12, evs[1] || evs[0], 'QF', 'Pita Lelei', 62.8, 54.4, 1, [4, 2], 76), mk(12, evs[1] || evs[0], 'F', 'Tama Brown', 59.4, 62.8, 0, [3, 4], 56), mk(13, evs[0], 'QF', 'Pita Lelei', 66.1, 57.2, 1, [4, 0], 88, 1), mk(14, evs[0], 'QF', 'Pita Lelei', 61.7, 55.1, 1, [4, 2], 72), mk(14, evs[0], 'SF', 'Mel Kingi', 63.9, 59.9, 1, [4, 2], 101, 1), mk(14, evs[0], 'F', 'Cody Harris', 62.2, 60.7, 0, [3, 4], 64)];
        k.history = [[11, 'SF', 640, 40], [12, 'F', 1120, 70], [13, 'QF', 320, 20], [14, 'F', 1120, 70]].map(([week, fin, prize, pts], i) => ({ week, id: evs[i % evs.length], n: 'DPNZ Tour · ' + ['Auckland', 'Wellington', 'Rotorua', 'Hamilton'][i], fin, prize, pts, level: 3 })); } }
    c.tierAvgs = [56, 58, 61, 60, 63, 64, 62]; save.s4 = Object.assign({}, save.s4, { firstNightSeen: true }); persist(); }, o || {});
  const hub = async () => { await ev(() => { document.getElementById('login').hidden = true; showHub('play'); }); await p.waitForTimeout(4500); await clear(); await ev(() => document.querySelectorAll('.s4hh-sh [data-x]').forEach(e => e.click())); await p.waitForTimeout(500); };
  const tab = t => ev(t => { const e = document.querySelector('#rbTabs [data-t="' + t + '"]'); if (e) e.click(); }, t);

  if (part === 'new') {
    await boot(p); await rig(); await ev(() => { save.authSeen = true; try { persist(); } catch (e) {} document.getElementById('login').hidden = true; showTitle(); }); await p.waitForTimeout(1500);
    await step('01_choose', () => ev(() => { showCreator(); }), 9000);
    await step('02_choose_b', () => click('#s4c2 [data-k="taroha"],#lkcRow [data-k="taroha"]'), 9000); await step('03_choose_c', () => click('#s4c2 [data-k="ttane"],#lkcRow [data-k="ttane"]'), 9000);
    await step('04_named', () => ev(() => { const i = document.getElementById('cName'); i.value = 'Tāne'; i.dispatchEvent(new Event('input', { bubbles: true })); }), 1500);
    await step('05_home', () => click('#btnCreate'), 9000); await step('06_phone', () => click('.s4hh-phone,[data-hh="phone"]'), 2500);
    await step('07_jonno', () => ev(() => { document.querySelectorAll('.s4hh-sh').forEach(e => e.remove()); showMsg({ from: 'Jonno', lines: ['Thursday. Kauri Arms. We’re one short.', 'Bring your own darts. First round’s on you.'], replies: [['I’m in', 'y'], ['What’s the format?', 'f']] }, () => {}); }), 3500);
    await step('08_lesson', () => ev(() => { document.getElementById('msg').hidden = true; lessonStart(); }), 9000);
    await step('09_lesson_done', () => ev(() => { LES.n = 6; LES.pts = 180; lessonFinish(); }), 1200);
  } else {
    await boot(p); await seed({ hist: 1, level: args[2] ? +args[2] : 3 }); await boot(p); await rig(); await seed({ hist: 1 });
  }
  if (part === 'wear') {
    await hub(); await step('01_edit', () => ev(() => { TOPS_RB.close(); showCreator(true); }), 9000);
    for (const s of ['darts', 'game', 'walk']) await step('02_' + s, () => click('#cxSteps [data-s="' + s + '"]'), 2500);
    await ev(() => { const b = document.getElementById('btnCreatorBack'); if (b) b.click(); }); await p.waitForTimeout(800); await hub();
    await ev(() => { const t = TC_API.st(), K = Object.keys(TC_API.D.COS); K.forEach((k, i) => { if (/^wear_/.test(k) || i % 3 === 0) t.unl[k] = { at: 1 }; }); });
    await step('03_mirror', () => ev(() => { TC_API.loadout(); }), 4000); await step('04_dressed', async () => { await click('.lkw [data-id="wear_flatcap"]'); await click('.lkw [data-id="wear_aviators"]'); }, 2500);
    for (const g of ['darts', 'noise', 'name']) await step('05_' + g, () => click('.lkw [data-g="' + g + '"]'), 900);
  }
  if (part === 'pop') {
    await hub(); await ev(() => { try { TOPS_S4CHEEKY._roll(() => false); } catch (e) {} });
    for (const id of ['sugar', 'kebab', 'telly', 'fridge', 'mow', 'cone']) await step('01_moment_' + id, async () => { await clear(); return ev(async id => { const M = TOPS_S4CHEEKY.MOMENTS, all = window.__momAll = window.__momAll || M.slice(); const s = TOPS_S4CHEEKY; s.set(true); save.s4cheeky.hmLast = ''; save.s4cheeky.hmDay = ''; const one = all.filter(m => m.id === id); M.splice(0, M.length, ...one, ...one); const r = await TOPS_S4CHEEKY.houseMoment('gag'); M.splice(0, M.length, ...all); return r; }, id); }, 1200, 1);
    await clear(); await step('02_keep', () => ev(() => { const el = document.createElement('div'); document.querySelectorAll('#s4Keep').forEach(e => e.remove()); el.id = 's4Keep'; el.className = 'on'; el.setAttribute('role', 'dialog'); el.innerHTML = '<div class="kc"><h3>Keep your career safe</h3><p>Your career only lives on this phone right now. Sign in and it saves to your account, so a phone change or a cleared browser can’t lose it.</p><button type="button" class="kp">Sign in to save</button><button type="button" class="kn">Not now</button><button type="button" class="kd">Don’t remind me again</button></div>'; document.body.appendChild(el); }), 900);
    await clear(); await step('03_move', () => ev(() => { try { TOPS_HOME.setAlt(career(), 'shed'); } catch (e) {} TOPS_MOVEOFFER.reset(); TOPS_RB.open('home'); }), 3500);
    await clear(); await step('04_moneymatch', () => ev(() => { TOPS_S4SET5.offer(() => {}); }), 2500);
    await clear(); await step('05_exhibition', () => ev(() => { TC_API.poster({ tries: 3, weeksLeft: 3, venue: 'The Kauri Arms' }, TC_API.D.LEGENDS[0], true); }), 2500);
    await clear(); await step('06_promo', () => ev(() => { const d = document.createElement('div'); d.id = 's3Sheet'; d.className = 's3-sheet s3-promo'; d.setAttribute('role', 'dialog'); d.innerHTML = '<div class="s3-sbox"><span class="rb-kick">Promoted</span><b class="rb-big">DPNZ Tour</b><span class="rb-sub">New Zealand\u2019s best, every week, somewhere cold.</span><span class="s3-grant">Travel grant +$800</span><button class="rb-primary" type="button" id="s3Ok"><b>OK</b></button></div>'; document.getElementById('rbApp').appendChild(d); }), 2500);
    await clear(); await step('07_newlook', () => ev(() => { delete save.v3NewLook; TOPS_RB.close(); showTitle(); }), 6500); await ev(() => { save.v3NewLook = 1; }); await clear();
    await step('08_welcome', async () => { await ev(() => { TOPS_RB.close(); try { localStorage.removeItem('tops_s3_welcome'); } catch (e) {} save.totThrows = 400; persist(); showTitle(); }); }, 5000);
    await step('09_cards_here', () => ev(() => { document.querySelectorAll('#s3Wel').forEach(e => e.remove()); localStorage.setItem('tops_s3_welcome', '1'); TC_API.st().welPend = { picks: 3 }; showHub('play'); }), 4500);
    await clear(); await step('10_toast', () => ev(() => { TOPS_S4HOUSE.toast('Saved to the cloud'); try { achToast && achToast({ id: 'x', n: 'Ton club', d: 'First visit of 100 or more', t: 'R' }); } catch (e) {} }), 700);
    for (const [w, h] of [[360, 640], [430, 932]]) { await p.setViewportSize({ width: w, height: h }); await step('10_toast_' + w, () => ev(() => { document.querySelectorAll('.ach-t').forEach(e => e.remove()); achToast({ id: 'x', n: 'Ton club', d: 'First visit of 100 or more', t: 'R' }); }), 900); } await p.setViewportSize({ width: 390, height: 844 });
    await step('11_menu', async () => { await tab('home'); await p.waitForTimeout(500); return click('#rbMenu'); }, 900); await step('12_reset_house', () => click('[data-hreset],#s4hhReset,.s4r-row:last-of-type'), 900);
  }
  if (part === 'deal') {
    await hub(); await ev(() => { save.sp = null; TOPS_SPONSORS.makeOffers('promo', false); }); await tab('circuit'); await p.waitForTimeout(1800);
    await step('01_offers', () => click('[data-sp="offers"]')); await step('02_contract', () => click('#s4spSheet [data-sp^="view:"]')); 
    await step('03_signed', () => click('#s4spSheet [data-sp^="sign:"]'), 650, 1); await step('04_parcel', () => true, 1800, 1); await step('05_phone', async () => { await clear(); await ev(() => { save.sp.c.m = 6; save.sp.c.g.w = 4; save.sp.c.earned = 940; TOPS_RB.render(); }); }, 900);
    await clear(); await step('06_bets_shut', () => click('[data-hh="ph-tab"]')); await clear();
    await ev(() => { const C = TOPS_S3.view().calendar.find(x => x.canAfford); if (C) TOPS_S3.book(C.id); TOPS_RB.render(); }); await p.waitForTimeout(1200); await step('07_live', () => true); await step('08_bets', () => click('[data-hh="ph-tab"]')); await step('09_bet_pick', () => click('.s4hh-tab [data-tb],.s4hh-tab .tb button'), 900); await step('10_bet_slip', () => click('.s4hh-tab .tb button', 5), 900);
  }
  if (part === 'circ') {
    await hub(); const L = (v, a) => ev(([v, a]) => { TOPS_S4LIVING.close(); TOPS_S4LIVING.show(v, a); }, [v, a]); await tab('circuit'); await p.waitForTimeout(1200);
    const down = n => step(n, () => ev(() => { const e = document.querySelector('#rbApp .s4l-pane .s4l-scr'); if (!e || e.scrollHeight < e.clientHeight + 40) return false; e.scrollTop = e.scrollHeight; }), 600);
    await ev(() => { const k = career().circuit, E = TOPS_LIVING; k.rivals = E.updateRivals(null, k.mlog); k.gazette = []; [13, 14].forEach(w => { const ed = E.buildEdition(k, w, { name: 'Hayden', prev: k.gazette.slice(-1)[0], rivals: k.rivals }); if (ed) E.pushEdition(k, ed); }); return { r: Object.keys(k.rivals).filter(x => k.rivals[x]), g: k.gazette.length }; }).then(x => log.push('living seed ' + JSON.stringify(x)), e => log.push('living seed ' + e.message.split('\n')[0]));
    await step('01_rivals', () => L('rivals')); await down('01_rivals_b'); await step('02_rival', () => L('profile', 'nemesis'), 2500); await down('02_rival_b'); await step('02_rival_banker', () => L('profile', 'banker'), 2500);
    await step('03_paper', () => L('gazette'), 2000); await down('03_paper_b'); await step('04_story', () => L('story', '0:0'), 1500); await down('04_story_b');
    await ev(() => { const s = (s, o) => Object.assign({ s, level: 3, matches: 60, wins: 38, avg: 61.2, bestAvg: 78, bestLeg: 14, n180: 9, hiCheckout: 121 }, o); TOPS_LIVING.hof = async () => ({ mates: [{ id: 'a', name: 'Hayden Kelly', you: true, frame: 'gold', seasons: [s(3, { level: 6, title: 'World Champion', worldsFurthest: 'W' }), s(4, { level: 3 })] }, { id: 'b', name: 'Lee', frame: 'silver', seasons: [s(3, { level: 5, title: 'UK Open' }), s(4)] }, { id: 'c', name: 'David', frame: 'bronze', seasons: [s(3), s(4, { level: 2 })] }, { id: 'd', name: 'Gene', frame: 'bronze', seasons: [s(4, { level: 1 })] }], records: [{ label: 'Best leg', holder: 'Hayden Kelly', season: 3, value: '12 darts' }, { label: 'Highest checkout', holder: 'Lee', season: 4, value: '161' }, { label: 'Most 180s in a season', holder: 'David', season: 3, value: '41' }] }); });
    await step('05_hof', () => L('hof'), 2500); await down('05_hof_b'); await step('06_plaque', () => L('plaque', 'a'), 1500); await ev(() => TOPS_S4LIVING.close());
    await step('07_drills', () => ev(() => { save.drills = { scoring: { best: 74, runs: 3 } }; TOPS_RB.open('practice'); }), 2500); await step('07_drills_b', () => ev(() => { const e = document.querySelector('#rbMain .rb-scr'); e.scrollTop = e.scrollHeight; }), 600);
    await step('08_partner', async () => { await ev(() => { const c = career(), k = c.circuit; k.level = 0; k.week = 2; c.tier = 0; persist(); TOPS_RB.open('circuit'); }); await p.waitForTimeout(7000); await clear(); await ev(() => document.querySelectorAll('.s4s5').forEach(e => e.remove())); return click('[data-s4pick]').then(r => r || ev(() => { TOPS_PICK.open(); return !!document.querySelector('.s4pk'); })); }, 6500); await step('08_partner_b', () => click('.s4pk-c', 2), 1200);
    await clear(); await p.waitForTimeout(1500); await ev(() => document.querySelectorAll('.s4s5,#s3Sheet').forEach(e => e.remove())); await step('09_night_back', () => ev(() => { const l = TOPS_LIVING; l.first = () => ({ show: true }); l.summary = () => ({ name: 'Hayden', worldsFurthest: '', titles: 3, bestLeg: 14, n180: 22, events: 31, levelName: 'Palace' }); TOPS_S4LIVING.close(); document.getElementById('rbApp').hidden = false; TOPS_S4LIVING.firstNight(); return !!document.querySelector('.s4l-first'); }), 1500);
  }
  if (part === 'sys') {
    await step('01_hub_offline', async () => { await hub(); await p.context().setOffline(true); await ev(() => window.dispatchEvent(new Event('offline'))); }, 2500); await p.context().setOffline(false); await ev(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(1200); await cap('02_back_online');
    await step('03_update', async () => { await p.route(/version\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"v":"99.1","build":"1"}' })); await ev(() => document.dispatchEvent(new Event('visibilitychange'))); }, 2500); await step('04_update_later', () => click('#vgLater'), 700); await p.unroute(/version\.json/); await clear();
    await step('05_maint', () => ev(() => { const d = document.createElement('div'); d.id = 's4Maint'; d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483000;background:#14151a;color:#fff;border-bottom:2px solid #e1262d;padding:10px 16px;font:600 14px/1.35 Inter,system-ui,sans-serif;display:flex;gap:12px;align-items:center'; d.innerHTML = '<div style="flex:1"><b style="display:block;font-size:15px">Season 4 is paused for a short fix</b><span style="color:#c9ccd2">Your career is safe. Practise on the Season 3 archive meanwhile: nothing here saves to Season 4.</span></div><button type="button" style="min-height:44px;padding:0 14px;border-radius:10px;border:1.5px solid #fff;background:none;color:#fff;font:700 13px Inter,system-ui,sans-serif">Check again</button>'; document.body.appendChild(d); }), 700);
    await clear(); await step('06_new_career', () => ev(() => { TOPS_RB.close(); showTitle(); const b = document.getElementById('btnNewCareer'); b.hidden = false; career().v3 = career().v3 || {}; save.totThrows = 500; b.onclick({}); }), 900); await clear();
    await step('07_restore', () => ev(() => { TOPS_CAREER_BAK.backup('new'); document.getElementById('btnRestoreCareer').onclick(); }), 900); await clear();
    await step('08_name', () => ev(() => { mpNamePrompt(() => {}); }), 900); await clear();
    await step('09_resume', () => ev(() => { window.__sgOffered = 0; window.TOPS_LIVE_PENDING = { t: Date.now() - 9 * 60000, opts: { mode: 'career', p0: 'Hayden', oppName: 'Cody Harris', fee: 180, purse: 1120, legs: 7 }, p: [{ score: 141 }, { score: 86 }], S: {} }; sgOffer(); }), 900); await clear();
    await step('10_timing', () => ev(() => { calibOpen(); }), 900); await clear(); await step('11_credits', () => click('#btnCredits').then(() => ev(() => { document.getElementById('credits').hidden = false; })), 600); await ev(() => { document.getElementById('credits').hidden = true; });
    await step('12_no3d', () => ev(() => { document.getElementById('noGL').hidden = false; }), 600); await ev(() => { document.getElementById('noGL').hidden = true; });
    await step('13_loader', () => ev(() => { const l = document.getElementById('loading'); if (!l) return false; l.classList.remove('gone'); l.style.cssText += ';display:flex;opacity:1;visibility:visible'; }), 900); await ev(() => { const l = document.getElementById('loading'); if (l) l.remove(); });
    await step('14_getting_ready', () => ev(() => { const e = document.getElementById('mgLoad'); if (e) e.hidden = false; else return false; }), 500);
  }
  if (part === 'run') {
    await step('01_jonno', () => ev(() => { TOPS_RB.close(); showTitle(); const b = document.getElementById('btnRun'); b.click(); }), 3000); await step('02_opening', () => click('#msgReplies button'), 1500);
    await step('03_route', () => ev(() => { const c = career(); if (!c || !c.run) return false; c.wins = 2; c.stage = 'season'; c.lives = 2; c.next = null; showRunRoute(() => {}); }), 1500);
    await step('04_draft', () => ev(() => { RUN_CARDS.slice(0, 4).forEach(p => { try { applyCardPick(p); } catch (e) {} }); showPerkPick(() => {}, 3, { won: true }); }), 1500); await step('05_draft_lost', () => ev(() => { career().lives = 1; showPerkPick(() => {}, 3, { won: false }); }), 1500);
    await step('06_hub', () => ev(() => { const c = career(); c.next = null; c.routeOpts = null; showRunRoute(() => {}); const b = document.querySelector('#perkCards > *'); if (b) b.click(); setTimeout(() => showHub('play'), 700); }), 3000);
    await step('07_over', () => ev(() => { const f = window.runOver || window.endRun || null; if (!f) return false; f(); }), 1500);
  }
  if (part === 'share') {
    const srv = url.replace(/\/index\.html.*/, ''); const pg = async (n, u, w, h, d) => safe(n, async () => { const q = await open(w, h, d || 1, false); await q.goto(srv + u); await q.waitForTimeout(1500); await shot(q, pre + n); await q.context().close(); });
    for (const f of ['icon-180.png', 'icon-512.png', 's4/look/share/link.jpg']) if (fs.existsSync(path.join(root, f))) fs.copyFileSync(path.join(root, f), path.join(out, pre + path.basename(f)));
    if (fs.existsSync(path.join(root, 'offline.html'))) { await pg('offline', '/offline.html', 390, 844, 2); await pg('offline_wide', '/offline.html', 1280, 800); }
  }
  fs.writeFileSync(path.join(out, `audit_${pre}.txt`), audit.join('\n\n'));
};
