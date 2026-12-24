#!/usr/bin/env python3
"""TOPS sound library (look, 24 Dec). Builds the sprites in s4/look/snd and the map tc/look/40audio_map.js.

    python3 tools/audio/gen.py <dir with assets/voice> [only,these,names]     (needs numpy, scipy, ffmpeg)

  core.mp3     mono    the dart, the board, the menu family (loaded on the first tap)
  moment.mp3   stereo  score and career moments (loaded in the hub)
  room.mp3     stereo  small-room crowd: the pub and the RSA (loaded with those venues)
  hall.mp3     stereo  big-room crowd: regional halls to Trans-Tasman
  great.mp3    stereo  the Great Hall at Alexandra Palace: 5,500 people, its own long room

Each sprite starts with a one-sample-wide click at 0.050 s: the player finds it after decoding and measures every offset from it, so the
encoder delay (which differs between phones) never moves an onset. `lv` in the table is the loudness the sound should have in the game's mix
(max momentary LUFS); the map carries the gain that gives it. Crowd reactions are re-layered from the crowd takes that already ship
(assets/voice/crowd_*, pub_*), with voices and claps made in code. Fixed seeds: the same input gives the same sprites."""
import sys, os, json, subprocess, hashlib, math
import numpy as np
from scipy.signal import resample_poly, lfilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import *

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); VO = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/voice')
OUT = os.path.join(ROOT, 's4/look/snd'); os.makedirs(OUT, exist_ok=True)


# ---------------- loudness (BS.1770 K-weighting, max 400 ms window) ----------------
def kw(x):
    def biquad(kind, f0, G, Q):
        K = math.tan(math.pi * f0 / SR)
        if kind == 'shelf':
            Vh = 10 ** (G / 20); Vb = Vh ** .4996667741545416; a0 = 1 + K / Q + K * K
            return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
        a0 = 1 + K / Q + K * K; return [1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    for a in (('shelf', 1681.974450955533, 3.999843853973347, .7071752369554196), ('hp', 38.13547087602444, 0, .5003270373238773)):
        b, c = biquad(*a); x = lfilter(b, c, x, axis=0)
    return x


def mlufs(x):
    if x.ndim == 1: x = np.stack([x, x], 1)   # a mono sprite plays in both ears
    n = int(.4 * SR); y = (kw(np.pad(x, ((0, n), (0, 0)))) ** 2).sum(1); c = np.concatenate([[0], np.cumsum(y)]); h = int(.02 * SR)
    m = (c[n::h] - c[:-n:h][:len(c[n::h])]).max() / n if len(c) > n else y.mean(); return -.691 + 10 * math.log10(max(m, 1e-12))


# ---------------- the dart and the board (mono, dry: the room is added in the game) ----------------
def whoosh(s):
    r = np.random.default_rng(100 + s); d = .24; t = T(d); w = r.standard_normal(len(t)); e = np.exp(-((t - .052) / .04) ** 2) * .9 + .35 * np.exp(-((t - .11) / .055) ** 2)
    f = 2600 * np.exp(-t / .16) + 700; y = np.zeros(len(t)); lo = bd = 0.0
    for i in range(len(t)):   # a band-pass that falls as the dart leaves
        k = 2 * np.sin(np.pi * f[i] / SR); h = w[i] - lo - bd * .55; bd += k * h; lo += k * bd; y[i] = bd
    fl = 1 + .4 * np.sin(2 * np.pi * (62 + r.uniform(-8, 8)) * t + r.uniform(0, 6)) * np.exp(-t / .09)   # the flights
    snap = bp(r.standard_normal(len(t)), 900, 3400) * np.exp(-t / .0035) * .9   # the fingers let go
    return fade(hp(y * e * fl * .8 + snap * .55, 250), .0008, .06)


def thud(s, kind='hit'):
    """steel into sisal: the point's click, the fibres giving, the board on its bracket"""
    r = np.random.default_rng(200 + s + {'hit': 0, 'treble': 40, 'double': 80, 'bull': 120, 'miss': 160}[kind] * 7); d = .42; t = T(d); q = r.uniform(.93, 1.07)
    if kind == 'miss':   # the rubber surround and the cabinet
        y = modes(d, [84 * q, 171 * q, 282 * q, 402 * q, 560 * q], [.7, .65, .6, .45, .25], [.18, .12, .09, .06, .04], r, .04); y += lp(r.standard_normal(len(t)), 1500) * np.exp(-t / .011) * .9 + bp(r.standard_normal(len(t)), 1500, 3500) * np.exp(-t / .004) * .3
        return fade(np.tanh(y * 1.1), .0004, .08)
    lows = modes(d, [102 * q, 196 * q, 318 * q, 476 * q, 705 * q], [.62, .6, .62, .5, .3], [.17, .11, .08, .055, .035], r, .05)
    fib = bp(r.standard_normal(len(t)), 700, 3600) * np.exp(-t / .0085) * 1.15; grain = np.zeros(len(t))
    for _ in range(9):   # the last fibres closing round the point
        at = int(r.uniform(.004, .05) * SR); n = int(.004 * SR); grain[at:at + n] += r.standard_normal(n) * np.hanning(n) * r.uniform(.05, .22)
    click = hp(r.standard_normal(len(t)), 3200) * np.exp(-t / .0011) * .75; barrel = modes(d, [2870 * q, 4610 * q, 6900 * q], [.06, .045, .02], [.05, .035, .02])
    y = lows * 1.0 + fib + bp(grain, 900, 5000) + click + barrel
    if kind == 'treble': y = lows * .85 + fib * 1.05 + bp(grain, 900, 5000) + click * 1.3 + barrel * 1.6 + modes(d, [2310 * q, 3720 * q, 5980 * q], [.085, .07, .04], [.12, .1, .06])
    if kind == 'double': y = lows * .8 + fib + bp(grain, 900, 5000) + click * 1.15 + barrel + modes(d, [1840 * q, 3110 * q, 4880 * q], [.09, .06, .035], [.14, .1, .06])
    if kind == 'bull': y = modes(d, [78 * q, 156 * q, 262 * q, 401 * q, 610 * q], [.85, .8, .7, .55, .3], [.27, .17, .12, .08, .05], r, .03) + fib * .9 + click + modes(d, [1480 * q, 2470 * q, 3890 * q, 5720 * q], [.17, .13, .08, .04], [.34, .24, .15, .08])
    return fade(np.tanh(y * 1.7) / 1.05, .0003, .1)


def wire(s, bounce=False):
    r = np.random.default_rng(300 + s); d = .6; t = T(d); q = r.uniform(.94, 1.06); g = 1.0 if bounce else .55
    y = modes(d, [2210 * q, 3540 * q, 5170 * q, 7460 * q, 9100 * q], [1, .85, .6, .35, .2], [.34, .24, .16, .1, .06] if bounce else [.15, .12, .09, .06, .04], r, .03) * g * .4 + hp(r.standard_normal(len(t)), 4000) * np.exp(-t / .0014) * .8
    return fade(np.tanh((y + np.pad(thud(20 + s), (0, len(t)))[:len(t)] * (.22 if bounce else .8)) * 2.2), .0003, .12)


def clatter(s):
    """a tungsten dart on the floor: point, barrel, roll"""
    r = np.random.default_rng(400 + s); d = .95; out = np.zeros(int(d * SR)); at = 0.0; g = 1.0; gap = .115
    for i in range(7):
        n = .16; k = r.uniform(.85, 1.2); h = modes(n, [1650 * k, 2740 * k, 4180 * k, 6300 * k], [.8, 1, .6, .3], [.07, .06, .045, .03], r, .06) * .5 + modes(n, [190 * k, 340 * k], [.8, .4], [.06, .04]) + bp(r.standard_normal(int(n * SR)), 1200, 6000) * np.exp(-T(n) / .002) * .8
        place(out, h, at, g); at += gap * r.uniform(.8, 1.15); gap *= .74; g *= .66
    return fade(np.tanh(out * 1.6), .0003, .1)


def pluck_out(s):
    """darts drawn from the sisal"""
    r = np.random.default_rng(450 + s); out = np.zeros(int(.6 * SR))
    for i, at in enumerate([0, .13 + r.uniform(-.02, .02), .27 + r.uniform(-.02, .03)]):
        n = .09; t = T(n); e = np.minimum(1, t / .022) * np.exp(-np.maximum(0, t - .022) / .008); place(out, bp(r.standard_normal(len(t)), 900 + 200 * i, 4200) * e + modes(n, [240 + 30 * i, 3100], [.4, .05], [.03, .03]) * np.where(t > .02, 1, 0), at, 1 - .12 * i)
    return fade(out, .001, .05)


def perfect():
    """the reward for stopping it dead: one clean brass bell on A5 with a soft push under it. Pitch climbs with a streak (played faster)."""
    d = .62; y = bell(81, d, 1, .8); b2 = bell(88, d * .7, .28, .5); y[:len(b2)] += b2
    t = T(d); y += .7 * np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t / .05) + 70) / SR) * np.exp(-t / .045); return fade(y, .0005, .2)


