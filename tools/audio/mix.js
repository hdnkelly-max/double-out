#!/usr/bin/env node
/* Renders the game's real mix offline (tc/look/40audio.js on an OfflineAudioContext), one WAV per scenario, plus the events that were played.
   node tools/audio/mix.js <outdir> <dir with assets/voice> [scenario ...]    needs: npm i node-web-audio-api (not a repo dependency; NODE_PATH works)
   Measure with tools/audio/measure.py <outdir>. */
const fs = require('fs'), path = require('path'), vm = require('vm'); const W = require('node-web-audio-api'); const ROOT = path.resolve(__dirname, '../..');
const out = path.resolve(process.argv[2] || 'mix_out'), VO = path.resolve(process.argv[3] || path.join(ROOT, 'assets/voice')), only = process.argv.slice(4); fs.mkdirSync(out, { recursive: true });
const SR = 48000, ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const DEC = {}; const oc = new W.OfflineAudioContext(2, 128, SR); const dec = async f => DEC[f] || (DEC[f] = await oc.decodeAudioData(ab(f)));
const g = { TOPS_LOOK: true, Math, Float32Array, Promise, console, Map, Object }; g.window = g; vm.createContext(g);
['40audio.js', '40audio_map.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, 'tc/look', f), 'utf8'), g, { filename: f }));

/* a scenario: [venue, seconds, [[t, fn(E, X)]], opts] ; X.music(file, gainDb, from) */
const visit = (E, t, beds) => beds.map((b, i) => [t + i * 2.0, () => { E.play('whoosh', { at: 0 }); }]).concat(beds.map((b, i) => [t + i * 2.0 + .53, () => { E.play(b); }]));
const SC = {
  bed: v => [v, 10, () => []],
  visit60: v => [v, 11, E => visit(E, 1.5, ['hit_treble', 'hit', 'hit']).concat([[1.5 + 4.53, () => { E.say('s26', { delay: .22 }); E.react('lo'); }]])],
  one80: v => [v, 13, E => visit(E, 1.5, ['hit_treble', 'hit_treble', 'hit_treble']).concat([[1.5, () => E.play('perfect')], [3.5, () => E.play('perfect', { semi: 2 })], [5.5, () => E.play('perfect', { semi: 4 })], [6.03, () => { E.play('max180'); E.react('max'); E.say('lee_180', { delay: .95 }); }]])],
  ton40: v => [v, 9, E => [[2, () => { E.play('hit_treble'); E.play('ton40', { at: .05 }); E.react('big'); E.say('s140', { delay: .3 }); }]]],
  matchwin: v => [v, 14, E => [[1, () => E.hush(.28)], [1.2, () => E.play('heart', { gain: 2 })], [2.35, () => E.play('heart', { gain: 2 })], [3.0, () => E.play('whoosh')], [3.53, () => { E.play('hit_double'); E.play('match', { at: .5 }); E.react('match'); E.hush(1); E.say('gsm', { delay: .2 }); }]]],
  legwin: v => [v, 9, E => [[2, () => { E.play('hit_double'); E.play('leg', { at: .06 }); E.react('leg'); E.say('gl1', { delay: .5 }); }]]],
  bust: v => [v, 7, E => [[2, () => { E.play('hit'); E.play('bust', { at: .05 }); E.react('bust'); E.say('bust', { delay: .35 }); }]]],
  bounce: v => [v, 6, E => [[1, () => E.play('whoosh')], [1.53, () => { E.play('bounce'); E.play('clatter', { at: .33 }); E.react('ooh'); }]]],
  walkon: v => [v, 15, (E, X) => [[.5, () => { E.react('mc'); X.music('s3/music/walkon/arena.mp3', -5, 0); }], [11, () => { X.stop(1.2); E.say('gameon'); }]]],
  menu: v => [v, 12, (E, X) => [[.1, () => X.music('s3/music/pub.mp3', -11, 10)], [2, () => E.play('ui_tap')], [2.8, () => E.play('ui_tab')], [3.6, () => E.play('ui_open')], [4.6, () => E.play('ui_on')], [5.4, () => E.play('ui_buy')], [7, () => E.play('ui_deny')], [7.8, () => E.play('ui_go')], [9, () => E.play('ui_close')], [9.8, () => E.play('ui_note')]], { bed: false }],
  levelup: v => [v, 7, (E, X) => [[.1, () => X.music('s3/music/pub.mp3', -11, 10)], [2, () => E.play('levelup')]], { bed: false }],
  trophy: v => [v, 9, (E, X) => [[1, () => { E.play('trophy'); E.react('match', { at: 3.2 }); }]]],
  pack: v => [v, 9, (E, X) => [[.1, () => X.music('s3/music/pub.mp3', -11, 10)], [2, () => E.play('pack')], [4.5, () => E.play('gold')]], { bed: false }],
  pileup: v => [v, 9, E => Array.from({ length: 24 }, (_, i) => [1 + i * .05, () => { E.play(['hit', 'hit_treble', 'max180', 'match', 'trophy', 'perfect', 'ui_buy', 'b_roar'][i % 8]); if (i % 8 === 3) E.react('match'); if (i === 10) E.say('s180'); }])]
};
const RUN = ['bed:0', 'bed:1', 'bed:2', 'bed:3', 'bed:4', 'bed:5', 'bed:6', 'visit60:0', 'visit60:5', 'visit60:6', 'one80:0', 'one80:1', 'one80:3', 'one80:5', 'one80:6', 'ton40:2', 'ton40:4', 'matchwin:0', 'matchwin:1', 'matchwin:2', 'matchwin:6', 'legwin:0', 'legwin:4', 'bust:0', 'bust:6', 'bounce:0', 'walkon:0', 'walkon:6', 'menu:0', 'levelup:0', 'trophy:0', 'trophy:6', 'pack:0', 'pileup:6'];
(async () => {
  for (const id of RUN) {
    const [n, vs] = id.split(':'); if (only.length && !only.includes(id) && !only.includes(n)) continue; const v = +vs; const probe = SC[n](v); const len = probe[1] + 1; const ctx = new W.OfflineAudioContext(2, Math.ceil(len * SR / 128) * 128, SR); const log = [];
    const master = ctx.createGain(); const E = g.TOPS_SND._make({ ctx, master, map: g.TOPS_SNDMAP, load: u => Promise.resolve(path.join(ROOT, u.split('?')[0])), decode: f => dec(f), voice: k => Promise.resolve(path.join(VO, k + '.mp3')), on: () => true, caller: () => true, log: e => log.push(e) });
    for (const s of ['core', 'moment', 'room', 'hall', 'great']) await E.load(s); E.setVenue(v); const [set, tk] = g.TOPS_SND.VENUES[v].bed; const bufs = []; for (const i of tk) bufs.push(await dec(path.join(VO, `${set}_${i}.mp3`))); E.setTakes(bufs);
    const mus = []; const X = { music(f, gain, from) { const p = DEC[path.join(ROOT, f)]; const s = ctx.createBufferSource(); s.buffer = p; const a = ctx.createGain(); a.gain.value = Math.pow(10, gain / 20); s.connect(a); a.connect(E.V.walk); s.start(ctx.currentTime, from); mus.push([s, a]); log.push({ t: ctx.currentTime, name: 'music', dur: 99, bus: 'music' }); }, stop(k) { mus.forEach(([s, a]) => { a.gain.setTargetAtTime(0, ctx.currentTime, k / 3); }); } };
    for (const f of ['s3/music/walkon/arena.mp3', 's3/music/pub.mp3']) await dec(path.join(ROOT, f));
    const [, , mk, op] = probe; const ev = mk(E, X); const steps = []; for (let t = .0; t < len - .1; t += 128 * 45 / SR) steps.push([t, null]); ev.forEach(e => steps.push([Math.round(e[0] * SR / 128) * 128 / SR, e[1]])); const by = new Map(); steps.forEach(([t, f]) => { const k = Math.round(t * SR / 128); if (!by.has(k)) by.set(k, []); if (f) by.get(k).push(f); });
    const go = async () => { if (!(op && op.bed === false)) { E.bed(true); E.tone(true); } }; await go();
    for (const [k, fs2] of [...by.entries()].sort((a, b) => a[0] - b[0])) { if (k === 0) { E.bedTick(); fs2.forEach(f => f()); continue; } ctx.suspend(k * 128 / SR - 1e-6).catch(e => { console.error('suspend', id, k, [...by.keys()].sort((a, b) => a - b).slice(-3), len); }).then(async () => { try { E.bedTick(); fs2.forEach(f => f()); const L = E.line(); if (L) await L.ready; } catch (e) { console.error(id, e); } ctx.resume(); }); }
    await new Promise(r => setTimeout(r, 400));   /* the suspend points are registered on a worker: let them land first */
    const b = await ctx.startRendering(); const L = b.getChannelData(0), Rr = b.getChannelData(1), pcm = Buffer.alloc(L.length * 8); for (let i = 0; i < L.length; i++) { pcm.writeFloatLE(L[i], i * 8); pcm.writeFloatLE(Rr[i], i * 8 + 4); }
    const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
    fs.writeFileSync(path.join(out, id.replace(':', '_v') + '.wav'), Buffer.concat([h, pcm])); fs.writeFileSync(path.join(out, id.replace(':', '_v') + '.json'), JSON.stringify({ log, stats: E.stats })); console.log(id, JSON.stringify(E.stats));
  }
})().catch(e => { console.error(e); process.exit(1); });
