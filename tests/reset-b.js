// tests/reset-b.js <dir> (Q&D 30 Nov): tests/reset.js, part b: the start gate (practice, drill, exhibition), a held start, a stale page.
// reset.js runs past CI's 10-minute cap in one go, so the fast suite runs it as three parts. usage: node tests/reset-b.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'start hold stale';
require('./_reset-core.js');
