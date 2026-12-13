// Renders the MASTER BOARD: the playable board's own texture (boardTexture() in game4.js, unchanged) to a PNG, with Math.random seeded so
// the pinholes and sisal grain are the same every run. The playable board is NOT touched; this only reads its draw function.
// usage: node tools/masterboard/render-master.js [out.png]    (needs playwright; opens a blank local page, no network)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..', '..'), out = path.resolve(process.argv[2] || path.join(__dirname, 'master_board.png'));
const g = fs.readFileSync(path.join(root, 'game4.js'), 'utf8'), e = fs.readFileSync(path.join(root, 'engine.js'), 'utf8');
const a = g.indexOf('function boardTexture(W)'), b = g.indexOf('function textTexture');
if (a < 0 || b < a) { console.error('boardTexture not found'); process.exit(2); }
const fn = g.slice(a, b), ORDER = e.match(/const ORDER=(\[[^\]]+\])/)[1], R = e.match(/const R=(\{[^}]+\})/)[1];
(async () => {
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 600, height: 600 } });
  await p.setContent('<html><body style="margin:0;background:#000"></body></html>');
  const png = await p.evaluate(async ({ fn, ORDER, R }) => {
    let s = 0x9e3779b9; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const T = { CanvasTexture: function (c) { this.image = c; } };
    const f = new Function('T', 'document', 'const ORDER=' + ORDER + ';const R=' + R + ';' + fn + ';return boardTexture;');
    const tex = f(T, document)(); return tex.image.toDataURL('image/png');
  }, { fn, ORDER, R });
  fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64')); await br.close(); console.log('wrote', out);
})();
