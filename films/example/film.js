// EXAMPLE: What if your grandma was 100 times stronger than you?   (13 seconds, 10 shots)
// Order of work: script.json -> python tools/voice.py example -> this file -> --stills -> sounds.json -> the video
import { THREE, V, PI, sin, cos, clamp, lerp, ease, out, back, stage } from '/engine/core.js';
import { Person, HERO, GRANDMA } from '/engine/people.js';
import * as SET from '/engine/sets.js';
import * as S2 from '/engine/sets2.js';
import { LIGHT } from '/engine/builders.js';
import { director } from '/engine/film.js';
const S = stage(), { scene } = S, D = await director(S), { cam, tk } = D;
// ---------- place, people, props
SET.sky(scene);
const K = SET.kitchen(scene), fx = new S2.FX(scene, 40, 40, 10);
const hero = new Person(scene, { ...HERO, scaleBody: .9 }), gran = new Person(scene, GRANDMA), jar = SET.jar(scene, [0, 0, 0], 1.25);
const JAR = [.05, K.top, .30], LID = V(.05, K.top + .26, .30);          // LID = the top of the jar, where the finger lands
// ---------- times come from the voice, so the shots move with it when a line changes
const HIT = D.end('g1', 1.0);
const lidAt = (x, y, z, r) => { jar.lid.position.set(x, y, z); jar.lid.rotation.set(...r); };
await D.play({
    hide: [jar], fx,
    before() { S.light(LIGHT.room); D.put(K.fridge, [1.72, 0, -1.72]); lidAt(0, .184, 0, [0, 0, 0]); },
    shots: [
        // SHOTS
        // 1 the crazy thing in the very first picture: grandma holds the fridge up with one hand
        [0, (u, k, t) => {
            D.put(K.fridge, [1.72, .98 + sin(t * 3) * .012, -1.55], [0, 0, -.05 + sin(t * 2.4) * .012]);
            gran.at([1.12, 0, -1.18], .05).pose({ face: 'warm', look: [-.4, 0], head: [-.35, 0, .08], hr: V(1.45, .985, -1.40), pr: 'open', dr: [.5, .1, -1], nr: [0, 1, 0], hl: [-.20, .56, .20], pl: 'fist' }, t);
            hero.at([-.05, 0, -.35], 2.2).pose({ face: 'shock', look: [.3, .2], lean: -.06, hl: [-.28, .78, .20], hr: [.28, .78, .20], pl: 'open', pr: 'open' }, t);
            cam(k, { a: [-.35, 1.10, 1.70], b: [.05, 1.12, 1.25], la: [.80, .98, -1.3], lb: [.90, 1.02, -1.3], f: 46, ap: .018, sz: 4 }, t);
        }],
        // 2 closer on her when the voice says "stronger"
        [D.word('n1', 'stronger', -.1), (u, k, t) => {
            D.put(K.fridge, [1.72, .98, -1.55], [0, 0, -.05]);
            gran.at([1.12, 0, -1.18], .05).pose({ face: ['warm', 'sly', ease(u / .4)], look: [0, 0], head: [-.05, .02, .06], hr: V(1.45, .985, -1.40), pr: 'open', dr: [.5, .1, -1], nr: [0, 1, 0], hl: [-.20, .56, .20], pl: 'fist' }, t);
            cam(k, { a: [.95, 1.10, .25], b: [1.02, 1.10, .02], la: [1.20, 1.10, -1.2], f: 40, f2: 36, ap: .04, sz: 3, e: out }, t);
            D.star(gran.head.localToWorld(V(.16, .05, .27)), (u - .45) / .5, 190);
        }],
        // 3 you, and the jar that does not open
        [D.start('h1', -.1), (u, k, t) => {
            S.light(LIGHT.low); const sh = sin(t * 50) * .006, p = Math.max(0, sin(u * 8));
            D.put(jar, [.02 + sh, K.top, -.08], [0, u * p, sh]);
            hero.at([.02, 0, -.58], 0).pose({ face: 'strain', ...tk('H', t), lean: .34 + p * .06, crouch: .04, head: [sh * 8, .16, p * .12], hl: V(-.09 + sh, .73, -.09), hr: V(.03 + sh, .885, -.10), pl: 'grip', pr: 'grip', nr: [0, -1, 0], el: [-1, .1, 0], er: [1, .3, 0] }, t);
            cam(k, { a: [.80, .96, 1.08], b: [.50, .97, .98], la: [.02, .95, -.35], f: 45, ap: .035, sz: 3, foc: 1.3 }, t);
            D.rumble(t, .007); D.sweat(hero.head.localToWorld(V(.25, .20, .06)), u); D.speed({ n: 46, r0: .52 });
        }],
        // 4 she comes to help, one finger up
        [D.start('g1', -.1), (u, k, t) => {
            const f = back(clamp((u - .55) / .3), 1.5);
            D.put(jar, JAR, [0, -.2, 0]);
            gran.at([-.42, 0, .02], .45).pose({ face: 'warm', ...tk('G', t), look: [.25, -.1], lean: .12, head: [.08, .04, .08 + sin(u * 3) * .04], hr: [.24, lerp(.62, .98, f), .26], pr: 'point', dr: [.1, 1, .1], nr: [0, 0, 1], hl: [-.12, .64, .26], pl: 'grip' }, t);
            cam(k, { a: [.42, 1.0, 1.66], b: [.32, .98, 1.42], la: [-.14, .95, .1], f: 41, f2: 38, ap: .04, sz: 3 }, t);
        }],
        // 5 the breath before the hit: very close, very slow, quiet (see "silence" in sounds.json)
        [D.end('g1', .1), (u, k, t) => {
            const y = lerp(.17, .005, ease(clamp((u - .15) / .7)));
            D.put(jar, JAR, [0, -.2, 0]);
            gran.at([-.55, 0, .02], .80).pose({ face: 'focus', still: 1, look: [.35, -.5], head: [.05, .14, 0], lean: .24, hr: V(LID.x - .03, LID.y + y + .14, LID.z - .02), pr: 'point', dr: [.06, -1, .05], nr: [-.6, 0, -.6], hl: [-.12, .64, .26], pl: 'grip' }, t);
            cam(k, { a: [-.02, 1.0, 1.62], b: [-.04, .99, 1.40], la: [-.16, .99, .2], f: 42, f2: 39, ap: .045, sz: 2, foc: 1.0 }, t);
        }],
        // 6 the hit
        [HIT, (u, k, t) => {
            D.put(jar, JAR, [0, -.2, 0]); lidAt(0, .24 + u * .9, 0, [u * 5, 0, .3]);
            gran.at([-.55, 0, .02], .80).pose({ face: 'focus', still: 1, lean: .24, hr: V(LID.x - .03, LID.y + .15, LID.z - .02), pr: 'point', dr: [.06, -1, .05], nr: [-.6, 0, -.6], hl: [-.16, .60, .10], pl: 'fist' }, t);
            hero.at([.68, 0, .12], -1.2).pose({ face: 'shock', lean: -.14, hl: [-.30, .86, .16], hr: [.30, .86, .16], pl: 'open', pr: 'open' }, t);
            cam(k, { a: [.35, .92, 2.05], b: [.33, .93, 1.98], la: [.05, .92, .2], f: 42, ap: 0, sz: 4 }, t);
            D.shake(t, HIT, .08, 6); D.impact(u, LID, { len: .34 });
        }],
        // 7 after the hit: wide, the lid goes up like a rocket, you slide back
        [HIT + .34, (u, k, t) => {
            const a = u + .34; D.put(jar, JAR, [0, -.2, 0]); lidAt(0, .24 + .9 * .34 + u * 1.5, 0, [a * 9, 0, .3]);
            gran.at([-.55, 0, .02], .55).pose({ face: 'calm', look: [.2, .5], head: [.1, -.12, 0], hr: [.22, .92, .28], pr: 'point', dr: [0, 1, .1], nr: [0, 0, 1], hl: [-.16, .60, .16], pl: 'fist' }, t);
            hero.at([.72 + out(a / .5) * .32, 0, .16], -1.1).pose({ face: 'shock', lean: -.20 * Math.exp(-a * 1.5), look: [0, .8], head: [0, -.22, 0], hl: [-.30, .86, .16], hr: [.30, .86, .16], pl: 'open', pr: 'open' }, t);
            cam(k, { a: [.32, 1.02, 2.62], b: [.30, 1.04, 2.45], la: [.16, 1.0, .1], f: 45, ap: .015, sz: 4, e: x => x }, t);
            D.shake(t, HIT, .08, 4);
            fx.streak(t, HIT + .2, LID, S.camera, { n: 26, sp: 6, len: .26, w: .02, c: ['#ffd24a', '#fff6cf', '#ff8a2b'], life: .5 });
            fx.puff(t, HIT + .1, LID, { n: 12, size: .10, sp: 1.6, ring: true, life: .8, up: .3 });
        }],
        // 8 your question
        [D.start('h2', -.1), (u, k, t) => {
            hero.at([.95, 0, .35], -.75).pose({ face: 'shock', ...tk('H', t), look: [-.2, .1], lean: .08, head: [.05 + sin(t * 24) * .015, 0, .05], hl: [-.27, .76, .24], hr: [.27, .76, .24], pl: 'open', pr: 'open', nl: [.4, .2, 1], nr: [-.4, .2, 1] }, t);
            cam(k, { a: [.30, 1.04, 1.70], b: [.40, 1.05, 1.52], la: [.92, 1.04, .35], f: 43, f2: 40, ap: .04, sz: 3 }, t);
        }],
        // 9 the twist
        [D.start('g2', -.1), (u, k, t) => {
            D.put(jar, JAR, [0, -.2, 0]); lidAt(0, 9, 0, [0, 0, 0]);
            gran.at([-.36, 0, .05], .30).pose({ face: ['calm', 'sly', ease(u / .5)], ...tk('G', t), look: [.05, 0], head: [.02, .06, .05], hr: [.10, .64, .28], hl: [-.10, .64, .28], pl: 'grip', pr: 'grip' }, t);
            cam(k, { a: [.02, 1.02, 1.52], b: [-.04, 1.02, 1.28], la: [-.32, 1.05, .1], f: 42, f2: 38, ap: .05, sz: 3, e: out }, t);
            D.star(gran.head.localToWorld(V(.16, .05, .27)), (u - .55) / .5, 210);
        }],
        // 10 show it early, use it late: the lid comes back down
        [D.end('g2', .05), (u, k, t) => {
            const L = .42, r = hero.top - .015, a = u - L; D.put(jar, JAR, [0, -.2, 0]);
            hero.at([.95, 0, .35], -.35).pose({ face: a < 0 ? 'worry' : 'flat', look: [0, a < 0 ? .8 : 0], blink: a > 0 && a < .12 ? 1 : 0, head: [0, a < 0 ? -.18 : 0, 0], crouch: a > 0 ? .12 * Math.exp(-a * 7) * cos(a * 22) : 0, hl: [-.22, .46, .06], hr: [.22, .46, .06] }, t);
            const h = hero.head.localToWorld(V(0, r, .02)), y = a < 0 ? h.y + (1 - (u / L) ** 2) * 1.1 : h.y + Math.abs(sin(a * 16)) * .05 * Math.exp(-a * 7), q = jar.worldToLocal(V(h.x, y, h.z));
            lidAt(q.x, q.y, q.z, [a < 0 ? (u - L) * 9 : 0, 0, a < 0 ? .4 : .12 * Math.exp(-a * 4)]);
            cam(k, { a: [.62, 1.10, 2.05], b: [.66, 1.10, 1.92], la: [.93, 1.10, .35], f: 42, ap: .04, sz: 3 }, t);
            D.shake(t, t - u + L, .02, 8);
        }],
        // END SHOTS
    ]
});
