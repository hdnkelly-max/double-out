// tests/reset-a.js <dir> (Q&D 30 Nov): tests/reset.js, part a: two real matches per profile (iPhone, Android; desktop runs in part b), the fresh start after each.
// reset.js runs past CI's 10-minute cap in one go, so the fast suite runs it as three parts. usage: node tests/reset-a.js <dir>
const path = require('path'); process.argv[2] = path.resolve(process.argv[2] || path.join(__dirname, '..')); process.env.ONLY = 'iphone android';
require('./_reset-core.js');
