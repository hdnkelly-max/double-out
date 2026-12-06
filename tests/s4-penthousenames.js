// Penthouse floor objects: shop names match Director's art (doc 20), ids and prices unchanged, money only. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const HI = require(path.join(dir, 'tc/homeitems.js'));
const want = { ru_slim: ['Rubber practice mat', 10], ru_oche: ['Precision oche mat', 50], ru_tour: ['Pub carpet runner', 260], oc_paint: ['Painted red throw line', 50], oc_alu: ['Aluminium toe rail', 260], oc_inlay: ['Raised timber oche', 1650], oc_led: ['Illuminated toe bar', null] };
for (const id in want) { const x = HI.BY[id]; if (!x) { f.push(id + ' missing'); continue; } if (x.n !== want[id][0]) f.push(id + ' name ' + x.n); if (want[id][1] != null && x.price !== want[id][1]) f.push(id + ' price ' + x.price + ' want ' + want[id][1]);
  const ft = HI.canFit(x, { tier: 0, newRooms: true, ups: 0 }); if (!ft.ok) f.push(id + ' not buyable by money alone: ' + ft.why); }
/* tints are explicit per row (tests/s4-itemrgb.js): each must match what Director drew, not the grey default */
const tone = { ru_slim: [52, 48, 44], ru_oche: [38, 38, 42], ru_tour: [138, 48, 42], oc_paint: [138, 48, 42], oc_alu: [92, 98, 104], oc_inlay: null };
for (const id in tone) { const x = HI.BY[id]; const c = JSON.stringify(x.rgb); if (tone[id] && c !== JSON.stringify(tone[id])) f.push(id + ' tint ' + c + ' want ' + JSON.stringify(tone[id])); if (c === '[120,116,108]') f.push(id + ' fell back to the default grey'); }
const rr = HI.BY.tb_royal; if (!rr || JSON.stringify(rr.rgb) !== '[138,48,42]') f.push('Royal red velvet must draw red, got ' + (rr && JSON.stringify(rr.rgb)));
const sv = HI.BY.tp_silver; if (!sv || JSON.stringify(sv.rgb) === '[120,116,108]') f.push('Engraved silver plates fell back to the default grey');
const ord = (a, b) => HI.BY[a].price < HI.BY[b].price; if (!(ord('oc_paint', 'oc_alu') && ord('oc_alu', 'oc_inlay') && ord('oc_inlay', 'oc_led'))) f.push('oche prices must rise line < rail < timber < LED');
if (!(ord('ru_slim', 'ru_oche') && ord('ru_oche', 'ru_tour'))) f.push('rug prices must rise rubber < precision < runner');
const names = HI.ITEMS.filter(x => /^x_/.test(x.cat)).map(x => x.n); ['Brass inlay oche', 'Oche-line rug', 'Slim entry mat', 'Tour-red runner', 'Brushed aluminium strip', 'LED edge oche', 'Painted red oche'].forEach(n => { if (names.includes(n)) f.push('old name still in shop: ' + n); });
if (f.length) { console.log('s4-penthousenames FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-penthousenames PASS');
