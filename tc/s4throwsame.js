/* S4 THROWSAME (12 Dec, Hayden: "make the player's throw the SAME as Kayden's"). DEFAULT ON, kill switch ?throwsame=0 (?throwsame=1/0 sticks for the tab). Presentation only.
   Off = the v6.80 behaviour: window.TOPS_TS is never defined, so the game's hooks do nothing and tc/s4throwanim.js runs its own finger and torso overrides.

   WHAT KAYDEN ACTUALLY RUNS (read from the code, 12 Dec). There is no Mixamo throw clip for any figure: an opponent's throw is poseDarts(), the game's own pose solver, driven by the
   four-step sequence pull 480 / throw 130 / follow 320 / reset 220 ms (state.oppArm). Kayden Milne is the cast model tgaz. poseDarts has TWO paths for a Tripo figure:
   - the cast path (tgaz and every other cast model, and the cast when one is the player): the Lab's dartPhase() arm, the Lab grip angles, then the Director's hayden_grip_hold /
     hayden_grip_release clip poses (RIG.grip, the clip's own finger motion: held on the dart, open after the release), and the shared spine lean;
   - the hayden path (isTb: hayden, tdavid, tlee only): a hand-tuned arm (TOPS_TRARM, TOPS_TRLP, DPH_TR), finger easing toward rest, and (v6.80) tc/s4throwanim.js's finger and torso overrides.
   The player's three models were the only figures on the second path, which is why his throw and torso looked unlike Kayden's.
   WHAT THIS DOES. For the player's own figure (the pane figure, never the first-person arm, the creator, the walk-on or an opponent) the game asks TOPS_TS.same(fig); when it says yes
   poseDarts takes the cast path, exactly the code Kayden runs, and s4throwanim's hand() and torso() do nothing. The release / follow-through / recovery phases still come from
   TOPS_TA.oa (s4throwanim), which hands the pose the same sequence and the same durations as the opponent's, from the moments the game already has (S.anim, S.flyingOwn). The hands
   open from the clip's own finger poses. The dart still leaves the first-person arm on the game's own timers: nothing here gates the throw, the release, the flight or the score.
   The one addition: the pull raises the grip by TOPS_TS.lift degrees (38) so the dart comes up beside the jaw on the player's larger head, as it does on Kayden's (the cast arm angles alone left it at the chest).
   Needs TOPS_TA (so ?throwanim=0 also leaves the old pose: that is the "everything off" state). */
(function (root) {
  'use strict';
  const TS_DEFAULT_ON = true;   // <<< the one line a release flips. ?throwsame=1 / ?throwsame=0 in the page still override it for a test
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('throwsame'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_throwsame', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_throwsame'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return TS_DEFAULT_ON; };
  if (!readFlag()) return;
  // true for the player's own pane figure (built by buildFP: userData.fpv) while it is drawn third person, when the throw-animation module is on
  const same = fig => !!(fig && fig.userData && fig.userData.fpv && !fig.userData.fpvNow && root.TOPS_TA);
  root.TOPS_TS = { on: true, same, lift: 38, DEFAULT_ON: TS_DEFAULT_ON };
})(typeof window !== 'undefined' ? window : this);
