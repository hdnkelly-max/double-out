// First 30 s, part d of tests/s4-first30.js: the review cases, the launch-layer cases and the boot gate (split so each part fits CI's 10-minute limit)
// usage: node tests/s4-first30-d.js [dir]
process.env.F30_PART = 'd'; require('./s4-first30.js');
