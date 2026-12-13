// Master board in every venue plate (backlog 11, gap 5 of the painted-boards audit). usage: node tests/masterboard.js [dir]
//  A  every plate the game uses (7 tiers x walk/oche) has an entry in tools/masterboard/placed.json, a composited file the same size as the painted original,
//     and a plate with no painted board says why (and is byte-identical); the painted originals are still in s3/plates/ (the kill switch needs them)
//  B  pixels: inside every board the composite differs from the painted plate (the master is there), the double ring reads red at 20 and green at 1
//     (same bed layout, 20 at the top) on every board wide enough to tell, and outside the boards the plate is unchanged (no edge halo, no stray paint)
//  C  wiring: TOPS_MBP maps a plate to its composite by default and to the painted original with ?masterboard=0; no source file names a plate with boards
//     without going through it
//  D  the game: a match page asks for the composites by default (/mb/) and for the painted originals with ?masterboard=0; no page errors
// The playable board (3D, scoring, hit detection) is not part of any plate and is not touched by this change.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')); const f = [];
const S3P = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'], NAMES = [].concat(...S3P.map(k => [k + '_walk', k + '_oche']));
const man = JSON.parse(fs.readFileSync(path.join(dir, 'tools/masterboard/placed.json'), 'utf8'));
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/__blank') { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<html><body></body></html>'); return; }
  fs.readFile(path.join(dir, u === '/' ? '/index.html' : u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
// ---- A
let withBoards = 0;
for (const n of NAMES) { const e = man.plates[n]; if (!e) { f.push('A ' + n + ': no entry in tools/masterboard/placed.json (a venue plate with no master board decision)'); continue; }
  const orig = path.join(dir, 's3/plates', n + '.webp'), comp = path.join(dir, 's3/plates/mb', n + '.webp');
  if (!fs.existsSync(orig)) f.push('A ' + n + ': the painted original is gone from s3/plates (?masterboard=0 needs it)'); if (!fs.existsSync(comp)) { f.push('A ' + n + ': no composited plate in s3/plates/mb'); continue; }
  const o = fs.readFileSync(orig), c = fs.readFileSync(comp);
  if (e.boards.length) { withBoards++; if (o.equals(c)) f.push('A ' + n + ': lists ' + e.boards.length + ' boards but the composite is byte-identical to the painted plate'); }
  else { if (!e.none || e.none.length < 8) f.push('A ' + n + ': no board and no reason given'); if (!o.equals(c)) f.push('A ' + n + ': says it has no board but the file differs from the original'); } }
if (withBoards < 11) f.push('A only ' + withBoards + ' plates carry a master board (expected 11 of 14)');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  // ---- B
  { const p = await b.newPage(); await p.route(/supabase\.co|jsdelivr|googleapis|gstatic/, r => r.abort()); await p.goto(`http://127.0.0.1:${srv.address().port}/__blank`);
    const res = await p.evaluate(async ({ names, plates, score }) => {
      const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('load ' + u)); i.src = u; });
      const px = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data }; };
      // homography from the unit square (u,v in [-1,1]) to the quad (TL,TR,BR,BL)
      const hom = q => { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1; const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den; return (u, v) => { const s = (u + 1) / 2, t = (v + 1) / 2, w = g * s + h * t + 1; return [((x1 - x0 + g * x1) * s + (x3 - x0 + h * x3) * t + x0) / w, ((y1 - y0 + g * y1) * s + (y3 - y0 + h * y3) * t + y0) / w]; }; };
      const out = []; for (const n of names) { const e = plates[n]; const A = px(await load('/s3/plates/' + n + '.webp')), B = px(await load('/s3/plates/mb/' + n + '.webp')); const r = { n, w: A.w, h: A.h, same: A.w === B.w && A.h === B.h, boards: [], outside: 0 };
        if (!r.same) { out.push(r); continue; }
        const inBox = new Uint8Array(A.w * A.h);
        e.boards.forEach((bd, i) => { const [x0, y0, x1, y1] = bd.bbox; for (let y = y0 - 3; y < y1 + 3; y++) for (let x = x0 - 3; x < x1 + 3; x++) if (x >= 0 && y >= 0 && x < A.w && y < A.h) inBox[y * A.w + x] = 1;
          // mean difference inside the scoring ellipse
          const [cx, cy] = bd.c, [rx, ry] = bd.r; let s = 0, k = 0; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 0.8 || x < 0 || y < 0 || x >= A.w || y >= A.h) continue; const j = (y * A.w + x) * 4; s += (Math.abs(A.d[j] - B.d[j]) + Math.abs(A.d[j + 1] - B.d[j + 1]) + Math.abs(A.d[j + 2] - B.d[j + 2])) / 3; k++; }
          const rec = { i, diff: k ? s / k : 0, rx, red: null }; 
          if (rx >= 12) { const H = hom(bd.quad), at = (deg, rho) => { const a = deg * Math.PI / 180, [x, y] = H(rho * Math.sin(a), -rho * Math.cos(a)); let sr = 0, sg = 0, c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = Math.round(x) + dx, yy = Math.round(y) + dy, j = (yy * B.w + xx) * 4; sr += B.d[j]; sg += B.d[j + 1]; c++; } return (sr - sg) / c; };
            const rho = (166 / 225); const d20 = at(0, rho), d1 = at(18, rho), d5 = at(-18, rho), d18 = at(36, rho); rec.red = { d20, d1, d5, d18 }; }
          r.boards.push(rec); });
        // outside every board's box: the plate is only re-encoded
        let s = 0, k = 0; for (let y = 0; y < A.h; y += 2) for (let x = 0; x < A.w; x += 2) { if (inBox[y * A.w + x]) continue; const j = (y * A.w + x) * 4; s += (Math.abs(A.d[j] - B.d[j]) + Math.abs(A.d[j + 1] - B.d[j + 1]) + Math.abs(A.d[j + 2] - B.d[j + 2])) / 3; k++; } r.outside = k ? s / k : 0; out.push(r); }
      return out; }, { names: NAMES.filter(n => man.plates[n]), plates: man.plates, score: man.score });
    for (const r of res) { if (!r.same) { f.push('B ' + r.n + ': composite is not the same pixel size as the painted plate'); continue; }
      if (r.outside > 4) f.push('B ' + r.n + ': plate changed outside the boards (mean ' + r.outside.toFixed(2) + ')');
      r.boards.forEach(bd => { if (bd.diff < 7) f.push('B ' + r.n + ' board ' + bd.i + ': no master board in it (mean change ' + bd.diff.toFixed(1) + ')');
        if (bd.red && !(bd.red.d20 - bd.red.d1 > 8 && bd.red.d18 - bd.red.d5 > 8)) f.push('B ' + r.n + ' board ' + bd.i + ': bed layout wrong, double 20 should be red and 1 / 5 green: ' + JSON.stringify(bd.red)); }); }
    await p.close(); }
  // ---- C
  { const head = fs.readFileSync(path.join(dir, 'head3.html'), 'utf8'), m = head.match(/<script>[^<]*?window\.TOPS_MB=[\s\S]*?<\/script>/); if (!m) f.push('C head3.html: TOPS_MB / TOPS_MBP helper missing');
    else { const js = m[0].replace(/^<script>/, '').replace(/<\/script>$/, ''); const run = search => { const cl = new Set(); const w = { location: { search }, document: { documentElement: { classList: { add: x => cl.add(x) } } } }; w.window = w; vm.runInNewContext(js, w); return { w, cl }; };
      const on = run(''), off = run('?x=1&masterboard=0');
      for (const n of NAMES) { if (on.w.TOPS_MBP('s3/plates/' + n + '.webp') !== 's3/plates/mb/' + n + '.webp') f.push('C ' + n + ': default does not map to the composite'); if (off.w.TOPS_MBP('s3/plates/' + n + '.webp') !== 's3/plates/' + n + '.webp') f.push('C ' + n + ': ?masterboard=0 does not return the painted original'); }
      for (const x of ['s3/plates/nope_walk.webp', 's3/plates/pub_oche_s4.webp', 's3/plates/club_throw.webp', 's3/plates/x/pub_walk.webp', 's3/venues/pub_walk.webp']) if (on.w.TOPS_MBP(x) !== x) f.push('C allowlist: ' + x + ' must not map to /mb/ (got ' + on.w.TOPS_MBP(x) + ')');
      if (on.w.TOPS_MBP('s3/plates/tt_oche.webp?v=ab12') !== 's3/plates/mb/tt_oche.webp?v=ab12') f.push('C a plate path with ?v= must still map');
      if (on.w.TOPS_MBP('s3/plates/mb/club_oche.webp') !== 's3/plates/mb/club_oche.webp') f.push('C an already-mapped path is mapped twice'); if (!off.cl.has('mb0') || on.cl.has('mb0')) f.push('C the mb0 class (for the loader CSS) must be set only by the kill switch'); }
    // no source names a plate that carries boards without going through TOPS_MBP (pub_walk, opens_walk and tt_walk have none and are identical either way)
    const free = new Set(['pub_walk', 'opens_walk', 'tt_walk']), files = []; (function walk(d) { for (const n of fs.readdirSync(d)) { if (/^(node_modules|\.git|tests|tools|wip|docs|s3|s4|assets|img|sql|brand|env)$/.test(n)) continue; const p = path.join(d, n); const st = fs.lstatSync(p); if (st.isDirectory()) walk(p); else if (/\.(js|css|html)$/.test(n) && !/^(index|double-out)/.test(n)) files.push(p); } })(dir);
    for (const fp of files) { const src = fs.readFileSync(fp, 'utf8'); src.split('\n').forEach((ln, i) => { const re = /s3\/plates\/(?!mb\/)([a-z]+_(?:walk|oche))\.webp|s3\/plates\/'\s*\+/g; let mm; while ((mm = re.exec(ln))) { if (mm[1] && free.has(mm[1])) continue; if (/TOPS_MBP|\/mb\/|masterboard|mb0/.test(ln)) continue; if (/^\s*(\/\/|\*|\/\*)/.test(ln) || /\/\*[^]*?s3\/plates/.test(ln.slice(0, mm.index)) && !/\*\//.test(ln.slice(0, mm.index))) continue; f.push('C ' + path.relative(dir, fp) + ':' + (i + 1) + ' names ' + (mm[1] || 's3/plates/ + ...') + ' without TOPS_MBP'); } }); } }
  { const boot = fs.readFileSync(path.join(dir, 'tc/s4boot.html'), 'utf8'); if (!/html\.s4\.mb0 #loading[^{]*\.ld-bg\{[^}]*s3\/plates\/palace_walk\.webp/.test(boot)) f.push('C ?masterboard=0 / failed probe: the loader background has no painted-original rule (html.s4.mb0)'); }
  // ---- D
  for (const mb of (process.env.MB_SKIP_D ? [] : [1, 0])) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), pe = [], req = [];
    p.on('pageerror', e => pe.push(e.message)); p.on('request', r => { const m = r.url().match(/s3\/plates\/([^?]*)/); if (m) req.push(m[1]); });
    await p.route(/supabase\.co|jsdelivr|googleapis|gstatic/, r => r.abort());
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&masterboard=${mb}`, { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3PLATES, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.name = 'T'; try { $('login').hidden = true; } catch (e) {} newCareer(); persist(); const n = nextOpponent(); beginMatch({ mode: 'career', tier: 0, p0: 'T', oppKey: n.oppKey, oppName: n.oppName, oppAvg: 40, legs: 3, start: 301 }); });
    for (let t = 0; t < 7; t++) { await p.evaluate(t => V.buildVenue(t), t); await p.waitForFunction(t => { const P = window.TOPS_S3PLATES, k = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'][t]; return !!(P.tex[k + '_walk'] && P.tex[k + '_oche']); }, t, { timeout: 90000 }).catch(() => f.push('D tier ' + t + ' (masterboard=' + mb + '): plates never loaded')); }
    const mbReq = req.filter(x => /^mb\//.test(x)), plain = req.filter(x => !/^mb\//.test(x));
    if (mb) { for (const n of NAMES) if (!mbReq.includes('mb/' + n + '.webp')) f.push('D default: ' + n + ' was not requested from s3/plates/mb/'); const bad = plain.filter(x => NAMES.includes(x.replace('.webp', '')) && !['pub_walk', 'opens_walk', 'tt_walk'].includes(x.replace('.webp', '')));  /* the three plates with no board are served from either place (pub_walk is named by the login and welcome screens as is) */ if (bad.length) f.push('D default: painted originals requested: ' + [...new Set(bad)].join(', ')); }
    else { if (mbReq.length) f.push('D ?masterboard=0: composites requested: ' + [...new Set(mbReq)].join(', ')); for (const n of NAMES) if (!plain.includes(n + '.webp')) f.push('D ?masterboard=0: ' + n + ' original not requested'); }
    if (pe.length) f.push('D page errors (masterboard=' + mb + '): ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }
  // ---- E (r2): /mb/ is blocked (missing file, stale deploy, offline): every plate must still come from the painted original, nothing blank, no page errors
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), pe = [], req = [], blocked = [];
    p.on('pageerror', e => pe.push(e.message)); p.on('request', r => { const m = r.url().match(/s3\/plates\/([^?]*)/); if (m) req.push(m[1]); });
    await p.route(/supabase\.co|jsdelivr|googleapis|gstatic/, r => r.abort()); await p.route(/s3\/plates\/mb\//, r => { blocked.push(1); r.fulfill({ status: 404, body: 'no' }); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1`, { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3PLATES, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.name = 'T'; try { $('login').hidden = true; } catch (e) {} newCareer(); persist(); const n = nextOpponent(); beginMatch({ mode: 'career', tier: 0, p0: 'T', oppKey: n.oppKey, oppName: n.oppName, oppAvg: 40, legs: 3, start: 301 }); });
    for (let t = 0; t < 7; t++) { await p.evaluate(t => V.buildVenue(t), t); await p.waitForFunction(t => { const P = window.TOPS_S3PLATES, k = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'][t]; const ok = x => { const i = P.tex[x] && P.tex[x].image; return !!(i && i.width > 100); }; return ok(k + '_walk') && ok(k + '_oche'); }, t, { timeout: 90000 }).catch(() => f.push('E tier ' + t + ': plate is blank with /mb/ blocked (no fallback to the painted original)')); }
    const st = await p.evaluate(() => ({ mb: window.TOPS_MB, fail: window.TOPS_MBFAIL, cls: document.documentElement.classList.contains('mb0'), q: TOPS_MBP('s3/plates/tt_oche.webp'), back: !!(TOPS_S3PLATES.back() && TOPS_S3PLATES.back().visible) }));
    if (!blocked.length) f.push('E the test never saw a /mb/ request, so it proved nothing');
    if (st.mb !== false || !st.fail || !st.cls || st.q !== 's3/plates/tt_oche.webp') f.push('E the boot probe did not switch the composites off: ' + JSON.stringify(st));
    for (const n of NAMES) if (!req.includes(n + '.webp')) f.push('E ' + n + ': the painted original was never requested after the composite failed');
    if (pe.length) f.push('E page errors: ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }
  await b.close(); srv.close();
  if (f.length) { console.log('masterboard FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('masterboard PASS (' + withBoards + ' plates with boards, ' + Object.values(man.plates).reduce((a, e) => a + e.boards.length, 0) + ' boards)');
})();
