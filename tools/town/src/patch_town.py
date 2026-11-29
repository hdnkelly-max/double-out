#!/usr/bin/env python3
"""Town experience layer (Experience, S4). Apply AFTER patch_hud.py.
usage: python3 patch_town.py <hud-patched.html> <out.html> <assets.json>
Replaces the town's 'game state + cards' block with venue sheets (icons + one line), adds the dock
(Circuit + Tonight), a skip-walk chip, icon beacons over every building, a pulsing ring + people at tonight's
venue, week-to-week state (?week=7 = after a Kauri Cup win), faster walking, and a first-match timer hook.
"""
import sys, json
src, dst, assets = sys.argv[1], sys.argv[2], sys.argv[3]
h = open(src, encoding='utf-8').read()
A = json.load(open(assets))

def R(a, b, n=1):
    global h
    c = h.count(a)
    if c != n: raise SystemExit(f'anchor count {c} != {n}: {a[:80]!r}')
    h = h.replace(a, b)

CSS = r'''
/* ===== Town experience layer (Experience S4) ===== */
#dock{position:fixed;left:0;right:0;bottom:0;z-index:4;display:flex;gap:8px;padding:0 max(10px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 10px) max(10px,env(safe-area-inset-left,0px));transition:transform .3s cubic-bezier(.2,.85,.25,1)}
#dock.off{transform:translateY(140%)}
#dock .sq{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:700 11px/1 var(--hb);color:#f4f1ea;cursor:pointer}
#dock .sq svg{width:22px;height:22px}
#dock .go{flex:1;min-width:0;display:flex;align-items:center;gap:10px;background:#e1262d;border:0;border-radius:16px;padding:9px 12px 9px 9px;color:#fff;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.45);text-align:left}
#dock .go .ic{width:42px;height:42px;border-radius:12px;background:rgba(0,0,0,.22);display:grid;place-items:center;flex:none}
#dock .go .ic svg{width:26px;height:26px}
#dock .go b{display:block;font:800 21px/1 var(--hd);letter-spacing:.4px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dock .go span.s{display:block;font:600 12px/1.25 var(--hb);opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dock .go .tx{flex:1;min-width:0}#dock .go .ar{font:800 24px/1 var(--hb)}
#skip{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 86px);transform:translateX(-50%);z-index:4;padding:9px 14px;border-radius:999px;font:800 15px/1 var(--hd);letter-spacing:.5px;text-transform:uppercase;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .2s}
#skip.on{opacity:1;pointer-events:auto}
/* beacons over each building */
.bcn{position:fixed;left:0;top:0;z-index:2;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;transition:opacity .25s;background:none;border:0;padding:0}
.bcn .o{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(14,15,19,.86);border:2px solid rgba(255,255,255,.18);box-shadow:0 4px 12px rgba(0,0,0,.45)}
.bcn .o svg{width:20px;height:20px}.bcn .o img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.bcn .t{font:800 11px/1 var(--hd);letter-spacing:.5px;color:#fff;background:rgba(14,15,19,.86);border-radius:6px;padding:3px 5px;text-transform:uppercase}
.bcn:after{content:"";width:2px;height:10px;background:rgba(255,255,255,.4)}
.bcn.hot .o{width:46px;height:46px;background:#e1262d;border-color:#fff;animation:bpulse 1.6s ease-out infinite}
.bcn.hot .o svg{width:26px;height:26px}.bcn.hot .t{background:#e1262d}
.bcn.lock .o{opacity:.75}.bcn.gold .o{border-color:#f2c14e}
.bcn.far{opacity:0;pointer-events:none}
@keyframes bpulse{0%{box-shadow:0 0 0 0 rgba(225,38,45,.6)}100%{box-shadow:0 0 0 16px rgba(225,38,45,0)}}
@media (prefers-reduced-motion:reduce){.bcn.hot .o{animation:none}}
/* venue sheets */
#sheet{z-index:5}
#card.v{padding:0;overflow:hidden auto;border-radius:22px;background:#14151a;max-height:calc(100dvh - 90px)}
#card .x{z-index:3;background:rgba(10,10,12,.6);border-radius:50%;color:#fff;width:34px;height:34px;right:10px;top:10px;font-size:20px;line-height:34px;text-align:center;padding:0}
.vart{position:relative;height:150px;background:#000 center/cover no-repeat}
.vart:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,21,26,0) 35%,rgba(20,21,26,.96) 100%)}
.vart .nm{position:absolute;left:16px;bottom:10px;z-index:2;font:italic 800 30px/1 var(--hd);text-transform:uppercase;color:#fff}
.vart .ch{position:absolute;left:12px;top:12px;z-index:2;font:800 11px/1 var(--hb);letter-spacing:.9px;text-transform:uppercase;padding:6px 8px;border-radius:6px;background:#e1262d;color:#fff}
.vart .ch.g{background:rgba(10,10,12,.7)}
.vb{padding:12px 14px 16px;display:flex;flex-direction:column;gap:12px}
.vl{font:600 15px/1.35 var(--hb);color:#dcd9d2;margin:0}
.acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.act{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px;border-radius:14px;background:#1e2026;border:1.5px solid transparent;color:#f4f1ea;text-align:left;cursor:pointer;font:inherit;min-height:96px}
.act .ai{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:#2a2c33}.act .ai svg{width:22px;height:22px}
.act b{font:800 17px/1 var(--hd);letter-spacing:.3px;text-transform:uppercase}.act small{font:600 12px/1.25 var(--hb);color:#a9a7a2;margin-top:-4px}
.act.main{grid-column:1/-1;flex-direction:row;align-items:center;background:#e1262d;min-height:0}.act.main .ai{background:rgba(0,0,0,.22)}.act.main small{color:#ffe3e3;margin:3px 0 0}.act.main b{font-size:21px}
.act.off{opacity:.55}.act.new{border-color:#f2c14e;background:#2a2412}.act.new .ai{background:#f2c14e;color:#14151a}.act.off .ai{background:#2a2c33}
.heads{display:flex;gap:8px}.hd{display:flex;flex-direction:column;align-items:center;gap:4px;width:72px;padding:8px 4px;border-radius:12px;background:#1e2026;border:2px solid transparent;cursor:pointer;font:600 11px/1.15 var(--hb);color:#dcd9d2;text-align:center}
.hd.sel{border-color:#fff}.hd img{width:48px;height:48px;border-radius:50%;object-fit:cover}.hd b{font:800 16px/1 var(--hd);color:#fff}
.lbl{font:700 11px/1 var(--hb);letter-spacing:1px;text-transform:uppercase;color:#a9a7a2;display:flex;justify-content:space-between}
.btn2{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:52px;border:0;border-radius:14px;background:#e1262d;color:#fff;font:800 21px/1 var(--hd);letter-spacing:.5px;text-transform:uppercase;cursor:pointer}
.btn2 small{font:600 12px/1.3 var(--hb);letter-spacing:0;text-transform:none;opacity:.92}
.gh{display:block;width:100%;min-height:46px;border-radius:14px;border:1.5px solid #383a43;background:none;color:#f4f1ea;font:600 15px/1 var(--hb);cursor:pointer}
.quote{display:flex;gap:10px;align-items:center;background:#1e2026;border-radius:14px;padding:10px 12px}.quote img{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none}
.quote p{margin:0;font:600 14px/1.3 var(--hb);color:#f4f1ea}.quote small{display:block;font:500 11px/1.2 var(--hb);color:#a9a7a2;margin-top:3px}
.tip{display:flex;gap:10px;align-items:flex-start;background:#1f2a22;border-radius:14px;padding:10px 12px;font:600 13px/1.35 var(--hb);color:#e4f3e7}.tip svg{width:20px;height:20px;flex:none;margin-top:1px}
.mk{display:grid;grid-template-columns:40px 1fr auto;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:#1e2026;border:2px solid transparent;cursor:pointer;color:#f4f1ea;text-align:left;font:inherit;width:100%}
.mk.sel{border-color:#fff}.mk img{width:40px;height:40px;border-radius:50%;object-fit:cover}.mk b{display:block;font:700 14px/1.2 var(--hb)}.mk small{display:block;font:500 12px/1.2 var(--hb);color:#a9a7a2}.mk .od{font:800 22px/1 var(--hd);color:#f2c14e}
.stakes{display:flex;gap:8px}.stakes button{flex:1;height:44px;border-radius:12px;border:2px solid #383a43;background:none;color:#f4f1ea;font:800 18px/1 var(--hd);cursor:pointer}.stakes button.on{background:#f4f1ea;color:#14151a;border-color:#f4f1ea}
.honb{background:linear-gradient(180deg,#3a2414,#24160c);border:3px solid #6b4a2a;border-radius:10px;padding:12px 14px;color:#e9c77a;font:700 14px/1.6 Georgia,serif}
.honb h4{margin:0 0 6px;font:800 16px/1 var(--hd);letter-spacing:1.2px;text-transform:uppercase;color:#f2d48a;text-align:center}
.honb div{display:flex;justify-content:space-between;border-top:1px solid rgba(233,199,122,.2)}.honb div.me{color:#fff}
.shelf2{display:flex;align-items:flex-end;justify-content:space-around;gap:4px;padding:10px 8px 0;border-bottom:5px solid #6a4a2c;background:radial-gradient(60% 80% at 25% 70%,rgba(255,206,130,.22),rgba(0,0,0,0) 70%),linear-gradient(180deg,#2c1c11,#1a110a);border-radius:12px 12px 2px 2px}
.shelf2 img{height:56px;max-width:15%;object-fit:contain}.shelf2 img.lk{filter:brightness(0) opacity(.4)}
.steps{display:flex;gap:6px;align-items:center;font:700 12px/1 var(--hb);color:#a9a7a2}.steps b{color:#fff}.steps i{flex:1;height:2px;background:#2f3138}.steps i.on{background:#f2c14e}
.ev{display:grid;grid-template-columns:48px 1fr auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid #2b2d34}.ev:first-of-type{border-top:0}
.ev .th{width:48px;height:48px;border-radius:10px;background:#000 center/cover}.ev b{display:block;font:700 15px/1.2 var(--hb)}.ev small{display:block;font:500 12px/1.3 var(--hb);color:#a9a7a2}
.ev .st{font:800 12px/1 var(--hb);letter-spacing:.6px;text-transform:uppercase;padding:9px 11px;border-radius:9px;background:#2a2c33;color:#fff;border:0;cursor:pointer}.ev .st.p{background:#e1262d}.ev .st.l{color:#a9a7a2;background:none}
.proto{margin-top:4px;border-top:1px dashed #3a3c44;padding-top:10px;display:flex;gap:8px;align-items:center;font:600 12px/1.2 var(--hb);color:#a9a7a2}
.proto button{padding:8px 10px;border-radius:9px;border:1px solid #3a3c44;background:none;color:#f4f1ea;font:700 12px/1 var(--hb);cursor:pointer}.proto button.on{background:#f4f1ea;color:#14151a}
/* walk-in */
#walkin{position:fixed;inset:0;z-index:8;background:#000 center 30%/cover no-repeat;display:flex;flex-direction:column;justify-content:flex-end;opacity:0;pointer-events:none;transition:opacity .4s}
#walkin.on{opacity:1;pointer-events:auto}
#walkin:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.1) 20%,rgba(0,0,0,.92) 70%)}
#walkin .in{position:relative;width:100%;max-width:480px;margin:0 auto;padding:0 max(16px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 16px) max(16px,env(safe-area-inset-left,0px));display:flex;flex-direction:column;gap:12px}
.chalk{background:#1b2a21;border:4px solid #6b4a2a;border-radius:8px;padding:12px 14px;color:#eef3ea;font-family:var(--hd)}
.chalk .k{font:700 15px/1 var(--hd);opacity:.85;display:flex;justify-content:space-between}
.vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-top:10px;text-align:center}
.vs img{width:70px;height:70px;border-radius:50%;object-fit:cover;border:3px solid #eef3ea;display:block;margin:0 auto 6px}
.vs b{display:block;font:800 22px/1 var(--hd);text-transform:uppercase}.vs small{font:700 14px/1 var(--hd);opacity:.8}.vs .v{font:italic 800 34px/1 var(--hd);color:#f2c14e}
.sledge{background:#f7f3ea;color:#1b1c20;border-radius:14px;padding:10px 12px;font:700 15px/1.3 var(--hb)}.sledge small{display:block;font:600 11px/1 var(--hb);color:#6b6e75;margin-top:4px}
#go{position:fixed;inset:0;z-index:9;display:grid;place-items:center;background:rgba(0,0,0,.86);opacity:0;pointer-events:none;transition:opacity .3s;text-align:center;color:#fff}
#go.on{opacity:1;pointer-events:auto}#go b{display:block;font:italic 800 56px/1 var(--hd);text-transform:uppercase}#go small{display:block;font:600 14px/1.4 var(--hb);color:#c9c5bc;margin-top:8px}
/* your place: the home ladder */
.ladder{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.rung{display:flex;flex-direction:column;align-items:center;gap:4px;font:800 12px/1 var(--hd);letter-spacing:.4px;text-transform:uppercase;color:#a9a7a2}
.rung i{display:block;width:100%;aspect-ratio:1;border-radius:10px;background:#000 center/cover;border:2px solid transparent;opacity:.45}
.rung.now i{opacity:1;border-color:#f4f1ea}.rung.now{color:#fff}.rung.next i{opacity:.9;border:2px dashed #f2c14e}.rung.next{color:#f2c14e}
.save{display:flex;flex-direction:column;gap:6px}.save .bar{height:12px;border-radius:99px;background:#2a2c33;overflow:hidden}.save .bar i{display:block;height:100%;background:linear-gradient(90deg,#c9971f,#f2c14e)}
.save .row{display:flex;justify-content:space-between;font:800 18px/1 var(--hd);color:#fff}.save .row small{font:600 12px/1 var(--hb);color:#a9a7a2;align-self:flex-end}
.upg{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:#1e2026}
.upg .ai{width:44px;height:44px;border-radius:10px;background:#2a2c33;display:grid;place-items:center}.upg .ai svg{width:24px;height:24px}
.upg b{display:block;font:700 14px/1.2 var(--hb)}.upg small{display:block;font:500 12px/1.2 var(--hb);color:#a9a7a2}
.upg button{padding:9px 11px;border-radius:9px;border:0;background:#e1262d;color:#fff;font:800 14px/1 var(--hd);letter-spacing:.4px;cursor:pointer}.upg button.done{background:none;color:#6fd896}.upg button[disabled]{background:#2a2c33;color:#8d8a84}
#movein{position:fixed;inset:0;z-index:9;background:#000 center/cover no-repeat;display:flex;flex-direction:column;justify-content:flex-end;opacity:0;pointer-events:none;transition:opacity .45s}
#movein.on{opacity:1;pointer-events:auto}#movein:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 30%,rgba(0,0,0,.9) 78%)}
#movein .in{position:relative;max-width:480px;width:100%;margin:0 auto;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;flex-direction:column;gap:10px;text-align:center;color:#fff}
#movein .key{font-size:44px;animation:keyin .9s cubic-bezier(.2,.9,.3,1.3)}@keyframes keyin{from{transform:translateY(-40px) rotate(-30deg);opacity:0}}
#movein b{font:italic 800 46px/.95 var(--hd);text-transform:uppercase}#movein small{font:600 14px/1.3 var(--hb);color:#d9d5cc}
.goal{display:flex;align-items:center;gap:10px;background:#1e2026;border-radius:14px;padding:10px 12px;margin-top:12px;text-align:left}.goal i{width:44px;height:44px;border-radius:10px;background:#000 center/cover;flex:none}
.goal span{flex:1;font:700 14px/1.2 var(--hb);color:#fff}.goal small{display:block;font:500 12px/1.2 var(--hb);color:#a9a7a2;margin-top:2px}.goal .bar{height:8px;border-radius:99px;background:#2a2c33;margin-top:6px;overflow:hidden}.goal .bar em{display:block;height:100%;background:#f2c14e}
:root{--sal:env(safe-area-inset-left,0px);--sar:env(safe-area-inset-right,0px)}
#bubble:after{left:calc(50% + var(--tx,0px))}
.bcn:after{height:var(--st,10px)}
/* ---- round 2 ---- */
#title{pointer-events:auto;cursor:pointer}
.bcn .o{background:rgba(244,241,234,.95);color:#14151a;border-color:rgba(0,0,0,.28);width:32px;height:32px}
.bcn .o svg{width:18px;height:18px}
.bcn .t{display:none;background:rgba(244,241,234,.95);color:#14151a}
.bcn.lab .t,.bcn.new .t,.bcn.riv .t,.bcn.home .t{display:block}
.bcn.lock .o{background:rgba(14,15,19,.72);color:#bdb9b0;width:26px;height:26px;border-color:rgba(255,255,255,.14);opacity:1}.bcn.lock .o svg{width:14px;height:14px}
.bcn.new .o{border:2.5px solid #f2c14e;box-shadow:0 0 0 4px rgba(242,193,78,.28)}.bcn.new .t{background:#f2c14e;color:#14151a}
.bcn.riv .o{border:2.5px solid #f2c14e;width:40px;height:40px;padding:0}.bcn.riv .t{background:#14151a;color:#f2c14e}
.bcn.home .o{border:2.5px solid #f2c14e}.bcn.home .t{background:#14151a;color:#f2c14e}
.bcn.hot .pill{display:flex;align-items:center;gap:8px;background:#e1262d;color:#fff;border:2px solid #fff;border-radius:14px;padding:5px 12px 5px 5px;box-shadow:0 6px 18px rgba(0,0,0,.5);animation:bpulse 1.6s ease-out infinite;text-align:left}
.bcn.hot .pill .ic{width:32px;height:32px;border-radius:9px;background:rgba(0,0,0,.22);display:grid;place-items:center}.bcn.hot .pill svg{width:22px;height:22px}
.bcn.hot .pill b{display:block;font:800 18px/1 var(--hd);text-transform:uppercase;letter-spacing:.4px;white-space:nowrap}.bcn.hot .pill small{display:block;font:700 11px/1.1 var(--hb);opacity:.95;white-space:nowrap;margin-top:2px}
@media (prefers-reduced-motion:reduce){.bcn.hot .pill{animation:none}}
#hint .tm{display:inline-block;margin-left:5px;background:#e1262d;color:#fff;border-radius:5px;padding:2px 5px;font:800 11px/1 var(--hb);vertical-align:2px}
#card.v{max-height:calc(100dvh - 84px - env(safe-area-inset-top,0px))}
.foot{position:sticky;bottom:0;margin:0 -14px -16px;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(20,21,26,0),#14151a 22%);display:flex;flex-direction:column;gap:8px;z-index:2}
.hd .sug{font:800 9px/1 var(--hb);letter-spacing:.6px;text-transform:uppercase;color:#14151a;background:#f2c14e;border-radius:4px;padding:3px 4px;margin-top:2px}
/* first night back */
#back{position:fixed;inset:0;z-index:10;background:#000 center 30%/cover no-repeat;display:flex;flex-direction:column;justify-content:flex-end;transition:opacity .5s}
#back:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15) 10%,rgba(8,8,10,.94) 62%)}
#back.off{opacity:0;pointer-events:none}
#back .in{position:relative;max-width:480px;width:100%;margin:0 auto;padding:0 max(16px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 18px) max(16px,env(safe-area-inset-left,0px));display:flex;flex-direction:column;gap:14px;color:#fff}
#back .k{font:800 12px/1 var(--hb);letter-spacing:1.6px;text-transform:uppercase;color:#f2c14e}
#back .big{font:italic 800 64px/.86 var(--hd);text-transform:uppercase}
#back .ld{font:600 16px/1.35 var(--hb);color:#e6e2da;margin:0}
.plq{display:flex;gap:12px;align-items:center;background:linear-gradient(180deg,#3a2414,#24160c);border:3px solid #8a6a3a;border-radius:14px;padding:10px 12px;color:#f2d48a}
.plq img{width:58px;height:58px;border-radius:50%;object-fit:cover;border:3px solid #d9b25e;flex:none}
.plq small{display:block;font:800 10px/1 var(--hb);letter-spacing:1px;text-transform:uppercase;color:#cfa960}.plq b{display:block;font:800 22px/1.05 var(--hd);text-transform:uppercase;color:#fff;margin:3px 0}
.plq span span{font:600 12px/1.3 var(--hb);color:#e9d3a1}
#hint .hh{display:block;width:40px;height:40px;border-radius:50%;object-fit:cover;border:3px solid #e1262d;margin:-26px auto 4px;background:#2a2c33}
#malsay{position:fixed;left:0;top:0;z-index:3;pointer-events:none;transform:translate(-50%,-100%);background:#f7f3ea;color:#1b1c20;border-radius:12px;padding:7px 10px;font:700 13px/1.25 var(--hb);max-width:170px;box-shadow:0 6px 16px rgba(0,0,0,.4);opacity:0;transition:opacity .3s}
#malsay small{display:block;font:800 10px/1 var(--hb);letter-spacing:.8px;text-transform:uppercase;color:#a0262c;margin-bottom:3px}
#malsay:after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-top-color:#f7f3ea;border-bottom:0}
.heads{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.hd{width:auto;padding:10px 4px 9px;font-size:12px}.hd img{width:64px;height:64px}.hd b{font-size:19px}
.buy{display:grid;grid-template-columns:1fr auto;gap:7px 10px;font:600 14px/1.2 var(--hb);color:#c9c5bc;background:#1e2026;border-radius:14px;padding:12px 14px;align-items:baseline}
.buy b{font:800 19px/1 var(--hd);color:#fff;text-align:right}.buy .tl{border-top:1px solid #33353c;padding-top:8px}.buy b.tl{color:#6fd896}
.note{display:flex;gap:7px;align-items:center;font:600 12px/1.35 var(--hb);color:#a9a7a2}.note svg{width:16px;height:16px;flex:none}
.vart .cur{position:absolute;right:12px;bottom:10px;z-index:2;display:flex;flex-direction:column;align-items:center;gap:3px;font:800 10px/1 var(--hb);letter-spacing:.6px;text-transform:uppercase;color:#dcd9d2}
.vart .cur i{width:50px;height:34px;border-radius:7px;background:#000 center/cover;border:2px solid #f4f1ea}
.vart .ch.gd{background:#f2c14e;color:#14151a}
.rung i{opacity:.92}.rung.now i{border-color:#f4f1ea}.rung.later{color:#8d8a84}
.rung .p{font:700 10px/1 var(--hb);letter-spacing:0;color:#8d8a84;text-transform:none}.rung.next .p{color:#f2c14e}.rung.now .p{color:#6fd896}
.steps .you{background:#f2c14e;color:#14151a;padding:4px 6px;border-radius:6px}
.tip small{display:block;font:500 11px/1.2 var(--hb);color:#9fc2a6;margin-top:3px}
.mine{display:flex;flex-direction:column;gap:6px}.mine div{display:flex;justify-content:space-between;align-items:center;font:600 13px/1.2 var(--hb);color:#dcd9d2;background:#1e2026;border-radius:10px;padding:9px 12px}.mine b{font:800 13px/1 var(--hb);color:#f2c14e}
/* move-in: show the whole new house, you on the doorstep */
#movein{background:radial-gradient(120% 70% at 50% 30%,#4a3417,#0b0b0e 72%);justify-content:center}
#movein:before{display:none}
#movein .in{gap:14px}
#movein .pic{position:relative;width:min(400px,88vw);aspect-ratio:14/9;margin:0 auto 6px;border-radius:18px;background:#000 center/cover;border:3px solid #f2c14e;box-shadow:0 22px 60px rgba(0,0,0,.65),0 0 90px rgba(242,193,78,.3);animation:mipop .75s cubic-bezier(.2,.9,.3,1.25)}
#movein .pic .ol{position:absolute;left:-12px;top:-16px;width:84px;aspect-ratio:14/9;border-radius:10px;background:#000 center/cover;border:2px solid #fff;filter:grayscale(.7) brightness(.75);transform:rotate(-7deg);animation:miold 1s .5s both}
#movein .pic .me{position:absolute;right:-12px;bottom:-22px;width:86px;height:86px;border-radius:50%;background:#2a2c33 center/cover;border:3px solid #fff;box-shadow:0 8px 20px rgba(0,0,0,.5)}
#movein .pic .key{position:absolute;right:58px;bottom:-14px;font-size:38px;animation:keyin .9s .35s both cubic-bezier(.2,.9,.3,1.3)}
#movein .nw{display:inline-block;margin:0 auto;background:#f2c14e;color:#14151a;font:800 12px/1 var(--hb);letter-spacing:1px;text-transform:uppercase;padding:6px 10px;border-radius:7px}
@keyframes mipop{from{transform:scale(.82) translateY(20px);opacity:0}}@keyframes miold{to{opacity:.0;transform:rotate(-14deg) translate(-20px,-10px)}}
@media (prefers-reduced-motion:reduce){#movein .pic,#movein .pic .ol,#movein .pic .key{animation:none}}
/* inside: see the upgrade before you buy it */
.room{position:relative;aspect-ratio:16/10;border-radius:14px;background:#000 center/cover;overflow:hidden}
.room .tg{position:absolute;left:10px;top:10px;font:800 11px/1 var(--hb);letter-spacing:.8px;text-transform:uppercase;background:rgba(10,10,12,.72);color:#fff;padding:6px 8px;border-radius:6px}
.room .tg.ok{background:#1f6b3a}
.ups{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.up{display:flex;flex-direction:column;gap:6px;padding:6px 6px 9px;border-radius:12px;background:#1e2026;border:2px solid transparent;color:#f4f1ea;cursor:pointer;font:inherit;text-align:left}
.up.sel{border-color:#fff}.up i{display:block;aspect-ratio:1;border-radius:8px;background:#000 center/cover}
.up b{font:800 14px/1.05 var(--hd);text-transform:uppercase;letter-spacing:.3px}.up small{font:700 13px/1 var(--hd);color:#c9c5bc}.up small.ok{color:#6fd896}
.goal.ready{border:2px solid #f2c14e;background:#2a2412}.goal .gb{padding:9px 11px;border-radius:9px;border:0;background:#f2c14e;color:#14151a;font:800 13px/1 var(--hd);letter-spacing:.4px;text-transform:uppercase;cursor:pointer;flex:none}
#banner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);z-index:2;pointer-events:none}
'''
i = h.rindex('</style>'); h = h[:i] + CSS + h[i:]

