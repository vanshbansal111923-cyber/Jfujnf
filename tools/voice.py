"""voice.py: turns films/NAME/script.json into voice.wav + timing.json (line times, word times, mouth for every picture)
  python tools/voice.py NAME                          free voice on your own computer (Kokoro)
  python tools/voice.py NAME --engine elevenlabs      ElevenLabs. Needs ELEVENLABS_API_KEY in your environment; uses your credits
  python tools/voice.py --download                    gets the free Kokoro voices, once (about 354 MB)
  python tools/voice.py --list                        names of the free voices
  python tools/voice.py --try am_puck bf_emma --text "What if your dog could talk?"      little samples to choose from"""
import argparse, hashlib, json, os, re, subprocess, sys, urllib.error, urllib.request
from pathlib import Path
import kit
from kit import FPS, KIT, stop
np = kit.need("numpy")
import voicelevel
SR = 44100
MODELS = Path(os.environ.get("KOKORO_DIR") or KIT / "models" / "kokoro")
# official files of the kokoro-onnx project (code: MIT licence, voices: Apache 2.0). Second address = older release of the same files.
SITE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/"
FILES = {"kokoro-v1.0.onnx": (326, [SITE + "model-files-v1.1/kokoro-v1.0.onnx", SITE + "model-files-v1.0/kokoro-v1.0.onnx"]), "voices-v1.0.bin": (28, [SITE + "model-files-v1.1/voices-v1.0.bin", SITE + "model-files-v1.0/voices-v1.0.bin"])}
LANG = {"a": "en-us", "b": "en-gb", "e": "es", "f": "fr-fr", "h": "hi", "i": "it", "p": "pt-br"}

def model_files():
    pick = lambda *names: next((MODELS / n for n in names if (MODELS / n).exists()), None)
    return pick("kokoro-v1.0.onnx", "kokoro.onnx"), pick("voices-v1.0.bin", "voices.bin")

def download():
    MODELS.mkdir(parents=True, exist_ok=True)
    if all(model_files()): print("the free voices are already here:", MODELS); return
    print(f"downloading the free Kokoro voices, about 354 MB in total, to {MODELS}", flush=True)
    for name, (mb, urls) in FILES.items():
        out = MODELS / name; part = MODELS / (name + ".part"); err = ""
        if out.exists(): continue
        for u in urls:
            try:
                with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "what-if-kit"}), timeout=60) as r, open(part, "wb") as f:
                    size = int(r.headers.get("Content-Length") or 0); got = shown = 0
                    while True:
                        c = r.read(1 << 20)
                        if not c: break
                        f.write(c); got += len(c)
                        if got - shown > 25e6: shown = got; print(f"  {name}: {got / 1e6:.0f} of {(size or mb * 1e6) / 1e6:.0f} MB", flush=True)
                if (size and got != size) or got < mb * 2e5: raise OSError(f"only {got / 1e6:.0f} MB arrived")
                part.replace(out); print(f"  {name}: done"); break
            except Exception as e: err = str(e); print(f"  could not get {u}: {err[:160]}")
        else: stop(f"the download did not work. Open this address in your web browser:\n  {urls[0]}\nand put the file, with its name unchanged, into:\n  {MODELS}")

K = None
def kokoro():
    global K
    if K: return K
    kit.need("kokoro_onnx", "kokoro-onnx"); m, v = model_files()
    if not (m and v): stop("the free voices are not on this computer yet. It is one download of about 354 MB from the official kokoro-onnx page on GitHub:\n  " + "\n  ".join(u[0] for _, u in FILES.values()) + "\nAsk the user if that is okay, then run:  python tools/voice.py --download")
    from kokoro_onnx import Kokoro
    K = Kokoro(str(m), str(v)); return K

def say_kokoro(text, v):
    k = kokoro(); name = v.get("kokoro") or "am_puck"
    if name not in k.voices: stop(f"there is no free voice called '{name}'. See:  python tools/voice.py --list")
    if name[0] not in LANG: stop(f"the voice '{name}' needs extra language software this kit does not have. Use one that starts with {', '.join(LANG)}.")
    y, sr = k.create(re.sub(r"\[[^\]]*\]", "", text).strip(), voice=name, speed=float(min(2, max(.5, v.get("speed", 1.0)))), lang=LANG[name[0]])
    return resample(np.asarray(y, np.float32), sr)

def resample(y, sr): return np.interp(np.arange(int(len(y) * SR / sr)) * sr / SR, np.arange(len(y)), y).astype(np.float32) if sr != SR else y

