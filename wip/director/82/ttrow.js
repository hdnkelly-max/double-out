// doc 82: the Trans-Tasman edition row in the live Locker > Trophies view, v2 and v3, 390 and 360; locked-with-title (Buy), then worn (Take off); plus Locker > Loadout worn
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const dir = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] }); const pe = []; const rep = [];
  for (const [model, q] of [['v2', '?s3=1&s3x=0&v3=0'], ['v3', '?s3=1&s3x=0&v3=1']]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.removeItem('tops_s3x'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await p.goto('file://' + path.join(dir, 'index.html') + q);
    await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TOPS_PRESTIGE && window.TOPS_RB, null, { timeout: 180000 }); await p.waitForTimeout(2500);
    const open = async () => p.evaluate(async () => { try { showHub('play'); } catch (e) {} await new Promise(r => setTimeout(r, 1500)); const t = document.querySelector('[data-t="locker"]'); if (t) t.click(); await new Promise(r => setTimeout(r, 800));
      const tr = document.querySelector('[data-lk="troph"]'); if (tr) tr.click(); await new Promise(r => setTimeout(r, 1200)); const r = document.querySelector('[data-edrow="4"]'); if (r) r.scrollIntoView({ block: 'center' }); return r ? r.innerText.replace(/\s+/g, ' ') : null; });
    await p.evaluate(() => { save.authSeen = true; $('login').hidden = true; save.name = 'Hayden'; newCareer(); const c = career(), k = c.circuit; c.bank = 50000; k.level = 4; c.tier = 4;
      k.history.push({ week: 30, id: 'tt_1', n: 'Trans-Tasman', level: 4, fin: 'W', prize: 0, pts: 0 }); persist(); });
    const rows = {};
    rows.buy = await open();
    for (const [w, h] of [[390, 844], [360, 780]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); await p.evaluate(() => { const r = document.querySelector('[data-edrow="4"]'); if (r) r.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `tt-row-${model}-${w}-buy.png`) }); }
    await p.setViewportSize({ width: 390, height: 844 });
    rows.bought = await p.evaluate(async () => { const r = () => document.querySelector('[data-edrow="4"]'); for (let i = 0; i < 2; i++) { const bt = r() && r().querySelector('[data-ed-buy]'); if (bt) bt.click(); await new Promise(z => setTimeout(z, 400)); } return { row: r() && r().innerText.replace(/\s+/g, ' '), gear: TOPS_GEAR() && TOPS_GEAR().id }; });
    for (const [w, h] of [[390, 844], [360, 780]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); await p.evaluate(() => { const r = document.querySelector('[data-edrow="4"]'); if (r) r.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `tt-row-${model}-${w}-worn.png`) }); }
    await p.setViewportSize({ width: 390, height: 844 });
    rows.loadout = await p.evaluate(async () => { const l = document.querySelector('[data-lk="load"]'); if (l) l.click(); await new Promise(r => setTimeout(r, 2500)); const m = document.querySelector('#rbMain') || document.querySelector('#rbApp .rb-scr'); if (m) m.scrollTop = 0; return (document.querySelector('#rbApp') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 600); });
    await p.waitForTimeout(3000); await p.screenshot({ path: path.join(OUT, `tt-locker-${model}-390.png`) });
    await p.evaluate(() => { const e = [...document.querySelectorAll('#rbApp *')].find(x => x.children.length === 0 && /^Equipped$/i.test((x.innerText || '').trim())); if (e) e.scrollIntoView({ block: 'start' }); }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(OUT, `tt-locker-${model}-390-s.png`) });
    rep.push({ model, rows }); await p.close(); }
  fs.writeFileSync(path.join(OUT, 'ttrow.json'), JSON.stringify({ rep, pe: pe.slice(0, 5) }, null, 1)); console.log(JSON.stringify({ rep, pe: pe.slice(0, 3) }).slice(0, 2500)); await b.close(); process.exit(0); })();
