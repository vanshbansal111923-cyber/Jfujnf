"""Shared by all tools: folders, ffmpeg, wav files, and times written like "n2+0.4" or "shot:3+0.2"."""
import json, os, re, subprocess, sys, wave
from pathlib import Path
KIT = Path(__file__).resolve().parent.parent
FILMS = KIT / "films"
FPS = 30
for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding="utf-8", errors="replace")
    except Exception: pass

def stop(msg):
    print("\nSTOP: " + msg, flush=True)
    sys.exit(1)

def use_venv():
    """If the kit has its own Python folder (.venv), run there, whatever python was typed."""
    v = KIT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if v.exists() and Path(sys.prefix).resolve() != (KIT / ".venv").resolve():
        sys.exit(subprocess.call([str(v), *sys.argv]))

use_venv()

def need(module, pip_name=None):
    try: return __import__(module)
    except ImportError: stop(f"the Python package '{pip_name or module}' is missing. Run:  python tools/setup_check.py")

def film_dir(name):
    d = FILMS / name
    if not (d / "film.js").exists():
        have = ", ".join(sorted(p.parent.name for p in FILMS.glob("*/film.js"))) or "none yet"
        stop(f"there is no film called '{name}'. Films here: {have}. New one:  python tools/new_film.py {name}")
    return d

def load(path, default=None):
    path = Path(path)
    if not path.exists():
        if default is not None: return default
        stop(f"{path.relative_to(KIT)} is missing.")
    try: return json.loads(path.read_text(encoding="utf-8-sig"))
    except json.JSONDecodeError as e: stop(f"{path.relative_to(KIT)} has a typing mistake in line {e.lineno}: {e.msg}")

def ffmpeg():
    f = need("imageio_ffmpeg", "imageio-ffmpeg")
    try: return f.get_ffmpeg_exe()
    except Exception as e: stop(f"ffmpeg was not found: {e}")

def decode(path, sr, ch=1):
    """Any audio file -> float array."""
    np = need("numpy")
    r = subprocess.run([ffmpeg(), "-v", "error", "-i", str(path), "-f", "f32le", "-ac", str(ch), "-ar", str(sr), "-"], capture_output=True)
    if r.returncode: stop(f"cannot read the sound file {path}: {r.stderr.decode(errors='replace')[:200]}")
    a = np.frombuffer(r.stdout, np.float32).copy()
    return a if ch == 1 else a.reshape(-1, ch)

def write_wav(path, a, sr):
    np = need("numpy")
    a = np.asarray(a); ch = 1 if a.ndim == 1 else a.shape[1]
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes())

def when(expr, timing, shots):
    """12.5 | "n2" (line starts) | "n2.end" | "n2:jar" (that word) | "shot:3" (shot starts) | "end", each with +0.2 or -0.2 -> seconds"""
    if isinstance(expr, (int, float)): return float(expr)
    m = re.fullmatch(r"\s*(.+?)\s*([+-]\s*\d*\.?\d+)?\s*", str(expr)); base, off = m.group(1), float((m.group(2) or "0").replace(" ", ""))
    lines = {l[0]: l for l in timing["lines"]}
    if re.fullmatch(r"\d*\.?\d+", base): return float(base) + off
    if base == "end": return timing["dur"] + off
    if base.startswith("shot:"):
        n = int(base[5:])
        if not shots: stop(f"'{expr}': the shot list is not known yet. Run first:  python tools/render.py FILM --stills")
        if not 1 <= n <= len(shots): stop(f"'{expr}': the film has shots 1 to {len(shots)}.")
        return shots[n - 1] + off
    if base.endswith(".end") and base[:-4] in lines: return lines[base[:-4]][3] + off
    if ":" in base:
        a, w = base.split(":", 1)
        if a in lines:
            for t, x, y in timing.get("words", []):
                if x >= lines[a][2] - .05 and y <= lines[a][3] + .05 and re.sub(r"[^a-z0-9']", "", t.lower()) == w.lower(): return x + off
            stop(f"'{expr}': the word '{w}' is not in line {a}.")
    if base in lines: return lines[base][2] + off
    stop(f"'{expr}' is not a time. Lines are: {', '.join(lines)}. See .claude/skills/what-if/references/sound.md")
