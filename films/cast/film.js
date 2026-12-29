// THE CAST: a picture book of everybody and everything in the kit. No voice, only for looking.
// python tools/render.py cast --stills        Look at check/stills.jpg after you change a person in engine/people.js
import { THREE, V, PI, sin, stage, box, toon, FONT } from '/engine/core.js';
import { Person, FACE, HERO, HERO5, HERO8, HERO12, GIRL, KIDS, DRIVER, GRANDMA, MOM, walk } from '/engine/people.js';
import * as SET from '/engine/sets.js';
import * as S2 from '/engine/sets2.js';
import { LIGHT, SKY, places, room, park, table, chair, shelf, sign, cat } from '/engine/builders.js';
import { director } from '/engine/film.js';
const S = stage(), { scene } = S, D = await director(S, { dur: 11 });
const studio = new THREE.Group(); scene.add(studio);
box(studio, [24, .2, 20], [0, -.1, 0], toon('#c9b8ea', { brush: .12, bs: 2 }));
box(studio, [24, 8, .2], [0, 4, -2.6], toon('#efe6fb', { brush: .08 }));
const sky = SET.sky(scene), kitchen = SET.kitchen(scene), street = S2.street(scene), bus = S2.bus(scene), bedroom = S2.bedroom(scene), award = S2.award(scene, { name: 'BEST GRANDMA', number: '1' }), bot = new S2.Bot(scene), jar = SET.jar(scene), watch = SET.stopwatch(scene), bag = SET.groceryBag(scene, [0, 0, 0]);
const school = room(scene, { w: 6, d: 5.4, wall: '#ffe2a8', stripe: '#ffd894', floor: 'planks' }), green = park(scene);
sign(school, [1.35, 1.6, -2.66], 2.0, 1.05, ['2 + 2 = ?']); for (const x of [-1.5, 0, 1.5]) { table(school, [x, 0, .1], { w: 1.0, d: .5 }); chair(school, [x, 0, .75], PI); } shelf(school, [-2.65, 0, -2.45], { w: .6 });
const go = places({ studio, kitchen, street, bedroom, school, green }, S);
const P = c => new Person(scene, c), hero = P(HERO), five = P(HERO5), eight = P(HERO8), twelve = P(HERO12), girl = P(GIRL), kids = KIDS.map(P), driver = P({ ...DRIVER, lod: 0 }), gran = P(GRANDMA), mom = P(MOM), kitty = cat(scene);
const label = (s, v) => D.draw(x => { const [a, b] = D.scr(v); x.font = `900 34px ${FONT}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#ffffff'; x.strokeText(s, a, b); x.fillStyle = '#1b1236'; x.fillText(s, a, b); });
const faces = Object.keys(FACE), hands = ['rest', 'open', 'fist', 'point', 'grip', 'stop', 'pinch'];
const row = (list, gap, t, pose = {}) => list.forEach(([p, n], i) => { const x = (i - (list.length - 1) / 2) * gap; p.at([x, 0, 0], 0).pose({ look: [0, 0], blink: 0, ...pose }, t); label(n, V(x, -.13, .25)); });
await D.play({
    hide: [bus, award, bot.g, jar, watch, bag],
    shots: [
        // SHOTS
        [0, (u, k, t) => { go('studio', LIGHT.room); sky.g.visible = false; row([[five, 'HERO5'], [eight, 'HERO8'], [girl, 'GIRL'], [twelve, 'HERO12'], [hero, 'HERO'], [mom, 'MOM'], [gran, 'GRANDMA'], [driver, 'DRIVER']], .68, t, { face: 'happy' }); D.cam(k, { a: [0, 1.0, 5.4], la: [0, .74, 0], f: 34, ap: .01, sz: 4 }, t); }],
        // the 16 faces, eight at a time
        ...[0, 1].map(n => [1 + n, (u, k, t) => { go('studio', LIGHT.room); const L = [hero, five, eight, twelve, girl, mom, gran, driver].map((p, i) => p); for (let i = 0; i < 8; i++) { const p = L[i], f = faces[n * 8 + i], x = (i % 4 - 1.5) * 1.15, y = i < 4 ? 1.62 : -.22; p.at([x, y + 1.0 - p.C.legs * (p.C.scaleBody || 1) - p.C.torso * (p.C.scaleBody || 1), 0], 0).pose({ face: f, look: [0, 0], blink: 0, talk: 0 }, t); label(f, V(x, y + 1.70, 0)); } D.cam(k, { a: [0, 1.98, 5.4], la: [0, 1.98, 0], f: 37, ap: 0, sz: 4 }, t); }]),
        [3, (u, k, t) => { go('studio', LIGHT.room); const L = [hero, twelve, eight, girl, gran, mom, driver]; L.forEach((p, i) => { const x = (i - 3) * .74; p.at([x, 0, 0], 0).pose({ face: 'calm', look: [0, 0], blink: 0, hr: [.24, p.C.legs * (p.C.scaleBody || 1) + p.C.torso * (p.C.scaleBody || 1) - .06, .34], pr: hands[i], dr: [0, 1, .1], nr: [0, 0, 1] }, t); label(hands[i], V(x, -.13, .25)); }); D.cam(k, { a: [0, 1.0, 5.4], la: [0, .74, 0], f: 34, ap: .01, sz: 4 }, t); }],
        [4, (u, k, t) => { go('kitchen', LIGHT.window); sky.g.visible = true; gran.at([-.75, 0, -.1], 1.1).pose({ face: 'warm', hr: [-.1, .72, .36], pr: 'open' }, t); D.put(jar, [.05, kitchen.top, .30], [0, -.2, 0], 1.25); hero.at([.98, 0, .1], -1.0).pose({ face: 'worry' }, t); D.cam(k, { a: [.25, 1.3, 2.6], la: [.05, .9, -.4], f: 48, ap: .02 }, t); }],
        [5, (u, k, t) => { go('street', LIGHT.day); D.put(bus, [0, S2.hy(-12), -9], [Math.atan(S2.slope(-13)), 0, 0]); bus.crumple(0); hero.at([-.6, 0, .8], .3).pose({ face: 'shock', hl: [-.3, .8, .2], hr: [.3, .8, .2], pl: 'open', pr: 'open' }, t); D.cam(k, { a: [1.4, .85, 3.4], la: [.1, 1.4, -5], f: 48, ap: .008, foc: 5, sz: 12, sh: [0, 0, -4] }, t); }],
        [6, (u, k, t) => { go('bedroom', LIGHT.night); bedroom.glow.intensity = 2.6; bedroom.pink.intensity = 2; bot.at([-.95, .69, -1.4], .6).pose({ eye: 'happy', hr: [.4, .5, .1], pr: 'open' }, t); mom.at([.62, 0, -.75], .55).pose({ face: 'sleepy' }, t); D.cam(k, { a: [.7, 1.35, 1.6], la: [-.1, .95, -1.4], f: 46, ap: .02 }, t); }],
        [7, (u, k, t) => { go('school', LIGHT.room); girl.at([.2, 0, -.75], .1).pose({ face: 'joy', hr: [.26, 1.12, .12], pr: 'open', dr: [.1, 1, 0], nr: [0, 0, 1] }, t); kids[0].at([-1.3, 0, -.6], .5).pose({ face: 'awe' }, t); kids[1].at([1.7, 0, -.6], -.4).pose({ face: 'flat' }, t); D.cam(k, { a: [-.7, 1.25, 2.6], la: [.3, 1.0, -1.6], f: 50, ap: .015 }, t); }],
        [8, (u, k, t) => { go('green', LIGHT.day); hero.at([-.5, 0, .1], .5).pose({ face: 'happy', ...walk(t * 7), hl: [-.25, .56, .10], hr: [.25, .56, .06] }, t); kids[2].at([.7, 0, -.2], -.2).pose({ face: 'joy' }, t); kids[3].at([1.3, 0, .1], -.5).pose({ face: 'happy' }, t); kitty.at([-1.35, 0, .35], .35).pose({ face: 'smug', look: [0, 0], hr: [.24, .66, .20], pr: 'point', dr: [.2, 1, .2], nr: [0, 0, 1] }, t); D.cam(k, { a: [.05, .9, 3.9], la: [.0, .85, -1], f: 44, ap: .012, sz: 6 }, t); }],
        [9, (u, k, t) => { go('green', LIGHT.sunset); D.put(award, [1.4, 0, -.6], [0, -.4, 0], 1.5); gran.at([-.35, 0, .3], .5).pose({ face: 'joy', hl: [-.40, .98, .10], hr: [.40, .98, .10], pl: 'fist', pr: 'fist' }, t); D.cam(k, { a: [-.4, 1.0, 3.6], la: [.5, .9, -.5], f: 42, ap: .015, sz: 6 }, t); }],
        [10, (u, k, t) => { go('kitchen', LIGHT.room); D.put(jar, [-.32, kitchen.top, .35], [0, .1, 0], 1.25); D.put(watch, [.02, kitchen.top + .10, .42], [0, 0, 0], 1.6); watch.draw(3); D.put(bag, [.34, kitchen.top, .22], [0, -.2, 0], .9); D.cam(k, { a: [0, .95, 1.6], la: [0, .80, .25], f: 38, ap: .02 }, t); }],
        // END SHOTS
    ]
});
