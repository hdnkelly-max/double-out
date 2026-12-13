// backlog 49: offline and reconnect (tc/s4offline.js). Pure node, no browser, no network: a fake clock, a fake save layer, a fake window.
// usage: node tests/s4-offline.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const file = path.join(__dirname, '..', 'tc', 's4offline.js'), src = fs.readFileSync(file, 'utf8');
const M = require(file);
const fail = []; const ck = (c, m) => { if (!c) { fail.push(m); console.error('FAIL: ' + m); } };
const tick = () => new Promise(r => setImmediate(r));
const flush = async (n = 12) => { for (let i = 0; i < n; i++) await tick(); };

function world(o = {}) {
  const W = { t: 1e6, timers: [], seq: 0, onLine: o.onLine !== false, busy: !!o.busy, hold: false, says: [], logs: [], clears: 0, handlers: {}, ev: [] };
  W.st = Object.assign({ ready: true, uid: 'u1', who: 'u1', unsent: true, inflight: false, behind: null, paused: false, stopped: false, pendConflict: false }, o.st || {});
  W.gen = 1; W.conf = []; W.pulls = 0; W.st.base = 1;
  // the real pull() resolves, then pushLater (setTimeout 0) starts a push; unsent clears only on the network ack (after a delay)
  W.later = (w, ok) => { w.env.after(() => { w.st.inflight = true; w.env.after(() => { w.st.inflight = false; if (ok) { w.st.unsent = false; w.st.base++; } }, 200); }, 0); };
  W.pullImpl = o.pull || (async w => { W.later(w, true); });
  W.s4 = { state: () => W.st, gen: () => W.gen, conflicts: () => W.conf, pull: async () => { W.pulls++; return W.pullImpl(W); } };
  W.user = o.guest ? null : { id: 'u1' };
  W.env = {
    win: { addEventListener: (n, f) => { W.handlers[n] = f; } }, onLine: () => W.onLine, now: () => W.t,
    after: (f, ms) => { const h = { f, at: W.t + ms, id: ++W.seq }; W.timers.push(h); return h; }, every: (f, ms) => { W.every = f; },
    s4: () => (o.noS4 ? null : W.s4), user: () => W.user, busy: () => W.busy, hold: () => W.hold,
    say: (k, t, s, ms) => W.says.push([k, t, s, ms]), clear: () => { W.clears++; }, log: (k, d) => W.logs.push([k, d])
  };
  W.advance = async ms => { await flush(); const end = W.t + ms; for (;;) { W.timers.sort((a, b) => a.at - b.at || a.id - b.id); const n = W.timers[0]; if (!n || n.at > end) break; W.timers.shift(); W.t = Math.max(W.t, n.at); n.f(); await flush(); } W.t = end; await flush(); };
  W.m = M.make(W.env); return W;
}
const titles = W => W.says.map(s => s[1]);

