// doc 82: walk the live UI a friend sees after switch-on and record every visible label. node ui82.js <dir> <out> 
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
(async () => { const dir = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), QS = process.env.QS || '?v3=1'; fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const t = /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.png$/.test(u) ? 'image/png' : /\.json$/.test(u) ? 'application/json' : /\.svg$/.test(u) ? 'image/svg+xml' : 'application/octet-stream'; r.writeHead(200, { 'content-type': t }); r.end(d); }); }).listen(0); await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const pe = []; p.on('pageerror', e => pe.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.route(/three\.min\.js/, r => r.fulfill({ path: dir + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  if (!process.env.FRESH) await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  const rep = []; let n = 0;
  const labels = () => p.evaluate(() => { const vis = e => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; };
    const bt = [...document.querySelectorAll('button,[role=button],a,[data-t],[onclick]')].filter(vis).map(e => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    const hd = [...document.querySelectorAll('h1,h2,h3,h4,.rb-h,.tc-h,[class*=title],[class*=head]')].filter(vis).map(e => (e.innerText || '').replace(/\s+/g, ' ').trim()).filter(s => s && s.length < 80);
    return { buttons: [...new Set(bt)].slice(0, 60), heads: [...new Set(hd)].slice(0, 40) }; }).catch(e => ({ err: e.message }));
  const shot = async (name) => { n++; const f = String(n).padStart(2, '0') + '-' + name + '.png'; await p.screenshot({ path: path.join(OUT, f), timeout: 60000 }).catch(() => {}); rep.push({ f, l: await labels() }); console.log('shot', f); };
  const clickText = async (re, scope) => p.evaluate(([src, sc]) => { const R = new RegExp(src, 'i'); const vis = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; };
    const c = [...document.querySelectorAll((sc || '') + ' button,' + (sc || '') + ' [role=button],' + (sc || '') + ' a,' + (sc || '') + ' [data-t]')].filter(e => vis(e) && R.test((e.innerText || e.getAttribute('aria-label') || '').trim()));
    if (!c.length) return null; c[c.length - 1].click(); return (c[c.length - 1].innerText || '').trim().slice(0, 60); }, [re.source, scope]).catch(() => null);
  // a friend's existing career save, made on a pre-switch build: a career, the v2 look, welcome seen
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html${QS}`, { timeout: 180000 });
  await p.waitForFunction(() => window.TC_API && typeof V !== 'undefined' && V._qa, null, { timeout: 240000 }); await p.waitForTimeout(4000);
  await shot('boot');
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; const L = { base: 'ray', body: 'heavy', face: 'clean', acc: ['glasses', 'band', 'cap'], accSet: true }; save.look = Object.assign({}, save.look || {}, { s3: L }); save.vlook = L; newCareer(); save.tcWelSeen = 1; save.tcIntro = Date.now(); persist(); });
  await p.reload(); await p.waitForFunction(() => window.TC_API && typeof V !== 'undefined' && V._qa, null, { timeout: 240000 }); await p.waitForTimeout(8000);
  await p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} try { showTitle(); } catch (e) {} }); await p.waitForTimeout(6000);
  await shot('reopen');   // what a friend sees on first open after the switch (New look card?)
  for (let i = 0; i < 4; i++) { const t = await clickText(/^(continue|got it|let'?s go|play|ok|nice|close|tap to (start|continue)|enter|career|start)$/); rep.push({ click: t }); if (!t) break; await p.waitForTimeout(3000); await shot('after_' + (t || '').replace(/\W+/g, '_')); }
  if (!(await p.evaluate(() => !!document.querySelector('#rbTabs button')))) { await p.evaluate(() => { try { showHub('play'); } catch (e) {} }); await p.waitForTimeout(4000); await shot('hub'); }
  const tabs = await p.evaluate(() => [...document.querySelectorAll('#rbTabs button')].map(b => b.dataset.t + ':' + b.innerText.replace(/\s+/g, ' ').trim())).catch(() => []); rep.push({ tabs });
  const lk = tabs.find(t => /locker/i.test(t)); if (lk) { await p.evaluate(k => document.querySelector(`#rbTabs button[data-t="${k}"]`).click(), lk.split(':')[0]); await p.waitForTimeout(4000); await shot('locker');
    for (let y = 0; y < 3; y++) { await p.evaluate(() => { const s = document.querySelector('#rbApp .rb-body, #rbApp [class*=scroll], #rbApp'); if (s) s.scrollBy(0, 500); window.scrollBy(0, 500); }); await p.waitForTimeout(1200); await shot('locker_scroll' + y); }
    await p.evaluate(() => { const s = document.querySelector('#rbApp .rb-body, #rbApp [class*=scroll], #rbApp'); if (s) s.scrollTo(0, 0); window.scrollTo(0, 0); });
    const ed = await clickText(/(look|edit|change|customi[sz]e|tweak|style|appearance|creator)/, '#rbApp'); rep.push({ editClick: ed }); await p.waitForTimeout(5000); await shot('look_editor');
    const inner = await p.evaluate(() => [...document.querySelectorAll('#s3Cre button, #s3Cre [role=tab], [id*=Cre] button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []); rep.push({ editorButtons: [...new Set(inner)] }); }
  await p.evaluate(() => { const l = document.querySelector('#rbTabs button[data-t="locker"]'); l && l.click(); }); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('#rbMenu').click()); await p.waitForTimeout(1200); await shot('menu');
  rep.push({ menu: await p.evaluate(() => [...document.querySelectorAll('#rbMenuSheet button')].map(b => b.innerText.trim())) });
  await p.evaluate(() => document.querySelector('#rbMenuSheet [data-m="look"]').click()); await p.waitForTimeout(6000); await shot('edit_look');
  rep.push({ creator: await p.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight; }; return [...document.querySelectorAll('#creator button, #creator h1, #creator h2, #creator h3, #creator label, #creator .cx-sec > *:first-child, #creator [class*=tab]')].filter(vis).map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean); }) });
  for (let y = 0; y < 3; y++) { await p.evaluate(() => { const c = document.querySelector('#creator'); if (c) { c.scrollBy(0, 600); (c.querySelector('[class*=scroll],.cx-body') || c).scrollBy(0, 600); } window.scrollBy(0, 600); }); await p.waitForTimeout(1500); await shot('edit_look_s' + y); }
  // other routes to the look editor
  const routes = await p.evaluate(() => { const out = []; document.querySelectorAll('*').forEach(e => { const s = (e.getAttribute && (e.getAttribute('onclick') || '')) || ''; if (/s3Cre|openCreator|creator/i.test(s)) out.push(e.tagName + ':' + (e.innerText || '').trim().slice(0, 40)); }); return out.slice(0, 20); }).catch(() => []); rep.push({ routes });
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ qs: QS, rep, pe: pe.slice(0, 10) }, null, 1)); console.log('done', pe.length); await b.close(); srv.close(); process.exit(0); })();
