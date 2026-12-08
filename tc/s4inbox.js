/* TOPS phone inbox model (Career, 8 Dec; doc 139 section 5). Pure list operations: sponsor, rival, mate and news messages for the phone.
   Not wired to the save yet: the career save will hold ONE field, career.inbox (array, newest first, capped), added through the save-change review path.
   Seasons are not persistent: the inbox wipes with the career each season. Nothing in it is carried into a new one.
   Message: { id, at, kind: 'sponsor'|'rival'|'mate'|'news'|'system', from: { id, name }, title, body, state: 'new'|'read'|'done', action: null|{ kind, ref, label }, expires: ms|null, season }
   Every operation returns a NEW list; the input is never mutated. Bad input is dropped, never thrown. */
(function (root) {
  'use strict';
  const KINDS = ['sponsor', 'rival', 'mate', 'news', 'system'], STATES = ['new', 'read', 'done'], CAP = 200, MATE_PER_HOUR = 5, BODY = 280, TITLE = 60;
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  function make(o, now) {   // a clean message or null; id is required so a repeat can never double up
    if (!o || !o.id || KINDS.indexOf(o.kind) < 0) return null;
    const title = str(o.title, TITLE), body = str(o.body, BODY); if (!title && !body) return null;
    const a = o.action && o.action.kind ? { kind: str(o.action.kind, 24), ref: str(o.action.ref, 48), label: str(o.action.label, 24) || 'Open' } : null;
    const at = Number.isFinite(+o.at) ? +o.at : (now || 0), ex = Number.isFinite(+o.expires) && +o.expires > 0 ? +o.expires : null;
    return { id: str(o.id, 64), at, kind: o.kind, from: { id: str(o.from && o.from.id, 32), name: str(o.from && o.from.name, 24) }, title, body, state: STATES.indexOf(o.state) >= 0 ? o.state : 'new', action: a, expires: ex, season: Number.isFinite(+o.season) ? +o.season | 0 : 0 };
  }
  const sorted = l => l.slice().sort((x, y) => y.at - x.at || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  function clean(list, now) { const seen = {}, out = []; (Array.isArray(list) ? list : []).forEach(o => { const m = make(o, now); if (m && !seen[m.id]) { seen[m.id] = 1; out.push(m); } }); return sorted(out).slice(0, CAP); }
  // a new message goes on top; the same id twice is a no-op (so a retry never duplicates). When full, the oldest finished or read message goes first, never an unread one with an action.
  function add(list, msg, now) {
    const l = clean(list, now), m = make(msg, now); if (!m) return { list: l, added: false };
    if (l.some(x => x.id === m.id)) return { list: l, added: false };
    // rate limit (ChatGPT review): at most MATE_PER_HOUR mate messages from one sender in any hour, so a mate cannot flood the phone
    if (m.kind === 'mate' && l.filter(x => x.kind === 'mate' && x.from.id === m.from.id && Math.abs(m.at - x.at) < 3600000).length >= MATE_PER_HOUR) return { list: l, added: false, limited: true };
    let out = sorted(l.concat(m));
    while (out.length > CAP) { let i = -1; for (let k = out.length - 1; k >= 0; k--) { if (out[k].state === 'done') { i = k; break; } } if (i < 0) for (let k = out.length - 1; k >= 0; k--) { if (out[k].state === 'read' && !out[k].action) { i = k; break; } } if (i < 0) for (let k = out.length - 1; k >= 0; k--) { if (!out[k].action) { i = k; break; } } if (i < 0) i = out.length - 1; out.splice(i, 1); }
    return { list: out, added: out.some(x => x.id === m.id) };
  }
  const setState = (list, id, st, now) => clean(list, now).map(m => m.id === id && STATES.indexOf(st) >= 0 && !(m.state === 'done') ? Object.assign({}, m, { state: st }) : m);
  const read = (list, id, now) => setState(list, id, 'read', now).map(m => m.id === id && m.state === 'new' ? Object.assign({}, m, { state: 'read' }) : m);
  const done = (list, id, now) => setState(list, id, 'done', now);
  const live = (m, now) => !(m.expires && m.expires <= now);   // an expired offer stops being actionable but stays readable
  const actionable = (list, now) => clean(list, now).filter(m => m.action && m.state !== 'done' && live(m, now));
  const unread = (list, now) => clean(list, now).filter(m => m.state === 'new').length;
  const byKind = (list, kind, now) => clean(list, now).filter(m => m.kind === kind);
  // the view: the message with its action dropped once expired or done
  const view = (list, now) => clean(list, now).map(m => Object.assign({}, m, { action: m.action && m.state !== 'done' && live(m, now) ? m.action : null, expired: !live(m, now) }));
  // mate banter: a fixed preset list only (no free text between players, no fake records)
  const MATE_PRESETS = ['Rematch?', 'Good game', 'Nice 180', 'Next time', 'You are on'];
  const matePreset = i => MATE_PRESETS[i | 0] || null;
  const API = { KINDS, CAP, MATE_PER_HOUR, make, clean, add, read, done, actionable, unread, byKind, view, MATE_PRESETS, matePreset };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_INBOX = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