def say_eleven(text, v):
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()       # only read from the environment. Never write it to a file, never print it.
    if not key: stop("ELEVENLABS_API_KEY is not set. The user sets it in their own terminal, see START-HERE.md (part 'ElevenLabs').")
    if not v.get("elevenlabs"): stop("this speaker has no ElevenLabs voice. Put the voice ID (elevenlabs.io > Voices > three dots > Copy voice ID) into script.json: \"elevenlabs\": \"...\"")
    body = json.dumps({"text": text, "model_id": os.environ.get("ELEVENLABS_MODEL", "eleven_v4_turbo"), "voice_settings": {"stability": v.get("stability", .5), "similarity_boost": .75, "speed": float(min(1.2, max(.7, v.get("speed", 1.0))))}}).encode()
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v['elevenlabs']}?output_format=mp3_44100_128", data=body, method="POST", headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"})
    try:
        with urllib.request.urlopen(req, timeout=180) as r: mp3 = r.read()
    except urllib.error.HTTPError as e: stop(f"ElevenLabs said no (error {e.code}): {e.read()[:300].decode('utf-8', 'replace').replace(key, '***')}")
    except urllib.error.URLError as e: stop(f"ElevenLabs could not be reached: {e.reason}")
    r = subprocess.run([kit.ffmpeg(), "-v", "error", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], input=mp3, capture_output=True)
    return np.frombuffer(r.stdout, np.float32).copy()

def tidy(y, longest=.24, keep=.18):
    """cuts silence at both ends and shortens long pauses inside a line, then gives every line the same loudness"""
    a = np.abs(y) > 10 ** (-36 / 20) * np.abs(y).max(); i, j = int(np.argmax(a)), len(y) - int(np.argmax(a[::-1])); y = y[max(0, i - int(.015 * SR)):j + int(.06 * SR)]
    h = int(.01 * SR); n = len(y) // h; r = np.array([np.sqrt(np.mean(y[k * h:(k + 1) * h] ** 2)) for k in range(n)]); q = r < r.max() * 10 ** (-34 / 20); out, k = [], 0
    while k < n:
        e = k
        while e < n and q[e] == q[k]: e += 1
        s = y[k * h:e * h]; out.append(np.concatenate([s[:int(keep / 2 * SR)], s[-int(keep / 2 * SR):]]) if q[k] and (e - k) * .01 > longest else s); k = e
    y = np.concatenate(out); y = y * (.14 / (np.sqrt(np.mean(y[np.abs(y) > .05 * np.abs(y).max()] ** 2)) + 1e-9)); n = int(.006 * SR); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); return y

def word_times(text, y, t0):
    """Where every word is, measured from the pauses in the sound and the length of the words. An estimate: it can be 0.1 to 0.4 seconds off, so look at the picture when a cut must sit on a word."""
    W = re.sub(r"\[[^\]]*\]", "", text).split()
    if not W: return []
    h = int(.01 * SR); n = len(y) // h; r = np.array([np.sqrt(np.mean(y[k * h:(k + 1) * h] ** 2)) for k in range(n)]); q = np.convolve((r > r.max() * .045).astype(float), np.ones(3), "same") > 0; on = np.nonzero(q)[0]; a, b = on[0], on[-1] + 1
    gaps, k = [], a
    while k < b:
        e = k
        while e < b and q[e] == q[k]: e += 1
        if not q[k] and e - k >= 7: gaps.append((k, e))
        k = e
    size = lambda w: max(2.2, len(re.sub(r"[^A-Za-z0-9]", "", w)) + 3 * sum(c.isdigit() for c in w)); ends = [i for i, w in enumerate(W[:-1]) if re.search(r"[,.;:!?\u2026\u2014-][\"')]*$", w)]
    big = sorted(sorted(gaps, key=lambda g: g[0] - g[1])[:len(ends)]) if len(gaps) >= len(ends) else None
    parts = [(0, len(W), a, b)] if not ends or big is None else [(i, j, x, z) for i, j, x, z in zip([0] + [e + 1 for e in ends], [e + 1 for e in ends] + [len(W)], [a] + [g[1] for g in big], [g[0] for g in big] + [b])]
    out = []
    for i, j, x, z in parts:
        s = np.cumsum([0] + [size(w) for w in W[i:j]]); s = s / s[-1]
        for m in range(j - i): out.append([W[i + m].strip("\"'()"), round(t0 + (x + (z - x) * s[m]) * .01, 3), round(t0 + (x + (z - x) * s[m + 1]) * .01, 3)])
    return out

def mouths(v, lines):
    """[who, how far open 0..1, how round 0..1] for each of the 30 pictures a second"""
    F, h = [], SR / FPS
    for f in range(int(len(v) / h) + 1):
        t = f / FPS; s = [q for q in lines if q[2] - .02 <= t <= q[3] + .02]; z = v[max(0, int(f * h - h * .6)):int(f * h + h * .9)]
        if not s or len(z) < 200: F.append(["", 0, 0]); continue
        e = np.sqrt(np.mean(z ** 2)); X = np.abs(np.fft.rfft(z * np.hanning(len(z)))); fr = np.fft.rfftfreq(len(z), 1 / SR); band = lambda a, c: X[(fr >= a) & (fr < c)].sum() + 1e-6
        F.append([s[0][1], round(float(min(1, (e / .20) ** .8)), 3), round(float(np.clip(1.25 - band(1100, 3500) / band(200, 1000) * 1.1, 0, 1)), 3)])
    return F

