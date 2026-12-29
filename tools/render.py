"""render.py: pictures and video from films/NAME/film.js
  python tools/render.py NAME --stills               one picture of every shot + one sheet (always do this first)
  python tools/render.py NAME --stills 3.2 5         pictures at these seconds
  python tools/render.py NAME --strip 4              eight pictures through shot 4, to see the movement
  python tools/render.py NAME --draft                quick small video (960 x 540)
  python tools/render.py NAME                        the real video, 1920 x 1080 with sound. Only shots that changed are drawn again
  python tools/render.py NAME --at 43                draws only the shot(s) around second 43 again and joins everything"""
import argparse, base64, functools, hashlib, http.server, io, json, platform, re, subprocess, sys, threading, time
from pathlib import Path
import kit
from kit import FPS, KIT, stop

class Server(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".json": "application/json", ".html": "text/html"}
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()

SOFT = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
def flag_sets(soft):
    first = {"Windows": ["--use-angle=d3d11"], "Darwin": ["--use-angle=metal"]}.get(platform.system(), ["--use-angle=gl"])
    return [SOFT] if soft else [first + ["--ignore-gpu-blocklist", "--enable-gpu"], ["--ignore-gpu-blocklist", "--enable-gpu"], SOFT]

GL = """() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g || !g.getExtension('EXT_color_buffer_float')) return null; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown graphics' }"""
def open_browser(p, soft=False):
    """Playwright's own Chromium. Tries the graphics card first, then the processor (slow, but works everywhere)."""
    err = ""
    for f in flag_sets(soft):
        try: b = p.chromium.launch(args=f)
        except Exception as e:
            err = str(e)
            if "Executable doesn't exist" in err or "playwright install" in err: stop("the drawing browser (Playwright Chromium) is not installed. Run:  python tools/setup_check.py")
            continue
        g = b.new_page(viewport={"width": 960, "height": 540}); name = g.evaluate(GL)
        if name: return b, g, name, bool(re.search("swiftshader|llvmpipe|software|basic render", name, re.I))
        b.close()
    stop("no 3D drawing (WebGL2) on this computer. " + err[:300])

def sha(*x): return hashlib.sha1("\n".join(map(str, x)).encode()).hexdigest()[:16]