ICON = {
 'dart': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><path d="M21 3l-7.5 7.5M17 3h4v4"/></svg>',
 'people': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5.5"/></svg>',
 'cash': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/></svg>',
 'trophy': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/></svg>',
 'board': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
 'ticket': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 0 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 1 0-4V6H3z"/><path d="M14 6v12" stroke-dasharray="2 2.5"/></svg>',
 'chat': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
 'bulb': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
 'shirt': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/></svg>',
 'lock': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
 'star': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"/></svg>',
 'food': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 11h16l-2 9H6zM8 11V7M12 11V5M16 11V8"/></svg>',
 'home': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9H3z"/><path d="M10 20v-6h4v6"/></svg>',
 'info': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
 'list': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
}
HTML = f'''<div id="dock"><button class="sq hb" data-a="circuit" aria-label="Full Circuit menu">{ICON['list']}Circuit</button>
<button class="go" data-a="tonight" id="goTonight"><span class="ic">{ICON['dart']}</span><span class="tx"><b id="gtB">League night</b><span class="s" id="gtS">Tonight · Kauri Arms</span></span><span class="ar">›</span></button></div>
<button id="skip" class="hb" data-a="skip">Skip walk ›</button>
<div id="bcns"></div>
<div id="walkin"><div class="in" id="walkIn"></div></div>
<div id="go"><div style="width:min(340px,86vw)"><b>You won</b><small id="goSmall">Prize +$40</small><div id="goGoal"></div><button class="gh" data-a="restart" style="margin-top:14px">Back to the street</button></div></div>
<div id="movein"><div class="in"><div class="pic" id="miPic"><span class="ol" id="miOld"></span><span class="key">🔑</span><span class="me" id="miMe"></span></div><span class="nw">New home</span><b id="miB">The flat</b><small id="miS">Your darts, trophies and upgrades came with you.</small><button class="btn2" data-a="movedin">Go inside</button></div></div>
'''
R('<div id="toast">', HTML + '<div id="toast">')

