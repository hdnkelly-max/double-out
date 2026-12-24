// Stills of the living miniatures. Run by tools/look/shots.js, group "diorama [venue ...]" (needs s4/look/diorama/*)
module.exports = async ({ open, boot, seed, clear, shot, safe, args, log }) => {
  const p = await open(390, 844, 2, true); await boot(p); await seed(p); await boot(p); await p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} }); await clear(p); const fs = require('fs');
  const vs = (args || '').split(' ').filter(Boolean), V = vs.length ? vs : ['pub'], EV = { pub: ['Kauri Cup', 'Dougie Pascoe', '4-2'], club: ['Waitākere Open', 'Shazza Brown', '5-3'], opens: ['Rotorua Open', 'Riki Holt', '6-4'], dpnz: ['DPNZ Tour 3', 'Ben Robb', '7-5'], tt: ['Trans-Tasman Championship', 'Damon Heta', '10-8'], tc: ['Players Championship 9', 'Jonny Clayton', '8-6'], palace: ['World Championship', 'Luke Littler', '7-4'] };
  for (const v of V) await safe('dio ' + v, async () => {
    if (!await p.evaluate(v => TOPS_DIORAMA.has(v), v)) { log.push('no art for ' + v); return; }
    const o = { venue: v, event: EV[v][0], opponent: EV[v][1], score: EV[v][2], date: '24 December 2026', player: 'Hayden Kelly', id: 't_' + v };
    await p.evaluate(o => { window.__done = 0; TOPS_DIORAMA.reveal(o).then(() => { window.__done = 1; }, e => { window.__done = 'ERR ' + e.message; }); }, o); await p.waitForSelector('.dio.on canvas', { timeout: 20000 });
    for (let i = 0; i < 10; i++) { await p.waitForTimeout(i < 2 ? 900 : 700); await shot(p, `dio_${v}_r${i}`); }
    await p.waitForSelector('.dio-cap.on', { timeout: 60000 }).catch(() => log.push('reveal did not settle ' + v)); await p.waitForTimeout(900); await shot(p, `dio_${v}_end`); await p.evaluate(() => { const b = document.querySelector('.dio [data-c]'); b && b.click(); }); await p.waitForTimeout(500);
    const u = await p.evaluate(async id => { const c = await TOPS_DIORAMA.shareCanvas(id); return c.toDataURL('image/jpeg', .92); }, o.id).catch(e => { log.push('share ' + e.message); return ''; }); if (u) fs.writeFileSync(require('path').join(process.argv[3] || 'shots_out', `dio_${v}_share.jpg`), Buffer.from(u.split(',')[1], 'base64'));
    await p.evaluate(id => { TOPS_DIORAMA.view(id); }, o.id); await p.waitForSelector('.dio-cap.on', { timeout: 40000 }); await p.waitForTimeout(3500); await shot(p, `dio_${v}_v0`);
    const b = { x: 195, y: 380 }; await p.evaluate(b => { const el = document.querySelector('.dio'), f = (t, x) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: b.y, pointerId: 1 })); f('pointerdown', 300); for (let x = 300; x >= 230; x -= 10) f('pointermove', x); f('pointerup', 230); }, b); await p.waitForTimeout(4000); await shot(p, `dio_${v}_v1`);
    await p.evaluate(() => document.querySelector('.dio [data-l]').click()); await p.waitForTimeout(3500); await shot(p, `dio_${v}_off`); await p.evaluate(() => TOPS_DIORAMA.close()); await p.waitForTimeout(500);
    await p.evaluate(v => { TOPS_DIORAMA.lower({ venue: v, title: TOPS_DIORAMA.NAMES[v], line: 'You are up. First event next week.' }); }, v); for (let i = 0; i < 5; i++) { await p.waitForTimeout(650); await shot(p, `dio_${v}_low${i}`); } await p.waitForTimeout(2500); await shot(p, `dio_${v}_low9`); await p.evaluate(() => TOPS_DIORAMA.close()); await p.waitForTimeout(400); });
  log.push(...await p.evaluate(() => (window.TOPS_LIT_ERR || []).slice(0, 20)));
};