# ---------------- the menus: knuckles on timber, a touch of brass, one scale (D) ----------------
def wood(f, d=.09, br=.5, seed=0):
    r = np.random.default_rng(600 + seed); t = T(d); y = modes(d, [f, f * 2.41, f * 4.3], [1, .34 * br, .12 * br], [d * .75, d * .35, d * .2]) + bp(r.standard_normal(len(t)), 1200, 5200) * np.exp(-t / .0016) * .55 * br; return y * np.minimum(1, t / .0006)


def seq(d, items):
    out = np.zeros(int(d * SR))
    for at, x, g in items: place(out, x, at, g)
    return fade(out, .0004, min(.12, d * .4))


def swish(d, up, seed):
    r = np.random.default_rng(700 + seed); t = T(d); w = r.standard_normal(len(t)); k = t / d; f = (500 + 2600 * (k if up else 1 - k)); e = np.sin(np.pi * k) ** 1.6; lo = bd = 0.0; y = np.zeros(len(t))
    for i in range(len(t)): c = 2 * np.sin(np.pi * f[i] / SR); h = w[i] - lo - bd * .8; bd += c * h; lo += c * bd; y[i] = bd
    return hp(y * e, 300)


def coins(n, seed, d):
    r = np.random.default_rng(800 + seed); out = np.zeros(int(d * SR))
    for i in range(n):
        f = r.uniform(3100, 5200); x = modes(.22, [f, f * 1.52, f * 2.27], [1, .6, .3], [.16, .11, .07]); place(out, x * np.minimum(1, T(.22) / .0004), r.uniform(0, 1) ** 1.2 * (d - .25), r.uniform(.25, .8))
    return out


UI = {
    'ui_tap': lambda: seq(.12, [(0, wood(hz(74), .08, .5, 1), 1)]),
    'ui_tab': lambda: seq(.18, [(0, wood(hz(74), .08, .6, 2), .8), (.045, wood(hz(81), .1, .5, 3), 1)]),
    'ui_on': lambda: seq(.26, [(0, wood(hz(74), .08, .6, 4), .8), (.07, wood(hz(81), .1, .6, 5) , .9), (.07, bell(81, .18, .35, .5), .5)]),
    'ui_off': lambda: seq(.22, [(0, wood(hz(81), .08, .5, 6), .8), (.07, wood(hz(74), .1, .4, 7), .9)]),
    'ui_open': lambda: seq(.3, [(0, swish(.2, True, 1), .5), (.09, wood(hz(69), .1, .4, 8), .9)]),
    'ui_close': lambda: seq(.26, [(0, swish(.16, False, 2), .45), (.05, wood(hz(62), .1, .35, 9), .9)]),
    'ui_go': lambda: seq(.6, [(0, wood(hz(62), .14, .8, 10), 1), (.0, modes(.2, [98, 196], [1, .4], [.16, .1]), .8), (.05, bell(74, .5, .5, .6), .7), (.11, bell(81, .48, .5, .6), .8)]),
    'ui_deny': lambda: seq(.3, [(0, wood(hz(66), .11, .6, 11), 1), (.1, wood(hz(61), .14, .6, 12), 1)]),
    'ui_note': lambda: seq(.6, [(0, bell(81, .4, .6, .5), .8), (.1, bell(86, .5, .6, .5), 1)]),
    'ui_buy': lambda: seq(1.0, [(0, wood(hz(57), .12, .9, 13), .9), (.03, bp(np.random.default_rng(1).standard_normal(int(.05 * SR)), 1800, 6000) * np.exp(-T(.05) / .008), .6), (.09, bell(88, .7, .8, 1.1), .8), (.1, bell(93, .7, .5, 1.1), .8), (.16, coins(12, 1, .7), .42)]),
    'ui_coin': lambda: seq(.2, [(0, coins(1, 2, .26), .6)]),
    'ui_tick': lambda: seq(.07, [(0, wood(hz(86), .05, .7, 14), 1)]),
    'ui_stamp': lambda: seq(.5, [(0, np.tanh(1.8 * modes(.3, [92, 183, 300, 520], [.8, .7, .6, .4], [.2, .13, .09, .05])), 1), (0, bp(np.random.default_rng(2).standard_normal(int(.1 * SR)), 500, 3800) * np.exp(-T(.1) / .012), .9)]),
    'ui_pen': lambda: seq(.62, [(a, bp(np.random.default_rng(3 + i).standard_normal(int(n * SR)), 2300, 6800) * np.hanning(int(n * SR)) * (1 + .5 * np.sin(2 * np.pi * 55 * T(n))), g) for i, (a, n, g) in enumerate([(0, .13, .7), (.12, .09, .5), (.2, .16, .9), (.37, .2, .8)])]),
}


