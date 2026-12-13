// (rel notes: tc/s4bustleg.js adds chips and a first-bust note to the bust cue by default; this test runs with it on, as shipped.)
// Release-candidate coexistence (hud, loop, queue, ring, decider, bust all default on): in a real Pub night deciding leg the DECIDING LEG banner, the timing-ring hint
// and the bust cue never overlap each other, with the banner still up when a bust lands (the worst case) and with a later bust once it has gone.
// usage: node tests/s4-coexist.js [dir]   (VW=390 VH=844 default, VW=360 VH=640; COEX_SHOTS=dir for pngs)
const path = require('path'); const fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
const SHOT = process.env.COEX_SHOTS || ''; const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: VW, height: VH } }); const p = await ctx.newPage(); const errs = []; let supa = 0; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
  await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1' + (process.env.COEX_QS || '')); await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TOPS_CIRCUIT, null, { timeout: 180000 }); await p.waitForTimeout(1200);
  out.flags = await p.evaluate(() => ({ decider: !!(window.TOPS_DECIDER && TOPS_DECIDER.on()), bust: !!(window.TOPS_BUST && TOPS_BUST.on), ring: !!document.getElementById('ring-css') || null, queue: !!(window.TOPS_QUEUE && TOPS_QUEUE.on), hud: document.documentElement.classList.contains('hud2'), loop: !!(window.TOPS_LOOPFIX && TOPS_LOOPFIX.on) }));
  out.start = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {};
    newCareer(); const c = career(), cc = c.circuit; c.bank = 1e6; Object.assign(cc, { level: 0, week: 3 }); c.tier = cc.level; persist(); const r = TOPS_S3.book('pub_night'); if (!r.ok) return { err: r };
    TOPS_S3._playNow(); return { ok: true, bestOf: S.bestOf }; });
  const tap = () => p.evaluate(() => { const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); });
  const settle = async () => { for (let i = 0; i < 80; i++) { const s = await p.evaluate(() => !!(S && !S.bull && !S.busy && !document.getElementById('intro').classList.contains('show'))); if (s) return; await tap(); await p.waitForTimeout(150); } };
  await settle();
  await p.evaluate(() => { S.p[1].legs = 1; S.p[0].legs = 0; });
  for (let i = 0; i < 40; i++) { await p.evaluate(() => { if (S.bull) { if (S.cur === 0 && S.bull.me == null) { S.busy = true; land(0, 0); } return; } if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.p[0].score = 40; S.busy = true; land(0, -166); } }); await p.waitForTimeout(250); const l = await p.evaluate(() => S.p.map(q => q.legs)); if (l[0] === 1) break; await tap(); }
  // wait for the banner (first turn of the deciding leg)
  let ban = false; for (let i = 0; i < 200 && !ban; i++) { ban = await p.evaluate(() => !!document.getElementById('decBanner')); if (!ban) { await tap(); await p.waitForTimeout(40); } }
  out.banner = ban; if (!ban) f.push('no deciding-leg banner appeared');
  // overlap sampler: rects of the three things, every frame
  const install = () => p.evaluate(() => { window.__ov = { max: [], seen: { ban: 0, bust: 0, ring: 0 }, pairs: {} }; const R = e => { if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? [r.left, r.top, r.right, r.bottom] : null; };
    const hit = (a, b) => a && b && Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;
    window.__ovIv = setInterval(() => { const o = window.__ov; const bg = R(document.getElementById('s4bug')); if (bg) o.seen.bug = (o.seen.bug || 0) + 1; const ta = R(document.querySelector('.ach-t:not(.out)')); if (ta) o.seen.toast = (o.seen.toast || 0) + 1; const ba = R(document.getElementById('decBanner')), bu = R(document.querySelector('#bustCue:not([hidden]) .bc')), rg = R(document.querySelector('.pa-ringhint'));
      if (ba) o.seen.ban++; if (bu) o.seen.bust++; if (rg) o.seen.ring++; [['ban+bust', ba, bu], ['ban+ring', ba, rg], ['bust+ring', bu, rg], ['bust+toast', bu, ta], ['ban+bug', ba, bg], ['bust+bug', bu, bg], ['ring+bug', rg, bg]].forEach(([k, x, y]) => { if (hit(x, y)) o.pairs[k] = (o.pairs[k] || 0) + 1; });
      if (bu) { o.cue = o.cue || []; if (o.cue.length < 40) o.cue.push([Math.round(performance.now() % 100000), bu.map(Math.round), getComputedStyle(document.documentElement).getPropertyValue('--lk-bw'), !!ba, (() => { const c = document.getElementById('bustCue'), r = c.getBoundingClientRect(), cs = getComputedStyle(c); return [Math.round(r.left), Math.round(r.width), cs.left, cs.width, cs.transform, c.className, getComputedStyle(c.firstChild).transform]; })()]); }
      if (ba && bu && !o.both) o.both = { ba, bu, rg }; }, 16); });
  await install();
  const clk = () => p.evaluate(() => (window.TOPS_BUST ? TOPS_BUST.clock().shownAt : 0));
  const bust = (score, dart) => p.evaluate(({ score, dart }) => { const me = S.p[0]; me.score = score; S.cur = 0; S.dart = dart; S.visit = dart === 3 ? [{ label: 'S1', v: 1, bust: false }, { label: 'S1', v: 1, bust: false }] : dart === 2 ? [{ label: 'S1', v: 1, bust: false }] : []; S.visitStart = score + (dart - 1); S.busy = false; S.aimLabel = 'T20'; S.turnN = (S.turnN || 0) + 10; if (typeof updateHud === 'function') try { updateHud(); } catch (e) {} land(0, -103, false); }, { score, dart });
  const shot = async n => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, n + '-' + VW + '.png') }); } };
  // A: bust while the banner is still up (dart 1: the ring hint is up too)
  out.bannerStillUp = await p.evaluate(() => !!document.getElementById('decBanner'));
  await settle().catch(() => {});
  // a real achievement toast (the one that reaches the cue's spot on a short phone) arrives with the bust
  await p.evaluate(() => { let h = document.getElementById('achToasts'); if (!h) { h = document.createElement('div'); h.id = 'achToasts'; h.className = 'ach-toasts'; document.body.appendChild(h); } const a = document.createElement('div'); a.className = 'ach-t'; a.innerHTML = '<div><small>Achievement unlocked</small><b>QA toast</b><span>Check out 100 or more</span></div>'; h.appendChild(a); });
  const c0 = await clk(); await bust(32, 1); await p.waitForTimeout(300); out.cueA = (await clk()) > c0; await shot('bust-with-banner'); out.a = await p.evaluate(() => JSON.parse(JSON.stringify(window.__ov)));
  await p.waitForTimeout(2200);
  // B: later bust on dart 3 once the banner has gone
  for (let i = 0; i < 60; i++) { if (!(await p.evaluate(() => !!document.getElementById('decBanner')))) break; await p.waitForTimeout(150); }
  await settle(); await p.evaluate(() => { window.__ov.seen = { ban: 0, bust: 0, ring: 0 }; window.__ov.both = null; });
  const c1 = await clk(); await bust(32, 3); await p.waitForTimeout(250); out.cueB = (await clk()) > c1;
  // the ring hint cannot coincide in a real deciding leg (first 2 darts ever only): force it on while the bust cue is up to prove the three do not collide anyway
  await p.evaluate(() => { const f = () => { try { save.totThrows = 0; } catch (e) {} const pa = document.getElementById('pullArea'); if (pa) { pa.classList.add('pulling'); pa.classList.remove('inwin'); } document.body.classList.add('ring-hint'); }; f(); window.__force = setInterval(f, 30); }); out.ringOk = await p.waitForFunction(() => { const e = document.querySelector('.pa-ringhint'); return !!e && +getComputedStyle(e).opacity >= .9 && e.getClientRects().length > 0; }, null, { timeout: 5000, polling: 50 }).then(() => true).catch(() => false); await p.waitForTimeout(250); await shot('bust-dart3-forced-ringhint'); await p.evaluate(() => clearInterval(window.__force)); out.b = await p.evaluate(() => JSON.parse(JSON.stringify(window.__ov)));
  await p.waitForTimeout(1500); await p.evaluate(() => clearInterval(window.__ovIv));
  await b.close();
  if (!out.flags.decider || !out.flags.bust || !out.flags.hud || !out.flags.queue || !out.flags.loop) f.push('defaults: ' + JSON.stringify(out.flags));
  if (!out.start.ok || out.start.bestOf !== 3) f.push('set up ' + JSON.stringify(out.start));
  for (const k of ['a', 'b']) { const o = out[k]; if (Object.keys(o.pairs).length) f.push(k + ': overlap ' + JSON.stringify(o.pairs)); if (k === 'a' && !o.seen.toast) f.push('a: the test toast never showed'); if (k === 'b' && !out.ringOk) f.push('b: the forced ring hint never rendered'); if (!(k === 'a' ? out.cueA : out.cueB)) f.push(k + ': the bust cue never showed (its own clock)'); }
  if (!out.bannerStillUp) f.push('note: the banner was already gone when the bust landed (case A did not test banner + bust)');
  out.supabaseAborted = supa;   // the page tries once at boot; the route aborts it, nothing leaves the box
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(JSON.stringify(out)); if (f.length) { console.log('FAIL\n' + f.join('\n')); process.exit(1); } console.log('PASS s4-coexist');
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