class Film:
    def __init__(self, p, name, ss, soft=False):
        self.name, self.dir = name, kit.film_dir(name); self.work = self.dir / ".work"; self.work.mkdir(exist_ok=True)
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Server, directory=str(KIT))); threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.b, g, gpu, slow = open_browser(p, soft); self.g = g; self.err = []; ss = min(ss, 1) if slow else ss; self.ss = ss
        print(f"drawing with: {gpu[:90]}" + ("   (no graphics card found: this works, but it is SLOW)" if slow else ""), flush=True)
        g.on("pageerror", lambda e: self.err.append(str(e))); g.on("console", lambda m: m.type == "error" and "timing.json" not in m.text and "404" not in m.text and self.err.append(m.text[:900]))
        t0 = time.time(); g.goto(f"http://127.0.0.1:{self.srv.server_address[1]}/engine/index.html?film={name}&ss={ss}")
        try: g.wait_for_function("window.READY||window.LOADERR", timeout=600000 if slow else 240000)
        except Exception: stop("the film did not start. " + " | ".join(self.err[:3]))
        bad = g.evaluate("window.LOADERR||null")
        if bad:
            if "SyntaxError" in bad:      # a typing mistake: ask the browser again, this way it also tells the line
                bad += "\n" + g.evaluate("""n => new Promise(ok => { addEventListener('error', e => ok(e.lineno ? `look at ${e.filename.split('/').slice(3).join('/').split('?')[0]}, line ${e.lineno}` : ''), { once: true }); const s = document.createElement('script'); s.type = 'module'; s.src = `/films/${n}/film.js?again`; document.head.append(s); setTimeout(() => ok(''), 4000); })""", name)
            stop(f"mistake in films/{name}/film.js:\n{self.where(bad)}")
        self.dur = g.evaluate("window.DUR"); self.shots = g.evaluate("window.SHOTS"); self.n = round(self.dur * FPS)
        self.starts = [round(s["start"], 3) for s in self.shots]; (self.work / "shots.json").write_text(json.dumps(self.starts))
        print(f"film loaded in {time.time() - t0:.0f} s: {len(self.shots)} shots, {self.dur:.1f} s long", flush=True)
    def range(self, i): a = round(self.shots[i]["start"] * FPS); return a, (round(self.shots[i + 1]["start"] * FPS) if i + 1 < len(self.shots) else self.n)
    def frame(self, f):
        try: r = self.g.evaluate("f=>window.frameJPEG(f)", f)
        except Exception as e: stop(f"mistake in shot {self.shot_at(f / FPS) + 1} of films/{self.name}/film.js, at second {f / FPS:.2f}:\n{self.where(str(e))}")
        if self.err: stop(f"mistake in films/{self.name}/film.js at second {f / FPS:.2f}:\n{self.err[0][:900]}")
        return base64.b64decode(r[0].split(",")[1])
    @staticmethod
    def where(msg):
        """the message and the first places in the code, without the noise"""
        L = msg.replace("Page.evaluate: ", "").strip().splitlines(); at = [f"look at {m.group(1)}, line {m.group(2)}" for m in re.finditer(r"/((?:films|engine)/[^\s?:]+)(?:\?[^\s:]*)?:(\d+):\d+", msg)]
        return "\n".join([x for x in L if not x.strip().startswith("at ")][:4] + list(dict.fromkeys(at))[:2])
    def check(self): return self.g.evaluate("window.CHECK()")
    def shot_at(self, t): return max(i for i, s in enumerate(self.starts) if s <= t + 2e-3)
    def keys(self, draft):
        """One fingerprint per shot: it changes only when something that shot can see has changed."""
        src = (self.dir / "film.js").read_text(encoding="utf-8"); m = re.search(r"//\s*SHOTS\b.*?//\s*END SHOTS", src, re.S); common = re.sub(r"\s+", " ", src.replace(m.group(0), "") if m else src)
        eng = "".join(sha(p.read_text(encoding="utf-8")) for p in sorted((KIT / "engine").glob("*.js"))); T = kit.load(self.dir / "timing.json", {"lines": [], "mouth": []}); out = []
        for i, s in enumerate(self.shots):
            a, b = self.range(i); out.append(sha(eng, common, re.sub(r"\s+", " ", s["src"]), a, b, [l for l in T["lines"] if l[3] > a / FPS - 1 and l[2] < b / FPS + 1], T["mouth"][a:b + 1], self.ss, draft))
        return out
    def close(self):
        try: self.b.close()
        finally: self.srv.shutdown()

