// Sponsor rebuild in the real page (390x844, ?s3=1&s4=1): a legacy 'shot' deal migrates to a 14-list sponsor with its darts owned; a promotion puts offers on the phone;
// signing grants darts/flights/shirt kit and one active sponsor; 10 matches settle a contract (hit pays a gift, two misses end it softly with a smaller offer).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: +(process.env.H || 844) }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + '?s3=1&s4=1', { timeout: 180000 });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_SPONSORS, null, { timeout: 240000 }); await p.waitForTimeout(800);
  // 1 legacy migration: a career signed with the old 'shot' deal
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 400; $('login').hidden = true; c.circuit.level = 1; c.tier = 1; save.sponsor = 'shot'; save.sp = null; persist(); TOPS_SPONSORS.migrate(); });
  await p.waitForTimeout(500);
  out.mig = await p.evaluate(() => ({ id: save.sp && save.sp.id, spon: save.sponsor, own: save.owned.filter(x => /^sp_/.test(x)), kit: TOPS_SPONSORS.kit() && TOPS_SPONSORS.kit().brand, flight: !!TC_API.st().unl.flight_sp_shot }));
  if (out.mig.id !== 'shot' || !out.mig.own.includes('sp_shot') || !out.mig.flight || !out.mig.kit) fail.push('migration ' + JSON.stringify(out.mig));
  out.houseShot = await p.evaluate(() => TOPS_HOMEITEMS.stateOf(career()).owned.filter(x => x === 'wd_neon')); if (out.houseShot.length !== 1) fail.push('real-brand house gift (Shot: neon bullseye) ' + JSON.stringify(out.houseShot));
  // 2 offers on a promotion
  await p.evaluate(() => { save.sp.id = null; save.sp.c = null; save.sponsor = null; TOPS_SPONSORS.feed({ won: true, n180: 0, bigCos: [], avg: 30 }, { done: true, fin: 'W', up: { to: 2 } }); });
  out.off = await p.evaluate(() => { const o = save.sp.offers; return o && o.list.map(x => x.id); });
  if (!out.off || out.off.length < 2) fail.push('offers ' + JSON.stringify(out.off));
  await p.evaluate(() => { career().circuit.level = 2; TOPS_RB.open('circuit'); }); await p.waitForTimeout(1500);
  // doc 133 pass 2: ONE collapsed row on the phone; View Offer -> contract; nothing is signed until the contract's Sign button
  const btn = await p.evaluate(() => ({ row: document.querySelectorAll('#rbApp [data-sp="offers"]').length, sign: document.querySelectorAll('#rbApp [data-sp^="sign:"]').length })); out.btns = btn; if (btn.row !== 1 || btn.sign) fail.push('one offers row, no Sign on the phone ' + JSON.stringify(btn));
  if (SH) await p.screenshot({ path: SH + '_offers.png' });
  await p.evaluate(() => document.querySelector('#rbApp [data-sp="offers"]').click()); await p.waitForTimeout(300);
  const views = await p.evaluate(() => document.querySelectorAll('#s4spSheet [data-sp^="view:"]').length); if (views < 2) fail.push('comparison sheet offers ' + views);
  if (SH) await p.screenshot({ path: SH + '_compare.png' });
  await p.evaluate(() => document.querySelector('#s4spSheet [data-sp^="view:"]').click()); await p.waitForTimeout(300);
  out.preSign = await p.evaluate(() => ({ id: save.sp.id, offers: !!save.sp.offers, sign: document.querySelectorAll('#s4spSheet [data-sp^="sign:"]').length, dl: document.querySelectorAll('#s4spSheet dt').length }));
  if (out.preSign.id || !out.preSign.offers || out.preSign.sign !== 1 || out.preSign.dl !== 5) fail.push('viewing an offer must not sign: ' + JSON.stringify(out.preSign));
  if (SH) await p.screenshot({ path: SH + '_contract.png' });
  await p.evaluate(() => document.querySelector('#s4spSheet [data-sp^="sign:"]').click()); await p.waitForTimeout(300);
  out.reveal = await p.evaluate(() => !!document.getElementById('s4spReveal')); if (!out.reveal) fail.push('signing reveal');
  if (SH) await p.screenshot({ path: SH + '_reveal.png' }); await p.waitForTimeout(1800);
  out.signed = await p.evaluate(() => ({ id: save.sp.id, spon: save.sponsor, offers: save.sp.offers, barrel: save.barrel, own: save.owned.filter(x => /^sp_/.test(x)), parcel: !!document.getElementById('s4spParcel') }));
  if (!out.signed.id || out.signed.id !== out.signed.spon || out.signed.offers || !out.signed.own.includes('sp_' + out.signed.id)) fail.push('sign ' + JSON.stringify(out.signed));
  out.housePossum = await p.evaluate(() => ({ owned: TOPS_HOMEITEMS.stateOf(career()).owned.includes('sp_possum'), enabled: (window.TOPS_HOMECAT || TOPS_HOMEITEMS.homecat()).filter(x => x.id === 'sp_possum').map(x => x.enabled) })); if (!out.housePossum.owned || out.housePossum.enabled[0] !== true) fail.push('Possum shelf granted with art ' + JSON.stringify(out.housePossum));
  if (SH) await p.screenshot({ path: SH + '_parcel.png' });
  // 3 contract: a good run of 10 pays within the cap and settles
  const run = (won, n180) => p.evaluate(([w, n]) => { TOPS_SPONSORS.feed({ won: w, n180: n, bigCos: [], avg: 30 }, {}); return { m: save.sp.c && save.sp.c.m, id: save.sp.id }; }, [won, n180]);
  const b0 = await p.evaluate(() => career().bank); let last; for (let i = 0; i < 10; i++) last = await run(true, 2);
  const s1 = await p.evaluate(() => ({ bank: career().bank, hist: save.sp.hist.map(h => h.res).filter(Boolean), m: save.sp.c && save.sp.c.m, cap: save.sp.c && save.sp.c.cap, misses: save.sp.misses }));
  out.s1 = s1; if (!(s1.hist.includes('hit') || s1.hist.includes('beat')) || s1.m !== 0 || s1.bank <= b0) fail.push('good contract ' + JSON.stringify(s1));
  // 4 two misses in a row: soft goodbye, smaller offer, kit kept
  await p.evaluate(() => { save.sp.offers = null; });
  for (let i = 0; i < 10; i++) await run(false, 0); const m1 = await p.evaluate(() => ({ id: save.sp.id, misses: save.sp.misses }));
  for (let i = 0; i < 10; i++) await run(false, 0);
  out.s2 = await p.evaluate(() => ({ id: save.sp.id, spon: save.sponsor, misses: save.sp.misses, offers: save.sp.offers && save.sp.offers.list.map(o => o.small), own: save.owned.filter(x => /^sp_/.test(x)) }));
  if (m1.misses !== 1 || out.s2.id || out.s2.spon || !out.s2.offers || !out.s2.offers[0] || out.s2.own.length < 1) fail.push('two misses ' + JSON.stringify([m1, out.s2]));
  // 5 shop: unowned sponsor darts are not listed
  await p.evaluate(() => { try { showShop(); } catch (e) {} }); await p.waitForTimeout(500);
  const leak = await p.evaluate(() => [...document.querySelectorAll('#shopList .opt')].map(e => e.textContent).filter(t => /Fat Wallet Signature|Target Signature Series|Diamond Plus 90%|Phase 3 Gary/.test(t)).length); if (leak) fail.push('unowned sponsor darts in shop ' + leak);
  if (pe.length) fail.push('page errors ' + pe.slice(0, 3).join(' | '));
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: migration, phone offers, signing kit, contract hit, two misses end softly');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
