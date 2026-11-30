// tests/s4-bigstage-perf2.js <dir> (Q&D 30 Nov): tests/s4-bigstage.js part F only (the frame-time gate, Big Stage on v off), so each part
// fits CI's 10 minutes. usage: node tests/s4-bigstage-perf2.js <dir>
const path = require('path'); const d = path.resolve(process.argv[2] || path.join(__dirname, '..'));
process.argv = [process.argv[0], path.join(__dirname, 's4-bigstage.js'), d, '--perf-only'];
require('./s4-bigstage.js');