let done = false; process.on('exit', c => { if (!done && !c) { console.error('FAIL: test did not finish'); process.exitCode = 1; } });
(async () => {
  // 1 flag
  const mk = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
  { let ss = mk(); ck(M.readFlag({ search: '' }, ss) === true, 'default on');
    ck(M.readFlag({ search: '?offline=0' }, ss) === false && ss.m.tops_offline === '0', '?offline=0 off and held in sessionStorage');
    ck(M.readFlag({ search: '' }, ss) === false, 'held for the tab session');
    ck(M.readFlag({ search: '?offline=1' }, ss) === true && ss.m.tops_offline === '1', '?offline=1 turns it back on');
    ck(M.readFlag({ search: '' }, null) === true, 'no sessionStorage: default on'); }
  // 1b flag off installs nothing; flag on installs the two listeners
  for (const [q, want] of [['?offline=0', false], ['', true]]) {
    const ss = mk(), added = [], intervals = []; const win = { location: { search: q }, sessionStorage: ss, navigator: { onLine: true }, addEventListener: (n) => added.push(n) };
    const ctx = vm.createContext({ document: { body: null, head: null, getElementById: () => null }, setInterval: () => { intervals.push(1); return 1; }, setTimeout, clearTimeout, URLSearchParams, console });
    ctx.window = win; win.window = win; vm.runInContext(src.replace(/\}\)\(typeof window !== 'undefined'[^\n]*$/, '})(window);'), ctx);
    ck(!!win.TOPS_OFFLINE && win.TOPS_OFFLINE.on === want, q + ' on=' + want);
    if (!want) ck(added.length === 0 && intervals.length === 0, 'flag off adds no listener and no timer');
    else ck(added.includes('online') && added.includes('offline') && intervals.length === 1, 'flag on adds online, offline and one interval');
  }
  // 2 going offline: pill after the flicker window, once, signed in only
  { const W = world({ st: { unsent: true } }); W.onLine = false; W.handlers.offline();
    await W.advance(1000); ck(W.says.length === 0, 'flicker window: nothing yet');
    await W.advance(600); ck(titles(W).join() === 'Offline', 'offline pill after 1.5 s: ' + titles(W));
    ck(/saved on this phone/i.test(W.says[0][2]), 'offline sub says saved on this phone');
    W.every(); await flush(); W.every(); await flush(); ck(W.says.length === 1, 'offline told once per episode');
    W.onLine = true; W.handlers.online(); await W.advance(3000);
    ck(W.pulls === 1 && titles(W).join() === 'Offline,Back online,Synced', 'reconnect: one pull, syncing then synced: ' + titles(W)); ck(W.st.unsent === false, 'unsent cleared');
    ck(W.logs.some(l => l[0] === 'off_sync' && l[1].ok === 1), 'logged ok'); }
  { const W = world(); W.onLine = false; W.handlers.offline(); W.onLine = true; W.handlers.online(); await W.advance(4000);
    ck(titles(W).filter(t => t === 'Offline').length === 0, 'flicker inside 1.5 s: no offline pill'); }
  { const W = world({ guest: true }); W.onLine = false; W.handlers.offline(); await W.advance(3000); W.every(); await flush(); ck(W.says.length === 0, 'guest sees nothing'); }
  { const W = world({ noS4: true }); W.onLine = false; W.handlers.offline(); await W.advance(3000); ck(W.says.length === 0, 'no save layer (archive page): nothing'); }
  { const W = world({ busy: true }); W.onLine = false; W.handlers.offline(); await W.advance(3000); W.every(); await flush(); ck(W.says.length === 0, 'match on: no pill');
    W.busy = false; W.every(); await flush(); ck(titles(W).join() === 'Offline', 'pill after the match ends'); }
  { const W = world(); W.hold = true; W.onLine = false; W.handlers.offline(); await W.advance(3000); ck(W.says.length === 0, 'cloud-save-on-hold bar up: no offline pill'); }
  // 3 reconnect with nothing pending: just "Back online"
  { const W = world({ st: { unsent: false } }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(3000);
    ck(W.pulls === 0 && titles(W).join() === 'Offline,Back online', 'nothing unsent: no pull, "Back online": ' + titles(W)); }
  // 4 two online events and two direct runs at once: still one cycle, one pull
  { const W = world({ pull: async w => { await new Promise(r => w.env.after(r, 100)); W.later(w, true); } }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true;
    W.handlers.online(); W.handlers.online(); await W.advance(3000); ck(W.pulls === 1 && W.st.unsent === false, 'one pull for two online events, got ' + W.pulls);
    W.st.unsent = true; const a = W.m.run('x'), b = W.m.run('y'); await W.advance(3000); await a; await b; ck(W.pulls === 2, 'and make one pull, got ' + W.pulls); }
  // 5 the cloud is unreachable: backoff, one warning, then recovery
  { let fails = 2; const W = world({ pull: async w => { W.later(w, fails-- <= 0); } }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online();
    await W.advance(3000); ck(W.pulls === 1 && W.st.unsent === true, 'first try fails, still unsent'); ck(!titles(W).includes('Can’t sync yet'), 'no warning on the first failure');
    await W.advance(3000); W.every(); await flush(); ck(W.pulls === 1, 'no retry before 10 s'); await W.advance(8000); W.every(); await W.advance(3000); ck(W.pulls === 2, 'retry after 10 s, pulls ' + W.pulls);
    ck(titles(W).filter(t => t === 'Can’t sync yet').length === 1, 'warning after the second failure, once');
    ck(W.m.state().nextAt - W.t > 20000 && W.m.state().nextAt - W.t <= 30000, 'second backoff is 30 s');
    await W.advance(31000); W.every(); await W.advance(3000); ck(W.pulls === 3 && W.st.unsent === false, 'third try lands'); ck(titles(W).pop() === 'Synced', 'ends on Synced: ' + titles(W)); ck(titles(W).filter(t => t === 'Can’t sync yet').length === 1, 'still one warning'); }
  // 6 never while a match is on; resumes after
  { const W = world({ busy: true }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(2000); W.every(); await flush();
    ck(W.pulls === 0, 'no pull during a match'); W.busy = false; W.every(); await W.advance(2000); ck(W.pulls === 1 && W.st.unsent === false, 'pull after the match'); }
  { const W = world({ busy: true }); const r = await W.m.run('x'); ck(r.skipped && W.pulls === 0, 'run() itself refuses during a match'); }
  // 7 the layer's own states are left alone
  for (const [name, st] of [['behind', { behind: { kind: 'older' } }], ['paused', { paused: true }], ['stopped', { stopped: true }], ['pendConflict', { pendConflict: true }], ['not ready', { ready: false }], ['guest slot', { who: 'guest' }], ['other account', { uid: 'u2' }]]) {
    const W = world({ st }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(2000); W.every(); await W.advance(30000); W.every(); await flush();
    ck(W.pulls === 0, name + ': no pull'); ck(!titles(W).includes('Synced'), name + ': never says synced'); }
  // 8 a conflict the layer handled: no synced claim, no retry loop
  { const W = world({ pull: async w => { w.conf.push('k'); W.later(w, true); } }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(2000);
    ck(W.pulls === 1 && !titles(W).includes('Synced'), 'conflict: not called synced: ' + titles(W)); ck(W.m.state().fails === 0, 'conflict: no failure count'); }
  // 9 a sign-in change mid-cycle owns the state
  { const W = world({ pull: async w => { w.gen++; } }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(2000);
    ck(!titles(W).includes('Synced') && W.m.state().fails === 0, 'new sign-in generation: no claim, no retry'); }
  // 10 watchdog: online all along, a push never landed
  { const W = world(); W.every(); await flush(); ck(W.pulls === 0, 'unsent just now: not yet'); await W.advance(10000); W.every(); await flush(); ck(W.pulls === 0, 'under 20 s: not yet'); await W.advance(11000); W.every(); await W.advance(2000);
    ck(W.pulls === 1 && W.st.unsent === false, 'after 20 s unsent: one quiet pull'); ck(W.says.length === 0, 'quiet when the player was never told anything'); }
  { const W = world({ st: { inflight: true } }); await W.advance(40000); W.every(); await flush(); ck(W.pulls === 0, 'a push in flight: leave it alone'); }
  { const W = world({ onLine: false }); W.m.state(); await W.advance(40000); W.every(); await flush(); ck(W.pulls === 0, 'offline: no pull'); }
  // 11 a throwing layer never breaks the page
  { const W = world({ pull: async () => { throw new Error('x'); } }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(2000); ck(W.m.state().fails === 1 && !W.m.state().running, 'a throwing pull counts as a failed try and ends the cycle'); }
  // 14 (review P2-1) the layer trims server copies to the newest 5: with 5 already there the count stays 5 but the keys change, and a push that was not ours must not read as synced
  { const W = world({ pull: async w => { W.later(w, true); w.conf.push('t:s'); w.conf.shift(); } }); W.conf = ['a:s', 'b:s', 'c:s', 'd:s', 'e:s']; W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(3000);
    ck(W.conf.length === 5 && W.pulls === 1, 'setup: still 5 keys'); ck(!titles(W).includes('Synced'), 'conflict copy with 5 existing keys: no Synced: ' + titles(W)); ck(W.m.state().fails === 0, 'no retry loop'); }
  // 15 (review P2-4) a push that never lands: slow path, one warning, gives up after 3 tries at the 5 min step, a new online event starts again
  { const W = world({ pull: async w => { W.later(w, false); } }); W.onLine = false; W.handlers.offline(); await W.advance(2000); W.onLine = true; W.handlers.online(); await W.advance(2000);
    for (let i = 0; i < 40; i++) { await W.advance(60000); W.every(); await W.advance(1000); }
    ck(W.pulls === 6, 'gave up after 3 tries at the 5 min step: pulls ' + W.pulls); ck(titles(W).filter(t => t === 'Can’t sync yet').length === 1, 'one warning only'); ck(W.st.unsent === true, 'still unsent, still safe on the phone');
    W.handlers.online(); await W.advance(3000); ck(W.pulls === 7, 'a new online event starts again'); }
  // 16 (review P3) the 20 s clock restarts when a save lands between ticks
  { const W = world(); W.every(); await flush(); await W.advance(15000); W.every(); W.st.base++; W.every(); await flush(); await W.advance(10000); W.every(); await flush(); ck(W.pulls === 0, 'a save landed: clock restarted, no redundant pull'); await W.advance(11000); W.every(); await W.advance(3000); ck(W.pulls === 1, 'then 20 s later it pulls'); }
  // 17 (review P2-2, P2-3, P3) the browser side in a vm: S is a top-level let (not window.S), only the hub or title shows the pill, never over a match, the objective line, or the sign-in banner; installs once
  { const mkDoc = o => { const els = {}; const mk = id => ({ id, hidden: true, style: {}, className: '', children: [], setAttribute() {}, appendChild(c) { this.children.push(c); }, set innerHTML(v) { this.children = []; }, get innerHTML() { return ''; }, set textContent(v) {} });
      const doc = { head: { appendChild() {} }, body: { classList: { contains: c => o.lk && c === 'lk-match' }, appendChild(e) { els[e.id] = e; } }, created: [],
        createElement: () => { const e = mk(''); doc.created.push(e); return e; }, getElementById: id => (id === 'agOff' && o.ag ? {} : els[id] || null),
        querySelector: sel => { if (sel === '#hub:not([hidden])') return o.hub ? {} : null; if (sel === '#title:not([hidden])') return o.title ? {} : null; if (sel === '#rbApp .s4hh > .s4oh') return o.obj ? { getClientRects: () => [1], getBoundingClientRect: () => ({ bottom: 120 }) } : null; return null; }, els };
      return doc; };
    const boot = (o, sline) => { const added = [], ivs = []; const win = { location: { search: '' }, sessionStorage: { getItem: () => null, setItem() {} }, navigator: { onLine: false }, addEventListener: n => added.push(n), NET: { user: { id: 'u1' } },
        TOPS_S4SAVE: { state: () => ({ ready: true, uid: 'u1', who: 'u1', unsent: true, inflight: false, base: 1 }), pull: async () => {}, gen: () => 1, conflicts: () => [] } };
      const doc = mkDoc(o); const ctx = vm.createContext({ document: doc, setInterval: f => { ivs.push(f); return ivs.length; }, clearInterval() {}, setTimeout: (f, ms) => (ms > 1000 ? 0 : setTimeout(f, ms)), clearTimeout, URLSearchParams, console }); ctx.window = win; win.window = win;
      if (sline) vm.runInContext(sline, ctx); const code = src.replace(/\}\)\(typeof window !== 'undefined'[^\n]*$/, '})(window);'); vm.runInContext(code, ctx); return { win, doc, added, ivs, ctx, code }; };
    const shown = async b => { b.win.TOPS_OFFLINE.tick(); await flush(); return b.doc.els.s4off && b.doc.els.s4off.hidden === false; };
    let b = boot({ hub: true }, 'let S = { done: false };'); ck(!(await shown(b)), 'a match is on (bare let S): no pill');
    b = boot({ hub: true }, 'let S = { done: true };'); ck(await shown(b), 'S finished, hub up: the pill shows'); ck(b.doc.els.s4off.style.top.includes('env(safe-area-inset-top'), 'no objective line: default top');
    b = boot({ hub: true, obj: true }, 'let S = null;'); ck(await shown(b) && b.doc.els.s4off.style.top === '126px', 'objective line on screen: pill sits 6 px under its bottom: ' + (b.doc.els.s4off && b.doc.els.s4off.style.top));
    b = boot({ hub: true, lk: true }); ck(!(await shown(b)), 'body.lk-match: no pill');
    b = boot({}, 'let S = null;'); ck(!(await shown(b)), 'neither hub nor title (a pre-match or other screen): no pill');
    b = boot({ title: true }, 'let S = null;'); ck(await shown(b), 'title screen shows it');
    b = boot({ hub: true, ag: true }, 'let S = null;'); ck(!(await shown(b)), 'sign-in banner up: no pill');
    b = boot({ hub: true }, 'let S = null;'); vm.runInContext(b.code, b.ctx); ck(b.added.length === 2 && b.ivs.length === 1, 'loaded twice: one set of listeners and one interval'); }
  // 18 (review P2-4) contract with the real save layer: the module relies on these names, so a rename in tc/rollover.js fails here
  { const ro = fs.readFileSync(path.join(__dirname, '..', 'tc', 'rollover.js'), 'utf8');
    for (const [pat, what] of [[/window\.TOPS_S4SAVE = \{[^\n]*\bgen: \(\) => st\.gen\b/, 'gen()'], [/state: \(\) => \(\{[^\n]*\bunsent: !!save\.unsent\b/, 'state().unsent'], [/state: \(\) => \(\{[^\n]*\binflight: !!st\.inflight\b/, 'state().inflight'],
      [/state: \(\) => \(\{[^\n]*\bbase: num\(save\.base\)/, 'state().base'], [/state: \(\) => \(\{[^\n]*\buid: st\.uid\b[^\n]*\bwho: L\.who\(\)/, 'state().uid and who'], [/\bpushNow, pull, keepLocal/, 'pull'], [/conflicts: \(\) => lsKeys\('tops_s4_conflict:' \+ st\.uid \+ ':'\)/, 'conflicts()'],
      [/pushLater = \(\) => \{[^}]*setTimeout\(\(\) => \{[^}]*push\(\)/, 'pull then pushLater (setTimeout)'], [/srv\.slice\(0, Math\.max\(0, srv\.length - 5\)\)\.forEach\(lsDel\)/, 'conflict trim to 5 (why keys, not length)'], [/if \(st\.edits === mark\) save\.unsent = false/, 'unsent cleared on the push ack']])
      ck(pat.test(ro), 'tc/rollover.js still exposes: ' + what); }
  // 12 text: no em dashes, no en dashes in player text
  ck(!/[—–]/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'no em or en dashes in code or player text');
  // 13 it never writes: no save, no localStorage, no push call in the source
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ck(!/localStorage|persist\(|pushNow|\.push\(\{|save\./.test(code.replace(/BACK\.push|w\.st/g, '')), 'module has no save or localStorage writes and no direct push');
  if (fail.length) { console.error(fail.length + ' failed'); process.exit(1); } done = true; console.log('s4-offline ok');
})().catch(e => { console.error(e); process.exit(1); });
