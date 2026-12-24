"""TOPS sound library (look, 24 Dec): the building blocks. Everything is made in code with numpy/scipy; the only recordings used are the crowd
takes that already ship in assets/voice (Lee's), re-layered into reactions by gen.py. No downloads, no licences."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter

SR = 44100


def T(d):
    return np.arange(int(round(d * SR))) / SR


def db(x):
    return 10 ** (x / 20)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, min(hi, SR * .49)], 'band', fs=SR, output='sos'), x, axis=0)


def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR * .49), 'low', fs=SR, output='sos'), x, axis=0)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x, axis=0)


def fade(x, a=.002, b=.02):
    n = len(x); y = x.copy(); na = max(1, int(a * SR)); nb = min(n, max(1, int(b * SR)))
    ra = .5 - .5 * np.cos(np.pi * np.arange(na) / na); rb = .5 + .5 * np.cos(np.pi * np.arange(nb) / nb)
    if y.ndim > 1: ra = ra[:, None]; rb = rb[:, None]
    y[:na] *= ra[:n]; y[n - nb:] *= rb
    return y


def place(buf, x, at, g=1.0, pan=0.0):
    """mix x into buf at a time (s); stereo buf with a mono x is panned (constant power)"""
    i = int(round(at * SR)); n = min(len(x), len(buf) - i)
    if n <= 0: return buf
    if buf.ndim == 2 and x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        buf[i:i + n, 0] += x[:n] * g * np.cos(a) * 1.414; buf[i:i + n, 1] += x[:n] * g * np.sin(a) * 1.414
    else:
        buf[i:i + n] += x[:n] * g
    return buf


def modes(d, fs, amps, decs, rng=None, jit=0.0):
    """a struck body: decaying partials (decs = seconds to -60 dB)"""
    t = T(d); y = np.zeros(len(t))
    for f, a, k in zip(fs, amps, decs):
        if rng is not None and jit: f *= 1 + rng.uniform(-jit, jit); a *= 1 + rng.uniform(-jit, jit) * 3
        y += a * np.sin(2 * np.pi * f * t) * np.exp(-6.9 * t / k)
    return y


def saw(f, vib=None):
    """band-limited saw from a frequency track (PolyBLEP)"""
    dt = f / SR; ph = np.cumsum(dt) % 1.0; y = 2 * ph - 1
    a = ph < dt; x = ph[a] / dt[a]; y[a] -= x + x - x * x - 1
    b = ph > 1 - dt; x = (ph[b] - 1) / dt[b]; y[b] -= x * x + x + x + 1
    return y


def svf(x, fc, q=.7):
    """a time-varying low-pass (state variable, Chamberlin, two times oversampled by repetition)"""
    lo = np.zeros(len(x)); l = b = 0.0; f = 2 * np.sin(np.pi * np.clip(fc, 20, SR * .22) / (2 * SR)); d = 1 / q
    for i in range(len(x)):
        for _ in range(2):
            h = x[i] - l - d * b; b += f[i] * h; l += f[i] * b
        lo[i] = l
    return lo


def ir(rt, d=None, pre=.012, bright=6500, dark=2200, seed=1, er=8, erspan=.045, width=1.0):
    """a stereo room: early reflections and a tail whose top end dies first"""
    r = np.random.default_rng(seed); d = d or rt * 1.1; n = int(d * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for ch in (0, 1):
        w = r.standard_normal(n); hiq = lp(w, bright, 1) * np.exp(-6.9 * t / (rt * .55)); loq = lp(w, dark, 1) * np.exp(-6.9 * t / rt) * 1.4
        y = (hiq * .6 + loq); i0 = int(pre * SR); y[:i0] = 0; k = int(.02 * SR); y[i0:i0 + k] *= np.linspace(0, 1, k)[:max(0, len(y[i0:i0 + k]))]
        out[:, ch] = y
    m = out.mean(1, keepdims=True); out = m + (out - m) * width
    e = np.zeros((n, 2))
    for i in range(er):
        at = pre * .5 + r.uniform(.2, 1) * erspan; j = int(at * SR)
        if j < n: e[j, r.integers(0, 2)] += r.choice([-1, 1]) * (1 - at / (erspan * 1.6)) * .9
    out = out / np.sqrt((out ** 2).sum() / 2) ; e = e / max(1e-9, np.sqrt((e ** 2).sum() / 2))
    y = out * .8 + e * .6; return hp(y, 120, 1)


def verb(x, room, wet=.25, dry=1.0, tail=None):
    if x.ndim == 1: x = np.stack([x, x], 1)
    n = len(x) + (len(room) if tail is None else int(tail * SR)); w = np.stack([fftconvolve(x[:, c], room[:, c])[:n] for c in (0, 1)], 1)
    if len(w) < n: w = np.pad(w, ((0, n - len(w)), (0, 0)))
    w *= wet; w[:len(x)] += x * dry; return w


# ---------------- instruments ----------------
def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def brass(m, d, vel=1.0, rng=None, voices=4, bright=1.0):
    """a small section on one note: detuned saws, a lip scoop, a low-pass that opens with the attack, late vibrato"""
    rng = rng or np.random.default_rng(int(m * 7)); t = T(d); y = np.zeros(len(t)); f0 = hz(m)
    env = np.minimum(1, t / .035) * (.72 + .28 * np.exp(-t / .16)); rel = min(.16, d * .3); env *= np.clip((d - t) / rel, 0, 1) ** 1.3
    for v in range(voices):
        det = 2 ** (rng.uniform(-7, 7) / 1200); on = rng.uniform(0, .012); scoop = 2 ** (-(.7 + rng.uniform(0, .5)) * np.exp(-np.maximum(0, t - on) / .02) / 12)
        vib = 1 + .0035 * np.clip((t - .3) / .4, 0, 1) * np.sin(2 * np.pi * (5.2 + rng.uniform(-.4, .4)) * t + rng.uniform(0, 6))
        y += saw(f0 * det * scoop * vib) * np.clip((t - on) / .01, 0, 1)
    y /= voices; fc = (f0 * 1.6 + 700 + (3800 * bright) * vel * env ** 1.4 * (1 + .9 * np.exp(-t / .07)))
    y = svf(y, fc, .72); y = y + .25 * bp(y, 1100, 1900, 1)
    return y * env * vel


def bell(m, d, vel=1.0, br=1.0):
    """a small brass bell: warm strike, few high partials"""
    f = hz(m); y = modes(d, [f, 2.0 * f, 3.01 * f, 4.2 * f, 5.43 * f], [1, .42 * br, .2 * br, .1 * br, .05 * br], [d * 1.0, d * .6, d * .38, d * .2, d * .12])
    k = T(d); return (y + .12 * np.exp(-k / .0016) * np.sin(2 * np.pi * f * 6.7 * k)) * vel * np.minimum(1, k / .0012)


def boom(d=1.4, f0=95, f1=38, vel=1.0):
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t / .055); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (d * .24))
    r = np.random.default_rng(5); c = lp(r.standard_normal(len(t)), 900) * np.exp(-t / .02) * .5
    return np.tanh((y + c) * 1.3) * vel


def timp(m, d=1.2, vel=1.0, seed=0):
    f = hz(m); r = np.random.default_rng(seed); t = T(d); y = modes(d, [f, f * 1.5, f * 1.99, f * 2.44, f * 2.9], [1, .55, .35, .2, .1], [d, d * .8, d * .6, d * .45, d * .3])
    return (y + lp(r.standard_normal(len(t)), 1400) * np.exp(-t / .012) * .5) * vel * np.minimum(1, t / .002)


def cymbal(d=2.2, vel=1.0, seed=3, rise=None):
    """a crash: dense inharmonic partials plus high noise; rise = swell time instead of a strike"""
    r = np.random.default_rng(seed); t = T(d); y = np.zeros(len(t))
    for _ in range(46):
        f = 10 ** r.uniform(np.log10(900), np.log10(11000)); y += np.sin(2 * np.pi * f * t + r.uniform(0, 6.3)) * r.uniform(.2, 1) * np.exp(-t / (d * r.uniform(.12, .3) * (3000 / (f + 1500)) ** .3))
    y = y / 12 + hp(r.standard_normal(len(t)), 5200) * .45 * np.exp(-t / (d * .16)); e = np.minimum(1, t / .003) if not rise else np.where(t < rise, (t / rise) ** 2.4, np.exp(-(t - rise) / .12))
    return hp(y, 500) * e * vel


def shimmer(d, seed=9, base=86, vel=1.0):
    """a falling glitter of small bells (pentatonic), the gold in a win"""
    r = np.random.default_rng(seed); out = np.zeros((int((d + 1.2) * SR), 2)); sc = [0, 2, 4, 7, 9, 12, 14, 16]
    for i in range(int(d * 15)):
        at = r.uniform(0, 1) ** 1.35 * d; place(out, bell(base + sc[r.integers(0, 8)], .8, r.uniform(.2, .7) * (1 - at / d * .7), .5), at, vel * .5, r.uniform(-.85, .85))
    return out


F_O = [(430, 80, 1.0), (820, 90, .5), (2550, 140, .10), (3300, 200, .05)]
F_A = [(720, 90, 1.0), (1180, 100, .55), (2500, 150, .16), (3400, 200, .07)]
F_E = [(480, 80, 1.0), (1750, 110, .42), (2450, 140, .2), (3400, 200, .08)]


def voice(f, form, rng, breath=.05, shout=.0):
    """one throat: a glottal pulse train (rounded saw) through a vowel. f = pitch track"""
    n = len(f); j = 1 + lp(rng.standard_normal(n), 9, 1) * .35 * .02 * 6; g = saw(f * j); g = lp(g, 1200 + 2600 * shout, 1) + rng.standard_normal(n) * breath
    y = np.zeros(n); k = 2 ** (rng.uniform(-1.6, 1.6) / 12)
    for fc, bw, a in form:
        r = np.exp(-np.pi * bw / SR); th = 2 * np.pi * fc * k / SR; y += a * lfilter([(1 - r) * np.sqrt(1 - 2 * r * np.cos(2 * th) + r * r)], [1, -2 * r * np.cos(th), r * r], g)
    return y


def crowd_vowel(d, n, pitch, form, rng, spread=.12, amp=None, width=.95, shout=.4, breath=.06):
    """n people on one vowel: pitch(t, base) gives each one's track; staggered entries, random size and place"""
    out = np.zeros((int((d + .4) * SR), 2)); t = T(d)
    for i in range(n):
        fem = rng.random() < .3; base = rng.uniform(185, 270) if fem else rng.uniform(98, 175); f = pitch(t, base, rng)
        e = np.minimum(1, t / rng.uniform(.03, .09)) * (amp(t) if amp is not None else np.clip((d - t) / .25, 0, 1)); y = voice(f, form, rng, breath, shout) * e
        far = rng.uniform(0, 1); y = lp(y, 6500 - 3800 * far, 1); place(out, y, abs(rng.normal(0, spread)), (1 - .65 * far) * rng.uniform(.5, 1), rng.uniform(-width, width))
    return out / np.sqrt(n)


