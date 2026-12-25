// The page is shipped as a small shell plus content-hashed files (24 Dec, look-perf). build.js makes the one-file page exactly as before, then calls split():
//   - everything up to and including the loading screen stays in the page, so the first paint needs nothing else;
//   - every script after it goes, in the same order, into assets/ui/app-<group>-<sha8>.js;
//   - every style goes into app-css-*.js, which puts it back in the page as a <style>: in a .css file url() and var(--x) pictures would resolve from assets/ui, not from the page;
//   - a module that starts with /*@when <expression>*/ is its own file, fetched in its place only when the expression is true;
//   - big data the title does not need (room lighting, dart shapes, the EXR reader) goes into its own files, fetched by tc/assetman.js.
// Why assets/ui: release.yml copies src's assets/ui/* to the site, main's assets/ is only ever added to, and a rollback restores assets/ with index.html, so a page
// still cached on a phone always finds the files it names. A file's name is its content: unchanged groups are not downloaded again after a release.
// Same behaviour as inline scripts: order, global scope and "one module's error does not stop the next" are kept. A module is wrapped in try/catch only when it
// declares nothing at the top level (let, const, function, class); one that does gets a file of its own.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = 'assets/ui'; const sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 8);
let T = null, A = null; try { T = require('terser'); A = require(require.resolve('acorn', { paths: [path.dirname(require.resolve('terser'))] })); } catch (e) {}
const CACHE = path.join(require('os').tmpdir(), 'tops-split-cache');

/* comments and spaces out, names kept (a crash report still reads); results are cached by content, so a rebuild takes a second */
function strip(code) { const k = path.join(CACHE, sha('v1' + code) + sha(code + 'v1') + '.js'); try { return fs.readFileSync(k, 'utf8'); } catch (e) {}
  const r = T.minify_sync(code, { compress: false, mangle: false, format: { comments: /^\**!|@license|@preserve/i, semicolons: true } }); if (r.error) throw r.error; try { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(k + '.' + process.pid, r.code); fs.renameSync(k + '.' + process.pid, k); } catch (e) {} return r.code; }
function shape(code) { const b = A.parse(code, { ecmaVersion: 2022 }).body; if (b.some(n => n.directive)) throw new Error('split: a module starts with a top-level directive ("use strict"): put it inside the function: ' + code.trim().slice(0, 80));
  return b.some(n => /^(Function|Class)Declaration$/.test(n.type) || (n.type === 'VariableDeclaration' && n.kind !== 'var')) ? 'own' : 'wrap'; }

