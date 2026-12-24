// FIRSTDART, the deferred creator and the keep-creator cases (parts C and D: the 'Name your player' chip, fresh() fail-closed cases). Shared code: tests/_firstdart-core.js
require('./_firstdart-core')('c').catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
