#!/usr/bin/env python3
"""Generate the sound-bar spectrum file for one song.

Usage:  python3 tools/make-eq.py song.mp3 YOUTUBE_VIDEO_ID
Output: eq/YOUTUBE_VIDEO_ID.bin

Needs ffmpeg and numpy. File format: 2 header bytes (bands = 32, frames per second = 25),
then 32 bytes (0-255) per frame, one per band, from low to high frequency.
"""
import subprocess, sys
import numpy as np

SR, HOP, N, B, FPS = 22050, 882, 2048, 32, 25

def gen(mp3, out):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    win = np.hanning(N)
    nf = max(1, (len(x) - N) // HOP + 1)
    freqs = np.fft.rfftfreq(N, 1 / SR)
    edges = np.geomspace(50, 9000, B + 1)              # 32 log-spaced bands, 50 Hz to 9 kHz
    idx = [np.where((freqs >= edges[i]) & (freqs < edges[i + 1]))[0] for i in range(B)]
    M = np.zeros((nf, B), dtype=np.float32)
    for f in range(nf):
        s = np.abs(np.fft.rfft(x[f * HOP:f * HOP + N] * win))
        for b in range(B):
            ii = idx[b]
            M[f, b] = s[ii].mean() if len(ii) else s[int(np.searchsorted(freqs, edges[b]))]
    M = np.log1p(M * 8)
    lo, hi = np.percentile(M, 5, axis=0), np.percentile(M, 98, axis=0)   # normalise each band
    M = np.clip((M - lo) / np.maximum(hi - lo, 1e-6), 0, 1) ** 1.4
    open(out, "wb").write(bytes([B, FPS]) + (M * 255).astype(np.uint8).tobytes())
    print(out, nf, "frames,", round(len(x) / SR, 1), "s of audio")

if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    gen(sys.argv[1], f"eq/{sys.argv[2]}.bin")
