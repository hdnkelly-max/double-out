#!/usr/bin/env python3
"""TOPS venue music (S4 LEGENDS): one original track per venue, made entirely in code (no samples, no licences).

    python3 tools/music/gen.py [out_dir] [venue ...]      (default out_dir: s3/music, every venue)

Each track is rendered with numpy/scipy synthesis (PolyBLEP oscillators, Karplus-Strong plucks, FM keys, drawbar organ,
noise drums, a convolution reverb), mastered to about -15 LUFS-ish RMS with a soft limiter, and written as
<venue>.mp3 (32 kHz joint stereo, ~64 kbps) with ffmpeg. The seed is fixed, so a rebuild gives the same file.

  pub     The Kauri Arms: a bar-band blues shuffle (organ, clean guitar, walking bass, brushes), 96 bpm swung
  club    Club night: a soul-funk groove (electric piano, slap-ish bass, horn stabs), 104 bpm
  opens   The Opens: driving indie rock (power chords, 8th-note bass, open hats), 128 bpm
  dpnz    The DPNZ Tour: deep house (four on the floor, plucked chords, side-chained pad), 122 bpm
  tt      Trans-Tasman: synthwave (gated snare, arpeggios, big pads, a lead line), 112 bpm
  palace  The Palace: a stadium anthem (supersaw hook, claps, build and drop), 128 bpm
"""
import os, sys, subprocess, numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve

SR = 32000
RNG = np.random.default_rng(4242)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


# ---------------- oscillators ----------------
def _phase(f, n, vib=0.0, vib_rate=5.5, f_end=None):
    t = np.arange(n) / SR
    fr = np.full(n, float(f)) if f_end is None else f * (f_end / f) ** (t / max(t[-1], 1e-9))
    if vib:
        fr = fr * (1 + vib * np.sin(2 * np.pi * vib_rate * t))
    ph = np.cumsum(fr / SR)
    return ph, fr / SR


def _blep(t, dt):
    y = np.zeros_like(t)
    a = t < dt
    x = t[a] / dt[a]
    y[a] = x + x - x * x - 1
    b = t > 1 - dt
    x = (t[b] - 1) / dt[b]
    y[b] = x * x + x + x + 1
    return y


def saw(f, n, **k):
    ph, dt = _phase(f, n, **k)
    t = ph % 1.0
    return 2 * t - 1 - _blep(t, dt)


def square(f, n, pw=0.5, **k):
    ph, dt = _phase(f, n, **k)
    t = ph % 1.0
    s = np.where(t < pw, 1.0, -1.0)
    s += _blep(t, dt)
    s -= _blep((t + 1 - pw) % 1.0, dt)
    return s


def sine(f, n, **k):
    ph, _ = _phase(f, n, **k)
    return np.sin(2 * np.pi * ph)


def noise(n):
    return RNG.uniform(-1, 1, n)


def lp(x, fc, order=2):
    return sosfilt(butter(order, min(fc, SR * 0.45) / (SR / 2), 'low', output='sos'), x)


def hp(x, fc, order=2):
    return sosfilt(butter(order, fc / (SR / 2), 'high', output='sos'), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo / (SR / 2), min(hi, SR * 0.45) / (SR / 2)], 'band', output='sos'), x)


def env(n, a=0.005, d=0.1, s=0.7, r=0.08, hold=None):
    """ADSR over n samples; hold = gate length in samples (default n - release)."""
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    g = n - R if hold is None else min(hold, n)
    e = np.zeros(n)
    i = 0
    seg = min(A, g)
    e[:seg] = np.linspace(0, 1, seg, endpoint=False) if seg else 0
    i = seg
    seg = min(D, max(0, g - i))
    e[i:i + seg] = np.linspace(1, s, seg, endpoint=False)
    i += seg
    e[i:g] = s
    lvl = e[g - 1] if g > 0 else 0
    e[g:n] = lvl * np.linspace(1, 0, n - g) ** 1.5
    return e


def expdec(n, rate):
    return np.exp(-np.arange(n) / SR * rate)


# ---------------- instruments (mono) ----------------
def kick(n=None, punch=1.0, f0=140, f1=46):
    n = n or int(0.45 * SR)
    t = np.arange(n) / SR
    fr = f1 + (f0 - f1) * np.exp(-t * 28)
    ph = np.cumsum(fr / SR)
    body = np.sin(2 * np.pi * ph) * np.exp(-t * 7.5)
    click = hp(noise(n), 2500) * np.exp(-t * 400) * 0.25 * punch
    return np.tanh((body + click) * 1.6) * 0.9