# data + logic replacing the old cards block
i = h.index('/* ---------- game state + cards ---------- */'); j = h.index('/* ---------- ambient chatter ---------- */')
JS = r'''/* ---------- town experience: state + venue sheets (Experience S4) ---------- */
const IMG=__ASSETS__,ICON=__ICONS__;
const T0=performance.now();
const WEEK=+(location.search.match(/week=(\d+)/)||[])[1]===7?7:3;
/* first night back (Season 3 mate, first S4 load): ?back=1. Career supplies s3Summary + the once-per-account flag (living-circuit HANDOFF.md) */
const BACK=/back=1/.test(location.search)&&WEEK===3,ME='Hayden',S3={level:'Club',titles:2,bestLeg:15,n180:23};
const PP={kev:{n:'Kev',f:"Kev 'The Kettle' Marsh",a:46,h:'h_kev',l:"Deano's little brother"},shazza:{n:'Shazza',f:"Shazza 'The Shark'",a:49,h:'h_shazza',l:'Checks out on 2 every time'},
  bigmal:{n:'Big Mal',f:"Big Mal 'The Hammer'",a:52,h:'h_bigmal',l:'Throws angry'},deano:{n:'Deano',f:'Deano Marsh',a:55,h:'h_deano',l:'Your rival'},
  tama:{n:'Tama',f:"Tama 'Te Kaha' Rewiri",a:64,h:'h_tama',l:'Club champ'},jonno:{n:'Jonno',f:'Jonno Bell',a:63,h:'h_jonno',l:'Rings the bell on a 180'},phil:{n:'Phil',f:"Phil 'The Post' Hona",a:66,h:'h_phil',l:'Never smiles'},pete:{n:'Pete',h:'h_pete'},anika:{n:'Anika',h:'h_anika'}};
const ST=BACK?{tier:'Pub',pts:0,next:75,bank:60,wk:1,tonight:{v:'pub',t:'League night',s:'Tonight · Kauri Arms',opp:['bigmal','shazza','kev'],fmt:'501 · best of 3 legs'},rival:null,titles:0,tod:null}
  :WEEK===7?{tier:'Club',pts:80,next:150,bank:185,wk:7,tonight:{v:'rsa',t:'Club night',s:'Tonight · Tūī Downs RSA',opp:['tama','jonno','phil'],fmt:'501 · best of 5 legs'},rival:'chip',titles:2,tod:'night'}
                :{tier:'Pub',pts:12,next:75,bank:60,wk:3,tonight:{v:'pub',t:'League night',s:'Tonight · Kauri Arms',opp:['bigmal','shazza','kev'],fmt:'501 · best of 3 legs'},rival:'pub',titles:1,tod:null};
if(ST.tod&&!/tod=/.test(location.search)){tod=ST.tod;applyTod()}
const G={bank:ST.bank,inside:null,near:null,dismissed:null,sel:ST.tonight.opp[0],stake:10,mk:0,home:WEEK===7?1:0,up:{},usel:'board',bets:[]};
/* the home ladder: Career owns tiers and prices (these are placeholders), Director the art for each tier */
const HOME=[{k:'shack',n:'The shack',p:0},{k:'flat',n:'The flat',p:250},{k:'villa',n:'The villa',p:1500},{k:'mansion',n:'The mansion',p:20000}];
const nextHome=()=>HOME[G.home+1];
const goalHtml=()=>{const n=nextHome();if(!n)return'';const pc=Math.min(100,Math.round(G.bank/n.p*100)),ok=G.bank>=n.p;return `<div class="goal${ok?' ready':''}"><i style="background-image:url(${im('home_'+n.k)})"></i><span>${ok?`You can buy ${n.n.toLowerCase()}`:`$${(n.p-G.bank).toLocaleString()} more to ${n.n.toLowerCase()}`}<div class="bar"><em style="width:${pc}%"></em></div></span>${ok?'<button class="gb" data-a="gohome">Go home</button>':''}</div>`};
const card=$('card'),sheet=$('sheet'),fade=$('fade'),dock=$('dock');
const im=k=>IMG[k]||'';
const VN={pub:'Kauri Arms',rsa:'Tūī Downs RSA',tab:'TAB',chip:'Golden Fry',flat:'Your flat',arena:'The Arena',dairy:'The dairy'};
const VART={pub:'pub',rsa:'v_club',tab:'v_tab',chip:'v_chip',flat:'v_flat',arena:'v_arena'};
function setHud(){$('#title'.slice(1))&&0;const ring=document.getElementById('hudRing');if(ring)ring.setAttribute('stroke-dashoffset',(100.5*(1-ST.pts/ST.next)).toFixed(1));
  const t=$('title');t.querySelector('.lv b').innerHTML=`${ST.pts}<em>PTS</em>`;t.querySelector('small').textContent=`${ST.tier} · Wk ${ST.wk}`;
  t.setAttribute('aria-label',`${ST.pts} of ${ST.next} points to the next level. ${ST.tier}, week ${ST.wk}`);$('chip').querySelector('b').textContent='$'+G.bank;
  $('gtB').textContent=ST.tonight.t;$('gtS').textContent=ST.tonight.s}
setHud();
function show(html,state){card.className='card v';card.innerHTML='<button class="x" data-a="close" aria-label="Close">×</button>'+html;sheet.classList.add('on');sheet.dataset.state=state;card.scrollTop=0;dock.classList.add('off')}
function hideSheet(){sheet.classList.remove('on');sheet.dataset.state='';dock.classList.remove('off')}
const art=(k,ch,g)=>`<div class="vart" style="background-image:url(${im(VART[k])})">${ch?`<span class="ch${g?' g':''}">${ch}</span>`:''}<span class="nm">${VN[k]}</span></div>`;
const act=(a,ic,b,s,cls)=>`<button class="act ${cls||''}" data-a="${a}"><span class="ai">${ICON[ic]}</span><span><b>${b}</b><br><small>${s}</small></span></button>`;
const isTonight=id=>ST.tonight.v===id;
/* one card per building: what you can do there, as icons + one line */
function doorCard(id){G.near=id;let h='';
  if(id==='pub')h=`${art('pub',isTonight('pub')?'Tonight 7pm':'Open')}<div class="vb">${BACK?`<div class="quote"><img alt="" src="${im('h_bigmal')}"><p>“Oi, ${ME}! Board’s free. Loser shouts the jug.”<small>Big Mal, at the door</small></p></div>`:''}<p class="vl">${isTonight('pub')?'League night is on. Locals at the board.':'Locals at the board. Money matches any night.'}</p><div class="acts">
    ${isTonight('pub')?(BACK?act('play','dart','Play Big Mal','He’s at the door · best of 3 legs','main')+act('pick','people','Pick someone else','Shazza, Kev'):act('pick','dart','Tonight’s match','Pick your opponent','main')):''}${BACK?'':act('locals','people','Challenge a local','Friendly, no points')+act('money','cash','Money match','Deano · $20 a leg')}</div></div>`;
  else if(id==='rsa')h=`${art('rsa',isTonight('rsa')?'Tonight 7pm':'Club',!isTonight('rsa'))}<div class="vb"><p class="vl">${ST.tier==='Pub'?'Club night is members only. You need Club level.':'Club night is on. Best of 5.'}</p><div class="acts">
    ${ST.tier==='Pub'?act('club','lock',`Club night`,`${ST.pts} of 75 pts`,'off'):act('pick','dart','Club night','Pick your opponent','main')}${act('honours','board','Honours board','Every club champion')}</div></div>`;
  else if(id==='tab')h=`${art('tab','Game money only',true)}<div class="vb"><p class="vl">Back your mates and the pros. Never needed to move up.</p>${G.bets.length?`<div class="lbl"><span>Your bets</span><span>settle after the result</span></div><div class="mine">${G.bets.map(x=>`<div><span>$${x.s} · ${x.t}</span><b>pays $${x.r}</b></div>`).join('')}</div>`:''}<div class="acts">${act('bets','ticket','Side bets','3 new this week')}${act('form','people','Form guide','Who’s hot')}</div></div>`;
  else if(id==='chip'){const r=ST.rival===id;h=`${art('chip',r?'Your rival’s here':'Locals',!r)}<div class="vb"><div class="quote"><img alt="" src="${im(r?'h_deano':'h_tama')}"><p>${r?'“Enjoy the Cup while it lasts. Friday I’m coming for you.”':'“Big Mal’s first dart is always low. Make him chase.”'}<small>${r?'Deano, your rival, in the queue':'Tama, in the queue'}</small></p></div>
    <div class="tip">${ICON['bulb']}<span>${r?'Deano misses D16 more than any other double. Leave him 32.':'Big Mal averages 46 throwing first, 55 when he chases.'}<small>${r?'From his last 40 legs on the Circuit':'From his last 30 legs at the Kauri Arms'}</small></span></div>
    <div class="acts">${act('feed','food','Grab a feed','$8 · just for fun')}${WEEK===7?act('sponsor','star','Sponsor offer','Anika’s waiting','new'):act('sponsor','star','Sponsor deal','Top the league first')}</div></div>`}
  else if(id==='flat'){const c=HOME[G.home],n=nextHome(),pc=n?Math.min(100,Math.round(G.bank/n.p*100)):100,ok=n&&G.bank>=n.p;
    h=`<div class="vart" style="height:170px;background-image:url(${im('home_'+(n||c).k)})"><span class="ch ${n?'gd':'g'}">${n?(ok?'Ready to move in':'Saving for'):'Your place'}</span><span class="nm">${(n||c).n}</span>${n?`<span class="cur"><i style="background-image:url(${im('home_'+c.k)})"></i>You now</span>`:''}</div><div class="vb">
    <div class="ladder">${HOME.map((t,i)=>`<span class="rung ${i===G.home?'now':i===G.home+1?'next':i>G.home?'later':''}"><i style="background-image:url(${im('home_'+t.k)})"></i>${t.k}<span class="p">${i===G.home?'Home':i<G.home?'Sold':'$'+(t.p>=1000?(t.p/1000)+'k':t.p)}</span></span>`).join('')}</div>
    ${n?(ok?`<div class="buy"><span>Your bank</span><b>$${G.bank.toLocaleString()}</b><span>${n.n}</span><b>− $${n.p.toLocaleString()}</b><span class="tl">Left after moving</span><b class="tl">$${(G.bank-n.p).toLocaleString()}</b></div>
      <div class="note">${ICON['info']}${G.bank-n.p<20?'Leaves less than a night’s entry ($20). Win one more first?':'Darts, trophies and upgrades come with you.'}</div>`
     :`<div class="save"><div class="row"><span>$${G.bank.toLocaleString()} <small>of $${n.p.toLocaleString()}</small></span><span style="color:#f2c14e">$${(n.p-G.bank).toLocaleString()} to go</span></div><div class="bar"><i style="width:${pc}%"></i></div></div>`):''}
    <div class="acts">${act('inside','home','Go inside','Board, cabinet, kit')}${act('hof','trophy','Hall of Fame','Every mate, every season')}</div>
    ${ok?`<div class="foot"><button class="btn2" data-a="buyhome">Move in · $${n.p.toLocaleString()}</button></div>`:''}</div>`}
  else if(id==='arena')h=`${art('arena','Locked',true)}<div class="vb"><p class="vl">The big nights. You’re at ${ST.tier} level. The road opens at the Regional Opens.</p>
    <div class="steps">${['Pub','Club','Opens','Arena'].map((t,i)=>`${i?`<i class="${['Pub','Club'].indexOf(ST.tier)>=i?'on':''}"></i>`:''}<span class="${t===ST.tier?'you':''}">${t}</span>`).join('')}</div><button class="gh" data-a="close">OK</button></div>`;
  else h=`<div class="vb" style="padding-top:18px"><p class="vl">The dairy. Pies, Lotto, cold Coke.</p><button class="gh" data-a="close">OK</button></div>`;
  show(h,'door:'+id)}
function pick(){const v=ST.tonight.v,o=ST.tonight.opp;show(`${art(v,'Tonight 7pm')}<div class="vb"><div class="lbl"><span>Pick your opponent</span><span>avg</span></div>
  <div class="heads">${o.map(k=>`<button class="hd${G.sel===k?' sel':''}" data-a="sel" data-k="${k}"><img alt="" src="${im(PP[k].h)}"><b>${PP[k].n}</b>${PP[k].a} avg${BACK&&k==='bigmal'?'<span class="sug">Waiting</span>':''}</button>`).join('')}</div>
  <div class="foot"><button class="btn2" data-a="play">Play ${PP[G.sel].n}<small>${ST.tonight.fmt}</small></button></div></div>`,'pick')}
function walkIn(kind){const o=PP[G.sel];hideSheet();dock.classList.add('off');G.inside='walk';
  const wi=$('walkin');wi.style.backgroundImage=`url(${im('pubwalk')})`;
  const sl=BACK&&G.sel==='bigmal'?`Back again, ${ME}? Season 4, same old Fridge.`:{bigmal:'Fresh meat. Hope you brought a cushion for the landing.',shazza:'I’ll be nice. For one leg.',kev:'Deano says go easy on you. I won’t.',deano:'Twenty bucks says you bottle it.',tama:'Welcome to the club, bro. Mind the step.',jonno:'Every 180 rings the bell. Hope you like bells.',phil:'…'}[G.sel]||'Good luck.';const meName=BACK?ME:'You',meSub=BACK?`Lv 1 · S3 ${S3.level}`:ST.tier;
  $('walkIn').innerHTML=`<div class="sledge">${sl}<small>${o.f||o.n}</small></div><div class="chalk"><div class="k"><span>${VN[ST.tonight.v]} · ${kind==='money'?'money match':kind==='friendly'?'friendly':ST.tonight.t}</span><span>Wk ${ST.wk}</span></div>
    <div class="vs"><div><img alt="" src="${im('h_me')}"><b>${meName}</b><small>${meSub}</small></div><span class="v">v</span><div><img alt="" src="${im(o.h)}"><b>${o.n}</b><small>${o.a} avg</small></div></div></div>
    <button class="btn2" data-a="oche">Step up to the oche<small>${kind==='money'?'501 · one leg · $20':kind==='friendly'?'501 · one leg · no points':ST.tonight.fmt}</small></button><button class="gh" data-a="walkback" style="border-color:#55575f">Back to the street</button>`;
  wi.classList.add('on')}
const UPG=[['board','Board setup','Cabinet board, spotlight, proper oche',80,'dart'],['cab','Trophy cabinet','Glass case, warm lights',120,'trophy'],['kit','Kit wall','Your darts, flights and shirts on show',60,'shirt']];
function homeInside(){const c=HOME[G.home];show(`<div class="vb" style="padding-top:16px"><div class="lbl"><span>Inside · ${c.n}</span><span></span></div>
  <div class="shelf2">${['t_kauri_league','t_kauri_cup','t_rsa_shield','t_waitakere_open','t_dpnz','t_sid_waddell'].map((t,i)=>`<img alt="" class="${i<ST.titles?'':'lk'}" src="${im(t)}">`).join('')}</div>
  <div class="lbl"><span>Do the place up</span><span>Bank $${G.bank}</span></div>
  ${(()=>{const u=UPG.find(x=>x[0]===G.usel)||UPG[0],own=G.up[u[0]];return `<div class="room" style="background-image:url(${im('upg_'+u[0])})"><span class="tg ${own?'ok':''}">${own?'✓ Yours':'Preview'}</span></div>
  <div class="ups">${UPG.map(([k,n,s,pr])=>`<button class="up${k===u[0]?' sel':''}" data-a="usel" data-k="${k}"><i style="background-image:url(${im('upg_'+k)})"></i><b>${{board:'Board',cab:'Cabinet',kit:'Kit wall'}[k]}</b><small class="${G.up[k]?'ok':''}">${G.up[k]?'✓ Yours':'$'+pr}</small></button>`).join('')}</div>
  <div class="note">${ICON['info']}Looks only. Your darts play the same. Moves house with you.</div>
  <div class="foot">${own?'':`<button class="btn2" data-a="upg" data-k="${u[0]}" ${G.bank<u[3]?'disabled style="background:#2a2c33;color:#a9a7a2"':''}>${G.bank<u[3]?`$${u[3]-G.bank} more for the ${u[1].toLowerCase()}`:`Fit the ${u[1].toLowerCase()} · $${u[3]}`}<small>${u[2]}</small></button>`}<button class="gh" data-a="back">Back outside</button></div>`})()}</div>`,'home')}
const MK=[['h_kev','Kev to beat Shazza','Tonight · Kauri Arms','5/2',2.5],['h_bigmal','Big Mal to hit a 180','Tonight · any leg','3/1',3],['h_tama','Tama to win club night','Thursday · RSA','6/4',1.5]];
function bets(){const M=MK;show(`${art('tab','Game money only',true)}<div class="vb"><div class="lbl"><span>Side bets</span><span>odds</span></div>
  ${M.map((m,i)=>`<button class="mk${G.mk===i?' sel':''}" data-a="mk" data-i="${i}"><img alt="" src="${im(m[0])}"><span><b>${m[1]}</b><small>${m[2]}</small></span><span class="od">${m[3]}</span></button>`).join('')}
  <div class="lbl"><span>Stake</span><span>Bank $${G.bank}</span></div><div class="stakes">${[5,10,20].map(s=>`<button class="${G.stake===s?'on':''}" data-a="stake" data-s="${s}">$${s}</button>`).join('')}</div>
  <div class="foot"><button class="btn2" data-a="bet">Place $${G.stake} bet<small>Pays $${(G.stake*(1+M[G.mk][4])).toFixed(0)} if it lands · game money only</small></button></div></div>`,'bets')}
function honours(){show(`${art('rsa','Club',true)}<div class="vb"><div class="honb"><h4>Tūī Downs RSA · Club champions</h4>
  <div><span>2023</span><span>T. Rewiri</span></div><div><span>2024</span><span>T. Rewiri</span></div><div><span>2025</span><span>P. Hona</span></div><div class="me"><span>2026</span><span>${ST.tier==='Pub'?'· · ·':'Your name goes here'}</span></div></div>
  <button class="gh" data-a="back">Back</button></div>`,'honours')}
function circuit(){show(`<div class="vb" style="padding-top:18px"><div class="lbl"><span>This week</span><span>Week ${ST.wk}</span></div>
  ${(WEEK===7?[['Tonight','Club night','v_club',1,0],['Thu','Kauri Cup defence','pub',0,0],['Sat','Waitākere Open','v_arena',0,1]]:[['Tonight','League night','pub',1,0],['Thu','Kauri Cup','pub',0,0],['Fri','Club night','v_club',0,1]]).map(([d,t,a,on,lk])=>
   `<div class="ev"><span class="th" style="background-image:url(${im(a)})"></span><span><small>${d}</small><b>${t}</b></span>${on?'<button class="st p" data-a="pick">Play</button>':lk?'<span class="st l">Locked</span>':'<button class="st" data-a="book">Book</button>'}</div>`).join('')}
  <button class="gh" data-a="full">Open the full Circuit</button>
  ${goalHtml()}<div class="proto">Prototype:<button data-a="prize">+$200</button><button class="${WEEK===3?'on':''}" data-a="wk3">Week 3</button><button class="${WEEK===7?'on':''}" data-a="wk7">Week 7 · after a Cup win</button></div></div>`,'circuit')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='close'){if(G.inside&&G.inside!=='walk'){leave()}else{G.dismissed=G.near;hideSheet()}}
  else if(a==='tonight'){const p=PLACES[ST.tonight.v];if(Math.hypot(player.position.x-p.trig.x,player.position.z-p.trig.z)>2){player.position.set(p.trig.x,0,p.trig.z);camPos.set(p.trig.x+camOff.x,camOff.y,p.trig.z+camOff.z);path=[]}G.near=ST.tonight.v;G.dismissed=ST.tonight.v;pick()}
  else if(a==='pick'){G.dismissed=G.near;pick()}
  else if(a==='sel'){G.sel=b.dataset.k;pick()}
  else if(a==='play')walkIn('tonight');
  else if(a==='locals'){G.sel='kev';walkIn('friendly')}
  else if(a==='money'){G.sel='deano';walkIn('money')}
  else if(a==='club')toast(`Club level at 75 pts. You have ${ST.pts}.`);
  else if(a==='honours')honours();
  else if(a==='back')doorCard(G.near);
  else if(a==='bets'||a==='form')bets();
  else if(a==='mk'){G.mk=+b.dataset.i;bets()}
  else if(a==='stake'){G.stake=+b.dataset.s;bets()}
  else if(a==='bet'){const m=MK[G.mk];G.bank-=G.stake;G.bets.push({s:G.stake,t:m[1],r:Math.round(G.stake*(1+m[4]))});setHud();toast(`$${G.stake} on ${m[1]}`);doorCard('tab')}
  else if(a==='feed'){G.bank-=8;setHud();toast(ST.rival==='chip'?'Deano nicks a chip. “Cheers, champ.”':'Scoops and a lemonade. Tama shouts the sauce.')}
  else if(a==='sponsor')toast(WEEK===7?'Anika: “Cup winner, eh? Let’s talk shirts.”':'Anika: “Top the league after night 8 and we’ll talk.”');
  else if(a==='usel'){G.usel=b.dataset.k;homeInside()}
  else if(a==='gohome'){$('go').classList.remove('on');G.inside=null;const p=PLACES.flat;player.position.set(p.trig.x,0,p.trig.z);camPos.set(p.trig.x+camOff.x,camOff.y,p.trig.z+camOff.z);path=[];G.dismissed=null;doorCard('flat')}
  else if(a==='hof')toast(BACK?'Your Season 3 plaque is on the wall':'Opens the Hall of Fame');
  else if(a==='inside')homeInside();
  else if(a==='upg'){const u=UPG.find(x=>x[0]===b.dataset.k);if(G.bank>=u[3]){G.bank-=u[3];G.up[u[0]]=1;setHud();toast(u[1]+' done');homeInside()}}
  else if(a==='buyhome'){const n=nextHome();if(n&&G.bank>=n.p){G.bank-=n.p;G.home++;setHud();buildHome();refreshBcn();hideSheet();const o=HOME[G.home-1];$('miPic').style.backgroundImage=`url(${im('home_'+n.k)})`;$('miOld').style.backgroundImage=`url(${im('home_'+o.k)})`;$('miMe').style.backgroundImage=`url(${im('h_me')})`;$('miB').textContent=n.n;$('movein').classList.remove('on');void $('movein').offsetWidth;$('movein').classList.add('on')}}
  else if(a==='movedin'){$('movein').classList.remove('on');homeInside()}
  else if(a==='prize'){G.bank+=200;setHud();refreshBcn();toast('+$200 prize');circuit()}
  else if(a==='kit')toast('Opens your Locker');
  else if(a==='circuit')circuit();
  else if(a==='intotown'){$('back').classList.add('off');G.inside=null;window.TOWN_BACK_MS=Math.round(performance.now()-T0)}
  else if(a==='full')toast('Opens the full Circuit screen');
  else if(a==='book')toast('Booked');
  else if(a==='wk3'||a==='wk7'){location.search=(a==='wk7'?'?week=7':'?week=3')}
  else if(a==='skip'){if(path.length){const e=path[path.length-1];player.position.set(e.x,0,e.z);camPos.set(e.x+camOff.x,camOff.y,e.z+camOff.z);path=[]}}
  else if(a==='oche'){window.TOWN_FIRST_MATCH_MS=window.TOWN_FIRST_MATCH_MS||Math.round(performance.now()-T0);G.bank+=40;setHud();refreshBcn();$('goSmall').textContent='Prize +$40';$('goGoal').innerHTML=goalHtml();$('walkin').classList.remove('on');$('go').classList.add('on')}
  else if(a==='walkback'||a==='restart'){$('walkin').classList.remove('on');$('go').classList.remove('on');G.inside=null;G.dismissed=G.near;hideSheet()}});
function leave(){G.inside=null;fade.classList.remove('on');G.dismissed=G.near;hideSheet()}
let toastT=0;function toast(t){const el=$('toast');el.firstChild.textContent=t;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),2400)}
let hintOn=WEEK===3;function hideHint(){}
if(!hintOn)$('hint').style.opacity=0;else $('hint').innerHTML=BACK?`<img class="hh" alt="" src="${im('h_bigmal')}"><b>Big Mal’s waiting</b>${ST.tonight.t}<span class="tm">7pm</span><small>Kauri Arms · tap to walk</small><i></i>`:`<b>Start here</b>${ST.tonight.t}<span class="tm">7pm</span><small>Kauri Arms · tap to walk</small><i></i>`;
if(BACK){const bk=document.createElement('div');bk.id='back';bk.style.backgroundImage=`url(${im('v_arena')})`;
  bk.innerHTML=`<div class="in"><span class="k">Season 4</span><span class="big">Legends</span><p class="ld">Welcome back, ${ME}.</p>
    <div class="plq"><img alt="" src="${im('h_me')}"><span><small>Hall of Fame · Season 3</small><b>${ME} · ${S3.level} level</b><span>${S3.titles} titles · best leg ${S3.bestLeg} · ${S3.n180} × 180</span></span></div>
    <button class="btn2" data-a="intotown">Into Tūī Downs<small>Same look, same darts. Everyone starts at the pub.</small></button></div>`;
  document.body.appendChild(bk);G.inside='back';
}
$('title').addEventListener('click',()=>toast(`${ST.pts} of ${ST.next} pts to ${ST.tier==='Pub'?'Club':'the Opens'}`));
$('hint').addEventListener('click',e=>{e.stopPropagation();const p=PLACES[ST.tonight.v];setGoal([...(p.via||[]),p.trig],ST.tonight.v)});
/* the house on the street changes with each tier (prototype geometry; Director's tier art replaces it) */
let homeGrp=null;function buildHome(){if(homeGrp)scene.remove(homeGrp);homeGrp=new T.Group();const f=PLACES.flat,fx=5.9,z=-17;const box=(w,h,d,c,x,y,zz,ry=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,zz);m.rotation.y=ry;homeGrp.add(m);return m};
  const t=HOME[G.home].k;
  if(t==='shack'){box(.08,1.5,.12,0x6b4a2a,fx-.05,1.6,z+1.2,0).rotation.x=.5;box(.08,1.5,.12,0x6b4a2a,fx-.05,1.6,z+2.4,0).rotation.x=-.5;box(.1,.18,3,0x7a5230,fx-.08,1.9,z+1.8);box(.1,.18,3,0x7a5230,fx-.08,1.3,z+1.8);box(.5,.8,.5,0x55606a,fx-1.2,.4,z-2.6,.4);
    const rust=box(7.2,.12,7,0x8a4b2a,fx+3.3,3.05,z,0);rust.material.transparent=true;rust.material.opacity=.0}
  if(t==='villa'||t==='mansion'){box(4.2,2.2,4.6,t==='mansion'?0xeaeef2:0xf4f0e6,fx+2.6,4.1,z+.2);const r=box(4.6,.3,5.0,t==='mansion'?0x2c3440:0xa5352f,fx+2.6,5.35,z+.2);
    box(.2,1.4,1.6,0xffd28a,fx+.48,4.0,z+.4);box(.15,.9,6.8,0xffffff,fx-.6,.45,z);}
  if(t==='mansion'){box(3,.1,4,0x45c4e8,fx-2.2,.08,z+5).material.emissive=new T.Color(0x1a6a80)}
  scene.add(homeGrp)}
buildHome();
/* beacons: an icon over every building, red + pulsing on tonight's venue, your rival's face where they're hanging out */
const BC=[['pub',5.4],['rsa',5.2],['tab',4.8],['chip',4.7],['flat',3.8],['arena',2.6]];
const SHORT={pub:'Kauri Arms',rsa:'RSA',tab:'TAB',chip:'Golden Fry',flat:'Home',arena:'Arena'};
function bcnHtml(id){if(isTonight(id))return `<button class="bcn hot" data-b="${id}" aria-label="${ST.tonight.t} tonight at ${VN[id]}"><span class="pill"><span class="ic">${ICON['dart']}</span><span><b>${ST.tonight.t}</b><small>Tonight · 7pm</small></span></span></button>`;
  if(ST.rival===id)return `<button class="bcn riv" data-b="${id}" aria-label="${VN[id]}: your rival is here"><span class="o"><img alt="" src="${im('h_deano')}"></span><span class="t">Deano</span></button>`;
  if(id==='flat'){const n=nextHome(),ok=n&&G.bank>=n.p;return `<button class="bcn ${ok?'new':'home'}" data-b="flat" aria-label="Your place"><span class="o">${ICON['home']}</span><span class="t">${ok?'Move in':HOME[G.home].k}</span></button>`}
  if(id==='tab'&&WEEK===3)return `<button class="bcn new" data-b="tab" aria-label="TAB: new bets"><span class="o">${ICON['ticket']}</span><span class="t">New bets</span></button>`;
  const lk=id==='arena'||(id==='rsa'&&ST.tier==='Pub'),ic={pub:'people',rsa:'board',tab:'ticket',chip:'food'}[id]||'lock';
  return `<button class="bcn ${lk?'lock':''}" data-b="${id}" aria-label="${VN[id]}${lk?' (locked)':''}"><span class="o">${ICON[lk?'lock':ic]}</span><span class="t">${SHORT[id]}</span></button>`}
function refreshBcn(){$('bcns').innerHTML=BC.map(([id])=>bcnHtml(id)).join('');bcnEls.length=0;bcnEls.push(...document.querySelectorAll('.bcn'))}
$('bcns').innerHTML=BC.map(([id])=>bcnHtml(id)).join('');
$('bcns').addEventListener('click',e=>{const t=e.target.closest('[data-b]');if(!t||G.inside)return;const id=t.dataset.b,p=PLACES[id];G.dismissed=null;setGoal([...(p.via||[]),p.trig],id)});
const bcnEls=[...document.querySelectorAll('.bcn')],_bv=new V3(),_bq=[];
/* declutter: place markers by priority (tonight, rival, new, home, venue, locked); a marker that would overlap
   a higher one, the HUD or the champion banner slides up or sideways once, and if there's still no room it hides */
const _sa={l:16,r:16};try{const cs=getComputedStyle(document.documentElement);_sa.l=Math.max(16,parseFloat(cs.getPropertyValue('--sal'))||0);_sa.r=Math.max(16,parseFloat(cs.getPropertyValue('--sar'))||0)}catch(e){}
function declutter(){const taken=[],ov=(a,b)=>a[0]<b[2]+4&&a[2]>b[0]-4&&a[1]<b[3]+4&&a[3]>b[1]-4;
  const bn=window.TOWN_BN;if(bn){const pts=[[-2.3,.36],[2.3,.36],[-2.3,-.36],[2.3,-.36]].map(([x,y])=>_bv.set(bn.position.x+x,bn.position.y+y,bn.position.z).project(cam)&&[(_bv.x*.5+.5)*innerWidth,(-_bv.y*.5+.5)*innerHeight]);
    if(_bv.z<1)taken.push([Math.min(...pts.map(q=>q[0])),Math.min(...pts.map(q=>q[1])),Math.max(...pts.map(q=>q[0])),Math.max(...pts.map(q=>q[1]))])}
  for(const id of ['title','chip','tod']){const e=document.getElementById(id);if(e){const r=e.getBoundingClientRect();taken.push([r.left,r.top,r.right,r.bottom])}}
  _bq.sort((a,b)=>a.pr-b.pr);
    for(const q of _bq){const w=q.el.offsetWidth,h=q.el.offsetHeight-(parseFloat(q.el.style.getPropertyValue('--st'))||10)+10;let ok=null;
    for(const [dx,dy] of [[0,0],[-(w*.6+6),0],[w*.6+6,0],[0,-(h+6)],[-(w*.6+6),-(h+6)],[w*.6+6,-(h+6)],[0,-(2*h+12)]]){const x=q.sx+dx,y=q.sy+dy,r=[x-w/2,y-h,x+w/2,y];
      if(r[0]<_sa.l||r[2]>innerWidth-_sa.r||r[1]<12)continue;if(!taken.some(t=>ov(r,t))){ok=[x,y,r];break}}
    if(ok){taken.push(ok[2]);q.el.classList.remove('far');q.el.style.setProperty('--st',Math.max(10,10+q.sy-ok[1])+'px');q.el.style.transform=`translate(${ok[0]}px,${ok[1]}px) translate(-50%,-100%)`}else q.el.classList.add('far')}
  _bq.length=0}
/* tonight's venue: a pulsing ring on the pavement and locals waiting at the door */
const ring=new T.Mesh(new T.RingGeometry(.7,1.0,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xe1262d,transparent:true,opacity:.8,depthWrite:false}));
{const p=PLACES[ST.tonight.v];ring.position.set(p.trig.x,.06,p.trig.z)}scene.add(ring);
'''
JS = JS.replace('__ASSETS__', json.dumps(A)).replace('__ICONS__', json.dumps(ICON))
h = h[:i] + JS + h[j:]

