// tests/reset-c1.js <dir> (DQ 6 Dec, CI speed-up approved by Hayden): tests/reset.js, part c1: signed in, cloud ok (reset happens), incl. the save v3 newer-copy cases A-D.
// Same cases as before, split so CI can run them in parallel shards (was reset-a / reset-c). ONLY='ok'. usage: node tests/reset-c1.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'ok';
require('./_reset-core.js');
