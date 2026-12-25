// Season 5 launch (first written for Season 4), part b of tests/s5-launch-rollover.js: accounts, devices, conflicts' failure paths, the production build, guest adoption
// (sections 8, 8b, 8c, 10). Split from part a so each fits CI's 10-minute test limit.
// usage: TOPS_PG=postgres://postgres@%2Ftmp:54329/postgres node tests/s5-launch-accounts.js [dir]
process.env.TOPS_S4L_PART = 'b'; require('./s5-launch-rollover.js');