# standing locals outside tonight's venue + a title banner across the street in week 7
R("NPCS[0].g.position.set(-3.4,0,-4);NPCS[1].g.position.set(3.4,0,-2.6);",
  "NPCS[0].g.position.set(-3.4,0,-4);NPCS[1].g.position.set(3.4,0,-2.6);\n"
  "{const w7=/week=7/.test(location.search),z=w7?-15.3:4.7,x=-3.2;const bk=/back=1/.test(location.search)&&!w7;for(const [c,dx,dz,ry] of [[0x7a1f2b,0,0,2.4],[0x1f6b3a,.9,.5,-2.2]]){const mal=bk&&dx===0,g=mal?figure(0x5a1a22,0xa8754e,0x161210,0x1b1b22):figure(c,0xe0a77e,0x2a1d16,0x22222a);if(mal){g.scale.set(1.22,1.12,1.22);window.TOWN_MAL=g}g.position.set(x+dx+(mal?.15:0),0,z+dz+(mal?.9:0));g.rotation.y=mal?2.9:ry;NPCS.push({g,stand:true,name:mal?'bigmal':'local'})}}")
R("NPCS.forEach((n,i)=>{let mv=false;", "NPCS.forEach((n,i)=>{if(n.stand){animateFig(n.g,i+1,dt,false);return}let mv=false;")
R("const FIGS=[player,...NPCS.map(n=>n.g)];",
  "const FIGS=[player,...NPCS.map(n=>n.g)];\n"
  "if(/week=7/.test(location.search)){const c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d');x.fillStyle='#c8202a';x.fillRect(0,0,1024,160);x.fillStyle='#f2c14e';x.fillRect(0,0,1024,10);x.fillRect(0,150,1024,10);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='italic 900 84px \"Barlow Condensed\",Impact,sans-serif';x.fillText('CUP CHAMPION · LEEMO',512,84);"
  "const bn=new T.Mesh(new T.PlaneGeometry(4.6,.72),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));bn.position.set(0,5.3,-3.5);scene.add(bn);window.TOWN_BN=bn;for(const s of[-1,1]){const pole=new T.Mesh(new T.CylinderGeometry(.06,.06,5.7,8),new T.MeshLambertMaterial({color:0x8b8d93}));pole.position.set(s*2.35,2.85,-3.5);scene.add(pole)}}")

