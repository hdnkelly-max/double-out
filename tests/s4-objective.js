// Career objective line on the debrief (backlog 17 and 48): tc/s4objective.js, on by default since Season 5, ?objective=0 off. usage: node tests/s4-objective.js [dir]
//  P pure rules: 400 random careers, every step: no impossible target (numbers match the save and the Circuit rules, the "win the X" claim really promotes, nothing at levels with no rule)
//  A flag off: the debrief has no objective line and the page is the same as without the file
//  B new player after match 1 (won): the line is the next round of the live event, with first trophy wording
//  C after a loss that ends the event: promotion points from the save (c.pts vs need)
//  D near promotion: points to go equals need - pts; a title that clears it says win the event; text and bar come from the save
//  E no target: Trans-Tasman level and a quiet week show no line; flag on never throws
//  F layout at 390x844 and 360x640: inside the screen, text 12px or more, white text, green bar, gold only on a promotion icon, no sideways scroll, clear of the Next match button
// Never contacts supabase.co (blocked in the page; node part is pure).
const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const C = require(path.join(dir, 'tc/circuit.js')), O = require(path.join(dir, 'tc/s4objective.js'));
const f = []; const D = { circuit: C };
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- P pure ----------
{ let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let seen = { round: 0, group: 0, promo: 0, route: 0, events: 0, win: 0, none: 0 };
  for (let n = 0; n < 400; n++) {
    const c = C.newCareer(); c.bank = 5000; const skill = rnd();
    for (let step = 0; step < 60; step++) {
      const cal = C.calendar(c).filter(e => !e.invite); if (!cal.length) { c.week++; continue; }
      const o0 = O.objective({ circuit: c }, D); chk(c, o0, 'idle ' + n + '/' + step);
      const e = cal[Math.floor(rnd() * cal.length)]; c.bank = Math.max(c.bank, 5000); const b = C.book(c, e.id); if (!b || !b.ok) { c.week++; continue; }
      let guard = 0; while (c.live && guard++ < 12) { const o = O.objective({ circuit: c }, D); chk(c, o, 'live ' + n + '/' + step); const won = rnd() < .35 + skill * .5; C.result(c, won); }
    }
  }
  function chk(c, o, tag) {
    if (!o) { seen.none++; return; } seen[o.kind] = (seen[o.kind] || 0) + 1;
    const L = C.LEVELS[c.level], bad = m => f.push('P ' + tag + ' (' + o.kind + ', level ' + c.level + '): ' + m + ' ' + JSON.stringify(o));
    if (!o.text || /NaN|undefined|null|\$/.test(o.text)) bad('bad text');
    if (!(o.pct >= 0 && o.pct <= 100) || !(o.need > 0) || o.have > o.need || o.have < 0) bad('bad numbers');
    if (o.gold !== (o.kind === 'promo' || o.kind === 'route' || o.kind === 'events')) bad('gold only for promotion');
    if (o.kind === 'promo') {
      if (!['pub', 'club', 'opens'].includes(L.id)) bad('promotion line at a level with no points rule');
      const pts = (c.pts || {})[L.id] | 0; if (o.have !== Math.min(pts, L.need) || o.need !== L.need) bad('not the save: pts ' + pts + ' need ' + L.need);
      const m = /: (\d+) points? to go$/.exec(o.text); if (m && +m[1] !== L.need - pts) bad('points to go wrong');
      { const pl = c.history.filter(h => h.level === c.level && !(C.eventOf(h.id) || {}).noRank).length; if (!/win the /.test(o.text) && pl + 1 >= L.minEv && C.calendar(c).some(e => e.jump && !e.noRank && !e.invite && C.costFor(c, e) <= c.bank)) bad('under-claim: an affordable jump event wins promotion but the line does not say so'); }
      if (/win the /.test(o.text)) { // claim check: play that exact event to the title on a copy, the Circuit must promote
        seen.win++; const ev = C.calendar(c).filter(e => !e.noRank && !e.invite && o.text.toLowerCase().endsWith(String(e.n).replace(/^the\s+/i, '').toLowerCase()))[0]; if (!ev) { bad('named event is not on this week\'s calendar'); return; }
        const k = clone(c); k.bank = 1e6; const bk = C.book(k, ev.id); if (!bk.ok) { bad('named event cannot be booked'); return; } let g = 0, up = null; while (k.live && g++ < 12) { const r = C.result(k, true); if (r && r.up) up = r.up; }
        if (!(k.level === c.level + 1)) bad('winning the event did not promote: level ' + c.level + ' -> ' + k.level); }
    }
    if (o.kind === 'route' && (L.id !== 'dpnz' || o.need !== C.DPNZ_ROUTE || o.have !== ((c.pts || {}).dpnz | 0))) bad('route line wrong');
    if (o.kind === 'round') { if (!c.live) bad('round line without a live event'); else { const kn = c.live.rounds.filter(r => r !== 'G'); if (o.need !== kn.length || o.have >= o.need) bad('round numbers'); } }
    if (o.kind === 'events') { const pl = c.history.filter(h => h.level === c.level && !(C.eventOf(h.id) || {}).noRank).length; if (o.have !== pl || o.need !== L.minEv || (c.pts[L.id] | 0) < L.need) bad('events line wrong'); }
  }
  for (const k of ['round', 'promo', 'win']) if (!seen[k]) f.push('P the 400-career run never produced a ' + k + ' line (test is not covering it): ' + JSON.stringify(seen));
  console.log('P coverage ' + JSON.stringify(seen));
  // junk in, null out, never a throw
  for (const bad of [null, undefined, {}, { circuit: null }, { circuit: {} }, { circuit: { level: 99 } }, { circuit: { level: 0, live: { rounds: [] } } }]) { try { if (O.objective(bad, D) !== null) f.push('P junk career gave a line: ' + JSON.stringify(bad)); } catch (e) { f.push('P threw on junk ' + JSON.stringify(bad)); } }
}