def setdown():
    """a little wooden set put down on the table: base, then the front edge"""
    return seq(.34, [(0, np.tanh(1.5 * modes(.2, [168, 331, 540, 905], [.8, 1, .7, .35], [.13, .09, .06, .035])) + bp(np.random.default_rng(31).standard_normal(int(.2 * SR)), 900, 4200) * np.exp(-T(.2) / .003) * .5, 1), (.095, wood(420, .09, .7, 32), .5)])


def footstep(s):
    """a shoe on a hollow stage walkway"""
    r = np.random.default_rng(480 + s); d = .22; t = T(d); q = r.uniform(.92, 1.08); y = modes(d, [88 * q, 176 * q, 305 * q, 470 * q], [.6, .8, .6, .3], [.13, .1, .07, .04]) + bp(r.standard_normal(len(t)), 1100, 5200) * np.exp(-t / .006) * .6 + bp(r.standard_normal(len(t)), 2500, 7000) * np.exp(-((t - .06) / .018) ** 2) * .1; return fade(np.tanh(y), .0006, .08)


def heart():
    t = T(.6); y = np.zeros(len(t))
    for at, f, g in ((0, 58, 1), (.19, 50, .74)):
        k = np.maximum(0, t - at); on = t >= at; y += on * g * (np.sin(2 * np.pi * (f * k + 26 * .02 * (1 - np.exp(-k / .02)))) * np.exp(-k / .06) + .35 * np.sin(2 * np.pi * f * 2.02 * k) * np.exp(-k / .045) + .12 * np.sin(2 * np.pi * f * 4.1 * k) * np.exp(-k / .025))
    y = np.tanh(y * 2.4) + bp(np.tanh(y * 9), 200, 520, 1) * 2.2   # driven, so a phone speaker (nothing under about 250 Hz) still carries it
    return fade(lp(y, 900) * np.minimum(1, t / .004), .002, .1)


def lock():
    return seq(.09, [(0, wood(hz(69), .06, .8, 20), 1), (.012, wood(hz(81), .05, .5, 21), .4)])


def bustsnd():
    out = np.zeros(int(1.0 * SR)); place(out, brass(50, .5, .8, bright=.35), 0, .55); place(out, brass(49, .5, .8, bright=.3), .0, .5); place(out, brass(44, .62, .8, bright=.25), .16, .7); place(out, modes(.4, [72, 141], [1, .5], [.3, .16]), .16, .9); return fade(lp(out, 2600), .002, .2)


def glass(s):
    r = np.random.default_rng(900 + s); f = r.uniform(1700, 2700); y = modes(.55, [f, f * 1.03, f * 2.32, f * 3.9, f * 5.6], [1, .7, .5, .3, .15], [.42, .36, .2, .1, .06], r, .02); y = np.minimum(1, T(.55) / .0004) * y; out = np.zeros(int(.7 * SR)); place(out, y, 0, 1)
    if s % 2: place(out, y, .085, .55)
    return fade(out, .0004, .1)


def chair():
    r = np.random.default_rng(930); d = .5; t = T(d); f = 210 + 60 * np.sin(2 * np.pi * 2.2 * t); y = saw(f) * (.5 + .5 * np.sin(2 * np.pi * 31 * t)) ; return fade(bp(y + r.standard_normal(len(t)) * .4, 260, 1900) * np.sin(np.pi * t / d) ** .8, .02, .1)


# ---------------- moments (stereo, with a baked room so they are finished pieces) ----------------
STAGE = None


def stage():
    global STAGE
    if STAGE is None: STAGE = ir(1.5, 1.7, .018, 7500, 2600, 11, 10, .06)
    return STAGE


def chord(buf, notes, at, d, g, vel=1.0, bright=1.0):
    for i, m in enumerate(notes): place(buf, brass(m, d, vel, np.random.default_rng(m * 3 + i), 4, bright), at, g / math.sqrt(len(notes)), (-.5 + i / max(1, len(notes) - 1)) * .9)


def st(d):
    return np.zeros((int(d * SR), 2))


def m_ton():
    b = st(1.1); place(b, bell(74, .7, .8, .7), 0, .4, -.2); place(b, bell(81, .8, .8, .7), .07, .5, .2); chord(b, [62, 69], 0, .32, .35, .7, .7); place(b, boom(.5, 90, 55, .5), 0, .45); return verb(b, stage(), .18, 1, .5)


def m_ton40():
    b = st(1.7); chord(b, [62, 69, 74], 0, .2, .6, .85); chord(b, [66, 74, 78], .19, .7, .75, .95); place(b, boom(.9, 100, 45, .8), .19, .7); place(b, cymbal(1.4, .5, 4), .19, .35, .2); place(b, shimmer(.7, 4, 86), .3, .4); return verb(b, stage(), .22, 1, .7)


