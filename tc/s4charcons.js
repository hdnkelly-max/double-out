/* S4 CHARCONS (13 Dec, backlog 56, character model consistency). DEFAULT ON, kill switch ?charcons=0 (?charcons=1/0 sticks for the tab). Presentation only:
   no throw, release, flight, score, finger or pose code reads anything here; the finger curl and pull lift from v6.91 (tc/s4tripopose.js) are untouched.
   WHAT WAS INCONSISTENT (measured from the 29 loaded rigs on a fixed contact sheet, 13 Dec; tools/charcons-sheet.js):
   1. Shirts. Hayden, David, Lee and Gene wear black polos. Matt, Taroha, Graham, Tane, Priya, Scott and Kane came out of the generator in the same light-grey polo, and Kane's cast entry even
      brightened it. Grey cloth is about 4x the luminance of the reference and washes out once the venue tiers (v6.88) and the emissive lift add light: Matt, Taroha, Graham, Tane, Priya, Kane get
      a shirt colour from the same cloth mask the wave 2 cast already uses (Scott's goatee sits in the mask: his shirt is lowered with the emissive lift instead, see below).
   2. Hands. The generated hands are 1.2x to 1.45x Hayden's length against body height (his are the small, neat reference). Each hand bone is scaled toward 1.08x his ratio, floored at 0.91: measured through the game's own poseRigged (tests/charcons-anchor.js) a hand scale of s moves the dart anchor by about 16 cm x (1 - s)
      and the fingertips by about 22 cm x (1 - s), so 0.91 keeps the dart within 1.5 cm and the tips within 2.1 cm of where ?charcons=0 draws them (0.8 moved the dart 3.5 cm and a tip 4.5 cm). Hayden himself has no entry.
   3. Surface. Hayden has three materials (skin .72, hair .75, cloth .9); the other 28 are one baked material at roughness .86, matte and flat next to him. They take .8 (his area-weighted
      average) unless an entry says otherwise.
   4. Emissive lift. One TOPS_TRLIT for everybody; an entry's lit is a per-character multiplier on it.
   NOT TOUCHED (casting, not a defect): heights (TRH is the casting ratio), builds (Big Mal, Gaz, Pita, Tama and Lee are broad on purpose), hair, faces.
   DATA lives in TBL below, keyed by the same ids as TRK / CASTG in game4.js; castgTint (game4.js) reads cfg(), rigFrom reads hand(), trLitApply reads lit().
   fields: res canvas size for the recolour (the game default is 512; the five 2048 px models use 1024 so a recolour does not cost them face detail), lw mask outline width in px (game default 2; 1.5 where the outline bled onto a neighbouring goatee shell), shirt [r,g,b] multiplier on the grey cloth (overrides the CASTG entry), lo lowest height fraction of the cloth mask (the hem band sits between .33 and .37 per model; the game's own default is .4), cap brightest cloth pixel (0..255) that is recoloured (keeps a white goatee off the shirt), rough, lit, hand (bone scale), skin [r,g,b]. */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;   // <<< the one line a release flips; ?charcons=1 / ?charcons=0 override it for a tab
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('charcons'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_charcons', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_charcons'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DEFAULT_ON; };
  const ON = readFlag();
  const REF = 'hayden';                       // the owner's own character: the reference, never touched
  const DEF = { rough: 0.8, lit: 1, hand: 1, lo: 0.365 };
  const TBL = {
    tdavid: { hand: 0.92 }, tlee: { hand: 0.91 }, tgene: { hand: 0.93 },
    tmatt: { hand: 0.91, res: 1024, shirt: [0.36, 0.44, 0.62] },
    taroha: { hand: 0.97, res: 1024, shirt: [0.28, 0.52, 0.52] },
    tgraham: { hand: 0.91, res: 1024, shirt: [0.62, 0.3, 0.34] },
    ttane: { hand: 0.91, res: 1024, shirt: [0.85, 0.42, 0.2] },
    tpriya: { hand: 0.96, res: 1024, shirt: [0.4, 0.34, 0.62] },
    tshazza: { hand: 0.91 }, tdave: { hand: 0.91 }, tgaz: { hand: 0.91 }, ttama: { hand: 0.91 }, tbigmal: { hand: 0.92, lo: 0.30, lw: 1.5 }, tpete: { hand: 0.91, lo: 0.35 },
    tbenrobb: { hand: 0.92 }, thaupai: { hand: 0.91, lo: 0.34 }, tkayden: { hand: 0.91 }, tjonny: { hand: 0.91 }, thone: { hand: 0.91 }, tpita: { hand: 0.91, lo: 0.34 },
    tscott: { hand: 0.93, shirt: [0.4, 0.46, 0.55], cap: 178, lw: 1.5 },
    tjosh: { hand: 0.91 }, tcody: { hand: 0.91 },
    tkane: { hand: 0.91, shirt: [0.42, 0.55, 0.7] },
    tblair: { hand: 0.99 }, trangi: { hand: 0.91 }, tfallon: { hand: 0.91 }, tmaree: { hand: 0.92 }
  };
  const entry = k => (ON && k !== REF && TBL[k]) ? Object.assign({}, DEF, TBL[k]) : null;
  root.TOPS_CC = {
    on: ON, ref: REF, tbl: TBL, def: DEF,
    // the merged config for castgTint: base = the CASTG entry (or null). Off, or the reference: the CASTG entry exactly as before.
    cfg(k, base) { const e = entry(k); if (!e) return base || null; const o = Object.assign({}, base || {}); ['shirt', 'lo', 'cap', 'rough', 'skin', 'res', 'lw'].forEach(f => { if (e[f] != null) o[f] = e[f]; }); return o; },
    hand(k) { const e = entry(k); return e ? e.hand : 1; },
    // the figures with the modelled hand (s4/look/chars, 25 Dec) are sized per body and hold their dart to the millimetre: they carry forearm twist joints, the old files do not. No table scale on them
    fitted(rootObj, k) { return !!rootObj.getObjectByName(k + '_RightForeArmTwist'); },
    // idempotent: the bone's own scale is remembered once (userData survives clone) and the table scale is always set from it, never multiplied onto the current value
    hands(rootObj, k) { const hs = this.fitted(rootObj, k) ? 1 : this.hand(k); ['LeftHand', 'RightHand'].forEach(n => { const b = rootObj.getObjectByName(k + '_' + n); if (!b) return; if (!b.userData.ccRest) b.userData.ccRest = b.scale.toArray(); const r = b.userData.ccRest; b.scale.set(r[0] * hs, r[1] * hs, r[2] * hs); }); },
    lit(k) { const e = entry(k); return e ? e.lit : 1; },
    keys() { return Object.keys(TBL); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