def snare(n=None, tone=190, bright=1.0):
    n = n or int(0.32 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * tone * t) * np.exp(-t * 26) * 0.6
    nz = bp(noise(n), 1200, 7500) * np.exp(-t * 15) * bright
    return (body + nz) * 0.8


def clap(n=None):
    n = n or int(0.35 * SR)
    t = np.arange(n) / SR
    e = np.zeros(n)
    for k, d in enumerate((0, 0.011, 0.022)):
        i = int(d * SR)
        e[i:] += np.exp(-(t[: n - i]) * 180) * (0.8 + 0.1 * k)
    e += np.exp(-t * 18) * 0.5 * (t > 0.03)
    return bp(noise(n), 900, 3800) * e * 0.9


def hat(open_=False, n=None):
    n = n or int((0.28 if open_ else 0.06) * SR)
    t = np.arange(n) / SR
    metal = sum(square(f, n) for f in (3150, 4150, 5270, 6400)) * 0.15
    x = hp(noise(n) * 0.7 + metal, 7000)
    return x * np.exp(-t * (9 if open_ else 70)) * 0.35


def brush(n=None):
    n = n or int(0.22 * SR)
    t = np.arange(n) / SR
    e = np.minimum(1, t / 0.03) * np.exp(-t * 12)
    return bp(noise(n), 1800, 6500) * e * 0.35


def crash(n=None):
    n = n or int(2.2 * SR)
    t = np.arange(n) / SR
    metal = sum(square(f, n) for f in (2920, 3711, 4553, 5820, 7301)) * 0.1
    return hp(noise(n) * 0.6 + metal, 4500) * np.exp(-t * 2.2) * 0.3


def bass(m, dur, kind='round', vel=1.0):
    n = int(dur * SR)
    f = hz(m)
    if kind == 'sub':
        x = sine(f, n) + 0.15 * np.tanh(3 * sine(f * 2, n))
        return x * env(n, 0.004, 0.08, 0.85, 0.05) * vel * 0.8
    if kind == 'slap':
        x = lp(saw(f, n), 1800) * expdec(n, 6) + 0.4 * sine(f, n)
        x += hp(noise(n), 2000) * np.exp(-np.arange(n) / SR * 120) * 0.4
        return x * env(n, 0.002, 0.15, 0.55, 0.04) * vel * 0.7
    if kind == 'pick':   # rock: brighter, a bit of grit
        x = np.tanh(1.8 * lp(saw(f, n) + 0.5 * square(f, n), 1400))
        return x * env(n, 0.003, 0.12, 0.7, 0.04) * vel * 0.55
    if kind == 'synth':
        x = lp(saw(f, n) + 0.6 * square(f * 0.5, n), 900)
        return x * env(n, 0.003, 0.1, 0.75, 0.05) * vel * 0.6
    # round finger bass (pub / club)
    x = lp(saw(f, n), 650) * 0.7 + sine(f, n) * 0.6
    return x * env(n, 0.006, 0.18, 0.6, 0.06) * vel * 0.7


def pluck(m, dur, bright=0.5, vel=1.0):
    """Karplus-Strong string (clean electric / acoustic guitar)."""
    n = int(dur * SR)
    f = hz(m)
    N = max(2, int(round(SR / f)))
    exc = np.zeros(n)
    burst = lp(noise(N), 1500 + 6000 * bright)
    exc[:N] = burst
    g = 0.996 - 0.004 * (1 - bright)
    a = np.zeros(N + 2)
    a[0] = 1
    a[N] = -g * 0.5
    a[N + 1] = -g * 0.5
    y = lfilter([1.0], a, exc)
    y = hp(y, 80)
    return y * env(n, 0.001, 0.05, 1.0, 0.06) * vel * 0.9


def organ(m, dur, vel=1.0, leslie=6.2):
    n = int(dur * SR)
    f = hz(m)
    t = np.arange(n) / SR
    bars = ((0.5, 0.6), (1, 1.0), (2, 0.7), (3, 0.35), (4, 0.4), (6, 0.15), (8, 0.2))
    x = sum(w * sine(f * h, n, vib=0.003, vib_rate=leslie) for h, w in bars)
    x *= 1 + 0.18 * np.sin(2 * np.pi * leslie * t)
    x += 0.15 * hp(noise(n), 3000) * np.exp(-t * 120)   # key click
    return np.tanh(x * 0.55) * env(n, 0.006, 0.05, 0.9, 0.06) * vel * 0.5


def epiano(m, dur, vel=1.0):
    n = int(dur * SR)
    f = hz(m)
    t = np.arange(n) / SR
    idx = (1.6 + 1.5 * vel) * np.exp(-t * 3.2)
    mod = np.sin(2 * np.pi * f * t)
    x = np.sin(2 * np.pi * f * t + idx * mod)
    tine = np.sin(2 * np.pi * f * 7.0 * t) * np.exp(-t * 18) * 0.25
    trem = 1 + 0.12 * np.sin(2 * np.pi * 4.5 * t)
    return (x + tine) * trem * env(n, 0.002, 0.9, 0.35, 0.18) * vel * 0.45


