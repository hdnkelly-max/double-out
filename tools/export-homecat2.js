#!/usr/bin/env node
// Writes docs/home-catalogue2.json from tc/homecat2.js (for Engine, Experience and Director). usage: node tools/export-homecat2.js
const X = require('../tc/homecat2.js'), fs = require('fs'), path = require('path');
const out = { note: 'Generated from tc/homecat2.js (node tools/export-homecat2.js). price = f(stage, size). stage 0-6 = house stage 1-7.', stages: X.STAGES, bands: X.BAND, cats: X.CATS.map(c => ({ cat: c.cat, label: c.n, slot: c.slot, area: c.area, anchor: c.anchor, items: c.items })) };
fs.writeFileSync(path.join(__dirname, '../docs/home-catalogue2.json'), JSON.stringify(out)); console.log('items', X.CATS.reduce((a, c) => a + c.items.length, 0));
