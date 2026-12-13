// FIRSTDART, the cold path (parts A and B: default ON vs ?firstdart=0; taps, seconds, a dart lands, at 390x844 and 360x640). Shared code: tests/_firstdart-core.js
require('./_firstdart-core')('ab').catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
