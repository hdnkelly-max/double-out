// tests/reset-b2.js <dir> (DQ 6 Dec, CI speed-up approved by Hayden): tests/reset.js, part b2: a held start (reward pending) and a stale page.
// Same cases as before, split so CI can run them in parallel shards (was reset-b). ONLY='hold stale'. usage: node tests/reset-b2.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'hold stale';
require('./_reset-core.js');
