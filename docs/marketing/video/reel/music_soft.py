"""Soft background music for Engage videos, generated from scratch (no samples, no existing melody).

usage: music_soft.py OUT.wav SECONDS [piano|ambient] [BPM]
Warm FM electric piano and slow pads over a plain I-vi-IV-V chord loop. No drums, no sharp attacks.
"""
import sys, wave
import numpy as np

OUT, DUR = sys.argv[1], float(sys.argv[2])
STYLE = sys.argv[3] if len(sys.argv) > 3 else 'piano'
BPM = float(sys.argv[4]) if len(sys.argv) > 4 else 72
SR = 48000
N = int(SR * (DUR + 3))
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(11)
beat = 60 / BPM
bar = 4 * beat
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# Cmaj7 | Am7 | Fmaj7 | G(add9), close voicings so the chords glide
PROG = [[48, 52, 55, 59], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 57, 59]]


def add(sig, start, pan=0.0, gain=1.0):
    s = int(start * SR)
    if s >= N:
        return
    e = min(N, s + len(sig))
    seg = sig[: e - s] * gain
    L[s:e] += seg * np.sqrt(0.5 * (1 - pan))
    R[s:e] += seg * np.sqrt(0.5 * (1 + pan))


def ep(f, dur, vel):
    """Soft FM electric piano: gentle attack, bright start that mellows quickly."""
    n = int(dur * SR); t = np.arange(n) / SR
    idx = 1.0 * np.exp(-t * 5)
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    y += 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 7)
    env = np.exp(-t * 1.5)
    a = int(0.02 * SR); env[:a] *= np.linspace(0, 1, a) ** 1.5
    r = int(0.25 * SR); env[-r:] *= np.linspace(1, 0, r)
    return y * env * vel


def pad(freqs, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.zeros(n)
    for f in freqs:
        for det in (-0.07, 0.07):
            ff = f * 2 ** (det / 12)
            y += np.sin(2 * np.pi * ff * t + rng.uniform(0, 6.28)) + 0.18 * np.sin(4 * np.pi * ff * t)
    a = int(1.4 * SR); r = int(1.8 * SR)
    env = np.ones(n); env[:a] = np.linspace(0, 1, a) ** 2; env[-r:] *= np.linspace(1, 0, r) ** 2
    return y * env / (len(freqs) * 2)


i = 0; t0 = 0.0
while t0 < DUR + 1:
    ch = PROG[i % 4]
    # warm pad under the whole chord
    add(pad([hz(m + 12) for m in ch], bar + 2.2), t0, gain=0.22 if STYLE == 'piano' else 0.34)
    # soft root note
    n = int((bar + 0.6) * SR); tb = np.arange(n) / SR
    bass = np.sin(2 * np.pi * hz(ch[0] - 12) * tb) * np.exp(-tb * 0.9)
    bass[: int(0.03 * SR)] *= np.linspace(0, 1, int(0.03 * SR))
    add(bass, t0, gain=0.10)
    if STYLE == 'piano':
        # slow rolled chord, then a gentle two-note answer
        for k, m in enumerate(ch):
            add(ep(hz(m + 12), 2.6, 0.16), t0 + k * 0.045, pan=-0.2 + 0.13 * k)
        for k, (m, off) in enumerate(((ch[2] + 24, 2 * beat), (ch[3] + 24, 3 * beat))):
            add(ep(hz(m), 1.8, 0.09), t0 + off, pan=0.25)
    else:
        add(ep(hz(ch[3] + 24), 3.0, 0.07), t0 + 1.5 * beat, pan=0.2)
        add(ep(hz(ch[1] + 24), 3.0, 0.06), t0 + 3 * beat, pan=-0.2)
    t0 += bar; i += 1

# smooth room reverb: convolve with a decaying noise impulse (different for each ear)
def reverb(x, secs=1.9, wet=0.34):
    n = int(secs * SR); tt = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-tt / 0.55)
    ir[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    y = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]
    y /= max(1e-9, np.abs(y).max()) / max(1e-9, np.abs(x).max())
    return x * (1 - wet * 0.4) + y * wet

L = reverb(L); R = reverb(R)
L = L[: int(DUR * SR)]; R = R[: int(DUR * SR)]
fi = int(0.8 * SR); fo = int(1.6 * SR)
for c in (L, R):
    c[:fi] *= np.linspace(0, 1, fi); c[-fo:] *= np.linspace(1, 0, fo) ** 1.5
m = max(np.abs(L).max(), np.abs(R).max()); L /= m * 1.1; R /= m * 1.1
data = (np.stack([L, R], 1) * 32767).astype('<i2')
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
print('ok', STYLE, DUR)
