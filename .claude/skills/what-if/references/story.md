# Story

## The title: What if + you + one crazy thing + a number

- What if your grandma was secretly training you for 12 years?
- What if you could stop time, but only for 10 seconds?
- What if your dog was the boss of 1,000 dogs?
- What if you were 1 cm tall for one day?
- What if your shadow was 5 seconds ahead of you?

Good: one crazy thing, easy to see in one picture, about the viewer. The number makes it a real rule that can go wrong.
Not good: two crazy things at once, a question about science that needs explaining, a topic without "you".

## The five parts

1. **The secret.** The crazy thing, in the first picture and the first sentence. No hello, no "in this video".
2. **Three funny clues.** Small, normal moments that are a bit too strange. Each one bigger than the last. Each one is a picture, not an explanation.
3. **The disaster.** Now it is serious. Something big comes, and there is no time.
4. **The big moment.** The secret pays off in one action. Short silence before it, then the hit. Hold the picture after it.
5. **The twist.** One last line that turns it around or makes it bigger. End there. No "thanks for watching".

**Show it early, use it late.** What saves the day in part 4 was in the picture in part 1 or 2, as a joke. The pickle jar nobody can open early, the same hand stops the bus later. The viewer thinks "ohh, that is why".

## Length

| Film | Spoken words | Shots | Split: secret / clues / disaster / big moment / twist |
|---|---|---|---|
| 15 s | 30 to 38 | 7 to 10 | 3 / 5 / 3 / 2 / 2 s |
| 30 s | 65 to 80 | 15 to 18 | 4 / 12 / 5 / 5 / 4 s |
| 60 s | 130 to 160 | 30 to 38 | 6 / 26 / 11 / 9 / 8 s |

First film: 30 seconds. Longer only when the story needs it. Never fill time.

## How the lines sound

- Talk to the viewer: "you", "your grandma". Now, not then: "she looks at you", not "she looked at you".
- Short lines. 4 to 12 words. One idea per line.
- Words a ten year old uses.
- Say what the picture cannot show. If we see the bus, do not say "a bus is coming". Say "No brakes."
- Let people in the story talk too. One short line from grandma is better than two lines about her.
- Give silent jokes room: `"gap": 0.8` on the next line. Before the big moment the gap is 1 to 2.5 seconds, for the breath and the hit.
- Write numbers and short forms the way they are spoken: "one hundred", "US" (not "U.S.", the dots make the voice stop).

## script.json

```json
{
  "title": "What if ...?",
  "approved": false,
  "voice_engine": "kokoro",
  "voices": {
    "N": { "name": "narrator", "kokoro": "am_michael", "speed": 1.12, "elevenlabs": "" },
    "G": { "name": "grandma",  "kokoro": "bf_isabella", "speed": 0.92, "elevenlabs": "" }
  },
  "story": { "secret": "", "clues": ["", "", ""], "disaster": "", "big_moment": "", "twist": "" },
  "lines": [
    { "id": "n1", "who": "N", "text": "What if your grandma was secretly training you?", "gap": 0.1 },
    { "id": "g1", "who": "G", "text": "Again, dear.", "gap": 0.3, "speed": 0.85 }
  ],
  "tail": 1.3
}
```

- `id`: every line its own. The shots use it: `D.start('g1')`.
- `gap`: silence before this line, in seconds. `tail`: silence after the last one.
- `speed`: 0.5 to 2 (ElevenLabs 0.7 to 1.2). A line can have its own.
- Narrator 1.05 to 1.15. Old, sly or sleepy people slower, children faster.

## Before you show it to the user

- Does the crazy thing come in the first three seconds?
- Can you draw every clue? If a clue is only words, change it.
- Is the thing from the big moment already in the picture early?
- Read the lines without pictures: is there one you can take out? Take it out.
- Is it free of real people, brands and other people's characters?
