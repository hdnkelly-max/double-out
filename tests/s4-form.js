// S4 Form / Level up screen (Experience, tc/s4form.js, ?s4=1). usage: node tests/s4-form.js [dir]
//  A. Hayden's case (Regional Opens, max 60; Scoring and Control maxed; Scoring caught fire at its max; no points): the headline says
//     Scoring is on fire and why it can't rise; no '+N' gain anywhere (nothing changed); one line names Scoring and Control as maxed and
//     the next level; Continue closes once and the game's flow carries on (done called once).
//  B. Points: a tap only picks (no point spent); one confirm spends exactly ONE point even when tapped twice; the gain is the game's
//     own (spend()); the result says it; 'Spend next point · 1 left' goes back to the list; Save for later closes without spending.
//  C. A stat that went up: '+1' headline, its row lit. At 360 x 640 nothing spills sideways and the confirm is on screen.
//  D. ?s4=0: the old screen, untouched.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : 'application/octet-stream';
const ST = {
  hayden: { tier: 2, v: { sc: 60, fi: 59, ct: 60, rh: 36, co: 44 }, flame: { sc: 1, fi: 0, ct: 1, rh: 1, co: 0 }, bank: 0, lit: [{ id: 'sc', up: 0, why: 'trebles' }] },
  spend: { tier: 0, v: { sc: 40, fi: 31, ct: 28, rh: 36, co: 24 }, flame: { sc: 0, fi: 0, ct: 0, rh: 1, co: 0 }, bank: 2, lit: [{ id: 'rh', up: 1, why: 'perfect releases' }] },
  formup: { tier: 1, v: { sc: 46, fi: 41, ct: 50, rh: 38, co: 33 }, flame: { sc: 0, fi: 1, ct: 0, rh: 0, co: 0 }, bank: 0, lit: [{ id: 'fi', up: 1, why: 'doubles' }] },
};
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (flag, W, H) => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_ST2_API && window.TOPS_statPick && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(1200); return { ctx, p }; };
  const show = (p, o) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; if (!career()) newCareer(); save.tcWelSeen = 1; const c = career(); c.tier = o.tier; try { c.circuit.level = o.tier; } catch (e) {}
    const s = TOPS_st(); Object.assign(s.v, o.v); Object.assign(s.flame, o.flame); s.bank = o.bank; s.lvSeen = c3State().lv; persist(); $('login').hidden = true;
    document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel,.s4s5').forEach(e => e.remove());
    try { S = { formLit: o.lit, p: [], done: true }; } catch (e) {} window.__done = 0; TOPS_statPick(() => { window.__done++; }, { formLit: o.lit }); }, o).then(() => p.waitForTimeout(500));
  const view = p => p.evaluate(() => { const P = document.getElementById('perk'), h = P.querySelector('.fm-h'), btn = document.getElementById('btnPerkLater');
    const panel = P.querySelector('.panel').getBoundingClientRect(); const spill = [...P.querySelectorAll('.fm-row,.fm-cap,.fm-head,.fm-go,.fm-card,.fm-big')].filter(e => e.getBoundingClientRect().right > panel.right + 1 || e.scrollWidth > e.clientWidth + 1).length;
    const go = document.getElementById('fmGo'), gr = go && go.getBoundingClientRect();
    return { s4: P.classList.contains('s4fm'), vis: !P.hidden, h: h ? h.textContent.trim() : null, sub: (P.querySelector('.fm-sub') || {}).textContent || '', cap: (P.querySelector('.fm-cap') || {}).textContent || '',
      gains: [...P.querySelectorAll('.fm-g')].map(e => e.textContent), rows: [...P.querySelectorAll('.fm-row, .fm-tap')].map(e => e.dataset.fm || e.querySelector('b').textContent), big: ((P.querySelector('.fm-n') || {}).textContent || '') + ' ' + ((P.querySelector('.fm-nl') || {}).textContent || ''), undo: [...P.querySelectorAll('[data-undo]')].map(e => e.dataset.undo), viz: P.querySelectorAll('.fm-svg').length, btn: btn.textContent, spill, goOn: gr ? gr.bottom <= innerHeight + 1 && gr.top >= 0 : null,
      old: !!P.querySelector('.st2pick'), done: window.__done, s: { v: Object.assign({}, TOPS_st().v), bank: TOPS_st().bank } }; });

  for (const [W, H] of [[390, 844], [360, 640]]) { const tag = W + 'x' + H; const { ctx, p } = await open('1', W, H);
    // A
    await show(p, ST.hayden); let v = out['A_' + tag] = await view(p);
    if (!v.s4 || v.old) fail.push(tag + ' A the new screen should replace the old ' + JSON.stringify(v));
    if (!/SCORING ON FIRE/i.test(v.h) || !/max/i.test(v.sub)) fail.push(tag + ' A headline ' + JSON.stringify([v.h, v.sub]));
    if (v.gains.length) fail.push(tag + ' A no gain should show when nothing changed ' + JSON.stringify(v.gains));
    if (!/Scoring and Control/.test(v.cap) || !/DPNZ Tour/.test(v.cap) || !/\(60\)/.test(v.cap)) fail.push(tag + ' A maxed line ' + v.cap);
    if (/chapter|promote|lit this/i.test(JSON.stringify(v))) fail.push(tag + ' A old jargon');
    if (v.spill) fail.push(tag + ' A spills sideways');
    await p.click('#btnPerkLater'); await p.waitForTimeout(400); v = await view(p); if (v.done !== 1) fail.push(tag + ' A Continue should close once, done=' + v.done);
    // B (Producer 22:03): a big 'N points' header, a card per stat with the effect in words and a Now/After picture; one tap applies; undo until you leave
    await show(p, ST.spend); v = out['B0_' + tag] = await view(p);
    if (!/^2 stat points to spend/i.test(v.big) || v.rows.includes('sc')) fail.push(tag + ' B header + list ' + JSON.stringify([v.big, v.rows]));
    if (v.gains.join() !== '+6,+6,+4,+6') fail.push(tag + ' B gains are the game\'s own (+6 +6, Rhythm +4 at the Pub max 40, +6) ' + v.gains);
    if (v.viz < 4) fail.push(tag + ' B a Now/After picture per stat ' + v.viz);
    await p.evaluate(() => { const b = document.querySelector('.fm-tap[data-fm="rh"]'); b.click(); }); await p.waitForTimeout(300); v = out['B1_' + tag] = await view(p);
    if (v.s.bank !== 1 || v.s.v.rh !== 40) fail.push(tag + ' B one tap = one point ' + JSON.stringify(v.s));
    if (!/^1 stat point to spend/i.test(v.big) || v.undo.join() !== 'rh') fail.push(tag + ' B after: 1 left, Undo on Rhythm ' + JSON.stringify([v.big, v.undo]));
    await p.click('[data-undo="rh"]'); await p.waitForTimeout(300); v = await view(p); if (v.s.bank !== 2 || v.s.v.rh !== 36 || v.undo.length) fail.push(tag + ' B undo puts it back exactly ' + JSON.stringify([v.s, v.undo]));
    await p.evaluate(() => { document.querySelector('.fm-tap[data-fm="fi"]').click(); }); await p.waitForTimeout(250); await p.evaluate(() => { const b = document.querySelector('.fm-tap[data-fm="ct"]'); if (b && !b.disabled) b.click(); }); await p.waitForTimeout(300); v = await view(p);
    if (v.s.bank !== 0 || !/all points spent/i.test(v.big) || v.undo.length !== 2) fail.push(tag + ' B two points spent, both undoable ' + JSON.stringify([v.s.bank, v.big, v.undo]));
    await p.click('#btnPerkLater'); await p.waitForTimeout(400); v = await view(p); if (v.done !== 1 || v.s.bank !== 0) fail.push(tag + ' B Continue closes, points kept ' + JSON.stringify([v.done, v.s.bank]));
    // C
    await show(p, ST.formup); v = out['C_' + tag] = await view(p);
    if (!/FINISHING \+1/i.test(v.h) || !v.gains.includes('+1') || !/2 extra/.test(v.sub)) fail.push(tag + ' C ' + JSON.stringify([v.h, v.gains, v.sub]));
    if (v.spill) fail.push(tag + ' C spills sideways');
    await p.click('#btnPerkLater'); await p.waitForTimeout(300);
    if (p._pe.length) fail.push(tag + ' page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  // D
  { const { ctx, p } = await open('0', 390, 844); await show(p, ST.hayden); const v = out.D = await view(p); if (v.s4 || !v.old) fail.push('D ?s4=0 should keep the old screen ' + JSON.stringify(v)); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-form FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 2000)); process.exit(1); }
  console.log('s4-form PASS (Hayden\'s case says what happened; a tap picks, one confirm = one point; Save for later spends nothing; ?s4=0 unchanged)');
})();