# quicker walking, arrival opens the venue (the old door card already did; now it is the venue sheet)
R("const blk=stepToward(player,p.x,p.z,4.6,dt);", "const blk=stepToward(player,p.x,p.z,7.5,dt);")
# per frame: beacons, ring pulse, skip chip
R("  R.render(scene,cam);", """  if(window.TOWN_MAL&&$('malsay')){const ms=$('malsay');_bv.set(TOWN_MAL.position.x,3.1,TOWN_MAL.position.z).project(cam);const ok=hintOn&&_bv.z<1&&!G.inside&&!sheet.classList.contains('on');ms.style.opacity=ok?1:0;
    if(ok){const w=ms.offsetWidth,sx=Math.max(_sa.l+w/2,Math.min(innerWidth-_sa.r-w/2,(_bv.x*.5+.5)*innerWidth));ms.style.transform=`translate(${sx}px,${(-_bv.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`}}
  {const walking=path.length>0&&goal;$('skip').classList.toggle('on',!!walking&&Math.hypot(path[path.length-1].x-player.position.x,path[path.length-1].z-player.position.z)>4);
   ring.material.opacity=.45+.35*Math.sin(tAll*3.2);ring.scale.setScalar(1+.08*Math.sin(tAll*3.2));
   BC.forEach(([id,y],k)=>{const p=PLACES[id],el=bcnEls[k];if(!p||!el)return;_bv.set(p.trig.x*(id==='flat'||id==='arena'?1:1.2),y,p.trig.z-(id==='arena'?1:0)).project(cam);
     const sx=(_bv.x*.5+.5)*innerWidth,sy=(-_bv.y*.5+.5)*innerHeight,vis=_bv.z<1&&sy>120&&sy<innerHeight-120&&sx>18&&sx<innerWidth-18&&!G.inside&&!sheet.classList.contains('on')&&!(hintOn&&id===ST.tonight.v);
     if(!vis)el.classList.add('far');el.classList.toggle('lab',Math.hypot(player.position.x-p.trig.x,player.position.z-p.trig.z)<9);if(vis)_bq.push({el,sx,sy,pr:el.classList.contains('hot')?0:el.classList.contains('riv')?1:el.classList.contains('new')?2:el.classList.contains('home')?3:el.classList.contains('lock')?5:4})});
   declutter()}
  R.render(scene,cam);""", 1)
