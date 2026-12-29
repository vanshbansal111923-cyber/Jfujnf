"""mix.py: voice + your sounds + (optional) your music -> films/NAME/mix.wav. render.py runs it by itself for every video.
  python tools/mix.py NAME          only the sound, for a quick listen
The list of sounds is films/NAME/sounds.json, explained in .claude/skills/what-if/references/sound.md"""
import re, subprocess, sys
import kit, sounds
from kit import KIT
np = kit.need("numpy")
SR = 48000; TARGET = -14.5
db = lambda x: 10 ** (x / 20)
def smooth(x, s): n = max(1, int(s * SR)); c = np.cumsum(np.pad(x, (n // 2 + 1, n - n // 2 - 1), "edge").astype(np.float64)); c = np.concatenate([c, c[-1:]]); return ((c[n:n + len(x)] - c[:len(x)]) / n).astype(np.float32)
def fade(a, i, o):
    a = a.copy(); i, o = min(int(i * SR), len(a)), min(int(o * SR), len(a))
    if i: a[:i] *= np.linspace(0, 1, i)[:, None]
    if o: a[-o:] *= np.linspace(1, 0, o)[:, None]
    return a
def put(bus, a, t):
    s = int(round(t * SR)); b = max(0, -s); s = max(0, s); m = min(len(a) - b, len(bus) - s)
    if m > 0: bus[s:s + m] += a[b:b + m]
def find(d, name, places):
    for p in places:
        for f in (p / name, p / f"{name}.wav", p / f"{name}.mp3", p / f"{name}.m4a", p / f"{name}.ogg"):
            if f.is_file(): return f
    return None
def loudness(f):
    out = subprocess.run([kit.ffmpeg(), "-hide_banner", "-i", str(f), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
    I = re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", out); P = re.findall(r"Peak:\s+(-?[\d.]+|-inf)", out); return float(I[-1]) if I else -70., float(P[-1]) if P else -70.

def build(name):
    d = kit.film_dir(name); J = kit.load(d / "sounds.json", {}); shots = kit.load(d / ".work" / "shots.json", []); T = kit.load(d / "timing.json", {"dur": None, "lines": [], "words": []}); vf = d / "voice.wav"
    if T["dur"] is None and not (J.get("sounds") or J.get("music")): print("no voice and no sounds: the video is silent"); return None
    if T["dur"] is None: T["dur"] = J.get("length") or kit.stop('this film has no voice. Write its length in seconds into sounds.json: "length": 8')
    n = int(T["dur"] * SR); when = lambda e: kit.when(e, T, shots); v = np.zeros((n, 2), np.float32); mus, fx = v.copy(), v.copy(); notes = []
    if vf.exists(): a = kit.decode(vf, SR, 2)[:n]; v[:len(a)] = a * (db(-3) / np.abs(a).max())
    sounds.ensure(); S = J.get("sounds", [])
    for q in S:
        nm = q["name"]; f = find(d, nm, [d / "sounds", KIT / "sounds" / "my", KIT / "sounds"])
        if not f: kit.stop(f"there is no sound called '{nm}'. The kit has: {', '.join(sounds.ALL)}. Your own go into sounds/my/")
        a = kit.decode(f, SR, 2); a = a / (np.abs(a).max() + 1e-9)
        if q.get("length"): a = a[:int(q["length"] * SR)]
        g = q.get("gain", sounds.ALL.get(nm, (0, -12))[1]); a = fade(a * db(g), q.get("fade_in", 0), q.get("fade_out", .03)); t = when(q["until"]) - len(a) / SR if "until" in q else when(q.get("at", 0)); put(fx, a, t)
        if t < 0 or t > T["dur"]: notes.append(f"  {nm}: second {t:.1f} is outside the film")
        i, j = max(0, int(t * SR)), min(n, int((t + min(.5, len(a) / SR)) * SR)); vr = np.sqrt((v[i:j] ** 2).mean()) if j > i else 0; ar = np.sqrt((a[:max(1, j - i)] ** 2).mean())
        if vr > .02 and ar > vr * .8: notes.append(f"  {nm} at {t:.1f} s is as loud as the voice. Move it into a pause or give it a lower gain")
    for q in J.get("music", []):
        f = find(d, q["file"], [d, KIT / "music"])
        if not f: kit.stop(f"music file '{q['file']}' not found. Put it into films/{name}/ or music/")
        a = kit.decode(f, SR, 2); a = a[int(q.get("skip", 0) * SR):]; a = a / (np.sqrt((a ** 2).mean()) + 1e-9) * db(-18); t0, t1 = when(q.get("from", 0)), when(q.get("to", "end")); L = int((t1 - t0) * SR)
        if len(a) < L: notes.append(f"  music '{q['file']}' is {len(a) / SR:.0f} s long, but should play {L / SR:.0f} s: it is repeated"); a = np.concatenate([a] * (L // max(1, len(a)) + 1))
        put(mus, fade(a[:L] * db(q.get("gain", 0)), q.get("fade_in", .05), q.get("fade_out", .5)), t0)
    # music goes down while somebody speaks and comes back in the pauses
    sp = (smooth(np.abs(v).max(1), .05) > .02).astype(np.float32); sp = np.minimum(1, smooth(sp, .45) * 2.2); sp = smooth(sp, .18); mg = db(-1.5) * (1 - sp) + db(-12.5) * sp
    # the short silence before the big moment: music and sounds almost off, the voice stays
    hush = np.ones(n, np.float32)
    for q in J.get("silence", []): t = when(q["before"]); hush[max(0, int((t - q.get("seconds", .6)) * SR)):max(0, int(t * SR) - int(.012 * SR))] = db(-40)
    soft = np.minimum(hush, smooth(hush, .06)); after = [int(when(q["before"]) * SR) for q in J.get("silence", [])]
    for i in after: soft[max(0, i - int(.012 * SR)):i + int(.05 * SR)] = 1
    m = v + mus * (mg * soft)[:, None] + fx * soft[:, None]
    if np.abs(m).max() < 1e-4: return None
    raw, out = d / ".work" / "raw.wav", d / "mix.wav"; raw.parent.mkdir(exist_ok=True); kit.write_wav(raw, m * .4, SR); I, _ = loudness(raw)
    if I < -69: kit.write_wav(out, m * .4, SR); return out
    g = (TARGET if vf.exists() else -18) - I
    for _ in range(3):                                      # the limiter eats a little, so measure and correct
        subprocess.run([kit.ffmpeg(), "-y", "-v", "error", "-i", str(raw), "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=false", "-ar", str(SR), str(out)], check=True); I, P = loudness(out); miss = (TARGET if vf.exists() else -18) - I
        if abs(miss) < .3: break
        g += miss
    raw.unlink(); print(f"sound: {len(S)} sounds, {len(J.get('music', []))} music, loudness {I:.1f} LUFS (YouTube wants about -14), peak {P:.1f} dB")
    if len(S) > max(9, T["dur"] / 60 * 24): notes.append(f"  {len(S)} sounds in {T['dur']:.0f} s is a lot. One sound for each thing that really happens is enough")
    if notes: print("listen to this:\n" + "\n".join(notes))
    return out

if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1].startswith("-"): print(__doc__); sys.exit(0)
    f = build(sys.argv[1]); print("made", f.relative_to(KIT)) if f else None