def clap(rng):
    """one pair of hands: a very short burst through two hand-sized resonances"""
    d = .055; t = T(d); w = rng.standard_normal(len(t)) * np.exp(-t / rng.uniform(.0016, .0042)); f1 = rng.uniform(750, 1500); f2 = f1 * rng.uniform(1.7, 2.6)
    y = bp(w, f1 * .75, f1 * 1.3, 1) + .6 * bp(w, f2 * .8, min(9000, f2 * 1.25), 1) + .1 * w
    return y / (np.abs(y).max() + 1e-9)


def applause(d, n, rng, build=.15, hold=.5, width=.95, far=.5):
    """n people clapping at their own pace, joining over `build` and leaving after `hold` of the length"""
    out = np.zeros((int((d + .15) * SR), 2)); bank = [clap(rng) for _ in range(28)]
    for i in range(n):
        rate = rng.uniform(3.6, 5.4); t = abs(rng.normal(0, build)); end = d * min(1, hold + rng.exponential((1 - hold) * .4)); g = rng.uniform(.3, 1) ; fr = rng.uniform(0, far); pan = rng.uniform(-width, width); mine = [lp(bank[rng.integers(0, 28)], 9000 - 7000 * fr, 1) for _ in range(4)]
        while t < end:
            tail = 1 if t < end * .7 else .8; place(out, mine[rng.integers(0, 4)], t, g * (1 - .6 * fr) * tail * rng.uniform(.75, 1.05), pan); t += rng.normal(1 / rate, .014)
    return out / np.sqrt(n)
