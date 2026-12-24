// 24 Dec (look sound): run with the new sound engine (tc/look/40audio*.js) on; the checks are unchanged.
// Music (Engine): the venue tracks on the menus. usage: node tests/music-venue.js [dir]. Served over http with byte ranges.
//  H  on by default: after a tap the menu plays your venue's track (Pub at level 0), fades in, and Lee's old loop never plays;
//     the playlist is your venue first then all six once; level 3 = DPNZ; a Club-level career switches to the Club track at the
//     next menu; in a match it fades out and pauses
//  O  ?music=0: nothing installed, the old two-track loop plays as before (and the switch sticks)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const ty = /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.mp3$/.test(u) ? 'audio/mpeg' : 'application/octet-stream';
    const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || ''); if (m) { const a = m[1] ? +m[1] : 0, z = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1; r.writeHead(206, { 'content-type': ty, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${d.length}`, 'content-length': z - a + 1 }); r.end(d.slice(a, z + 1)); return; }
    r.writeHead(200, { 'content-type': ty, 'accept-ranges': 'bytes', 'content-length': d.length }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }); const fail = [], out = {};
  const open = async (qs, LV) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message)); p.pe = pe;
    // every play() call, by file
    await p.addInitScript(() => { window.__plays = []; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { try { window.__plays.push((this.currentSrc || this.src || '').replace(/^.*\/(assets|s3)\//, '$1/').replace(/\?.*$/, '')); } catch (e) {} return pl.apply(this, arguments); };
      try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
    await p.evaluate(LV => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(), k = c.circuit; if (LV) { k.level = LV; c.tier = LV; k.week = 10; c.bank = 50000; k.grants = { [LV]: 1 }; } persist(); $('login').hidden = true; showHub('play'); }, LV || 0);
    await p.waitForTimeout(1000); await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    return { ctx, p };
  };
  const tap = p => p.mouse.click(5, 300);

  { const { ctx, p } = await open('', 0); const o = out.H = {};
    await tap(p);
    for (let i = 0; i < 40 && !(await p.evaluate(() => TOPS_MUSIC_API.state().vol > .2)); i++) await p.waitForTimeout(200);   // fades in over ~1.2 s (slower in headless)
    o.menu = await p.evaluate(() => Object.assign(TOPS_MUSIC_API.state(), { plays: window.__plays.slice(), on: !!window.TOPS_MUSIC, why: [typeof S !== 'undefined' && S && !S.done, AU.on, document.hidden, !!window.__walkOut, !!window.TOPS_MUSIC_HOLD].join(' ') }));
    if (!o.menu.on || o.menu.track !== 'pub' || o.menu.paused || !(o.menu.vol > .2)) fail.push('H: menu not playing the Pub track: ' + JSON.stringify(o.menu));
    if (o.menu.plays.some(s => /menu_\d\.mp3/.test(s))) fail.push('H: the old menu loop still played: ' + o.menu.plays.join(','));
    if (o.menu.list.length !== 6 || new Set(o.menu.list).size !== 6 || o.menu.list[0] !== 'pub') fail.push('H: playlist ' + o.menu.list.join(','));
    o.order = await p.evaluate(() => { const r = new Set(); for (let i = 0; i < 30; i++) { const l = TOPS_MUSIC_API.playlist(); r.add(l[0] + '|' + l.length + '|' + new Set(l).size); } return [...r]; });
    if (o.order.length !== 1 || o.order[0] !== 'pub|6|6') fail.push('H: playlists ' + o.order.join(','));
    o.shuffled = await p.evaluate(() => { const r = new Set(); for (let i = 0; i < 30; i++) r.add(TOPS_MUSIC_API.playlist().slice(1).join(',')); return r.size; }); if (o.shuffled < 5) fail.push('H: the rest is not shuffled (' + o.shuffled + ' orders in 30)');
    o.lv3 = await p.evaluate(() => { const c = career(); c.circuit.level = 3; c.tier = 3; const v = TOPS_MUSIC_API.venue(); c.circuit.level = 1; c.tier = 1; return v; }); if (o.lv3 !== 'dpnz') fail.push('H: level 3 venue ' + o.lv3);
    await p.waitForTimeout(1200);
    o.club = await p.evaluate(() => TOPS_MUSIC_API.state()); if (o.club.track !== 'club' || !/s3\/music\/club\.mp3/.test(o.club.src || '')) fail.push('H: no switch to the Club track after promotion: ' + JSON.stringify(o.club));
    // a match: fades out and pauses
    await p.evaluate(() => { const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done)); i++) await p.waitForTimeout(250);
    for (let i = 0; i < 28 && !(await p.evaluate(() => TOPS_MUSIC_API.state().paused)); i++) await p.waitForTimeout(250);   // fades over ~0.6 s (slower in headless)
    o.match = await p.evaluate(() => TOPS_MUSIC_API.state()); if (!o.match.paused || o.match.vol > 0) fail.push('H: still playing in a match: ' + JSON.stringify(o.match));
    o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('H: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  { const { ctx, p } = await open('?music=0', 0); const o = out.O = {};
    await tap(p);
    for (let i = 0; i < 40 && !(await p.evaluate(() => window.__plays.some(s => /menu_\d\.mp3/.test(s)))); i++) await p.waitForTimeout(200);   // the old loop starts on its 150 ms tick (slower in headless)
    o.st = await p.evaluate(() => ({ on: !!window.TOPS_MUSIC, api: !!window.TOPS_MUSIC_API, plays: window.__plays.slice(), key: localStorage.getItem('tops_music') }));
    if (o.st.on || o.st.api) fail.push('O: venue music installed with ?music=0');
    if (!o.st.plays.some(s => /menu_\d\.mp3/.test(s))) fail.push('O: the old loop did not play: ' + o.st.plays.join(','));
    if (o.st.key !== '0') fail.push('O: the switch did not stick');
    o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('O: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  await b.close(); srv.close(); console.log(JSON.stringify(out, null, 1));
  console.log(fail.length ? 'FAIL\n - ' + fail.join('\n - ') : 'PASS music-venue'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
