// Before/after stills of every venue tier in the real match at 390x844 (backlog 11). usage: node tools/masterboard/stills.js <built dir> <out dir>
// Boots the built page twice (default = master board ON, ?masterboard=0 = painted originals), builds each of the 7 tiers and shoots the walk-on plate
// view and the opponent-throw (oche) plate view. Local file server, Supabase/Google blocked, one page at a time.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), out = path.resolve(process.argv[3] || '/tmp/mbstills'); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : /\.png$/.test(u) ? 'image/png' : /\.json$/.test(u) ? 'application/json' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const log = {};
  for (const mb of [1, 0]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = [], plates = [];
    p.on('pageerror', e => pe.push(e.message)); p.on('request', r => { if (/s3\/plates\//.test(r.url())) plates.push(r.url().replace(/^.*\/s3\/plates\//, '').split('?')[0]); });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&masterboard=${mb}`, { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.name = 'T'; try { $('login').hidden = true; } catch (e) {} newCareer(); const c = career(); c.tier = 0; persist(); const n = nextOpponent(); beginMatch({ mode: 'career', tier: 0, p0: 'T', oppKey: n.oppKey, oppName: n.oppName, oppAvg: 40, legs: 3, start: 301 }); });
    await p.addStyleTag({ content: 'body > *:not(#scene){visibility:hidden!important}' });   /* everything but the canvas hidden (HUD, intro card): the stills show the room */
    await p.waitForTimeout(5000);
    for (let t = 0; t < 7; t++) {
      for (const view of ['walk', 'oche']) {
        await p.evaluate(({ t, view }) => { V.buildVenue(t); if (S) { S.view = view === 'oche' ? 1 : 0; S.busy = view === 'oche'; } }, { t, view });
        await p.waitForFunction(({ t, view }) => { const P = window.TOPS_S3PLATES; if (!P) return false; const k = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'][t]; return !!P.tex[k + '_' + view]; }, { t, view }, { timeout: 60000 }).catch(() => {});
        await p.waitForTimeout(view === 'oche' ? 2500 : 600);
        if (view === 'walk') { await p.evaluate(() => V.walkOn()); await p.waitForTimeout(120); }   /* the walk-on camera starts wide: the room, not the board close-up */
        await p.screenshot({ path: path.join(out, `${mb ? 'after' : 'before'}_t${t}_${view}.png`) });
      }
    }
    log[mb ? 'after' : 'before'] = { pageErrors: pe.slice(0, 3), plateRequests: [...new Set(plates)] }; await ctx.close();
  }
  console.log(JSON.stringify(log, null, 1)); await b.close(); srv.close();
})();