def m_max():
    b = st(3.4); place(b, cymbal(1.1, .8, 6, rise=.42), 0, .5, 0); place(b, boom(1.8, 130, 34, 1), .42, 1.25); place(b, timp(38, 1.4, .9, 1), .42, .7, -.2)
    chord(b, [50, 57, 62, 66, 69], .42, .17, .9, 1); chord(b, [55, 62, 67, 71, 74], .68, .17, .9, 1); chord(b, [57, 64, 69, 73, 76], .92, .2, .95, 1); chord(b, [50, 57, 62, 69, 74, 78, 81], 1.2, 1.35, 1.35, 1.0, 1.15)
    place(b, timp(38, 1.6, 1, 2), 1.2, .85, .2); place(b, boom(1.5, 110, 38, 1), 1.2, .8); place(b, cymbal(2.4, .9, 7), 1.2, .5, -.2); place(b, shimmer(1.5, 5, 86), 1.25, .5); return verb(b, stage(), .24, 1, .9)


def m_bull():
    b = st(2.0); place(b, boom(1.1, 120, 40, 1), 0, 1.0); place(b, bell(74, 1.4, 1, 1.2), 0, .7, 0); place(b, bell(86, 1.2, .7, 1), .02, .5, .3); chord(b, [62, 69, 74, 78], .16, .8, .9, .95); place(b, cymbal(1.5, .6, 8), .16, .35, .2); place(b, shimmer(.8, 6, 86), .3, .4); return verb(b, stage(), .24, 1, .8)


def m_leg():
    b = st(1.7)
    for i, (m, at) in enumerate([(69, 0), (74, .11), (78, .22)]): place(b, brass(m, .2 if i < 2 else .62, .9), at, .5, -.3 + .3 * i); place(b, bell(m + 12, .6, .5, .6), at, .3, .3 - .3 * i)
    chord(b, [50, 57, 62], .22, .7, .6, .85); place(b, timp(38, 1, .8, 3), .22, .65); return verb(b, stage(), .2, 1, .6)


def m_match():
    b = st(4.0); place(b, timp(38, 1, .8, 4), 0, .6, -.2)
    for m, at, d in [(69, 0, .15), (69, .16, .11), (74, .3, .26), (78, .58, .26)]: chord(b, [m - 12, m, m - 5], at, d, .7, .95)
    chord(b, [55, 62, 67, 71, 74, 79], .88, .42, 1.05, 1.0); place(b, timp(43, 1, .9, 5), .88, .7, .2)
    chord(b, [50, 57, 62, 66, 69, 74, 78, 81], 1.34, 1.75, 1.45, 1.0, 1.15); place(b, timp(38, 1.8, 1, 6), 1.34, .95); place(b, boom(1.8, 110, 36, 1), 1.34, .9); place(b, cymbal(2.6, 1, 9), 1.34, .55, .15); place(b, shimmer(1.8, 7, 86), 1.4, .5); return verb(b, stage(), .25, 1, 1.0)


def m_level():
    b = st(3.0); d = .9; t = T(d)   # 0.9 s climb that lands with the number (the level-up screen slams at 0.9 s)
    f = 110 * 2 ** (t / d * 2); y = np.stack([svf(saw(f * k) + saw(f * k * 1.5), 400 + 5200 * (t / d) ** 2, .8) for k in (1.003, .997)], 1) * ((t / d) ** 1.6)[:, None]; place(b, fade(y, .02, .01), 0, .32); place(b, cymbal(1.05, .8, 10, rise=.9), 0, .4)
    place(b, boom(1.5, 140, 38, 1), .9, 1.1); chord(b, [50, 57, 62, 66, 74, 78], .9, 1.0, 1.15, 1, 1.1); place(b, cymbal(1.8, .8, 11), .9, .4, -.1)
    for i, m in enumerate([74, 78, 81, 86, 90]): place(b, bell(m, 1.0, .8, .9), .98 + i * .07, .45, -.6 + .3 * i)
    place(b, shimmer(1.2, 8, 86), 1.1, .5); return verb(b, stage(), .24, 1, .8)


def choir(m, d, g, buf, at, n=6, seed=0):
    r = np.random.default_rng(m * 11 + seed); t = T(d)
    for i in range(n):
        f = hz(m) * 2 ** (r.uniform(-12, 12) / 1200) * (1 + .006 * np.sin(2 * np.pi * r.uniform(4.6, 5.6) * t + r.uniform(0, 6)) * np.clip(t / .5, 0, 1)); y = voice(np.asarray(f), F_A if i % 2 else F_O, r, .04, .1) * np.minimum(1, t / .18) * np.clip((d - t) / .4, 0, 1); place(buf, y, at + r.uniform(0, .03), g / math.sqrt(n), r.uniform(-.9, .9))


def m_trophy():
    b = st(6.2); place(b, timp(38, .5, .5, 7), 0, .4)
    for i in range(10): place(b, timp(38, .4, .3 + .07 * i, 8 + i), .06 * i, .4, .2)
    P = .3; tune = [(62, .62, .2), (69, .92, .2), (74, 1.22, .5), (73, 1.82, .22), (74, 2.12, .22), (76, 2.42, .5), (78, 3.02, .3), (81, 3.42, 1.6)]
    for m, at, d in tune: chord(b, [m, m - 12], at, d, .75, .95, 1.1)
    chord(b, [50, 57, 62, 66], 1.22, .56, .7, .8, .8); chord(b, [57, 61, 64, 69], 1.82, .5, .7, .8, .8); chord(b, [55, 59, 62, 67], 2.42, .56, .75, .85, .85); chord(b, [57, 61, 64, 69], 3.02, .36, .8, .9, .9); chord(b, [38, 50, 57, 62, 66, 69, 74], 3.42, 1.9, 1.35, 1, 1.1)
    for m, at in [(38, 1.22), (45, 1.82), (43, 2.42), (45, 3.02)]: place(b, timp(m, 1, .7, m), at, .55, -.15)
    for m in (62, 66, 69, 74): choir(m, 2.3, .32, b, 3.42)
    place(b, timp(38, 2.2, 1, 40), 3.42, 1); place(b, boom(1.8, 100, 36, 1), 3.42, .8); place(b, cymbal(3, 1, 12), 3.42, .6, .1); place(b, shimmer(2.2, 9, 86), 3.5, .55); return verb(b, stage(), .27, 1, .6)


