// S4 night-end settlement (backlog 53, tc/s4settle.js, ?settle=1). usage: node tests/s4-settle.js [dir]   (STILLS=/path/dir saves 390x844 and 360x640 stills)
//  F  flag off: no settlement code runs (TOPS_SETTLE_LOADED unset), the debrief has no settlement node, and the built page minus our two blocks equals a build of the base commit
//  W  a win (Pub, 3 rounds)   L  a loss (Club, round 1)   P  a sponsor night (Club win with ?spret=1 and a signed sponsor): each, flag on:
//     the lines add up to the bank change the ENGINE made (bank before booking to bank after the last match), the Bank bar ends on the real bank,
//     green for money in, white for entry, no gold on these nights, every text 12px or more, every button 44px or more, no page errors
//  Never contacts supabase.co (aborted at the network).
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), cp = require('child_process'), os = require('os');
const dir = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(__dirname, '..')); const STILLS = process.env.STILLS || ''; const f = []; const log = s => console.log(s);
const STEP = (...a) => { if (process.env.DBG) console.log('    ' + a.join(' ')); };
const SLOW = +process.env.SLOW || 1; const wt = (p, ms) => p.waitForTimeout(ms * SLOW);
const SIZES = [[390, 844], [360, 640]].filter(([w]) => !process.env.SIZE || process.env.SIZE === String(w));
const SCEN = { win: { level: 0, spret: 0, win: true }, loss: { level: 1, spret: 0, win: false }, sponsor: { level: 1, spret: 1, win: true } };
const base = 'file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1&bench=1'; /* the debrief (tc/s4loop.js) only exists with ?bench=1 */
async function night(browser, name, w, h, settle) { let last; for (let t = 0; t < 4; t++) { try { return await night1(browser, name, w, h, settle); } catch (e) { last = e; log('  retry ' + name + ' ' + w + ' after: ' + String(e.message).split('\n')[0].slice(0, 80)); await new Promise(r => setTimeout(r, 15000)); } } throw last; }
async function night1(_b, name, w, h, settle) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-dev-shm-usage', '--renderer-process-limit=1'] }); try { return await night2(browser, name, w, h, settle); } finally { await browser.close().catch(() => {}); } }
async function night2(browser, name, w, h, settle) {
  const sc = SCEN[name], ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = [], hits = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (/supabase\.co/.test(r.url())) hits.push(r.url()); }); /* every supabase.co request is aborted by the route below; a response would mean one got through */
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|ERR_FAILED|favicon|URL scheme "file"/.test(m.text())) errs.push('console: ' + m.text().slice(0, 140)); });
  if (process.env.LEAN) await p.route(/\.glb(\?|$)/, r => r.abort()); /* LEAN: no 3D models, for a loaded box; the debrief draws the same without them (stills run without LEAN) */
  await p.route(/jsdelivr|googleapis|gstatic|cdnjs|supabase\.co|youtube/, r => r.abort());
  await p.goto(base + (sc.spret ? '&spret=1' : '') + (settle ? '&settle=1' : ''), { timeout: 300000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => typeof newCareer === 'function' && window.TOPS_S3 && typeof barrel === 'function', null, { timeout: 300000 }); await wt(p, 5000); STEP('loaded');
  await p.evaluate(sc => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); const c = career(); c.wins = 2; c.losses = 1; c.bank = 2000; c.circuit.level = sc.level; if (sc.spret) save.sponsor = 'harrows'; persist(); }, sc);
  await wt(p, 1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await wt(p, 8000); STEP('hub');
  await p.evaluate(() => { document.querySelectorAll('#s4Hm').forEach(e => e.remove()); try { save.s4cheeky = { on: false }; } catch (e) {} });
  const bankBefore = await p.evaluate(() => career().bank); let done = false;
  for (let m = 0; m < 6 && !done; m++) {
    await p.evaluate(sc => { document.querySelectorAll('#s4deb,#s4Hm,.tc-sheet,.tc-poster').forEach(e => e.remove()); try { showHub('play'); } catch (e) {} const c = career(); if (!c.circuit.live) { const id = (name => TOPS_CIRCUIT.calendar(c.circuit).filter(e => !e.invite).map(e => e.id).find(x => x === name))(window.__ev) || TOPS_CIRCUIT.calendar(c.circuit).filter(e => !e.invite)[0].id; TOPS_S3.book(id); }
      if (sc.win) { const k = c.circuit; while (k.live && k.live.round < k.live.rounds.length - 1) TOPS_CIRCUIT.result(k, true); persist(); } }, sc);
    STEP('booked'); await wt(p, 800); await p.evaluate(() => { V.walkOn = () => {}; TOPS_S3._playNow(); }); STEP('playNow'); await wt(p, process.env.QUICK ? 1800 : 5000); STEP('playing');
    const win = sc.win; await p.evaluate(win => { const hh = S.p.findIndex(q => !q.ai); S.p[hh].legs = win ? 9 : 0; S.p[1 - hh].legs = win ? 0 : 9; endMatch(); }, win); STEP('endMatch'); await wt(p, process.env.QUICK ? 2500 : 4500);
    for (let t = 0; t < 8; t++) { const sk = await p.evaluate(() => { const e = [...document.querySelectorAll('button,div,span,a')].filter(x => x.children.length === 0 && /^skip/i.test((x.textContent || '').trim()) && x.getBoundingClientRect().width > 0)[0]; if (e) { e.click(); return true; } return false; }); if (!sk) break; await wt(p, 1200); } /* the win cinematic covers the debrief until skipped */ await wt(p, 1500);
    done = await p.evaluate(() => !!(S.s3res && S.s3res.done)); if (process.env.DBG) log('  match ' + m + ' done=' + done);
  }
  const out = await p.evaluate(() => {
    const d = document.getElementById('s4deb'); const c = career(), k = c.circuit, hst = k.history[k.history.length - 1] || {};
    const num = t => { const m = /([+−-])?\$([\d,]+)/.exec(t || ''); return m ? (m[1] === '−' || m[1] === '-' ? -1 : 1) * +m[2].replace(/,/g, '') : null; };
    const rows = d ? [...d.querySelectorAll('.st-r')].map(r => ({ cls: r.className, label: (r.querySelector('.st-l') || {}).innerText, amt: num((r.querySelector('.st-a') || {}).innerText), col: getComputedStyle(r.querySelector('.st-a')).color })) : [];
    const bank = d && d.querySelector('.st-bank'); const bars = bank ? [...bank.querySelectorAll('.st-bar em')].map(e => num(e.innerText)) : [];
    const small = [], txt = d ? [...d.querySelectorAll('.st-wrap *')].filter(e => e.children.length === 0 && (e.textContent || '').trim() && getComputedStyle(e).display !== 'none') : []; txt.forEach(e => { const s = parseFloat(getComputedStyle(e).fontSize); if (s < 12) small.push((e.textContent || '').trim().slice(0, 12) + ' ' + s); });
    const btns = d ? [...d.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height > 0).map(b => ({ t: b.innerText.trim(), h: Math.round(b.getBoundingClientRect().height) })) : [];
    const me = d && d.querySelector('.s4d-me'), oa = d && d.querySelector('.s4d-oa');
    const fig = e => e ? [...e.querySelectorAll('img,canvas')].map(x => x.tagName + ':' + (x.currentSrc || x.src || '').slice(-60) + ':' + x.getBoundingClientRect().width + 'x' + x.getBoundingClientRect().height).join(' | ') : null;
    return { snap: localStorage.getItem('tops_settle_snap'), debt: k.debt, retTotal: k.retTotal, has: !!d, st: !!(d && d.querySelector('.st-wrap')), loaded: !!window.TOPS_SETTLE_LOADED, rows, chg: bank ? num(bank.querySelector('.st-chg').innerText) : null, bars, up: !!(bank && bank.classList.contains('up')), small, btns, bankNow: c.bank, hist: { prize: hst.prize, cost: hst.cost, ret: hst.ret || 0, fin: hst.fin }, done: !!(S.s3res && S.s3res.done), me: fig(me), opp: fig(oa), mdl: (() => { try { return { look: JSON.stringify(save.look || null).slice(0, 80), tier: ui.tier }; } catch (e) { return null; } })(), debrief: d ? d.className : null, legit: d ? d.querySelector('.s4d-hero h1').innerText : null };
  });
  if (STILLS && settle) { out.covers = await p.evaluate(() => { const d = document.getElementById('s4deb'); const z = +getComputedStyle(d).zIndex || 0; const r = []; document.querySelectorAll('body *').forEach(e => { if (d.contains(e) || e === d) return; const cs = getComputedStyle(e); if (cs.position === 'fixed' && cs.display !== 'none' && cs.visibility !== 'hidden' && e.getBoundingClientRect().width > 100 && e.getBoundingClientRect().height > 100 && +cs.zIndex >= z) r.push((e.id || e.className || e.tagName) + ':' + cs.zIndex); }); return r; }); log('  covers (z>=debrief): ' + out.covers.join(', ')); await p.evaluate(() => { ['s4Intro', 's4mom'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; }); }); /* the intro card is left over from the quick endMatch; the moment overlay is the win cut the player skips */ await wt(p, 600); }
  out.bankBefore = bankBefore; out.errs = errs; out.hits = hits; out.w = w; out.h = h;
  if (STILLS && settle) { fs.mkdirSync(STILLS, { recursive: true }); const fp = path.join(STILLS, `settle-${name}-${w}x${h}.png`); await p.screenshot({ path: fp }); out.still = fp; }
  await ctx.close(); return out;
}
function baseBuildEqual() {
  const BASE = process.env.SETTLE_BASE || '3a40b6b'; let tmp;
  try {
    const mk = (src, tag) => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'stl-' + tag + '-')); cp.execSync(`git -C ${JSON.stringify(dir)} archive ${src} | tar -x -C ${t}`); for (const n of ['assets', 'img', 'node_modules']) if (fs.existsSync(path.join(dir, n))) fs.symlinkSync(fs.realpathSync(path.join(dir, n)), path.join(t, n)); if (!fs.existsSync(path.join(t, 'remy.glb'))) fs.writeFileSync(path.join(t, 'remy.glb'), Buffer.from(fs.readFileSync(path.join(t, 'remy.b64.txt'), 'utf8').trim(), 'base64')); return t; };
    const a = mk(BASE, 'base'); tmp = a; cp.execSync('node build.js', { cwd: a, stdio: 'pipe' }); const b = mk('HEAD', 'head'); cp.execSync('git -C ' + JSON.stringify(dir) + ' diff HEAD --quiet || true'); // HEAD archive lacks uncommitted work: overlay the working files
    for (const n of ['build.js', 'tc/s4settle.js', 'tc/s4settle.css']) fs.copyFileSync(path.join(dir, n), path.join(b, n)); cp.execSync('node build.js', { cwd: b, stdio: 'pipe' });
    const norm = (t, s) => { let x = fs.readFileSync(path.join(t, 'index.html'), 'utf8'); if (s) { const css = fs.readFileSync(path.join(dir, 'tc/s4settle.css'), 'utf8'), js = fs.readFileSync(path.join(dir, 'tc/s4settle.js'), 'utf8'); const blk = `<style>${css}</style>\n<script>${js}</script>\n`; if (!x.includes(blk)) return null; x = x.replace(blk, ''); }
      return x.replace(/\d{13}/g, 'T').replace(/<script>window\.TOPS_LOAD&&TOPS_LOAD\.part\([^)]*\)<\/script>/g, '').replace(/\n(?=<style>|<script>)/g, ''); /* the build drops load-progress markers by byte position; they move when any block is added */ };
    const xa = norm(a, false), xb = norm(b, true); if (xb === null) return 'settle block not found in the head build'; if (xa !== xb && process.env.DBG) { let i = 0; while (xa[i] === xb[i]) i++; console.log(JSON.stringify(xa.slice(i - 60, i + 60)), JSON.stringify(xb.slice(i - 60, i + 60))); } return xa === xb ? '' : 'built page differs from base ' + BASE + ' outside the settle block (' + xa.length + ' vs ' + xb.length + ')';
  } catch (e) { return 'could not compare builds: ' + String(e.message).slice(0, 120); }
}
(async () => {
  if (process.env.BASEONLY) { const b0 = baseBuildEqual(); console.log(b0 ? 's4-settle base FAIL ' + b0 : 's4-settle base PASS: built page = base build + the settle block only'); process.exit(b0 ? 1 : 0); }
  const bf = process.env.NOBASE ? '' : baseBuildEqual(); if (bf) f.push('F ' + bf); else if (!process.env.NOBASE) log('F built page = base build + the settle block only');
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  for (const name of Object.keys(SCEN).filter(n => !process.env.ONLY || process.env.ONLY.split(',').includes(n))) {
    const off = process.env.NOOFF ? { loaded: false, has: true, done: true, st: false, errs: [], hits: [] } : await night(browser, name, 390, 844, false);
    if (off.loaded) f.push(`F ${name}: settle code loaded with the flag off`); if (!off.has || !off.done) f.push(`F ${name}: no debrief at night end with the flag off`); if (off.st) f.push(`F ${name}: settlement node present with the flag off`); if (off.errs.length) f.push(`F ${name} off: ${off.errs[0]}`);
    if (off.hits.length) f.push(`${name} off: contacted supabase.co`);
    for (const [w, h] of SIZES) {
      const o = await night(browser, name, w, h, true), tag = `${name} ${w}x${h}`;
      if (o.hits.length) f.push(`${tag}: contacted supabase.co`); if (o.errs.length) f.push(`${tag}: ${o.errs[0]}`);
      if (!o.done || !o.has) { f.push(`${tag}: no debrief at night end`); continue; } if (!o.st) { f.push(`${tag}: settlement not drawn`); continue; }
      const sum = o.rows.reduce((s, r) => s + r.amt, 0), engine = o.bankNow - o.bankBefore;
      if (sum !== engine) f.push(`${tag}: lines sum ${sum} but the engine moved the bank ${engine} (${o.bankBefore} to ${o.bankNow})`);
      if (o.chg !== engine) f.push(`${tag}: change chip ${o.chg} != engine ${engine}`);
      if (o.bars[0] !== o.bankBefore || o.bars[1] !== o.bankNow) f.push(`${tag}: bars ${o.bars} != ${o.bankBefore} to ${o.bankNow}`);
      const hasRow = k => o.rows.some(r => new RegExp(k, 'i').test(r.label)); if (o.hist.cost > 0 && !hasRow('Entry')) f.push(`${tag}: entry row missing`); if (o.hist.prize > 0 && !hasRow('Prize')) f.push(`${tag}: prize row missing`);
      if (name === 'sponsor') { if (!(o.hist.ret > 0) || !hasRow('Sponsor')) f.push(`${tag}: sponsor night without a sponsor row (ret ${o.hist.ret})`); } else if (hasRow('Sponsor')) f.push(`${tag}: sponsor row without a sponsor`);
      if (name === 'win' && !(o.hist.prize > 0)) f.push(`${tag}: win paid no prize`);
      o.rows.forEach(r => { if (/gold/.test(r.cls)) f.push(`${tag}: gold on a non-top-tier night`); if (r.amt > 0 && !/rgb\(71, 184, 129\)/.test(r.col)) f.push(`${tag}: money in not green (${r.col})`); if (r.amt < 0 && /rgb\(71, 184, 129\)|rgb\(242, 193, 78\)/.test(r.col)) f.push(`${tag}: money out is coloured (${r.col})`); });
      if (o.small.length) f.push(`${tag}: text under 12px ${o.small.join(', ')}`); const sb = o.btns.filter(b => b.h < 44); if (sb.length) f.push(`${tag}: buttons under 44px ${JSON.stringify(sb)}`); if (!o.btns.length) f.push(`${tag}: no buttons`);
      log(`  snap ${o.snap} debt ${o.debt} hist ${JSON.stringify(o.hist)}`); log(`${tag}: ${o.legit} rows ${o.rows.map(r => r.label.split('\n')[0] + ' ' + r.amt).join(', ')} | change ${o.chg} (bank ${o.bankBefore} to ${o.bankNow}) | player ${o.me} | opp ${o.opp}${o.still ? ' | ' + o.still : ''}`);
    }
  }
  await browser.close(); if (f.length) { console.log('s4-settle FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-settle PASS');
})().catch(e => { console.log('s4-settle FAIL crash ' + e.message); process.exit(1); });
