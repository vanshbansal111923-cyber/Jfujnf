// TITLE HERE. Shots are explained in .claude/skills/what-if/references/shots.md, ready shots to copy are in films/recipes/film.js
import { THREE, V, PI, sin, cos, clamp, lerp, ease, out, inn, back, stage, group, box, ball, cyl, toon } from '/engine/core.js';
import { Person, HERO, GRANDMA, walk } from '/engine/people.js';
import * as SET from '/engine/sets.js';
import * as S2 from '/engine/sets2.js';
import { LIGHT, SKY, places, room, park, table, chair, shelf, sign, note } from '/engine/builders.js';
import { director, yaw } from '/engine/film.js';
const S = stage(), { scene } = S, D = await director(S), { cam, tk } = D;
// ---------- places: only build what the film uses, every place costs loading time
SET.sky(scene, SKY.day);
const green = park(scene), go = places({ green }, S), fx = new S2.FX(scene, 40, 40, 10);
// ---------- people and props
const hero = new Person(scene, HERO);
// ---------- shots: [start second, (u, k, t) => {...}]   u = seconds in this shot, k = 0..1 through this shot, t = seconds in the film
await D.play({
    hide: [], fx,          // put every prop in hide: a shot shows only what it places itself
    before() { },          // runs before every picture: put moved things back
    shots: [
        // SHOTS
        [0, (u, k, t) => {
            go('green', LIGHT.day);
            hero.at([0, 0, 0], .2).pose({ face: 'happy', look: [0, 0] }, t);
            cam(k, { a: [.5, 1.0, 2.6], b: [.35, 1.02, 2.2], la: [0, .95, 0], f: 42, ap: .03 }, t);
        }],
        [D.start('h1', -.1), (u, k, t) => {
            go('green', LIGHT.day);
            hero.at([0, 0, 0], .1).pose({ face: 'shock', ...tk('H', t), look: [0, 0], lean: -.05, hl: [-.28, .80, .20], hr: [.28, .80, .20], pl: 'open', pr: 'open' }, t);
            cam(k, { a: [-.15, 1.12, 2.05], b: [-.08, 1.12, 1.85], la: [0, 1.14, 0], f: 42, f2: 40, ap: .04, e: out }, t);
        }],
        // END SHOTS
    ]
});