def m_promo():
    b = st(3.0); place(b, cymbal(.9, .7, 13, rise=.5), 0, .4)
    for i, m in enumerate([62, 66, 69, 74]): chord(b, [m, m - 12], .0 + i * .13, .13, .55, .85)
    chord(b, [50, 57, 62, 66, 69, 74, 78], .54, 1.3, 1.3, 1, 1.1); place(b, timp(38, 1.6, 1, 50), .54, .9); place(b, boom(1.6, 120, 36, 1), .54, .9); place(b, cymbal(2.2, .9, 14), .54, .5); place(b, shimmer(1.3, 10, 86), .6, .5); return verb(b, stage(), .25, 1, .7)


def m_lose():
    b = st(2.6)
    for m, at, d in [(62, 0, .42), (60, .4, .42), (57, .8, 1.3)]: place(b, lp(brass(m, d, .7, bright=.25), 1700), at, .55, -.15); place(b, lp(brass(m - 7, d, .6, bright=.2), 1400), at, .4, .2)
    for m in (45, 52, 57, 60): choir(m, 1.7, .16, b, .8, 4)
    place(b, timp(33, 1.4, .5, 60), .8, .5); return verb(b, stage(), .3, 1, .7)


def m_pack():
    r = np.random.default_rng(70); d = .45; t = T(d); y = r.standard_normal(len(t)); y = bp(y, 1500, 9000) * (np.minimum(1, t / .06) * np.exp(-np.maximum(0, t - .28) / .03)) * (1 + .8 * np.sign(np.sin(2 * np.pi * 47 * t)) * .5); b = st(1.7); place(b, y, 0, .5, -.15)   # the foil
    place(b, boom(.7, 100, 50, .7), .3, .6); place(b, shimmer(.9, 12, 86), .32, .6)
    for i, m in enumerate([74, 81, 86]): place(b, bell(m, .9, .7, .8), .34 + i * .05, .4, -.3 + .3 * i)
    return verb(b, stage(), .2, 1, .5)


def m_gold():
    b = st(3.0); place(b, cymbal(.9, .8, 15, rise=.55), 0, .45); chord(b, [57, 64, 69], 0, .5, .4, .6, .6); place(b, boom(1.7, 130, 34, 1), .58, 1.1); chord(b, [50, 57, 62, 66, 69, 73, 76], .58, 1.3, 1.2, 1, 1.15)
    for m in (62, 66, 69, 74): choir(m, 1.6, .28, b, .58)
    place(b, shimmer(1.8, 13, 86), .62, .75); place(b, cymbal(2.2, .8, 16), .58, .4); return verb(b, stage(), .28, 1, .7)


def m_walk():
    b = st(2.2); place(b, cymbal(1.2, .8, 17, rise=1.0), 0, .4); place(b, boom(1.6, 130, 32, 1), 1.0, 1.2); chord(b, [38, 50, 57, 62], 1.0, .7, .9, 1, .9); place(b, cymbal(1.6, .7, 18), 1.0, .35); return verb(b, stage(), .3, 1, .8)


def m_decider():
    b = st(2.4); place(b, timp(33, 1.6, 1, 71), 0, 1); place(b, boom(1.6, 80, 32, .9), 0, .9); place(b, timp(33, 1.6, .85, 72), .62, .8)
    for m in (45, 52, 57): choir(m, 1.9, .2, b, .05, 4)
    for at, g in ((0, .5), (.62, .42)): chord(b, [45, 52, 57], at, .5, g, .8, .35)
    place(b, lp(cymbal(1.9, .7, 19, rise=1.5), 5200), 0, .3); return verb(b, stage(), .34, 1, .6)


def m_riser():
    """the slow-motion dart: 1.3 s of the room holding its breath, cut dead at the board"""
    d = 1.33; t = T(d); k = t / d; r = np.random.default_rng(77); w = r.standard_normal((len(t), 2)); b = st(d); y = np.stack([svf(w[:, c], 260 + 2600 * k ** 2.2, .9) for c in (0, 1)], 1) * (k ** 2.6)[:, None]
    f = 73.4 * 2 ** (k * 1.0); s = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * k ** 2 * .7; b += y * .5 + s[:, None]
    for at in (.12, .72): x = heart(); place(b, x, at, .8)
    return fade(b, .02, .03)


# ---------------- crowds ----------------
def take(name):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(VO, name + '.mp3'), '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2).astype(float)


TK = {}


