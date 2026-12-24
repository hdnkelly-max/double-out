// 24 Dec (look sound): run with the new sound engine (tc/look/40audio*.js) on; the checks are unchanged.
// S4 walk-ons (Engine): the creator's Walk-on step and the entrance screen, behind ?s4=1. usage: node tests/s4-walkon.js [dir]
// YouTube is unreachable here (every request to it is aborted): exactly the case the walk-on must handle honestly.
//  P  the link parser (watch, youtu.be, shorts, embed, live, music., m., bare IDs, t/start in s, 1m30s, 1h2m3s; junk -> null)
//  C  creator: a Walk-on step; picking a song saves {id,t,title,artist} with its stored start; a bad link says so; a good link
//     is a custom pick; the preview failing (no YouTube) says so and keeps the pick; mpMeta sends 'yt:<id>:<t>:<mood>'
//  W  a Club-level Career match with Mr. Brightside picked: the entrance screen shows over the board (not over the camera view
//     with the player), YouTube can't play, so the Terrace singalong style track plays and nothing names Mr. Brightside (screen,
//     caption, walk-out banner); it ends at the first throw
//  H  the venue house track picked: the screen names the venue track and plays it from its big section
//  O  ?s4=0: no Walk-on step, no entrance; the venue music still runs
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const ty = /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.mp3$/.test(u) ? 'audio/mpeg' : 'application/octet-stream';
    const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || ''); if (m) { const a = m[1] ? +m[1] : 0, z = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1; r.writeHead(206, { 'content-type': ty, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${d.length}`, 'content-length': z - a + 1 }); r.end(d.slice(a, z + 1)); return; }
    r.writeHead(200, { 'content-type': ty, 'accept-ranges': 'bytes', 'content-length': d.length }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }); const fail = [], out = {};
  const open = async (qs, LV, walkSeen) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message)); p.pe = pe;
    await p.addInitScript(seen => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); if (seen) sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }, walkSeen !== false);
    p.yt = 0; await p.route(/youtube|ytimg|jsdelivr|googleapis|gstatic|supabase\.co/, r => { if (/youtube/.test(r.request().url())) p.yt++; r.abort(); });
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
    await p.evaluate(LV => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(), k = c.circuit; if (LV) { k.level = LV; c.tier = LV; k.week = 10; c.bank = 50000; k.grants = { [LV]: 1 }; } persist(); $('login').hidden = true; showHub('play'); }, LV || 0);
    await p.waitForTimeout(1000); await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} /* the S4 town landing (eng-s4-town) would sit over the creator */ try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    return { ctx, p };
  };
  const tap = p => p.mouse.click(5, 300);
  const toMatch = async p => { await p.evaluate(() => { const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false)); i++) await p.waitForTimeout(250); };
  const A = 'TOPS_WALKON_API';

  { const { ctx, p } = await open('?s4=1', 0); const o = out.PC = {};
    o.parse = await p.evaluate(() => { const P = TOPS_WALKON_API.parseLink; const cases = [
      ['https://www.youtube.com/watch?v=gGdGFtwCNBE', 'gGdGFtwCNBE', 0], ['https://youtu.be/gGdGFtwCNBE?t=63', 'gGdGFtwCNBE', 63], ['youtu.be/gGdGFtwCNBE?si=abc&t=1m30s', 'gGdGFtwCNBE', 90],
      ['https://m.youtube.com/watch?v=hamKl-su8PE&feature=share&t=45s', 'hamKl-su8PE', 45], ['https://music.youtube.com/watch?v=hamKl-su8PE&list=RD', 'hamKl-su8PE', 0],
      ['https://www.youtube.com/shorts/OU4oftCa4hM', 'OU4oftCa4hM', 0], ['https://www.youtube-nocookie.com/embed/OU4oftCa4hM?start=51', 'OU4oftCa4hM', 51],
      ['https://www.youtube.com/live/OU4oftCa4hM?t=1h2m3s', 'OU4oftCa4hM', 3723], ['https://www.youtube.com/watch?app=desktop&v=0J2QdDbelmY#t=12', '0J2QdDbelmY', 12], ['0J2QdDbelmY', '0J2QdDbelmY', 0],
      ['https://vimeo.com/12345', null], ['not a link', null], ['https://www.youtube.com/watch?v=short', null], ['', null], ['https://www.youtube.com/@TheKillers', null]];
      return cases.map(([s, id, t]) => { const r = P(s); return (id === null ? r === null : !!r && r.id === id && r.t === t) ? null : s + ' -> ' + JSON.stringify(r); }).filter(Boolean); });
    if (o.parse.length) fail.push('P: ' + o.parse.join(' | '));
    o.songs = await p.evaluate(() => { const S = TOPS_WALKON_API.SONGS; return { n: S.length, ids: new Set(S.map(s => s.id)).size, bad: S.filter(s => !/^[\w-]{11}$/.test(s.id) || !s.title || !s.artist || !TOPS_WALKON_API.STYLE[s.mood] || !(s.t >= 0)).map(s => s.title) }; });
    if (o.songs.n < 38 || o.songs.ids !== o.songs.n || o.songs.bad.length) fail.push('P: song list ' + JSON.stringify(o.songs));
    await tap(p); await p.evaluate(() => TOPS_WALKON_API.openWalk()); await p.waitForTimeout(600);
    o.step = await p.evaluate(() => { const s = document.querySelector('#creator .cx-sec[data-s="walk"]'); return { shown: !!s && !s.hidden, rows: s ? s.querySelectorAll('[data-song]').length : 0, moods: s ? s.querySelectorAll('[data-mood]').length : 0 }; });
    if (!o.step.shown || o.step.rows < 38 || o.step.moods !== 8) fail.push('C: Walk-on step ' + JSON.stringify(o.step));
    await p.locator('#creator [data-mood="kiwi"]').tap(); await p.waitForTimeout(200);
    o.kiwi = await p.evaluate(() => document.querySelectorAll('#creator [data-song]').length); if (o.kiwi !== 4) fail.push('C: Kiwi mood shows ' + o.kiwi);
    await p.locator('#creator [data-song="OU4oftCa4hM"]').tap(); await p.waitForTimeout(9500);   // the API load times out (8 s) offline
    o.pick = await p.evaluate(() => ({ walkon: save.walkon, yt: save.walkYT, err: document.getElementById('s4wErr').textContent, pressed: document.querySelector('#creator [data-song="OU4oftCa4hM"]').getAttribute('aria-pressed'), now: document.querySelector('.s4w-now b').textContent, hold: !!window.TOPS_MUSIC_HOLD }));
    if (o.pick.walkon !== 'yt' || !o.pick.yt || o.pick.yt.id !== 'OU4oftCa4hM' || o.pick.yt.t !== 51 || o.pick.yt.title !== 'Slice of Heaven') fail.push('C: pick not saved with its start: ' + JSON.stringify(o.pick));
    if (!/YouTube didn't load|offline/.test(o.pick.err)) fail.push('C: preview failure not explained: ' + o.pick.err);
    if (o.pick.pressed !== 'true' || o.pick.now !== 'Slice of Heaven') fail.push('C: picked row not marked: ' + JSON.stringify(o.pick));
    if (o.pick.hold) fail.push('C: menu music still held after the preview failed');
    o.meta = await p.evaluate(() => mpMeta().walk); if (o.meta !== 'yt:OU4oftCa4hM:51:kiwi') fail.push('C: mpMeta walk ' + o.meta);
    await p.locator('#creator [data-act="own"]').tap(); await p.waitForTimeout(150);
    await p.fill('#s4wLink', 'https://vimeo.com/123'); await p.locator('#creator [data-act="link"]').tap(); await p.waitForTimeout(200);
    o.bad = await p.evaluate(() => ({ err: document.getElementById('s4wErr').textContent, id: save.walkYT.id })); if (!/Enter a YouTube video link/.test(o.bad.err) || o.bad.id !== 'OU4oftCa4hM') fail.push('C: bad link ' + JSON.stringify(o.bad));
    await p.fill('#s4wLink', 'https://youtu.be/dQw4w9WgXcQ?t=43'); await p.press('#s4wLink', 'Enter'); await p.waitForTimeout(300);
    o.custom = await p.evaluate(() => save.walkYT); if (!o.custom || o.custom.id !== 'dQw4w9WgXcQ' || o.custom.t !== 43 || !o.custom.custom) fail.push('C: custom link ' + JSON.stringify(o.custom));
    await p.locator('#creator [data-house]').tap(); await p.waitForTimeout(200);
    o.house = await p.evaluate(() => [save.walkon, save.walkYT]); if (o.house[0] !== 'venue' || o.house[1]) fail.push('C: house pick ' + JSON.stringify(o.house));
    o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('PC: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  // W: the entrance, YouTube unavailable -> the song's style track, honestly named
  { const { ctx, p } = await open('?s4=1', 1, false); const o = out.W = {};
    await p.evaluate(() => { save.walkon = 'yt'; save.walkYT = { id: 'gGdGFtwCNBE', t: 55, title: 'Mr. Brightside', artist: 'The Killers' }; persist(); });
    await tap(p); await p.waitForTimeout(600); await toMatch(p);
    o.t0 = await p.evaluate(() => { const e = document.getElementById('s4Ent'), r = e && e.getBoundingClientRect(); return { on: TOPS_WALKON_API.state().on, rect: r && [r.top | 0, r.bottom | 0, r.width | 0], vis: !!e && getComputedStyle(e).visibility, walking: document.body.classList.contains('tc-walking'), scr: e && e.querySelector('.scr').offsetHeight }; });
    if (!o.t0.on || o.t0.vis !== 'visible') fail.push('W: no entrance screen at the start of a Club match: ' + JSON.stringify(o.t0));
    if (o.t0.rect && o.t0.rect[1] > 844 * .52) fail.push('W: the entrance screen reaches down over the player view: ' + JSON.stringify(o.t0.rect));
    await p.setViewportSize({ width: 360, height: 740 }); await p.waitForTimeout(150);   /* the tc walk-out at 360 x 740: the bottom stays on the 52% line (Experience 7692e05: was 411 vs 385) */
    o.walk = await p.evaluate(() => { document.body.classList.add('tc-walking'); const e = document.getElementById('s4Ent'), r = e && e.getBoundingClientRect(); document.body.classList.remove('tc-walking'); return r ? [r.top | 0, Math.round(r.bottom)] : null; });
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(150);
    if (!o.walk || o.walk[1] > Math.round(740 * .52)) fail.push('W: in the walk-out at 360 x 740 the entrance reaches past 52%: ' + JSON.stringify(o.walk));
    if (o.t0.scr < 200) fail.push('W: the video area is under 200 px tall: ' + o.t0.scr);
    for (let i = 0; i < 60; i++) { const r = await p.evaluate(() => { const st = TOPS_WALKON_API.state(); return { ms: st.ms || 0, ok: st.mode === 'style' && !st.paused && st.vol > .05 }; }); if (r.ok || r.ms > 9000) break; await p.waitForTimeout(200); }
    o.t1 = await p.evaluate(() => { const st = TOPS_WALKON_API.state(), e = document.getElementById('s4Ent'), ban = document.querySelector('#tcWalk .tc-wk-ban span'); return Object.assign(st, { text: e && e.textContent, ifr: !!(e && e.querySelector('iframe')), banner: ban && ban.textContent }); });
    if (o.t1.mode !== 'style' || o.t1.paused || !/s3\/music\/walkon\/sing\.mp3/.test(o.t1.src || '') || o.t1.ifr) fail.push('W: no style-track fallback: ' + JSON.stringify(o.t1));
    if (/Brightside|Killers/.test(o.t1.text || '') || /Brightside/.test(o.t1.banner || '')) fail.push('W: the song is still named while the style track plays: ' + o.t1.text + ' / ' + o.t1.banner);
    if (!/Terrace singalong/.test(o.t1.text || '')) fail.push('W: the style track is not named: ' + o.t1.text);
    o.bug = await p.evaluate(() => { const e = document.getElementById('s4Ent'); if (!e) return null; const s = e.querySelector('.scr'); return { trim: e.className, plate: /s3\/img\/v1\.jpg/.test(s.style.backgroundImage || ''), foot: (e.querySelector('.ft') || {}).textContent, skip: (e.querySelector('.sk') || {}).textContent, hdr: (e.querySelector('.hdr .ev') || {}).textContent }; });
    if (!o.bug || !/\bL2\b/.test(o.bug.trim) || !o.bug.plate || !/Playing a TOPS track/.test(o.bug.foot || '') || !/Skip/.test(o.bug.skip || '') || /Henderson/.test(o.bug.hdr + o.bug.foot)) fail.push('W: TV-bug walk-on ' + JSON.stringify(o.bug));
    o.live = await p.evaluate(() => { const e = document.getElementById('s4Ent'); return !!e && e.classList.contains('live'); }); if (!o.live) fail.push('W: EQ not marked live while the style track plays');
    await p.evaluate(() => { S.pulling = true; }); await p.waitForTimeout(400);
    for (let i = 0; i < 30 && !(await p.evaluate(() => TOPS_WALKON_API.state().paused && !window.TOPS_MUSIC_HOLD)); i++) await p.waitForTimeout(200);   // a 1 s fade (slower in headless)
    await p.evaluate(() => { S.pulling = false; });
    o.t2 = await p.evaluate(() => Object.assign(TOPS_WALKON_API.state(), { el: !!document.getElementById('s4Ent'), hold: !!window.TOPS_MUSIC_HOLD }));
    if (o.t2.on || o.t2.el || !o.t2.paused || o.t2.why !== 'pull' || o.t2.hold) fail.push('W: walk-on not over at the first throw: ' + JSON.stringify(o.t2));
    o.yt = p.yt; o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('W: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  // H: the venue house track
  { const { ctx, p } = await open('?s4=1', 1); const o = out.H = {};
    await p.evaluate(() => { save.walkon = 'venue'; save.walkYT = null; persist(); });
    await tap(p); await p.waitForTimeout(600); await toMatch(p);
    for (let i = 0; i < 40; i++) { const r = await p.evaluate(() => { const st = TOPS_WALKON_API.state(); return st.mode === 'house' && !st.paused && st.vol > .05; }); if (r) break; await p.waitForTimeout(200); }
    o.st = await p.evaluate(() => Object.assign(TOPS_WALKON_API.state(), { text: (document.getElementById('s4Ent') || {}).textContent }));
    if (o.st.mode !== 'house' || o.st.paused || !/s3\/music\/club\.mp3/.test(o.st.src || '') || o.st.t < 27.7 || !/Club night/.test(o.st.text || '')) fail.push('H: house track walk-on ' + JSON.stringify(o.st));
    // Skip (only if it's still up: a slow machine can reach the 14 s end first)
    o.skipped = await p.evaluate(() => { const b = document.querySelector('#s4Ent:not(.s4-out) .sk'); if (!b) return false; b.click(); return true; }); await p.waitForTimeout(900);
    o.skip = await p.evaluate(() => TOPS_WALKON_API.state()); if (o.skip.on || (o.skipped && o.skip.why !== 'skip')) fail.push('H: Skip did not end it: ' + JSON.stringify(o.skip));
    o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('H: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  // O: flag off
  { const { ctx, p } = await open('?s4=0', 1); const o = out.O = {};
    await p.evaluate(() => { save.walkon = 'yt'; save.walkYT = { id: 'gGdGFtwCNBE', t: 55, title: 'Mr. Brightside', artist: 'The Killers' }; persist(); });
    await tap(p); await p.waitForTimeout(800); await p.evaluate(() => showCreator(true)); await p.waitForTimeout(300);
    o.st = await p.evaluate(() => ({ api: !!window.TOPS_WALKON_API, step: !!document.querySelector('#cxSteps [data-s="walk"]'), music: !!window.TOPS_MUSIC }));
    await p.evaluate(() => showHub('play')); await p.waitForTimeout(300); await toMatch(p); await p.waitForTimeout(1500);
    o.ent = await p.evaluate(() => !!document.getElementById('s4Ent'));
    if (o.st.api || o.st.step || o.ent || !o.st.music) fail.push('O: walk-ons installed with ?s4=0, or venue music off: ' + JSON.stringify(o));
    o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('O: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  await b.close(); srv.close(); console.log(JSON.stringify(out, null, 1));
  console.log(fail.length ? 'FAIL\n - ' + fail.join('\n - ') : 'PASS s4-walkon'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