# the door card opens on arrival only when no sheet is already up (sub-sheets were being replaced by the door card)
R("G.dismissed!==nearId&&sheet.dataset.state!=='door:'+nearId)doorCard(nearId);","G.dismissed!==nearId&&!sheet.classList.contains('on'))doorCard(nearId);")
# chatter bubbles: clamp inside the gutter (16px or the safe area), tail still points at the speaker, hidden under sheets / off-screen speakers
R("if(bubLeft<0||tmpV.z>1||G.inside){bub.classList.remove('on');if(bubLeft<-.4)bubNPC=null}\n    else bub.style.transform=`translate(${(tmpV.x*.5+.5)*innerWidth}px,${(-tmpV.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`}",
  "const bsx=(tmpV.x*.5+.5)*innerWidth,bsy=(-tmpV.y*.5+.5)*innerHeight;\n    if(bubLeft<0||tmpV.z>1||G.inside||sheet.classList.contains('on')||bsx<8||bsx>innerWidth-8||bsy<130){bub.classList.remove('on');if(bubLeft<-.4)bubNPC=null}\n    else{const bw=bub.offsetWidth,cx=Math.max(_sa.l+bw/2,Math.min(innerWidth-_sa.r-bw/2,bsx)),tx=Math.max(-(bw/2-14),Math.min(bw/2-14,bsx-cx)),bh=bub.offsetHeight,hr=hintOn?$('hint').getBoundingClientRect():null;if(hr&&cx-bw/2<hr.right+6&&cx+bw/2>hr.left-6&&bsy-bh<hr.bottom+18&&bsy>hr.top-6){bub.classList.remove('on')}else{bub.classList.add('on');bub.style.setProperty('--tx',tx+'px');bub.style.transform=`translate(${cx}px,${bsy}px) translate(-50%,-100%)`}}}")













