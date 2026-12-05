// tests/reset-a2.js <dir> (DQ 6 Dec, CI speed-up approved by Hayden): tests/reset.js, part a2: two real matches on the Android profile (the iPhone touch path), the fresh start after each.
// Same cases as before, split so CI can run them in parallel shards (was reset-a / reset-c). ONLY='android'. usage: node tests/reset-a2.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'android';
require('./_reset-core.js');