def make(name, engine):
    d = kit.film_dir(name); s = kit.load(d / "script.json"); L = s.get("lines") or stop("script.json has no lines.")
    if s.get("approved") is not True: stop("the story is not approved yet. Show the user the title, the five parts and every spoken line, wait for their okay, then set \"approved\": true in script.json.")
    engine = engine or s.get("voice_engine") or "kokoro"; V = s["voices"]; ids = [l["id"] for l in L]
    if engine not in ("kokoro", "elevenlabs"): stop(f"voice engine '{engine}' is not known. Use kokoro or elevenlabs.")
    for l in L:
        if l["who"] not in V: stop(f"line {l['id']}: there is no voice called '{l['who']}' in \"voices\".")
        if re.search(r"\b[A-Za-z]\.[A-Za-z]\.", l["text"]): print(f"  tip: line {l['id']}: write US, not U.S. The dots make the voice stop.")
    if len(set(ids)) < len(ids): stop("two lines have the same id.")
    C = d / ".work" / "voice"; C.mkdir(parents=True, exist_ok=True); model = os.environ.get("ELEVENLABS_MODEL", ""); jobs = []
    for l in L: v = {**V[l["who"]], **{k: l[k] for k in ("speed", "stability") if k in l}}; jobs.append((l, v, C / (hashlib.sha1(json.dumps([engine, model if engine != "kokoro" else "", l["text"], v.get(engine), v.get("speed", 1), v.get("stability")]).encode()).hexdigest()[:16] + ".wav")))
    new = [j for j in jobs if not j[2].exists()]; print(f"voice: {engine}, {len(L)} lines, {len(new)} new" + (f", {sum(len(j[0]['text']) for j in new)} letters of your ElevenLabs credits" if engine == "elevenlabs" else ""), flush=True)
    for l, v, f in new: kit.write_wav(f, tidy((say_kokoro if engine == "kokoro" else say_eleven)(l["text"], v)), SR); print(f"  {l['id']}: ok", flush=True)
    out, cur, lines, words = [], 0, [], []
    for l, v, f in jobs:
        y = kit.decode(f, SR); g = int(float(l.get("gap", .18)) * SR); out += [np.zeros(g, np.float32), y]; cur += g; a = round(cur / SR, 3); lines.append([l["id"], l["who"], a, round((cur + len(y)) / SR, 3)]); words += word_times(l["text"], y, cur / SR); cur += len(y)
    out.append(np.zeros(int(float(s.get("tail", 1.5)) * SR), np.float32)); y = voicelevel.level(np.concatenate(out), SR); y *= .89 / np.abs(y).max(); kit.write_wav(d / "voice.wav", y, SR); R = voicelevel.report(y, SR)
    (d / "timing.json").write_text(json.dumps({"dur": round(len(y) / SR, 3), "voice": engine, "lines": lines, "words": words, "mouth": mouths(y, lines)}), encoding="utf-8")
    print(f"\n{'line':<6}{'who':<5}{'start':>6}{'end':>7}   text")
    for (i, w, a, b), l in zip(lines, L): print(f"{i:<6}{w:<5}{a:6.2f}{b:7.2f}   {l['text']}")
    n = len(y) / SR; print(f"\nlength {n:.1f} s. With a new picture every 1.5 to 2 seconds that is about {round(n / 1.9)} shots.\nvoice level ok: {R['ok']}" + (f"  (quiet at second {', '.join(str(q[0]) for q in R['too_quiet_at'])})" if not R["ok"] else "") + f"\nmade films/{name}/voice.wav and timing.json")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("film", nargs="?"); ap.add_argument("--engine"); ap.add_argument("--download", action="store_true"); ap.add_argument("--list", action="store_true"); ap.add_argument("--try", dest="tryv", nargs="+"); ap.add_argument("--text", default="What if your grandma was secretly training you?"); ap.add_argument("--speed", type=float, default=1.0); o = ap.parse_args()
    if o.download: download()
    elif o.list:
        for p, t in (("af_", "American women"), ("am_", "American men"), ("bf_", "British women"), ("bm_", "British men"), ("e", "Spanish"), ("f", "French"), ("h", "Hindi"), ("i", "Italian"), ("p", "Portuguese (Brazil)")): print(f"{t:<20}", ", ".join(sorted(v for v in kokoro().voices if v.startswith(p))))
    elif o.tryv:
        for v in o.tryv: f = KIT / "voice_samples" / f"{v}.wav"; kit.write_wav(f, tidy(say_kokoro(o.text, {"kokoro": v, "speed": o.speed})) * 2, SR); print("made", f.relative_to(KIT))
    elif o.film: make(o.film, o.engine)
    else: ap.print_help()