def sheet(items, path, cols):
    """items: [(jpeg bytes, label)] -> one picture"""
    from PIL import Image, ImageDraw, ImageFont
    cols = min(cols, len(items)); w = 1920 // cols if len(items) > 1 else 1920; h = w * 9 // 16; rows = (len(items) + cols - 1) // cols; S = Image.new("RGB", (w * cols, h * rows), "black"); d = ImageDraw.Draw(S)
    try: font = ImageFont.load_default(size=max(16, w // 26))
    except TypeError: font = ImageFont.load_default()
    for k, (jpg, label) in enumerate(items):
        x, y = k % cols * w, k // cols * h; S.paste(Image.open(io.BytesIO(jpg)).convert("RGB").resize((w, h), Image.LANCZOS), (x, y)); bb = d.textbbox((x + 8, y + 6), label, font=font); d.rectangle((bb[0] - 6, bb[1] - 4, bb[2] + 6, bb[3] + 4), fill="black"); d.text((x + 8, y + 6), label, fill="white", font=font)
    path.parent.mkdir(exist_ok=True); S.save(path, quality=90)

def stills(F, times, every_shot, strip):
    items, notes = [], []; C = F.dir / "check"; C.mkdir(exist_ok=True)
    for t in times:
        f = min(max(0, round(t * FPS)), F.n - 1); jpg = F.frame(f); i = F.shot_at(f / FPS); items.append((jpg, f"shot {i + 1}   {f / FPS:.2f} s"))
        if not strip: (C / (f"shot_{i + 1:02d}.jpg" if every_shot else f"second_{f / FPS:06.2f}.jpg")).write_bytes(jpg)
        notes += [f"  shot {i + 1} at {f / FPS:.2f} s: {x}" for x in F.check()]
    out = C / ("stills.jpg" if every_shot else f"strip_shot_{strip}.jpg" if strip else "seconds.jpg"); sheet(items, out, 4 if strip or len(items) > 9 else 3)
    if every_shot:
        for i in range(len(F.shots)):
            a, b = F.range(i); d = (b - a) / FPS
            if d < .7: notes.append(f"  shot {i + 1} is only {d:.2f} s long: too fast to read, unless it is the hit")
            if d > 4: notes.append(f"  shot {i + 1} is {d:.1f} s long: cut it in two")
    print(f"\npictures: {out.relative_to(KIT)}" + ("" if strip else "  (and every picture in full size next to it)")); print("automatic check:\n" + "\n".join(dict.fromkeys(notes)) if notes else "automatic check: nothing found (still LOOK at the pictures)")

def video(F, a, b, path, draft, T, done, total):
    tmp = path.with_suffix(".part.mp4"); vf = ("scale=960:540:" if draft else "scale=") + "in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p"
    # no B frames: the shots can be joined later without encoding again
    ff = subprocess.Popen([kit.ffmpeg(), "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", vf, "-c:v", "libx264", "-preset", "medium", "-crf", "24" if draft else "16", "-bf", "0", "-g", "60", "-video_track_timescale", "15360", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(tmp)], stdin=subprocess.PIPE); notes = []
    for f in range(a, b):
        ff.stdin.write(F.frame(f)); done += 1
        if f % 15 == 0: notes += [(f, x) for x in F.check()]
        if done % 30 == 0: e = time.time() - T; print(f"  {done}/{total} pictures, about {max(1, round(e / done * (total - done) / 60))} min left" if done < total else f"  {done}/{total} pictures", flush=True)
    ff.stdin.close()
    if ff.wait(): stop("ffmpeg could not write the video.")
    tmp.replace(path); return done, notes

def next_name(d, stem):
    d.mkdir(exist_ok=True); k = 1
    while (d / f"{stem}_v{k}.mp4").exists(): k += 1
    return d / f"{stem}_v{k}.mp4"

def film(F, at, draft):
    q = "draft" if draft else "full"; W = F.work / q; W.mkdir(exist_ok=True); key = F.keys(draft); mf = W / "last.json"; last = json.loads(mf.read_text()) if mf.exists() else []; L = len(F.shots); use, todo, late = [None] * L, [], []
    want = set(range(L))
    if at is not None:
        want = set()
        for t in at:
            if not 0 <= t <= F.dur: stop(f"second {t} is not in the film (0 to {F.dur:.1f}).")
            i = F.shot_at(t); a, b = F.range(i); want.add(i)
            if t - a / FPS < .3 and i: want.add(i - 1)
            if b / FPS - t < .3 and i + 1 < L: want.add(i + 1)
    for i in range(L):
        a, b = F.range(i); f = W / f"{key[i]}.mp4"; use[i] = f
        if f.exists(): continue
        old = next((W / x["file"] for x in last if x["a"] == a and x["b"] == b and (W / x["file"]).exists()), None)
        if i not in want and old: use[i] = old; late.append(i + 1)
        else: todo.append(i)
    if at is not None and not todo: print(f"nothing has changed in shot {', '.join(str(i + 1) for i in sorted(want))} since the last video. Change films/{F.name}/film.js first.")
    total = sum(F.range(i)[1] - F.range(i)[0] for i in todo); done, T, notes = 0, time.time(), []
    if todo: print(f"drawing shot {', '.join(str(i + 1) for i in todo)} ({total} pictures); {L - len(todo)} shot(s) are reused", flush=True)
    for i in todo: done, n = video(F, *F.range(i), use[i], draft, T, done, total); notes += n
    if todo: print(f"  drawn in {time.time() - T:.0f} s ({(time.time() - T) / max(1, total):.2f} s per picture)")
    new = [{"a": F.range(i)[0], "b": F.range(i)[1], "file": use[i].name} for i in range(L)]; keep = {x["file"] for x in new + last}; mf.write_text(json.dumps(new))
    for f in W.glob("*.mp4"):
        if f.name not in keep: f.unlink()     # old pieces of this film's own cache
    F.close(); import mix
    snd = mix.build(F.name); lst = W / "join.txt"; lst.write_text("".join(f"file '{f.name}'\n" for f in use), encoding="utf-8"); out = next_name(F.dir / "out", F.name + ("_draft" if draft else ""))
    subprocess.run([kit.ffmpeg(), "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), *(["-i", str(snd)] if snd else []), "-map", "0:v", *(["-map", "1:a", "-c:a", "aac", "-b:a", "256k"] if snd else []), "-c:v", "copy", "-t", f"{F.n / FPS:.4f}", "-movflags", "+faststart", str(out)], check=True)
    if notes: print("look at these moments:\n" + "\n".join(dict.fromkeys(f"  {f / FPS:.1f} s, shot {F.shot_at(f / FPS) + 1}: {x}" for f, x in notes[:24])))
    if late: print(f"NOTE: shot {', '.join(map(str, late))} also changed but was not drawn again. To do them too:  python tools/render.py {F.name}")
    print(f"\nVIDEO READY: {out.relative_to(KIT)}  ({F.n / FPS:.1f} s, {out.stat().st_size / 1e6:.1f} MB)")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("film"); ap.add_argument("--stills", nargs="*", type=float); ap.add_argument("--strip", type=int); ap.add_argument("--at", nargs="+", type=float); ap.add_argument("--draft", action="store_true"); ap.add_argument("--pos", type=float, default=.55, help="where in each shot the still is taken, 0 to 1"); ap.add_argument("--software", action="store_true", help="draw without the graphics card"); ap.add_argument("--no-stills-first", action="store_true"); o = ap.parse_args()
    kit.need("playwright"); kit.need("PIL", "pillow"); d = kit.film_dir(o.film); pics = o.stills is not None or o.strip
    s = kit.load(d / "script.json", {"lines": []})
    if not pics and s["lines"] and not (d / "timing.json").exists(): stop(f"no voice yet. Run:  python tools/voice.py {o.film}")
    if not pics and o.at is None and not o.no_stills_first and not (d / "check" / "stills.jpg").exists(): stop(f"look at the check pictures first:  python tools/render.py {o.film} --stills")
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        F = Film(p, o.film, .6 if o.draft else 1.25, o.software)
        try:
            if o.strip:
                if not 1 <= o.strip <= len(F.shots): stop(f"the film has shots 1 to {len(F.shots)}.")
                a, b = F.range(o.strip - 1); stills(F, [(a + (b - 1 - a) * k / 7) / FPS for k in range(8)], False, o.strip)
            elif o.stills is not None: stills(F, o.stills or [(F.range(i)[0] + (F.range(i)[1] - F.range(i)[0]) * o.pos) / FPS for i in range(len(F.shots))], not o.stills, None)
            else: film(F, o.at, o.draft)
        finally: F.close()
