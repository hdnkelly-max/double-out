// 24 Dec (look sound): run with the new sound engine (tc/look/40audio*.js) on; the checks are unchanged.
// Audio fix (tc/s4audiofix.js) behind ?audiofix=1. State and logic only: no browser, no speakers. The module runs in a node vm against a fake page
// (AudioContext stub, fake gestures, fake game globals). usage: node tests/s4-audiofix.js [dir]
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const SRC = fs.readFileSync(path.join(dir, 'tc/s4audiofix.js'), 'utf8');
const f = [];
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) f.push(m + ': got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function world(search, opt = {}) {
  const L = {}, store = Object.assign({}, opt.ls || {});
  const fake = { calls: { resume: 0, audioInit: 0, start: 0, thump: 0, tone: [], dbl: 0, gs: 0, cancelSpeech: 0, musicPause: 0, cardPlay: 0, listeners: 0 } };
  const gain = { value: 1, cancelScheduledValues() {}, setValueAtTime(v) { this.set = v; }, setTargetAtTime(v) { this.target = v; } };
  const mkCtx = () => { const ls = {}; const c = { state: opt.state || 'suspended', currentTime: 0, destination: {}, sampleRate: 44100,
    resume() { fake.calls.resume++; return Promise.resolve().then(() => { c.state = 'running'; (ls.statechange || []).forEach(h => h()); }); },
    addEventListener(t, h) { (ls[t] = ls[t] || []).push(h); }, createBuffer: () => ({}),
    createBufferSource: () => ({ connect() {}, start() { fake.calls.start++; } }) }; fake.ctx = c; fake.emit = (s) => { c.state = s; (ls.statechange || []).forEach(h => h()); }; return c; };
  const els = { btnSound: { v: null, setAttribute(k, v) { this.v = v; } }, btnCaller: { v: null, setAttribute(k, v) { this.v = v; } } };
  const doc = { hidden: false, addEventListener(t, h) { fake.calls.listeners++; (L[t] = L[t] || []).push(h); }, getElementById: id => els[id] || null };
  const cardSfx = { muted: false, play() { fake.calls.cardPlay++; } };
  const g = {
    location: { search }, navigator: { audioSession: { type: 'auto' } }, document: doc, performance: { now: () => Date.now() },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    AU: { ctx: null, on: true, caller: true, master: null },
    S: opt.inMatch ? { done: false } : null, save: opt.save || {},
    audioInit() { fake.calls.audioInit++; if (g.AU.ctx) return; const c = g.AU.ctx = mkCtx(); g.AU.master = { gain }; gain.value = g.AU.on ? 1 : 0; },
    persistAudio() { try { store.doubleout_audio = JSON.stringify({ on: g.AU.on, caller: g.AU.caller }); } catch (e) {} },
    scoreAt: (x, y) => y === 'bull' ? { label: 'BULL', v: 50, m: 2, dbl: true } : y === 'd20' ? { label: 'D20', v: 40, m: 2, dbl: true } : y === 't20' ? { label: 'T20', v: 60, m: 3, dbl: false } : { label: '5', v: 5, m: 1, dbl: false },
    thump() { fake.calls.thump++; },
    LOOK: { tone(...a) { fake.calls.tone.push(a[0]); }, sfx: { double() { fake.calls.dbl++; }, gameShot() { fake.calls.gs++; }, matchWin() { fake.calls.gs++; } } },
    TopsCards: { Sfx: cardSfx }, speechSynthesis: { speaking: !!opt.speaking, pending: false, cancel() { fake.calls.cancelSpeech++; } },
    TOPS_MUSIC_API: { state: () => ({ paused: false }), _el: () => ({ pause() { fake.calls.musicPause++; } }) },
    syncTitleAudio() {}, syncHubAudio() {}, setTimeout, clearTimeout, URLSearchParams, Date, Promise, console,
  };
  g.land = function (x, y, far) { g.sfxDartHit('hit', far); if (y === 'd20' || y === 'bull') { const w = g.S && g.S.win; if (w) g.LOOK.sfx.gameShot(); } return 1; };
  g.sfxDartHit = function () { fake.calls.thunk = (fake.calls.thunk || 0) + 1; };
  g.window = g; vm.createContext(g);
  const run = () => vm.runInContext(SRC, g, { filename: 'tc/s4audiofix.js' });
  const tap = t => (L[t || 'pointerup'] || []).forEach(h => h({}));
  return { g, fake, run, tap, store, L, els, doc, cardSfx };
}

