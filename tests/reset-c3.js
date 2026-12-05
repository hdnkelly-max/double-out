// tests/reset-c3.js <dir> (DQ 6 Dec, CI speed-up approved by Hayden): tests/reset.js, part c3: signed in, other device ok and switched off (reset skipped).
// Same cases as before, split so CI can run them in parallel shards (was reset-a / reset-c). ONLY='otherok off'. usage: node tests/reset-c3.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'otherok off';
require('./_reset-core.js');
