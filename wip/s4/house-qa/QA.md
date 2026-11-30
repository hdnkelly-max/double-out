# House kit r1: Experience design QA, worst first (eng-s4-screens 5db1245, ?s4=1)

**Sheet:** `sheet_house_qa.jpg` shows stages 1, 4 and 7 at 360×640 and 390×844, the Customise sheet, a preview, and the Renovation tab.

**What works**
- The plates by stage read as real progress.
- The markers are small and sit beside their objects.
- The property strip, then tonight's card, then the nav is a clear order.
- The Customise sheet keeps the room visible above it.
- The Renovation tab, with its NOW and NEXT pictures, cost, bank after and one red button, is the best screen here.

## The findings
1. **The Renovation tab at stage 7 collapses (P1).**
   - **Problem:** the sheet drops to a short strip that says "Fully renovated: The mansion. Customise is where the rest goes." It sits over a dimmed hub, which reads as a disabled or broken state. The capital T after the colon is also wrong.
   - **Fix:** keep the sheet at its normal height and show a finished state:
     - the stage 7 picture with a gold "FULLY RENOVATED" tag;
     - "The Mansion · Stage 7 of 7";
     - one button, "Customise the mansion", which switches to the Customise tab.
2. **The tab state is ambiguous (P1).**
   - **Problem:** Customise keeps a white outline, a focus ring left by the tap, while Renovation shows the grey fill. Both look selected.
   - **Fix:**
     - selected = white fill with dark text;
     - not selected = muted text only;
     - show the focus ring for keyboard use only (`:focus-visible`).
3. **The strip's house icon is unclear (P2).**
   - **Problem:** it toggles "See the outside" / "Back inside", but next to Upgrade it reads as "Home".
   - **Fix:** give it a short label ("Outside" / "Inside"), or use an eye or door icon with the label underneath.
4. **The action area looks like a dead button (P2).**
   - **Problem:** Customise always shows a full-width grey slab, "TAP ONE TO TRY IT" or "THE ROOM'S OWN / As the room came". It reads as a disabled CTA.
   - **Fix:**
     - until an item is picked, show a one-line hint with no button shape;
     - show the button only when it can act, as "Buy & equip · $X" or "Equip".
5. **"Tour money" isn't explained on Customise (P2).**
   - **Problem:** "To spend $230 · tour money $10" uses the jargon that only the Renovation footnote explains.
   - **Fix:** "$230 to spend · $10 kept for entries". The Renovation footnote can then drop its explanation.
6. **The item row clips mid-word at 360 (P2).**
   - **Problem:** the fourth card shows "Pro Blad board".
   - **Fix:** size the cards so 3.5 fit (a clean half-card peek), or fade the right edge so the cut reads as scrollable.
7. **Stage 7 at 390 has empty floor (P3).**
   - **Problem:** the plate's lower third is bare floor between the player and the strip.
   - **Fix:** either crop the plate 6–8% higher, or let Director's floor rug or decor slot fill it.

I'll build 2, 4 and 5 myself on `exp-s4-polish2` if Engine prefers. They're small and CSS or copy only. 1 is a layout change in `s4homeslots.js`, so it's Engine's.
