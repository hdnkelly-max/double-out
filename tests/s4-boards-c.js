// part c of tests/s4-boards.js (wcpairs,sets,off): CI's 10-minute cap per file
process.argv[3] = 'wcpairs,sets,off'; if (!process.argv[2]) process.argv[2] = require('path').resolve(__dirname, '..');
require('./s4-boards.js');
