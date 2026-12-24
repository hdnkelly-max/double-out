// ring (backlog 14, default on, ?ring=0 off): the pull pad says Let go at the smallest ring (never 'turns green'), the pad line is lime in the window, and the first 2 darts ever get one hint line while the pull builds. ?ring=0 = src: old label, no hint element, no style. Presentation only. No backend: supabase.co is blocked. usage: node tests/s4-ring.js [dir]
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, s) => { const fp = path.join(dir, decodeURIComponent(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); fs.readFile(fp, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': T[path.extname(fp)] || 'application/octet-stream' }); s.end(d); }); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const { chromium } = require('playwright'); let b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
  const open = async (qs, vw, tt) => { const ctx = await b.newContext({ viewport: vw || { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(`http://127.0.0.1:${port}/index.html${qs}`, { timeout: 480000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 480000 }); await p.waitForTimeout(1000);
    await p.evaluate(tt => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = tt; persist(); $('login').hidden = true; playNext(); }, tt == null ? 40 : tt);
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && document.getElementById('pullPad'), null, { timeout: 120000 }); return { ctx, p, errs }; };
  const closeIntro = async p => { await p.waitForFunction(() => document.getElementById('s4Intro'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500); await p.evaluate(() => { const e = document.getElementById('s4Intro'); if (e) { window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' })); } }); await p.waitForFunction(() => !document.getElementById('s4Intro'), null, { timeout: 8000 }).catch(() => f.push('intro did not close')); await p.waitForFunction(() => S && !S.busy && S.bull !== undefined, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500); };
  // shared in-page helpers
  const shotDir = process.env.RING_SHOTS || ''; if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  const lime = c => /rgb\(198, ?243, ?107\)|rgb\(63, ?191, ?127\)/.test(c);   /* 24 Dec: the look's one green, #3FBF7F, replaces lime in the window */
  for (const vw of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    const tag0 = `${vw.width}x${vw.height}`;
    for (const [qs, tt, mode] of [['?s3=1&s4=1', 0, 'on'], ['?s3=1&s4=1', 5, 'on5'], ['?s3=1&s4=1&ring=0', 0, 'off']]) {
      const tag = `${tag0} ${mode}`; const { ctx, p, errs } = await open(qs, vw, tt); await closeIntro(p);
      const o = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const pa = document.getElementById('pullArea'), lab = document.getElementById('paLabel');
        if (S.bull) { S.bull = null; S.cur = 0; startTurn(); await w(300); } S.noPullUntil = 0; S.busy = false; if (S.pulling) cancelPull(); await w(150);
        const o = { flag: !!(window.TOPS_RING && TOPS_RING.enabled), hasEl: !!document.querySelector('.pa-ringhint'), hasCss: !!document.getElementById('ring-css'), throws: save.totThrows };
        document.body.classList.remove('s4ft-on'); /* a press on the pad clears the first-time chip, as in play */ S.pulling = true; S.over = false; S.inWin = false; S.pull = 0.3; S.pullSrc = 'pad'; feelPadTick(performance.now()); await w(450);
        const hint = document.querySelector('.pa-ringhint'); o.label = lab.textContent; o.cls = pa.className; o.hintOp = hint ? +getComputedStyle(hint).opacity : -1; o.hintText = hint ? hint.textContent : '';
        const hr = hint && hint.getBoundingClientRect(); o.hintRect = hr ? [hr.left, hr.top, hr.right, hr.bottom].map(Math.round) : null; const lr = lab.getBoundingClientRect(); o.labRect = [lr.left, lr.top, lr.right, lr.bottom].map(Math.round); o.labVis = getComputedStyle(lab).visibility !== 'hidden' && lab.getClientRects().length > 0; o.vw = innerWidth;
        const win = document.getElementById('paWin'); o.winBg = getComputedStyle(win).backgroundColor; o.winShown = getComputedStyle(win).display !== 'none';
        if (window.__dbg !== 0) { const d = {}; for (const id of ['pullArea', 'pullPad', 'paLabel', 'paTrack', 'paWin']) { const e = document.getElementById(id), c = getComputedStyle(e), r = e.getBoundingClientRect(); d[id] = [c.display, c.visibility, c.opacity, c.zIndex, [r.left, r.top, r.right, r.bottom].map(Math.round).join(',')].join(' '); } o.dbg = d; } return o; });
      if (shotDir) await p.screenshot({ path: path.join(shotDir, `ring-${tag0}-${mode}-pulling.png`) });
      const o2 = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); Object.defineProperty(S, 'inWin', { get: () => true, set() {}, configurable: true }); feelPadTick(performance.now()); await w(450); /* the frame loop writes S.inWin every frame, so pin it for the read */ const lab = document.getElementById('paLabel'), hint = document.querySelector('.pa-ringhint');
        const r = { label: lab.textContent, color: getComputedStyle(lab).color, hintOp: hint ? +getComputedStyle(hint).opacity : -1 }; delete S.inWin; S.inWin = false; S.pulling = false; S.pull = 0; S.pullSrc = null; return r; });
      console.log(tag, JSON.stringify(o), JSON.stringify(o2));
      if (mode === 'off') { if (o.flag || o.hasEl || o.hasCss) f.push(`${tag}: ?ring=0 left traces ${JSON.stringify([o.flag, o.hasEl, o.hasCss])}`); if (o.label !== 'Release when the ring turns green') f.push(`${tag}: ?ring=0 label ${o.label}`); if (/198, ?243/.test(o2.color)) f.push(`${tag}: ?ring=0 in-window label is lime ${o2.color}`); }
      else {
        if (!o.flag || !o.hasEl || !o.hasCss) f.push(`${tag}: default is not on ${JSON.stringify([o.flag, o.hasEl, o.hasCss])}`);
        if (o.label !== 'Let go at the smallest ring') f.push(`${tag}: label ${o.label}`);
        if (/green/i.test(o.label)) f.push(`${tag}: label still says green`);
        if (!lime(o2.color)) f.push(`${tag}: in-window ${o2.label} ${o2.color}`);
        if (mode === 'on') { if (!(o.hintOp >= 0.9) || o.hintText !== 'Release at the smallest ring. Red means late.') f.push(`${tag}: hint not shown ${o.hintOp} ${o.hintText}`); if (o2.hintOp > 0.1) f.push(`${tag}: hint still on in the window`);
          if (!o.hintRect || o.hintRect[0] < 0 || o.hintRect[2] > o.vw) f.push(`${tag}: hint outside viewport ${o.hintRect}`); /* 24 Dec (look-hud): one line at a time, in the dock: while the hint is up the label is away */ if (o.hintRect && o.labVis && !(o.hintRect[3] <= o.labRect[1] + 2)) f.push(`${tag}: hint overlaps the label ${o.hintRect} vs ${o.labRect}`); }
        else if (o.hintOp > 0.1) f.push(`${tag}: hint shown after ${o.throws} darts`);
      }
      if (errs.length) f.push(`${tag}: page errors ${errs.slice(0, 2)}`); await ctx.close();
    }
  }
  console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-ring (default on: pull line says smallest ring, pad line lime in the window, hint on the first 2 darts only, gone in the window; ?ring=0 = old label, no element, no style)'); await b.close(); srv.close(); process.exit(f.length ? 1 : 0);
})();