def pad(ms, dur, cutoff=1800, vel=1.0, att=0.6):
    n = int(dur * SR)
    x = np.zeros(n)
    for m in ms:
        for det in (-0.09, 0.0, 0.08):
            x += saw(hz(m + det), n, vib=0.002, vib_rate=0.7 + abs(det) * 4)
    x = lp(x / (3 * len(ms)), cutoff, 2)
    return x * env(n, att, 0.5, 0.85, min(0.8, dur * 0.3)) * vel * 0.9


def supersaw(m, dur, vel=1.0, cutoff=5200):
    n = int(dur * SR)
    x = np.zeros(n)
    for det in (-0.19, -0.11, -0.05, 0.0, 0.05, 0.11, 0.19):
        x += saw(hz(m + det), n)
    x = lp(x / 7, cutoff, 2)
    return x * env(n, 0.01, 0.2, 0.8, 0.12) * vel * 0.55


def powerchord(m, dur, vel=1.0, mute=False):
    n = int(dur * SR)
    x = saw(hz(m), n) + saw(hz(m + 7), n) + 0.6 * saw(hz(m + 12), n)
    x = lp(np.tanh(x * 3.2), 3200 if not mute else 1500, 2)
    e = env(n, 0.003, 0.08 if mute else 0.3, 0.25 if mute else 0.7, 0.05)
    return x * e * vel * 0.32


