/* The Season 4 launch's change to game4.js (protected: Hayden applies it; wip/s4/game4_launch.patch is the same change as a diff).
   Three one-line edits, all inert while window.TOPS_LAUNCH is null (tc/launch.js: LAUNCH_ON false), so applying it early changes nothing:
   1 TOPS_S3FLAG: with the launch on, always true (Season 4 and the Season 3 archive both run on Season 3's code)
   2 TOPS_SAVE_NS: with the launch on, the slot tc/launch.js decided (doubleout_s4 / tops_saves_s4 / tops_save4_put, or the archive)
   3 the Season 1 device wipe never removes the Season 4 save (doubleout_s4) or the archive slot
   apply(src) returns the patched source; it throws if an anchor isn't found exactly once (so a changed game4.js can't be half-patched),
   and returns src unchanged if it's already applied. Used by build.js only when TOPS_GAME4_LAUNCH=1 (tests and staging). */
const EDITS = [
  ["window.TOPS_S3FLAG=(()=>{try{", "window.TOPS_S3FLAG=window.TOPS_LAUNCH?true:(()=>{try{"],
  ["window.TOPS_SAVE_NS=TOPS_S3FLAG?{key:'doubleout_s3'", "window.TOPS_SAVE_NS=window.TOPS_LAUNCH?TOPS_LAUNCH.ns:TOPS_S3FLAG?{key:'doubleout_s3'"],
  ["k!=='doubleout_s3')localStorage.removeItem(k)", "k!=='doubleout_s3'&&k!=='doubleout_s4')localStorage.removeItem(k)"]];
function apply(src) {
  if (src.includes(EDITS[1][1])) return src;
  for (const [a, b] of EDITS) { const n = src.split(a).length - 1; if (n !== 1) throw new Error('game4_launch: anchor found ' + n + ' times: ' + a); src = src.replace(a, () => b); }
  return src; }
module.exports = { apply, EDITS };
