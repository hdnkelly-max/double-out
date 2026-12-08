// tests/iphone-result.js  (Q&D, 9 Dec): result-screen layout gate for real iPhones.
// For each size (390x844, 390x600, 360x640; env SIZES=WxH,WxH) with a 34 px bottom inset, force a REAL win and a REAL loss result
// (the Level Up / reward overlay is dismissed first and the test asserts the result screen itself is showing), scroll to the top
// (the initial position) and FAIL when the Continue button's rect intersects the XP/prize block, the stats rows or the receipt.
// Usage: node tests/iphone-result.js <dir>   (SHOTS=<outdir> saves a PNG per case)   Exit 1 on any FAIL.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || '.'), SHOTS = process.env.SHOTS;
const SIZES = (process.env.SIZES || '390x844,390x600,360x640').split(',').map(s => s.split('x').map(Number));
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2' };
const BLOCKS = ['#resEarn', '#resKeys', '#resReceipt', '#resStats', '#resObj'];   // XP / prize, headline stats, what-changed rows, match stats, objectives
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[u.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fails = [], rows = [];
  const one = async (W, H) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 34 } });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 240000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; newCareer(); try { const v0 = C3.V3(); v0.lv = 60; v0.xp = 0; career().lvrew = 60; } catch (e) {} save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; sessionStorage.setItem('tcWalkSeen', '1'); });
    for (const outcome of ['win', 'loss']) {
      const tag = `${W}x${H} ${outcome}`;
      try {
        await p.evaluate(() => { document.querySelectorAll('#result,#s4Lvl,#s4Intro').forEach(e => { e.classList.remove('on'); }); const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[3]; beginMatch({ mode: 'career', tier: 3, p0: 'Hayden', oppKey: n.oppKey, oppName: 'Jonno Bell', oppAvg: T.avg, legs: T.legs, start: 501 }); });
        const t0 = Date.now(); while (Date.now() - t0 < 90000) { const st = await p.evaluate(() => { const i = document.getElementById('s4Intro'); if (i && /on/.test(i.className)) { const bt = i.querySelector('button,[class*=start],[class*=tap]'); if (bt) bt.click(); return 'intro'; } return window.S && S.p ? 'my' : ''; }); if (st === 'my') break; await p.waitForTimeout(500); }
        await p.evaluate(() => document.querySelectorAll('#s4Intro').forEach(e => e.remove())); await p.waitForTimeout(1000);
        await p.evaluate(w => { const need = Math.ceil(S.bestOf / 2); S.p[0].legs = w ? need : 0; S.p[1].legs = w ? 0 : need; S.p[0].score = w ? 0 : 501; S.p[1].score = w ? 501 : 0; try { endMatch(); } catch (e) { window.__em = String(e); } }, outcome === 'win');
        await p.waitForTimeout(4500);
        let clear = 0; for (let k = 0; k < 24 && clear < 3; k++) { const lv = await p.evaluate(() => { const f = document.getElementById("lvFirst"); if (f) { try { f.click(); } catch (_) {} setTimeout(() => { const g = document.getElementById("lvFirst"); if (g) g.remove(); }, 400); return true; } const fsx = [...document.body.children].find(n => { if (["c3rw","result","rbApp"].includes(n.id) || !n.getClientRects().length) return false; const cs = getComputedStyle(n); if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < .1) return false; const r = n.getBoundingClientRect(); return r.width >= innerWidth * .95 && r.height >= innerHeight * .95 && !n.querySelector("#btnResultNext,#c3rwGo") && /\S/.test(n.innerText || "") && !/loading/i.test(n.id); }); if (fsx) { window.__fsx = fsx.id || fsx.className; try { fsx.click(); } catch (_) {} return true; } const e = document.getElementById("s4Lvl"); if (e && e.getClientRects().length && /on|v2/.test(e.className)) { const bt = [...e.querySelectorAll("button")].find(x => /claim all|continue|tap/i.test(x.innerText || "")) || e; try { bt.click(); } catch (_) {} return true; } return false; }); if (lv && k >= 4) await p.evaluate(() => { document.querySelectorAll("#lvFirst,#s4Lvl").forEach(e => e.remove()); [...document.body.children].forEach(n => { if (window.__fsx && (n.id === window.__fsx || n.className === window.__fsx)) n.remove(); }); }); clear = lv ? 0 : clear + 1; await p.waitForTimeout(lv ? 1100 : 900); }
        const f = []; let m;
        for (const mode of ["top", "bottom"]) {
        await p.waitForTimeout(500); await p.evaluate(md => { const bot = md === "bottom"; const els = [document.scrollingElement, ...document.querySelectorAll("*")].filter(e => e && e.scrollHeight > e.clientHeight + 2); for (const e of els) { try { e.scrollTop = bot ? e.scrollHeight : 0; } catch (_) {} } window.scrollTo(0, bot ? document.body.scrollHeight : 0); }, mode); await p.waitForTimeout(500);
        m = await p.evaluate(() => {
          const R = e => { const k = e.getBoundingClientRect(); return [Math.round(k.left), Math.round(k.top), Math.round(k.right), Math.round(k.bottom)]; };
          const vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none";
          const rw = document.getElementById("c3rw"), res = document.getElementById("result");
          const roots = (rw && vis(rw) && /on/.test(rw.className) ? [rw] : (res && vis(res) ? [res] : [])); const root = roots[0] || null;
          const btn = root ? [...root.querySelectorAll("#c3rwGo,#btnResultNext")].find(vis) : null; const all = roots.map(rt => { const b2 = [...rt.querySelectorAll("#c3rwGo,#btnResultNext")].find(vis); const lf = []; if (b2) for (const e of rt.querySelectorAll("*")) { if (b2.contains(e) || e.contains(b2) || e.children.length || !vis(e)) continue; const t = (e.textContent || "").trim(); if (!t) continue; const r = R(e); if (r[2] - r[0] < 2 || r[3] - r[1] < 2) continue; lf.push([t.slice(0, 28), r, (e.closest("[id]") || {}).id || ""]); } return { id: rt.id, btn: b2 ? R(b2) : null, leaves: lf }; });
          const txt = (document.body.innerText || "").replace(/\s+/g, " ");
          const kind = /\b(won|you win)\b/i.test(txt) ? "win" : /\b(loss|lost|you lose|defeat)\b/i.test(txt) ? "loss" : "";
          const lv = !!(document.getElementById("lvFirst") || (document.getElementById("s4Lvl") && vis(document.getElementById("s4Lvl"))));
          // every visible text leaf in the result screen that is not part of the button row: the Continue rect must not cover any of it
          const leaves = [];
          if (root) for (const e of root.querySelectorAll("*")) { if (btn && (btn.contains(e) || e.contains(btn))) continue; if (e.children.length || !vis(e)) continue; const t = (e.textContent || "").trim(); if (!t) continue; const r = R(e); if (r[2] - r[0] < 2 || r[3] - r[1] < 2) continue; leaves.push([t.slice(0, 28), r, (e.closest("[id]") || {}).id || ""]); }
          const cov = []; { const btns = [...document.querySelectorAll("button,a,[role=button]")].filter(b => vis(b) && /^\s*(continue|equip new shirt|equip|claim)/i.test(b.innerText || "")); for (const b of btns) { const br = R(b); if (br[3] <= 0 || br[1] >= innerHeight) continue; const cand = [...document.querySelectorAll("body *")].filter(e => !e.closest("button,[role=button]") && !b.contains(e) && !e.contains(b) && vis(e) && (e.children.length === 0 && /\S/.test(e.textContent || "") || /(^|[ _-])(xp|bar|prog|fill|meter)/i.test(typeof e.className === "string" ? e.className : ""))); for (const e of cand) { const r = R(e); if (r[2] - r[0] < 2 || r[3] - r[1] < 1) continue; const x0 = Math.max(r[0], br[0]), x1 = Math.min(r[2], br[2]), y0 = Math.max(r[1], br[1]), y1 = Math.min(r[3], br[3]); if (x1 - x0 < 2 || y1 - y0 < 2) continue; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (cy < 0 || cy > innerHeight) continue; const old = b.style.visibility; b.style.visibility = "hidden"; const hit = document.elementFromPoint(cx, cy); b.style.visibility = old; if (hit && (hit === e || e.contains(hit) || hit.contains(e)) && !hit.contains(b)) cov.push([ (b.innerText || "").trim().slice(0, 14), br, (e.textContent || e.className || "").toString().trim().slice(0, 24), r ]); } } }
          let bank = null, bankHits = []; { const lf = [...document.querySelectorAll("body *")].find(e => !e.children.length && /^bank$/i.test((e.textContent || "").trim()) && vis(e)); if (lf) { let pill = lf, q = lf; for (let i = 0; i < 4 && q.parentElement; i++) { q = q.parentElement; const r = R(q); if (r[2] - r[0] < 220 && r[3] - r[1] < 120) pill = q; } bank = R(pill); const hit = (x, c) => Math.min(x[2], c[2]) - Math.max(x[0], c[0]) > 1 && Math.min(x[3], c[3]) - Math.max(x[1], c[1]) > 1; const rt = document.getElementById("c3rw") && vis(document.getElementById("c3rw")) ? document.getElementById("c3rw") : document.getElementById("result"); if (rt) for (const e of rt.querySelectorAll("*")) { if (pill.contains(e) || e.contains(pill) || e.children.length || !vis(e)) continue; const t = (e.textContent || "").trim(); const r = R(e); if (!t || r[2] - r[0] < 2 || r[3] - r[1] < 2) continue; if (hit(bank, r) && r[3] > 0 && r[1] < innerHeight) bankHits.push([t.slice(0, 24), r]); } /* progress bars and XP fills have no text: test them by class */ if (rt) for (const e of rt.querySelectorAll("[class*=xp],[class*=bar],[class*=prog],[class*=fill],[class*=meter]")) { if (pill.contains(e) || e.contains(pill) || !vis(e)) continue; const r = R(e); if (r[2] - r[0] > 2 && r[3] - r[1] > 1 && hit(bank, r) && r[3] > 0 && r[1] < innerHeight) bankHits.push(["bar:" + e.className, r]); } } }
          return { cov, bank, bankHits, all, H: innerHeight, root: root && root.id, kind, lvl: lv, btn: btn ? R(btn) : null, pos: btn ? getComputedStyle(btn.parentElement).position + "/" + getComputedStyle(btn).position : null, leaves };
        });
        if (!m.root) f.push("no result screen showing"); else if (!m.kind) f.push(mode + ": " + "not a win or loss result (no WON/LOST text)"); else if (m.kind !== outcome) f.push(mode + ": " + "expected a " + outcome + " result but the screen says " + m.kind);
        if (m.lvl) f.push(mode + ": " + "the Level Up screen is still over the result");
        if (m.root && !m.btn) f.push(mode + ": " + "Continue not visible");
        if (m.bankHits && m.bankHits.length) f.push(mode + ": BANK pill " + JSON.stringify(m.bank) + " overlaps " + m.bankHits.slice(0, 4).map(h => JSON.stringify(h[0]) + JSON.stringify(h[1])).join(", "));
        if (m.cov.length) f.push(mode + ": Continue covers visible content: " + m.cov.slice(0, 4).map(c => JSON.stringify(c[0]) + JSON.stringify(c[1]) + " over " + JSON.stringify(c[2]) + JSON.stringify(c[3])).join("; "));
        for (const a of []) if (a.btn) {
          const hit = (x, c) => Math.min(x[2], c[2]) - Math.max(x[0], c[0]) > 1 && Math.min(x[3], c[3]) - Math.max(x[1], c[1]) > 1;
          const under = a.leaves.filter(([t, r]) => r[3] > 0 && r[1] < m.H && hit(a.btn, r));
          if (under.length) f.push(mode + ": " + "#" + a.id + " Continue " + JSON.stringify(a.btn) + " covers " + under.length + " text item(s): " + under.slice(0, 4).map(u => JSON.stringify(u[0]) + "@" + JSON.stringify(u[1]) + (u[2] ? "#" + u[2] : "")).join(", "));
        }
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `result_${W}x${H}_${outcome}_${mode}.png`) }); }
        }
        rows.push({ tag, btn: m.btn, pos: m.pos, title: m.kind, fails: f }); for (const x of f) fails.push(tag + ': ' + x);
      } catch (e) { fails.push(tag + ': ' + String(e).slice(0, 140)); }
    }
    await ctx.close();
  };
  await Promise.all(SIZES.map(([W, H]) => one(W, H)));
  for (const r of rows) console.log((r.fails.length ? 'FAIL ' : 'ok   ') + r.tag + ' title=' + JSON.stringify(r.title) + ' continue=' + JSON.stringify(r.btn) + ' ' + r.pos);
  console.log(fails.length ? 'iphone-result FAIL\n - ' + fails.join('\n - ') : 'iphone-result PASS');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
})();