# ---------------------------------------------------------------------------------------------------------------
# WALKING (Hayden 29 Nov: "I would get stuck behind cars, it should auto walk around them")
#  1. every tap path-finds (A* on a 0.25 m grid over the same solids blocked() uses: buildings, parked cars, posts,
#     signs, trees, fences) and walks a smoothed path; doors path to their trigger spot
#  2. moving traffic (TRAFFIC) brakes for the player on the road or the crossing; the player only ever waits a moment
#  3. a tap on something solid walks to the nearest reachable free spot
#  4. never stand still pushing: no progress for 0.5 s -> re-path from here (3 tries), then glide past for 0.6 s
R("function blocked(x,z){if(x<-15", "function blocked(x,z){return blockedS(x,z)||(typeof TRAFFIC!=='undefined'&&!!trafficHit(x,z))}\nfunction blockedS(x,z){if(x<-15")
R("let path=[],goal=null,stuck=0,best=1e9;", r"""let path=[],goal=null,stuck=0,best=1e9;
/* ---- nav grid + A* (Experience, walking fix) ---- */
const NAV={c:.25,x0:-15,z0:ZMIN,nx:0,nz:0,g:null};
function navBuild(){NAV.nx=Math.ceil(30/NAV.c)+1;NAV.nz=Math.ceil((13-ZMIN)/NAV.c)+1;NAV.g=new Uint8Array(NAV.nx*NAV.nz);
  for(let j=0;j<NAV.nz;j++)for(let i=0;i<NAV.nx;i++)NAV.g[j*NAV.nx+i]=blockedS(NAV.x0+i*NAV.c,NAV.z0+j*NAV.c)?1:0}
const nIx=x=>Math.max(0,Math.min(NAV.nx-1,Math.round((x-NAV.x0)/NAV.c))),nIz=z=>Math.max(0,Math.min(NAV.nz-1,Math.round((z-NAV.z0)/NAV.c)));
const nFree=(i,j)=>i>=0&&j>=0&&i<NAV.nx&&j<NAV.nz&&!NAV.g[j*NAV.nx+i];
function nNearest(i,j){if(nFree(i,j))return[i,j];for(let r=1;r<80;r++)for(let a=-r;a<=r;a++)for(const [di,dj] of[[a,-r],[a,r],[-r,a],[r,a]])if(nFree(i+di,j+dj))return[i+di,j+dj];return[i,j]}
function nLos(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.1));for(let k=0;k<=n;k++){const t=k/n;if(blocked(ax+(bx-ax)*t,az+(bz-az)*t))return false}return true}
function findPath(sx,sz,tx,tz){if(!NAV.g)navBuild();const stamped=[];if(typeof TRAFFIC!=='undefined')for(const c of TRAFFIC)for(let z=c.z-2.5;z<=c.z+2.5;z+=NAV.c)for(let x=c.x-1.3;x<=c.x+1.3;x+=NAV.c){const k=nIz(z)*NAV.nx+nIx(x);if(!NAV.g[k]){NAV.g[k]=2;stamped.push(k)}}
  try{return findPath0(sx,sz,tx,tz)}finally{for(const k of stamped)NAV.g[k]=0}}
function findPath0(sx,sz,tx,tz){const W=NAV.nx,ss=nNearest(nIx(sx),nIz(sz)),tt=nNearest(nIx(tx),nIz(tz)),si=ss[0],sj=ss[1],ti=tt[0],tj=tt[1],S=sj*W+si,TG=tj*W+ti;
  const N=W*NAV.nz,gS=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),H=[];
  const h=k=>{const i=k%W,j=(k/W)|0,dx=Math.abs(i-ti),dz=Math.abs(j-tj);return Math.max(dx,dz)+.414*Math.min(dx,dz)};
  const push=(f,k)=>{H.push([f,k]);let c=H.length-1;while(c){const q=(c-1)>>1;if(H[q][0]<=H[c][0])break;const t=H[q];H[q]=H[c];H[c]=t;c=q}};
  const pop=()=>{const top=H[0],l=H.pop();if(H.length){H[0]=l;let c=0;for(;;){const a=2*c+1,b=a+1;let m=c;if(a<H.length&&H[a][0]<H[m][0])m=a;if(b<H.length&&H[b][0]<H[m][0])m=b;if(m===c)break;const t=H[m];H[m]=H[c];H[c]=t;c=m}}return top};
  gS[S]=0;push(h(S),S);const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];let found=S===TG;
  while(H.length&&!found){const k=pop()[1];if(done[k])continue;done[k]=1;if(k===TG){found=true;break}const i=k%W,j=(k/W)|0;
    for(const d of D){const a=i+d[0],b=j+d[1];if(!nFree(a,b))continue;if(d[0]&&d[1]&&(!nFree(i+d[0],j)||!nFree(i,j+d[1])))continue;const n=b*W+a,rx=NAV.x0+a*NAV.c,rz=NAV.z0+b*NAV.c,g2=gS[k]+d[2]*(Math.abs(rx)<3.1&&Math.abs(rz-9)>1.4?2.2:1);   /* footpaths and the zebra (z 9) are cheaper than walking down the road */if(g2<gS[n]){gS[n]=g2;from[n]=k;push(g2+h(n),n)}}}
  // unreachable target (behind a building, in a fenced yard): walk to the reachable spot closest to it
  let END=TG;if(!found){let bh=1e9;for(let k=0;k<N;k++)if(done[k]){const v=h(k);if(v<bh){bh=v;END=k}}if(END===S)return[];}
  const raw=[];for(let k=END;k!==-1&&k!==S;k=from[k])raw.push([NAV.x0+(k%W)*NAV.c,NAV.z0+((k/W)|0)*NAV.c]);raw.reverse();
  const out=[];let ax=sx,az=sz,i=0;while(i<raw.length){let j=raw.length-1;while(j>i&&!nLos(ax,az,raw[j][0],raw[j][1]))j--;out.push(new V3(raw[j][0],0,raw[j][1]));ax=raw[j][0];az=raw[j][1];i=j+1}
  if(found&&!blocked(tx,tz)){if(nLos(ax,az,tx,tz)){if(out.length)out[out.length-1].set(tx,0,tz);else out.push(new V3(tx,0,tz))}else if(Math.hypot(tx-ax,tz-az)<.8)out.push(new V3(tx,0,tz))}   /* the last few cm off the grid: local steering does it */
  return out}
let navEnd=null,navGoalPts=null,unstuck=0,glide=0,finTry=0;
function planFrom(pts){let x=player.position.x,z=player.position.z,out=[];for(const p of pts){const seg=findPath(x,z,p.x,p.z);if(!seg)continue;out=out.concat(seg);if(seg.length){x=seg[seg.length-1].x;z=seg[seg.length-1].z}}return out}""")
R("function setGoal(pts,id){path=pts.map(p=>p.clone());goal=id||null;stuck=0;best=1e9;",
  "function setGoal(pts,id){navGoalPts=pts.map(p=>p.clone());path=planFrom(navGoalPts);navEnd=(navGoalPts.length&&!blockedS(navGoalPts[navGoalPts.length-1].x,navGoalPts[navGoalPts.length-1].z)?navGoalPts[navGoalPts.length-1].clone():path.length?path[path.length-1].clone():player.position.clone());finTry=0;goal=id||null;stuck=0;best=1e9;unstuck=0;glide=0;")
