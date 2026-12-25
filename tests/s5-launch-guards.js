// Season 5 launch (first written for Season 4), part c of tests/s5-launch-rollover.js: ChatGPT implementation review r2 regressions (sign-out that can't keep progress, an
// auth change mid-save, a clean career mid-match, a slow pull, an accidental empty career vs Start a new career, key order) and the
// production build + guest adoption (sections 11 and 10). Split so each part fits CI's 10-minute test limit.
// usage: TOPS_PG=postgres://postgres@%2Ftmp:54329/postgres node tests/s5-launch-guards.js [dir]
process.env.TOPS_S4L_PART = 'c'; require('./s5-launch-rollover.js');
