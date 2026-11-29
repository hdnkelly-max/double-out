// part b of tests/s4-boards.js (cricket,legs): CI's 10-minute cap per file
process.argv[3] = 'cricket,legs'; if (!process.argv[2]) process.argv[2] = require('path').resolve(__dirname, '..');
require('./s4-boards.js');
