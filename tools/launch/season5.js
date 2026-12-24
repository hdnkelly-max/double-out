/* One built page, either season: page(html, true) = the Season 5 build, page(html, false) = the Season 4 build (today's game), whichever the build made. It swaps the two files that
   decide everything (tc/launch.js + tc/rollover.js for tc/s5/launch.js + tc/s5/rollover.js) and the loader's tag, exactly as build.js does with its SEASON5 switch. For tests and stills.
   Feed it double-out.html (one file). It throws if a file isn't in the page exactly once, so a half-swapped page can't exist. */
const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../..');
const src = (on, n) => fs.readFileSync(path.join(root, on ? 'tc/s5' : 'tc', n), 'utf8'), TAG = on => `.ld-mid::after{content:"${on ? 'Season 5 \\2002The Great Hall' : 'Season 4'}"`;
const is5 = html => html.includes(src(true, 'launch.js'));
function page(html, on) {
  const was = is5(html); if (was !== !!on) { for (const n of ['launch.js', 'rollover.js']) { const p = html.split(src(was, n)); if (p.length !== 2) throw new Error('season5: ' + n + ' is in the page ' + (p.length - 1) + ' times'); html = p.join(src(on, n)); }
    html = html.split(TAG(was)).join(TAG(on)); }
  return html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'node_modules/three/build/three.min.js'); }
module.exports = { page, is5, built: (dir, on) => page(fs.readFileSync(path.join(dir || root, 'double-out.html'), 'utf8'), on) };
