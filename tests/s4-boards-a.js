// part a of tests/s4-boards.js (pairs,killer): CI's 10-minute cap per file
process.argv[3] = 'pairs,killer'; if (!process.argv[2]) process.argv[2] = require('path').resolve(__dirname, '..');
require('./s4-boards.js');
