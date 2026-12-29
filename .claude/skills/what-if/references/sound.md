# Sound

## Rules

- **One literal sound for one thing that happens.** The jar lands: `thud`. The door opens: `door`. No sound for a camera cut, for a face or for a title.
- About one sound every 2 to 3 seconds. More is noise.
- The voice is always the loudest. Put a sound into the pause between two lines if you can.
- **A short silence before the big moment** (0.5 to 0.8 s). It makes the hit feel twice as big.
- The hit is the loudest sound of the film. Only one like that.
- Music is optional. Only files the user is allowed to use, for example from the YouTube Audio Library. No songs from the radio, no film music.

## The kit's own sounds

They are made by `tools/sounds.py` with maths, not recorded, so there is no licence to think about. They are created when you need them the first time. List with length and loudness: `python tools/sounds.py`

| Name | For |
|---|---|
| `whoosh` `swish` | something big flies past, a small quick move |
| `pop` `ding` `sparkle` `boing` | a thing appears, right answer, a twinkle, a silly bounce |
| `tap` `click` `knock` | finger on a table, switch or watch, three knocks |
| `thud` `boom` | something heavy lands, something very big lands |
| `crack` `debris` `crash` | the floor breaks, pieces fall, THE hit |
| `riser` | tension that grows until the hit |
| `door` `slide` `steps` | door, push over a table, four steps |
| `engine` `alarm` | a car or bus comes, danger |

They are simple. For a better one the user can put their own wav or mp3 into `sounds/my/`, and you use its file name: `bark.wav` is `"bark"`. Their own file wins if the name is the same.

## sounds.json

```json
{
  "silence": [{ "before": "shot:6", "seconds": 0.7 }],
  "sounds": [
    { "name": "thud",  "at": "shot:3+0.22" },
    { "name": "riser", "until": "shot:6", "gain": -16 },
    { "name": "crash", "at": "shot:6" },
    { "name": "door",  "at": "g2:door-0.1", "gain": -14 }
  ],
  "music": [{ "file": "funny.mp3", "from": 0, "to": "shot:6", "gain": 0, "fade_out": 0.2 }]
}
```

**When** (`at`, `until`, `before`, `from`, `to`): a second `12.5`, a shot `"shot:6"`, a line `"n2"`, its end `"n2.end"`, a word `"n2:jar"`, `"end"`. Each with `+0.2` or `-0.2`. Use shots and lines, not seconds: then the sound moves with them.

- `gain`: loudness in dB. Leave it out first, each sound has a good one. -6 is about half as loud.
- `until`: the sound ends there. Right for `riser`.
- More: `length`, `fade_in`, `fade_out` in seconds. Music also `skip` (start later in the file).
- Music goes down by itself while somebody talks.
- A film without a voice needs its length: `"length": 8`.

The mix is always at about -14.5 LUFS, which is right for YouTube. `python tools/mix.py NAME` makes only `mix.wav`, for a quick listen.

You cannot hear it. Check with numbers (what the tool prints) and ask the user: "Is any sound too loud, too late, or not needed?"
