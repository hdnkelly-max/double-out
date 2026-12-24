// Smallphone pad gate: on the match screen at 360x640 and 390x844 (with a 47 top / 34 bottom safe area), nothing the smallphone layer adds may cover or
// clip the pull pad or the board. For the pad (centre and four inner points) and the board (a point in the board area) the topmost element at that
// point (document.elementFromPoint) must be the pad / the scene, the pad box must sit inside the viewport and clear of the bottom inset, and three
// press / release cycles on the pad must each start a pull (the pad is forced ready the way tests/s4-padtruth.js does: intro closed, noPullUntil 0).
// The same run with ?smallphone=0 is taken first as the reference: the pad and board must be reachable there too (so a failure is the feature's, not the harness's).
// It also fires the winning-double stamp and the 180 ribbon (tc/s4payoff.js) and checks both are inside the safe area, the width and above the pad.
// usage: node tests/smallphone-pad.js [dir]
const { chromium } = require('playwright'); const path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const fails = []; const TOP = 47, BOT = 34;
const H_ = `window.__w = ms => new Promise(r => setTimeout(r, ms)); window.__pad = document.getElementById('pullPad');
  window.__down = id => __pad.dispatchEvent(new PointerEvent('pointerdown', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true }));
  window.__up = id => __pad.dispatchEvent(new PointerEvent('pointerup', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true }));
  window.__starts = 0; if (!window.__sp) { window.__sp = startPull; startPull = function () { const was = S && S.pulling; const r = window.__sp.apply(this, arguments); if (S && S.pulling && !was) window.__starts++; return r; }; }
  window.__reset = async () => { if (S.bull) { S.bull = null; S.cur = 0; startTurn(); await __w(300); } S.noPullUntil = 0; S.busy = false; if (S.pulling) cancelPull(); PADQ.off(); await __w(150); };`;