def brass(ms, dur, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(saw(hz(m), n, vib=0.004, vib_rate=5.2) for m in ms) / len(ms)
    bright = lp(x, 3800) * np.exp(-t * 7)
    dark = lp(x, 1200)
    return (bright + dark * 0.7) * env(n, 0.02, 0.12, 0.6, 0.08) * vel * 0.55


def arp_pluck(m, dur, vel=1.0, cutoff=2600):
    n = int(dur * SR)
    x = lp(square(hz(m), n, pw=0.35) + 0.5 * saw(hz(m), n), cutoff)
    return x * env(n, 0.002, 0.12, 0.15, 0.06) * vel * 0.35


def riser(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    nz = noise(n)
    x = np.zeros(n)
    blocks = 48   # a rising band-pass sweep, block by block (overlapping, cross-faded)
    L = n // blocks
    win = np.hanning(2 * L)
    for j in range(blocks):
        kk = (j + 0.5) / blocks
        s0 = max(0, j * L - L // 2)
        seg = bp(nz[s0:s0 + 2 * L], 300 + 4500 * kk ** 2, 900 + 9000 * kk ** 2)
        x[s0:s0 + len(seg)] += seg * win[:len(seg)]
    sw = saw(200, n, f_end=1600) * 0.15
    return (x * 0.5 + sw) * k ** 2 * 0.5


# ---------------- mixer ----------------
class Mix:
    def __init__(self, seconds):
        self.n = int(seconds * SR) + SR * 3
        self.bus = {}

    def add(self, bus, x, at, pan=0.0, gain=1.0):
        if x is None:
            return
        i = int(at * SR)
        if i >= self.n:
            return
        x = x[: self.n - i] * gain
        L, R = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        b = self.bus.setdefault(bus, np.zeros((2, self.n)))
        b[0, i:i + len(x)] += x * L * 1.414
        b[1, i:i + len(x)] += x * R * 1.414

    def render(self, levels, sends, rt=1.6, duck=None, wet=0.22):
        out = np.zeros((2, self.n))
        verb_in = np.zeros((2, self.n))
        for k, b in self.bus.items():
            g = levels.get(k, 1.0)
            if duck is not None and k in duck[1]:
                b = b * duck[0]
            out += b * g
            verb_in += b * g * sends.get(k, 0.0)
        ir_n = int(rt * SR)
        t = np.arange(ir_n) / SR
        ir = np.stack([lp(noise(ir_n), 6000) * np.exp(-t * 6.9 / rt), lp(noise(ir_n), 6000) * np.exp(-t * 6.9 / rt)])
        ir[:, : int(0.012 * SR)] = 0   # pre-delay
        ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
        wetsig = np.stack([fftconvolve(verb_in[0], ir[0])[: self.n], fftconvolve(verb_in[1], ir[1])[: self.n]])
        return out + wetsig * wet


def master(x, target_rms=0.12):
    x = x - x.mean(axis=1, keepdims=True)
    x = hp(x, 30) if x.ndim == 1 else np.stack([hp(x[0], 30), hp(x[1], 30)])
    rms = np.sqrt((x ** 2).mean())
    x *= target_rms / max(rms, 1e-9)
    x = np.tanh(x * 1.25) / np.tanh(1.25)          # soft limiter
    pk = np.abs(x).max()
    if pk > 0.97:
        x *= 0.97 / pk
    return x


def fade(x, fin=0.02, fout=3.0):
    n = x.shape[1]
    a, b = int(fin * SR), int(fout * SR)
    x[:, :a] *= np.linspace(0, 1, a)
    x[:, n - b:] *= np.linspace(1, 0, b) ** 2
    return x


# ---------------- music helpers ----------------
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '9': (0, 4, 7, 10, 14),
        'm9': (0, 3, 7, 10, 14), '13': (0, 4, 10, 14, 21), 'sus2': (0, 2, 7), 'sus4': (0, 5, 7), '5': (0, 7, 12), 'add9': (0, 4, 7, 14), '6': (0, 4, 7, 9)}


def chord(name, octave=4):
    for r in sorted(NOTE, key=len, reverse=True):
        if name.startswith(r):
            root, q = NOTE[r], name[len(r):]
            base = 12 * (octave + 1) + root
            return base, [base + i for i in QUAL[q]]
    raise ValueError(name)


def voice_lead(notes, centre=64):
    """Move each chord tone by octaves towards a centre so changes stay close."""
    out = []
    for m in notes:
        while m > centre + 6:
            m -= 12
        while m < centre - 6:
            m += 12
        out.append(m)
    return sorted(out)


# ---------------- the tracks ----------------
def track_pub():
    bpm, swing = 96, 0.62
    beat = 60 / bpm
    bar = 4 * beat
    # 12-bar blues in A: intro 4, head 12 x2, solo 12, head 12, tag 4 -> 56 bars
    blues = ['A7', 'D7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7']
    form = [('intro', ['A7', 'D7', 'A7', 'E7'])] + [('head', blues)] * 2 + [('solo', blues), ('head', blues), ('tag', ['A7', 'D7', 'A7', 'A7'])]
    bars = [(sec, c) for sec, cs in form for c in cs]
    M = Mix(len(bars) * bar)
    sw = lambda i8: (i8 // 2) * beat + (i8 % 2) * beat * swing   # swung 8ths
    scale = [57, 60, 62, 63, 64, 67, 69, 72, 74, 75, 76, 79, 81]   # A blues
    for bi, (sec, c) in enumerate(bars):
        t0 = bi * bar
        root, tones = chord(c, 2)
        # walking bass: root, 3rd/5th, 6th, chromatic approach to the next root
        nxt = chord(bars[(bi + 1) % len(bars)][1], 2)[0]
        walk = [root, root + 4, root + 7, root + 9] if bi % 2 == 0 else [root, root + 7, root + 9, nxt - 1 if nxt > root else nxt + 1]
        for k, m in enumerate(walk):
            M.add('bass', bass(m, beat * 0.92, 'round', 0.95 if k == 0 else 0.8), t0 + k * beat)
        # drums: brushes on the shuffle, kick on 1/3, snare (soft) on 2/4
        for k in range(4):
            M.add('kick', kick(punch=0.4, f0=110, f1=52), t0 + k * beat, gain=0.75 if k % 2 == 0 else 0.0)
            if k % 2:
                M.add('snare', snare(tone=210, bright=0.7), t0 + k * beat, gain=0.55)
        for i8 in range(8):
            M.add('hat', brush(), t0 + sw(i8), pan=0.3, gain=0.8 if i8 % 2 == 0 else 0.5)
        # organ: comping chords on 2 and the "and" of 3 (swung), held in the tag
        ov = voice_lead(chord(c, 4)[1], 62)
        hits = [(beat, beat * 0.9), (sw(5), beat * 1.2)] if sec != 'tag' else [(0, bar * 0.98)]
        for at, d in hits:
            for m in ov:
                M.add('keys', organ(m, d, 0.8), t0 + at, pan=-0.25)
        # guitar: a shuffle figure (root-5 / root-6) on the low strings in the head, fills in the solo
        groot = chord(c, 3)[0]
        if sec in ('head', 'intro', 'tag'):
            for i8 in range(8):
                m2 = groot + (7 if (i8 // 2) % 2 == 0 else 9)
                for m in (groot, m2):
                    M.add('gtr', pluck(m, beat * 0.45, 0.35, 0.55), t0 + sw(i8), pan=0.35)
        if sec == 'solo':
            rng = np.random.default_rng(bi)
            pos = int(rng.integers(3, 9))
            for i8 in range(8):
                if rng.random() < 0.72:
                    pos = int(np.clip(pos + rng.choice([-2, -1, -1, 1, 1, 2]), 0, len(scale) - 1))
                    M.add('lead', pluck(scale[pos] + 12, beat * 0.6, 0.75, 0.75), t0 + sw(i8), pan=-0.1)
        if bi % 12 == 0 or sec == 'intro' and bi == 0:
            M.add('cym', crash(), t0, pan=0.2, gain=0.35)
    mix = M.render({'bass': 1.0, 'kick': 0.9, 'snare': 0.8, 'hat': 0.9, 'keys': 0.55, 'gtr': 0.6, 'lead': 0.75, 'cym': 0.5},
                   {'keys': 0.5, 'gtr': 0.35, 'lead': 0.45, 'snare': 0.3, 'hat': 0.2}, rt=1.3, wet=0.22)
    return fade(master(mix), fout=4.0)


def track_club():
    bpm = 104
    beat = 60 / bpm
    bar = 4 * beat
    verse = ['Em9', 'A13', 'Em9', 'A13']
    chorus = ['Cmaj7', 'Bm7', 'Am7', 'D9']
    form = [('intro', verse)] + [('verse', verse)] * 2 + [('chorus', chorus)] * 2 + [('verse', verse)] * 2 + [('break', ['Cmaj7', 'Bm7', 'Am7', 'Am7'])] + [('chorus', chorus)] * 3 + [('outro', verse)]
    bars = [(sec, c) for sec, cs in form for c in cs]
    M = Mix(len(bars) * bar)
    s16 = beat / 4
    groove = [0, None, 7, None, 10, None, 12, 10, None, 7, None, 0, None, 3, 5, None]   # syncopated 16th bass
    for bi, (sec, c) in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 2)[0]
        for k, iv in enumerate(groove):
            if iv is not None and sec != 'break':
                M.add('bass', bass(root + iv, s16 * (1.8 if k in (0, 6) else 0.9), 'slap', 0.95 if k == 0 else 0.75), t0 + k * s16)
        # drums
        for k in range(16):
            sw = (k % 2) * s16 * 0.12
            if k in (0, 10) or (k == 7 and bi % 2):
                M.add('kick', kick(punch=0.8), t0 + k * s16 + sw)
            if k in (4, 12):
                M.add('snare', snare(tone=200), t0 + k * s16)
            if sec != 'intro' or bi % 4 > 1:
                M.add('hat', hat(open_=(k == 14)), t0 + k * s16 + sw, pan=0.25, gain=0.9 if k % 4 == 0 else 0.55)
        # electric piano: off-beat stabs
        ev = voice_lead(chord(c, 4)[1], 64)
        for at in ((1.5 * beat), (2.75 * beat), (3.5 * beat)) if sec != 'break' else ((0,)):
            for m in ev:
                M.add('keys', epiano(m, beat * (0.6 if sec != 'break' else 3.8), 0.75), t0 + at, pan=-0.2)
        # horns: stabs on the chorus
        if sec == 'chorus':
            hv = voice_lead(chord(c, 4)[1][:3], 70)
            for at, d in ((0, beat * 0.4), (beat * 2.5, beat * 0.35)):
                M.add('horn', brass(hv, d, 0.85), t0 + at, pan=0.3)
        if bi % 8 == 0:
            M.add('cym', crash(), t0, gain=0.3)
    mix = M.render({'bass': 1.0, 'kick': 0.9, 'snare': 0.75, 'hat': 0.8, 'keys': 0.7, 'horn': 0.6, 'cym': 0.4},
                   {'keys': 0.35, 'horn': 0.4, 'snare': 0.25}, rt=1.1, wet=0.2)
    return fade(master(mix), fout=3.5)


def track_opens():
    bpm = 128
    beat = 60 / bpm
    bar = 4 * beat
    verse = ['D5', 'A5', 'B5', 'G5']
    chorus = ['G5', 'D5', 'A5', 'B5']
    form = [('intro', verse)] + [('verse', verse)] * 2 + [('pre', ['E5', 'G5', 'E5', 'A5'])] + [('chorus', chorus)] * 2 + [('verse', verse)] * 2 + [('chorus', chorus)] * 2 + [('bridge', ['B5', 'G5', 'D5', 'A5'])] * 2 + [('chorus', chorus)] * 2 + [('end', ['D5'])]
    bars = [(sec, c) for sec, cs in form for c in cs]
    M = Mix(len(bars) * bar)
    e8 = beat / 2
    lead = [2, 2, 4, 6, 4, 2, 1, 2]   # scale degrees (D major) for a chorus hook
    dmaj = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78]
    for bi, (sec, c) in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 2)[0]
        groot = chord(c, 3)[0]
        loud = sec in ('chorus', 'bridge')
        if sec == 'end':
            M.add('gtr', powerchord(groot, bar * 2, 1.0), t0)
            M.add('bass', bass(root, bar * 1.8, 'pick'), t0)
            M.add('cym', crash(), t0, gain=0.6)
            M.add('kick', kick(), t0)
            continue
        for i in range(8):
            M.add('bass', bass(root, e8 * 0.9, 'pick', 0.9 if i % 2 == 0 else 0.75), t0 + i * e8)
            if sec != 'intro' or bi >= 2:
                M.add('gtr', powerchord(groot, e8 * (0.95 if loud else 0.6), 0.95 if loud else 0.7, mute=not loud), t0 + i * e8, pan=-0.45)
                M.add('gtr', powerchord(groot + 12 if loud else groot, e8 * (0.95 if loud else 0.6), 0.6, mute=not loud), t0 + i * e8 + 0.012, pan=0.45)
        for k in range(8):
            if k in (0, 3, 4) or (loud and k == 6):
                M.add('kick', kick(), t0 + k * e8)
            if k in (2, 6):
                M.add('snare', snare(tone=185, bright=1.1), t0 + k * e8)
            M.add('hat', hat(open_=loud and k % 2 == 1), t0 + k * e8, pan=0.3, gain=0.75 if k % 2 == 0 else 0.55)
        if sec == 'chorus':
            ph = bi % 2
            for i, d in enumerate(lead):
                m = dmaj[min(len(dmaj) - 1, d + (2 if ph else 0))]
                M.add('lead', pluck(m, e8 * 0.95, 0.85, 0.8) + 0.4 * np.tanh(2 * pluck(m + 12, e8 * 0.95, 0.9, 0.5)), t0 + i * e8, pan=0.1)
        if sec in ('chorus', 'pre') and bi % 4 == 0:
            M.add('cym', crash(), t0, gain=0.5)
    mix = M.render({'bass': 0.95, 'kick': 1.0, 'snare': 0.9, 'hat': 0.7, 'gtr': 0.75, 'lead': 0.6, 'cym': 0.5},
                   {'snare': 0.3, 'lead': 0.35, 'gtr': 0.12}, rt=1.4, wet=0.2)
    return fade(master(mix, 0.13), fout=2.5)


def track_dpnz():
    bpm = 122
    beat = 60 / bpm
    bar = 4 * beat
    prog = ['Am7', 'Fmaj7', 'Cmaj7', 'G6']
    form = [('intro', prog)] * 2 + [('groove', prog)] * 4 + [('break', prog)] * 2 + [('drop', prog)] * 4 + [('outro', prog)] * 2
    bars = [(sec, c) for sec, cs in form for c in cs]
    total = len(bars) * bar
    M = Mix(total)
    duck = np.ones(M.n)
    s16 = beat / 4
    for bi, (sec, c) in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 1)[0] + 12
        drums = sec not in ('break',)
        for k in range(4):
            if drums:
                M.add('kick', kick(punch=1.0, f0=130, f1=48), t0 + k * beat)
                i = int((t0 + k * beat) * SR)
                L = int(beat * 0.45 * SR)
                duck[i:i + L] = np.minimum(duck[i:i + L], 0.35 + 0.65 * (np.arange(min(L, M.n - i)) / L) ** 1.6)
            if drums and sec != 'intro':
                M.add('hat', hat(open_=True, n=int(0.18 * SR)), t0 + k * beat + beat / 2, pan=0.2, gain=0.7)
            if drums and k % 2 == 1 and sec in ('groove', 'drop'):
                M.add('snare', clap(), t0 + k * beat, gain=0.7)
        if drums:
            for k in range(16):
                if k % 2 == 1 and sec in ('groove', 'drop', 'outro'):
                    M.add('perc', hat(n=int(0.04 * SR)), t0 + k * s16, pan=-0.35, gain=0.35)
        # bass: off-beat sub pattern
        if sec != 'break' and not (sec == 'intro' and bi < 4):
            for at, iv in ((beat * 0.5, 0), (beat * 1.5, 0), (beat * 2.5, 12), (beat * 3.25, 7), (beat * 3.5, 0)):
                M.add('bass', bass(root + iv, beat * 0.35, 'sub', 0.9), t0 + at)
        # plucked chords: a syncopated rhythm
        cv = voice_lead(chord(c, 4)[1], 66)
        rhythm = (0, 3, 6, 10, 12) if sec in ('drop', 'groove') else (0, 6)
        for k in rhythm:
            for m in cv:
                M.add('keys', arp_pluck(m, s16 * 2.2, 0.8, cutoff=2200 if sec != 'drop' else 3200), t0 + k * s16, pan=-0.15)
        # pad under everything (side-chained)
        M.add('pad', pad(cv, bar * 1.02, cutoff=1400 if sec != 'break' else 2200, att=0.4), t0)
        if sec == 'break' and bi % 4 == 3:
            M.add('fx', riser(bar), t0)
        if sec == 'drop' and bi % 4 == 0:
            M.add('cym', crash(), t0, gain=0.35)
    mix = M.render({'kick': 1.0, 'hat': 0.6, 'snare': 0.6, 'perc': 0.6, 'bass': 1.0, 'keys': 0.55, 'pad': 0.55, 'fx': 0.5, 'cym': 0.4},
                   {'keys': 0.45, 'pad': 0.4, 'snare': 0.3, 'fx': 0.4}, rt=2.0, duck=(duck, ('pad', 'keys', 'bass')), wet=0.24)
    return fade(master(mix, 0.13), fout=5.0)


def track_tt():
    bpm = 112
    beat = 60 / bpm
    bar = 4 * beat
    prog = ['Am', 'F', 'C', 'G']
    form = [('intro', prog)] + [('verse', prog)] * 2 + [('chorus', prog)] * 2 + [('verse', prog)] * 2 + [('chorus', prog)] * 2 + [('bridge', ['F', 'G', 'Em', 'Am'])] + [('chorus', prog)] * 2 + [('outro', prog)]
    bars = [(sec, c) for sec, cs in form for c in cs]
    M = Mix(len(bars) * bar)
    s16 = beat / 4
    melody = {0: [(0, 76, 2), (2, 74, 1), (3, 72, 1), (4, 74, 4)], 1: [(0, 72, 2), (2, 77, 2), (4, 76, 4)], 2: [(0, 76, 2), (2, 79, 2), (4, 79, 2), (6, 81, 2)], 3: [(0, 79, 3), (3, 76, 1), (4, 74, 4)]}
    for bi, (sec, c) in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 2)[0]
        for i in range(8):
            M.add('bass', bass(root, beat / 2 * 0.85, 'synth', 0.9 if i % 2 == 0 else 0.7), t0 + i * beat / 2)
        tones = chord(c, 4)[1]
        arp = [tones[0], tones[1], tones[2], tones[1] + 12, tones[2], tones[1], tones[0] + 12, tones[2]]
        for k in range(16):
            M.add('arp', arp_pluck(arp[k % 8], s16 * 0.9, 0.7, cutoff=2400 if sec != 'chorus' else 3400), t0 + k * s16, pan=0.35 if k % 2 else -0.35)
        M.add('pad', pad(voice_lead(tones, 64), bar * 1.02, cutoff=2200, att=0.25), t0)
        for k in range(4):
            if k % 2 == 0 or (sec == 'chorus' and k == 3):
                M.add('kick', kick(punch=0.9, f0=120, f1=50), t0 + k * beat)
            if k % 2 == 1:
                g = snare(tone=170, bright=1.2)
                M.add('snare', g, t0 + k * beat)
        for k in range(8):
            M.add('hat', hat(), t0 + k * beat / 2, pan=0.2, gain=0.5)
        if sec in ('chorus', 'bridge'):
            for at, m, d in melody[bi % 4]:
                M.add('lead', supersaw(m, d * beat / 2 * 0.95, 0.8, cutoff=4200), t0 + at * beat / 2, pan=0.0)
        if sec == 'chorus' and bi % 4 == 0:
            M.add('cym', crash(), t0, gain=0.4)
    mix = M.render({'bass': 0.9, 'arp': 0.55, 'pad': 0.6, 'kick': 0.95, 'snare': 0.85, 'hat': 0.6, 'lead': 0.55, 'cym': 0.45},
                   {'snare': 0.65, 'pad': 0.35, 'arp': 0.35, 'lead': 0.45}, rt=2.4, wet=0.26)   # the 80s gated-snare sheen
    return fade(master(mix, 0.12), fout=4.0)


