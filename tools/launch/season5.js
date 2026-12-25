/* One built page, every kind: page(html, true) always plays Season 5, page(html, false) is the build with the switch off (Season 4's two files, nothing of Season 5), page(html, 'auto') is the
   release: tc/s5/pick.js asks the server. Whichever the build made (build.js SEASON5_ON). For tests and stills; tests/s5-launch-build.js checks it against real builds.
   Feed it double-out.html (one file). It throws if a file isn't in the page exactly once, so a half-swapped page can't exist. */
const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../..'), rd = p => fs.readFileSync(path.join(root, p), 'utf8');
const two = n => `if(window.TOPS_GO5){\n${rd('tc/s5/' + n)}\n}else{\n${rd('tc/' + n)}\n}`, TAG4 = '.ld-mid::after{content:"Season 4"', TAGA = '.ld-mid::after{content:var(--ssn,"Season 4")', FREE = 'var FORCE = null;', FIVE = 'var FORCE = true;';
const pick = () => { const m = /const LB=\{url:'([^']+)',key:'([^']+)'/.exec(rd('game4.js')); return `<script>${rd('tc/s5/pick.js').replace('__LBURL__', () => m[1]).replace('__LBKEY__', () => m[2])}</script>\n`; };
const has5 = html => html.includes(rd('tc/s5/launch.js')), forced = html => html.includes(FIVE);
const once = (html, a, b, n) => { const p = html.split(a); if (p.length !== 2) throw new Error('season5: ' + n + ' is in the page ' + (p.length - 1) + ' times'); return p.join(b); };
function page(html, on) {
  if (has5(html)) html = html.replace(FIVE, FREE);
  if (on === false && has5(html)) { for (const n of ['launch.js', 'rollover.js']) html = once(html, two(n), rd('tc/' + n), n); html = once(html, pick(), '', 'pick.js').split(TAGA).join(TAG4); }
  if (on !== false && !has5(html)) { html = once(html, `<script>${rd('tc/launch.js')}</script>`, pick() + `<script>${two('launch.js')}</script>`, 'launch.js'); html = once(html, rd('tc/rollover.js'), two('rollover.js'), 'rollover.js').split(TAG4).join(TAGA); }
  if (on === true) html = once(html, FREE, FIVE, 'the pick');
  return html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'node_modules/three/build/three.min.js'); }
module.exports = { page, has5, is5: forced, built: (dir, on) => page(fs.readFileSync(path.join(dir || root, 'double-out.html'), 'utf8'), on) };
