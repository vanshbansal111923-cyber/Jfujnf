# Shots and camera

Pictures of the twelve ready shots: `pictures/recipes.jpg`. The code for each one: `films/recipes/film.js` (copy the shot, change people, places and numbers).

## How a film file works

```js
await D.play({
    hide: [jar, bus], fx,                     // props that are off unless a shot places them
    before() { },                             // runs before every picture: put moved things back
    shots: [
        // SHOTS
        [0, (u, k, t) => { ... }],            // first shot starts at 0
        [D.start('g1', -.1), (u, k, t) => { ... }],
        // END SHOTS
    ]
});
```

`u` = seconds since the shot started. `k` = 0 to 1 through the shot. `t` = seconds since the film started.
Every shot function draws one picture at one moment. Set **everything** the shot needs in it: place, light, people, props, camera. Nothing is remembered from the picture before, so no counters, no `Math.random()`. Movement comes from `u`, `k` or `t`.

Start times: `D.start('n2')`, `D.end('n2')`, `D.word('n2', 'bus')`, each with a small shift: `D.start('n2', -.1)`. Cut about 0.1 s before the line begins. Line times are exact, word times are an estimate (up to 0.4 s off).

One shot, in this order:

```js
[D.start('n2', -.1), (u, k, t) => {
    go('kitchen', LIGHT.room);                                                   // 1 place and light
    D.put(jar, [.05, K.top, .30]);                                               // 2 props
    gran.at([-.42, 0, .02], .45).pose({ face: 'warm', ...D.tk('G', t) }, t);     // 3 people
    cam(k, { a: [.42, 1.0, 1.66], b: [.32, .98, 1.42], la: [-.14, .95, .1], f: 41, f2: 38, ap: .04 }, t);   // 4 camera
    D.star(gran.head.localToWorld(V(.16, .05, .27)), (u - .5) / .5);             // 5 things on top, after the camera
}],
```

Helpers: `clamp(x)` 0 to 1, `lerp(a, b, k)`, `ease(k)` soft start and end, `out(k)` fast then slow, `inn(k)` slow then fast, `back(k)` goes a bit too far and comes back. Something that happens from second 0.4 to 0.7 of the shot: `ease((u - .4) / .3)`.

## Camera: `cam(k, { ... }, t)`

| | |
|---|---|
| `a`, `b` | camera position at the start and at the end of the shot |
| `la`, `lb` | the point it looks at, start and end |
| `f`, `f2` | zoom. 28 close, 40 normal, 55 wide |
| `e` | how it moves: `ease` (default), `out` for a fast push that lands, `x => x` for even |
| `ap`, `foc` | background blur 0 to .05, distance that is sharp (default: the point it looks at) |
| `sz`, `sh` | size and middle of the area with good shadows. Outside 7 to 12, in a room 3 to 4 |
| `roll` | tilt, .05 is a lot |

## Camera rules

- A new shot every 1.5 to 2 s. The hit itself can be 0.3 to 0.5 s. After the hit stay 1.2 to 2 s.
- **Always a slow push or a cut.** Move the camera 0.1 to 0.35 m in a shot. Never a standing picture.
- Change the size with every cut: wide, medium, close. Two shots with the same size after each other look like a mistake.
- **Low camera (y .4 to .8, looking up) for power.** High camera for small, helpless, lost.
- Face shots: camera at the height of the face or a bit below. Leave room over the hair.
- One thing for each shot. If two things happen, make two shots.
- Stay on one side of the two people who talk, so nobody jumps from left to right.
- A person who runs or looks to the right keeps going right in the next shot.

## Power tools

| What | How |
|---|---|
| Speed lines | `D.speed({ n: 60, r0: .46 })`. For effort, threat, shock. Dark ones for a sly look: `c: 'rgba(27,18,54,.85)'` |
| Impact picture, black and white | `D.impact(u, V(0, .95, 0))` in the hit shot, after `cam`, with `ap: 0`. The lines run to that point |
| Knock of the camera | `D.shake(t, HIT, .08, 6)` in the hit shot **and** in the shot after it |
| Shaking all the time | `D.rumble(t, .01)` |
| Pieces | `fx.chunk(t, HIT, V(0, .9, .1), { n: 30, size: .1, c: ['#ffc21a', '#6d6a86'] })` |
| Dust | `fx.puff(t, HIT, V(0, .1, .5), { n: 20, size: .25, ring: true })` |
| Sparks | `fx.streak(t, HIT, point, S.camera, { n: 24, c: ['#ffd24a', '#fff6cf'] })` |
| Ring on the floor | `fx.ring(t, HIT, V(0, .05, .4), { r: 6 })` |
| Confetti | `fx.confetti(t, t0, V(0, 2, 0))` |
| Cracks | `const crack = crackDecal(scene, 2)`, put it 1 cm over the floor, turned `[-PI / 2, 0, 0]` |
| Twinkle | `D.star(point, (u - .5) / .5, 200)` |
| Sweat | `D.sweat(hero.head.localToWorld(V(.25, .20, .06)), u)` |
| Big text | `D.title('AGE 8', u, 1.5)`: low left, short, once in a while |
| White flash, fade to black | `D.flash(1 - u / .15)`, `D.fade(k)` |
| Zoom blur | `S.fin.zb.value = k * .10` |

`fx` is `new S2.FX(scene, 40, 40, 10)`: how many dust balls, pieces and confetti papers can be in one picture (for confetti take 300). All of these take the time of the hit, so they go on over the cut: use the same `HIT` in both shots.

## The hit, in four shots

1. **The threat.** Low camera, it gets big fast, speed lines, rumble.
2. **The breath.** 0.6 to 1 s, very close and very slow: a hand, an eye. Sounds stop (`"silence"` in sounds.json).
3. **The hit.** A **new** camera side. 0.1 s negative, 0.25 s black and white, pieces, one hard knock. 0.33 to 0.4 s long.
4. **After the hit.** Wide, slow, dust and pieces still fly, the hero has not moved. Stay.

Shots 5 to 7 in `films/recipes/film.js` and 5 to 7 in `films/example/film.js` show it.

## What makes it slow to draw

People, places and trees cost time. Build only the places the film uses, give small people `lod: 1`, and keep the sky, one place and the people. A film with one place loads in about 5 seconds, with all of them in about 30.
