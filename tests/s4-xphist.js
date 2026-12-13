// Next XP reward line and personal bests sheet (backlog 30 and 51): tc/s4xphist.js. usage: node tests/s4-xphist.js [dir]
//  P  pure model in node (no browser): xpLine() from the real tc/levelrewards.js table and the real lvNeed, history() from a save shaped like the game's
//     - the reward text is the table's, never cash, never a made-up item; owned colours read "a new ... colour"; level 100, junk and unnamed rewards give null
//     - the XP left is need minus xp, and the milestone's XP is the exact sum of the levels between
//     - nothing mutated (frozen inputs), history() leaves out what the save does not hold (leg 99, zero bests, junk recent) and never invents
//     - the source has no write path (localStorage / persist / fetch / XHR / supabase), and no unescaped innerHTML of data
//  A  page, default ON, 390x844 and 360x640 (no flag): Locker Loadout line under the level card (text equals the model, inside the viewport, no sideways scroll, takes no taps),
//     Home hub line (if drawn: last block, clear of the goal line, Tonight card, house strip, the first-dart chip; the hub did not start to scroll because of it)
//  B  Locker Stats: one button under the tiles, one tap opens the sheet, the bests match the save, hostile text is escaped (no element, no script), Escape / Done / backdrop close and focus returns
//  C  read only: from the settled Stats tab, the save, localStorage and cookie are identical after opening and closing the sheet four ways; every request off the box is aborted (supabase included)
//  D  ?xphist=0: no line, no button, no style, no global; sticky for the tab only (sessionStorage, nothing in localStorage); ?xphist=1 brings it back
//  E  no page errors
const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const fs = require('fs');
const X = require(path.join(dir, 'tc/s4xphist.js')), LR = require(path.join(dir, 'tc/levelrewards.js'));
const f = [];
const nd = L => L === 1 ? 120 : L === 2 ? 160 : L === 3 ? 190 : Math.round(150 + 25 * L + .6 * L * L);   // career3.js lvNeed (the page test below compares with the page's own)
const deep = o => { if (o && typeof o === 'object') { Object.values(o).forEach(deep); Object.freeze(o); } return o; };
const D = extra => Object.assign({ lvrew: LR, lvNeed: nd, noRepair: false }, extra || {});
const car = (lv, xp, extra) => Object.assign({ tier: 0, v3: { lv, xp, unl: [] } }, extra || {});