(async () => {
  // 1 flag off: the file touches nothing and defines nothing
  { const w = world('?audiofix=0'); w.run(); eq(w.g.TOPS_AUDIOFIX, undefined, 'off: no global'); eq(w.fake.calls.listeners, 0, 'off: no listener'); eq(w.g.navigator.audioSession.type, 'auto', 'off: session untouched');
    const l0 = w.g.land.toString(), p0 = w.g.persistAudio.toString(); w.tap(); w.g.persistAudio(); eq(w.g.land.toString(), l0, 'off: land untouched'); eq(w.g.persistAudio.toString(), p0, 'off: persistAudio untouched'); eq(w.g.AU.ctx, null, 'off: no context made');
    const w2 = world('?audiofix=0'); w2.run(); eq(w2.g.TOPS_AUDIOFIX, undefined, 'audiofix=0 off'); }
  // 1b the release constant is true in the file as shipped (rel4): no param = on, ?audiofix=0 = off
  if (!/const AUDIOFIX_DEFAULT_ON = true;/.test(SRC)) f.push('AUDIOFIX_DEFAULT_ON must be true as committed');
  { const w = world('?y=1'); w.run(); if (!w.g.TOPS_AUDIOFIX) f.push('no param must turn it on by default'); }
  { const flipped = SRC.replace('AUDIOFIX_DEFAULT_ON = true', 'AUDIOFIX_DEFAULT_ON = false'); const w = world('?y=1'); vm.runInContext(flipped, w.g); if (w.g.TOPS_AUDIOFIX) f.push('flipping the one constant must turn it off'); const w3 = world('?audiofix=1'); vm.runInContext(flipped, w3.g); if (!w3.g.TOPS_AUDIOFIX) f.push('?audiofix=1 must beat a false default'); const w2 = world('?audiofix=0'); vm.runInContext(flipped, w2.g); eq(w2.g.TOPS_AUDIOFIX, undefined, '?audiofix=0 beats the default'); }
  // 2 first tap anywhere: context made, resumed, silent buffer started, session = playback
  { const w = world('?audiofix=1'); w.run(); eq(w.g.navigator.audioSession.type, 'playback', 'session playback at load'); eq(w.g.AU.ctx, null, 'no context before a tap');
    w.tap('touchend'); await sleep(5); eq(w.fake.calls.audioInit, 1, 'first tap makes the context'); eq(w.fake.ctx.state, 'running', 'first tap resumes'); eq(w.fake.calls.start, 1, 'one silent buffer');
    w.tap('click'); w.tap('pointerup'); await sleep(5); eq(w.fake.calls.resume, 1, 'running context: no further resume'); eq(w.fake.calls.start, 1, 'silent buffer once per context'); eq(w.g.TOPS_AUDIOFIX.stats.errors, 0, 'no errors'); }
  // 3 interrupted after an app switch: the next tap resumes at once, even in a live match; a second tap inside 4 s in a match does not
  { const w = world('?audiofix=1', { inMatch: true }); w.run(); w.tap(); await sleep(5); w.fake.emit('interrupted'); w.tap(); await sleep(5); eq(w.fake.calls.resume, 2, 'interrupted: next tap resumes at once');
    w.fake.ctx.state = 'suspended'; w.tap(); w.tap(); await sleep(5); eq(w.fake.calls.resume, 2, 'live match: no resume storm inside 4 s'); }
  // 3b hidden page: session back to auto; visible: playback and the next tap may resume
  { const w = world('?audiofix=1'); w.run(); w.doc.hidden = true; w.L.visibilitychange.forEach(h => h()); eq(w.g.navigator.audioSession.type, 'auto', 'hidden: auto'); w.doc.hidden = false; w.L.visibilitychange.forEach(h => h()); eq(w.g.navigator.audioSession.type, 'playback', 'visible: playback'); }
  // 3c the #20 no-game-audio rig is left alone
  { const w = world('?audiofix=1'); w.g.TOPS_muteOn = () => true; w.run(); w.tap(); eq(w.g.AU.ctx, null, 'held-off match: no context made'); }
  // 4 mute: a suspended context never ramps, so the gain is set at once and checked again; persists across a "reload"
  { const w = world('?audiofix=1'); w.run(); w.tap(); await sleep(5); w.fake.ctx.state = 'suspended';
    w.g.AU.on = false; w.g.persistAudio(); eq(w.g.AU.master.gain.value, 0, 'mute lands on a suspended context'); eq(w.cardSfx.muted, true, 'card sounds muted'); eq(w.fake.calls.musicPause, 1, 'menu music paused'); w.g.AU.on = true; w.g.persistAudio(); eq(w.cardSfx.muted, false, 'card sounds back'); eq(w.g.AU.master.gain.value, 1, 'unmute lands');
    // running context where the ramp never landed: the 300 ms check forces it
    w.fake.ctx.state = 'running'; w.g.AU.on = false; w.g.persistAudio(); await sleep(380); eq(w.g.AU.master.gain.value, 0, 'the 300 ms check forces a missed ramp'); eq(JSON.parse(w.store.doubleout_audio).on, false, 'mute is saved');
    w.cardSfx.play(); eq(w.fake.calls.cardPlay, 0, 'card play blocked while Sound is off'); w.g.AU.on = true; w.cardSfx.play(); eq(w.fake.calls.cardPlay, 1, 'card play works with Sound on'); }
  // 4b speaking caller is cut on mute (only when actually speaking)
  { const w = world('?audiofix=1', { speaking: true }); w.run(); w.tap(); await sleep(5); w.g.AU.on = false; w.g.persistAudio(); eq(w.fake.calls.cancelSpeech, 1, 'speech cancelled on mute'); const q = world('?audiofix=1'); q.run(); q.tap(); await sleep(5); q.g.AU.on = false; q.g.persistAudio(); eq(q.fake.calls.cancelSpeech, 0, 'idle synth left alone'); }
  // 4c localStorage lost the audio key: the save's setting comes back (mute persists)
  { const w = world('?audiofix=1', { save: { sound: false, caller: false } }); w.run(); eq(w.g.AU.on, false, 'save.sound restored'); eq(w.g.AU.caller, false, 'save.caller restored'); eq(w.els.btnSound.v, false, 'toggle shows off');
    const k = world('?audiofix=1', { save: { sound: false }, ls: { doubleout_audio: JSON.stringify({ on: true, caller: true }) } }); k.run(); eq(k.g.AU.on, true, 'a present localStorage key is not overridden'); }
  // 5 dart impact: bull gets its cue, a plain hit does not, a winning double gets the double accent under the fanfare, a treble or a non-win does not
  { const w = world('?audiofix=1'); w.run(); w.tap(); await sleep(5); w.g.S = { done: false };
    w.g.land(0, 'bull', false); eq(w.fake.calls.tone.length, 2, 'bull: two ring tones'); eq(w.fake.calls.thump, 1, 'bull: deep thock'); eq(w.fake.calls.thunk, 1, 'bull: original thunk still plays');
    w.g.land(0, 5, false); eq(w.fake.calls.tone.length, 2, 'plain hit: no extra cue');
    w.g.S.win = true; w.g.land(0, 'd20', false); eq(w.fake.calls.dbl, 1, 'winning double: accent'); eq(w.fake.calls.gs, 1, 'winning double: fanfare still plays');
    w.g.land(0, 't20', false); eq(w.fake.calls.dbl, 1, 'treble does not get the double accent'); w.g.LOOK.sfx.gameShot(); eq(w.fake.calls.dbl, 1, 'outside a dart: no accent');
    const far = world('?audiofix=1'); far.run(); far.tap(); await sleep(5); far.g.S = { done: false }; far.g.land(0, 'bull', true); eq(far.fake.calls.tone.length, 2, 'far bull also cued'); eq(far.g.TOPS_AUDIOFIX.stats.errors, 0, 'no errors'); }
  // 6 a broken world never throws out of the module (no AudioContext, no audioSession, no storage)
  { const w = world('?audiofix=1'); delete w.g.navigator.audioSession; w.g.audioInit = () => { throw new Error('boom'); }; w.g.localStorage = { getItem() { throw new Error('x'); } }; let threw = false; try { w.run(); w.tap(); w.g.persistAudio(); } catch (e) { threw = true; } if (threw) f.push('module threw in a broken world'); }
  // 7 built page carries it exactly once, as one inline script, default off
  { const html = fs.readFileSync(path.join(dir, 'double-out.html'), 'utf8'); const n = html.split('TOPS AUDIO FIX (Engine').length - 1; eq(n, 1, 'built page has the module once'); }
  if (f.length) { console.log('s4-audiofix FAIL\n - ' + f.join('\n - ')); process.exit(1); }
  console.log('s4-audiofix PASS');
})();
