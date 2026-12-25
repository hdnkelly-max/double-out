// Is the export you downloaded whole? Compares a file saved from block E or E3 (docs/look/SEASON5.md) with the server's own counts and checksums, and prints the word file C asks for. Reads files only: no network, no database.
//   node tools/launch/check_export.js <export.json> <sums.json>
// export.json: the result of E or E3 as downloaded (a JSON array of { what, rows, md5, data }; a wrapper object, or text around the array, is fine).
// sums.json:   the result of ES or E4, asked for AFTER the download: the same lines without data.
// Checked, line by line: every table of the sums is in the file and no other; the rows in the file are as many as the server has; the checksum worked out here, from the text in the file, is the server's; every row is JSON that can be put back.
// For E3 (the frozen tables) the last line is:   set tops.export_ok = '<sum>';   run it in the same session as C_cards_reset.sql, which works the same sum out from the copies.
const fs = require('fs'), md5 = s => require('crypto').createHash('md5').update(s, 'utf8').digest('hex');
const FROZEN = ['tops_saves', 'tops_players', 'tops_mp_results', 'tc_owned', 'tc_picks', 'tc_pick_options', 'tc_pick_state', 'tc_unlocks', 'tc_loadouts', 'tc_trophies', 'tc_reward_events', 'tc_ach_awards', 'tc_ach_progress', 'tc_trades', 'tc_trade_items'].map(t => t + '_s4_final').sort();
const isRows = a => Array.isArray(a) && a.length > 0 && a.every(x => x && typeof x === 'object' && typeof x.what === 'string');
function rowsOf(v) {   // the array of lines, wherever it sits
  if (isRows(v)) return v;
  if (typeof v === 'string') { try { return rowsOf(JSON.parse(v)); } catch (e) {} for (let i = v.indexOf('['); i >= 0 && i < 5000; i = v.indexOf('[', i + 1)) for (let j = v.lastIndexOf(']'), n = 0; j > i && n < 20; j = v.lastIndexOf(']', j - 1), n++) { try { const r = JSON.parse(v.slice(i, j + 1)); if (isRows(r)) return r; } catch (e) {} } return null; }
  if (v && typeof v === 'object') for (const x of Object.values(v)) { const r = rowsOf(x); if (r) return r; } return null; }
function check(exp, sums) { const bad = [], lines = [], E = rowsOf(exp), S = rowsOf(sums); if (!E) bad.push('the export has no lines I can read'); if (!S) bad.push('the sums have no lines I can read'); if (bad.length) return { ok: false, bad, lines, word: null };
  const by = (a, n) => { const m = new Map(); a.forEach(r => { if (m.has(r.what)) bad.push(n + ': ' + r.what + ' is there twice'); m.set(r.what, r); }); return m; }, e = by(E, 'export'), s = by(S, 'sums'), out = new Map();
  for (const w of s.keys()) if (!e.has(w)) bad.push(w + ': not in the export'); for (const w of e.keys()) if (!s.has(w)) bad.push(w + ': not in the sums');
  for (const [w, r] of e) { const q = s.get(w); if (!q) continue; let d = r.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { bad.push(w + ': the data is cut off'); continue; } } d = d == null ? [] : d; if (!Array.isArray(d) || d.some(x => typeof x !== 'string')) { bad.push(w + ': the data is not a list of rows as text'); continue; }
    const n = d.length, h = n ? md5(d.join('|')) : null, want = q.md5 == null || q.md5 === '' ? null : q.md5; let broken = 0; d.forEach(x => { try { const o = JSON.parse(x); if (!o || typeof o !== 'object') broken++; } catch (y) { broken++; } });
    if (n !== +q.rows) bad.push(w + ': ' + n + ' rows in the file, ' + q.rows + ' on the server'); if (h !== want) bad.push(w + ': the checksum of the file is not the server\'s'); if (broken) bad.push(w + ': ' + broken + ' rows are not JSON'); lines.push(w + '  ' + n + '  ' + (h || '-')); out.set(w, n + ':' + (h || '-')); }
  const frozen = FROZEN.filter(w => e.has(w)); let word = null; if (frozen.length) { FROZEN.forEach(w => { if (!e.has(w)) bad.push(w + ': a frozen table is missing from the export'); }); if (!bad.length) word = md5(FROZEN.map(w => w + ':' + out.get(w)).join('|')); }
  return { ok: !bad.length, bad, lines, word }; }
module.exports = { check, rowsOf, FROZEN };
if (require.main === module) { const [a, b] = process.argv.slice(2); if (!a || !b) { console.log('usage: node tools/launch/check_export.js <export.json> <sums.json>'); process.exit(2); }
  const r = check(fs.readFileSync(a, 'utf8'), fs.readFileSync(b, 'utf8')); r.lines.forEach(l => console.log(l)); if (!r.ok) { console.log('STOP\n- ' + r.bad.join('\n- ')); process.exit(1); } console.log('SAME: every row the server has is in the file'); if (r.word) console.log("set tops.export_ok = '" + r.word + "';"); }
