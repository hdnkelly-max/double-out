// First 30 s, part g of tests/s4-first30.js: the boot gate's cap (TOPS_NETGATE_MS), a late rollover and Retry, ?join= under gate failure, a double netBoot
// usage: node tests/s4-first30-g.js [dir]
process.env.F30_PART = 'g'; require('./s4-first30.js');
