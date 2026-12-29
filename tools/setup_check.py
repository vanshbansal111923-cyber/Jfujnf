"""setup_check.py: looks what this computer needs for the kit and prints the exact commands. It installs nothing.
  python tools/setup_check.py        (Mac: python3 tools/setup_check.py)"""
import os, platform, shutil, subprocess, sys
from pathlib import Path
KIT = Path(__file__).resolve().parent.parent; WIN = os.name == "nt"; MAC = platform.system() == "Darwin"
VENV = KIT / ".venv" / ("Scripts/python.exe" if WIN else "bin/python"); RUN = ".venv\\Scripts\\python.exe" if WIN else ".venv/bin/python"
if VENV.exists() and Path(sys.prefix).resolve() != (KIT / ".venv").resolve(): sys.exit(subprocess.call([str(VENV), os.path.abspath(__file__)] + sys.argv[1:]))
OK, MISS = [], []; v = sys.version_info; good_py = (3, 10) <= (v[0], v[1]) <= (3, 13); in_venv = VENV.exists()
def line(ok, what, note=""): print(("  ok       " if ok else "  MISSING  ") + what + ("   " + note if note else "")); (OK if ok else MISS).append(what)
print("What If kit, setup check\n"); line(good_py, "Python 3.10 to 3.13", "found %d.%d" % (v[0], v[1]))
def has(m):
    try: __import__(m); return True
    except Exception: return False
PK = [("numpy", "numpy"), ("PIL", "pillow"), ("playwright", "playwright"), ("imageio_ffmpeg", "imageio-ffmpeg"), ("kokoro_onnx", "kokoro-onnx")]; miss = []
for m, n in PK:
    ok = has(m); line(ok, "package " + n, "the free voices; not needed if you only use ElevenLabs" if n == "kokoro-onnx" and not ok else "")
    if not ok: miss.append(n)
chrome = False
if "playwright" not in miss:
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            try: b = p.chromium.launch(); b.close(); chrome = True
            except Exception: pass
    except Exception as e: print("           (playwright does not start: %s)" % str(e)[:120])
line(chrome, "drawing browser (Playwright Chromium)")
ff = False
if "imageio-ffmpeg" not in miss:
    try: import imageio_ffmpeg; ff = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-version"], capture_output=True).returncode == 0
    except Exception: pass
line(ff, "ffmpeg (comes with imageio-ffmpeg)")
M = Path(os.environ.get("KOKORO_DIR") or KIT / "models" / "kokoro"); kok = any((M / a).exists() for a in ("kokoro-v1.0.onnx", "kokoro.onnx")) and any((M / a).exists() for a in ("voices-v1.0.bin", "voices.bin"))
print(("  ok       " if kok else "  later    ") + "free Kokoro voices" + ("" if kok else "   one download of about 354 MB, the first time you make a voice"))
print("  note     ElevenLabs key: " + ("set" if os.environ.get("ELEVENLABS_API_KEY") else "not set (fine, the free voices work without it)"))
free = shutil.disk_usage(str(KIT)).free / 1e9; print("  %s free disk space: %.0f GB%s" % ("ok      " if free > 2 else "WATCH   ", free, "" if free > 2 else "  (the kit needs about 2 GB)"))
if not MISS: print("\nEverything is ready." + ("" if kok else " Next, when a voice is needed:  python tools/voice.py --download")); sys.exit(0)
print("\nWHAT TO DO (ask the user first: about 1 GB on the disk in total, everything stays in this folder except Python and the drawing browser)")
n = 1
if not good_py:
    print("\n%d. Python 3.13 is needed. Newer versions do not work with the free voices yet." % n); n += 1
    if WIN: print("     winget install Python.Python.3.13\n   or download it from https://www.python.org/downloads/ (tick 'Add python.exe to PATH'), then close and open the terminal")
    elif MAC: print("     brew install python@3.13\n   or download it from https://www.python.org/downloads/")
    else: print("     install python3.13 and python3.13-venv with your system's package tool")
if in_venv and not good_py: print("\n%d. delete the folder .venv in the kit (it was made with the wrong Python), then:" % n); n += 1; in_venv = False
if not in_venv:
    print("\n%d. a private Python folder for this kit:" % n); n += 1; print("     " + ("py -3.13 -m venv .venv" if WIN and not good_py else "python -m venv .venv" if WIN else "python3.13 -m venv .venv" if not good_py else sys.executable + " -m venv .venv"))
if miss or not in_venv: print("\n%d. the packages (about 350 MB on the disk):" % n); n += 1; print("     %s -m pip install -r requirements.txt" % RUN)
if not chrome: print("\n%d. the drawing browser (about 300 MB on the disk):" % n); n += 1; print("     %s -m playwright install --only-shell chromium" % RUN + ("" if WIN or MAC else "\n     %s -m playwright install-deps chromium" % RUN))
print("\nThen run this check again:  python%s tools/setup_check.py" % ("" if WIN else "3")); sys.exit(1)
