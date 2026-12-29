# Start here

This kit makes "What If" cartoon videos with Claude. You give the idea. Claude writes the story, waits for your okay, then makes the voices, the pictures, the sounds and the finished video.

You do not need to know how to code.

## What you need

- A Windows PC or a Mac, about 2 GB of free space
- **Claude Code** (https://claude.com/claude-code), in the terminal or in the Claude desktop app. It needs a paid Claude plan or API credits.
- **Python 3.10 to 3.13**, free: https://www.python.org/downloads/ . On Windows tick "Add python.exe to PATH" in the installer. The very newest Python can be too new for the free voices, so take 3.13.

Everything else is free and Claude installs it for you, after asking.

## The first time

1. **Unzip** the download. Windows: right click, "Extract All". Do not work inside the zip.
2. **Open the folder in Claude Code.** It must be the folder where this file (`START-HERE.md`) is.
   - Desktop app: open "Code", choose the folder.
   - Terminal: go to the folder (`cd` and the path), then type `claude`.
   - Claude asks if you trust the folder. Yes.
3. Type:

   ```
   /what-if
   ```

4. Claude checks what is missing (Python packages, a small browser that draws the pictures, the free voices). Together about 1 GB, one time only. Say yes, and wait a few minutes.
5. Tell Claude your idea.

While it works, Claude asks before it runs a command or changes a file. That is normal.

## How a video is made

1. You give the idea, for example: `/what-if What if your grandma was secretly training you for 12 years?`
2. Claude writes the story and **stops**. Read it. Say "okay", or what you want to change.
3. Claude makes the voices and all the shots, and shows you one picture of every shot. Say "okay", or what you want to change.
4. Claude makes the video. One minute of film takes about 12 minutes on a normal laptop, longer if other big programs are open, and much longer on a computer without a graphics chip.
5. Your video is in `films/NAME/out/`. It is 1920 x 1080 with sound, ready for YouTube.

Start small: 15 to 30 seconds. Make it longer when you like the look.

## Ideas to try

- What if you could stop time, but only for 10 seconds?
- What if your dog was the boss of 1,000 dogs?
- What if your shadow was 5 seconds ahead of you?
- What if your teacher could hear every thought you have for one day?
- What if you were 1 cm tall for 24 hours?
- What if everything you draw became real, but only 3 times?

The formula: **What if + you + one crazy thing + a number.**

## Something looks wrong?

Say the second and what to change. Claude draws only that part again.

- "At second 12 the head is cut off."
- "At second 31 make the hit bigger and more slow before it."
- "The line at second 8 is boring, make it funnier."
- "The door sound at second 20 is too loud."

The old video stays. The new one gets the next number.

## Make it your own

Everybody who has this kit has the same blue starter hero. Give your channel its own face:

- "Make my own hero: curly red hair, green hoodie, star on the cheek."
- "I want a grey cat with a red tie as the hero."
- "Make a new place: a classroom with a green board."

Please do not copy characters of other channels, films or games.

What is in the kit: a hero in four ages, a girl, a mom, a grandma, a bus driver, four children, a cat, 16 faces, 7 hand shapes, a kitchen, a street, a gamer bedroom, a park, a room builder, a bus, cars, a robot, props, 20 sounds, and 12 finished shots to copy. Claude can look at them with "show me everybody in the kit".

Watch `films/example/example.mp4` to see what the kit makes. It was made only with the kit and a free voice.

## Voices

**Free (Kokoro).** Nothing to do. It runs on your own computer, no account. Try "let me hear five different voices". The voices are good, but not as lively as paid ones.

**ElevenLabs.** Better acting, but it needs your own account and uses your credits.

1. In ElevenLabs make an API key (your profile, "API Keys"). Copy the voice ID of each voice you want.
2. Give the key to your computer, **not to the chat**:
   - Windows: Start menu, type "environment variables", open "Edit environment variables for your account", "New". Name: `ELEVENLABS_API_KEY`. Value: your key. Then close Claude Code completely and open it again.
   - Mac: in the terminal type `export ELEVENLABS_API_KEY="your key"` and start `claude` in the same window.
3. Tell Claude: "Use ElevenLabs, the narrator is voice ID ..."

The key is a password. Do not send it to anybody. The kit reads it from there and never saves it.

For videos that earn money, look at the licence of your ElevenLabs plan. Free plans usually do not allow it.

## Music

Put a music file you are allowed to use into the folder `music`, then say "use my music". Good and free: the Audio Library in YouTube Studio. It gets quiet by itself when somebody talks.

## Common problems

| Problem | Help |
|---|---|
| `/what-if` is not in the list | You opened the wrong folder. Windows often makes a folder inside a folder. Open the one where `START-HERE.md` is, and start Claude Code new |
| "python is not recognized" | Python is not installed, or the box "Add python.exe to PATH" was not ticked. Install it again, then close and open everything |
| The Microsoft Store opens when Python should start | Same as above: install Python from python.org |
| Install fails at `kokoro-onnx` or `onnxruntime` | Your Python is too new or too old. Install 3.13, delete the folder `.venv` in the kit, type `/what-if` again |
| It says "no graphics card found" | It works, but slowly. Make short films, or ask for the quick draft first |
| Drawing takes very long | Close games, video programs and browser tabs. Never let two videos draw at the same time |
| It stopped in the middle | Say "go on". Finished shots are saved and not drawn again |
| The look or the story is boring | Say what you miss, in plain words: "more funny", "more big", "faster at the start" |
| Something else | Copy the red text, or say "it does not work, look why" |

## Files, if you are curious

`films` your videos · `engine` the cartoon engine · `tools` the programs · `sounds/my` your own sounds · `music` your own music · `.claude/skills/what-if` the guide Claude reads (you can read it too)

Your computer does the drawing and the free voices. Nothing is uploaded by the kit, except the text of your lines when you use ElevenLabs. What you type to Claude goes to Claude, as always.

Licences of the parts made by others: `THIRD-PARTY.md`
