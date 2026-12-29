# Checklist: look at every picture

Open the pictures. Do not trust the code.

## In every shot

- [ ] Can you tell in one second what happens?
- [ ] **Head:** whole, with room over the hair. Cut only in an extreme close-up of the eyes, on purpose.
- [ ] **Hands:** in front of the body or at the sides. Not behind the back, not over the face, not inside a table or a body. Both arms end in a hand.
- [ ] A hand that holds something really touches it.
- [ ] **Feet** on the floor. Not in it, not over it.
- [ ] **Face:** bright enough, both eyes free, the feeling fits the line.
- [ ] **Text:** low on the left, short, not over a face, not cut.
- [ ] Nobody stands in front of the important thing.
- [ ] Front, middle and back are there. No empty wall behind a face.
- [ ] No black or white holes, no missing walls.

## In the whole film

- [ ] The crazy thing is in the first picture.
- [ ] A new shot every 1.5 to 2 s. None under 0.7 s except the hit. None over 4 s.
- [ ] The size changes at every cut.
- [ ] The camera moves in every shot.
- [ ] What saves the day at the end is seen early.
- [ ] Silence before the hit, and time after it.
- [ ] The mouth of the right person moves: speaker letter in `D.tk('G', t)` = `who` in script.json.
- [ ] The end comes right after the twist.

## Usual mistakes and the fix

| You see | Do this |
|---|---|
| Head cut at the top | `la` a little higher (+.04) or `f` bigger (+4) |
| Person too small, empty picture | camera nearer, or `f` smaller |
| Hand behind the body | `hl`/`hr` with z .15 to .35 |
| Hand over the mouth | hand lower (y -.15) or more to the side (x +-.28) |
| Hand does not reach | person nearer to the thing, or more `lean` |
| Everything soft | `foc` = distance from the camera to the face, or `ap` smaller. In the hit shot `ap: 0` |
| Face dark | `LIGHT.room` or `LIGHT.day`, or your own light with `dir` z over .4 |
| Shadow missing or ugly | `sz` 3 to 4 in a room, 7 to 12 outside |
| Too fast, nobody can follow | fewer shots, or a bigger `gap` before the next line |
| Hit feels weak | silence before it, a new camera side, `D.shake` also in the next shot, stay 1.5 s after it |
| A prop hangs in the air in another shot | it is not in `hide: [...]` |
| A thing stays moved in later shots | put it back in `before()` |
| Movement jumps at a cut inside one action | both shots must use the same moment: `HIT`, and `t` instead of `u` |

## When a tool stops

| Message | Do this |
|---|---|
| "mistake in films/.../film.js" | it names the file and the line. Often a missing import or bracket, or a word that is spelled wrong |
| "film.js asks for the voice line ..." | the id is not in script.json, or run `voice.py` again |
| "Starts must go up" | a shot starts before the one in front of it. Look at the times `voice.py` printed |
| "the story is not approved yet" | show the story, wait for the yes, then `"approved": true` |
| "look at the check pictures first" | `render.py NAME --stills` |
| "... is missing. Run: setup_check" | run it, ask the user, install |
| "no graphics card found: ... SLOW" | normal on some computers. Use `--draft`, keep the film short |
| Computer is hot or slow | close other big programs. One render at a time |