async function run(b, W, H, off) {
  const tag = `${W}x${H}${off ? ' (?smallphone=0)' : ''}`;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await ctx.route(/supabase\.co|jsdelivr|googleapis|gstatic|cdnjs|youtube|ytimg/, r => r.abort());
  const SA = await require('./_safearea').safeArea(p, { top: TOP, bottom: BOT });
  await p.goto('file://' + dir + '/index.html?s4=1' + (off ? '&smallphone=0' : ''), { timeout: 120000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000); await SA.verify(p);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = 40; persist(); $('login').hidden = true; playNext(); });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && document.getElementById('pullPad'), null, { timeout: 120000 });
  await p.waitForFunction(() => document.getElementById('s4Intro'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500);
  await p.evaluate(() => { if (document.getElementById('s4Intro')) window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' })); });
  await p.waitForFunction(() => !document.getElementById('s4Intro'), null, { timeout: 8000 }).catch(() => fails.push(tag + ': intro did not close'));
  await p.waitForFunction(() => S && !S.busy && S.bull !== undefined, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500);
  await p.evaluate(H_); await p.evaluate(() => __reset());
  await p.waitForFunction(() => { const pad = document.getElementById('pullPad'); if (!pad) return false; const r = pad.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !document.body.classList.contains('lk-cine') && !!t && (t === pad || pad.contains(t)); }, null, { timeout: 30000 }).catch(() => {});   // the cinematic class can still hold the pad (opacity 0, no pointer events) on a fast box
  const g = await p.evaluate(([TOP, BOT]) => {
    const pad = document.getElementById('pullPad'), area = document.getElementById('pullArea'), sc = document.getElementById('scene'), W = innerWidth, H = innerHeight;
    const lab = e => e ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '') : 'null';
    const r = pad.getBoundingClientRect(), ra = area.getBoundingClientRect(), o = { pad: [r.left, r.top, r.right, r.bottom].map(Math.round), area: [ra.left, ra.top, ra.right, ra.bottom].map(Math.round), W, H };
    o.padVisible = r.width > 20 && r.height > 20 && getComputedStyle(pad).visibility !== 'hidden' && getComputedStyle(area).display !== 'none';
    o.padInView = r.left >= -1 && r.right <= W + 1 && r.top >= 0 && r.bottom <= H + 1; o.padClearOfInset = r.bottom <= H - BOT + 1;
    o.padHits = [[.5, .5], [.25, .25], [.75, .25], [.25, .75], [.75, .75]].map(([fx, fy]) => { const x = r.left + r.width * fx, y = r.top + r.height * fy, t = document.elementFromPoint(x, y); return { at: [Math.round(x), Math.round(y)], top: lab(t), ok: !!t && (t === pad || pad.contains(t) || t.contains(pad) && (t === area || area.contains(t))) }; });
    // the board: the middle of the band between the header and the pad area, where the dartboard is drawn
    const by = (96 + ra.top) / 2, bx = W / 2, bt = document.elementFromPoint(bx, by); o.board = { at: [Math.round(bx), Math.round(by)], top: lab(bt), ok: !!bt && (bt === sc || bt.contains(sc) || /^(scene|aim|hud)/.test(bt.id || '')) };
    return o; }, [TOP, BOT]);
  const cyc = await p.evaluate(async () => { const out = []; for (let i = 0; i < 3; i++) { await __reset(); const s0 = __starts; __down(70 + i); await __w(120); const pulling = !!S.pulling; __up(70 + i); await __w(250); out.push({ started: __starts - s0, pulling }); } return out; });
  // the payoff overlays (backlog 12/13, tc/s4payoff.js): the winning-double stamp and the 180 ribbon must sit inside the safe area, inside the width, and above the pad
  // the checkout pill (tc/s4checkout.js, #s4ck), when it is drawn in live play, must sit inside the safe area and the width
  const ck = await p.evaluate(async () => { await __reset(); S.cur = 0; if (!S.aim) S.aim = { x: 0, y: -100 }; await __w(900); const e = document.getElementById('s4ck'); if (!e || !e.classList.contains('ck-on')) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), e.textContent]; });
  if (ck) { if (ck[0] < 0 || ck[2] > g.W) fails.push(tag + ': checkout pill is past the side edge ' + ck); if (ck[1] < TOP - 1) fails.push(tag + ': checkout pill is under the notch / Dynamic Island (top ' + ck[1] + ')'); if (ck[3] > g.pad[1]) fails.push(tag + ': checkout pill reaches the pad'); }
  console.log(tag, 'checkout pill', JSON.stringify(ck));
  // reduced motion: the payoff elements then hold still (no scale-in, a plain fade), so their boxes are final from the first frame and do not depend on runner speed
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const pay = await p.evaluate(async () => { const o = { on: !!(window.TOPS_PAYOFF && TOPS_PAYOFF.on) }; if (!o.on) return o; const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
    // watch: log the element's box every 30 ms from the trigger until it is gone (or 8 s); the last box seen is the one judged. Never drawn = empty log.
    const watch = (sel, ms) => new Promise(res => { const log = [], t0 = Date.now(), id = setInterval(() => { const e = document.querySelector(sel); if (e) log.push([R(e), (e.textContent || '').trim()]); if ((log.length && !e) || Date.now() - t0 > ms) { clearInterval(id); res(log); } }, 30); });
    await __reset(); S.cur = 0; const w1 = watch('.s4py .py-dbl', 8000); TOPS_PAYOFF.win(40, ['D20'], true, true); const l1 = await w1; o.stamp = l1.length ? l1[l1.length - 1][0] : null; o.stampText = l1.length ? l1[l1.length - 1][1] : null; o.stampReads = l1.length;
    await __w(500); try { save.ach = {}; } catch (e) {} S.cur = 0; const w2 = watch('.s4py .py-rib', 8000); achVisit(0, { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }, 0); const l2 = await w2; o.rib = l2.length ? l2[l2.length - 1][0] : null; o.ribReads = l2.length; return o; });
  await p.emulateMedia({ reducedMotion: null });
  const sizeOK = (n, r) => { if (!r) { fails.push(tag + ': payoff ' + n + ' was not drawn'); return; } if (r[0] < 0 || r[2] > g.W) fails.push(tag + ': payoff ' + n + ' is past the side edge ' + r); if (r[1] < TOP - 1) fails.push(tag + ': payoff ' + n + ' is under the notch / Dynamic Island (top ' + r[1] + ')'); if (r[3] > g.H - BOT + 1) fails.push(tag + ': payoff ' + n + ' is inside the home-indicator inset'); /* 24 Dec (look-hud): the caller's line sits in the dock, under the pad: over it or under it is clear */ if (r[3] > g.pad[1] && r[1] < g.pad[3]) fails.push(tag + ': payoff ' + n + ' reaches the pad (bottom ' + r[3] + ' over pad top ' + g.pad[1] + ')'); };
  if (pay.on) { sizeOK('stamp', pay.stamp); sizeOK('180 ribbon', pay.rib); }
  console.log(tag, 'payoff', JSON.stringify(pay));
  console.log(tag, JSON.stringify(g), JSON.stringify(cyc), pe.length ? 'pageerrors ' + pe.slice(0, 2) : '');
  if (!g.padVisible) fails.push(tag + ': pad not visible');
  if (!g.padInView) fails.push(tag + ': pad box outside the viewport ' + g.pad);
  if (!g.padClearOfInset) fails.push(tag + ': pad box reaches into the home-indicator inset (bottom ' + g.pad[3] + ' of ' + g.H + ')');
  g.padHits.filter(x => !x.ok).forEach(x => fails.push(tag + ': pad point ' + x.at + ' is covered by ' + x.top));
  if (!g.board.ok) fails.push(tag + ': board point ' + g.board.at + ' is covered by ' + g.board.top);
  cyc.forEach((c, i) => { if (c.started < 1) fails.push(tag + ': press/release cycle ' + (i + 1) + ' did not start a pull'); });
  await ctx.close();
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  for (const [W, H] of [[360, 640], [390, 844]]) { await run(b, W, H, true); await run(b, W, H, false); }
  await b.close(); console.log(fails.length ? 'smallphone-pad FAIL:\n  ' + fails.join('\n  ') : 'smallphone-pad PASS'); process.exit(fails.length ? 1 : 0);
})();
