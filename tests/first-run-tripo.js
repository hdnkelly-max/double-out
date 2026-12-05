// First run as a Tripo-model player (Hayden 6 Dec, v5.41+): signed in as Gene / David / Lee (the three friends whose own model loads, save.name
// GENE/DAVID/LEE -> tgene/tdavid/tlee). Two bugs he hit live:
//  1. the first-run flow still asks the player to customise their character (the creator screen). With a Tripo model the look picker does
//     nothing for them, so a new signed-in player must go straight past it.
//  2. after the first match he is kicked to the main screen with no recap, no level-up and no cards.
// Google sign-in is outside the test: the page is put in the state a fresh signed-in player is in (name set, auth seen, login hidden), the same
// seam tests/s3-creator.js uses. Then: start the career as the welcome screen does, win the first Circuit match (every visit a 40 checkout, as
// tests/s3-match.js), and tap through like a player. Everything the player sees between the final dart and the hub is recorded.
// usage: node tests/first-run-tripo.js [dir] [names comma separated] [name|netin]   (dir = the built page + assets/ + rig/ + s3/)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const NAMES = (process.argv[3] || 'Gene,David,Lee').split(','); const SEAM = process.argv[4] || 'name';   /* 'name' = name set on the save; 'netin' = the game's netSignedIn handler with a stub server */
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
(async () => {
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] }); const fail = []; const rows = [];
  for (const name of NAMES) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.removeItem('tops_s3_welcome'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    /* three.js comes from cdnjs in the page; serve the installed copy when there is one (offline boxes), else let the request through */
    const THREEJS = path.resolve(__dirname, '..', 'node_modules/three/build/three.min.js'); await p.route(/cdnjs\.cloudflare\.com.*three/, r => fs.existsSync(THREEJS) ? r.fulfill({ path: THREEJS, contentType: 'application/javascript' }) : r.continue());
    const vis = sel => p.evaluate(sel => { const e = document.querySelector(sel); return !!(e && e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== 'hidden'); }, sel).catch(() => false);
    const tap = async sel => { if (!(await vis(sel))) return false; try { await p.locator(sel).first().tap({ timeout: 8000 }); return true; } catch (e) { return false; } };
    const row = { name, creatorShown: null, tripo: null, seen: [], reachedHubAt: null, matchWon: null }; rows.push(row);
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.C3 && window.TOPS_S3 && typeof showHub === 'function', null, { timeout: 240000 }); await p.waitForTimeout(1500);
    row.tripo = await p.evaluate(() => !!window.TOPS_TRIPO);
    /* a fresh signed-in player: name from the account, auth seen, login gone, no career yet; then the welcome screen's start button, as a new player taps it */
    if (SEAM === 'netin') {   /* the game's own sign-in handler with a stub server that has no save for this account (a brand-new player): what Google sign-in ends in */
      await p.evaluate(async n => { NET.sb = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }), upsert: async () => ({ error: null }) }), auth: { signOut: async () => {} } };
        await netSignedIn({ id: 'u-' + n.toLowerCase(), email: n.toLowerCase() + '@example.test', user_metadata: { full_name: n + ' Lovelock' } }); }, name); await p.waitForTimeout(2500);
      row.afterSignIn = await p.evaluate(() => ['title', 'creator', 'lesson', 'hub', 'result'].filter(s => { const e = document.getElementById(s); return e && !e.hidden && e.getClientRects().length; }).concat(document.querySelector('#rbApp') && !document.querySelector('#rbApp').hidden ? ['rbApp'] : []));
    } else { await p.evaluate(n => { save.authSeen = true; save.lessonDone = true; save.name = n; try { $('login').hidden = true; } catch (e) {} persist(); }, name); }
    await p.waitForTimeout(800);
    row.startTap = null; for (const sel of ['#s3WelGo', '#btnNewCareer']) { if (await tap(sel)) { row.startTap = sel; break; } } await p.waitForTimeout(4000);
    row.wel = await p.evaluate(() => ({ s3WelGo: !!document.getElementById('s3WelGo'), welVisible: !!(document.getElementById('s3Wel') && document.getElementById('s3Wel').getClientRects().length), title: (document.getElementById('title') || {}).hidden, newCareerBtn: !!(document.getElementById('btnNewCareer') && document.getElementById('btnNewCareer').getClientRects().length) }));
    if (!row.startTap) fail.push(`${name}: could not tap a start button (the test did not reach the first-run flow): ${JSON.stringify(row.wel)}`);
    /* BUG 1: the creator is the game's own screen element, shown while it is the active screen */
    row.creatorShown = await p.evaluate(() => { const c = document.getElementById('creator'); return !!(c && !c.hidden && c.getClientRects().length); });
    row.screens = await p.evaluate(() => ['title', 'creator', 'lesson', 'hub', 'result'].filter(s => { const e = document.getElementById(s); return e && !e.hidden && e.getClientRects().length; }));
    if (row.creatorShown) fail.push(`${name}: the first-run flow shows the character creator (a Tripo player cannot customise; it should go straight on)`);
    /* get to the house hub whatever happened above so the second check can still run: career as the game makes it, hub open */
    await p.evaluate(() => { try { if (!save.career) newCareer(); save.tcWelSeen = 1; save.lessonDone = true; persist(); $('login').hidden = true; showHub('play'); } catch (e) {} }); await p.waitForTimeout(2500);
    await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    for (let i = 0; i < 60 && !(await vis('#rbApp .s4hh-go')); i++) await p.waitForTimeout(250); await tap('#rbApp .s4hh-go');
    for (let i = 0; i < 100; i++) { if (await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false)) break; await p.waitForTimeout(250); }
    row.opp = await p.evaluate(() => (typeof S !== 'undefined' && S && S.p && S.p[1] && S.p[1].name) || null);
    for (let i = 0; i < 1500; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
        if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.p[0].score = 40; S.busy = true; land(0, -166); } const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'play'; } catch (e) { return 'ERR ' + e.message; } }).catch(() => 'nav');
      if (s !== 'play') break; await p.waitForTimeout(120); }
    row.matchWon = await p.evaluate(() => !!(S && S.won)).catch(() => null);
    /* BUG 2: from the last dart to the hub, record every screen the player is shown. The hub counts as reached when the house hub's play button is back. */
    const NEXT = ['#rbRGo', '#rbRKeep', '#lvFirst', '#s4Lvl .lv-go', '#tcWelLater', '#btnResultNext', '#c3rwGo', '#c3rwKeep', '#btnPerkLater', '#tcPLater', '.tcpk__later', '.tcpk__go', '.tcpk__open', '.tc-sheet [data-close]', '.tc-sheet .tc-x'];
    const seen = new Set(); const t0 = Date.now();
    for (let i = 0; i < 360; i++) {
      const st = await p.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); };
        return { recap: v('#rbApp.rb-resmode') || v('#result:not([hidden])'), level: v('#s4Lvl') || v('#lvFirst'), cards: v('.tcpk') || v('.tc-sheet'), hub: v('#rbApp .s4hh-go[data-hh="play"]') && !v('#rbApp.rb-resmode') }; }).catch(() => ({}));
      for (const k of ['recap', 'level', 'cards']) if (st[k]) seen.add(k);
      if (st.hub && seen.size >= 0 && Date.now() - t0 > 4000) { row.reachedHubAt = Date.now() - t0; break; }
      let tapped = false; for (const s of NEXT) { if (await tap(s)) { tapped = true; break; } } await p.waitForTimeout(tapped ? 400 : 300);
    }
    row.seen = [...seen];
    for (const [k, label] of [['recap', 'the result recap'], ['level', 'the level-up screen'], ['cards', 'the card pick screens']]) if (!seen.has(k)) fail.push(`${name}: after the first match ${label} never showed (screens seen: ${row.seen.join(',') || 'none'}); the player went to the main screen`);
    if (!row.matchWon) fail.push(`${name}: the test did not win the match (${row.matchWon})`); if (pe.length) fail.push(`${name}: page errors ${pe.join(' | ').slice(0, 200)}`);
    await ctx.close();
  }
  console.log(JSON.stringify(rows)); await b.close(); srv.close();
  if (fail.length) { console.log('first-run-tripo FAIL:\n' + fail.join('\n')); process.exit(1); } console.log('first-run-tripo PASS: no creator, and the recap, level-up and card screens show, for ' + NAMES.join(', ')); process.exit(0);
})();
