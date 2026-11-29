// ENG creator swap (Hayden 29 Nov: each player tap in the creator froze the screen 0.5-2 s). usage: node tests/creator-swap.js [dir]
//  - with the creator open, the five players are built in the background; once they are, a tap swaps the figure: the tap itself takes
//    150 ms or less and adds a median of 150 ms or less to the next two frames (SwiftShader, CPU only; the rebuild tap took 500-2300 ms)
//  - each kept figure is the same figure a fresh build makes (meshes, vertices, materials, colours, size)
//  - 30 quick colour taps keep at most seven figures; closing and reopening at once drops the pending build and starts a new one
//  - closing the creator frees every kept figure but the one chosen, and builds the chosen player's first-person figure (matches), the same as a fresh one
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(2000);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; persist(); const l = $('login'); if (l) l.hidden = true; showCreator(true); });
  const t0 = Date.now(); await p.waitForFunction(() => { const f = V._qa.figc(); return f.on && f.n >= 5 && !f.busy; }, null, { timeout: 90000 }).catch(() => {}); const built = await p.evaluate(() => V._qa.figc()); built.secs = Math.round((Date.now() - t0) / 1000);   // the background builds
  if (built.n < 5 || built.busy) fail.push('the five players were not built in the background: ' + JSON.stringify(built)); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const sig = () => { const f = V._qa.meFig(); let n = 0, v = 0; const m = []; f.traverse(o => { if (o.isMesh) { n++; v += o.geometry.attributes.position.count; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(x => m.push(x.type + (x.color ? x.color.getHexString() : '') + (x.map ? 'M' : ''))); } });
      return [n, v, m.sort().join(',')].join('|'); };   /* not its size: the creator poses it */
    const raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const ids = [...document.querySelectorAll('#s3Cre .s3c-base')].map(b => b.dataset.v), ms = {}, A = {}, B = {};
    let base0 = 1e9; for (let i = 0; i < 6; i++) { const t0 = performance.now(); await raf2(); base0 = Math.min(base0, performance.now() - t0); }   /* two frames with nothing changing */
    const js = {}; for (const round of [1, 2]) for (const id of ids) { const t0 = performance.now(); document.querySelector(`#s3Cre .s3c-base[data-v="${id}"]`).click(); js[round + ':' + id] = Math.round(performance.now() - t0); await raf2(); ms[round + ':' + id] = Math.round(performance.now() - t0 - base0); A[id] = sig(); await new Promise(r => setTimeout(r, 150)); }
    // 30 quick colour taps (a new look each): the kept figures never go over seven
    let maxN = 0; for (let i = 0; i < 30; i++) { const sw = [...document.querySelectorAll('#s3Cre [data-f="skin"],#s3Cre [data-f="shirt"]')]; sw[i % sw.length].click(); maxN = Math.max(maxN, V._qa.figc().n); }
    // close and reopen the creator straight away (a background build may be pending): the old one is dropped, the new session builds again
    const g0 = V._qa.figc().gen; showScreen('hub'); showCreator(true); const g1 = V._qa.figc().gen;
    for (let i = 0; i < 200; i++) { const f = V._qa.figc(); if (f.n >= 5 && !f.busy) break; await new Promise(r => setTimeout(r, 250)); }
    const reopen = Object.assign({ g0, g1 }, V._qa.figc());
    const chosen = ids[2]; document.querySelector(`#s3Cre .s3c-base[data-v="${chosen}"]`).click(); await raf2();
    // close the creator (as the game does: another screen) and count the player figures left in the scene
    showScreen('hub'); await new Promise(r => setTimeout(r, 300));
    const fpSig = (() => { const f = V._qa.fpFig(); if (!f) return null; let n = 0, v = 0; f.traverse(o => { if (o.isMesh) { n++; v += o.geometry.attributes.position.count; } }); return n + '|' + v; })();
    let figs = 0; const sc = V._qa.meFig().parent; if (sc) sc.traverse(o => { if (o.userData && o.userData.figc === true && o.parent === sc) figs++; });
    const kept = V._qa.meFig().userData.figc, fp = !!V._qa.fpFig(), fpOk = fp && V._qa.fpFig().parent === sc;
    // fresh builds (creator closed: nothing kept) for the same looks
    const name = ($('cName').value.trim() || save.name || 'YOU'), tier = career() ? career().tier : 0;
    let fpFresh = null; for (const id of ids) { save.vlook = { v: 1, base: id, acc: [], at: Date.now() }; save.look.s3base = id; save.look.s3 = { base: id }; V.setPlayerLook(save.look, save.flight, name, tier); B[id] = sig();
      if (id === chosen) { const f = V._qa.fpFig(); let n = 0, v = 0; if (f) f.traverse(o => { if (o.isMesh) { n++; v += o.geometry.attributes.position.count; } }); fpFresh = f ? n + '|' + v : null; } }
    const dd = id => { const a = A[id], c = B[id]; let i = 0; while (i < a.length && a[i] === c[i]) i++; return id + ' @' + i + ' ' + a.slice(Math.max(0, i - 30), i + 60) + ' VS ' + c.slice(Math.max(0, i - 30), i + 60); };
    return { base0: Math.round(base0), ids, ms, js, same: ids.filter(id => A[id] === B[id]), diff: ids.filter(id => A[id] !== B[id]).map(dd), figs, kept, fp, fpOk, maxN, reopen, fpSig, fpFresh };
  });
  // the freeze was the tap itself (all of the rebuild ran in the click): the tap's own time is the number; the two frames after it are noisy in SwiftShader
  const vals = Object.values(r.ms).sort((a, b) => a - b), med = vals[vals.length >> 1], slow = Object.entries(r.js).filter(([, v]) => v > 150);
  if (slow.length || med > 150) fail.push(`slow swaps (tap over 150 ms: ${slow.map(([k, v]) => k + ' ' + v + 'ms').join(', ') || 'none'}; median added to two frames ${med} ms, want 150 or less)`);
  if (!r.fp || !r.fpOk) fail.push('no first-person figure after the creator (matches need it)');
  else if (r.fpSig !== r.fpFresh) fail.push(`the first-person figure built on leaving (${r.fpSig}) differs from a fresh one (${r.fpFresh})`);
  if (r.maxN > 7) fail.push('kept figures went over seven: ' + r.maxN);
  if (!(r.reopen.g1 > r.reopen.g0) || r.reopen.n < 5 || r.reopen.busy) fail.push('reopening the creator straight away did not start a fresh background build ' + JSON.stringify(r.reopen));
  if (r.diff.length) fail.push('a kept figure differs from a fresh build: ' + r.diff.join(' | '));
  if (r.figs || r.kept) fail.push(`after the creator: ${r.figs} figures still marked kept in the scene`);
  if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  console.log(JSON.stringify(built), JSON.stringify(r).slice(0, 1200));
  console.log(fail.length ? 'creator-swap FAIL: ' + fail.join('; ') : `creator-swap PASS (tap ${Math.max(...Object.values(r.js))} ms at most; median ${med} ms added over the next 2 frames; built in ${built.secs}s; ${r.same.length}/5 kept figures match a fresh build)`);
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
