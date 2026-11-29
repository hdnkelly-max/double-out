/* The Season 4 launch's change to game4.js (protected: Hayden applies it; wip/s4/game4_launch.patch is the same change as a diff).
   Three one-line edits, all inert while window.TOPS_LAUNCH is null (tc/launch.js: LAUNCH_ON false), so applying it early changes nothing:
   1 TOPS_S3FLAG: with the launch on, always true (Season 4 and the Season 3 archive both run on Season 3's code)
   2 TOPS_SAVE_NS: with the launch on, the slot tc/launch.js decided (doubleout_s4 / tops_saves_s4 / tops_save4_put, or the archive)
   3 the Season 1 device wipe never removes a Season 4 save (doubleout_s4:<account> / :guest)
   apply(src) returns the patched source; it throws if an anchor isn't found exactly once (so a changed game4.js can't be half-patched),
   and returns src unchanged if it's already applied. Used by build.js only when TOPS_GAME4_LAUNCH=1 (tests and staging). */
const EDITS = [
  ["window.TOPS_S3FLAG=(()=>{try{", "window.TOPS_S3FLAG=window.TOPS_LAUNCH?true:(()=>{try{"],
  ["window.TOPS_SAVE_NS=TOPS_S3FLAG?{key:'doubleout_s3'", "window.TOPS_SAVE_NS=window.TOPS_LAUNCH?TOPS_LAUNCH.ns:TOPS_S3FLAG?{key:'doubleout_s3'"],
  ["k!=='doubleout_s3')localStorage.removeItem(k)", "k!=='doubleout_s3'&&!/^doubleout_s4/.test(k))localStorage.removeItem(k)"]];
// 'applied' (all three), 'none', or 'partial' (a half-patched game4.js: never shippable)
function status(src) { const cnt = b => src.split(b).length - 1; if (EDITS.some(([a, b]) => cnt(b) > 1)) return 'partial';   // an edit twice is as wrong as half an edit
  const n = EDITS.filter(([a, b]) => cnt(b) === 1).length; return n === EDITS.length ? 'applied' : n === 0 ? 'none' : 'partial'; }
function apply(src) {
  const st = status(src); if (st === 'applied') return src; if (st === 'partial') throw new Error('game4_launch: game4.js is partly patched');
  for (const [a, b] of EDITS) { const n = src.split(a).length - 1; if (n !== 1) throw new Error('game4_launch: anchor found ' + n + ' times: ' + a); src = src.replace(a, () => b); }
  return src; }
// the build's launch gate (build.js): fail closed. A half-patched game4.js never builds; LAUNCH_ON true needs the game4 edit; the staging
// override (?s4launch=1) is compiled in only for staging builds. Returns tc/launch.js as it ships.
function gate(launchSrc, g4src, staging, maint) {
  const st = status(g4src);
  if (st === 'partial') throw new Error('build: game4.js is partly patched for the S4 launch');
  if (/const LAUNCH_ON = true/.test(launchSrc) && st !== 'applied') throw new Error('build: tc/launch.js LAUNCH_ON is true but game4.js lacks the launch edit (wip/s4/game4_launch.patch)');
  const once = re => (launchSrc.match(re) || []).length === 1;
  if (!once(/const LAUNCH_ON = (true|false);/g) || !once(/const STAGING = false;/g) || !once(/const MAINT = false;/g)) throw new Error('build: tc/launch.js switches not found exactly once');
  // the maintenance build (TOPS_MAINT=1): needs the game4 edit (it plays the archive on its own slot), never a staging build
  if (maint && st !== 'applied') throw new Error('build: the maintenance build needs the game4 launch edit (wip/s4/game4_launch.patch)');
  if (maint && staging) throw new Error('build: a build is maintenance or staging, not both');
  let out = staging ? launchSrc.replace('const STAGING = false;', 'const STAGING = true;') : launchSrc;
  if (maint) out = out.replace('const MAINT = false;', 'const MAINT = true;');
  return out; }
module.exports = { apply, status, gate, EDITS };