def hot(names, d, want='loud'):
    """the loudest (or steadiest) stretch of a shipped take"""
    if (names, d, want) in TK: return TK[(names, d, want)]
    best = []
    for n in names:
        x = TK.setdefault(n, None)
        if x is None: x = TK[n] = take(n)
        w = int(d * SR); e = np.array([np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, SR // 4)])
        for i in np.argsort(-e)[:5]: best.append(x[i * (SR // 4):i * (SR // 4) + w])
    TK[(names, d, want)] = best; return best


def layer(names, d, n, rng, env, pitch=(.9, 1.14)):
    """many people from the takes: n overlapping stretches, each at its own speed, start and side"""
    src = hot(names, min(4.0, d * 1.2 + .3)); L = int(d * SR); out = np.zeros((L, 2))
    for i in range(n):
        x = src[rng.integers(0, len(src))]; p = rng.uniform(*pitch); up, dn = int(round(100 / p)), 100; y = resample_poly(x, up, dn, axis=0)
        if rng.random() < .5: y = y[:, ::-1]
        if len(y) < L: y = np.pad(fade(y, .1, .3), ((0, L - len(y)), (0, 0)))
        o = rng.integers(0, max(1, len(y) - L + 1)); a = rng.uniform(.6, 1); out += fade(y[o:o + L], .01, .05) * [a, 1.6 - a] / (np.sqrt((y ** 2).mean()) + 1e-9)
    t = T(d)[:L]; return out / np.sqrt(n) * env(t)[:, None]


BIG = ('crowd_1', 'crowd_2', 'crowd_3', 'crowd_4'); PUB = ('pub_1', 'pub_2', 'pub_3', 'pub_4', 'pub_5')


def env(a, h, r, d, fl=0.0):
    return lambda t: np.where(t < a, (np.maximum(t, 0) / a) ** 1.3, np.where(t < a + h, 1, np.exp(-np.maximum(0, t - a - h) / r))) * np.clip((d - t) / .25, 0, 1) * (1 - fl * .5 + fl * .5 * np.sin(2 * np.pi * 2.1 * t))


up = lambda lo, hi, k=.12: (lambda t, b, r: b * lo * (hi / lo) ** np.clip(t / (k * r.uniform(.8, 1.6)), 0, 1) * 2 ** (r.uniform(-1.5, 1.5) / 12))
down = lambda a, b_, d: (lambda t, b, r: b * a * (b_ / a) ** np.clip((t - .12) / d, 0, 1) * 2 ** (r.uniform(-1.5, 1.5) / 12))


def norm(x):
    return x / (np.sqrt((x ** 2).mean()) + 1e-9)


def whistle(rng, d=.5):
    t = T(d); f = 2100 + 900 * np.sin(np.pi * np.clip(t / d, 0, 1)) + rng.uniform(-200, 300); return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) + .1 * rng.standard_normal(len(t)), .02, .1)


R_ROOM = lambda: ir(.55, .7, .006, 6000, 2500, 21, 10, .025)
H_ROOM = lambda: ir(1.3, 1.4, .02, 6500, 2400, 22, 10, .06)


def crowd(d, big, parts, seed):
    """parts: (gain, array) summed at equal loudness first"""
    L = int(d * SR); out = np.zeros((L, 2))
    for g, x in parts:
        x = x[:L]; out[:len(x)] += norm(x) * g
    y = verb(out, H_ROOM() if big else R_ROOM(), .32 if big else .2, 1, .0); return fade(hp(y[:L], 90), .004, .25)


def c_clapS(s, n, d):
    r = np.random.default_rng(1000 + s); a = applause(d, n, r, .22, .45, .8, .45); return crowd(d, False, [(1, a), (.12, layer(PUB, d, 3, r, env(.2, d * .4, .5, d)))], s)


def c_cheerS(s):
    r = np.random.default_rng(1010 + s); d = 1.9; v = crowd_vowel(1.15, 13, up(.95, 1.45, .16), F_E, r, .07, lambda t: np.minimum(1, t / .05) * np.exp(-np.maximum(0, t - .55) / .28), .8, .6)
    return crowd(d, False, [(1, np.pad(v, ((0, SR), (0, 0)))), (.55, layer(PUB, d, 6, r, env(.12, .6, .4, d))), (.5, applause(d, 9, r, .3, .5, .8, .4))], s)


def c_groanS():
    r = np.random.default_rng(1020); d = 1.5; v = crowd_vowel(1.1, 10, down(1.15, .8, .7), F_O, r, .06, lambda t: np.minimum(1, t / .08) * np.exp(-np.maximum(0, t - .45) / .3), .7, .15); return crowd(d, False, [(1, np.pad(v, ((0, SR), (0, 0)))), (.3, layer(PUB, d, 4, r, env(.15, .5, .4, d), (.8, .95)))], 20)


def c_oohS():
    r = np.random.default_rng(1030); d = 1.2; v = crowd_vowel(.8, 9, lambda t, b, q: b * (1 + .22 * np.sin(np.pi * np.clip(t / .7, 0, 1))), F_O, r, .05, lambda t: np.minimum(1, t / .07) * np.exp(-np.maximum(0, t - .3) / .22), .7, .1); return crowd(d, False, [(1, np.pad(v, ((0, SR), (0, 0)))), (.25, layer(PUB, d, 3, r, env(.1, .4, .3, d)))], 30)


def c_clapB(d=2.8):
    r = np.random.default_rng(1100); a = applause(d, 210, r, .2, .5, .95, .9); return crowd(d, True, [(1, a), (.3, layer(BIG, d, 5, r, env(.25, .9, .7, d)))], 40)


def c_cheerB(s):
    r = np.random.default_rng(1110 + s); d = 2.8; v = crowd_vowel(1.6, 46, up(.95, 1.5, .2), F_A if s else F_E, r, .13, lambda t: np.minimum(1, t / .06) * np.exp(-np.maximum(0, t - .8) / .4), .95, .8); w = st(d)
    for i in range(3): place(w, whistle(r, r.uniform(.3, .6)), r.uniform(.3, 1.5), .5, r.uniform(-.9, .9))
    return crowd(d, True, [(.8, np.pad(v, ((0, SR), (0, 0)))), (1, layer(BIG, d, 10, r, env(.14, 1.0, .6, d))), (.45, applause(d, 160, r, .35, .6, .95, .9)), (.07, w)], 50 + s)


def c_roar():
    r = np.random.default_rng(1130); d = 5.0; v = crowd_vowel(3.4, 64, up(.9, 1.6, .3), F_A, r, .18, lambda t: np.minimum(1, t / .08) * np.exp(-np.maximum(0, t - 2.0) / .7), .95, .95); w = st(d)
    for i in range(7): place(w, whistle(r, r.uniform(.3, .8)), r.uniform(.4, 3.6), .5, r.uniform(-.95, .95))
    return crowd(d, True, [(.75, np.pad(v, ((0, 2 * SR), (0, 0)))), (1.1, layer(BIG, d, 16, r, env(.16, 2.6, .9, d), (.92, 1.22))), (.5, applause(d, 220, r, .6, .75, .95, .9)), (.08, w)], 60)


def c_groanB():
    r = np.random.default_rng(1140); d = 2.0; v = crowd_vowel(1.5, 40, down(1.2, .78, .9), F_O, r, .1, lambda t: np.minimum(1, t / .09) * np.exp(-np.maximum(0, t - .6) / .4), .95, .2); return crowd(d, True, [(1, np.pad(v, ((0, SR), (0, 0)))), (.45, layer(BIG, d, 8, r, env(.2, .7, .5, d), (.72, .88)))], 70)


def c_oohB():
    r = np.random.default_rng(1150); d = 1.6; v = crowd_vowel(1.0, 40, lambda t, b, q: b * (1 + .3 * np.sin(np.pi * np.clip(t / .85, 0, 1))), F_O, r, .07, lambda t: np.minimum(1, t / .08) * np.exp(-np.maximum(0, t - .4) / .3), .95, .15); return crowd(d, True, [(1, np.pad(v, ((0, SR), (0, 0)))), (.35, layer(BIG, d, 6, r, env(.12, .5, .4, d)))], 80)


def c_chant():
    """the Palace sings: an original two-line terrace tune on "oh", with the room clapping on two and four"""
    r = np.random.default_rng(1160); beat = 60 / 112; out = st(9.4); tune = [(0, 57, 1), (1, 60, .5), (1.5, 62, 1.5), (3, 60, 1), (4, 57, 1), (5, 55, .5), (5.5, 57, 2.0), (8, 57, 1), (9, 60, .5), (9.5, 62, 1.0), (10.5, 64, .5), (11, 62, 1), (12, 60, .5), (12.5, 57, 3)]
    for i in range(110):
        fem = r.random() < .3; o = 12 if fem else 0; det = r.normal(0, .26); far = r.uniform(0, 1); pan = r.uniform(-.95, .95); lag = r.normal(0, .045); n = int(16.2 * beat * SR); f = np.full(n, 0.0); a = np.zeros(n); last = tune[0][1]
        for b, m, l in tune:
            i0, i1 = int(max(0, b * beat + lag) * SR), int(min(16.1, b + l) * beat * SR); k = np.arange(i1 - i0) / SR; f[i0:i1] = hz(m + o + det) * 2 ** ((last - m) * np.exp(-k / .035) / 12); a[i0:i1] = np.minimum(1, k / .05) * np.clip((k[-1] - k) / .07, 0, 1) ** .6 * (.8 + .2 * np.exp(-k / .1)); last = m
        f[f == 0] = hz(tune[0][1] + o); y = lp(voice(f, F_O if i % 3 else F_A, r, .07, .55) * a, 6200 - 3600 * far, 1); place(out, y, 0, (1 - .6 * far) * r.uniform(.6, 1) / 10.5, pan)
    cl = st(9.4)
    for b in range(1, 16, 2):
        for _ in range(110): place(cl, clap(r), max(0, b * beat + r.normal(0, .022)), r.uniform(.2, .7), r.uniform(-.95, .95))
    return great(9.2, [(1, out), (.3, cl), (.3, layer(BIG, 9.2, 10, r, env(.6, 6.6, .9, 9.2)))])


# ---------------- the Great Hall: 5,500 people at long tables under a vaulted roof (the Worlds moved there this year) ----------------
G_ROOM = lambda: ir(2.6, 2.6, .045, 5600, 1900, 23, 14, .11)


def great(d, parts):
    L = int(d * SR); out = np.zeros((L, 2))
    for g, x in parts: x = x[:L]; out[:len(x)] += norm(x) * g
    y = verb(out, G_ROOM(), .5, 1, 0.0)[:L]; return fade(hp(y, 75), .004, .5)


def far(d, n, r, e, wash=1500):
    """the back of the hall: thousands more, 40 m away, arriving late and dull"""
    x = lp(layer(BIG, d, n, r, e, (.8, 1.05)), wash, 1); k = int(.09 * SR); return np.pad(x, ((k, 0), (0, 0)))[:len(x)]


def tables(d, r, at0, at1):
    """hands and glasses on trestle tables, all over the place"""
    out = st(d)
    for _ in range(int((at1 - at0) * 95)):
        q = r.uniform(.8, 1.25); x = modes(.16, [118 * q, 240 * q, 410 * q], [1, .7, .4], [.12, .08, .05]) + bp(r.standard_normal(int(.16 * SR)), 700, 2600) * np.exp(-T(.16) / .004) * .5; place(out, x, at0 + (at1 - at0) * r.beta(1.4, 1.8), r.uniform(.2, 1), r.uniform(-1, 1))
    return out


def g_roar():
    r = np.random.default_rng(1200); d = 7.6; v = crowd_vowel(5.0, 120, up(.88, 1.62, .4), F_A, r, .26, lambda t: np.minimum(1, t / .09) * (.72 + .28 * np.clip(t / 1.1, 0, 1)) * np.exp(-np.maximum(0, t - 3.4) / .9), 1.0, .95); w = st(d)
    for i in range(14): place(w, whistle(r, r.uniform(.3, .9)), r.uniform(.3, 5.4), r.uniform(.25, .6), r.uniform(-1, 1))
    return great(d, [(.8, np.pad(v, ((0, 3 * SR), (0, 0)))), (1.15, layer(BIG, d, 24, r, env(.18, 4.0, 1.1, d), (.9, 1.24))), (.75, far(d, 18, r, env(.5, 4.2, 1.2, d))), (.45, applause(d, 420, r, .8, .8, 1.0, .95)), (.3, tables(d, r, .3, 5.2)), (.08, w)])


def g_cheer():
    r = np.random.default_rng(1210); d = 3.6; v = crowd_vowel(2.0, 80, up(.95, 1.5, .22), F_E, r, .17, lambda t: np.minimum(1, t / .07) * np.exp(-np.maximum(0, t - 1.0) / .5), 1.0, .85)
    return great(d, [(.8, np.pad(v, ((0, 2 * SR), (0, 0)))), (1, layer(BIG, d, 16, r, env(.15, 1.4, .8, d))), (.55, far(d, 12, r, env(.35, 1.5, .9, d))), (.4, applause(d, 260, r, .4, .65, 1.0, .95))])


def g_ooh():
    r = np.random.default_rng(1220); d = 2.4; v = crowd_vowel(1.2, 80, lambda t, b, q: b * (1 + .32 * np.sin(np.pi * np.clip(t / 1.0, 0, 1))), F_O, r, .1, lambda t: np.minimum(1, t / .08) * np.exp(-np.maximum(0, t - .5) / .35), 1.0, .15)
    return great(d, [(1, np.pad(v, ((0, 2 * SR), (0, 0)))), (.4, layer(BIG, d, 10, r, env(.12, .6, .5, d))), (.35, far(d, 8, r, env(.2, .7, .6, d), 1100))])


# ---------------- the table: name -> (sprite, maker(s), loudness in the mix, options) ----------------
S = {}


def add(name, spr, lv, *mk):
    S[name] = (spr, lv, mk)


add('whoosh', 'core', -29, *[lambda s=s: whoosh(s) for s in range(4)])
add('hit', 'core', -22, *[lambda s=s: thud(s) for s in range(7)])
add('hit_treble', 'core', -21, *[lambda s=s: thud(s, 'treble') for s in range(4)])
add('hit_double', 'core', -21, *[lambda s=s: thud(s, 'double') for s in range(3)])
add('hit_bull', 'core', -19.5, *[lambda s=s: thud(s, 'bull') for s in range(2)])
add('hit_miss', 'core', -23, *[lambda s=s: thud(s, 'miss') for s in range(3)])
add('wire', 'core', -20, *[lambda s=s: wire(s) for s in range(4)])
add('bounce', 'core', -19, *[lambda s=s: wire(10 + s, True) for s in range(2)])
add('clatter', 'core', -23, *[lambda s=s: clatter(s) for s in range(2)])
add('pull_out', 'core', -31, *[lambda s=s: pluck_out(s) for s in range(2)])
add('perfect', 'core', -21, perfect)
add('set', 'core', -26, setdown)
add('step', 'core', -31, *[lambda s=s: footstep(s) for s in range(3)])
add('lock', 'core', -35, lock)
add('heart', 'core', -24, heart)
add('bust', 'core', -20, bustsnd)
add('glass', 'core', -38, *[lambda s=s: glass(s) for s in range(4)])
add('chair', 'core', -40, chair)
for k, l in dict(ui_tap=-32, ui_tab=-31, ui_on=-30, ui_off=-31, ui_open=-31, ui_close=-32, ui_go=-25, ui_deny=-28, ui_note=-27, ui_buy=-21, ui_coin=-31, ui_tick=-34, ui_stamp=-22, ui_pen=-32).items(): add(k, 'core', l, UI[k])
for k, f, l in [('ton', m_ton, -21), ('ton40', m_ton40, -18), ('max180', m_max, -15), ('bullfin', m_bull, -16), ('leg', m_leg, -17), ('match', m_match, -15), ('levelup', m_level, -15), ('trophy', m_trophy, -15), ('promo', m_promo, -15), ('lose', m_lose, -20), ('pack', m_pack, -19), ('gold', m_gold, -15), ('walk', m_walk, -16.5), ('decider', m_decider, -18.5), ('riser', m_riser, -22)]: add(k, 'moment', l, f)
add('s_clap', 'room', -25, lambda: c_clapS(0, 7, 2.0), lambda: c_clapS(1, 9, 2.1)); add('s_clapmore', 'room', -22, lambda: c_clapS(2, 24, 2.6)); add('s_cheer', 'room', -19, lambda: c_cheerS(0), lambda: c_cheerS(1)); add('s_groan', 'room', -24, c_groanS); add('s_ooh', 'room', -25, c_oohS)
add('b_clap', 'hall', -21, c_clapB); add('b_cheer', 'hall', -18, lambda: c_cheerB(0), lambda: c_cheerB(1)); add('b_roar', 'hall', -15, c_roar); add('b_groan', 'hall', -22, c_groanB); add('b_ooh', 'hall', -23, c_oohB)
add('g_roar', 'great', -13.5, g_roar); add('g_cheer', 'great', -17, g_cheer); add('g_ooh', 'great', -21.5, g_ooh); add('g_chant', 'great', -20, c_chant)

RATE = {'core': (1, '96k'), 'moment': (2, '112k'), 'room': (2, '80k'), 'hall': (2, '96k'), 'great': (2, '96k')}


def main():
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; M = {'sync': .05, 'f': {}, 's': {}}; bufs = {}
    for name, (spr, lv, mk) in S.items():
        if only and name not in only and spr not in only: continue
        for i, f in enumerate(mk):
            x = np.asarray(f(), float); x = np.nan_to_num(x); ph = mlufs(hp(x, 300, 4)) - mlufs(x)
            if RATE[spr][0] == 2 and x.ndim == 1: x = np.stack([x, x], 1)
            x = x / (np.abs(x).max() + 1e-9) * db(-2.0); k = len(x)   # trim the dead tail
            e = np.abs(x) if x.ndim == 1 else np.abs(x).max(1); k = min(k, int(np.nonzero(e > db(-60))[0][-1]) + int(.02 * SR)); x = fade(x[:k], .0003, min(.05, k / SR / 4)); g = min(lv - mlufs(x), -4.0 + 2.0 if spr == 'core' else 9)   # one-shots never peak above -4 dBFS in the mix
            bufs.setdefault(spr, [])
            b = bufs[spr]; at = (b[-1][1] + b[-1][2] if b else .16); b.append((name, at, k / SR + .06, x)); M['s'].setdefault(name, {'b': spr, 'v': []})['v'].append([round(at, 4), round(k / SR, 3), round(g, 1)])
            pk = -2.0 + g; print(f'{name:11s}{i} {k / SR:5.2f}s  asset {mlufs(x):6.1f}  mix {mlufs(x) + g:6.1f} (want {lv:5.1f}) LUFS-M  peak in mix {pk:6.1f} dB  phone {ph:5.1f} dB{"   <-- hot" if pk > -1 else ""}')
    for spr, b in bufs.items():
        ch, br = RATE[spr]; n = int((b[-1][1] + b[-1][2] + .05) * SR); out = np.zeros((n, ch) if ch == 2 else n); i = int(.05 * SR); out[i:i + 2] = .8
        for name, at, l, x in b: j = int(round(at * SR)); out[j:j + len(x)] += x
        p = os.path.join(OUT, spr + '.mp3'); raw = out.astype(np.float32).tobytes()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, '-joint_stereo', '1', '-map_metadata', '-1', p], input=raw, check=True)
        h = hashlib.sha1(open(p, 'rb').read()).hexdigest()[:8]; M['f'][spr] = ['s4/look/snd/' + spr + '.mp3?v=' + h, round(n / SR, 2)]; print(spr, round(n / SR, 1), 's', os.path.getsize(p) // 1024, 'KB')
    if not only:
        tr = trims(); M['voice'] = tr
        open(os.path.join(ROOT, 'tc/look/40audio_map.js'), 'w').write('/* GENERATED by tools/audio/gen.py: sprite files, [start, length, gain dB] per sound, and the caller\'s per-line level trim (dB) */\nif (window.TOPS_LOOK) window.TOPS_SNDMAP = ' + json.dumps(M, separators=(',', ':')) + ';\n')


def trims():
    """the caller's 340-odd lines were recorded between -16 and -23 LUFS: one trim each so every call lands at the same level"""
    t = {}
    for f in sorted(os.listdir(VO)):
        n = f[:-4]
        if not (n in ('bust', 'gameon', 'gsm', 'lee_180') or (n[0] in 'rs' and n[1:].isdigit()) or (n[:2] == 'gl' and n[2:].isdigit())): continue
        x = take(n); pk = 20 * math.log10(np.abs(x).max() + 1e-9); t[n] = round(min((-17 if n == 'lee_180' else -21) - mlufs(x), 4.0), 1)
    return t


if __name__ == '__main__': main()
