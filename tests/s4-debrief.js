// Backlog 25 (debrief leads with what happened) and 26 (money shown with a purpose): tc/s4debrief.js, default ON, kill switch ?debrief=0.
// usage: node tests/s4-debrief.js [builtDir]
//  P pure (no browser): the lead sentence and the money captions over 20000 random matches: never contradicts the win flag, numbers equal the inputs, no NaN/undefined,
//    one short sentence, no em dash; the doubles fact is left out when the insight line shows; junk in gives null, never a throw; the off switch installs nothing.
//  A ?debrief=0: the debrief has none of the three new nodes (src behaviour).
//  B default on, won in a decider: lead under the score, above the board; prize caption and bank line read the game's own numbers.
//  C lost on the averages; lost on nothing special; a night with no prize money shows no money caption; a mid-event Circuit match says paid when the event ends.
//  D layout at 390x844 and 360x640: text 12px or more, inside the screen, no sideways scroll, clear of the Next match button; painted once only.
//  E no page error, no request leaves the machine (supabase.co and every other host aborted).
const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const D = require(path.join(dir, 'tc/s4debrief.js'));
const f = []; const ok = (c, m) => { if (!c && f.length < 40) f.push(m); };

// ---------- P pure ----------
{ let seed = 987654; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const names = ['DAVID', 'Lee', 'GENE', 'MVG', 'Mr. X', 'Gerwyn Price', 'O\'Neil', '', null];
  let seen = { decider: 0, outscored: 0, doubles: 0, t180: 0, hf: 0, every: 0, beat: 0, lostdec: 0, avg: 0, lostdbl: 0, lostall: 0, close: 0, took: 0 };
  for (let n = 0; n < 20000; n++) {
    const won = rnd() < .5, w = ri(1, 4), l = ri(0, w - 1), a = won ? w : l, b = won ? l : w, hasAvg = rnd() < .9, att = ri(0, 12);
    const o = { won, a, b, name: names[ri(0, names.length - 1)], avgA: hasAvg ? ri(300, 1100) / 10 : null, avgB: hasAvg ? ri(300, 1100) / 10 : null, coAtt: att, coHit: ri(0, att), t180: ri(0, 3), hf: rnd() < .3 ? ri(40, 170) : 0, ins: rnd() < .5 };
    const t = D.lead(o); if (t == null) { f.push('P no line for a valid match ' + JSON.stringify(o)); continue; }
    if (/NaN|undefined|null|\[object|—|–/.test(t)) f.push('P bad text: ' + t);
    if (t.length > 70 || /\n/.test(t) || (t.match(/\./g) || []).length > 2 && !/\d\.\d/.test(t)) f.push('P not one short sentence: ' + t);
    if (won && /^(You lost|The averages were close|.+ averaged .+ to your)/.test(t)) f.push('P win flagged as a loss: ' + t);
    if (!won && /^(You won|You beat|You out-scored|Your doubles won|You hit \d+ 180|A \d+ finish|You took every leg)/.test(t)) f.push('P loss flagged as a win: ' + t);
    if (o.ins && /darts at a double/.test(t)) f.push('P doubles fact repeated while the insight shows: ' + t);
    const nums = (t.replace(/\b180s?\b/g, '').match(/\d+(\.\d)?/g) || []).map(Number), allowed = [o.a, o.b, o.t180, o.hf, o.coAtt, Math.min(o.coHit, o.coAtt), o.avgA, o.avgB].filter(x => x != null).map(x => Math.round(x * 10) / 10);
    nums.forEach(x => { if (!allowed.some(y => Math.abs(y - x) < 1e-9)) f.push('P number not from the match: ' + x + ' in "' + t + '" ' + JSON.stringify(o)); });
    if (/decider/.test(t) && (Math.abs(a - b) !== 1 || Math.min(a, b) < 1)) f.push('P decider claimed on ' + a + '-' + b);
    if (/out-scored|averaged/.test(t) && o.avgA != null && Math.abs(o.avgA - o.avgB) < 3) f.push('P average gap claimed under 3: ' + t);
    if (/Your doubles won/.test(t) && !(o.coAtt >= 3 && o.coHit / o.coAtt >= .4)) f.push('P doubles claim not backed: ' + t);
    if (/a double\.$/.test(t) && !won && !(o.coAtt >= 4 && o.coHit / o.coAtt < .25)) f.push('P loss doubles claim not backed: ' + t);
    const k = /decider/.test(t) ? (won ? 'decider' : 'lostdec') : /out-scored/.test(t) ? 'outscored' : /Your doubles won/.test(t) ? 'doubles' : /180/.test(t) ? 't180' : /finish closed/.test(t) ? 'hf' : /took every leg|every leg/.test(t) ? (won ? 'every' : 'lostall') : /You beat/.test(t) ? 'beat' : /averaged/.test(t) ? 'avg' : /darts at a double/.test(t) ? 'lostdbl' : /close/.test(t) ? 'close' : 'took'; seen[k]++;
  }
  Object.keys(seen).forEach(k => { if (!seen[k]) f.push('P the random run never produced the "' + k + '" line (test is not covering it)'); });
  console.log('P coverage ' + JSON.stringify(seen));
  for (const bad of [null, undefined, {}, { won: true }, { won: true, a: 2, b: 2 }, { won: true, a: 1, b: 2 }, { won: false, a: 2, b: 1 }, { won: true, a: NaN, b: 1 }, 5, 'x']) { try { if (D.lead(bad) !== null) f.push('P junk gave a line: ' + JSON.stringify(bad)); } catch (e) { f.push('P lead threw on junk'); } }
  for (const bad of [null, undefined, {}, 5, { bank: 'x' }, { bank: NaN }]) { try { const c = D.captions(bad); if (c.why !== '' && !(bad && bad.earned)) f.push('P caption from nothing: ' + JSON.stringify(bad)); if (c.bank !== '') f.push('P bank line from junk: ' + JSON.stringify(bad)); } catch (e) { f.push('P captions threw on junk'); } }
  // captions
  const c1 = D.captions({ earned: 120, won: true, bank: 1500, debt: 0 }); ok(c1.why === 'Match earnings, added to your bank' && c1.bank === 'Bank now $1,500', 'P won caption ' + JSON.stringify(c1));
  const c2 = D.captions({ earned: 40, won: false, bank: 80, debt: 250 }); ok(c2.why === 'Match earnings, added to your bank' && c2.bank === 'Bank now $80 · $250 debt left', 'P lost caption ' + JSON.stringify(c2));
  const c3 = D.captions({ earned: 0, won: false, bank: 80 }); ok(c3.why === '', 'P no money, no caption ' + JSON.stringify(c3));
  const c4 = D.captions({ earned: 0, won: true, circuit: true, done: false }); ok(c4.why === 'Prize money, paid when the event ends', 'P mid-event caption ' + JSON.stringify(c4));
  const c5 = D.captions({ earned: 300, won: true, circuit: true, done: false }); ok(c5.why === 'Match earnings, added to your bank', 'P mid-event with money already paid ' + JSON.stringify(c5));
  const c6 = D.captions({ earned: 600, won: false, circuit: true, done: true }); ok(c6.why === 'Prize money, added to your bank', 'P finished event is prize money ' + JSON.stringify(c6));
  ok(D.nice('DAVID') === 'David' && D.nice('MVG') === 'MVG' && D.nice('Lee') === 'Lee' && D.nice('Mr. X') === 'Mr. X', 'P name tidy');
  // off = installs nothing: with the flag off and a document present the module creates, observes and listens to nothing; on, it does observe
  const vm = require('vm'), src = require('fs').readFileSync(path.join(dir, 'tc/s4debrief.js'), 'utf8');
  const run = qs => { let obs = 0, made = 0, ls = 0; const doc = { body: {}, addEventListener() { ls++; }, createElement() { made++; return {}; }, getElementById() { return null; } };
    const win = { location: { search: qs }, sessionStorage: { getItem() { return null; }, setItem() {} }, addEventListener() { ls++; } };
    vm.runInNewContext(src, { window: win, document: doc, URLSearchParams, MutationObserver: function () { obs++; this.observe = () => {}; } }); return { obs, made, ls, api: win.TOPS_S4DEBRIEF }; };
  const off = run('?debrief=0'), on = run('');
  ok(off.obs === 0 && off.made === 0 && off.ls === 0, 'P flag off still installed something ' + JSON.stringify(off));
  ok(on.obs === 1, 'P flag on did not observe ' + JSON.stringify(on));
}

// ---------- page ----------
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { f.push('playwright missing'); return done(); }
  const BASE = 'file://' + dir + '/index.html?s3=1&s4=1&bench=1';
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ext = [];
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await c.newPage(); p._pe = []; p.on('pageerror', e => { if (!/reading 'press'/.test(e.message)) p._pe.push(e.message); });   /* 'press' is the game's own error when the blocked supabase script is missing; it also fires with ?debrief=0 (case A), so it is not this module's */ p.on('requestfinished', r => { const u = r.url(); if (!/^(file:|data:|blob:|about:)/.test(u)) ext.push(u); });   /* attempts are aborted by the route below (the page asks for fonts and the supabase script); only one that completes counts */
    await c.route(u => !/^(file:|data:|blob:|about:)/.test(u.href), r => r.abort()); p.setDefaultTimeout(120000); return p; };
  const seed = async p => { await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); persist(); }); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5500); };
  // open the debrief the way the game does (result screen un-hidden) over a fabricated finished match
  const debrief = (p, cfg) => p.evaluate(async cfg => {
    document.querySelectorAll('.s3-wel').forEach(e => e.remove());
    const me = Object.assign({ name: 'H', disp: 'H', legs: 0, darts: 30, pts: 501, hf: 0, t180: 0, coAtt: 0, coHit: 0 }, cfg.me || {}), op = Object.assign({ name: 'DAVID', disp: 'DAVID', legs: 0, darts: 30, pts: 400, t180: 0, coAtt: 0, coHit: 0 }, cfg.op || {});
    const old = document.getElementById('s4deb'); if (old) old.remove();
    S = Object.assign(S && typeof S === 'object' ? S : {}, { p: [me, op], practice: false, log: [], won: me.legs > op.legs, s3: cfg.circuit ? { id: 'pub_night', round: 'QF' } : null, s3res: cfg.circuit ? { done: !!cfg.done } : null, mp: null, earned: cfg.earned });
    if (cfg.bank != null) career().bank = cfg.bank; career().debt = cfg.debt || 0;
    const r = document.getElementById('result'); r.hidden = true; await new Promise(z => setTimeout(z, 100)); r.hidden = false;
    for (let i = 0; i < 20 && !document.getElementById('s4deb'); i++) await new Promise(z => setTimeout(z, 150));
    for (let i = 0; i < 40 && cfg.wantBank && !document.querySelector('#s4deb .s4d-bk'); i++) await new Promise(z => setTimeout(z, 150));
    await new Promise(z => setTimeout(z, 500)); return !!document.getElementById('s4deb'); }, cfg);
  const read = p => p.evaluate(() => { const d = document.getElementById('s4deb'); if (!d) return { deb: false };
    const q = s => d.querySelector(s), t = s => { const e = q(s); return e ? e.textContent.trim() : null; }, box = s => { const e = q(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, fs = s => { const e = q(s); return e ? parseFloat(getComputedStyle(e).fontSize) : null; };
    return { deb: true, wh: t('.s4d-wh'), why: t('.s4d-why'), bk: t('.s4d-bk'), nWh: d.querySelectorAll('.s4d-wh').length, nWhy: d.querySelectorAll('.s4d-why').length, nBk: d.querySelectorAll('.s4d-bk').length,
      whBox: box('.s4d-wh'), whFs: fs('.s4d-wh'), whyFs: fs('.s4d-why'), bkFs: fs('.s4d-bk'), whyBox: box('.s4d-why'), bkBox: box('.s4d-bk'), goBox: box('#s4dGo'), h1Box: box('.s4d-h'), ins: t('.s4d-in'), figure: t('.s4d-pz b'),
      bankNow: career().bank, vw: innerWidth, vh: innerHeight, sx: document.documentElement.scrollWidth > innerWidth }; });
  const inside = (bx, vw, vh) => !bx || (bx[0] >= -1 && bx[2] <= vw + 1);
  const fmt = n => '$' + Math.round(n).toLocaleString('en-NZ');
  let p;
  // A kill switch
  p = await mk(390, 844); await p.goto(BASE + '&debrief=0', { waitUntil: 'domcontentloaded' }); await seed(p);
  ok(await debrief(p, { me: { legs: 2 }, op: { legs: 1 }, earned: 120, bank: 900 }), 'A no debrief');
  { const r = await read(p); ok(r.deb && !r.wh && !r.why && !r.bk, 'A ?debrief=0 still added nodes ' + JSON.stringify([r.wh, r.why, r.bk])); }
  ok(!p._pe.length, 'A page errors ' + p._pe.join(' | ')); await p.context().close();

  // B default on
  p = await mk(390, 844); await p.goto(BASE, { waitUntil: 'domcontentloaded' }); await seed(p);
  ok(await debrief(p, { me: { legs: 2 }, op: { legs: 1 }, earned: 120, bank: 900, wantBank: 1 }), 'B no debrief');
  { const r = await read(p);
    ok(r.wh === 'You won it in a decider against David.', 'B lead text ' + r.wh);
    ok(r.nWh === 1 && r.nWhy === 1 && r.nBk === 1, 'B painted more than once ' + [r.nWh, r.nWhy, r.nBk]);
    ok(r.why === 'Match earnings, added to your bank', 'B earnings caption ' + r.why);
    ok(r.figure === '$120', 'B the figure itself is the game\'s own ' + r.figure);
    ok(r.bk === 'Bank now ' + fmt(r.bankNow), 'B bank line ' + r.bk + ' vs ' + r.bankNow);
    ok(r.whBox && r.h1Box && r.whBox[1] >= r.h1Box[3] - 2, 'B lead sits under the heading ' + JSON.stringify([r.whBox, r.h1Box]));
    ok(r.whBox && r.goBox && r.whBox[3] <= r.goBox[1], 'B lead clear of Next match');
    ok(r.whyBox && r.bkBox && r.whyBox[3] <= r.bkBox[1] + 1, 'B money lines in order'); }
  // lost on the averages, no insight
  ok(await debrief(p, { me: { legs: 1, pts: 400 }, op: { legs: 3, pts: 520 }, earned: 40, bank: 80, debt: 250, wantBank: 1 }), 'C no debrief (loss)');
  { const r = await read(p); ok(/^David averaged \d+\.\d to your \d+\.\d\.$/.test(r.wh), 'C loss lead ' + r.wh); ok(r.why === 'Match earnings, added to your bank', 'C loss caption ' + r.why); ok(r.bk === 'Bank now $80 · $250 debt left', 'C bank + debt ' + r.bk); }
  // no money: no caption (the bank line may still show)
  ok(await debrief(p, { me: { legs: 3, pts: 450 }, op: { legs: 0, pts: 440 }, earned: 0, bank: 500, wantBank: 1 }), 'C no debrief (no money)');
  { const r = await read(p); ok(r.wh === 'You took every leg against David.', 'C whitewash lead ' + r.wh); ok(r.why === null, 'C a caption with no money ' + r.why); }
  // mid-event Circuit match: prize paid at the end
  ok(await debrief(p, { circuit: true, done: false, me: { legs: 2, pts: 450 }, op: { legs: 0, pts: 440 }, earned: 0, bank: 500, wantBank: 1 }), 'C no debrief (circuit)');
  { const r = await read(p); ok(r.why === 'Prize money, paid when the event ends', 'C mid-event caption ' + r.why); }
  ok(await debrief(p, { circuit: true, done: true, me: { legs: 2, pts: 450 }, op: { legs: 0, pts: 440 }, earned: 300, bank: 800, wantBank: 1 }), 'C no debrief (finished event)');
  { const r = await read(p); ok(r.why === 'Prize money, added to your bank', 'C finished-event caption ' + r.why); }
  // the bank line follows the game's bank: it moves after the first paint (a late payment) and the line shows the final figure
  await p.evaluate(() => { career().bank += 50; career().debt = 0; }); await p.waitForTimeout(2200);
  { const r = await read(p); ok(r.bk === 'Bank now ' + fmt(r.bankNow), 'C bank line stale after a late change: ' + r.bk + ' vs ' + r.bankNow); }
  ok(!p._pe.length, 'B page errors ' + p._pe.join(' | ')); await p.context().close();

  // D layout on two phones
  for (const [w, h] of [[390, 844], [360, 640]]) {
    p = await mk(w, h); await p.goto(BASE, { waitUntil: 'domcontentloaded' }); await seed(p);
    ok(await debrief(p, { me: { legs: 3, pts: 520, t180: 2 }, op: { legs: 1, pts: 430 }, earned: 1250, bank: 12500, debt: 1200, wantBank: 1 }), 'D no debrief ' + w);
    const r = await read(p), tag = 'D ' + w + 'x' + h + ': ';
    ok(r.wh && /^You out-scored David \d+\.\d to \d+\.\d on average\.$/.test(r.wh), tag + 'lead ' + r.wh);
    ok(r.whFs >= 12 && r.whyFs >= 12 && r.bkFs >= 12, tag + 'text under 12px ' + [r.whFs, r.whyFs, r.bkFs]);
    ok(inside(r.whBox, r.vw, r.vh) && inside(r.whyBox, r.vw, r.vh) && inside(r.bkBox, r.vw, r.vh), tag + 'outside the screen');
    ok(!r.sx, tag + 'sideways scroll');
    ok(r.whBox && r.goBox && r.whBox[3] <= r.goBox[1], tag + 'lead under the Next match button');
    ok(r.bk === 'Bank now ' + fmt(r.bankNow) + ' · $1,200 debt left', tag + 'bank ' + r.bk);
    ok(!p._pe.length, tag + 'page errors ' + p._pe.join(' | ')); await p.context().close();
  }
  ok(!ext.length, 'E requests left the machine: ' + ext.slice(0, 3).join(' '));
  await b.close(); done();
})().catch(e => { f.push('crash ' + (e && e.stack || e)); done(); });
function done() { if (f.length) { console.log('FAIL s4-debrief (' + f.length + ')\n' + f.join('\n')); process.exit(1); } console.log('s4-debrief OK'); process.exit(0); }
