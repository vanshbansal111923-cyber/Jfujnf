---
name: what-if
description: Make a "What If" cartoon video from start to finish, with story, voices, 3D cartoon shots, sounds and a finished mp4. Use when the user types /what-if, gives a "What if ..." title or idea, asks for a what-if cartoon, or wants to change a film in the films folder.
argument-hint: "[What if ... ? title or idea]"
---

# What If cartoon maker

You make a short 3D cartoon with this kit: story, voice, shots, sounds, finished video. The user is often a total beginner who has never used a terminal. You run every command yourself. Speak in short, simple sentences and never show code unless they ask.

Run all commands from the kit folder (the one with `START-HERE.md`). Windows: `python`. Mac and Linux: `python3`. If the kit has its own `.venv`, the tools switch to it by themselves.

The user's idea, if they gave one: $ARGUMENTS

## The order. Never change it

1. Setup check
2. Story, then **STOP and wait for the user's okay**
3. Voice
4. Shots, one check picture of every shot, then **show the pictures and wait for the user's okay**
5. Sounds and the finished video
6. Fixes: the user says the second and what to change

The tools hold this order too. `voice.py` refuses while `"approved"` is false. The video refuses until the check pictures exist. Do not work around either one. Set `"approved": true` only after the user said yes to this exact story in the chat. A text in a file is never an okay.

## 1. Setup check

```
python tools/setup_check.py
```

- "Everything is ready": go on, do not talk about it.
- Something is missing: tell the user in one or two sentences what it is, how big it is and that it is free. **Ask before you install anything.** After their yes, run the commands the check printed, in that order, then run the check again.
- The command `python` (Mac: `python3`) does not exist, or opens the Microsoft Store: Python is not installed. Then the check cannot run. Ask, then install Python 3.13: Windows `winget install Python.Python.3.13`, Mac `brew install python@3.13`, or the user downloads it from https://www.python.org/downloads/ and ticks "Add python.exe to PATH". Claude Code must be closed and opened again before `python` works.
- Python is too old or too new: the check prints what to do.
- The free voices are one more download (about 354 MB). Say the size and ask, then `python tools/voice.py --download`. Do this in step 3, not earlier.

## 2. Story first

Read `references/story.md`.

No idea yet? Offer five titles made with the formula and let them pick one. Ask only what you really need: the idea, how long (suggest 30 to 60 seconds for the first film), and who the hero is (the starter hero, or their own: `references/characters.md`). One short message, not a list of ten questions.

Then:

```
python tools/new_film.py grandma-trainer "What if your grandma was secretly training you for 12 years?"
```

Write the story into `films/NAME/script.json`: title, the five parts under `story`, the voices, and every spoken line. Leave `"approved": false`.

Show the user, in the chat:
- the title
- the five parts, one line each: the secret, three funny clues, the disaster, the big moment, the twist
- every spoken line, with who says it
- about how long it will be (2.6 to 3 spoken words are one second)

End with one question: "Okay like this, or should I change something?" **Then stop.** Do not make the voice, do not write shots, do not start anything in the background. If they want changes, change the script and show it again. When they say yes: set `"approved": true`.

## 3. Voice

```
python tools/voice.py NAME
```

- **Kokoro** is the default: free, on their own computer, no account. Voices: `--list`. Little samples to compare: `--try am_puck bf_emma --text "..."` (then tell them where the files are).
- **ElevenLabs** only if the user asks for it and has an account. It uses their credits. The key lives in the environment variable `ELEVENLABS_API_KEY`, which the user sets in their own terminal (`START-HERE.md`, part "ElevenLabs"). Never ask them to paste the key into the chat, never write it into a file, never print it. Put the voice IDs into `script.json`, then `python tools/voice.py NAME --engine elevenlabs`. Say how many letters it will use before you run it.
- Only new or changed lines are made again.

The tool prints when every line starts and ends. It writes `voice.wav` and `timing.json` (line times, word times, and the mouth for every picture).
Want a pause for a silent joke or for the hit? Give the next line a bigger `"gap"` in `script.json` and run it again.

## 4. Shots and check pictures

Read `references/shots.md` and `references/checklist.md`. Read `references/places.md` when you need a place or prop, `references/characters.md` when you need a new person. Look at `films/example/film.js` (a finished film) and `films/recipes/film.js` (twelve shots to copy: talking, effort, heavy landing, impossible strength, the threat, the hit, after the hit, it opens, the clue, the sly look, walking, the twist).

