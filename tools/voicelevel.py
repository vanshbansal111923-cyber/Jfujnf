"""Keeps the voice at one steady loudness from start to end, inside the lines as well as between them.
level(y, sr) -> y       soft words are lifted, loud ones held back; pauses are not pumped up
report(y, sr) -> dict   every phrase compared with the middle one; `ok` must be True"""
import numpy as np
H = .02                                                    # step of the measurement in seconds
def _env(y, sr):
    h = int(H * sr); n = len(y) // h
    return np.mean(y[:n * h].reshape(n, h) ** 2, 1) + 1e-12
def _phrase(e, win):                                       # loudness of the speech around each step, in dB (pauses do not count)
    gate = e > np.percentile(e, 95) * 10 ** (-32 / 10); k = np.hanning(int(win / H) | 1)
    num = np.convolve(e * gate, k, "same"); den = np.convolve(gate.astype(float), k, "same")
    return 10 * np.log10(np.where(den > .6, num / np.maximum(den, .6), 1e-12)), gate
def level(y, sr, wins=(.9, .9, .4), keep=.15, up=12, down=8):   # keep = how much of the natural loud/soft difference stays
    y = np.asarray(y, np.float64)
    if len(y) < sr // 4: return y.astype(np.float32)
    for win in wins:                                       # two slow passes for phrases, one short pass for single words
        e = _env(y, sr); p, gate = _phrase(e, win); mid = np.median(p[gate]); g = np.clip((mid - p) * (1 - keep), -down, up); t = np.arange(len(e)); g = np.interp(t, t[gate], g[gate])
        k = np.hanning(int(min(.24, win / 2.5) / H) | 1); k /= k.sum(); g = np.convolve(np.pad(g, len(k) // 2, "edge"), k, "valid"); y = y * 10 ** (np.interp(np.arange(len(y)) / sr, (t + .5) * H, g) / 20)
    pk = np.abs(y); c = .80
    return np.where(pk > c, np.sign(y) * (c + (1 - c) * np.tanh((pk - c) / (1 - c))), y).astype(np.float32)
def report(y, sr, limit=4.0):
    e = _env(np.asarray(y, np.float64), sr); gate = e > np.percentile(e, 95) * 10 ** (-32 / 10); i = np.nonzero(gate)[0]; cut = np.nonzero(np.diff(i) > .12 / H)[0]; seg = [q for q in np.split(i, cut + 1) if len(q) * H >= .16]; R = []
    for q in seg:
        for part in np.array_split(q, max(1, round(len(q) * H / .7))): v = np.sort(e[part])[::-1]; R.append((round(float(part[0] * H), 1), 10 * np.log10(v[:max(1, int(len(v) * .5))].mean())))
    if not R: return {"phrases": 0, "too_quiet_at": [], "ok": True}
    d = np.array([r[1] for r in R]); mid = np.median(d); quiet = [(t, round(float(x - mid), 1)) for t, x in R if x - mid < -limit]
    return {"phrases": len(R), "quietest_dB": round(float(d.min() - mid), 1), "loudest_dB": round(float(d.max() - mid), 1), "too_quiet_at": quiet, "ok": not quiet}
