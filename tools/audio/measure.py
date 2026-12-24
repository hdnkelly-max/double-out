#!/usr/bin/env python3
"""Reads the WAVs from tools/audio/mix.js and prints what a listener would: integrated and max momentary/short-term loudness, sample and true
peak, the balance in three bands, and the longest gap under -60 dBFS. python3 tools/audio/measure.py <dir> [sheet.png] [name ...]"""
import sys, os, json, re, subprocess, glob
import numpy as np
d = sys.argv[1]; names = sys.argv[3:]; rows = []
fs = sorted(glob.glob(d + '/*.wav')); fs = [f for f in fs if not names or os.path.basename(f)[:-4] in names]


def rd(f):
    b = open(f, 'rb').read(); return np.frombuffer(b[44:], np.float32).reshape(-1, 2)


print(f"{'scenario':14s} {'LUFS-I':>7s} {'max M':>6s} {'max S':>6s} {'peak':>6s} {'truepk':>6s}  <250 / mid / >4k (dB rel)  quiet")
for f in fs:
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-v', 'verbose', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', r)[-1]); P = float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', r)[-1]); m = [float(x) for x in re.findall(r' M:\s*(-?[\d.]+)', r)]; s = [float(x) for x in re.findall(r' S:\s*(-?[\d.]+)', r)]
    x = rd(f); mo = x.mean(1); sp = np.abs(np.fft.rfft(mo)) ** 2; fr = np.fft.rfftfreq(len(mo), 1 / 48000); tot = sp.sum(); bd = [10 * np.log10(sp[(fr >= a) & (fr < b)].sum() / tot + 1e-12) for a, b in ((0, 250), (250, 4000), (4000, 24000))]
    w = 480; e = np.sqrt((x[:len(x) // w * w].reshape(-1, w * 2) ** 2).mean(1)); q = e < 10 ** (-60 / 20); best = run = 0
    for v in q: run = run + 1 if v else 0; best = max(best, run)
    pk = 20 * np.log10(np.abs(x).max() + 1e-12); print(f"{os.path.basename(f)[:-4]:14s} {I:7.1f} {max(m):6.1f} {max(s):6.1f} {pk:6.1f} {P:6.1f}  {bd[0]:6.1f} {bd[1]:6.1f} {bd[2]:6.1f}   {best * .01:5.2f}s{'  <-- over -1 dBTP' if P > -1 else ''}")
if len(sys.argv) > 2 and sys.argv[2] != '-':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from scipy.signal import spectrogram
    n = len(fs); c = 3; r = (n + c - 1) // c; fig, ax = plt.subplots(r * 2, c, figsize=(c * 6, r * 3.2), squeeze=False, gridspec_kw={'height_ratios': [1, 1.6] * r})
    for i, f in enumerate(fs):
        x = rd(f).mean(1); a, b = ax[i // c * 2][i % c], ax[i // c * 2 + 1][i % c]; t = np.arange(len(x)) / 48000; k = max(1, len(x) // 6000); a.plot(t[::k], x[::k], lw=.4); a.set_ylim(-1, 1); a.set_xlim(0, t[-1]); a.set_title(os.path.basename(f)[:-4], fontsize=8)
        for e in json.load(open(f[:-4] + '.json'))['log']:
            if e['bus'] != 'music' and not e['name'].startswith('glass'): a.axvline(e['t'], color='r', lw=.4); a.text(e['t'], .95 - .22 * (hash(e['name']) % 5), e['name'], fontsize=5)
        ff, tt, S = spectrogram(x, 48000, nperseg=2048, noverlap=512); b.pcolormesh(tt, ff / 1000, 10 * np.log10(S + 1e-11), vmin=-105, vmax=-35, cmap='magma', shading='auto'); b.set_yscale('symlog', linthresh=1); b.set_ylim(0, 16)
    plt.tight_layout(); plt.savefig(sys.argv[2], dpi=60)
