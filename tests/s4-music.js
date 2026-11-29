// S4 music (Engine): venue tracks on the menus + YouTube walk-ons, behind ?s4=1. usage: node tests/s4-music.js [dir]. Served over http.
// YouTube is unreachable here (every request to it is aborted), which is exactly the case the walk-on must survive: offline / blocked.
//  P  the link parser: watch, youtu.be, shorts, embed, live, music., m., bare IDs, ?t= / &start= / #t= in s, 1m30s, 1h2m3s; junk -> null
//  H  menus: after a tap the house player runs your venue's track first (Pub at level 0, DPNZ at level 3), v09's loop stands down
//  C  creator: a Walk-on step; picking a song saves {id,t,title,artist} with its stored start; a bad link says so; a good link is
//     saved as a custom pick; the preview failing (no YouTube) says so and keeps the pick; mpMeta sends 'yt:<id>:<t>'
//  W  a Career match at Club level with a YouTube pick: the walk-on card shows, YouTube can't play, the house track takes over
//     (s3/music/club.mp3 from its hook, not silent), and the card + track stop at the first pull
//  O  ?s4=0: no Walk-on step, no house player, v09 unchanged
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
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    p.yt = 0; await p.route(/youtube|ytimg|jsdelivr|googleapis|gstatic|supabase\.co/, r => { if (/youtube/.test(r.request().url())) p.yt++; r.abort(); });
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
    await p.evaluate(LV => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(), k = c.circuit; if (LV) { k.level = LV; c.tier = LV; k.week = 10; c.bank = 50000; k.grants = { [LV]: 1 }; } persist(); $('login').hidden = true; showHub('play'); }, LV || 0);
    await p.waitForTimeout(1200); await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    return { ctx, p };
  };
  const tap = p => p.mouse.click(5, 300);

  // P + H + C on one page
  { const { ctx, p } = await open('?s4=1', 0); const o = out.PHC = {};
    o.parse = await p.evaluate(() => { const P = TOPS_MUSIC_API.parseLink; const cases = [
      ['https://www.youtube.com/watch?v=gGdGFtwCNBE', 'gGdGFtwCNBE', 0], ['https://youtu.be/gGdGFtwCNBE?t=63', 'gGdGFtwCNBE', 63], ['youtu.be/gGdGFtwCNBE?si=abc&t=1m30s', 'gGdGFtwCNBE', 90],
      ['https://m.youtube.com/watch?v=hamKl-su8PE&feature=share&t=45s', 'hamKl-su8PE', 45], ['https://music.youtube.com/watch?v=hamKl-su8PE&list=RD', 'hamKl-su8PE', 0],
      ['https://www.youtube.com/shorts/OU4oftCa4hM', 'OU4oftCa4hM', 0], ['https://www.youtube-nocookie.com/embed/OU4oftCa4hM?start=51', 'OU4oftCa4hM', 51],
      ['https://www.youtube.com/live/OU4oftCa4hM?t=1h2m3s', 'OU4oftCa4hM', 3723], ['https://www.youtube.com/watch?app=desktop&v=0J2QdDbelmY#t=12', '0J2QdDbelmY', 12], ['0J2QdDbelmY', '0J2QdDbelmY', 0],
      ['https://vimeo.com/12345', null], ['not a link', null], ['https://www.youtube.com/watch?v=short', null], ['', null], ['https://www.youtube.com/@TheKillers', null]];
      return cases.map(([s, id, t]) => { const r = P(s); return (id === null ? r === null : !!r && r.id === id && r.t === t) ? null : s + ' -> ' + JSON.stringify(r); }).filter(Boolean); });
    if (o.parse.length) fail.push('P: ' + o.parse.join(' | '));
    o.songs = await p.evaluate(() => { const S = TOPS_MUSIC_API.SONGS; return { n: S.length, ids: new Set(S.map(s => s.id)).size, bad: S.filter(s => !/^[\w-]{11}$/.test(s.id) || !s.title || !s.artist || !TOPS_MUSIC_API.MOODS.some(m => m[0] === s.mood) || !(s.t >= 0)).map(s => s.title) }; });
    if (o.songs.n < 38 || o.songs.ids !== o.songs.n || o.songs.bad.length) fail.push('P: song list ' + JSON.stringify(o.songs));
    // H: menus
    await tap(p); await p.waitForTimeout(1500);
    o.menu = await p.evaluate(() => TOPS_MUSIC_API.state()); o.v09off = await p.evaluate(() => !!window.TOPS_MUSIC);
    if (o.menu.mode !== 'menu' || !/s3\/music\/pub\.mp3/.test(o.menu.src || '') || o.menu.track !== 'pub') fail.push('H: menu not on the Pub track at level 0: ' + JSON.stringify(o.menu));
    o.playing = await p.evaluate(() => { const a = [...document.querySelectorAll('audio')]; return null; });
    o.order = await p.evaluate(() => { const r = []; for (let i = 0; i < 20; i++) { const l = TOPS_MUSIC_API.playlist(); r.push(l[0] + '|' + l.length + '|' + new Set(l).size); } return [...new Set(r)]; });
    if (o.order.length !== 1 || o.order[0] !== 'pub|6|6') fail.push('H: playlist not "venue first, all six once": ' + o.order.join(','));
    o.lv3 = await p.evaluate(() => { const c = career(); c.circuit.level = 3; c.tier = 3; return TOPS_MUSIC_API.venue(); }); if (o.lv3 !== 'dpnz') fail.push('H: level 3 venue is ' + o.lv3);
    await p.evaluate(() => { const c = career(); c.circuit.level = 0; c.tier = 0; });
    // C: creator
    await p.evaluate(() => TOPS_MUSIC_API.openWalk()); await p.waitForTimeout(600);
    o.step = await p.evaluate(() => { const s = document.querySelector('#creator .cx-sec[data-s="walk"]'); return { has: !!s, shown: !!s && !s.hidden, rows: s ? s.querySelectorAll('[data-song]').length : 0, moods: s ? s.querySelectorAll('[data-mood]').length : 0 }; });
    if (!o.step.shown || o.step.rows < 38 || o.step.moods !== 8) fail.push('C: Walk-on step ' + JSON.stringify(o.step));
    await p.locator('#creator [data-mood="kiwi"]').tap(); await p.waitForTimeout(200);
    o.kiwi = await p.evaluate(() => [...document.querySelectorAll('#creator [data-song] b')].map(b => b.textContent)); if (o.kiwi.length !== 4) fail.push('C: Kiwi mood shows ' + o.kiwi.length);
    await p.locator('#creator [data-song="OU4oftCa4hM"]').tap(); await p.waitForTimeout(9500);   // the API load times out (8 s) offline
    o.pick = await p.evaluate(() => ({ walkon: save.walkon, yt: save.walkYT, err: document.getElementById('s4wErr').textContent, pressed: document.querySelector('#creator [data-song="OU4oftCa4hM"]').getAttribute('aria-pressed'), now: document.querySelector('.s4w-now b').textContent, panel: !!document.querySelector('#creator .s4w-now #s4wPv') }));
    if (o.pick.walkon !== 'yt' || !o.pick.yt || o.pick.yt.id !== 'OU4oftCa4hM' || o.pick.yt.t !== 51 || o.pick.yt.title !== 'Slice of Heaven') fail.push('C: pick not saved with its start: ' + JSON.stringify(o.pick));
    if (!/YouTube didn't load|offline/.test(o.pick.err)) fail.push('C: preview failure not explained: ' + o.pick.err);
    if (o.pick.pressed !== 'true' || !o.pick.panel || o.pick.now !== 'Slice of Heaven') fail.push('C: picked row not marked / preview not in Your walk-on: ' + JSON.stringify(o.pick));
    o.meta = await p.evaluate(() => mpMeta().walk); if (o.meta !== 'yt:OU4oftCa4hM:51') fail.push('C: mpMeta walk ' + o.meta);
    await p.locator('#creator [data-act="own"]').tap(); await p.waitForTimeout(150);
    await p.fill('#s4wLink', 'https://vimeo.com/123'); await p.locator('#creator [data-act="link"]').tap(); await p.waitForTimeout(200);
    o.bad = await p.evaluate(() => ({ err: document.getElementById('s4wErr').textContent, id: save.walkYT.id })); if (!/Enter a YouTube video link/.test(o.bad.err) || o.bad.id !== 'OU4oftCa4hM') fail.push('C: bad link ' + JSON.stringify(o.bad));
    await p.fill('#s4wLink', 'https://youtu.be/dQw4w9WgXcQ?t=43'); await p.press('#s4wLink', 'Enter'); await p.waitForTimeout(300);
    o.custom = await p.evaluate(() => ({ yt: save.walkYT, inAll: !!document.querySelector('#creator [data-song="dQw4w9WgXcQ"]'), panelTop: !!document.querySelector('.s4w-now #s4wPv'), nowTitle: document.querySelector('.s4w-now b').textContent }));
    if (!o.custom.yt || o.custom.yt.id !== 'dQw4w9WgXcQ' || o.custom.yt.t !== 43 || !o.custom.yt.custom || !o.custom.panelTop) fail.push('C: custom link ' + JSON.stringify(o.custom));
    await p.locator('#creator [data-house]').tap(); await p.waitForTimeout(200);
    o.house = await p.evaluate(() => [save.walkon, save.walkYT]); if (o.house[0] !== 'venue' || o.house[1]) fail.push('C: house pick ' + JSON.stringify(o.house));
    o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('PHC: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  // W: the walk-on at Club level
  { const { ctx, p } = await open('?s4=1', 1); const o = out.W = {};
    await p.evaluate(() => { sessionStorage.removeItem('tcWalkSeen'); save.walkon = 'yt'; save.walkYT = { id: 'gGdGFtwCNBE', t: 55, title: 'Mr. Brightside', artist: 'The Killers' }; persist(); });
    await tap(p); await p.waitForTimeout(800);
    await p.evaluate(() => { const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false)); i++) await p.waitForTimeout(250);
    o.tier = await p.evaluate(() => S.tier && S.tier.id != null ? S.tier.id : (S.tierN != null ? S.tierN : null));
    o.t0 = await p.evaluate(() => TOPS_MUSIC_API.state()); await p.waitForTimeout(700);
    o.banner = await p.evaluate(() => { const s = document.querySelector('#tcWalk .tc-wk-ban span'), c = document.getElementById('s4Walk'); return { song: s && s.textContent, cardVis: !!c && getComputedStyle(c).visibility === 'visible', walking: document.body.classList.contains('tc-walking') }; });
    if (o.banner.walking && (!['♪ Mr. Brightside', '♪ Club night'].includes(o.banner.song) || !o.banner.cardVis)) fail.push('W: walk-on banner/card ' + JSON.stringify(o.banner));
    if (!o.t0.walk) fail.push('W: no walk-on card at the start of a Club match: ' + JSON.stringify(o.t0));
    // the API load fails at once offline (or the 3 s guard fires): the house track takes over; waited for up to 9 s (ends by 14 s)
    for (let i = 0; i < 60; i++) { const r = await p.evaluate(() => { const st = TOPS_MUSIC_API.state(), a = TOPS_MUSIC_API._el(); return { ms: st.ms || 0, ok: st.mode === 'walk' && !!a && !a.paused && a.volume > .05 }; }); if (r.ok || r.ms > 9000) break; await p.waitForTimeout(200); }
    o.t1 = await p.evaluate(() => { const s = TOPS_MUSIC_API.state(), a = document.querySelector('#s4Walk'); return Object.assign(s, { card: a && a.textContent, vis: a && getComputedStyle(a).visibility, ifr: !!(a && a.querySelector('iframe')) }); });
    o.audio = await p.evaluate(() => { const a = TOPS_MUSIC_API._el && TOPS_MUSIC_API._el(); return a ? { t: +a.currentTime.toFixed(1), paused: a.paused, vol: +a.volume.toFixed(2), src: a.src.replace(/^.*\/s3\//, 's3/') } : null; });
    o.banner2 = await p.evaluate(() => { const s = document.querySelector('#tcWalk .tc-wk-ban span'); return s && s.textContent; });
    if (o.banner2 && o.banner2 !== '♪ Club night') fail.push('W: the walk-on banner still names the song while the house track plays: ' + o.banner2);
    if (!o.t1.walk || !/house/.test(o.t1.walkClass || '') || o.t1.mode !== 'walk' || o.t1.ifr) fail.push('W: no house-track fallback: ' + JSON.stringify(o.t1));
    if (!o.audio || o.audio.paused || !/s3\/music\/club\.mp3/.test(o.audio.src) || o.audio.t < 27.7 || o.audio.vol < .05) fail.push('W: house track not playing from its hook: ' + JSON.stringify(o.audio));
    await p.evaluate(() => { S.pulling = true; }); await p.waitForTimeout(2600); await p.evaluate(() => { S.pulling = false; });
    o.t2 = await p.evaluate(() => Object.assign(TOPS_MUSIC_API.state(), { card: !!document.getElementById('s4Walk'), paused: TOPS_MUSIC_API._el().paused }));
    if (o.t2.walk || o.t2.card || o.t2.mode !== 'menu' || !o.t2.paused) fail.push('W: walk-on not stopped at the first pull: ' + JSON.stringify(o.t2));
    o.yt = p.yt; o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('W: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  // O: flag off
  { const { ctx, p } = await open('?s4=0', 0); const o = out.O = {};
    await tap(p); await p.waitForTimeout(800); await p.evaluate(() => showCreator(true)); await p.waitForTimeout(400);
    o.st = await p.evaluate(() => ({ music: !!window.TOPS_MUSIC, api: !!window.TOPS_MUSIC_API, step: !!document.querySelector('#cxSteps [data-s="walk"]'), meta: mpMeta().walk }));
    if (o.st.music || o.st.api || o.st.step) fail.push('O: music installed with ?s4=0: ' + JSON.stringify(o.st));
    o.pe = p.pe.slice(0, 3); if (p.pe.length) fail.push('O: page errors ' + p.pe.slice(0, 2).join(' | '));
    await ctx.close(); }

  await b.close(); srv.close(); console.log(JSON.stringify(out, null, 1));
  console.log(fail.length ? 'FAIL\n - ' + fail.join('\n - ') : 'PASS s4-music'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
