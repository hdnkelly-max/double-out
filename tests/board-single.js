// One board geometry (doc 153 order 4): bigstage's replay board and scorer, the wire bounce check and the 3D board all read engine.js R/ORDER.
// usage: node tests/board-single.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && typeof scoreAt === 'function', null, { timeout: 180000 });
  const r = await p.evaluate(() => { const o = { bad: 0, n: 0, big: !!(window.TOPS_BIGSTAGE && TOPS_BIGSTAGE.scoreAt) }; let sd = 7; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const pts = []; for (let i = 0; i < 40000; i++) { const a = rnd() * 6.2832, d = rnd() * 180; pts.push([d * Math.sin(a), -d * Math.cos(a)]); }
    for (const rr of [R.bull, R.obull, R.tIn, R.tOut, R.dIn, R.dOut]) for (let k = 0; k < 720; k++) { const a = k * .5 * Math.PI / 180; for (const dd of [rr - .001, rr, rr + .001]) pts.push([dd * Math.sin(a), -dd * Math.cos(a)]); }
    for (const [x, y] of pts) { const e = scoreAt(x, y).label, g = o.big ? TOPS_BIGSTAGE.scoreAt(x, y) : null; const want = /^\d+$/.test(e) && e !== '25' ? 'S' + e : e; o.n++; if (g !== want) { o.bad++; o.ex = o.ex || [x, y, e, g]; } }
    const known = [[0,-103,'T20'],[0,-134,'20'],[0,-166,'D20'],[0,0,'BULL'],[0,10,'25'],[0,166,'D3'],[134,0,'6'],[103,0,'T6'],[-166,0,'D11'],[-134,0,'11'],[0,-180,'MISS'],[Math.sin(.314)*134,-Math.cos(.314)*134,'1'],[-Math.sin(.314)*134,-Math.cos(.314)*134,'5']];
    o.knownBad = known.filter(([x,y,l]) => scoreAt(x,y).label !== l || (o.big && TOPS_BIGSTAGE.scoreAt(x,y) !== (/^\d+$/.test(l) && l !== '25' ? 'S' + l : l))).map(k => k.join(':'));
    o.radii = JSON.stringify(R); o.order = ORDER.join(); return o; });
  if (!r.big) f.push('TOPS_BIGSTAGE.scoreAt missing'); if (r.bad) f.push(r.bad + ' of ' + r.n + ' points score differently in bigstage ' + JSON.stringify(r.ex));
  if (r.radii !== '{"bull":6.35,"obull":15.9,"tIn":99,"tOut":107,"dIn":162,"dOut":170}') f.push('engine radii changed from the standard board ' + r.radii); if (r.order !== '20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5') f.push('engine ORDER is not the standard board');
  if (r.knownBad.length) f.push('known board coordinates score wrong ' + r.knownBad.join(' '));
  const src = require('fs').readFileSync(path.join(dir, 'tc/bigstage.js'), 'utf8'); if (/\b15\.9\b|\b6\.35\b|\[20, 1, 18/.test(src)) f.push('bigstage.js still hardcodes board numbers');
  const g4 = require('fs').readFileSync(path.join(dir, 'game4.js'), 'utf8'); if (/rings=\[6\.35/.test(g4)) f.push('game4.js boNearWire still hardcodes rings');
  if (errs.length) f.push('page errors ' + errs.slice(0, 2).join(' | '));
  console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS board-single (' + r.n + ' points incl. every wire +-0.001 mm: bigstage == engine; standard radii and order)'); await b.close(); process.exit(f.length ? 1 : 0);
})();
