"""sounds.py: makes the kit's sound effects with plain maths, so they are free to use and need no download.
  python tools/sounds.py            makes sounds/*.wav (mix.py does this by itself the first time)
  python tools/sounds.py --list     names, length and what they are for
Own sounds: put an mp3 or wav into sounds/my/ and use its file name (without .mp3) in sounds.json."""
import sys
import kit
from kit import KIT
np = kit.need("numpy")
SR = 48000; OUT = KIT / "sounds"; TAU = 2 * np.pi
T = lambda s: np.arange(int(s * SR)) / SR
def noise(s, seed=1): return np.random.default_rng(seed).standard_normal(int(s * SR))
def band(x, lo, hi, soft=.35):
    """keeps only the frequencies lo..hi, with soft edges"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-3; X *= np.exp(-np.clip(np.log(lo / f), 0, None) ** 2 / soft ** 2) * np.exp(-np.clip(np.log(f / hi), 0, None) ** 2 / soft ** 2); return np.fft.irfft(X, len(x))
def swept(s, centre, width, seed=1):
    """wind: noise whose pitch moves. centre(k) in Hz for k = 0..1, width in octaves"""
    N, h = 1024, 256; x = np.pad(noise(s, seed), N); w = np.hanning(N); out = np.zeros(len(x) + N); f = np.fft.rfftfreq(N, 1 / SR) + 1
    for i in range(0, len(x) - N, h): k = min(1, max(0, (i - N / 2) / (s * SR))); out[i:i + N] += np.fft.irfft(np.fft.rfft(x[i:i + N] * w) * np.exp(-(np.log2(f / centre(k)) / width) ** 2)) * w
    return out[N:N + int(s * SR)]
def tone(f, s, decay, phase=0): return np.sin(TAU * f * T(s) + phase) * np.exp(-T(s) / decay)
def drop(f0, f1, s, fall, decay): t = T(s); return np.sin(TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-t / fall)) / SR) * np.exp(-t / decay)
def hit(s, lo, hi, decay, seed=1): return band(noise(s, seed), lo, hi) * np.exp(-T(s) / decay)
def add(s, *parts):
    y = np.zeros(int(s * SR))
    for at, gain, x in parts:
        i = int(at * SR); n = min(len(x), len(y) - i); x = x / (np.abs(x).max() + 1e-9)
        if n > 0: y[i:i + n] += x[:n] * gain
    return y
def bell(f, s, decay, seed=0): return sum(g * tone(f * r, s, decay * d, seed + r) for r, g, d in ((1, 1, 1), (2.0, .45, .6), (2.76, .30, .45), (5.40, .16, .22), (.5, .12, 1.1)))
def grains(s, n, lo, hi, size, fade, seed=3):
    r = np.random.default_rng(seed); y = np.zeros(int(s * SR))
    for i in range(n):
        at = s * .92 * r.random() ** 1.7; f = np.exp(r.uniform(np.log(lo), np.log(hi))); q = size * r.uniform(.5, 1.5); x = tone(f, q * 6, q) + .5 * tone(f * 1.83, q * 6, q * .6) + .35 * hit(q * 6, f * .7, f * 3, q * .3, i + 5); k = int(at * SR); m = min(len(x), len(y) - k); y[k:k + m] += x[:m] * np.exp(-at / fade) * r.uniform(.3, 1)
    return y
def whoosh(): s = .50; k = T(s) / s; return swept(s, lambda k: 350 + 2300 * np.sin(np.pi * min(1, k * 1.05)) ** 2, .85, 2) * np.sin(np.pi * k ** .8) ** 2.2
def swish(): s = .24; k = T(s) / s; return swept(s, lambda k: 1400 + 3600 * k, .7, 4) * np.sin(np.pi * k ** .7) ** 2
def pop(): s = .16; t = T(s); f = 380 + 900 * (1 - np.exp(-t / .012)); return add(s, (0, 1, np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / .030)), (0, .35, hit(.03, 900, 5000, .004)))
def ding(): return bell(1568, 1.5, .42)
def thud(): return add(.42, (0, 1, np.tanh(2 * drop(210, 78, .42, .030, .085))), (0, .75, hit(.2, 140, 1300, .028, 6)), (0, .22, hit(.05, 1200, 4000, .005, 7)))   # some middle tones, so that phones can play it too
def boom(): s = 1.7; return add(s, (0, 1, np.tanh(4 * drop(150, 50, s, .07, .42))), (0, .85, hit(s, 90, 900, .30, 8)), (0, .35, hit(.12, 500, 3000, .02, 9)))
def crack(): return add(.55, (0, 1, hit(.12, 700, 7000, .010, 11)), (.022, .7, hit(.10, 1000, 8000, .008, 12)), (.060, .5, hit(.10, 600, 5000, .012, 13)), (.115, .35, hit(.10, 900, 6000, .010, 14)), (0, .75, drop(170, 60, .3, .02, .06)), (.05, .25, grains(.5, 26, 700, 4200, .006, .16, 15)))
def debris(): return grains(1.6, 95, 380, 3600, .010, .55, 21)
def crash():
    s = 1.9; metal = sum(tone(f, 1.4, d, f) for f, d in ((317, .30), (523, .24), (811, .20), (1190, .16), (1733, .12), (2417, .09), (3370, .06)))
    return np.tanh(1.5 * add(s, (0, 1, drop(130, 40, .9, .05, .22)), (0, .85, hit(1.2, 200, 7000, .11, 31)), (.015, .40, metal), (.03, .35, hit(1.5, 1200, 9000, .30, 32)), (.10, .45, grains(1.7, 80, 500, 4500, .011, .5, 33))))
def tap(): return add(.12, (0, 1, tone(820, .12, .014)), (0, .6, tone(1690, .12, .009)), (0, .45, hit(.03, 1500, 6000, .003, 41)))
def knock(): k = add(.16, (0, 1, tone(310, .16, .028)), (0, .5, tone(690, .16, .016)), (0, .35, hit(.04, 700, 3500, .004, 42))); return add(.62, (0, 1, k), (.17, .9, k), (.34, 1, k))
def click(): return add(.09, (0, 1, tone(2350, .03, .0035) + .7 * tone(3900, .03, .0025)), (.045, .7, tone(1900, .03, .004) + .6 * tone(3300, .03, .003)))
def riser(): s = 1.6; t = T(s); k = t / s; f = 110 * 2 ** (2.6 * k ** 1.4); ph = TAU * np.cumsum(f) / SR; return (swept(s, lambda k: 300 * 2 ** (4.2 * k), .9, 51) / 60 + .30 * (np.sin(ph) + .5 * np.sin(2 * ph + 1) + .3 * np.sin(3.01 * ph)) * (1 + .3 * np.sin(TAU * (6 + 10 * k) * t))) * k ** 2.0
def sparkle(): return add(1.1, *[(a, g, bell(f, .8, .16)) for a, g, f in ((0, .7, 2093), (.055, .8, 2637), (.11, 1, 3136), (.175, .8, 4186), (.25, .5, 5274))])
def door():
    s = .75; t = T(s); f = 95 + 70 * np.sin(np.pi * t / s); saw = (np.cumsum(f) / SR % 1) * 2 - 1; creak = band(saw * (1 + .5 * noise(s, 61) * .3), 480, 1900) * np.sin(np.pi * t / s) ** 1.5
    return add(1.0, (0, .8, click()), (.05, .30, creak), (.80, .8, drop(180, 80, .2, .02, .04)))
def slide(): s = .42; k = T(s) / s; rough = 1 + .5 * band(noise(s, 71), 18, 45) * 6; return band(noise(s, 72), 650, 2600) * np.clip(rough, 0, 2.2) * np.sin(np.pi * k ** .55) ** 1.4
def steps(): return add(1.15, *[(i * .27, 1 if i % 2 else .85, add(.14, (0, 1, drop(210 - 25 * (i % 2), 90, .14, .012, .028)), (0, .35, hit(.09, 900, 3500, .012, 80 + i)))) for i in range(4)])
def boing(): s = .75; t = T(s); f = 210 * (1 + .42 * np.sin(TAU * 11 * t) * np.exp(-t / .22)) * (1 + .25 * t); ph = TAU * np.cumsum(f) / SR; return (np.sin(ph) + .4 * np.sin(2 * ph) + .22 * np.sin(3 * ph)) * np.exp(-t / .22)
def engine():
    s = 2.6; t = T(s); k = t / s; f = 62 + 26 * k + 3 * np.sin(TAU * 5.1 * t); ph = TAU * np.cumsum(f) / SR; m = sum(np.sin(ph * n + n * n) / n ** .8 for n in (1, 2, 3, 4, 6, 8)); return (np.tanh(m) * .7 + band(noise(s, 91), 150, 1600) * .9 * (1 + .35 * np.sin(ph))) * (.12 + .88 * k ** 2.2)
def alarm(): s = 1.2; t = T(s); f = np.where((t * 2.5).astype(int) % 2 == 0, 880, 660); ph = TAU * np.cumsum(f) / SR; return np.tanh(2 * np.sin(ph)) * .8
# name: (maker, loudness in dB used when sounds.json gives none, what it is for)
ALL = {"whoosh": (whoosh, -14, "something big flies past, a fast camera move"), "swish": (swish, -16, "an arm, a page, a small quick move"), "pop": (pop, -9, "something appears, a lid comes off"), "ding": (ding, -13, "right answer, idea, bell"), "thud": (thud, -7, "something heavy is put down"), "boom": (boom, -5, "a very big thing lands, a reveal"), "crack": (crack, -7, "floor or wall breaks"), "debris": (debris, -15, "pieces falling after a crash"), "crash": (crash, -2, "THE hit"), "tap": (tap, -11, "finger on a table, button"), "knock": (knock, -11, "three knocks"), "click": (click, -12, "switch, watch, lock"), "riser": (riser, -14, "tension before the hit (use \"until\")"), "sparkle": (sparkle, -17, "a twinkle, magic, a sly look"), "door": (door, -12, "a door opens"), "slide": (slide, -15, "something is pushed over a table"), "steps": (steps, -15, "four steps"), "boing": (boing, -13, "a jump, a silly bounce"), "engine": (engine, -13, "a bus or car comes closer, 2.6 s"), "alarm": (alarm, -18, "two-tone alarm")}
def make(name):
    y = ALL[name][0](); y = y - y.mean(); n = int(.0015 * SR); m = int(.02 * SR); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m); return y / np.abs(y).max() * .98
def ensure():
    for n in ALL:
        if not (OUT / f"{n}.wav").exists(): kit.write_wav(OUT / f"{n}.wav", make(n), SR)
if __name__ == "__main__":
    if "--list" not in sys.argv:
        for n in ALL: kit.write_wav(OUT / f"{n}.wav", make(n), SR)
        print(f"made {len(ALL)} sounds in {OUT.relative_to(KIT)}/")
    for n, (f, g, w) in ALL.items(): print(f"  {n:<9}{len(make(n)) / SR:4.1f} s   {g:>4} dB   {w}")
