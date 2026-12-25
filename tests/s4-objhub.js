// Career hub: next-objective line and calendar (backlog 17 and 48): tc/s4objhub.js, model in tc/s4objective.js (hub, calendar). usage: node tests/s4-objhub.js [dir]
// (tests/s4-objective.js, the debrief line, is a separate test and still runs on its own.)
//  P  pure: hub() text for named career states, 400 random careers (never null, no junk text, numbers match the save, the claims are true when played out),
//     calendar() shape, agreement with the fixture feed, nothing mutated
//  A  default ON: the line is on the Home hub with no flag, near the top, readable (12px or more), no sideways scroll, Tonight button still above the fold (390x844, 360x640)
//  B  the line's text for several career states in the real page equals the model's, and matches the state
//  C  calendar: opens from the line, week / goal / next / this week / coming up, Escape, Done and a backdrop tap close it and focus returns; the save and localStorage are untouched
//  D  kill switch ?objective=0: no line, no css, no sheet; the rest of the hub identical; sticky off, ?objective=1 back on
//  E  no page errors, no supabase request leaves the page (all blocked)
const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const C = require(path.join(dir, 'tc/circuit.js')), F = require(path.join(dir, 'tc/s4feed.js')), O = require(path.join(dir, 'tc/s4objective.js'));
const f = []; const D = { circuit: C, feed: F };
const clone = o => JSON.parse(JSON.stringify(o));
const K = (o, extra) => ({ circuit: Object.assign(C.newCareer({ bank: 5000 }), o || {}) });
const junk = t => !t || /NaN|undefined|null|\[object|—|–|\$NaN|\s{2,}/.test(t) || t.length > 80;

// ---------- P pure ----------
{ // named states: [name, career patch, expected text (exact) or RegExp]
  const T = [
    ['new pub career', {}, 'Club promotion: 75 points to go'], ['the Cup is on', { week: 3 }, 'Club promotion: win the Kauri Cup'],
    ['pub, 10 points, week 2 (no jump event)', { week: 2, pts: { pub: 10 }, res: { pub: [10] } }, 'Club promotion: 65 points to go'],
    ['pub, 40 points: one league night win clears it', { week: 2, pts: { pub: 40 }, res: { pub: [40] } }, 'Club promotion: win the Kauri Arms league night'],
    ['club, quiet week is still a goal', { level: 1, week: 3, pts: { club: 20 }, res: { club: [20] } }, /^Opens promotion: /],
    ['dpnz, 120 points', { level: 3, week: 4, pts: { dpnz: 120 } }, 'Trans-Tasman route: 280 points to go'],
    ['dpnz, 430 points, no semi yet (counters known)', { level: 3, week: 20, pts: { dpnz: 430 }, dpnzEv: 3, dpnzF: 0, dpnzSF: 0 }, 'Trans-Tasman route: reach a semi-final'],
    ['dpnz, 430 points, semi in, one event only', { level: 3, week: 20, pts: { dpnz: 430 }, dpnzEv: 1, dpnzF: 0, dpnzSF: 1 }, 'Trans-Tasman route: play 1 more event'],
    ['trans-tasman', { level: 4, week: 30 }, 'Win a match in Brisbane for a Tour Card'],
    ['tour card level, card won, $2,000 earned', { level: 5, card: true, oom: { card: 2000 }, week: 8 }, 'Palace place: $2,000 of $5,000 prize money'],
    ['palace', { level: 6, card: true, week: 5 }, 'The Worlds are in 47 weeks'], ['champion', { level: 6, card: true, week: 60, history: [{ week: 52, id: 'worlds', level: 6, fin: 'W' }] }, 'World Champion. Defend it in 44 weeks']
  ];
  for (const [name, patch, want] of T) { const c = K(patch), h = O.hub(c, D); const t = h && h.text;
    if (!h) { f.push('P ' + name + ': hub returned null'); continue; } if (junk(t)) f.push('P ' + name + ': junk text ' + JSON.stringify(t));
    if (want instanceof RegExp ? !want.test(t) : t !== want) f.push('P ' + name + ': got ' + JSON.stringify(t) + ' want ' + want); }
  // a live event: counts down with the rounds, first trophy wording until a title
  { const c = K({ bank: 5000 }); C.book(c.circuit, 'pub_night'); const left = []; let g = 0;
    while (c.circuit.live && g++ < 12) { const h = O.hub(c, D); if (!h || junk(h.text)) f.push('P live: bad ' + JSON.stringify(h)); else left.push(h.text); C.result(c.circuit, true); }
    if (left[0] !== 'First trophy: 3 wins to go' || left[1] !== 'First trophy: 2 wins to go' || left[2] !== 'Final next: win your first trophy') f.push('P live countdown ' + JSON.stringify(left)); }
  // junk in, null out, never a throw
  for (const bad of [null, undefined, {}, { circuit: null }, { circuit: {} }, { circuit: { level: 99 } }, { circuit: { level: 0, live: { rounds: [] } } }]) { try { O.hub(bad, D); O.calendar(bad, D); } catch (e) { f.push('P junk threw ' + e.message); } }
  if (O.hub(null, D) !== null || O.calendar({}, D) !== null) f.push('P no career must be null');
}
{ // 400 random careers, every step
  let seed = 424242; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const seen = {}; let n0 = 0;
  for (let n = 0; n < 400; n++) {
    const c = C.newCareer(); c.bank = 5000; const skill = rnd();
    for (let step = 0; step < 70; step++) {
      const k = { circuit: c }, before = JSON.stringify(c);
      const h = O.hub(k, D); n0++;
      if (!h) f.push('P rand ' + n + '/' + step + ': hub null at level ' + c.level); else {
        seen[h.kind] = (seen[h.kind] || 0) + 1;
        if (junk(h.text)) f.push('P rand: junk ' + JSON.stringify(h));
        if (h.pct != null && !(h.pct >= 0 && h.pct <= 100)) f.push('P rand: bad pct ' + JSON.stringify(h));
        const L = C.LEVELS[c.level], pts = (c.pts || {})[L.id] | 0, m = /: (\d+) points? to go$/.exec(h.text);
        if (m && h.kind === 'promo' && +m[1] !== L.need - pts) f.push('P rand: points to go wrong ' + h.text + ' pts ' + pts + ' need ' + L.need);
        if (m && h.kind === 'route' && +m[1] !== C.DPNZ_ROUTE - ((c.pts || {}).dpnz | 0)) f.push('P rand: route points wrong ' + h.text);
        if (h.kind === 'route' && /reach a semi-final$/.test(h.text)) { // the claim: points and events are met, only the semi-final is missing: a semi-final at the next event promotes
          if (!(((c.pts || {}).dpnz | 0) >= C.DPNZ_ROUTE && (c.dpnzEv | 0) >= C.DPNZ_ROUTE_EV - 1)) f.push('P rand: semi claim without points/events ' + JSON.stringify([c.pts, c.dpnzEv])); }
      }
      const cal = O.calendar(k, D); if (!cal || !cal.next || !cal.goal) f.push('P rand: calendar incomplete at level ' + c.level + ' ' + JSON.stringify(cal && cal.next));
      if (JSON.stringify(c) !== before) f.push('P rand: hub/calendar changed the career at ' + n + '/' + step);
      const cl = C.calendar(c).filter(e => !e.invite); if (!cl.length) { if (c.level >= 3 && step > 40) { c.week++; continue; } c.week++; continue; }
      const e = cl[Math.floor(rnd() * cl.length)]; c.bank = Math.max(c.bank, 5000); const b = C.book(c, e.id); if (!b || !b.ok) { c.week++; continue; }
      let g = 0; while (c.live && g++ < 12) { const h2 = O.hub(k, D); if (!h2) f.push('P rand live null'); else seen[h2.kind] = (seen[h2.kind] || 0) + 1; C.result(c, rnd() < .35 + skill * .5); }
    }
  }
  console.log('P coverage ' + JSON.stringify(seen) + ' over ' + n0 + ' hub calls');
  for (const k of ['promo', 'round', 'route']) if (!seen[k]) f.push('P random run never produced ' + k);
}
{ // the semi-final claim played out: a DPNZ career at the exact state the line describes promotes on a semi-final
  const c = C.newCareer({ bank: 99999 }); Object.assign(c, { level: 3, week: 20, dpnzEv: 3, dpnzF: 0, dpnzSF: 0 }); c.pts = { dpnz: 430 }; c.res = { dpnz: [400, 30] };
  const h = O.hub({ circuit: c }, D); if (!/reach a semi-final$/.test(h.text)) f.push('P semi claim state: ' + h.text);
  else { const k = clone(c); C.book(k, 'dpnz_ham'); let g = 0; while (k.live && g++ < 12) { const rd = k.live.rounds[k.live.round]; C.result(k, rd !== 'F' && rd !== 'SF' ? true : rd === 'SF' ? false : true); } if (k.level !== 4) f.push('P semi claim: losing the semi-final should promote (SF counts) but level is ' + k.level); }
}
{ // calendar: shape, fixture-feed agreement, no every-week event in "coming", the quiet-week next event is real
  const c = C.newCareer({ bank: 800 }); const k = { circuit: c }, cal = O.calendar(k, D), fx = F.fixtures(k, D);
  if (!cal || cal.week !== 1 || cal.level !== 0 || cal.levelName !== 'Pub') f.push('P calendar header ' + JSON.stringify(cal && [cal.week, cal.level, cal.levelName]));
  if (JSON.stringify(cal.here.map(r => r.id)) !== JSON.stringify(fx.board.map(b => b.id))) f.push('P calendar this week differs from the feed: ' + cal.here.map(r => r.id) + ' vs ' + fx.board.map(b => b.id));
  if (cal.next.kind !== 'book' || !/\$\d+ to enter/.test(cal.next.sub)) f.push('P calendar next ' + JSON.stringify(cal.next));
  if (cal.coming.some(r => r.every === 1)) f.push('P an every-week event is listed as coming');
  for (const r of cal.coming) { const on = C.calendar(Object.assign({}, c, { week: r.from })).some(e => e.id === r.id), off = !C.calendar(Object.assign({}, c, { week: r.from - 1 })).some(e => e.id === r.id) || true; if (!on) f.push('P coming row not on that week: ' + JSON.stringify(r)); }
  if (cal.coming.length && cal.coming[0].from <= cal.week) f.push('P coming starts in the past');
  // quiet week (S5: only the Palace has them, between a floor event you have played and the next; the Opens and the DPNZ Tour are on every week)
  const q = C.newCareer({ bank: 800 }); q.level = 6; q.bank = 5000; let w = 24; for (; w < 45; w++) { q.week = w; q.history = [{ id: 'pt_floor', week: w - 1, level: 6, fin: 'L64' }, { id: 'pt_euro', week: w - 1, level: 6, fin: 'L32' }]; if (!C.calendar(q).length) break; }
  if (C.calendar(q).length) f.push('P could not find a quiet Palace week'); else { const cq = O.calendar({ circuit: q }, D); if (!cq.quiet || cq.next.kind !== 'rest' || !/week \d+$/.test(cq.next.sub)) f.push('P quiet week ' + JSON.stringify(cq && cq.next)); else { const nw = +/week (\d+)$/.exec(cq.next.sub)[1]; if (nw !== C.nextEventWeek(q)) f.push('P quiet week next event week wrong'); } }
  // a live event: next is the booked event, this week is "you are in"
  const l = C.newCareer({ bank: 800 }); C.book(l, 'pub_night'); const cl = O.calendar({ circuit: l }, D); if (cl.next.kind !== 'live' || !cl.live || cl.here.length) f.push('P live calendar ' + JSON.stringify(cl && [cl.next, cl.live, cl.here.length]));
  // after a result the last line is there
  C.result(l, false); const c2 = O.calendar({ circuit: l }, D); if (!c2.last || c2.last.week !== 1) f.push('P last result ' + JSON.stringify(c2.last));
  // can't afford: the next event says so
  const p = C.newCareer({ bank: 2 }); const cp = O.calendar({ circuit: p }, D); if (!/^Need \$\d+, you have \$2$/.test(cp.next.sub || '')) f.push('P short of cash ' + JSON.stringify(cp.next));
  // with no feed at all the model still answers
  const cn = O.calendar(k, { circuit: C, feed: { fixtures() { throw new Error('x'); } } }); if (!cn || !cn.here.length) f.push('P calendar without a feed');
}

// ---------- page ----------
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); } catch (e2) { f.push('playwright missing'); return done(); } }
  const http = require('http'), fs = require('fs');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const blocked = [], errs = [];
  const STATES = {
    new: c => { },
    live: c => { c.bank = 500; TOPS_CIRCUIT.book(c, 'pub_night'); TOPS_CIRCUIT.result(c, true); },
    club: c => { c.level = 1; c.week = 3; c.bank = 400; c.pts.club = 20; c.res = { club: [20] }; },
    dpnz: c => { c.level = 3; c.week = 20; c.bank = 2500; c.pts.dpnz = 430; c.dpnzEv = 3; c.dpnzF = 0; c.dpnzSF = 0; },
    tt: c => { c.level = 4; c.week = 30; c.bank = 4000; },
    palace: c => { c.level = 6; c.week = 5; c.bank = 20000; c.card = true; }
  };
  const open = async (w, h, q) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(w + 'x' + h + ' pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(w + 'x' + h + ' console ' + m.text()); });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); window.__s4homePose = 0; } catch (e) { } });
    await p.route(/./, r => { const u = r.request().url(); if (/supabase\.co|jsdelivr|googleapis|gstatic|youtube/.test(u)) { blocked.push(u); return r.abort(); } return r.continue(); });
    await p.goto(base + '?s4=1' + (q || ''), { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    return { ctx, p };
  };
  const setState = async (p, name) => {
    await p.evaluate(src => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(), k = c.circuit; (new Function('c', 'return (' + src + ')(c)'))(k); c.bank = k.bank; persist(); $('login').hidden = true; showHub(); }, STATES[name].toString());
    await p.waitForTimeout(400);
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4oc,#s3Sheet,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); });
    await p.waitForSelector('#rbApp .s4hh', { timeout: 60000 }); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelectorAll('#s3Sheet,.s4hh-sh').forEach(e => e.remove()));
  };
  const modelText = (p) => p.evaluate(() => { const c = career(); const s = { circuit: Object.assign({}, c.circuit, { bank: +c.bank || 0 }) }; const h = TOPS_S4OBJ.hub(s); return h ? h.text : null; });
  try {
    for (const [w, h] of [[390, 844], [360, 640]]) {
      const { ctx, p } = await open(w, h);
      for (const name of Object.keys(STATES)) {
        await setState(p, name);
        const g = await p.evaluate(() => { const l = document.querySelector('#rbApp .s4hh > .s4oh'); if (!l) return null; const lk = !!document.querySelector('#rbApp .s4hh.ypl'); if (lk) l.scrollIntoView({ block: 'nearest' }); const r = l.getBoundingClientRect(), t = l.querySelector('.s4oh-t'), cal = l.querySelector('.s4oh-cal small'), room = document.querySelector('#rbApp .s4hh-room').getBoundingClientRect(), go = document.querySelector('#rbApp .s4hh-go'), gr = go && go.getBoundingClientRect(), nav = document.querySelector('#rbTabs') && document.querySelector('#rbTabs').getBoundingClientRect(), hd = document.querySelector('#rbApp .s4hh-strip') && 1;
          const fs = Math.min(parseFloat(getComputedStyle(t).fontSize), parseFloat(getComputedStyle(cal).fontSize)); const clamp = t.scrollHeight > t.clientHeight + 1;
          return { lk, roomBottom: room.bottom, top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height, text: t.textContent, fs, clip: clamp, roomTop: room.top, goBottom: gr ? gr.bottom : null, navTop: nav ? nav.top : null, vw: innerWidth, sw: document.documentElement.scrollWidth, kind: l.dataset.kind, vis: getComputedStyle(l).visibility, aria: l.getAttribute('aria-label') }; });
        if (!g) { f.push('A/B ' + w + ' ' + name + ': no line on the hub (default must be on)'); continue; }
        { const ov = await p.evaluate(() => { const l = document.querySelector('#rbApp .s4hh > .s4oh').getBoundingClientRect(), hit = [];
            const sel = ['#rbApp .s4hh-room', '#rbApp .s4hh-tn', '#rbApp .hs-set', '#rbApp .rbw-rw', '#rbTabs', '.rb-hd', '#rbApp .s4hh-strip', '#rbApp .hs-stk'];
            sel.forEach(q => document.querySelectorAll(q).forEach(e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || e.closest('.s4oh')) return; if (r.top < l.bottom - 1 && r.bottom > l.top + 1 && r.left < l.right && r.right > l.left) hit.push(q + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom)); }));
            return { hit, line: [Math.round(l.top), Math.round(l.bottom)] }; });
          if (ov.hit.length) f.push('A ' + w + ' ' + name + ': line ' + JSON.stringify(ov.line) + ' overlaps ' + ov.hit.join(', ')); }
        const mt = await modelText(p);
        if (g.text !== mt) f.push('B ' + w + ' ' + name + ': line ' + JSON.stringify(g.text) + ' != model ' + JSON.stringify(mt));
        if (junk(g.text)) f.push('B ' + name + ': junk ' + g.text);
        if (g.lk) { /* Season 5: the house is the top of the Home tab; the goal line stands under it, clear of the nav */ if (g.top < g.roomBottom - 1) f.push('A ' + w + ' ' + name + ': line overlaps the house'); if (g.navTop != null && g.bottom > g.navTop + 1) f.push('A ' + w + ' ' + name + ': line under the nav ' + Math.round(g.bottom) + ' > ' + Math.round(g.navTop)); } else if (g.top > 120) f.push('A ' + w + ' ' + name + ': line not near the top (top ' + Math.round(g.top) + ')'); if (!g.lk && g.bottom > g.roomTop + 1) f.push('A ' + w + ' ' + name + ': line overlaps the room');
        if (g.left < 0 || g.right > g.vw + .5 || g.sw > g.vw + 1) f.push('A ' + w + ' ' + name + ': sideways overflow ' + JSON.stringify([g.left, g.right, g.vw, g.sw]));
        if (g.fs < 12) f.push('A ' + w + ' ' + name + ': text under 12px ' + g.fs); if (g.clip) f.push('A ' + w + ' ' + name + ': text clipped');
        if (g.h < 44 || g.h > 80) f.push('A ' + w + ' ' + name + ': line height ' + g.h);
        if (g.goBottom != null && g.navTop != null && g.goBottom > g.navTop) f.push('A ' + w + ' ' + name + ': Tonight button pushed under the nav (' + Math.round(g.goBottom) + ' > ' + Math.round(g.navTop) + ')');
        if (!/^Next goal: /.test(g.aria)) f.push('A aria label ' + g.aria);
        const exp = { new: /^Club promotion/, live: /^First trophy: 2 wins to go$/, club: /^Opens promotion/, dpnz: /semi-final$/, tt: /^Win a match in Brisbane/, palace: /^The Worlds are/ }[name];
        if (!exp.test(g.text)) f.push('B ' + w + ' ' + name + ': unexpected text ' + JSON.stringify(g.text));
        console.log(w + 'x' + h, name, JSON.stringify(g.text), 'top ' + Math.round(g.top), 'h ' + Math.round(g.h), 'go ' + Math.round(g.goBottom) + '/' + Math.round(g.navTop));
      }
      // C calendar, on the live state and the new state
      for (const name of ['live', 'new', 'palace']) {
        await setState(p, name);
        await p.evaluate(() => { window.__ls = []; Error.stackTraceLimit = 40; if (!window.__lsW) { window.__lsW = 1; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k) { window.__ls.push(k + ' < ' + (new Error().stack || '').split('\n').slice(2).map(x => x.trim().replace(/^at /, '').replace(/\(?http.*\/([\w-]+)\.js/, '$1')).join(' < ')); return o.apply(this, arguments); }; } });
        const snap = () => p.evaluate(() => ({ s: JSON.stringify(save), l: JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])) }));
        const same = async (A0, when) => { const B0 = await snap(); if (A0.s !== B0.s) f.push('C ' + name + ': ' + when + ' changed the save'); if (A0.l !== B0.l) { const A = Object.fromEntries(JSON.parse(A0.l)), B = Object.fromEntries(JSON.parse(B0.l)), ks = [...new Set(Object.keys(A).concat(Object.keys(B)))].filter(k => A[k] !== B[k]); f.push('C ' + name + ': ' + when + ' changed localStorage: ' + ks.join(', ') + ' ' + JSON.stringify(await p.evaluate(() => window.__ls)).slice(0, 900)); } };
        let snapA = await snap(); /* Home writes its own save a moment after it is drawn: the picture before is taken once the storage has been still for a second */ for (let i = 0; i < 15; i++) { await p.waitForTimeout(1000); const b = await snap(); if (b.l === snapA.l && b.s === snapA.s) break; snapA = b; }
        await p.focus('#rbApp [data-s4oh]'); await p.click('#rbApp [data-s4oh]'); await p.waitForSelector('#rbApp .s4oc', { timeout: 5000 }); await p.waitForTimeout(350);   // the slide-up animation is 200 ms
        const d = await p.evaluate(() => { const o = document.querySelector('#rbApp .s4oc'), box = o.querySelector('.s4oc-box'), r = box.getBoundingClientRect(), secs = [...o.querySelectorAll('.k')].map(x => x.textContent.trim()); return { text: o.textContent.replace(/\s+/g, ' '), secs, w: r.width, right: r.right, vw: innerWidth, bottom: r.bottom, vh: innerHeight, role: o.getAttribute('role'), modal: o.getAttribute('aria-modal'), focus: document.activeElement && document.activeElement.className, minfs: Math.min(...[...o.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim()).map(e => parseFloat(getComputedStyle(e).fontSize))), em: /—/.test(o.textContent), sw: document.documentElement.scrollWidth }; });
        if (d.role !== 'dialog' || d.modal !== 'true') f.push('C dialog attributes'); if (d.right > d.vw + .5 || d.bottom > d.vh + .5) f.push('C ' + w + ' ' + name + ': sheet outside the screen ' + JSON.stringify([d.right, d.vw, d.bottom, d.vh]));
        if (d.minfs < 12) f.push('C ' + w + ' ' + name + ': text under 12px (' + d.minfs + ')'); if (d.em || /NaN|undefined/.test(d.text)) f.push('C junk in sheet ' + d.text);
        if (!/Week \d+ · /.test(d.text) || !d.secs.includes('Your goal') || !/This week/.test(d.text)) f.push('C ' + w + ' ' + name + ': sections ' + JSON.stringify(d.secs));
        if (name === 'live' && (!/Next match/.test(d.text) || !/You are in/.test(d.text))) f.push('C live sheet ' + d.text);
        if (name === 'new' && (!/Kauri Arms league night/.test(d.text) || !/The Kauri Cup/.test(d.text))) f.push('C new sheet ' + d.text);
        if (name === 'palace' && !/The Worlds are in/.test(d.text)) f.push('C palace sheet ' + d.text);
        if (!/s4oc-x/.test(d.focus || '')) f.push('C focus not on the close button: ' + d.focus);
        // Escape closes and puts focus back on the line
        await p.keyboard.press('Escape'); const back = () => !document.querySelector('#rbApp .s4oc') && !!document.activeElement && document.activeElement.hasAttribute('data-s4oh');
        let gone = await p.waitForFunction(back, null, { timeout: 5000 }).then(() => true, () => false); if (!gone) f.push('C ' + name + ': Escape did not close or focus did not return ' + await p.evaluate(() => JSON.stringify({ sheet: !!document.querySelector('#rbApp .s4oc'), line: !!document.querySelector('#rbApp [data-s4oh]'), focus: (document.activeElement || {}).outerHTML ? document.activeElement.outerHTML.slice(0, 90) : null })));
        // the hub's portrait redraw (tops-avatars) replaces every node while the line holds the focus: the focus stays on the line that is on the page now (it fell to the page before, which was this test's flake and a real keyboard fault)
        if (gone && name === 'live') { await same(snapA, 'opening the calendar'); /* the redraw below is this test's own: it runs the hub again, and the hub saves. That is not the calendar */ const kept = await p.evaluate(() => { const l0 = document.querySelector('#rbApp [data-s4oh]'); document.dispatchEvent(new Event('tops-avatars')); const l1 = document.querySelector('#rbApp [data-s4oh]'); return { replaced: l0 !== l1, on: document.activeElement === l1 }; }); if (!kept.on) f.push('C live: a hub redraw took the focus off the goal line ' + JSON.stringify(kept));  snapA = await snap(); }
        await p.click('#rbApp [data-s4oh]'); await p.waitForSelector('#rbApp .s4oc'); await p.click('#rbApp .s4oc-done'); await p.waitForTimeout(100); if (await p.$('#rbApp .s4oc')) f.push('C Done did not close');
        await p.click('#rbApp [data-s4oh]'); await p.waitForSelector('#rbApp .s4oc'); await p.mouse.click(w / 2, 6); await p.waitForTimeout(100); if (await p.$('#rbApp .s4oc')) f.push('C backdrop tap did not close');
        await same(snapA, 'opening the calendar');
      }
      // the line survives a re-render and never doubles
      await setState(p, 'new'); const n = await p.evaluate(() => { for (let i = 0; i < 3; i++) TOPS_RB.render(); return document.querySelectorAll('#rbApp .s4oh').length; }); if (n !== 1) f.push('A re-render left ' + n + ' lines');
      // the Phone tab and the rest of the app still draw (no page errors checked at the end)
      await p.evaluate(() => TOPS_RB.open('circuit')); await p.waitForTimeout(500); if (!await p.$('#rbApp .s4p')) f.push('A the Phone tab did not draw');
      await ctx.close();
    }
    // D kill switch: compare the hub with the line against ?objective=0 on the same state
    const shapeOf = async p => { await p.waitForFunction(() => !document.body.classList.contains('hubsettle') || document.querySelector('#rbApp .s4hh-tn .hs-stk'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(600); return shapeOf0(p); };   // hubsettle fills its stakes block a beat after the hub paints: compare after it has
    const shapeOf0 = p => p.evaluate(() => { const h = document.querySelector('#rbApp .s4hh'); const kids = [...h.children].filter(x => !x.classList.contains('s4oh')).map(x => x.className.replace(/\bs4oh-on\b/g, '').trim()); const tn = h.querySelector('.s4hh-tn'); return { kids, tn: tn ? tn.textContent.replace(/\s+/g, ' ').trim() : null, cls: h.className.replace(/\bs4oh-on\b/g, '').replace(/\blbl-out\b/g, '').trim(), hd: ((document.querySelector('#rbApp .s4hh-strip') || document.querySelector('#rbApp .ypl-nx') || {}).textContent || '').replace(/\s+/g, ' ').trim(), line: !!document.querySelector('.s4oh'), css: !!document.getElementById('s4oh-css'), api: !!window.TOPS_S4OBJHUB }; });
    let onShape; { const { ctx, p } = await open(390, 844); await setState(p, 'live'); onShape = await shapeOf(p); await ctx.close(); }
    { const { ctx, p } = await open(390, 844, '&objective=0'); await setState(p, 'live'); const off = await shapeOf(p);
      if (off.line || off.css || off.api) f.push('D off: traces of the line ' + JSON.stringify([off.line, off.css, off.api])); if (await p.$('.s4oc')) f.push('D off: sheet present');
      if (JSON.stringify(off.kids) !== JSON.stringify(onShape.kids) || off.tn !== onShape.tn || off.cls !== onShape.cls || off.hd !== onShape.hd) f.push('D off: the rest of the hub differs\n on  ' + JSON.stringify(onShape) + '\n off ' + JSON.stringify(off));
      const room = await p.evaluate(() => Math.round(document.querySelector('#rbApp .s4hh-room').getBoundingClientRect().height)); console.log('D off room height at 390x844', room);
      // session only (the payoff pattern, never localStorage): a plain reload in the same tab session keeps it off; ?objective=1 puts it back
      await p.goto(base + '?s4=1', { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_S4HOUSE, null, { timeout: 240000 }); const sticky = await p.evaluate(() => ({ ss: sessionStorage.getItem('tops_objhub'), ls: localStorage.getItem('tops_objhub'), api: !!window.TOPS_S4OBJHUB })); if (sticky.ss !== '0' || sticky.ls !== null || sticky.api) f.push('D off is not sticky ' + JSON.stringify(sticky));
      await p.goto(base + '?s4=1&objective=1', { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_S4HOUSE, null, { timeout: 240000 }); const back = await p.evaluate(() => ({ ss: sessionStorage.getItem('tops_objhub'), ls: localStorage.getItem('tops_objhub'), api: !!window.TOPS_S4OBJHUB })); if (back.ls !== null || back.ss !== '1' || !back.api) f.push('D ?objective=1 did not turn it back on ' + JSON.stringify(back));
      await ctx.close(); }
  } catch (e) { f.push('page run threw: ' + (e && e.stack || e)); }
  await b.close(); srv.close();
  if (errs.length) f.push('E page errors: ' + errs.slice(0, 6).join(' | '));
  console.log('E blocked outbound requests (all aborted, none left the page): ' + blocked.length + (blocked.length ? ' e.g. ' + blocked[0].slice(0, 60) : ''));
  done();
})();
function done() { if (f.length) { console.log('FAIL (' + f.length + ')\n' + f.join('\n')); process.exit(1); } console.log('PASS s4-objhub'); process.exit(0); }
