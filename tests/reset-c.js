// tests/reset-c.js <dir> (Q&D 30 Nov): tests/reset.js, part c: signed in: reset only on the cloud ok; refused, slow, other ok and switched off all skip.
// reset.js runs past CI's 10-minute cap in one go, so the fast suite runs it as three parts. usage: node tests/reset-c.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'signed';
require('./_reset-core.js');
