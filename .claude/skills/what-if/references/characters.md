# Characters

See everybody: `pictures/people.jpg`, or `python tools/render.py cast --stills`.

## Rules

- Round head, big. The head is about a third of the body. Big eyes, thick brows, small body: the face can be read on a phone.
- **One thing people remember.** A plaster on the cheek, one lock of hair, red glasses. One, not five.
- Two main colours for each person. Two people in the same shot never wear the same colour, and nobody has the colour of the wall behind them.
- The hero must be the user's own. Never rebuild TOI, Miko or anybody else's character, also not "nearly". The starter hero is only a start: every user of this kit has the same one, so change at least hair, top colour and the one thing.

## The people in the kit (`engine/people.js`, at the end of the file)

`HERO`, `HERO5`, `HERO8`, `HERO12` (the hero at 5, 8 and 12 years), `GIRL`, `KIDS[0..3]`, `GRANDMA`, `MOM`, `DRIVER`, and a cat (`cat(scene)` in `engine/builders.js`)

## Make your own hero

Change the line that starts with `export const HERO =`. The younger ones and the pictures on the kitchen wall take most of it over by themselves. Then look: `python tools/render.py cast --stills`.

| Option | What it does | Values |
|---|---|---|
| `hair` | hair style | `'spiky'` `'curls'` `'bob'` `'pony'` `'bun'` `'sides'` `'grandma'`, or leave it out |
| `hairC`, `browC` | hair colour, brow colour | `'#5a3426'` |
| `tuft`, `tuftC` | bare head with one lock of hair (then no `hair`) | `tuft: 3`, `tuftC: '#7a4a2f'` |
| `beanie` | knitted hat, two colours (then no `hair`) | `['#e2374a', '#ffffff']` |
| `capC` | cap colour (good with `hair: 'sides'`) | `'#3f5fa8'` |
| `mark`, `markC` | the thing on the cheek | `'plaster'` `'freckles'` `'star'` |
| `glasses`, `earrings`, `pearls`, `beard` | extras | colour, colour, `1`, colour |
| `top` | clothes | `'hoodie'` `'tee'` `'cardigan'` `'robe'` |
| `c1`, `c2` | main colour of the top, darker second colour | `c2` = `c1`, a bit darker |
| `sleeve`, `cuff` | if they should differ from the top | colour |
| `skirt` | skirt with dots | `['#2f8f9f', ['#ffd9e2', '#ffc24a', '#ffffff']]` |
| `pants`, `shoe`, `sole`, `slipper` | colours | |
| `skin` | skin colour | from `'#fdf0e6'` to `'#8a5a44'` |
| `eyeS`, `eyeX`, `faceS` | eye size, distance of the eyes, size of the whole face | about 1.08, .30, 1.22 |
| `browT`, `browW` | brow thickness, brow width | .060, .165 |
| `lash`, `cheeks`, `wrinkles` | lashes, red cheeks 0 to 1, wrinkles | |
| `scaleBody`, `R`, `hand` | body size, head radius, hand size | child: .74, .25, .135 |
| `legs`, `torso`, `w` | leg length, body length, how wide | .50, .40, 1 |
| `name` | the name in the automatic check | |
| `lod: 1` | simpler and faster, for people far away | |
| `seed` | any number, so that people do not blink together | |

## A new person

Write it in the film (or at the end of `engine/people.js` if you want it in every film):

```js
const TEACHER = { ...HERO, name: 'TEACHER', hair: 'bun', hairC: '#2b2344', browC: '#2b2344', mark: null, glasses: '#2b2344', top: 'cardigan', c1: '#7fc8a9', c2: '#4f9f80', skin: '#c98a62', seed: 31 };
const teacher = new Person(scene, TEACHER);
```

**An animal:** `const boss = cat(scene, { fur: '#8f8aa8', dark: '#6f6a88', tie: '#e2374a' });` from `/engine/builders.js`. It is a small `Person` with ears, whiskers, a tail and a tie, so it acts like everybody else. Copy the function `cat` for a dog, a bear or a rabbit and change the ears. Things you add to `person.head` move with the head.

**A thing as a character:** build the body from `ball`, `box` and `blob` in a group. See `Bot` in `engine/sets2.js`, a small robot with a face on a screen.

## Acting: `person.at([x, y, z], turn).pose({ ... }, t)`

Feet at `y`. Turn 0 looks to the camera side (+z), `PI` looks away, `yaw([x, y, z], [x, y, z])` from film.js gives the turn from one place towards another.

| Option | What | Example |
|---|---|---|
| `face` | `calm happy joy smug flat worry scared shock strain mad focus sad sly awe sleepy warm` | `'shock'`, or a change: `['calm', 'sly', ease(u / .4)]` |
| `look` | where the eyes look: left/right, down/up, -1 to 1 | `[.3, -.2]` |
| `head` | head turn, nod (+ is down), tilt | `[.2, .1, .05]` |
| `talk` | mouth 0 to 1. Real speech: `...D.tk('H', t)` with the speaker letter from script.json | |
| `lean`, `side`, `twist`, `crouch` | body forward, sideways, turned, bent knees | `lean: .2` |
| `hl`, `hr` | left and right hand: `[x, y, z]` from the person's own feet, or `V(x, y, z)` for a place in the world | `[.28, .8, .2]` |
| `pl`, `pr` | hand shape: `rest open fist point grip stop pinch` | |
| `dl`, `dr` / `nl`, `nr` | where the fingers point / where the palm looks | `[0, 1, 0]` / `[0, 0, 1]` |
| `el`, `er` | where the elbow goes | `[-1, .1, 0]` |
| `fl`, `fr` | feet `[x, y, z, tilt]` | |
| `...walk(phase, step, lift)` | walking feet. `phase` = `u * 7` | |
| `blink: 0`, `still: 1` | no blinking, no idle breathing | |

Left and right are the person's own.

**Hands.** Reach is about 0.45 from the shoulder. For the starter hero the shoulder is at about y .87, for `HERO8` .65 (reach .35), for grandma .79. Keep hands in front of the body (z .1 to .4) or at the sides, never behind it, never in front of the mouth. With no `hl`/`hr` the arms hang down, which is fine for the one who listens.

**Acting rules.** One feeling for each shot. The one who listens reacts too. Somebody very strong looks bored, that is the joke. For a change, use two faces: `['calm', 'shock', k]`.
