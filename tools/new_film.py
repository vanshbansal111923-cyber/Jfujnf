"""new_film.py: starts a new film folder
  python tools/new_film.py dog-spy "What if your dog was a spy for 10 years?" """
import json, re, shutil, sys
import kit
if len(sys.argv) < 2 or sys.argv[1].startswith("-"): print(__doc__); sys.exit(0)
name = re.sub(r"[^a-z0-9]+", "-", sys.argv[1].lower()).strip("-"); d = kit.FILMS / name
if not name: kit.stop("the name needs letters or numbers, for example dog-spy")
if d.exists(): kit.stop(f"films/{name} is already there. Take another name; the old film is not touched.")
shutil.copytree(kit.KIT / "tools" / "template", d); p = d / "script.json"; s = json.loads(p.read_text(encoding="utf-8"))
if len(sys.argv) > 2: s["title"] = " ".join(sys.argv[2:])
p.write_text(json.dumps(s, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"made films/{name}/\n  script.json   title, five story parts, voices and every spoken line   <- first\n  film.js       the shots\n  sounds.json   the sounds\nnext: write the story into script.json and show it to the user. Only after the okay: \"approved\": true, then  python tools/voice.py {name}")
