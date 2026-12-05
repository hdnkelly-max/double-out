// tests/reset-d.js <dir>: tests/_reset-core.js, part d: the desktop profile (two real matches and the fresh start after each).
// Split out of reset-b so each part fits CI's 10-minute cap on a slower runner; every case still runs. usage: node tests/reset-d.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'desktop';
require('./_reset-core.js');