def track_palace():
    bpm = 128
    beat = 60 / bpm
    bar = 4 * beat
    prog = ['Gm', 'Eb', 'Bb', 'F']
    form = [('intro', prog)] * 2 + [('build', prog)] * 2 + [('drop', prog)] * 4 + [('break', prog)] * 2 + [('build', prog)] + [('drop', prog)] * 4 + [('outro', prog)]
    bars = [(sec, c) for sec, cs in form for c in cs]
    total = len(bars) * bar
    M = Mix(total)
    duck = np.ones(M.n)
    hook = [(0, 74, 1.5), (1.5, 74, 0.5), (2, 77, 1), (3, 74, 1), (4, 72, 1.5), (5.5, 70, 0.5), (6, 72, 2)]   # in beats per 2 bars
    hook2 = [(0, 74, 1.5), (1.5, 74, 0.5), (2, 79, 1), (3, 77, 1), (4, 74, 2), (6, 72, 1), (7, 70, 1)]
    bi_build = 0
    for bi, (sec, c) in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 1)[0] + 12
        tones = chord(c, 4)[1]
        if sec == 'build':
            bi_build += 1
        drop = sec == 'drop'
        if sec in ('drop', 'outro') or (sec == 'build'):
            for k in range(4):
                if sec == 'build' and bi % 4 == 3:
                    for q in range(4 if k < 2 else 8):   # the snare roll into the drop
                        M.add('snare', snare(tone=200, bright=1.2), t0 + k * beat + q * beat / (4 if k < 2 else 8), gain=0.3 + 0.15 * k)
                    continue
                M.add('kick', kick(punch=1.2, f0=150, f1=47), t0 + k * beat, gain=1.0 if drop else 0.7)
                if drop:
                    i = int((t0 + k * beat) * SR)
                    L = int(beat * 0.5 * SR)
                    duck[i:i + L] = np.minimum(duck[i:i + L], 0.3 + 0.7 * (np.arange(min(L, M.n - i)) / L) ** 1.5)
                if k % 2 == 1:
                    M.add('snare', clap(), t0 + k * beat, gain=0.9 if drop else 0.5)
                M.add('hat', hat(open_=True, n=int(0.16 * SR)), t0 + k * beat + beat / 2, pan=0.25, gain=0.6)
        if drop or sec == 'outro':
            for i in range(8):
                M.add('bass', bass(root, beat / 2 * 0.8, 'synth', 1.0), t0 + i * beat / 2)
        # big chords: pad in the intro/break, supersaw stabs in the drop
        cv = voice_lead(tones, 65)
        if drop:
            for at in (0, 1.5, 3):
                for m in cv:
                    M.add('chords', supersaw(m, beat * 0.9, 0.6, cutoff=4500), t0 + at * beat, pan=-0.3 if m % 2 else 0.3)
        else:
            M.add('pad', pad(cv + [cv[0] + 12], bar * 1.02, cutoff=1600 + 400 * bi_build, att=0.5, vel=1.1), t0)
        # the hook: piano-ish pluck in the intro/break, supersaw in the drop
        mel = hook if (bi % 4) < 2 else hook2
        if sec in ('intro', 'break', 'drop', 'build'):
            half = (bi % 2) * 4
            for at, m, d in mel:
                if half <= at < half + 4:
                    when = t0 + (at - half) * beat
                    if drop:
                        M.add('lead', supersaw(m + 12, d * beat * 0.95, 0.9), when, gain=0.8)
                        M.add('lead', supersaw(m, d * beat * 0.95, 0.6), when, gain=0.5)
                    elif sec != 'build':
                        M.add('lead', epiano(m, d * beat * 1.4, 0.9), when, gain=0.9)
                        M.add('lead', pluck(m + 12, d * beat, 0.8, 0.6), when, gain=0.27)
        if sec == 'build' and bi % 4 == 2:
            M.add('fx', riser(bar * 2), t0)
        if drop and bi % 4 == 0:
            M.add('cym', crash(), t0, gain=0.6)
    mix = M.render({'kick': 1.0, 'snare': 0.75, 'hat': 0.55, 'bass': 0.9, 'chords': 0.5, 'pad': 0.6, 'lead': 0.6, 'fx': 0.55, 'cym': 0.5},
                   {'lead': 0.45, 'chords': 0.3, 'pad': 0.4, 'snare': 0.3, 'fx': 0.5}, rt=2.6, duck=(duck, ('chords', 'pad', 'bass')), wet=0.25)
    return fade(master(mix, 0.13), fout=4.0)


TRACKS = {'pub': track_pub, 'club': track_club, 'opens': track_opens, 'dpnz': track_dpnz, 'tt': track_tt, 'palace': track_palace}


def write_mp3(x, path):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', 'pipe:0',
                    '-codec:a', 'libmp3lame', '-b:a', '64k', '-joint_stereo', '1', path], input=pcm, check=True)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 's3/music'
    which = sys.argv[2:] or list(TRACKS)
    os.makedirs(out, exist_ok=True)
    for name in which:
        x = TRACKS[name]()
        p = os.path.join(out, name + '.mp3')
        write_mp3(x, p)
        print(f'{name}: {x.shape[1] / SR:.1f} s, peak {np.abs(x).max():.2f}, rms {np.sqrt((x ** 2).mean()):.3f}, {os.path.getsize(p) // 1024} KB')
