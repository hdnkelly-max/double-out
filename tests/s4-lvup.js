// S4 level up (Experience, tc/s4lvup.js, ?s4=1). usage: node tests/s4-lvup.js [dir]   (~1 min)
//  A. A match that levels you up (11 -> 12): when the result screen shows, the level-up plays over it: the number ends on 12, the game's own
//     rewards are the tiles (the best one first, as the hero), the stat point is there, the next level's reward is teased; a first tap jumps
//     to the end, Continue closes it; the bank, level, XP and rewards don't change (it only shows what the game granted).  B. Big Stage holding the result (html.bs-hold): it waits, then plays.
//  C. Milestone (14 -> 15): the gold version.  D. Reduced motion: the end state, no confetti canvas.  E. No level gained: nothing.  F. ?s4=0: off.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : /\.glb$/.test(u) ? 'model/gltf-binary' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (flag, rm) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600); return { ctx, p }; };
  // the end of a match that took you from `from` to `to`: M.start as beginMatch records it, the game's rewards in v.unl, then the result screen
  const result = (p, from, to, hold) => p.evaluate(([from, to, hold]) => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true;
    document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); TOPS_RB.open('home');
    const v = C3.V3(); v.lv = from; v.xp = Math.round(C3.lvNeed(from) * .5); if (window.TOPS_S4LVUP) { TOPS_S4LVUP.M.start = { lv: from, xp: v.xp, need: C3.lvNeed(from) }; TOPS_S4LVUP.M.shown = null; }
    v.unl = []; for (let L = from + 1; L <= to; L++) { const r = Object.assign({ lv: L }, C3.rewardAt(L)); if (r.k === 'cash') { r.v = 120; r.n = '$120 bonus'; } v.unl.push(r); } if (window.__lvParts && window.TOPS_LVREW) v.unl = v.unl.map(x => Object.assign({ lv: x.lv }, TOPS_LVREW.at(x.lv, career().tier | 0))); v.lv = to; window.__bank = career().bank; window.__v3 = JSON.stringify(C3.V3());
    if (hold) document.documentElement.classList.add('bs-hold'); document.getElementById('rbApp').classList.add('rb-resmode'); }, [from, to, !!hold]);
  const st = p => p.evaluate(() => { const e = document.getElementById('s4Lvl'); if (!e) return null; return { num: (e.querySelector('.lv-num') || {}).textContent, mile: e.classList.contains('mile'), chase: e.classList.contains('chase'), tiles: [...e.querySelectorAll('.lv-tile')].map(t => [t.dataset.k, t.classList.contains('hero'), t.classList.contains('in')]), next: (e.querySelector('.lv-next') || {}).innerText || '', cf: !!e.querySelector('canvas.cf') }; });
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(100); } return false; };
  const reset = p => p.evaluate(() => { const e = document.getElementById('s4Lvl'); if (e) e.remove(); document.getElementById('rbApp').classList.remove('rb-resmode'); document.documentElement.classList.remove('bs-hold'); });

  { const { ctx, p } = await open('1');
    // A
    await result(p, 11, 12); if (!await until(p, () => !!document.getElementById('s4Lvl'), 3000)) fail.push('A the level-up should play over the result screen');
    await until(p, () => { const e = document.getElementById('s4Lvl'); return e && e.classList.contains('chase'); }, 7000); let s = out.A = await st(p);
    if (!s || s.num !== '12') fail.push('A should end on 12 ' + JSON.stringify(s));
    else { if (!s.tiles.length || !s.tiles[0][1] || s.tiles[0][0] !== 'flight') fail.push('A the flights (the game reward for 12) lead as the hero ' + JSON.stringify(s.tiles));
      if (!s.tiles.some(t => t[0] === 'point')) fail.push('A the stat point tile'); if (!/level 1[3-9]/i.test(s.next) || /cash bonus/i.test(s.next)) fail.push('A the teaser names the next real reward (S4 cash levels pay nothing) ' + s.next); if (s.mile) fail.push('A 12 is not a milestone'); }
    const same = await p.evaluate(() => career().bank === window.__bank && JSON.stringify(C3.V3()) === window.__v3); if (!same) fail.push('A the level-up must not change the save');
    // v2: cards are dealt face down; a tap flips (claims) one; the button claims the rest, then says Continue and closes
    await p.click('#s4Lvl .lv-tile[data-i="0"]'); await p.waitForTimeout(150); out.Aclaim = await p.evaluate(() => [...document.querySelectorAll('#s4Lvl .lv-tile')].map(t => t.classList.contains('flip')));
    if (!out.Aclaim[0] || out.Aclaim.slice(1).some(x => x)) fail.push('A a tap claims that card only ' + out.Aclaim);
    await p.click('#s4Lvl .lv-go'); await p.waitForTimeout(900); out.Aall = await p.evaluate(() => ({ all: [...document.querySelectorAll('#s4Lvl .lv-tile')].every(t => t.classList.contains('flip')), go: document.querySelector('#s4Lvl .lv-go').textContent }));
    if (!out.Aall.all || out.Aall.go !== 'Continue') fail.push('A Claim all flips the rest, then Continue ' + JSON.stringify(out.Aall));
    await p.click('#s4Lvl .lv-go'); if (!await until(p, () => !document.getElementById('s4Lvl'), 1000)) fail.push('A Continue should close it');
    // A2: a first tap jumps to the end
    await reset(p); await result(p, 11, 12); await until(p, () => !!document.getElementById('s4Lvl'), 3000); await p.waitForTimeout(200);
    await p.evaluate(() => document.getElementById('s4Lvl').click()); await p.waitForTimeout(150); s = await st(p);
    if (!s || !s.chase || s.num !== '12' || s.tiles.some(t => !t[2])) fail.push('A a tap should jump to the end ' + JSON.stringify(s));
    // B
    await reset(p); await result(p, 11, 12, true); await p.waitForTimeout(800); if (await st(p)) fail.push('B it must wait while Big Stage holds the result');
    await p.evaluate(() => document.documentElement.classList.remove('bs-hold')); if (!await until(p, () => !!document.getElementById('s4Lvl'), 2000)) fail.push('B it should play once the hold lifts');
    // C
    await reset(p); await result(p, 14, 15); await until(p, () => { const e = document.getElementById('s4Lvl'); return e && e.classList.contains('chase'); }, 8000); s = out.C = await st(p);
    if (!s || !s.mile || s.num !== '15' || !s.tiles[0] || s.tiles[0][0] !== 'shirt') fail.push('C milestone 15 (gold, the shirt as hero) ' + JSON.stringify(s));
    // G (Producer 22:03): Career's table (TOPS_LVREW) once career3 grants with parts: the tiles are the parts, the teaser is Career's
    await reset(p); out.Ghas = await p.evaluate(() => !!window.TOPS_LVREW);
    if (out.Ghas) { await p.evaluate(() => { window.__lvParts = 1; }); await result(p, 11, 12); await p.evaluate(() => { window.__lvParts = 0; });
      await until(p, () => { const e = document.getElementById('s4Lvl'); return e && e.classList.contains('chase'); }, 8000); s = out.G = await st(p);
      const want = await p.evaluate(() => TOPS_LVREW.at(12, career().tier | 0).parts.map(x => x.k)), nxt = await p.evaluate(() => TOPS_LVREW.teaser(12, career().tier | 0).next.lv);
      if (!s || !want.every(k => k === 'cash' || s.tiles.some(t => t[0] === k)) || !new RegExp('level ' + nxt, 'i').test(s.next)) fail.push('G tiles from Career\'s parts ' + JSON.stringify([want, s && s.tiles, s && s.next, nxt]));
      await p.evaluate(() => { const e = document.getElementById('s4Lvl'); if (e) e.remove(); }); }
    // E
    await reset(p); await result(p, 12, 12); await p.waitForTimeout(800); if (await st(p)) fail.push('E no level gained: nothing');
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  // D
  { const { ctx, p } = await open('1', true); await result(p, 11, 12); await until(p, () => !!document.getElementById('s4Lvl'), 3000); await p.waitForTimeout(500); const s = out.D = await st(p);
    if (!s || s.num !== '12' || s.cf) fail.push('D reduced motion: the end state, no confetti ' + JSON.stringify(s)); await ctx.close(); }
  // F
  { const { ctx, p } = await open('0'); const on = await p.evaluate(() => !!window.TOPS_S4LVUP); if (on) fail.push('F ?s4=0 should be off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-lvup FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1200)); process.exit(1); }
  console.log('s4-lvup PASS ' + JSON.stringify(out).slice(0, 500));
})();
