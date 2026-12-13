// NEW-PLAYER JOURNEY (Q&D, 6 Dec 2026, Hayden's friends are playing and hit bugs the pipeline did not see). Phone size 390x844, signed in through
// the game's own sign-in handler against an in-memory S4 save server (the same stub tests/_reset-core.js uses), then the whole first session:
//   1. first-run flow: a normal name gets the character creator ("That's me"), Gene / David / Lee do NOT (they have their own Tripo model);
//   2. the right player model for the name (save.name GENE/DAVID/LEE -> tgene/tdavid/tlee, anyone else -> hayden), and the polo colour is logged;
//   3. the first career match from the house hub (Play tonight) to a WIN, and, in a second fresh player, to a LOSS;
//   4. no page reload or boot during the match (the navigation count does not move from the first dart to the final one);
//   5. after the match, in this order: the result recap, then (win) the level-up screen and the card screens, then the main screen. The game's
//      between-match fresh start (ENG-RESET) may reload the page ONCE, but only after the player is back on the main screen (never before the
//      recap, level-up and cards have been shown); any other reload fails.
// node tests/journey-<gene|david|lee|normal>.js [dir]   (dir = the built page + assets/ + rig/ + s3/; env JNAMES=Gene,.. JOUT=win,loss)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')); const NAMES = (process.env.JNAMES || 'Gene').split(','); const OUTS = (process.env.JOUT || 'win,loss').split(',');
const FRIEND = { gene: 'tgene', david: 'tdavid', lee: 'tlee' };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
const T00 = Date.now(); const log = (...a) => console.log(Math.round((Date.now() - T00) / 1000) + 's', ...a); const fails = []; const F = (tag, m) => { log('FAIL', tag + ': ' + m); fails.push(tag + ': ' + m); };
(async () => {
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const THREEJS = path.resolve(__dirname, '..', 'node_modules/three/build/three.min.js');
  for (const name of NAMES) for (const outcome of OUTS) {
    const tag = `${name}/${outcome}`; const normal = !FRIEND[name.toLowerCase()]; const wantModel = FRIEND[name.toLowerCase()] || 'hayden';
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; const navs = []; let loads = 0;
    p.on('pageerror', e => pe.push(e.message)); p.on('framenavigated', f => { if (f === p.mainFrame()) navs.push(Date.now()); }); p.on('load', () => loads++);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.route(/cdnjs\.cloudflare\.com.*three/, r => fs.existsSync(THREEJS) ? r.fulfill({ path: THREEJS, contentType: 'application/javascript' }) : r.continue());
    await p.addInitScript(() => {   /* speed, as the reset tests: no GPU drawing (SwiftShader is CPU) and the game's own timers at 0.2x; no walk-on animation */
      const iv = setInterval(() => { try { if (window.V && V._qa && V._qa.renderer) { V._qa.renderer.render = function () {}; clearInterval(iv); } } catch (e) {} }, 50);
      const st0 = window.setTimeout; window.__st0 = st0; window.setTimeout = (f, ms, ...a) => st0(f, Math.max(0, (ms || 0) * 0.2), ...a);
      try { if (!sessionStorage.getItem('__i')) { sessionStorage.setItem('__i', '1'); localStorage.setItem('tops_rebrand', '1'); localStorage.setItem('tops_q20_app', 'nowalk'); } } catch (e) {} });
    await p.addInitScript(() => { window.__jseen = {}; const real = window.setInterval; real(() => { try { const v = s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); };
      if (v('#rbApp.rb-resmode') || v('#result:not([hidden])')) window.__jseen.recap = 1; if (v('#s4Lvl') || v('#lvFirst')) window.__jseen.level = 1; if (v('.tcpk') || v('.tc-sheet')) window.__jseen.cards = 1; } catch (e) {} }, 40); });
    const vis = sel => p.evaluate(sel => { const e = document.querySelector(sel); return !!(e && e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== 'hidden'); }, sel).catch(() => false);
    const tap = async sel => { if (!(await vis(sel))) return false; try { await p.locator(sel).first().tap({ timeout: 8000 }); return true; } catch (e) { return false; } };
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.C3 && window.TOPS_S3 && typeof showHub === 'function' && typeof netSignedIn === 'function', null, { timeout: 300000 });
    await p.evaluate(() => { window.TOPS_BOOTEND = window.TOPS_BOOTEND || Date.now(); });   /* the blocked CDN leaves netBoot unfinished: the test drives the sign-in itself */
    await p.waitForFunction(() => window.TOPS_BOOT_MS != null, null, { timeout: 120000, polling: 100 }).catch(() => {});
    /* sign in as a brand-new player: the game's own handler, a server that has no save for the account yet */
    const full = normal ? name : name + ' Lovelock';
    const si = await p.evaluate(async full => {
      const wait = ms => new Promise(r => (window.__st0 || setTimeout)(r, ms)); const row = { data: null, sv: 0 }; window.__row = row; const uid = '22222222-2222-4222-8222-' + String(Math.abs([...full].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))).padStart(12, '0').slice(0, 12);
      NET.sb = { rpc: async (n, a) => { if (n === 'tops_s3_mine') return { data: { status: 'found', identity: { name: full.split(' ')[0] } }, error: null };
          if (n === 'tops_init4') { row.data = Object.assign({}, a.p_seed); delete row.data.owner; row.sv = 5; return { data: { ok: true, created: true, data: row.data, sv: 5 }, error: null }; }
          if (n === 'tops_save4_put') { row.sv += 1; row.data = JSON.parse(JSON.stringify(a.p_data)); return { data: { ok: true, sv: row.sv }, error: null }; } return { data: { ok: true }, error: null }; },
        from: () => ({ insert: async () => ({ error: null }), upsert: async () => ({ error: null }), select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row.data ? { data: JSON.parse(JSON.stringify(row.data)), sv: row.sv } : null, error: null }) }) }) }),
        channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, auth: { getSession: async () => ({ data: { session: null } }), signOut: async () => {} } };
      Promise.resolve(netSignedIn({ id: uid, user_metadata: { full_name: full } })).catch(() => {}); for (let i = 0; i < 100 && !(window.TOPS_S4SAVE && TOPS_S4SAVE.active()); i++) await wait(100);
      return { s4: !!(window.TOPS_S4SAVE && TOPS_S4SAVE.active()), name: save.name }; }, full);
    if (!si.s4) { F(tag, 'the S4 save layer never became active after sign-in: ' + JSON.stringify(si)); await ctx.close(); continue; }
    /* 1. first-run flow: tap what a new player is shown until the main screen; note whether the creator ever appeared */
    let creatorSeen = false, hub = false; const flow = [];
    for (let i = 0; i < 80 && !hub; i++) {
      const s = await p.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); };
        return { creator: v('#creator:not([hidden])'), hub: v('#rbApp .s4hh-go'), wel: v('#s3WelGo'), nc: v('#btnNewCareer'), login: v('#login:not([hidden])'), lesson: v('#lesson:not([hidden])') }; }).catch(() => ({}));
      const k = Object.keys(s).filter(x => s[x]).join('+'); if (flow[flow.length - 1] !== k) flow.push(k);
      if (s.creator) { creatorSeen = true; await tap('#btnCreate'); await p.waitForTimeout(600); continue; }
      if (s.hub) { hub = true; break; }
      if (s.lesson) { await p.evaluate(() => { try { save.lessonDone = true; persist(); document.getElementById('lesson').hidden = true; } catch (e) {} }); continue; }
      if (s.wel) { await tap('#s3WelGo'); await p.waitForTimeout(800); continue; }
      if (s.nc) { await tap('#btnNewCareer'); await p.waitForTimeout(800); continue; }
      await p.waitForTimeout(500); }
    log(tag, 'first-run flow', flow.join(' > '), 'creatorSeen=' + creatorSeen);
    const fdOn = await p.evaluate(() => window.TOPS_FIRSTDART === true).catch(() => false);   /* ?firstdart (default on, 13 Dec): a brand-new player's New career skips the creator (it comes back as a chip after match one); ?firstdart=0 restores it */
    if (normal && fdOn && creatorSeen) F(tag, 'firstdart is on but a brand-new normal name still got the creator before match one (' + flow.join(' > ') + ')');
    if (normal && !fdOn && !creatorSeen) F(tag, 'a normal name did not get the character creator in the first-run flow (' + flow.join(' > ') + ')');
    if (!normal && creatorSeen) F(tag, name + ' was asked to customise a character (the creator showed in the first-run flow; ' + flow.join(' > ') + ')');
    if (!hub) { F(tag, 'the first-run flow never reached the main screen: ' + flow.join(' > ')); await ctx.close(); continue; }
    /* 2. the player model for this name, and the polo colour (logged) */
    await p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }).catch(() => {}); let ck = null;
    for (let i = 0; i < 80; i++) { ck = await p.evaluate(() => { try { const f = V._qa.meFig(); return f && f.userData && f.userData.ck; } catch (e) { return null; } }); if (ck === wantModel) break; await p.waitForTimeout(500); }
    const polo = await p.evaluate(() => { try { return { saveName: save.name, shirt: save.look && save.look.shirt, tint: (window.TOPS_TRTINT && TOPS_TRTINT[V._qa.meFig().userData.ck]) || null }; } catch (e) { return null; } });
    const mats = await p.evaluate(() => { try { const o = []; V._qa.meFig().traverse(m => { if (m.isMesh || m.isSkinnedMesh) o.push(m.name + '|' + [].concat(m.material).map(x => (x.name || '') + ':' + (x.color ? x.color.getHexString() : '') + (x.map ? ':map' : '')).join(',')); }); return o.slice(0, 14); } catch (e) { return ['ERR ' + e.message]; } }); log(tag, 'materials', JSON.stringify(mats));
    const tex = await p.evaluate(() => { try { const out = []; V._qa.meFig().traverse(m => { if (!(m.isMesh || m.isSkinnedMesh)) return; [].concat(m.material).forEach(x => { const im = x.map && x.map.image; if (!im || !im.width) return; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data; const H = {}; let n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; n++; const k = [d[i] >> 6, d[i + 1] >> 6, d[i + 2] >> 6].join(''); H[k] = (H[k] || 0) + 1; } out.push(Object.entries(H).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[0] + '=' + Math.round(100 * e[1] / n) + '%').join(' ')); }); }); return out; } catch (e) { return ['ERR ' + e.message]; } }); log(tag, 'texture buckets (r,g,b in 0-3)', JSON.stringify(tex));
    const dark = (tex || []).length ? Number(((tex[0] || '').match(/000=(\d+)%/) || [0, 0])[1]) : 0;   /* share of the texture that is near-black; Hayden, David and Lee wear a black polo (Overseer 6 Dec; the rest of the colours come from Director) */
    if (process.env.JPOLO && ['hayden', 'tdavid', 'tlee'].includes(wantModel) && dark < 25) F(tag, `polo colour: the ${wantModel} texture is only ${dark}% near-black (expected a black polo, >= 25%); top buckets ${tex && tex[0]}`);
    log(tag, 'model', ck, 'want', wantModel, JSON.stringify(polo)); if (ck !== wantModel) F(tag, `wrong player model: ${ck} (want ${wantModel})`);
    /* 3. the first match from the house hub */
    await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }); await tap('#tcWelLater');
    let walked = false; for (let k = 0; k < 4 && !walked; k++) { walked = await tap('#rbApp .s4hh-go'); if (!walked) await p.waitForTimeout(1500); }
    let live = false; for (let i = 0; i < 160 && !live; i++) { live = await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false); if (!live) await p.waitForTimeout(250); }
    if (!live) { F(tag, 'Play tonight did not start a match'); await ctx.close(); continue; }
    if (process.env.JSWAP) {   /* regression for the s3 swap loop (6 Dec): a character file landing mid-match calls TOPS_S3SWAP again and again; swaps must stay small and stop */
      await p.addInitScript(() => {}); await p.evaluate(() => { window.__sw = 0; const l = TOPS_LOG.log; TOPS_LOG.log = function (k) { if (k === 's3_swap') window.__sw++; return l.apply(this, arguments); }; for (let i = 0; i < 8; i++) window.TOPS_S3SWAP && TOPS_S3SWAP(); });
      await p.waitForTimeout(8000); const a1 = await p.evaluate(() => window.__sw); await p.waitForTimeout(6000); const a2 = await p.evaluate(() => window.__sw); log(tag, 'SWAP TEST swaps after 8 s', a1, 'after 14 s', a2);
      if (a1 > 6) F(tag, `swap loop: ${a1} figure rebuilds in 8 s after 8 TOPS_S3SWAP calls (expected 6 or fewer)`); if (a2 - a1 > 1) F(tag, `swap loop still running: ${a2 - a1} more rebuilds in 6 s`); await ctx.close(); continue; }
    const navsAtStart = navs.length; let end = 'timeout';
    for (let i = 0; i < 2400; i++) {
      const s = await p.evaluate(outcome => { try { if (!S || S.done) return 'done'; const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click();
          if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
          if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; if (outcome === 'win') { S.p[0].score = 40; land(0, -166); } else land(450, 450); }
          else if (outcome === 'loss' && S.cur === 1 && !S.busy && S.p[1].score > 40) { S.p[1].score = 40; }   /* a loss: the opponent is let finish quickly, we throw off the board */
          return 'play'; } catch (e) { return 'ERR ' + e.message; } }, outcome).catch(() => 'nav');
      if (s !== 'play') { end = s; break; } await p.waitForTimeout(120); }
    const won = await p.evaluate(() => !!(S && S.won)).catch(() => null); log(tag, 'match end', end, 'won=' + won);
    if (end !== 'done') F(tag, 'the match did not finish: ' + end); else if ((outcome === 'win') !== !!won) F(tag, `the test wanted a ${outcome} but the match result was won=${won}`);
    /* 4. no reload or boot during the match */
    const navsAtEnd = navs.length; if (navsAtEnd !== navsAtStart) F(tag, `the page reloaded or navigated during the match (${navsAtEnd - navsAtStart}x)`);
    /* 5. what the player is shown from the last dart to the main screen, and when the page reloads */
    const NEXT = ['#s4Lvl .lv-go', '#rbRGo', '#rbRKeep', '#lvFirst', '#tcWelLater', '#btnResultNext', '#c3rwGo', '#c3rwKeep', '#btnPerkLater', '#tcPLater', '.tcpk__later', '.tcpk__go', '.tcpk__open', '#msgReplies button', '.tc-sheet [data-close]', '.tc-sheet .tc-x'];
    const seen = []; const mark = k => { if (!seen.includes(k)) seen.push(k); }; const n0 = navs.length; let hubAt = null, reloadAt = null, reloadAfter = null; const A0 = Date.now();
    for (let i = 0; i < 700; i++) {
      if (navs.length > n0 && reloadAt == null) { reloadAt = Date.now() - A0; reloadAfter = seen.slice(); break; }
      const st = await p.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); };
        return { recap: v('#rbApp.rb-resmode') || v('#result:not([hidden])'), level: v('#s4Lvl') || v('#lvFirst'), cards: v('.tcpk') || v('.tc-sheet'), hub: (v('#rbApp .s4hh-go[data-hh="play"]') || v('#rbApp #btnHubMenu') || v('#c3Go')) && !v('#rbApp.rb-resmode') && !v('#result:not([hidden])') && !v('#s4Lvl') && !v('#lvFirst') && !v('.tcpk') && !v('.tc-sheet') }; }).catch(() => ({}));
      for (const k of ['recap', 'level', 'cards']) if (st[k]) mark(k);
      const js = await p.evaluate(() => window.__jseen || {}).catch(() => ({})); for (const k of Object.keys(js)) mark(k);
      if (st.hub && hubAt == null && seen.length) hubAt = Date.now() - A0; if (hubAt != null && Date.now() - A0 > hubAt + 6000) break;
      let t = false; for (const s of NEXT) { if (await tap(s)) { t = true; break; } } await p.waitForTimeout(t ? 350 : 250); }
    log(tag, 'after the match: seen', seen.join(' > ') || 'none', 'hubAt', hubAt, 'reloadAt', reloadAt, 'seenBeforeReload', reloadAfter && reloadAfter.join('>'));
    if (navs.length - n0 > 1) F(tag, `more than one boot after the match end (${navs.length - n0} page loads)`);
    const need = outcome === 'win' ? ['recap', 'level', 'cards'] : ['recap']; const miss = need.filter(k => !seen.includes(k) && !(reloadAfter && reloadAfter.includes(k)));
    if (miss.length) F(tag, `after the ${outcome} the player did not get: ${miss.join(', ')} (saw ${seen.join(', ') || 'nothing'}); ${reloadAt != null ? 'the page reloaded ' + reloadAt + ' ms in' : 'no reload'}`);
    if (reloadAt != null && hubAt == null) F(tag, `the page reloaded (a second boot) before the player was back on the main screen, after seeing: ${(reloadAfter || []).join(', ') || 'nothing'}`);
    if (hubAt == null && reloadAt == null) { try { const sd = process.env.JSHOT || '/tmp'; await p.screenshot({ path: path.join(sd, `journey_stuck_${name}_${outcome}.png`) }); log(tag, 'stuck on', await p.evaluate(() => [...document.querySelectorAll('button,[role=button],.lv-go')].filter(e => e.getClientRects().length).slice(0, 14).map(e => (e.id ? '#' + e.id : e.className) + ':' + (e.textContent || '').trim().slice(0, 24)).join(' | '))); } catch (e) {} }
    if (hubAt == null && reloadAt == null) F(tag, 'the player never got back to the main screen after the match (saw ' + (seen.join(', ') || 'nothing') + ')');
    if (pe.length) F(tag, 'page errors: ' + [...new Set(pe)].join(' | ').slice(0, 240)); await ctx.close();
  }
  await b.close(); srv.close(); console.log(fails.length ? 'JOURNEY FAIL (' + NAMES.join(',') + '):\n' + fails.join('\n') : 'JOURNEY PASS (' + NAMES.join(',') + ', ' + OUTS.join('+') + ')'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('JOURNEY CRASH', e.message); process.exit(2); });
