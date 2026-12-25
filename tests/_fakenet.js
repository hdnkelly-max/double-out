// A LOCAL stand-in for everything the online mode talks to, for tests and stills. Nothing here can reach supabase.co or any other live service.
//   const net = createNet({ latency: 40 }); await net.attach(context, { id: 'lee', user: {...} | null });
// The page loads the REAL supabase-js 2.49.1 (tests/vendor, the version the game asks jsDelivr for), so reconnects, rejoins, presence and the HTTP broadcast
// fallback behave as they do on a phone; only the far end is ours: the Phoenix realtime socket (Playwright routeWebSocket) and the REST tables and functions.
//   net.cut(id) drops that phone's socket and refuses new ones; net.mend(id) lets it back; net.kill(id) = the socket dies without a goodbye (a phone in a pocket: no close event).
//   net.tables, net.calls (every REST call), net.blocked (any request to a host we do not fake: must stay empty in a test), net.msgs (broadcast counts by type)
const fs = require('fs'), path = require('path');
const LIB = fs.readFileSync(path.join(__dirname, 'vendor/supabase-js-2.49.1.js'), 'utf8');
const clone = o => JSON.parse(JSON.stringify(o));
const uuid = n => `0000000${n}-0000-4000-8000-00000000000${n}`;
const USERS = {   // the four mates, as Google hands them over (a full name)
  hayden: { id: uuid(1), full_name: 'Hayden Kelly' }, david: { id: uuid(2), full_name: 'David Marsh' }, lee: { id: uuid(3), full_name: 'Lee Carter' }, gene: { id: uuid(4), full_name: 'Gene Walsh' } };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function session(u) { const exp = Math.floor(Date.now() / 1000) + 86400 * 30; const user = { id: u.id, aud: 'authenticated', role: 'authenticated', email: 'x@example.invalid', user_metadata: { full_name: u.full_name, name: u.full_name }, app_metadata: { provider: 'google' } };
  return { access_token: `${b64({ alg: 'none' })}.${b64({ sub: u.id, exp, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 86400 * 30, expires_at: exp, refresh_token: 'r', user }; }

function createNet(opt) {
  opt = Object.assign({ latency: 35, ref: true, lb: [] }, opt || {});
  const N = { tables: { tops_mp_results: [], saves: {} }, calls: [], blocked: [], msgs: {}, phones: {}, topics: {}, drop: null, down: false };
  const T = t => (N.topics[t] = N.topics[t] || { members: new Map() });
  let pref = 0;
  // ---------- realtime ----------
  function sock(phone, ws) {
    const st = { ws, joined: {}, dead: false }; phone.socks.add(st);
    const send = m => { if (st.dead || phone.dead) return; const s = JSON.stringify(m); setTimeout(() => { if (st.dead || phone.dead) return; try { ws.send(s); } catch (e) {} }, opt.latency * (.6 + Math.random() * .8)); };
    st.send = send;
    const leaveTopic = topic => { const j = st.joined[topic]; if (!j) return; delete st.joined[topic]; const tp = T(topic), m = tp.members.get(st); tp.members.delete(st); if (m && m.meta) diff(topic, {}, { [m.key]: { metas: [m.meta] } }); };
    st.gone = () => { if (st.dead) return; st.dead = true; phone.socks.delete(st); Object.keys(st.joined).forEach(leaveTopic); };
    ws.onMessage(raw => { let m; try { m = JSON.parse(raw); } catch (e) { return; } if (st.dead || phone.dead) return;
      setTimeout(() => { if (st.dead || phone.dead) return; const { topic, event, payload, ref } = m; const ok = r => send({ topic, event: 'phx_reply', payload: { status: 'ok', response: r || {} }, ref });
        if (topic === 'phoenix') return ok();
        if (event === 'phx_join') { const cfg = (payload && payload.config) || {}; const key = (cfg.presence && cfg.presence.key) || 'k' + (++pref); st.joined[topic] = { key, self: !!(cfg.broadcast && cfg.broadcast.self) }; T(topic).members.set(st, { key, meta: null, phone: phone.id }); ok({ postgres_changes: [] }); send({ topic, event: 'presence_state', payload: state(topic), ref: null }); return; }
        if (event === 'phx_leave') { leaveTopic(topic); ok(); send({ topic, event: 'phx_close', payload: {}, ref }); return; }
        if (event === 'presence' && payload && payload.event === 'track') { const me = T(topic).members.get(st); if (!me) return; const old = me.meta; me.meta = Object.assign({ phx_ref: 'p' + (++pref) }, payload.payload); ok(); diff(topic, { [me.key]: { metas: [me.meta] } }, old ? { [me.key]: { metas: [old] } } : {}); return; }
        if (event === 'broadcast') { cast(topic, payload, st, phone); return; } if (ref) ok(); }, opt.latency * (.3 + Math.random() * .4)); });
    ws.onClose(() => st.gone());
  }
  const state = topic => { const o = {}; T(topic).members.forEach(m => { if (m.meta) (o[m.key] = o[m.key] || { metas: [] }).metas.push(m.meta); }); return o; };
  const diff = (topic, joins, leaves) => { T(topic).members.forEach((m, st) => st.send({ topic, event: 'presence_diff', payload: { joins, leaves }, ref: null })); };
  function cast(topic, payload, from, phone) { const t = payload && payload.payload && payload.payload.t; N.msgs[t] = (N.msgs[t] || 0) + 1; if (N.drop && N.drop(payload.payload, phone && phone.id)) return;
    T(topic).members.forEach((m, st) => { if (st === from) return; st.send({ topic, event: 'broadcast', payload, ref: null }); }); }
  // ---------- REST ----------
  const ref = {};   // sql/tops_referee.sql, the parts a client can see
  const ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  function hit(x, y) { const d = Math.hypot(x, y); if (d <= 6.35) return { v: 50, dbl: true }; if (d <= 15.9) return { v: 25 }; if (d > 170) return { v: 0 }; let a = (Math.atan2(x, -y) * 180 / Math.PI + 369) % 360; const n = ORD[Math.floor(a / 18) % 20]; if (d >= 162) return { v: 2 * n, dbl: true }; if (d >= 99 && d <= 107) return { v: 3 * n }; return { v: n }; }
  const RPC = {
    tops_ref_start(b) { if (!ref[b.p_match]) { const c = b.p_cfg, np = c.players.length, z = v => Array(np).fill(v), s0 = c.start || 501; ref[b.p_match] = { v: 0, players: c.players, teams: !!c.teams, start: s0, din: !!c.din, need: Math.ceil((c.legs || 3) / 2), cur: (c.first || 0) % np, legStarter: (c.first || 0) % np, dart: 1, visit: [], scores: z(s0), visitStart: s0, legs: z(0), opened: z(!c.din), leg: 1, legDarts: z(0), left: [], done: false, winner: null, last: null }; } return ref[b.p_match]; },
    tops_ref_dart(b) { const st = ref[b.p_match]; if (!st) return { err: 'no match' }; if (st.done) return Object.assign({}, st, { err: 'done' }); if (b.p_seq <= st.v) return Object.assign({}, st, { dup: true }); if (b.p_seq !== st.v + 1) return Object.assign({}, st, { err: 'out of order' }); if (st.players[st.cur] !== b.p_key) return Object.assign({}, st, { err: 'not your turn' });
      const np = st.players.length, si = st.cur, h = b.p_bo ? { v: 0 } : hit(b.p_x, b.p_y); if (!st.opened[si]) { if (h.dbl) st.opened[si] = true; else h.v = 0; } let ns = st.scores[si] - h.v, bust = false; if (ns < 0 || ns === 1 || (ns === 0 && !h.dbl)) { bust = true; ns = st.visitStart; } const won = ns === 0 && !bust; st.scores[si] = ns; st.v = b.p_seq;
      if (won) { st.legs[si]++; if (st.legs[si] >= st.need) { st.done = true; st.winner = si; } else { st.legStarter = (st.legStarter + 1) % np; st.cur = st.legStarter; st.dart = 1; st.scores = st.scores.map(() => st.start); st.opened = st.opened.map(() => !st.din); st.visitStart = st.start; st.leg++; } } else if (bust || st.dart >= 3) { do { st.cur = (st.cur + 1) % np; } while (st.left.includes(st.players[st.cur]) && st.left.length < np); st.dart = 1; st.visitStart = st.scores[st.cur]; } else st.dart++; return st; },
    tops_ref_state(b) { return ref[b.p_match] || null; }, tops_ref_leave(b) { const st = ref[b.p_match]; if (st && !st.left.includes(b.p_key)) st.left.push(b.p_key); return st || null; },
    tops_s3_mine() { return { status: 'none' }; },
    tops_init4(b, u) { const id = u || (b.p_seed && b.p_seed.owner) || 'anon'; let r = N.tables.saves[id]; const created = !r; if (!r) { r = N.tables.saves[id] = { data: Object.assign(clone(b.p_seed), { sv: 1 }), sv: 1 }; } return { ok: true, data: r.data, sv: r.sv, created }; },
    tops_save4_put(b, u) { const id = u || (b.p_data && b.p_data.owner) || 'anon'; const r = N.tables.saves[id] || { sv: 0 }; if (+b.p_data.base !== r.sv && b.p_data.base != null) return { ok: false, err: 'stale', sv: r.sv }; r.sv++; r.data = Object.assign(clone(b.p_data), { sv: r.sv }); N.tables.saves[id] = r; return { ok: true, sv: r.sv }; } };
  async function rest(phone, route) { const q = route.request(), u = new URL(q.url()); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
    const out = (code, body) => route.fulfill({ status: code, headers: Object.assign({ 'content-type': 'application/json' }, cors), body: body == null ? '' : JSON.stringify(body) }).catch(() => {});
    if (q.method() === 'OPTIONS') return out(204); if (phone.cut || phone.dead || N.down) return route.abort('internetdisconnected').catch(() => {});
    let b = null; try { b = q.postDataJSON(); } catch (e) {} const pth = u.pathname; N.calls.push({ who: phone.id, m: q.method(), p: pth.replace('/rest/v1', ''), b });
    await new Promise(r => setTimeout(r, opt.latency));
    if (/\/realtime\/v1\/api\/broadcast/.test(pth)) { ((b && b.messages) || []).forEach(m => cast('realtime:' + m.topic, { type: 'broadcast', event: m.event, payload: m.payload }, null, phone)); return out(202); }
    if (/\/auth\/v1\/token/.test(pth) && phone.expired) return out(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' }); /* his sign-in ran out */ if (/\/auth\/v1\//.test(pth)) return /user/.test(pth) && phone.user ? out(200, session(phone.user).user) : out(200, phone.user ? session(phone.user) : {});
    const rpc = /\/rpc\/(\w+)/.exec(pth); if (rpc) { const f = RPC[rpc[1]]; if (!f || (/^tops_ref/.test(rpc[1]) && !opt.ref)) return out(404, { message: 'no function' }); return out(200, clone(f(b || {}, phone.user && phone.user.id) || null)); }
    const tb = pth.split('/').pop();
    if (tb === 'tops_mp_results') { if (q.method() === 'POST') { (Array.isArray(b) ? b : [b]).forEach(r => { if (opt.uniq && r.mid && N.tables.tops_mp_results.some(x => x.mid === r.mid)) return; N.tables.tops_mp_results.unshift(Object.assign({ created_at: new Date().toISOString() }, r)); }); return out(201); } return out(200, N.tables.tops_mp_results.slice(0, 500)); }
    if (tb === 'tops_saves_s4') { const id = (u.searchParams.get('user_id') || '').replace('eq.', ''), r = N.tables.saves[id]; const one = /vnd\.pgrst\.object/.test(q.headers().accept || ''); return one && !r ? out(406, { code: 'PGRST116', details: 'The result contains 0 rows', message: 'none' }) : out(200, one ? r : r ? [r] : []); }
    if (/^tops_players/.test(tb)) return out(200, opt.lb); if (q.method() === 'GET') return out(200, []); return out(201); }
  // ---------- one phone ----------
  N.attach = async (ctx, o) => { const phone = N.phones[o.id] = { id: o.id, user: o.user || null, expired: !!o.expired, cut: false, dead: false, socks: new Set(), ctx };
    await ctx.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:$/.test(u.protocol), async r => { const u = r.request().url(); if (/jsdelivr.*supabase-js/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: LIB }); if (/supabase\.co/.test(u)) return rest(phone, r); if (!/fonts\.g|cdnjs|youtube|ytimg|jsdelivr/.test(u)) N.blocked.push(u.slice(0, 160)); return r.abort(); });
    await ctx.routeWebSocket(/.*/, ws => { if (!/supabase\.co\/realtime/.test(ws.url())) { N.blocked.push(ws.url()); ws.close(); return; } if (phone.cut || phone.dead || N.down) { ws.close({ code: 1006 + 2000, reason: 'cut' }); return; } sock(phone, ws); });
    if (phone.user) { const s = JSON.stringify(phone.expired ? Object.assign(session(phone.user), { expires_at: 1.6e9, expires_in: 0 }) : session(phone.user)); await ctx.addInitScript(s => { try { if (!localStorage.getItem('sb-thyirfwoqkshsaqowdpe-auth-token')) localStorage.setItem('sb-thyirfwoqkshsaqowdpe-auth-token', s); } catch (e) {} }, s); }
    return phone; };
  N.cut = id => { const p = N.phones[id]; p.cut = true; [...p.socks].forEach(s => { s.gone(); try { s.ws.close({ code: 3001, reason: 'cut' }); } catch (e) {} }); };
  N.mend = id => { const p = N.phones[id]; p.cut = false; p.dead = false; };
  N.kill = id => { const p = N.phones[id]; p.dead = true; const S = [...p.socks]; setTimeout(() => { if (p.dead) S.forEach(s => s.gone()); }, opt.zombie || 0); };
  return N; }
module.exports = { createNet, USERS, session };
