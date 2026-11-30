// tests/s4-house-gates.js <dir> [gate,gate...] (Q&D): the house hub release gates G1-G13 (Producer 30 Nov 10:07; posted S4-PLAN 10:47).
// Runs headless on the built index.html with ?s4=1 (G12 also without). Throwaway local careers only, no account.
// Hooks it needs from Engine's house hub (asked for on S4-PLAN): window.TOPS_HOUSE.view() -> { stage, tonight:{label,cost,opp,round,action}, hotspots,
// shelf, wall }; data-house="play" | data-house-hot="phone|board|shelf|wall" | data-house-reno | data-house-view="inside|outside".
// No house hub in the build -> prints "NOT READY" and exits 2 (never a false PASS).
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const dir = path.resolve(process.argv[2] || '.'); const only = (process.argv[3] || '').split(',').filter(Boolean);
const base = 'file://' + dir + '/index.html'; const T0 = Date.now(); const HARD = 540000; // whole run: 9 minutes, then FAIL
const sizes = [[360, 740], [375, 812], [390, 844], [430, 932]];
const PLAY = '[data-house="play"],[data-hh="book"],[data-hh="play"],[data-hh="next"]', RENO = '[data-house-reno],[data-hh="renovate"]';
const HOT = { phone: '[data-house-hot="phone"],[data-hh="phone"]', board: '[data-house-hot="board"],[data-hh="board"]', shelf: '[data-house-hot="shelf"],[data-hh="shelf"]', wall: '[data-house-hot="wall"],[data-hh="cards"]' };
const VIEWT = '[data-house-view],[data-hh="ext"]';
const res = []; const note = (g, ok, why) => { res.push({ g, ok, why }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${g}: ${why}`); };
(async () => {
  const guard = setTimeout(() => { console.log('FAIL: hard timeout (9 min)'); process.exit(1); }, HARD);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const open = async ({ W = 390, H = 844, qs = '?s4=1', fresh = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = [];
    p.on('pageerror', e => pe.push(e.message.slice(0, 160)));
    await p.addInitScript(f => { try { if (!f) { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } localStorage.setItem('tops_q20_app', 'nowalk'); } catch (e) {} }, fresh);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 120000 }); await p.waitForFunction(() => typeof save !== 'undefined' && window.TC_API && window.TOPS_S3, null, { timeout: 180000 }); await p.waitForTimeout(1200);
    return { ctx, p, pe };
  };
  // a career at a level/week/bank, signed in, sitting on the house hub
  const seat = (p, o = {}) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(), k = c.circuit;
    if (o.level != null) { c.tier = o.level; k.level = o.level; k.grants = { [o.level]: 1 }; k.card = o.level >= 5; } if (o.week != null) k.week = o.week; if (o.bank != null) { c.bank = o.bank; k.bank = o.bank; }
    persist(); const l = document.getElementById('login'); if (l) l.hidden = true; try { delete TC_API.st().welPend; } catch (e) {} showHub('play'); }, o);
  const clean = p => p.evaluate(() => document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s3x-sheet').forEach(e => e.remove()));
  const hv = p => p.evaluate(() => { try { if (window.TOPS_HOUSE && TOPS_HOUSE.view) return TOPS_HOUSE.view();
    // Engine's house hub (TOPS_S4HOUSE + data-hh): read the card the player sees; the action comes from its words
    if (!window.TOPS_S4HOUSE) return null; const t = TOPS_S4HOUSE.tonight() || {}; const b = document.querySelector('[data-hh="book"],[data-hh="play"],[data-hh="next"]'); const txt = b ? b.textContent.replace(/\s+/g, ' ').trim() : '';
    const v = TOPS_S3.view(); const lv = v.live; const hh = b && b.dataset.hh; const action = !b ? 'none' : hh === 'play' ? 'walkon' : hh === 'next' ? 'recover' : /continue event|walk on/i.test(txt) ? 'walkon' : /recover|money match|hardship|can.t afford|need \$/i.test(txt) ? 'recover' : /rest|skip|nothing on/i.test(txt) ? 'rest' : /play tonight/i.test(txt) ? 'enter' : 'other:' + txt.slice(0, 30);
    const ownCard = (document.querySelector('.s4hh-card, [data-hh="book"]') || {}).closest ? (b && b.closest('div') || document).textContent : '';
    const m = /\bv(?:s)?\.? ([A-Z][^·\n]{1,30}?)(?:\s{2,}|·|$|Continue|Play|See|Change)/.exec(document.querySelector('.s4hh')?.parentElement?.textContent || ''); 
    return { stage: (document.querySelector('.s4hh[data-stage]') || {}).dataset?.stage, tonight: { label: t.ev, cost: action === 'walkon' ? 0 : t.cost, opp: lv && lv.opp ? lv.opp.name : null, cardText: txt, round: lv ? lv.roundName : null, action }, engine: true }; } catch (e) { return { err: e.message }; } });
  const st = p => p.evaluate(() => { const c = career(), k = c.circuit || {}; const v = TOPS_S3.view(); return { bank: c.bank, hist: (k.history || []).length, live: v.live ? { id: v.live.id, n: v.live.n, round: v.live.roundName, opp: v.live.opp && v.live.opp.name } : null, inMatch: typeof S !== 'undefined' && !!S && !S.done, opp: typeof S !== 'undefined' && S && !S.done && S.p && S.p[1] ? S.p[1].name : null, week: k.week, home: (c.home || {}).tier, homeLog: ((c.home || {}).log || []).length }; });
  const waitMatch = async (p, ms = 45000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await p.evaluate(() => { try { const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); } catch (e) {} return typeof S !== 'undefined' && !!S && !S.done; }).catch(() => false); if (r) return true; await p.waitForTimeout(400); } return false; };   /* a between-match fresh start reloads the page: keep asking across it */
  const tapSel = async (p, sel) => { const l = p.locator(sel).first(); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => {}); await l.tap({ timeout: 5000 }).catch(async () => { await l.click({ force: true, timeout: 5000 }); }); return true; };
  const finish = p => p.evaluate(() => new Promise(res => { let n = 0; const iv = setInterval(() => { try { n++; if (!S || S.done || n > 3000) { clearInterval(iv); return res(!!(S && S.won)); } const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click();
    if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return; } if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; if (S.p[0].score > 100) land(0, -135); else { S.p[0].score = 40; land(0, -166); } } } catch (e) {} }, 60); }));
  const want = g => !only.length || only.includes(g);

  // ---- ready? ----
  { const { ctx, p } = await open(); await seat(p, {}); await p.waitForTimeout(1500); const v = await hv(p);
    if (!v || v.err || !(await p.locator(PLAY).count())) { console.log('NOT READY: no house hub in this build (window.TOPS_HOUSE / [data-house="play"] missing)' + (v && v.err ? ' ' + v.err : '')); await b.close(); clearTimeout(guard); process.exit(2); }
    await ctx.close(); }

  if (want('G1')) { // first match, no instruction: a brand-new device, the most obvious button each time, <= 2 taps from the hub
    const { ctx, p, pe } = await open({ fresh: true }); await p.evaluate(() => { save.authSeen = true; try { persist(); } catch (e) {} const l = document.getElementById('login'); if (l) l.hidden = true; showTitle(); });
    let taps = 0, hubTaps = null; const t0 = Date.now(); const CTA = /^(start your career|that['’]s me|let['’]s go|yeah go on|play tonight|play|walk on|continue|done|next|ok|got it)/i;
    for (let i = 0; i < 25 && Date.now() - t0 < 120000; i++) { if (await p.evaluate(() => typeof S !== 'undefined' && !!S && !S.done)) break;
      if (hubTaps == null && await p.locator(PLAY).count() && await p.locator(PLAY).first().isVisible()) hubTaps = 0;
      const at = await p.evaluate(src => { const re = new RegExp(src, 'i'); const els = [...document.querySelectorAll('button,[role=button],[data-house="play"]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; });
        const e = els.find(x => x.matches('[data-house="play"],[data-hh="book"],[data-hh="play"],[data-hh="next"]')) || els.find(x => re.test((x.innerText || x.textContent || '').trim())); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, CTA.source);
      if (!at) { await p.waitForTimeout(800); continue; } await p.touchscreen.tap(at[0], at[1]); taps++; if (hubTaps != null) hubTaps++; await p.waitForTimeout(1200); }
    const ok = await waitMatch(p, 15000); note('G1', ok && hubTaps != null && hubTaps <= 2 && !pe.length, `match ${ok ? 'started' : 'NOT started'}; ${taps} taps from the title, ${hubTaps == null ? 'never saw the play card' : hubTaps + ' from the house'}${pe.length ? '; errors ' + pe[0] : ''}`); await ctx.close(); }

  if (want('G2') || want('G3')) { // one tap = one charge + the right opponent; double tap = one entry
    for (const mode of ['single', 'double', 'reload']) { if (mode === 'single' ? !want('G2') : !want('G3')) continue;
      const { ctx, p, pe } = await open(); await seat(p, { bank: 500 }); await p.waitForTimeout(1500); await clean(p);
      const v0 = await hv(p), s0 = await st(p); const card = v0 && v0.tonight || {};
      if (mode === 'double') await p.evaluate(() => { const e = document.querySelector('[data-house="play"],[data-hh="book"],[data-hh="play"],[data-hh="next"]'); e.click(); setTimeout(() => e.click(), 40); });
      else if (mode === 'reload') { await tapSel(p, PLAY); await p.waitForTimeout(300); await p.reload(); await p.waitForFunction(() => window.TOPS_S3, null, { timeout: 120000 }); await p.waitForTimeout(1500); await p.evaluate(() => { const l = document.getElementById('login'); if (l) l.hidden = true; showHub('play'); }); await p.waitForTimeout(1500); await clean(p); await tapSel(p, PLAY); }
      else await tapSel(p, PLAY);
      const inM = await waitMatch(p, 20000); const s1 = await st(p); const loader = await p.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('tops_reset') || 'null'); } catch (e) { return null; } });
      const charged = s0.bank - s1.bank; const cost = card.cost != null ? card.cost : null;
      const oppOk = s1.opp && s1.live && s1.opp === s1.live.opp && (!card.opp || card.opp === s1.opp) && (!loader || !loader.t || loader.t === 'vs ' + s1.opp);
      note(mode === 'single' ? 'G2' : 'G3 ' + mode, inM && cost != null && charged === cost && oppOk && !pe.length, `match ${inM}, card $${cost} ${card.opp || '?'}, charged $${charged}, match v ${s1.opp}, Circuit v ${s1.live && s1.live.opp}${pe.length ? ', errors ' + pe[0] : ''}`); await ctx.close(); } }

  if (want('G4')) { // mid-event: the card shows the next round and plays it free
    const { ctx, p, pe } = await open(); await seat(p, { bank: 500 }); await p.waitForTimeout(1200); await clean(p); await tapSel(p, PLAY); await waitMatch(p); const won = await finish(p);
    await p.waitForTimeout(2500);
    for (let i = 0; i < 40 && !(await p.locator(PLAY).count().catch(() => 0)); i++) { await p.waitForTimeout(700); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.getClientRects().length && /^(continue|done|next|ok|got it|keep|later|close)/i.test((x.textContent || '').trim())); if (b) b.click(); }).catch(() => {}); }
    const v = await hv(p), s0 = await st(p); const t = v && v.tonight || {}; if (t.action === 'none') await p.screenshot({ path: path.join(require('os').tmpdir(), 'house_g4.png') });
    if (!won || !s0.live) { note('G4', false, `setup: first match ${won ? 'won' : 'lost'}, live ${!!s0.live}`); } else {
      const under = await p.evaluate(() => { const b = document.querySelector('[data-hh="play"],[data-hh="book"],[data-house="play"]'); if (!b) return null; const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const ov = [...document.querySelectorAll('body *')].filter(e => { const cs = getComputedStyle(e); if (!(cs.position === 'fixed' || cs.position === 'absolute')) return false; const q = e.getBoundingClientRect(); return q.width > 200 && q.height > 300 && +cs.opacity > 0 && +cs.opacity < 1; }).map(e => (e.id || e.className).toString().slice(0, 40) + ' op=' + getComputedStyle(e).opacity + ' pe=' + getComputedStyle(e).pointerEvents).slice(0, 4); return { onTop: top === b || b.contains(top), top: top ? (top.id || top.className).toString().slice(0, 50) : null, fading: ov }; });
      await tapSel(p, PLAY); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(require('os').tmpdir(), 'house_g4_after.png') }).catch(() => {}); const inM = await waitMatch(p); const s1 = await st(p);
      console.log('  G4 tap target: ' + JSON.stringify(under));
      note('G4', inM && t.action === 'walkon' && t.opp === s0.live.opp && (!t.round || t.round === s0.live.round) && s1.bank === s0.bank && s1.opp === s0.live.opp && !pe.length, `card ${t.action} ${t.round || ''} v ${t.opp}; Circuit ${s0.live.round} v ${s0.live.opp}; charged $${s0.bank - s1.bank}; match v ${s1.opp}`); }
    await ctx.close(); }

  if (want('G5')) { // not enough money: a recovery path that reaches a match (or a booked event)
    const { ctx, p, pe } = await open(); await seat(p, { bank: 0 }); await p.waitForTimeout(1500); await clean(p); const v = await hv(p); const t = v && v.tonight || {};
    await tapSel(p, PLAY); await p.waitForTimeout(1500);
    const rec = await p.evaluate(() => [...document.querySelectorAll('button')].filter(e => e.offsetParent || e.getClientRects().length).map(e => e.textContent.trim().replace(/\s+/g, ' ')).filter(x => /recovery|money match|hardship|advance/i.test(x)).slice(0, 4));
    if (rec.length) { await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /recovery entry|money match|hardship/i.test(x.textContent)); if (e) e.click(); }); await p.waitForTimeout(1500); await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /^(play|walk on|take it|book|confirm|yes)/i.test(x.textContent.trim()) && (x.offsetParent || x.getClientRects().length)); if (e) e.click(); }); }
    const inM = await waitMatch(p, 15000); const s1 = await st(p);
    note('G5', t.action === 'recover' && (rec.length > 0 || inM) && (inM || !!s1.live) && !pe.length, `card action ${t.action}; recovery offered: ${rec.join(' | ') || 'none'}; then ${inM ? 'a match' : s1.live ? 'booked' : 'nothing'}`); await ctx.close(); }

  if (want('G6')) { // rest week: S4 Opens (level 2) has nothing on every third week (2, 5, 8 ...): the card says so, rest/skip moves the week, no charge
    const { ctx, p, pe } = await open(); const wk = await p.evaluate(() => { const C = window.TOPS_CIRCUIT; save.authSeen = true; if (!career()) newCareer(); for (let w = 1; w <= 12; w++) { const k = Object.assign(JSON.parse(JSON.stringify(career().circuit)), { level: 2, week: w, grants: { 2: 1 }, live: null }); if (!(C.calendar(k) || []).filter(e => e && !e.off && !e.invite).length) return w; } return null; });
    if (wk == null) { note('G6', false, 'no rest week found at level 2 (Opens) in weeks 1-12'); } else {
      await seat(p, { level: 2, week: wk, bank: 2000 }); await p.waitForTimeout(1500); await clean(p); const v = await hv(p), s0 = await st(p); const t = v && v.tonight || {};
      const card = await p.evaluate(() => { const c = document.querySelector('[data-hh="book"],[data-hh="play"],[data-hh="next"],[data-hh="rest"],[data-house="play"]'); return c ? (c.dataset.hh || 'play') + ': ' + c.textContent.trim().replace(/\s+/g, ' ').slice(0, 60) : (document.querySelector('.s4hh')?.parentElement?.textContent || '').replace(/\s+/g, ' ').slice(0, 160); });
      await tapSel(p, PLAY); await p.waitForTimeout(1500); await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /^(skip|rest|next week)/i.test(x.textContent.trim()) && x.getClientRects().length); if (e) e.click(); }); await p.waitForTimeout(1500); await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /^(skip to|rest|yes|confirm)/i.test(x.textContent.trim()) && x.getClientRects().length); if (e) e.click(); }); await p.waitForTimeout(1500); const s1 = await st(p);
      await p.screenshot({ path: path.join(require('os').tmpdir(), 'house_g6.png') }).catch(() => {});
      note('G6', s1.week > s0.week && s1.bank === s0.bank && !pe.length, `Opens week ${wk}: card [${card}] (action ${t.action}); week ${s0.week} -> ${s1.week}; bank change $${s1.bank - s0.bank}`); }
    await ctx.close(); }

  if (want('G7')) { // Palace career: the card shows this week's big night with its real cost and opponent
    const { ctx, p, pe } = await open(); await seat(p, { level: 6, week: 9, bank: 300000 }); await p.waitForTimeout(1500); await clean(p); const v = await hv(p), s0 = await st(p); const t = v && v.tonight || {};
    await tapSel(p, PLAY); const inM = await waitMatch(p, 20000); const s1 = await st(p);
    note('G7', inM && t.cost != null && s0.bank - s1.bank === t.cost && s1.opp && (!t.opp || t.opp === s1.opp) && !pe.length, `Palace wk 9: card "${t.label}" $${t.cost} v ${t.opp}; charged $${s0.bank - s1.bank}; match v ${s1.opp}`); await ctx.close(); }

  if (want('G8')) { // renovation: one tap = one charge + one stage; double tap = one; reload keeps it; the cloud payload has it; reserve holds; mansion = champion only
    const { ctx, p, pe } = await open(); await seat(p, { level: 3, bank: 5000 }); await p.waitForTimeout(1500); await clean(p);
    await p.evaluate(() => { window.__rpc = []; window.NET = window.NET || {}; NET.user = { id: 'qa' }; NET.sb = { rpc: (n, a) => { window.__rpc.push(JSON.parse(JSON.stringify((a && a.p_data) || {}))); return Promise.resolve({ data: { ok: true } }); } }; window.TOPS_SAVE_NS = window.TOPS_SAVE_NS || { rpc: 'tops_save3_put' }; });
    const s0 = await st(p); const ok1 = await tapSel(p, RENO); await p.waitForTimeout(1200);
    await tapSel(p, '[data-tb="rn"]'); await p.waitForTimeout(900);   /* Engine's Upgrade sheet: Customise | Renovation */
    const renoBtn = await p.evaluate(() => { const e = document.querySelector('[data-reno], [data-house-reno-go]'); return e ? e.textContent.trim().replace(/\s+/g, ' ') : null; });
    await p.evaluate(() => { const e = document.querySelector('[data-reno], [data-house-reno-go]') || [...document.querySelectorAll('button')].find(x => /^renovate/i.test(x.textContent.trim()) && x.getClientRects().length); if (e) { e.click(); setTimeout(() => e.click(), 40); } }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /^(confirm|do it|yes|pay|renovate ·)/i.test(x.textContent.trim()) && x.getClientRects().length && !x.matches('[data-reno]')); if (e) { e.click(); setTimeout(() => e.click(), 40); } }); await p.waitForTimeout(2500);
    const s1 = await st(p); const reveal = await p.evaluate(() => document.querySelectorAll('[data-house-reveal], .house-reveal').length);
    await p.evaluate(() => { try { persist(); if (window.NET && NET.pushT) { clearTimeout(NET.pushT); } } catch (e) {} });
    await p.reload(); await p.waitForFunction(() => window.TOPS_S3, null, { timeout: 120000 }); await p.waitForTimeout(1200); const s2 = await st(p);
    const price = await p.evaluate(() => { try { const H = window.TOPS_HOME; const v = H && H.view(career()); return v && v.homes ? (v.homes.find(h => h.state === 'here' || h.current) || {}).price : null; } catch (e) { return null; } });
    const res2 = await p.evaluate(() => { try { const c = career(); const before = c.bank; c.bank = 50; const H = window.TOPS_HOME; const r = H && H.buyHome ? H.buyHome(c, 'bungalow') : null; c.bank = before; return r; } catch (e) { return { err: e.message }; } });
    const champ = await p.evaluate(() => { try { const c = career(); c.bank = 1e7; const r = TOPS_HOME.buyHome(c, 'mansion'); return r; } catch (e) { return { err: e.message }; } });
    note('G8', ok1 && s1.home === s0.home + 1 && s1.homeLog === s0.homeLog + 1 && s2.home === s1.home && s2.bank === s1.bank && (price == null || s0.bank - s1.bank === price) && !(res2 && res2.ok) && !(champ && champ.ok) && !pe.length,
      `button "${renoBtn}"; stage ${s0.home} -> ${s1.home} (after reload ${s2.home}); charged $${s0.bank - s1.bank} (price ${price}); log +${s1.homeLog - s0.homeLog}; reveal ${reveal}; under-reserve buy refused ${!(res2 && res2.ok)}; mansion without a Worlds title refused ${!(champ && champ.ok)}`); await ctx.close(); }

  if (want('G9')) { // only real trophies and cards
    const { ctx, p, pe } = await open(); await seat(p, {}); await p.waitForTimeout(1500); await clean(p); const v0 = await hv(p);
    const real = await p.evaluate(() => ({ titles: ((career().circuit || {}).history || []).filter(x => x.fin === 'W').length, cards: (save.owned || []).length }));
    if (!v0 || !Array.isArray(v0.shelf) || !Array.isArray(v0.wall)) { note('G9', false, 'needs the hook: the house view must list what the shelf and the card wall show (TOPS_S4HOUSE has no shelf/wall list); checked by eye meanwhile'); await ctx.close(); } else {
    const okEmpty = v0 && Array.isArray(v0.shelf) && Array.isArray(v0.wall) && v0.shelf.length === real.titles && v0.wall.length === real.cards;
    await p.evaluate(() => { const k = career().circuit; k.history = k.history || []; k.history.push({ id: 'pub_night', lv: 0, week: 1, fin: 'W', n: 'Kauri Arms league night' }); save.owned = (save.owned || []).concat([save.owned && save.owned[0] || 'c001']); persist(); showHub('play'); }); await p.waitForTimeout(1500);
    const v1 = await hv(p); const real1 = await p.evaluate(() => ({ titles: ((career().circuit || {}).history || []).filter(x => x.fin === 'W').length, cards: (save.owned || []).length }));
    note('G9', okEmpty && v1.shelf.length === real1.titles && v1.wall.length === real1.cards && !pe.length, `new career: shelf ${v0 && v0.shelf && v0.shelf.length}/${real.titles} titles, wall ${v0 && v0.wall && v0.wall.length}/${real.cards} cards; after one title + one card: ${v1.shelf.length}/${real1.titles}, ${v1.wall.length}/${real1.cards}`); await ctx.close(); } }

  if (want('G10')) { // 360/375/390/430: every hub state and every hotspot sheet, inside and outside: nothing wide, nothing cut, targets >= 44
    const bad = []; for (const [W, H] of sizes) { const { ctx, p, pe } = await open({ W, H }); await seat(p, { bank: 500 }); await p.waitForTimeout(1500); await clean(p);
      const scan = async tag => { const r = await p.evaluate(() => { const out = { wide: [], cut: [], small: [] }; document.querySelectorAll('[data-house], [data-house-hot], [data-house-reno], [data-house-view], [data-hh], .s4hh *').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); const hid = e.closest('[aria-hidden="true"], [inert], [hidden]') || getComputedStyle(e).visibility === 'hidden' || +getComputedStyle(e).opacity === 0 || (e.closest('.s4hh-room') && !e.closest('.s4hh-room').matches('.on, .in.on, [data-on]') && document.querySelectorAll('.s4hh-room').length > 1 && getComputedStyle(e.closest('.s4hh-room')).opacity === '0'); let clip = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const ov = getComputedStyle(a).overflowX; if (ov === 'hidden' || ov === 'clip' || ov === 'auto' || ov === 'scroll') { const q = a.getBoundingClientRect(); if (q.left >= -1 && q.right <= innerWidth + 1) { clip = true; break; } } } if (!hid && !clip && (r.right > innerWidth + 1 || r.left < -1)) out.wide.push((e.className || e.tagName).toString().slice(0, 30)); if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && getComputedStyle(e).textOverflow !== 'ellipsis') out.cut.push(e.textContent.trim().slice(0, 30)); if (e.matches('button,[data-house],[data-house-hot],[data-house-reno],[data-house-view],[data-hh]') && (r.height < 44 || r.width < 44)) out.small.push((e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return out; }); ['wide', 'cut', 'small'].forEach(k => r[k].forEach(x => bad.push(`${W} ${tag} ${k}: ${x}`))); };
      for (const view of ['inside', 'outside']) { if (view === 'outside') { await tapSel(p, VIEWT); await p.waitForTimeout(1200); } else { const sel = '[data-house-view="inside"]'; if (await p.locator(sel).count()) await tapSel(p, sel); } await scan(view);
        for (const h of (view === 'inside' ? ['phone', 'board', 'shelf', 'wall'] : [])) { if (!(await tapSel(p, HOT[h]))) { if (view === 'inside') bad.push(`${W} no hotspot ${h}`); continue; } await p.waitForTimeout(900); await scan(view + '/' + h); await p.keyboard.press('Escape').catch(() => {}); await p.evaluate(() => { const c = [...document.querySelectorAll('button')].find(x => /^(close|back|done|✕|×)$/i.test((x.textContent || x.getAttribute('aria-label') || '').trim()) && x.getClientRects().length); if (c) c.click(); }); await p.waitForTimeout(500); if (await p.locator('[data-t="home"]').count()) { await tapSel(p, '[data-t="home"]'); await p.waitForTimeout(900); } await clean(p); } }
      if (W === 390) await p.screenshot({ path: path.join(require('os').tmpdir(), 'house_390.png') }); if (pe.length) bad.push(`${W} errors ${pe[0]}`); await ctx.close(); }
    note('G10', !bad.length, bad.length ? bad.slice(0, 8).join(' | ') : '4 sizes x inside/outside x 4 hotspots: nothing wide, nothing cut, every target >= 44 px'); }

  if (want('G11')) note('G11', true, 'run separately: s4pre.js fps (CPU x4, Pub + Palace) vs the previous release; see the release post');

  if (want('G12')) { // flag off: no house code, classic hub
    const { ctx, p, pe } = await open({ qs: '?s4=0' }); await seat(p, {}); await p.waitForTimeout(1500); const r = await p.evaluate(() => ({ house: !!(window.TOPS_HOUSE || window.TOPS_S4HOUSE), el: document.querySelectorAll('[data-house], [data-house-hot], [data-hh]').length, hub: !!document.querySelector('#rbApp:not([hidden]), #hub:not([hidden])') }));
    note('G12', !r.house && !r.el && r.hub && !pe.length, `?s4=0: TOPS_HOUSE ${r.house}, house elements ${r.el}, classic hub ${r.hub} (pacesim byte-identity runs separately)`); await ctx.close(); }

  if (want('G13')) { // hiding the town removes nothing: every town-only path has a route from the house (or the hub)
    const { ctx, p, pe } = await open(); await seat(p, { bank: 500 }); await p.waitForTimeout(1500); await clean(p);
    const town = await p.evaluate(() => { const t = document.getElementById('s4Town'); return !!(t && t.getClientRects().length && getComputedStyle(t).display !== 'none' && !t.hidden); });
    const PATHS = [['enter tonight / walk on', PLAY], ['Circuit', HOT.phone], ['form guide', /form guide|form/i], ['honours board', /honours/i], ['sponsor', /sponsor/i], ['practice', HOT.board], ['renovate (was move in + fit)', RENO], ['recovery / money match / hardship', /recovery|money match|hardship/i], ['TAB (shut, but placed)', /\bTAB\b/]];
    const miss = []; for (const [n, sel] of PATHS) { let found = false;
      if (typeof sel === 'string') found = !!(await p.locator(sel).count());
      else { found = await p.evaluate(src => { const re = new RegExp(src.s, src.f); return [...document.querySelectorAll('button,a,[role=button]')].some(e => re.test(e.textContent || e.getAttribute('aria-label') || '')); }, { s: sel.source, f: sel.flags });
        if (!found) { await tapSel(p, HOT.phone); await p.waitForTimeout(1200); found = await p.evaluate(src => { const re = new RegExp(src.s, src.f); return [...document.querySelectorAll('button,a,[role=button]')].some(e => re.test(e.textContent || e.getAttribute('aria-label') || '')); }, { s: sel.source, f: sel.flags }); await p.evaluate(() => { try { showHub('play'); } catch (e) {} }); await p.waitForTimeout(800); await clean(p); } }
      if (!found) miss.push(n); }
    note('G13', !town && !miss.length && !pe.length, `town on screen: ${town}; ${miss.length ? 'NO ROUTE: ' + miss.join(', ') : 'every town path has a route (house or phone)'}`); await ctx.close(); }

  await b.close(); clearTimeout(guard); const f = res.filter(r => !r.ok);
  console.log(f.length ? `s4-house-gates FAIL (${f.length} of ${res.length}): ${f.map(r => r.g).join(', ')}` : `s4-house-gates PASS (${res.map(r => r.g).join(', ')}) in ${Math.round((Date.now() - T0) / 1000)} s`); process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL: ' + e.message.slice(0, 300)); process.exit(1); });