R("""  if(path.length){const p=path[0];const blk=stepToward(player,p.x,p.z,7.5,dt);const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);
    if(d<.08){""","""  if(path.length){const p=path[0];const dd=Math.max(.001,Math.hypot(p.x-player.position.x,p.z-player.position.z));let blk=false;
    const carIn=null;   /* the player never waits on a car: cars yield (trafficTick) */
    if(carIn){blk=true}else if(glide>0){glide-=dt;const st=Math.min(dd,7.5*dt);player.position.x+=(p.x-player.position.x)/dd*st;player.position.z+=(p.z-player.position.z)/dd*st;player.userData.yaw=Math.atan2(p.x-player.position.x,p.z-player.position.z)}
    else blk=stepToward(player,p.x,p.z,7.5,dt);const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);
    if(d<.08){""")
R("""    if(d<best-.05){best=d;stuck=0}else{stuck+=dt;if(blk||stuck>.8){path=[];moving=false;best=1e9}}}""",
  """    if(d<best-.05){best=d;stuck=0}else if(!carIn){stuck+=dt;
      if(stuck>.5&&unstuck<3){unstuck++;stuck=0;best=1e9;const np=planFrom([navEnd]);if(np.length)path=np}
      else if(stuck>.5){glide=.6;stuck=0;best=1e9;unstuck=0}}
    if(carIn)moving=false}""")
R("    if(d<.08){path.shift();best=1e9;", "    if(d<.08){path.shift();best=1e9;if(!path.length&&navEnd&&finTry<6&&Math.hypot(navEnd.x-player.position.x,navEnd.z-player.position.z)>.25){finTry++;const np=planFrom([navEnd]);if(np.length){path=np}}")
R("const FIGS=[player,...NPCS.map(n=>n.g)];", r"""const FIGS=[player,...NPCS.map(n=>n.g)];
/* ---- moving traffic (Experience): small cars on the centre line that stop for you ---- */
const TRAFFIC=[];
function mkCar(c){const g=new T.Group(),add=(geo,col,x,y,z,basic)=>{const m=new T.Mesh(geo,basic?new T.MeshBasicMaterial({color:col,transparent:true}):new T.MeshPhongMaterial({color:col,shininess:30,specular:0x222222,transparent:true}));m.position.set(x,y,z);g.add(m);return m};
  /* same shapes as the parked cars (rbox/cyl), a compact so it fits the centre line between them */
  add(rbox(1.75,.72,4.0,.3),c,0,.78,0);add(rbox(1.62,.66,2.2,.3),c,0,1.36,-.15);add(rbox(1.66,.48,2.0,.18),0x2a3440,0,1.42,-.15);
  for(const a of[-1,1])for(const b of[-1.25,1.25])add(cyl(.38,.38,.3,12).rotateZ(Math.PI/2),0x1c1d21,a*.82,.38,b);
  for(const a of[-.55,.55]){add(new T.PlaneGeometry(.35,.16),0xfff2c8,a,.9,2.01,true);add(new T.PlaneGeometry(.3,.14).rotateY(Math.PI),0xd0202a,a,.9,-2.01,true)}
  g.scale.set(.64,.92,.82);scene.add(g);return g}
function trafficSpawn(n){for(let k=0;k<n;k++){const dir=k%2?1:-1;const g=mkCar([0xc8202a,0xe9e4d8,0x2f6f9a][k%3]);const c={g,x:0,z:dir>0?-18:10-k*6,dir,v:3.6,vmax:3.6,stopFor:0};g.position.set(c.x,0,c.z);g.rotation.y=dir>0?0:Math.PI;TRAFFIC.push(c)}}
function trafficHit(x,z){for(const c of TRAFFIC)if(Math.abs(x-c.x)<.95&&Math.abs(z-c.z)<2.1)return c;return null}
function trafficTick(dt){const px=player.position.x,pz=player.position.z;let crossing=false,sx=Math.sign(px);for(const q of path){if(Math.abs(q.x)<3.2||Math.sign(q.x)!==sx){crossing=true;break}}
  for(const c of TRAFFIC){const ahead=(pz-c.z)*c.dir;
    // you're on the road (or stepping onto it) in front of this car: it brakes to stop 2.6 m short and waits until you're clear
    const onRoad=Math.abs(px)<3.2||(crossing&&Math.abs(px)<6.5);
    const inLane=Math.abs(px-c.x)<(path.length?1.05:.9)||crossing;   /* someone standing beside the lane doesn't hold the traffic up */const inFront=ahead>-2.6&&ahead<13&&onRoad&&inLane;let want=c.vmax;
    if(inFront){const room=ahead-3;want=room<=0?0:Math.min(c.vmax,room*1.2);c.stopFor=.6}else if(c.stopFor>0){c.stopFor-=dt;want=0}
    c.v+=(want-c.v)*Math.min(1,dt*(want<c.v?6:1.5));c.z+=c.dir*c.v*dt;
    if(c.dir>0&&c.z>14)c.z=-21;if(c.dir<0&&c.z<-21)c.z=14;c.g.position.set(c.x,0,c.z);
    /* the far end: cars turn off before the arena barrier (fade over the last 3 m, fade in when they come back) */const fo=Math.max(0,Math.min(1,(c.z+21)/3));c.g.traverse(o=>{if(o.material)o.material.opacity=fo});c.g.visible=fo>.02}}
trafficSpawn(/week=7/.test(location.search)?2:1);""")
R("  // NPCs\n","  trafficTick(dt);\n  // NPCs\n")
R("window.TOWN={G,PLACES,PERF,player,R,cam,","window.TOWN_NAV={findPath,blocked,navBuild,trafficTick,TRAFFIC,setGoal:(pts,id)=>setGoal(pts,id),tapWorld:(x,z)=>{for(const k in PLACES){const p=PLACES[k];if(Math.hypot(x-p.trig.x,z-p.trig.z)<1.1){setGoal([...(p.via||[]),p.trig],p.id);return p.id}}setGoal([freeSpot(new V3(x,0,z))],null);return null},state:()=>({path:path.length,end:navEnd&&{x:navEnd.x,z:navEnd.z},pos:{x:player.position.x,z:player.position.z},goal,glide,unstuck})};\nwindow.TOWN={G,PLACES,PERF,player,R,cam,")
# the player's walk as its own function (the frame calls it; tests can run it at a fixed step)
_a = h.index("  // player\n  let moving=false;\n"); _b = h.index("  animateFig(player,0,dt,moving);", _a)
_body = h[_a + len("  // player\n  let moving=false;\n"):_b]
h = h[:_a] + "  // player\n  let moving=walkTick(dt);\n" + h[_b:]
_f = h.index("function frame(now){")
h = h[:_f] + "function walkTick(dt){let moving=false;\n  /* a car was on the spot when we planned: once it moves, finish the walk */\n  if(!path.length&&navEnd&&finTry<8&&!G.inside&&Math.hypot(navEnd.x-player.position.x,navEnd.z-player.position.z)>.25&&!blocked(navEnd.x,navEnd.z)){finTry++;const np=planFrom([navEnd]);if(np.length)path=np}\n" + _body + "  return moving}\n" + h[_f:]
R("window.TOWN_NAV={findPath,", "window.TOWN_NAV={sim:(sec,st)=>{st=st||.05;for(let t=0;t<sec;t+=st){walkTick(st);trafficTick(st)}},findPath,")

open(dst, 'w', encoding='utf-8').write(h)
print('patched', dst, len(h)//1000, 'KB')
