# Portrait rig: Engine handoff (draft, waits on TOPS 0 ChatGPT check)

ChatGPT on opp_before_after.png: 7.5/10 SHIP WITH CHANGES. Cast portraits read as one family. Legacy toys (Big Mal, Tama, Dave) are an acceptable stopgap, rebuild later.
Changes ChatGPT asked before ship: crop out the T-pose arms and keep head height at 70 to 75% of frame (toys), cut the orange saturation and gloss on the toys, clean the dark cutout edge, tighter 24 px crop for the realistic cast. Not done yet in the stills.

## The change (one function)
All callers go through V.portrait = headshot() in game4.js. portrait_rig_game4.patch (against src 1c17571d) is a 4-line test patch behind window.TOPS_PORTRIG=1:
1. pScene.background = #1C1D21 for every portrait (cast already used it via the Tripo path).
2. Non-Tripo figures (toys) use the Tripo dead-front, eye-height camera with F.f x TOPS_PORTK (1.7 = crop A).
3. Skip v3Frame79 (it re-frames toys to a face-filling box) when the flag is on.
4. trPortLights() (warm key, amber rim) for every figure.
Open for Engine: toy portraits still render on a black ground even with the background set (the stills use a flood fill as a stand-in). Find why the toy path ignores pScene.background, then drop the fill. Crop B (24 px HUD chip) is not in the patch: add a second F.f factor about 0.7x of crop A for a 24 px request.
Check: Shazza (a woman) resolved to the Matt model in the after run (look has no sex flag, so trOppKey picks from the male pool). Likely a bug, check oppLookFor.
Also check: names switch between toy and Tripo cast depending on whether the Tripo GLB has loaded (trShotK 'wait:'), so a first render can show the toy and a later one the cast model.

## Call sites that take portraits (all end in headshot())
game4.js 405 (intro card p1), 3770, 3962, 3968, 3983, 4014, 4066 (S3 base), 4560, 5521; career3.js 191; rb/rb.js 86, 95, 96, 543; rb/s4living.js 28; tc/s4boards.js 46; tc/s4first.js 242; tc/s4intro.js 56, 74; tc/s4set1.js 95; tc/s4set4.js 108, 109; tc/s4set5.js 20; tc/town.js 845; tc/towncareer.js 22. Creator picker and HUD chips use the same function via portraitImg. Because it is one function, the flag changes every screen at once: test intro card, picker, HUD chip, result and Locker.

## Cost note: rebuild the toy opponents in the bobblehead style (estimates, for Hayden)
Per opponent (Big Mal, Tama, Dave, Shazza if she keeps a toy, Pete if he does): about 3 to 4 hours Director (reference sheet, model generation, rig, grade like the cast) plus about 1 hour Engine (model key, hair, size, QA). So about 20 hours for 5 across Director and Engine, plus 1.3 MB GLB each on mobile. What changes: match model, walk-on, hub and portraits for those names, so Hayden sees them all different from today. Stopgap in the meantime: portraits only through the rig (this branch).
