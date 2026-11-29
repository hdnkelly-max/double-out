#!/usr/bin/env python3
"""TOPS walk-on style tracks (S4 LEGENDS): one short original track per walk-on mood, made in code with gen.py's instruments.

    python3 tools/music/walkons.py [out_dir] [style ...]      (default out_dir: s3/music/walkon)

They play when a player's real walk-on song can't (YouTube showed an ad, a phone blocked it, offline): the mood's track instead,
named as itself, never as the song. Each one hits from the first beat (a walk-on has no time for an intro), runs ~22 s, and the
last two bars ring out so a fade at any point sounds deliberate.
  arena  Arena anthem      128 bpm  Dm-Bb-F-C, stomp + clap, supersaw stabs, crowd 'hey!' on the 4
  sing   Terrace singalong 110 bpm  G-D-Em-C, stomp-clap, organ + brass melody a crowd could sing
  rock   Rock riff         140 bpm  E5 riff (E-G-A-E / D-C-B), power chords, driving kit
  beats  Dance floor       124 bpm  Am-F-C-G house: four on the floor, offbeat bass, side-chained chords
  good   Feel-good         116 bpm  C-Am-F-G funk: e-piano, brass stabs, slap-ish bass
  kiwi   Island strum      100 bpm  G-C-D-C, off-beat skank strum, round bass, light kit
"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen import (SR, Mix, master, fade, chord, voice_lead, kick, snare, clap, hat, crash, bass, pluck, organ, epiano, pad,  # noqa: E402
                 supersaw, powerchord, brass, noise, bp, expdec, write_mp3)

BARS = 12


def hey(n=None):
    """A crowd shout: a few detuned band-passed noise bursts with a vowel-ish formant."""
    n = n or int(0.22 * SR)
    x = np.zeros(n)
    for f in (650, 1100, 2400):
        x += bp(noise(n), f * 0.8, f * 1.25) * (1.0 if f == 650 else 0.5)
    return x * expdec(n, 14) * 2.2


def frame(bpm, prog, bars=BARS):
    beat = 60 / bpm
    bar = 4 * beat
    return beat, bar, [prog[i % len(prog)] for i in range(bars)], Mix(bars * bar + 2 * bar)


def ring(M, c, t0, bar, octave=4):
    """The last chord held for two bars so the end (or any fade) lands."""
    for m in voice_lead(chord(c, octave)[1], 64):
        M.add('pad', pad([m], bar * 2, cutoff=2400, att=0.02, vel=1.0), t0)
    M.add('cym', crash(), t0, gain=0.7)
    M.add('kick', kick(punch=1.2), t0, gain=1.0)


def w_arena():
    beat, bar, bars, M = frame(128, ['Dm', 'Bb', 'F', 'C'])
    hook = [(0, 74, 1), (1, 74, .5), (1.5, 76, .5), (2, 77, 1.5), (3.5, 76, .5), (4, 74, 1), (5, 72, 1), (6, 69, 2)]
    for bi, c in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 1)[0] + 12
        for k in range(4):
            M.add('kick', kick(punch=1.3, f0=150, f1=46), t0 + k * beat)
            if k % 2:
                M.add('snare', clap(), t0 + k * beat, gain=1.0)
                M.add('snare', snare(tone=190, bright=1.1), t0 + k * beat, gain=0.5)
            M.add('hat', hat(open_=True, n=int(0.12 * SR)), t0 + k * beat + beat / 2, pan=0.25, gain=0.5)
        if bi % 2 == 1:
            M.add('crowd', hey(), t0 + 3 * beat, pan=-0.2, gain=0.9)
            M.add('crowd', hey(), t0 + 3 * beat + 0.012, pan=0.25, gain=0.8)
        for i in range(8):
            M.add('bass', bass(root, beat / 2 * .85, 'synth', 1.0), t0 + i * beat / 2)
        for at in (0, 1.5, 3):
            for m in voice_lead(chord(c, 4)[1], 65):
                M.add('chords', supersaw(m, beat * .85, .6, cutoff=4800), t0 + at * beat, pan=-.3 if m % 2 else .3)
        half = (bi % 2) * 4
        for at, m, d in hook:
            if half <= at < half + 4 and bi >= 2:
                M.add('lead', supersaw(m + 12, d * beat * .95, .8), t0 + (at - half) * beat, gain=.7)
        if bi % 4 == 0:
            M.add('cym', crash(), t0, gain=.6)
    ring(M, 'Dm', len(bars) * bar, bar)
    mix = M.render({'kick': 1.0, 'snare': .8, 'hat': .5, 'bass': .9, 'chords': .5, 'lead': .6, 'crowd': .55, 'pad': .5, 'cym': .5},
                   {'lead': .4, 'chords': .3, 'crowd': .5, 'snare': .3, 'pad': .4}, rt=2.4, wet=.25)
    return fade(master(mix, .14), fout=1.5)


def w_sing():
    beat, bar, bars, M = frame(110, ['G', 'D', 'Em', 'C'])
    tune = [(0, 71, 1), (1, 71, 1), (2, 74, 1), (3, 71, 1), (4, 69, 2), (6, 67, 2)]
    tune2 = [(0, 71, 1), (1, 72, 1), (2, 74, 1.5), (3.5, 76, .5), (4, 74, 1), (5, 72, 1), (6, 71, 2)]
    for bi, c in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 2)[0]
        for k in range(4):   # terrace stomp-stomp-clap
            M.add('kick', kick(punch=.8, f0=120, f1=50), t0 + k * beat, gain=.9 if k % 2 == 0 else .7)
            if k % 2:
                M.add('snare', clap(), t0 + k * beat, gain=1.0)
        for k, m in enumerate([root, root, root + 7, root + 12]):
            M.add('bass', bass(m, beat * .9, 'round', .9), t0 + k * beat)
        cv = voice_lead(chord(c, 4)[1], 62)
        for at in (0, 1, 2, 3):
            for m in cv:
                M.add('keys', organ(m, beat * .8, .8), t0 + at * beat, pan=-.2)
        mel = tune if (bi // 2) % 2 == 0 else tune2
        half = (bi % 2) * 4
        for at, m, d in mel:
            if half <= at < half + 4:
                M.add('lead', brass([m, m - 12], d * beat * .95, .9), t0 + (at - half) * beat, gain=.8)
        if bi % 4 == 0:
            M.add('cym', crash(), t0, gain=.5)
    ring(M, 'G', len(bars) * bar, bar)
    mix = M.render({'kick': .9, 'snare': .9, 'bass': .9, 'keys': .55, 'lead': .75, 'pad': .5, 'cym': .5},
                   {'lead': .45, 'keys': .45, 'snare': .45, 'pad': .4}, rt=2.2, wet=.28)
    return fade(master(mix, .13), fout=1.5)


def w_rock():
    beat, bar, bars, M = frame(140, ['E5', 'E5', 'G5', 'A5'])
    riff = [(0, 40), (1, 40), (1.5, 43), (2.5, 45), (3, 40)]
    riff2 = [(0, 40), (1, 50), (1.5, 48), (2, 47), (3, 43)]
    for bi, c in enumerate(bars):
        t0 = bi * bar
        for k in range(4):
            M.add('kick', kick(punch=1.1, f0=130, f1=48), t0 + k * beat, gain=1.0 if k in (0, 2) else 0)
            M.add('kick', kick(punch=1.1, f0=130, f1=48), t0 + k * beat + beat / 2, gain=.7 if k == 2 else 0)
            if k % 2:
                M.add('snare', snare(tone=200, bright=1.3), t0 + k * beat, gain=1.0)
            for e in (0, .5):
                M.add('hat', hat(n=int(.06 * SR)), t0 + (k + e) * beat, pan=.3, gain=.45)
        r = riff if bi % 2 == 0 else riff2
        for at, m in r:
            M.add('gtr', powerchord(m, beat * .45, 1.0), t0 + at * beat, pan=-.35)
            M.add('gtr', powerchord(m, beat * .45, .9), t0 + at * beat + .011, pan=.35)
            M.add('bass', bass(m - 12, beat * .45, 'pick', 1.0), t0 + at * beat)
        if bi % 4 == 0:
            M.add('cym', crash(), t0, gain=.7)
    ring(M, 'E5', len(bars) * bar, bar, octave=3)
    mix = M.render({'kick': 1.0, 'snare': .85, 'hat': .5, 'gtr': .75, 'bass': .9, 'pad': .6, 'cym': .55},
                   {'snare': .3, 'gtr': .15, 'pad': .3}, rt=1.4, wet=.18)
    return fade(master(mix, .14), fout=1.5)


def w_beats():
    beat, bar, bars, M = frame(124, ['Am', 'F', 'C', 'G'])
    duck = np.ones(M.n)
    for bi, c in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 1)[0] + 12
        for k in range(4):
            M.add('kick', kick(punch=1.2, f0=140, f1=45), t0 + k * beat)
            i = int((t0 + k * beat) * SR)
            L = int(beat * .55 * SR)
            duck[i:i + L] = np.minimum(duck[i:i + L], .25 + .75 * (np.arange(min(L, M.n - i)) / L) ** 1.6)
            if k % 2:
                M.add('snare', clap(), t0 + k * beat, gain=.85)
            M.add('hat', hat(open_=True, n=int(.14 * SR)), t0 + k * beat + beat / 2, pan=.2, gain=.6)
            M.add('bass', bass(root, beat * .4, 'synth', 1.0), t0 + k * beat + beat / 2)
        cv = voice_lead(chord(c, 4)[1] + [chord(c, 4)[1][0] + 12], 66)
        for at in (0, .75, 1.5, 2.5, 3.25):
            for m in cv:
                M.add('chords', supersaw(m, beat * .45, .55, cutoff=3800 + 120 * bi), t0 + at * beat, pan=-.25 if m % 2 else .25)
        if bi % 4 == 0:
            M.add('cym', crash(), t0, gain=.45)
    ring(M, 'Am', len(bars) * bar, bar)
    mix = M.render({'kick': 1.0, 'snare': .7, 'hat': .55, 'bass': .9, 'chords': .6, 'pad': .5, 'cym': .45},
                   {'chords': .35, 'snare': .3, 'pad': .4}, rt=2.0, duck=(duck, ('chords', 'bass', 'pad')), wet=.22)
    return fade(master(mix, .14), fout=1.5)


def w_good():
    beat, bar, bars, M = frame(116, ['C', 'Am', 'F', 'G'])
    for bi, c in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 2)[0]
        for k in range(4):
            M.add('kick', kick(punch=.9), t0 + k * beat, gain=.95 if k in (0, 2) else 0)
            if k % 2:
                M.add('snare', snare(tone=220, bright=1.0), t0 + k * beat, gain=.85)
            for e in (0, .5):
                M.add('hat', hat(n=int(.05 * SR)), t0 + (k + e) * beat, pan=.3, gain=.5 if e == 0 else .35)
        for at, m in ((0, root), (.75, root + 12), (1.5, root + 7), (2, root), (2.75, root + 10), (3.5, root + 12)):
            M.add('bass', bass(m, beat * .35, 'pick', 1.0), t0 + at * beat)
        cv = voice_lead(chord(c, 4)[1], 64)
        for at in (.5, 1.5, 2.5, 3.5):
            for m in cv:
                M.add('keys', epiano(m, beat * .4, .8), t0 + at * beat, pan=-.25)
        if bi % 2 == 1:
            for at in (2.5, 3):
                M.add('horns', brass(voice_lead(chord(c, 4)[1], 70), beat * .35, 1.0), t0 + at * beat, gain=.8)
        if bi % 4 == 0:
            M.add('cym', crash(), t0, gain=.45)
    ring(M, 'C', len(bars) * bar, bar)
    mix = M.render({'kick': .95, 'snare': .8, 'hat': .5, 'bass': .95, 'keys': .6, 'horns': .7, 'pad': .5, 'cym': .45},
                   {'keys': .35, 'horns': .35, 'snare': .3, 'pad': .4}, rt=1.6, wet=.22)
    return fade(master(mix, .13), fout=1.5)


def w_kiwi():
    beat, bar, bars, M = frame(100, ['G', 'C', 'D', 'C'])
    for bi, c in enumerate(bars):
        t0 = bi * bar
        root = chord(c, 2)[0]
        for k in range(4):
            M.add('kick', kick(punch=.6, f0=110, f1=50), t0 + k * beat, gain=.85 if k in (0, 2) else 0)
            if k % 2:
                M.add('snare', snare(tone=240, bright=.8), t0 + k * beat, gain=.6)
            M.add('hat', hat(n=int(.05 * SR)), t0 + k * beat + beat / 2, pan=.3, gain=.45)
        for at, m in ((0, root), (1, root + 7), (1.5, root + 9), (2, root + 12), (3, root + 7)):
            M.add('bass', bass(m, beat * .8, 'round', .95), t0 + at * beat)
        cv = voice_lead(chord(c, 4)[1], 64)
        for k in range(4):   # the skank: an off-beat strum, a little down-up spread
            for j, m in enumerate(cv):
                M.add('gtr', pluck(m, beat * .3, .6, .7), t0 + k * beat + beat / 2 + j * .008, pan=.3)
            for j, m in enumerate(reversed(cv)):
                M.add('gtr', pluck(m + 12, beat * .2, .5, .35), t0 + k * beat + .75 * beat + j * .006, pan=-.3)
        if bi % 4 == 0:
            M.add('cym', crash(), t0, gain=.4)
    ring(M, 'G', len(bars) * bar, bar)
    mix = M.render({'kick': .9, 'snare': .7, 'hat': .5, 'bass': 1.0, 'gtr': .7, 'pad': .5, 'cym': .4},
                   {'gtr': .35, 'snare': .35, 'pad': .4}, rt=1.5, wet=.22)
    return fade(master(mix, .12), fout=1.5)


STYLES = {'arena': w_arena, 'sing': w_sing, 'rock': w_rock, 'beats': w_beats, 'good': w_good, 'kiwi': w_kiwi}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 's3/music/walkon'
    which = sys.argv[2:] or list(STYLES)
    os.makedirs(out, exist_ok=True)
    for name in which:
        x = STYLES[name]()
        p = os.path.join(out, name + '.mp3')
        write_mp3(x, p)
        print(f'{name}: {x.shape[1] / SR:.1f} s, peak {np.abs(x).max():.2f}, rms {np.sqrt((x ** 2).mean()):.3f}, {os.path.getsize(p) // 1024} KB')