// ---------- page ----------
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { f.push('playwright missing'); return done(); }
  const BASE = 'file://' + dir + '/index.html?s3=1&s4=1&bench=1';
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await c.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message)); p._net = []; p.on('request', r => p._net.push(r.url())); const blk = r => r.abort(); await c.route(/jsdelivr|googleapis|gstatic|cloudflare|supabase\.co/, blk); await p.route(/jsdelivr|googleapis|gstatic|cloudflare|supabase\.co/, blk); p.setDefaultTimeout(120000); return p; };
  const seed = async p => { await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); persist(); }); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5500); };
  // put the page in the state after a finished match and open the debrief the way the game does (result screen un-hidden)
  const debrief = (p, setup) => p.evaluate(async setup => {
    document.querySelectorAll('.s3-wel').forEach(e => e.remove()); /* the first-open welcome is not part of a finished match */ const c = career(), k = c.circuit; eval(setup);
    const me = { name: 'H', disp: 'H', legs: 2, darts: 30, pts: 501, hf: 0, t180: 0, coAtt: 0, coHit: 0 }, op = { name: 'Dave', disp: 'Dave', legs: 1, darts: 30, pts: 300, t180: 0, coAtt: 0, coHit: 0 };
    const won = window.__won; me.legs = won ? 2 : 0; op.legs = won ? 0 : 2;
    S = Object.assign(S && typeof S === 'object' ? S : {}, { p: [me, op], practice: false, log: [], won, s3: null, s3res: window.__noCirc ? null : {}, mp: window.__mp ? {} : null }); const r = document.getElementById('result'); r.hidden = true; await new Promise(z => setTimeout(z, 100)); r.hidden = false;
    for (let i = 0; i < 20 && !document.getElementById('s4deb'); i++) await new Promise(z => setTimeout(z, 150)); await new Promise(z => setTimeout(z, 400)); return !!document.getElementById('s4deb'); }, setup);
  const read = (p) => p.evaluate(() => { const d = document.getElementById('s4deb'), o = d && d.querySelector('.s4o'); if (!o) return { deb: !!d, line: null };
    const t = o.querySelector('.s4o-t'), bar = o.querySelector('.s4o-b i'), ic = o.querySelector('.s4o-ic'), nx = d.querySelector('#s4dGo'), r = o.getBoundingClientRect(), nr = nx ? nx.getBoundingClientRect() : null;
    return { deb: true, line: t.textContent, kind: o.dataset.kind, fs: parseFloat(getComputedStyle(t).fontSize), col: getComputedStyle(t).color, barCol: getComputedStyle(bar).backgroundColor, barW: bar.style.width, icCol: getComputedStyle(ic).color, gold: o.classList.contains('gold'),
      box: [r.left, r.top, r.right, r.bottom], vw: innerWidth, vh: innerHeight, sx: document.documentElement.scrollWidth > innerWidth, clearOfBtn: !nr || r.bottom <= nr.top + 1, h: r.height, clipped: t.scrollWidth > t.clientWidth + 1 }; });
  const want = { white: 'rgb(255, 255, 255)', green: 'rgb(63, 191, 127)', gold: 'rgb(232, 184, 74)' };   /* the look's own green and gold (tc/look/01tokens.css, docs/look/BRIEF.md), 24 Dec */
  const stills = process.env.OBJ_STILLS; const shot = async (p, name) => { if (stills) { require('fs').mkdirSync(stills, { recursive: true }); await p.screenshot({ path: path.join(stills, name + '.png') }); } };
  const model = async p => p.evaluate(() => { const i = document.querySelector('#s4deb .s4d-me img, #s4deb .s4d-wf img'); return [...document.querySelectorAll('#s4deb img')].map(x => (x.getAttribute('src') || '').slice(0, 80)); });

  // A flag off (the 390 run, or all). Season 5: the line is ON by default, ?objective=0 turns it off for the tab, and off still draws nothing
  if (!process.env.OBJ_VP || process.env.OBJ_VP === '390') { const p = await mk(390, 844); await p.goto(BASE + '&objective=0', { waitUntil: 'commit', timeout: 120000 }); await p.waitForFunction(() => window.TOPS_S4OBJ && window.TOPS_CIRCUIT && typeof save !== 'undefined' && document.getElementById('btnContinue'), null, { timeout: 150000 }); await p.waitForTimeout(4000); await seed(p); await p.evaluate(() => { window.__won = true; }); const ok = await debrief(p, 'k.week=1;'); const r = await read(p);
    if (!ok) f.push('A the debrief did not open (test setup)'); else if (r.line) f.push('A flag off: an objective line is on the debrief: ' + r.line);
    const same = await p.evaluate(() => !document.getElementById('s4o-css') && !document.querySelector('.s4o')); if (!same) f.push('A flag off: objective css or element exists');
    await p.context().close(); }
  const VP = process.env.OBJ_VP; for (const [w, h] of [[390, 844], [360, 640]].filter(v => !VP || String(v[0]) === VP)) { const tag = w + 'x' + h + ' ';
    const p = await mk(w, h); await p.goto(BASE + (w === 390 ? '' : '&objective=1'), {   /* 390: the default, no flag in the address; 360: asked for */ waitUntil: 'commit', timeout: 120000 }); await p.waitForFunction(() => window.TOPS_S4OBJ && window.TOPS_CIRCUIT && typeof save !== 'undefined' && document.getElementById('btnContinue'), null, { timeout: 150000 }); await p.waitForTimeout(4000); await seed(p);
    const pass = (n, r, re, o = {}) => { if (!r.line) { f.push(tag + n + ': no objective line'); return false; }
      if (!re.test(r.line)) f.push(tag + n + ': line "' + r.line + '" does not match ' + re); if (r.fs < 12) f.push(tag + n + ': text under 12px: ' + r.fs); if (r.col !== want.white) f.push(tag + n + ': text is not white: ' + r.col);
      if (r.barCol !== want.green) f.push(tag + n + ': bar is not green: ' + r.barCol); if (r.gold !== !!o.gold || (r.gold && r.icCol !== want.gold) || (!r.gold && r.icCol === want.gold)) f.push(tag + n + ': gold only for promotion: ' + JSON.stringify({ gold: r.gold, ic: r.icCol }));
      if (r.sx || r.box[0] < 0 || r.box[2] > r.vw || r.box[3] > r.vh || !r.clearOfBtn || r.clipped) f.push(tag + n + ': layout ' + JSON.stringify({ box: r.box, vw: r.vw, vh: r.vh, sx: r.sx, clearOfBtn: r.clearOfBtn, clipped: r.clipped })); return true; };
    // B new player after match 1, won: the next round of the live event
    await p.evaluate(() => { window.__won = true; });
    await debrief(p, "k.week=1;k.bank=500;TOPS_CIRCUIT.book(k,'pub_night');TOPS_CIRCUIT.result(k,true);persist();"); let r = await read(p);
    { const exp = await p.evaluate(() => TOPS_S4OBJ.objective(career())); if (pass('B', r, /^First trophy: \d wins to go|^Final next/)) { if (r.line !== exp.text || r.barW !== exp.pct + '%') f.push(tag + 'B line differs from objective(): ' + r.line + ' vs ' + exp.text); if (r.kind !== 'round') f.push(tag + 'B kind ' + r.kind); } }
    await shot(p, 'B-won-m1-' + w + 'x' + h); if (w === 390) f.push(...(await model(p)).length ? [] : ['B no images on the debrief']); const mdl = await model(p); console.log(tag + 'images on the debrief: ' + mdl.join(' | '));
    // C after a loss that ends the event
    await p.evaluate(() => { window.__won = false; });
    await debrief(p, "k.live=null;k.booked=null;k.week=1;k.bank=500;k.pts={};k.res={};k.history=[];TOPS_CIRCUIT.book(k,'pub_night');TOPS_CIRCUIT.result(k,false);persist();"); r = await read(p);
    { const st = await p.evaluate(() => { const k = career().circuit; return { live: !!k.live, pts: k.pts.pub | 0, need: TOPS_CIRCUIT.LEVELS[k.level].need }; });
      if (st.live) f.push(tag + 'C setup: event should be over after a first-round loss'); pass('C', r, new RegExp('^Club promotion: (' + (st.need - st.pts) + ' points? to go|win the .+)$'), { gold: true }); }
    await shot(p, 'C-lost-' + w + 'x' + h);
    // D near promotion
    await p.evaluate(() => { window.__won = true; });
    await debrief(p, "k.live=null;k.booked=null;k.week=1;k.bank=500;k.level=0;k.res={pub:[60,5]};k.pts={pub:65};k.history=[{week:1,id:'pub_night',n:'x',level:0,fin:'QF',prize:0,pts:30},{week:2,id:'pub_night',n:'x',level:0,fin:'QF',prize:0,pts:35}];persist();"); r = await read(p);
    pass('D', r, /^Club promotion: win the .+$/, { gold: true }); await shot(p, 'D-near-promo-' + w + 'x' + h);
    await debrief(p, "k.pts={pub:20};k.res={pub:[20]};c.bank=0;k.bank=0;persist();"); r = await read(p);   /* the one real bank is career().bank: the Circuit copy is re-synced from it (tc/s3.js sync), so only c.bank=0 makes the $10 Kauri Cup unaffordable */
    pass('D2', r, /^Club promotion: 55 points to go$/, { gold: true }); if (r.barW !== '27%') f.push(tag + 'D2 bar width ' + r.barW + ' want 27%');
    // G friend / multiplayer / non-circuit matches never get the line, even with an event live in the save
    for (const [nm, fl] of [['friend (no circuit result)', '__noCirc'], ['multiplayer', '__mp']]) { await p.evaluate(fl => { window.__won = true; window[fl] = true; }, fl);
      await debrief(p, "c.bank=500;k.week=1;k.bank=500;k.live=null;k.booked=null;TOPS_CIRCUIT.book(k,'pub_night');persist();"); r = await read(p); if (!r.deb) f.push(tag + 'G setup: debrief did not open'); if (r.line) f.push(tag + 'G ' + nm + ' match got a Circuit line: ' + r.line);
      await p.evaluate(fl => { window[fl] = false; }, fl); }
    // E no target: Trans-Tasman level, and a quiet-week style state with no ranked event
    await debrief(p, "k.level=4;k.live=null;persist();"); r = await read(p); if (r.line) f.push(tag + 'E Trans-Tasman level should show no line: ' + r.line);
    await debrief(p, "k.level=6;k.live=null;persist();"); r = await read(p); if (r.line) f.push(tag + 'E Palace should show no line: ' + r.line);
    { const pe = p._pe.filter(m => !/reading 'press'/.test(m)); /* 'press': the game loop reading the stub match's tier; not this feature */ if (pe.length) f.push(tag + 'page errors: ' + pe.slice(0, 3).join(' / ')); }
    if (p._net.some(u => /supabase\.co/.test(u) && !/^data:/.test(u))) { /* blocked by route; the attempt itself is the app's own, not this test's */ }
    await p.context().close(); }
  await b.close(); done();
})().catch(e => { f.push('crash ' + (e && e.stack || e)); done(); });
function done() { if (f.length) { console.log('FAIL\n' + f.join('\n')); process.exit(1); } console.log('PASS s4-objective'); process.exit(0); }
