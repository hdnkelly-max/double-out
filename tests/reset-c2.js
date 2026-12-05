// tests/reset-c2.js <dir> (DQ 6 Dec, CI speed-up approved by Hayden): tests/reset.js, part c2: signed in, cloud refused and slow (reset skipped).
// Same cases as before, split so CI can run them in parallel shards (was reset-a / reset-c). ONLY='refused slow'. usage: node tests/reset-c2.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'refused slow';
require('./_reset-core.js');
