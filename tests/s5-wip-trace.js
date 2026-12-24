// TEMPORARY: who writes the save by itself in the first 40 s, on each build
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => { const H = await require('./_s5launch.js')(dir, 'tr'); const { U } = H; try {
  await H.db({});
  for (const pg of ['prod']) { const p = await H.open(pg, ''); await H.fake(p); await H.signIn(p, U.u1); await H.settle(p);
    const r = await p.evaluate(async () => { const flat = (o, k, m) => { if (o && typeof o === 'object') for (const x in o) flat(o[x], k ? k + '.' + x : x, m); else m[k] = JSON.stringify(o); return m; }; const log = [], t0 = Date.now(); let was = flat(save, '', {});
      const o = persist; persist = function () { const now = flat(save, '', {}), d = []; for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (was[k] !== now[k] && !/^(funnel|unsent|sv|base|pn)/.test(k)) d.push(k + ':' + was[k] + '>' + now[k]); was = now; log.push([Date.now() - t0, d.slice(0, 6), new Error().stack.split('\n').slice(2, 6).map(s => s.trim().replace(/file:.*?html/, '').slice(0, 70))]); return o.apply(this, arguments); };
      newCareer(); career().bank = 500; persist(); await TOPS_S4SAVE.pushNow(); log.push('--- pushed'); await new Promise(r => setTimeout(r, 25000)); return log; });
    console.log(pg, r.map(x => JSON.stringify(x)).join('\n').slice(0, 9000)); }
  } catch (e) { return H.crash(e); } process.exit(1); })();
