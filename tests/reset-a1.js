// tests/reset-a1.js <dir> (DQ 6 Dec, CI speed-up approved by Hayden): tests/reset.js, part a1: two real matches on the iPhone profile, the fresh start after each.
// Same cases as before, split so CI can run them in parallel shards (was reset-a / reset-c). ONLY='iphone'. usage: node tests/reset-a1.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'iphone';
require('./_reset-core.js');
