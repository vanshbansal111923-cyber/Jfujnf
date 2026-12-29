# Places, props and light

See them: `pictures/places.jpg`. Metres everywhere, the hero is about 1.5 m tall with hair, the middle of the face is at y 1.18 (`HERO8` about .93). +x is right, +y is up, +z comes to the camera.

## Build a world in layers

Every picture needs three layers, or it looks empty:
1. **Front**: something close, a bit soft. A table edge, a jar, a shoulder.
2. **Middle**: the person who acts.
3. **Back**: a wall with a window, houses, hills. Never a plain colour.

Bright and warm where the face is. The thing that matters has the strongest colour in the picture.

## Ready sets

```js
SET.sky(scene);                       // or SET.sky(scene, SKY.sunset), SKY.night, SKY.space
const K = SET.kitchen(scene), street = S2.street(scene), bed = S2.bedroom(scene);
const go = places({ kitchen: K, street, bed }, S);    // only one place is visible at a time
go('kitchen', LIGHT.room);            // first line in every shot
```

| Set | Where things are |
|---|---|
| `SET.kitchen(scene)` | round table in the middle at `[0, 0, .15]`, 0.6 m radius, top at `K.top` (.62). Counter and window at the back (z -2). Fridge `K.fridge`, home `[1.72, 0, -1.72]`. Pantry door on the right wall: `K.door.rotation.y` opens it, behind it stands a giant jar `K.big`, `K.bulb.intensity` is the lamp in there |
| `S2.street(scene)` | road along z, from x -3.5 to 3.5, pavement at y .15 outside of that, crossing near z 0. It goes uphill behind z -6: height at z is `S2.hy(z)`. Houses left and right |
| `S2.bedroom(scene)` | room of a gamer: desk with a big screen at the back wall (z about -1.8), window left, door in the front. Lights: `bed.glow.intensity`, `bed.pink.intensity`. Number on the screen: `bed.count(1000)` |

Put grandma behind the table (z -.4 to 0) and the camera in front of it (z 1.4 to 2.6).

## New places

```js
const school = room(scene, { w: 6, d: 5.4, wall: '#ffe2a8', stripe: '#ffd894', floor: 'planks' });
sign(school, [1.35, 1.6, -2.66], 2.0, 1.05, ['2 + 2 = ?']);
table(school, [0, 0, .1], { w: 1.0, d: .5 }); chair(school, [0, 0, .75], PI); shelf(school, [-2.65, 0, -2.45], { w: .6 });
const green = park(scene);            // grass, path, trees, hills
```

- `room(scene, { w, d, h, wall, stripe, floor, floorC, trim, window, outside, rug })`. Floor `'planks'`, `'tiles'` or `'check'`. Middle of the floor is `[0, 0, 0]`. `window: null` for none.
- `sign(parent, position, width, height, [lines], { bg, fg, frame, ry, size, glow })`, `note(parent, w, h, [[text, height 0..1, size, colour], ...])`
- A room has walls on all four sides: keep the camera inside it.

Anything else, from simple parts (`p` = position, add `{ hull: 1 }` for the black outline):

```js
const g = group(green, [1, 0, 0]);                              // a group moves as one thing
box(g, [1, .5, .4], [0, .25, 0], SET.M('#e2374a'), { hull: 1, b: .05 });    // size, position, colour. b = round edges
ball(g, .3, [0, .8, 0], SET.M('#ffd24a'), { hull: 1 });
cyl(g, .1, .1, .6, [.4, .3, 0], SET.M('#5fb0e8'), { hull: 1 });
```

Bare boxes and balls look cheap. Round the edges, use three sizes of detail (big shape, middle parts, small things like buttons, handles, stripes) and two or three colours. Import what you use from `/engine/core.js`.

## Props

`SET.jar(scene, p, scale, { label, lid })` with `jar.lid` · `SET.groceryBag(scene, p, scale)` · `SET.stopwatch(scene)` with `watch.draw(seconds)` · `S2.bus(scene)`: front bumper at z 0, body behind it, `bus.crumple(0..1)`, `bus.wheels` · `S2.car(scene, p, turn, colour)` · `S2.house(...)` · `S2.award(scene, { name, number })` · `new S2.Bot(scene, { body, screen })` · `SET.tree`, `SET.bush`, `SET.flowers`

Move a prop: `D.put(jar, [x, y, z], [rx, ry, rz])`. In a hand: `D.hold(jar, hero, 1, [0, .5, .3])` (1 = right hand, -1 = left).
Put every prop into `hide: [...]` in `D.play`, then a shot only shows what it places itself.

## Light: `go('kitchen', LIGHT.room)`

`day` outside · `room` inside, soft · `window` inside, sun from behind · `low` inside, dramatic, for effort · `sunset` · `night` · `alarm` red, danger

Your own: `{ ...LIGHT.day, dir: [-.5, .4, .6] }`. `dir` is where the sun comes from. Keep its z above 0, then faces are lit from the camera side.
