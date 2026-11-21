# 69 · Models switch-on plan: making `?v3=1` everyone's default

Director (art), Sun 22 Nov. For Hayden to read once.

**Sheet:** `sheet69.jpg`. Two live saves and four creator combinations, v2 vs v3, on eng-skin52 932ba1b.

## 1. Art list (doc 61, updated)

| # | Item | State | Owner |
|---|---|---|---|
| 1 | Title figure pale and jagged | **Fixed in build** (`TOPS_HERO8`, 2× render, no double gamma). Confirm in the 8D capture | Engine |
| 2 | Creator head cards (`head_*.png`, old flat renders) | **Open**. No new renders on any branch yet | Engine |
| 3 | Locker hero (`lk_m.jpg`: white blotches, blue shirt) | **Open** | Experience |
| 4–5 | Intro poster and opponent at the oche are v2 | **Fixed only when V3CAST is on** (doc 59b). So V3CAST has to switch on with v3, after its skin pass | Engine |
| 6 | Level-up shirt image near-black | **Open** | Experience |
| 7 | "Tama" card clashes with player Tama | **Open** | Hayden |
| 8 | Pro cards: old flat renders; Littler, van Gerwen and Taylor have none | **Spec delivered** (doc 67). Render not done. Two decisions open (cards follow shipping flags; Regulars stay painted) | Engine (render), Producer (decisions) |
| new | Cast skin: card-skinned opponents read paler and pinker than the bases | **Open**. The pass is queued; V3CAST waits on it | Engine + Director |
| new | Walk-on never captured on v3 | **Open** | Engine |
| new | **Players' own creator choices** (section 2) | **Open. Blocker** | Director patch (doc 70), Engine port |
| new | PERS23 (personality moments) | Opt-in; the game wiring isn't done | Engine (decide: ship on or off) |

**Must be done before switch-on:** 2, 4–5 (V3CAST + skin pass), 8, and the creator-choice mapping. Items 3 and 6 can ship either side.

## 2. Where v2 and v3 could mix after the switch

| Place | Risk | Verdict |
|---|---|---|
| **Opponents and pros** | V3CAST is opt-in. With v3 on and V3CAST off, a v3 player faces v2 opponents | **Switch both together.** One flag, or V3CAST defaults to the v3 flag |
| **Old saves' looks** | None. Saves store look *data*, never a model. v3 reads the same fields, and nothing is written back | Safe both ways (rollback is lossless) |
| **Friends' creator choices** | **Yes. This is the real gap** (sheet, row 1). v3 builds the 5 bases well but handles the creator options badly: see the table below | Fix before switch (doc 70) |
| **Online matches with friends** | Each device builds everyone with its own flag, so there's never a mix on one screen. (Friends see each other as their base pick: presence sends `save.look`, not the creator look. That's today's behaviour, not new) | Safe |
| **Seasons 1–2 views, history, leaderboards** | Text only. No figures or images are stored server-side (checked `tops_players_s3`, `tops_history`, `tops_mp_results`) | Safe |
| **Portraits** (intro, result, title card, route cards) | Rendered live on the device and cached in memory only. They follow the flag on reload | Safe |
| **Shared cards** (card binder) | Opponent cards are painted (canonical). Pro cards are pre-rendered images, so they'll mismatch until the doc 67 render ships | Item 8 |

**How the live S3 looks map onto v3** (3 saves today):

| Creator choice | On v3 today | Needed (doc 70) |
|---|---|---|
| Base (Kai, Ray, Tama, Mia, Dazza) | 1:1 onto the v3 base | Nothing |
| The base's own hair | The v3 sculpt | Nothing |
| Other hair (short, buzz, mullet, horseshoe, ponytail) | **The v2 hair shell on the v3 skull** (a flat cap or helmet look) | The doc 59 cast styles (`shortC`, `buzzC`, `mulletC`, `horseshoeC`, `ponyC`) |
| Facial hair (stubble, goatee, walrus) | **v2 beards hang under the v3 jaw** | The cast path (`beardC` + doc 67 painted stubble) |
| Skin | **Lost on Tama** (8A forces his base skin). Uncalibrated on the others | The nearest-base skin mapping (`v3CastSkin`) |
| Build (heavy, skinny, muscle) | **Lost**: v3 has one body | The damped cast build (`_castBK`), clip-tested like the cast |
| Cap colour | **Red** (Dazza's) whatever the player picked | Cap follows `capC`, or the shirt |
| Glasses, wristband | Fine | Nothing |

Live saves affected: 2 of 3. One wore a cap with a heavy build; one picked a quiff, a lighter skin and a heavy build. All of this is a short patch: the player path borrows the cast mapping I already built in doc 59.

## 3. A friend's first open after the switch

One card, once per **account** (a flag in the save, so it doesn't repeat on a second device). It shows over the title, with their own figure in v3 and their name.

**Copy for Hayden to approve:**

> **New look, same you**
> We've rebuilt every player and opponent from the ground up: new faces, new hair, more personality.
> Your career, cards and stats haven't changed.
>
> [ **Let's go** ]  [ Tweak my look ]

- "Tweak my look" opens the creator on their current pick.
- No "keep the old look" button: rollback is our lever, not a player setting. If Hayden wants an escape hatch, it's one line in Settings: *Classic models (old look)*, which writes `?v3=0` for that device.

## 4. Rollback

| Lever | How | Scope |
|---|---|---|
| **Per device** | `?v3=0` once. It sticks (`tops_v3='0'`); `?v3=1` undoes it | One phone |
| **Everyone** | A **default-off release pre-built** from the same commit. The only change is the default in `TOPS_V3FLAG` (`!=='0'` → `==='1'`). It's tagged and ready in the release workflow, so rollback is one redeploy with no rebuild and no QA wait. The update check moves everyone onto it at their next load | All players |
| **Data** | Nothing to roll back. Looks are the same data in both | |

**Switch-on change itself:** one line in `TOPS_V3FLAG`, matching the v2 flag's opt-out pattern: `localStorage.getItem('tops_v3')!=='0'`. V3CAST follows the same default.

## Order

1. Doc 70 (creator choices on v3) and the cast skin pass.
2. Engine: head cards, pro card render, walk-on capture.
3. Experience: locker hero, level-up image, the "New look" card.
4. Build the switch-on release *and* the default-off release from one commit.
5. Ship the switch-on.
