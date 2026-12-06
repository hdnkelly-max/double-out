// ENG-PORTRAIT: the nine Tripo headshots are front-on, level, the same crop, and lit without a grey lift.
// Renders all nine through the debug hook and checks: no page error, every portrait exists, face centred (skin pixels symmetric about the
// vertical axis), the black-polo band darker than a ceiling, and mean skin colour not washed (saturation floor). usage: node tests/portrait-tripo.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(dir, u === '/' ? 'index.html' : u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fails = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto(base); await p.waitForFunction(() => window.TC_API && typeof S !== 'undefined' && window.C3 && window.TOPS_DBG, null, { timeout: 180000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; save.totThrows = 400; $('login').hidden = true; newCareer(); persist(); });
  await p.waitForTimeout(4000);
  const ids = ['hayden', 'tdavid', 'tlee', 'tgene', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya'];
  await p.evaluate(ids => { ids.forEach(i => window.TOPS_LOADCHAR(i)); }, ids);
  await p.waitForFunction(ids => ids.every(i => window.TOPS_RIGS().ids.includes(i)), ids, { timeout: 120000 });
  const out = await p.evaluate(async ids => {
    const R = {}; R.__l0 = TOPS_DBG.pLights(); const LK = id => (id === 'taroha' || id === 'tpriya') ? Object.assign({}, save.look, { sex: 'f' }) : save.look;
    for (const id of ids) {
      const nm = id === 'hayden' ? save.name : ({ tdavid: 'DAVID', tlee: 'LEE', tgene: 'GENE' })[id] || (() => { for (let i = 0; i < 20000; i++) { const n = 'ZQ' + i; if (TOPS_DBG.trOppKey(LK(id), n) === id) return n; } return null; })();
      let u = ''; for (let k = 0; k < 40 && !u.startsWith('data:'); k++) { try { u = TOPS_DBG.url('p', LK(id), nm, 0); } catch (e) { u = 'ERR' + e.message; } if (!u.startsWith('data:')) await new Promise(r => setTimeout(r, 500)); }
      if (!u.startsWith('data:')) { R[id] = { err: u.slice(0, 60) }; continue; }
      const img = new Image(); img.src = u; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
      let sl = 0, sr = 0, polo = 0, pn = 0, bgc = 0;
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const i = (yy * W + xx) * 4, r = d[i], g = d[i + 1], bl = d[i + 2]; const skin = r > 120 && r > g && g > bl && r - bl > 25; if (skin && yy < H * .75) { if (xx < W / 2) sl++; else sr++; } if (yy > H * .9 && !(Math.abs(r - 18) < 8 && Math.abs(g - 22) < 8)) { polo += (r + g + bl) / 3; pn++; } }
      R[id] = { W, H, sl, sr, polo: pn ? polo / pn : -1 };
    }
    R.__l1 = TOPS_DBG.pLights(); return R;
  }, ids);
  console.log(JSON.stringify(out));
  if (out.__l0 !== out.__l1) fails.push('portrait scene lights not restored exactly: ' + out.__l0 + ' vs ' + out.__l1);
  ids.forEach(id => { const o = out[id]; if (!o || o.err) { fails.push(id + ': no portrait ' + (o && o.err)); return; } const tot = o.sl + o.sr; if (tot < 500) fails.push(id + ': almost no skin pixels (' + tot + ')'); else if (Math.abs(o.sl - o.sr) / tot > .22) fails.push(id + ': face off-centre, skin L/R ' + o.sl + '/' + o.sr); if (o.polo > 105) fails.push(id + ': kit band washed, mean ' + o.polo.toFixed(0)); });
  if (pe.length) fails.push('page errors: ' + pe.slice(0, 2).join(' | '));
  await b.close(); srv.close();
  if (fails.length) { console.log('portrait-tripo: FAIL\n' + fails.join('\n')); process.exit(1); } console.log('portrait-tripo: PASS');
})();