/* css: comments out, runs of space to one, no space round { } ; , (never round : > + ~ or inside strings and url()) */
function cssMin(s) { let o = '', i = 0; const n = s.length; const push = c => { if (c === ' ') { if (!o || /[\s{};,]/.test(o[o.length - 1])) return; o += ' '; } else { if (/[{};,]/.test(c) && o[o.length - 1] === ' ') o = o.slice(0, -1); o += c; } };
  while (i < n) { const c = s[i]; if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; push(' '); continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && s[j] !== c) j += s[j] === '\\' ? 2 : 1; o += s.slice(i, j + 1); i = j + 1; continue; }
    if (/^url\(/i.test(s.slice(i, i + 4)) && !/["']/.test((s.slice(i + 4, i + 40).match(/^\s*(\S)/) || [])[1] || '')) { const e = s.indexOf(')', i); o += s.slice(i, e + 1); i = e + 1; continue; }
    if (/\s/.test(c)) push(' '); else push(c); i++; } return o; }

function split(page, opt) {
  if (!T || !A) return null; const files = {}; const put = (name, ext, body) => { const b = Buffer.isBuffer(body) ? body : Buffer.from(body, 'utf8'); const f = `${DIR}/app-${name}-${sha(b)}.${ext}`; files[f] = b; return f; };
  const swap = opt.swap || (x => x);
  const L = page.indexOf('id="loading"'); if (L < 0) throw new Error('split: no loader'); const cut = page.indexOf('</script>', L) + 9;   /* the loading screen and its own progress script */
  const head = page.slice(0, cut), rest = page.slice(cut); const lazy = { env: {} }; const seq = []; const css = []; const used = {};
  let group = 'lib', js = []; const name = g => { used[g] = (used[g] || 0) + 1; return used[g] > 1 ? g + used[g] : g; };
  const flush = () => { if (!js.length) return; const body = js.join('\n'); js = []; seq.push({ js: put(name(group), 'js', body), n: body.length }); };
  const re = /<!--@chunk:(\w+)-->|<(script|style)([^>]*)>([\s\S]*?)<\/\2>|<link[^>]*>/g; let m, last = 0;
  const gap = s => { if (s.trim()) { flush(); seq.push({ html: s.trim() + '\n', n: s.length }); } };
  while ((m = re.exec(rest))) { gap(rest.slice(last, m.index)); last = re.lastIndex;
    if (m[1]) { flush(); group = m[1]; continue; }
    if (!m[2]) { /* a stylesheet from another host never holds the page back */ const t = m[0]; seq.push({ html: (/rel="stylesheet"/.test(t) ? t.replace(/>$/, ` media="print" onload="this.media='all'">`) : t) + '\n', n: t.length }); continue; }
    const code = m[4]; if (m[2] === 'style') { css.push([group, code]); continue; }
    const src = (m[3].match(/src="([^"]+)"/) || [])[1];
    if (src) { if (/three\.js\/r128\/three\.min\.js/.test(src)) { flush(); seq.push({ js: put('three', 'js', fs.readFileSync('node_modules/three/build/three.min.js')), n: 600000 }); } else { flush(); seq.push({ html: m[0] + '\n', n: 1 }); } continue; }
    if (/^window\.TOPS_LOAD&&TOPS_LOAD\.part\('parse'/.test(code) || !code.trim()) continue;   /* the one-file page's own progress marks: this page gets its own below */
    if (/^\s*window\.TOPS_ENV=/.test(code)) { const E = JSON.parse(code.trim().replace(/^window\.TOPS_ENV=/, '').replace(/;$/, '')); for (const k in E) lazy.env[k] = put('env-' + k, 'bin', Buffer.from(E[k], 'base64')); continue; }
    if (/^window\.TOPS_DG_RAW=/.test(code)) { lazy.dg = put('dartgeo', 'js', code); continue; }
    if (/THREE\.EXRLoader\s*=/.test(code) && /fflate/.test(code)) { lazy.exr = put('exr', 'js', strip(code)); continue; }
    if (/^window\.RIG_URL=/.test(code)) { flush(); seq.push({ html: `<script>${code}</script>\n`, n: 1 }); continue; }   /* release.yml reads this literal in index.html */
    const wh = code.match(/^\/\*@when (.*?)\*\/\n/);
    if (wh) { flush(); const min = strip(code.slice(wh[0].length)); const f = put(name('opt' + group), 'js', shape(code) === 'own' ? min : `try{${min}\n}catch(e){__terr(e)}`); seq.push({ html: `<script>try{if(${wh[1]})document.write('<script src="${f}" onerror="TOPS_CF(this)"><\\/script>')}catch(e){}</script>\n`, n: 1 }); continue; }
    const how = shape(code), min = strip(code);
    if (how === 'own') { flush(); if (min.length < 2500) seq.push({ html: `<script>${min}</script>\n`, n: min.length }); else seq.push({ js: put(name(group), 'js', min), n: min.length }); }
    else js.push(`try{${min}\n}catch(e){__terr(e)}`); }
  flush(); gap(rest.slice(last));
  /* css files: one per block of groups, in page order. The page's own styles all come after the loading screen, so they load together and first. */
  const cssOf = g => (opt.css || {})[g] || 'main'; const cf = []; for (const [g, s] of css) { const k = cssOf(g); if (!cf.length || cf[cf.length - 1][0] !== k) cf.push([k, []]); cf[cf.length - 1][1].push(cssMin(swap(s))); }
  const seen = {}; const links = cf.map(([k, a]) => { seen[k] = (seen[k] || 0) + 1; return put('css-' + k + (seen[k] > 1 ? seen[k] : ''), 'js', `__css(${JSON.stringify(a.join('\n')).replace(/<\/(script|style)/gi, '<\\/$1')});`); });
  /* a lost file: the page cannot run without any of these, so say so and load again (three quiet tries, then a button), never a half-built game. From the second try on, a phone that keeps
     the last whole game (tools/split/sw.js) opens that one instead: ?kept=1 asks for it and is taken off the address at once */
  const boot = `<script>${opt.ver ? `window.TOPS_VER='${opt.ver}';` : ''}window.TOPS_APP=${JSON.stringify(lazy)};window.__terr=function(e){setTimeout(function(){throw e;});};window.__css=function(t){var s=document.createElement('style');s.textContent=t;var c=document.currentScript;c.parentNode.insertBefore(s,c);};
(function(){var K='tops_cf',done=0,q=new URLSearchParams(location.search);if(q.has('kept')){q.delete('kept');try{history.replaceState(history.state,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);}catch(e){}}window.TOPS_CF=function(el){if(done)return;done=1;window.TOPS_CFAIL=el&&(el.src||el.href)||'?';window.TOPS_LDHOLD=1;/* nothing that did load may lift the cover off half a game */var c=document.createElement('style');c.textContent='#loading{opacity:1!important;visibility:visible!important}';document.head.appendChild(c);try{window.stop();}catch(e){}var n=0;try{n=+sessionStorage.getItem(K)||0;sessionStorage.setItem(K,String(n+1));}catch(e){n=9;}
var go=function(){var w=navigator.serviceWorker;if(n<1||!w||!w.controller)return location.reload();q.set('kept','1');location.replace(location.pathname+'?'+q);},t=document.getElementById('ldTip');if(t)t.textContent=navigator.onLine===false?'No connection. Tap to try again':'Connection dropped. '+(n<3?'Trying again\\u2026':'Tap to try again');
var L=document.getElementById('loading');if(L){L.style.pointerEvents='auto';L.addEventListener('click',go);}window.addEventListener('online',go);if(n<3&&navigator.onLine!==false)setTimeout(go,1200*(n+1));};
document.addEventListener('DOMContentLoaded',function(){if(!done)try{sessionStorage.removeItem(K);}catch(e){}});})();</script>\n`;
  const total = seq.reduce((a, x) => a + x.n, 0); let at = 0, last2 = 0; const out = [head, '\n', boot]; for (const f of links) out.push(`<script src="${f}" onerror="TOPS_CF(this)"></script>\n`);
  for (const x of seq) { at += x.n; if (x.html) { out.push(x.html); continue; } out.push(`<script src="${x.js}" onerror="TOPS_CF(this)"></script>`); const f = +(at / total * .98).toFixed(2); if (f > last2) { last2 = f; out.push(`<script>window.TOPS_LOAD&&TOPS_LOAD.part('parse',${f})</script>`); } out.push('\n'); }
  const html = out.join(''); for (const f of Object.keys(files)) if (!html.includes(f)) throw new Error('split: the page does not name ' + f);
  return { html, files, list: seq.filter(x => x.js).map(x => x.js), css: links, lazy };
}
/* write the files; an older build's app-* files are left alone (a page still cached on a phone may name one), except in a dev tree where they would pile up */
function write(files) { fs.mkdirSync(DIR, { recursive: true }); for (const f in files) if (!fs.existsSync(f) || fs.statSync(f).size !== files[f].length) fs.writeFileSync(f, files[f]); }
module.exports = { split, write, cssMin, ready: () => !!(T && A) };