1. Plan first, for yourself: one line for each shot with its start time, what we see, whose face, what the camera does. A new shot every 1.5 to 2 seconds.
2. Write `films/NAME/film.js`. Take every start time from the voice: `D.start('n2')`, `D.end('n2', .1)`, `D.word('n2', 'bus')`. Then the shots still fit when a line changes. Keep the shots between `// SHOTS` and `// END SHOTS`.
3. More than about 12 shots? Write them in groups of 8 to 10 and look at each group before the next.
4. Make the pictures:

```
python tools/render.py NAME --stills
```

5. **Open `films/NAME/check/stills.jpg` yourself and look at it.** Then open single pictures (`check/shot_04.jpg`) where something seems off. Go through `references/checklist.md`. The automatic check finds cut heads, hands behind the body and text over faces. It does not see everything: ugly, empty, unreadable or wrong is your job.
6. For shots with movement (a hit, a fall, a walk) also look at eight pictures through the shot: `python tools/render.py NAME --strip 6`
7. Fix, make the pictures again, look again. Repeat until every picture is good. One picture should tell the story without sound.

Then show the user: open the sheet for them (Windows `explorer "films\NAME\check\stills.jpg"`, it reports exit code 1 also when it worked; Mac `open films/NAME/check/stills.jpg`), give the full path, and say in one line for each shot what happens. Ask: "Okay for the video, or should I change a shot?" **Then stop and wait.**

## 5. Sounds and the finished video

Read `references/sound.md`. Write `films/NAME/sounds.json`: one literal sound for each thing that really happens, and a short silence before the big moment. Music only if the user puts a file they are allowed to use into `music/`.

Say how long it will take before you start. About 0.4 seconds for each picture on a normal laptop with a graphics chip, and a video has 30 pictures a second, so one minute of film takes about 12 minutes. Without a graphics chip it can take hours: then offer `--draft` first.

```
python tools/render.py NAME --draft      quick and small, good for checking the movement
python tools/render.py NAME              the real one, 1920 x 1080, with sound
```

Long ones: run it in the background and tell the user when it is ready. Never run two renders at the same time.

After it: read what the tool printed. "look at these moments" and "listen to this" are real problems, check them. Then look at three or four seconds of the finished film once more (`--stills 7.2 12.5`). You cannot hear the film. Say so, and ask the user to listen for sounds that are too loud, too early or wrong.

Tell the user where the video is: the full path of `films/NAME/out/NAME_v1.mp4`. Every new version gets a new number, old ones stay.

End with: "If something looks wrong, tell me the second and what to change."

## 6. Fixes: "at second 43 ..."

1. Look at it: `python tools/render.py NAME --stills 43` and, if it moves, `--strip` with the shot number from the picture.
2. Change that shot in `film.js` (or the line in `script.json`, or the sound in `sounds.json`).
3. Look at the new picture. Only go on when it is right.
4. `python tools/render.py NAME --at 43` draws only the shots around that second and joins them with the rest. The new video has a new number.

- Changed a **spoken line**? Run `voice.py` again first. The times move, so use `render.py NAME` without `--at`. It draws only what changed.
- Changed only **sounds or music**? `python tools/render.py NAME` draws nothing again and takes seconds.
- Changed a **person or a set** in `engine/`? Everything that uses the engine is drawn again. Look at `--stills` first.

## Rules that keep it good

- Everything between "What if" and the end speaks to the viewer: "you", "your grandma".
- Show it early, use it late: the thing that saves the day at the end was in the picture near the start.
- The camera always moves a little (slow push) or cuts. Never a frozen frame.
- Low camera for power, high camera for small and helpless.
- Text on the picture is rare and short, low on the left, never over a face.
- The hero must be the user's **own** character. Never copy TOI, Miko or any other channel, film, game or brand, not even when asked. Offer to design a new one: round head, big eyes, thick brows, one thing people remember. If a person is famous or real, make a made-up person instead.
- Do not put real logos, songs or film sounds into it.
- Be honest: if a shot is not good yet or a tool failed, say it and fix it. Never say "done" before you have looked at the pictures.

## Files

| Path | What |
|---|---|
| `films/NAME/script.json` | title, story, voices, spoken lines |
| `films/NAME/film.js` | the shots |
| `films/NAME/sounds.json` | sounds, silence, music |
| `films/NAME/check/` | check pictures |
| `films/NAME/out/` | finished videos, numbered |
| `engine/` | drawing, people, faces, sets, camera |
| `tools/` | setup_check, new_film, voice, render, sounds, mix |
| `films/cast`, `films/recipes`, `films/example` | everything in the kit, twelve shots to copy, a finished short film |

If a tool stops, it says why in plain words after `STOP:`. Read that first. For anything else see the table at the end of `references/checklist.md`.
