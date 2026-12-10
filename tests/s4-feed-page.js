// Hub feed on the real page (doc 155): the default opponent name is the one the match uses (TOPS_S3._oppName), calling the feed never changes it or the save.
// usage: node tests/s4-feed-page.js [dir]   (tc/s4feed.js is injected after load, so this runs before and after it is in build.js)
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
(async () => {
  const f = []; const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto('file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); persist(); });
  if (!(await p.evaluate(() => !!window.TOPS_S4FEED))) await p.addScriptTag({ path: path.join(dir, 'tc/s4feed.js') });
  const r = await p.evaluate(() => { const k = career().circuit, C = TOPS_CIRCUIT, F = TOPS_S4FEED; const out = { names: [], fx: null, same: true, saveSame: true };
    const cal = C.calendar(k); C.book(k, cal[0].id); const before = JSON.stringify(career());
    const n0 = TOPS_S3._oppName(k); for (let i = 0; i < 30; i++) { const v = F.fixtures(career()); out.names.push(v.live && v.live.opponent.name); F.pins(career()); }
    out.same = out.names.every(n => n === n0) && !!n0; out.saveSame = JSON.stringify(career()) === before; out.fx = F.fixtures(career()); out.n0 = n0; out.portrait = out.fx.live.opponent.portraitKey; return out; });
  if (!r.same) f.push('the feed opponent is not TOPS_S3._oppName: ' + JSON.stringify(r.names.slice(0, 3)) + ' vs ' + r.n0);
  if (!r.saveSame) f.push('the feed changed the save');
  if (!r.fx.live || !r.fx.live.venue.key || !r.fx.live.stakes.winnerPrize) f.push('live fixture on the real page is incomplete: ' + JSON.stringify(r.fx.live && r.fx.live.stakes));
  // the match that starts is against the same opponent
  const m = await p.evaluate(() => { const nm = TOPS_S4FEED.fixtures(career()).live.opponent.name; try { TOPS_S3._playNow(); } catch (e) { return { err: String(e) }; } return { feed: nm, match: S && S.p && S.p[1] && (S.p[1].disp || S.p[1].name) }; });
  if (m.err || !m.match || String(m.match).split(' · ')[0].replace(/ '.*?'/, '') !== String(m.feed).replace(/ '.*?'/, '')) f.push('the match opponent equals the feed opponent: ' + JSON.stringify(m));
  // the feed still answers while a match is on, and the pins read the real kit and venue
  const q = await p.evaluate(() => TOPS_S4FEED.pins(career())); if (!q.darts || !q.darts.name || !q.venue || !q.venue.live) f.push('pins on the real page: ' + JSON.stringify(q));
  if (pe.length) f.push('page errors: ' + pe.slice(0, 2).join(' | '));
  await b.close(); if (f.length) { console.log('s4-feed-page FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-feed-page PASS');
})().catch(e => { console.log('s4-feed-page FAIL crash ' + e.message); process.exit(1); });
