// tests/reset-b1.js <dir> (DQ 6 Dec, CI speed-up approved by Hayden): tests/reset.js, part b1: the start gate (practice, drill, exhibition).
// Same cases as before, split so CI can run them in parallel shards (was reset-b). ONLY='start'. usage: node tests/reset-b1.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'start';
require('./_reset-core.js');