// ---------- P pure ----------
{
  if (typeof X.xpLine !== 'function' || typeof X.history !== 'function') f.push('P module exports xpLine and history');
  const T = [[1, 'Card pick'], [2, 'Flight drop: pick 1 of 3'], [3, 'Working bee: a quick repair on the house'], [4, 'Title: The Fill-in']];
  const a = X.xpLine(car(1, 20), D()); if (!a || a.left !== 100 || a.next.lv !== 2 || a.next.names.join('|') !== 'Card pick') f.push('P level 1 ' + JSON.stringify(a));
  if (a && a.text !== '100 XP to Level 2: Card pick') f.push('P text ' + a.text);
  const b = X.xpLine(car(2, 0), D()); if (!b || !/Flight drop: pick 1 of 3/.test(b.text)) f.push('P level 2 ' + JSON.stringify(b));
  const c = X.xpLine(car(3, 40), D()); if (!c || c.next.names[0] !== 'Working bee: a quick repair on the house' || c.left !== 150) f.push('P level 3 ' + JSON.stringify(c));
  const noRep = X.xpLine(car(3, 40), D({ noRepair: () => true })); if (!noRep || /Working bee/.test(noRep.text) || !/flights/.test(noRep.text)) f.push('P no-repair home must preview the flight, got ' + (noRep && noRep.text));
  // milestone: Level 10 is a title + shirt + 2 picks; the XP to reach it is the exact sum
  const m = X.xpLine(car(8, 40), D()); if (!m || !m.ms || m.ms.lv !== 10 || m.ms.xp !== (nd(8) - 40) + nd(9) || !/Title: The Fill-in/.test(m.sub)) f.push('P milestone ' + JSON.stringify(m));
  const m9 = X.xpLine(car(9, 0), D()); if (!m9 || m9.ms || m9.next.lv !== 10 || !/Title: The Fill-in/.test(m9.text)) f.push('P next is the milestone ' + JSON.stringify(m9));
  // cash is never named, whatever the table says
  for (let lv = 1; lv < 100; lv++) for (const tier of [0, 3, 6]) { const r = X.xpLine({ tier, v3: { lv, xp: 0, unl: [] } }, D()); if (!r) continue;
    const all = [].concat(r.next ? r.next.names : [], r.ms ? r.ms.names : []).join(' | ');
    if (/\$\d|bonus|cash/i.test(all)) f.push('P cash named at level ' + lv + ': ' + all);
    if (/NaN|undefined|null|\[object/.test(r.text + r.sub)) f.push('P junk text at level ' + lv + ': ' + r.text);
    if (r.left !== Math.max(1, nd(lv) - 0)) f.push('P XP left at level ' + lv + ' is ' + r.left); }
  // every named part exists in the real table: names are a subset of at().parts n (or the two generic colour phrases)
  for (let lv = 1; lv < 100; lv++) { const r = X.xpLine(car(lv, 5), D()); if (!r || !r.next) continue; const t = LR.teaser(lv, 0, { noCash: true, noRepair: false }).next.parts.map(p => p.n);
    r.next.names.forEach(n => { if (!t.includes(n)) f.push('P invented name at level ' + lv + ': ' + n); }); }
  // owned colours
  const shirt = LR.at(5, 0, { noCash: true }).parts.find(p => p.k === 'shirt'), own = X.xpLine(car(4, 0), D({ ownsShirt: x => x === shirt.v }));
  if (!own || /Racing green|shirt$/.test(own.next.names.join('|').replace('a new shirt colour', '')) || !/a new shirt colour/.test(own.text)) f.push('P owned shirt ' + (own && own.text));
  const fd = LR.at(3, 0, { noCash: true }).parts[0], allOwned = X.xpLine(car(2, 0), D({ ownsFlight: () => true })); if (allOwned && /Flight drop/.test(allOwned.text)) f.push('P a flight drop with every colour owned must not be named: ' + allOwned.text);
  if (fd.options.length !== 3) f.push('P flight drop shape changed');
  // nothing to show
  for (const bad of [null, undefined, {}, { v3: null }, { v3: { lv: 0 } }, { v3: { lv: 100, xp: 0 } }, { v3: { lv: 'x' } }, car(5, 0, { v3: { lv: 5, xp: NaN } })]) { let r; try { r = X.xpLine(bad, D()); } catch (e) { f.push('P threw on junk ' + e.message); } if (r && !(bad && bad.v3 && bad.v3.lv === 5)) f.push('P junk gave ' + JSON.stringify(r)); }
  if (X.xpLine(car(5, 0), { lvNeed: nd }) !== null || X.xpLine(car(5, 0), D({ lvrew: { teaser: () => ({ next: { lv: 6, parts: [{ k: 'cash', n: '$10 bonus', v: 10 }] }, milestone: null }) } })) !== null) f.push('P a cash-only reward, or no table, must give null');
  // not mutated
  const fro = deep(JSON.parse(JSON.stringify(car(8, 40)))); try { X.xpLine(fro, D()); } catch (e) { f.push('P mutated a frozen career ' + e.message); }
}
{ // history
  const full = { wins: 6, losses: 2, pts: 3600, darts: 120, t180: 3, streak: 2, best: { visit: 140, hf: 96, avg: 64.44, leg: 15, tons: 3, t180: 1, legAt: { d: 15, ev: 'Kauri Cup', week: 3 } }, recent: [55.1, 58.3, 61, 59.9, 64.4, 70, 'x', null], history: ['W', 'L', 'W', 'x'],
    circuit: { history: [{ week: 1, id: 'pub_night', n: 'Pub Night', fin: 'W', prize: 60 }, { week: 2, id: 'club', fin: 'SF', prize: 20 }, null, 5] } };
  const h = X.history(deep(JSON.parse(JSON.stringify(full)))); if (!h) f.push('P history null for a full save');
  else { const k = Object.fromEntries(h.bests.map(x => [x.k, x]));
    if (k.avg.value !== '64.4' || k.hf.value !== '96' || k.leg.value !== '15 darts' || k.leg.sub !== 'Kauri Cup · week 3' || k.visit.value !== '140' || k.tons.value !== '3' || k.t180.value !== '1') f.push('P bests ' + JSON.stringify(h.bests));
    if (h.t180 !== 3 || Math.abs(h.avg - 90) > 1e-9 || h.wins !== 6 || h.losses !== 2 || h.streak !== 2) f.push('P totals ' + JSON.stringify([h.t180, h.avg, h.wins, h.losses]));
    if (h.recent.join() !== '58.3,61,59.9,64.4,70') f.push('P recent keeps the last 5 real numbers: ' + h.recent.join()); if (h.results.join('') !== 'WLW') f.push('P results ' + h.results.join(''));
    if (h.events.length !== 2 || h.events[0].name !== 'club' || h.events[0].finName !== 'Semi-final' || h.events[1].finName !== 'Winner' || h.ev.n !== 2 || h.ev.titles !== 1 || h.ev.prize !== 80) f.push('P events ' + JSON.stringify([h.events, h.ev])); }
  // what the save does not hold is left out
  const bare = X.history({ wins: 1, losses: 0, best: { visit: 0, hf: 0, avg: 0, leg: 99, tons: 0, t180: 0 }, recent: [], circuit: { history: [] } });
  if (!bare || bare.bests.length) f.push('P a fresh best block (leg 99, zeros) must list no bests: ' + JSON.stringify(bare && bare.bests));
  if (X.history({}) !== null || X.history(null) !== null || X.history({ best: {} }) !== null) f.push('P an empty save must give null');
  const oldLeg = X.history({ wins: 1, best: { leg: 17, legAt: { d: 20, ev: 'Old', week: 1 } } }); if (!oldLeg || oldLeg.bests[0].sub) f.push('P a legAt for another leg must not be shown ' + JSON.stringify(oldLeg && oldLeg.bests));
  for (const bad of [{ best: 5, circuit: 5, recent: 'x', history: 7 }, { circuit: { history: 'x' } }, { wins: 'a', best: { avg: NaN, hf: Infinity } }]) { try { X.history(bad); } catch (e) { f.push('P history threw ' + e.message); } }
}
{ // source: no write path, every dynamic string escaped
  const src = fs.readFileSync(path.join(dir, 'tc/s4xphist.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const re of [/localStorage/, /persist\s*\(/, /\bfetch\s*\(/, /XMLHttpRequest/, /supabase/i, /document\.cookie/, /sendBeacon/, /\bsave\.[A-Za-z_]+\s*=[^=]/, /career\(\)\.[A-Za-z_]+\s*=[^=]/, /setInterval|setTimeout/]) if (re.test(src)) f.push('P source contains ' + re);
  if (/sessionStorage\.setItem/.test(src) && !/tops_xphist/.test(src)) f.push('P sessionStorage used for something other than tops_xphist');
  if ((src.match(/sessionStorage\.setItem/g) || []).length !== 1) f.push('P exactly one sessionStorage.setItem (the kill switch) expected');
  // every ${}-free string concat into innerHTML goes through esc(): the data-bearing builders only use esc() or numbers formatted here
  const bad = src.split('\n').filter(l => /innerHTML\s*=/.test(l) && /\+\s*(?:h|e|x|m|head|d)\.[a-zA-Z]+/.test(l) && !/esc\(/.test(l)); if (bad.length) f.push('P unescaped data in innerHTML: ' + bad[0].trim().slice(0, 120));
}

// ---------- page ----------
(async () => {
  if (process.env.XPHIST_PURE) return done();   // node-only run of the pure part (no browser)
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); } catch (e2) { f.push('playwright missing'); return done(); } }
  const http = require('http');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const blocked = [], errs = [], leaked = [];
  const open = async (w, h, q) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(w + 'x' + h + ' pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(w + 'x' + h + ' console ' + m.text()); });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); window.__s4homePose = 0; } catch (e) { } });
    await p.route(/./, r => { const u = r.request().url(); if (/supabase\.co|jsdelivr|googleapis|gstatic|youtube/.test(u)) { blocked.push(u); return r.abort(); } if (!/^http:\/\/127\.0\.0\.1:/.test(u) && !/^(data|blob):/.test(u)) { leaked.push(u); return r.abort(); } return r.continue(); });
    await p.goto(base + '?s4=1' + (q || ''), { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    return { ctx, p };
  };
  const FIX = () => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(), v = C3.V3(); v.lv = 8; v.xp = 40; v.unl = [];
    c.wins = 6; c.losses = 2; c.pts = 3600; c.darts = 120; c.t180 = 3; c.streak = 2; c.best = { visit: 140, hf: 96, avg: 64.4, leg: 15, tons: 3, t180: 1, legAt: { d: 15, ev: 'Kauri <b>Cup</b>', week: 3 } }; c.recent = [55.1, 58.3, 61, 59.9, 64.4]; c.history = ['W', 'L', 'W', 'W', 'W'];
    c.circuit.history = [{ week: 1, id: 'pub_night', n: 'Pub Night', level: 0, fin: 'W', prize: 60, pts: 2, cost: 10 }, { week: 2, id: 'pub_x', n: '<img src=x onerror="window.__xss=1">', level: 0, fin: 'SF', prize: 20, pts: 1, cost: 10 }]; c.circuit.week = 3;
    persist(); $('login').hidden = true; showHub(); };
  const clean = () => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel,.s4oc,#s3Sheet,.s4hh-sh').forEach(e => e.remove()); };
  const snap = () => ({ save: JSON.stringify(save), ls: JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])), ck: document.cookie });
  const rect = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null; };
  const hit = (a, c) => a && c && a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1];
  const modelText = p => p.evaluate(() => { const c = career(), r = TOPS_XPHIST.model(); return r ? { text: r.text, sub: r.sub, left: r.left, lv: c.v3.lv, xp: c.v3.xp, need: C3.lvNeed(c.v3.lv) } : null; });   // the page's own level state: the game may settle a fixture's level, so the expectations come from the page, not from the numbers set
  try {
    for (const [w, h] of [[390, 844], [360, 640]]) {
      const tag = w + 'x' + h, { ctx, p } = await open(w, h); let before = null;
      if (!(await p.evaluate(() => !!(window.TOPS_XPHIST && TOPS_XPHIST.on)))) { f.push('A ' + tag + ': default (no flag) is not ON'); await ctx.close(); continue; }
      await p.evaluate(FIX); await p.waitForTimeout(500); await p.evaluate(clean);
      const mt = await modelText(p); if (!mt) { f.push('A ' + tag + ': page model null for a level 8 career'); await ctx.close(); continue; }
      if (mt.left !== mt.need - Math.max(0, mt.xp | 0) || !new RegExp('^' + mt.left.toLocaleString('en-NZ') + ' XP to Level ' + (mt.lv + 1) + ': ').test(mt.text)) f.push('A ' + tag + ': page text ' + mt.text + ' vs state ' + JSON.stringify([mt.lv, mt.xp, mt.need]));
      const lead = mt.text.split(': ')[0];
      // Home
      await p.evaluate(() => TOPS_RB.open('home')); await p.waitForSelector('#rbApp .s4hh', { timeout: 60000 }); await p.waitForTimeout(900); await p.evaluate(() => document.querySelectorAll('#s3Sheet,.s4hh-sh').forEach(e => e.remove()));
      { const g = await p.evaluate(() => { const l = document.querySelector('#rbApp .s4hh > .xph-l'); const q = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null; };
          if (!l) return { none: true, sw: document.documentElement.scrollWidth, vw: innerWidth };
          const r = l.getBoundingClientRect(), hh = document.querySelector('#rbApp .s4hh'), kids = [...hh.children].filter(e => e !== l);
          return { box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], text: l.textContent, ptr: getComputedStyle(l).pointerEvents, fs: parseFloat(getComputedStyle(l.querySelector('.xph-m')).fontSize), last: hh.lastElementChild === l,
            goal: q('#rbApp .s4hh > .s4oh'), strip: q('#rbApp .s4hh-strip'), tn: q('#rbApp .s4hh-tn'), chip: q('#fdNudge'), room: q('#rbApp .s4hh-room'), settle: q('#rbApp .hs-set'), prep: q('#rbApp .hs-prep'), xp: q('#rbApp .s4sc-xp'),
            tabs: q('#rbTabs'), vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, n: document.querySelectorAll('.xph-l').length }; });
        if (g.sw > g.vw + 1) f.push('A ' + tag + ' home: sideways scroll ' + g.sw);
        if (!g.none) { if (g.n !== 1) f.push('A ' + tag + ' home: ' + g.n + ' lines on the page'); if (g.ptr !== 'none') f.push('A ' + tag + ' home: line takes taps'); if (!g.last) f.push('A ' + tag + ' home: line is not the last block');
          if (g.box[0] < 0 || g.box[2] > g.vw) f.push('A ' + tag + ' home: outside the viewport width ' + JSON.stringify(g.box)); if (g.fs < 12) f.push('A ' + tag + ' home: text under 12px');
          if (g.text.indexOf(lead) < 0) f.push('A ' + tag + ' home: text ' + g.text);
          for (const k of ['goal', 'strip', 'tn', 'chip', 'room', 'settle', 'prep', 'xp']) if (hit(g.box, g[k])) f.push('A ' + tag + ' home: line overlaps ' + k + ' ' + JSON.stringify([g.box, g[k]])); }
        console.log('  home ' + tag + ': ' + (g.none ? 'no room, line not drawn (the Locker line still shows)' : 'drawn at ' + JSON.stringify(g.box))); }
      // Locker Loadout
      await p.evaluate(() => { TOPS_RB.open('locker'); }); await p.waitForSelector('#rbMain .rb-ring', { timeout: 30000 }); await p.waitForTimeout(500);
      { const g = await p.evaluate(() => { const l = document.querySelector('#rbMain .xph-l'); if (!l) return null; const r = l.getBoundingClientRect(), card = document.querySelector('#rbMain .rb-ring').closest('.rb-card').getBoundingClientRect(), box = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
          const sc = document.querySelector('#rbApp .rb-scr'); return { box, card: [Math.round(card.left), Math.round(card.top), Math.round(card.right), Math.round(card.bottom)], text: l.textContent, ptr: getComputedStyle(l).pointerEvents, fs: parseFloat(getComputedStyle(l.querySelector('.xph-m')).fontSize), vw: innerWidth, sw: document.documentElement.scrollWidth, n: document.querySelectorAll('#rbMain .xph-l').length, clipped: l.scrollHeight > l.clientHeight + 1 && getComputedStyle(l.querySelector('.xph-m')).overflow !== 'visible' }; });
        if (!g) f.push('A ' + tag + ' locker: no reward line under the level card'); else { if (g.text.indexOf(lead) < 0) f.push('A ' + tag + ' locker: text ' + g.text + ' vs model ' + mt.text); if (mt.sub && g.text.indexOf(mt.sub) < 0) f.push('A ' + tag + ' locker: milestone missing ' + g.text); if (g.text.indexOf(mt.text.slice(lead.length)) < 0) f.push('A ' + tag + ' locker: reward text missing ' + g.text);
          if (g.n !== 1) f.push('A ' + tag + ' locker: ' + g.n + ' lines'); if (g.box[0] < 0 || g.box[2] > g.vw) f.push('A ' + tag + ' locker: outside the viewport ' + JSON.stringify(g.box)); if (g.sw > g.vw + 1) f.push('A ' + tag + ' locker: sideways scroll'); if (g.fs < 12) f.push('A ' + tag + ' locker: text under 12px');
          if (hit(g.box, g.card)) f.push('A ' + tag + ' locker: line overlaps the level card ' + JSON.stringify([g.box, g.card])); if (g.box[1] < g.card[3] - 1) f.push('A ' + tag + ' locker: line is not under the card'); if (g.ptr !== 'none') f.push('A ' + tag + ' locker: takes taps'); } }
      // Stats: button, sheet
      await p.evaluate(() => { document.querySelector('#rbApp [data-lk="stats"]').click(); }); await p.waitForSelector('#rbMain .rb-tile4', { timeout: 30000 }); await p.waitForTimeout(400);
      { const nb = await p.evaluate(() => document.querySelectorAll('#rbMain .xph-b').length); if (nb !== 1) f.push('B ' + tag + ': ' + nb + ' bests buttons under the Stats tiles');
        else { const bb = await p.evaluate(() => { const e = document.querySelector('#rbMain .xph-b'), r = e.getBoundingClientRect(), t = document.querySelector('#rbMain .rb-tile4').getBoundingClientRect(); return { h: r.height, w: r.width, vw: innerWidth, below: r.top >= t.bottom - 1, left: r.left, right: r.right }; });
          if (bb.h < 44) f.push('B ' + tag + ': button under 44px ' + bb.h); if (!bb.below) f.push('B ' + tag + ': button is not under the tiles'); if (bb.left < 0 || bb.right > bb.vw) f.push('B ' + tag + ': button outside the viewport');
          before = await p.evaluate(snap);   // taken once the Stats tab (the game's own navigation) has settled: from here only this module acts
          await p.tap('#rbMain .xph-b'); await p.waitForSelector('#rbApp .xph-c', { timeout: 5000 }).catch(() => {});
          const sh = await p.evaluate(() => { const c = document.querySelector('#rbApp .xph-c'); if (!c) return null; const box = c.querySelector('.xph-box').getBoundingClientRect(), x = c.querySelector('.xph-x').getBoundingClientRect();
            return { t: c.textContent, imgs: c.querySelectorAll('img,script').length, xss: !!window.__xss, role: c.getAttribute('role'), modal: c.getAttribute('aria-modal'), box: [Math.round(box.left), Math.round(box.top), Math.round(box.right), Math.round(box.bottom)], vw: innerWidth, vh: innerHeight, x: [x.width, x.height], focus: document.activeElement && document.activeElement.className, sw: document.documentElement.scrollWidth, fs: Math.min(...[...c.querySelectorAll('small,em,.xph-n,.xph-s,li .wk')].map(e => parseFloat(getComputedStyle(e).fontSize))) }; });
          if (!sh) f.push('B ' + tag + ': one tap on the button did not open the sheet'); else {
            for (const s of ['Best match average', '64.4', 'Highest checkout', '96', 'Best leg', '15 darts', 'Best visit', '140', 'Record', '6–2', 'Pub Night', 'Winner', 'Semi-final', '$60', 'Kauri <b>Cup</b> · week 3', '2 events played', '1 won', '$80 prize money', 'Last 5 match averages', '55.1']) if (sh.t.indexOf(s) < 0) f.push('B ' + tag + ': sheet lacks ' + s);
            if (sh.imgs || sh.xss) f.push('B ' + tag + ': hostile text became an element or ran (' + sh.imgs + ',' + sh.xss + ')'); if (sh.role !== 'dialog' || sh.modal !== 'true') f.push('B ' + tag + ': sheet is not a modal dialog');
            if (sh.box[0] < 0 || sh.box[2] > sh.vw || sh.box[3] > sh.vh + 1 || sh.box[1] < 0) f.push('B ' + tag + ': sheet outside the viewport ' + JSON.stringify(sh.box)); if (sh.x[0] < 44 || sh.x[1] < 44) f.push('B ' + tag + ': close button under 44px'); if (!/xph-x/.test(sh.focus || '')) f.push('B ' + tag + ': focus not on the close button (' + sh.focus + ')'); if (sh.fs < 11.5) f.push('B ' + tag + ': sheet text ' + sh.fs + 'px'); if (sh.sw > sh.vw + 1) f.push('B ' + tag + ': sheet causes sideways scroll');
            // close three ways, focus returns to the button
            for (const how of ['escape', 'done', 'backdrop', 'x']) { if (how !== 'escape' || true) { if (!(await p.evaluate(() => !!document.querySelector('#rbApp .xph-c')))) await p.tap('#rbMain .xph-b'); await p.waitForSelector('#rbApp .xph-c', { timeout: 5000 }).catch(() => {}); }
              if (how === 'escape') await p.keyboard.press('Escape'); else if (how === 'done') await p.tap('#rbApp .xph-done'); else if (how === 'x') await p.tap('#rbApp .xph-x'); else await p.evaluate(() => document.querySelector('#rbApp .xph-c').dispatchEvent(new MouseEvent('click', { bubbles: true })));
              await p.waitForTimeout(150); const still = await p.evaluate(() => !!document.querySelector('#rbApp .xph-c')); if (still) f.push('B ' + tag + ': ' + how + ' did not close the sheet');
              const fo = await p.evaluate(() => document.activeElement && document.activeElement.className); if (!still && !/xph-b/.test(fo || '')) f.push('B ' + tag + ': after ' + how + ' focus is on ' + fo); } } } }
      const after = await p.evaluate(snap); if (before) for (const k of Object.keys(before)) if (before[k] !== after[k]) f.push('C ' + tag + ': ' + k + ' changed while viewing (the module must be read only)');
      await ctx.close();
    }
    // D kill switch
    { const { ctx, p } = await open(390, 844, '&xphist=0'); await p.evaluate(FIX); await p.waitForTimeout(400); await p.evaluate(clean);
      await p.evaluate(() => TOPS_RB.open('home')); await p.waitForSelector('#rbApp .s4hh', { timeout: 60000 }); await p.waitForTimeout(700);
      await p.evaluate(() => TOPS_RB.open('locker')); await p.waitForSelector('#rbMain .rb-ring', { timeout: 30000 }); await p.evaluate(() => document.querySelector('#rbApp [data-lk="stats"]').click()); await p.waitForTimeout(400);
      const o = await p.evaluate(() => ({ g: typeof window.TOPS_XPHIST, line: document.querySelectorAll('.xph-l').length, btn: document.querySelectorAll('.xph-b').length, css: !!document.getElementById('xph-css'), ss: sessionStorage.getItem('tops_xphist'), ls: Object.keys(localStorage).filter(k => /xphist/i.test(k)) }));
      if (o.g !== 'undefined' || o.line || o.btn || o.css) f.push('D ?xphist=0 still installs: ' + JSON.stringify(o)); if (o.ss !== '0') f.push('D kill switch not held in sessionStorage: ' + o.ss); if (o.ls.length) f.push('D kill switch written to localStorage: ' + o.ls);
      // sticky for the tab: a reload without the flag stays off; a new context (a new tab session) is on again
      await p.goto(base + '?s4=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT, null, { timeout: 240000 });
      const o2 = await p.evaluate(() => typeof window.TOPS_XPHIST); if (o2 !== 'undefined') f.push('D the tab did not stay off after a reload without the flag');
      await p.goto(base + '?s4=1&xphist=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT, null, { timeout: 240000 });
      const o3 = await p.evaluate(() => !!(window.TOPS_XPHIST && TOPS_XPHIST.on)); if (!o3) f.push('D ?xphist=1 did not bring it back');
      await ctx.close(); }
  } catch (e) { f.push('page run threw: ' + (e && e.stack || e)); }
  if (errs.length) f.push('E page errors: ' + errs.slice(0, 3).join(' | '));
  if (blocked.concat(leaked).some(u => /supabase\.co/.test(u) && !/^$/.test(u))) console.log('  note: the page itself tried supabase (blocked, as in every page test): ' + blocked.length);
  await b.close(); srv.close(); done();
})();
function done() { console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-xphist (pure model vs the real reward table, history from the save shape, no write path, Locker line, Home line clear of its neighbours, Stats sheet one tap, escaped text, read only, ?xphist=0 per tab)'); process.exit(f.length ? 1 : 0); }
