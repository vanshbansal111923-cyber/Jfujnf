// SHOT RECIPES: twelve finished shots to copy. No voice, only for looking and copying.
// python tools/render.py recipes --stills        python tools/render.py recipes --strip 6      (eight pictures through recipe 6)
// Read .claude/skills/what-if/references/shots.md for what the numbers mean.
import { THREE, V, PI, sin, cos, clamp, lerp, ease, out, inn, back, stage, group, box, cyl, toon, INK } from '/engine/core.js';
import { Person, HERO, HERO5, HERO8, HERO12, KIDS, DRIVER, GRANDMA, walk } from '/engine/people.js';
import * as SET from '/engine/sets.js';
import * as S2 from '/engine/sets2.js';
import { LIGHT, places, note } from '/engine/builders.js';
import { director, crackDecal, yaw } from '/engine/film.js';
const { M } = SET, S = stage(), { scene } = S, D = await director(S, { dur: 20.4 }), { cam } = D;
// ---------- places
SET.sky(scene);
const K = SET.kitchen(scene), street = S2.street(scene), go = places({ kitchen: K, street }, S), fx = new S2.FX(scene, 60, 80, 200);
// ---------- people
const kid5 = new Person(scene, HERO5), kid8 = new Person(scene, HERO8), kid12 = new Person(scene, HERO12), hero = new Person(scene, HERO), gran = new Person(scene, GRANDMA);
// ---------- props
const jar = SET.jar(scene, [0, 0, 0], 1.25), watch = SET.stopwatch(scene), bags = [0, 1].map(() => SET.groceryBag(scene, [0, 0, 0], .92)), crack = crackDecal(scene, 2), bus = S2.bus(scene);
const card = note(scene, .30, .19, [['LEVEL 1', .32, .30], ['DONE', .70, .30, '#2f8f5f']]);
const riders = KIDS.map((c, i) => { const p = new Person(bus, c); p.home = [[.56, .84, -2.35], [-.56, .84, -3.2], [.56, .84, -3.9], [-.56, .84, -4.8]][i]; return p; }), driver = new Person(bus, DRIVER);
// ---------- helpers for the bus. z = where its front bumper is. crush 0..1 folds the nose
const busAt = (z, { crush = 0, pitch = 0, t = 0, panic = 1, hop = 0 } = {}) => {
    const c = z - 2.9;
    D.put(bus, [hop * .15, S2.hy(c) + Math.abs(hop) * .1 - (S2.hy(c) - S2.hy(z)) * (z > -6 ? 1 : .55), z], [Math.atan(S2.slope(c)) * (z > -4 ? .2 : 1) + pitch, 0, hop * .03]);
    bus.crumple(crush);
    for (const w of bus.wheels) w.rotation.x = z * 2.2;
    riders.forEach((p, i) => { const w = panic ? sin(t * 17 + i * 2) * .05 : 0; p.at([p.home[0], p.home[1] + panic * Math.abs(sin(t * 9 + i)) * .05, p.home[2]], 0).pose({ face: panic ? 'shock' : 'awe', talk: panic ? .7 + .3 * sin(t * 20 + i) : 0, look: [0, .1], ...(panic ? { hl: [-.24, .92 + w, .14], hr: [.24, .92 - w, .14], pl: 'open', pr: 'open' } : {}) }, t); });
    driver.at([.50, .66, -1.95], 0).pose({ face: panic ? 'scared' : 'awe', crouch: .35, hl: [-.18, .72, .36], hr: [.18, .72, .36], pl: 'fist', pr: 'fist' }, t);
};
const wheelDust = (t, z) => { for (const s of [-1, 1]) fx.puff(t, t - .8, V(s * .96, S2.hy(z - .8) + .15, z - 1), { n: 9, dur: .8, size: .30, life: .7, sp: .8, dir: [s * 1.5, 0, -7], up: .5, seed: s + 2 }); };
const HIT = 10.0; // the second of the hit. Shots 6 and 7 both use it, so chunks and dust go on over the cut
const brace = { face: 'strain', lean: .16, crouch: .14, hl: [-.05, .93, .45], pl: 'stop', dl: [0, 1, .15], nl: [0, 0, 1], fr: [.13, 0, .10, 0], fl: [-.12, 0, -.26, .1], hr: [.30, .50, .02], pr: 'fist' };
const crushed = t => { const k = out((t - HIT) / .16); busAt(lerp(-.12, .85, k), { crush: k, pitch: .10 * Math.exp(-(t - HIT) * 2.2) * Math.abs(cos((t - HIT) * 5)) + .012, t, panic: 0 }); D.put(crack, [0, .014, .45], [-PI / 2, 0, 0], .2 + out((t - HIT) / .25) * .8); hero.at([0, 0, .42], PI).pose(brace, t); };
await D.play({
    hide: [jar, watch, ...bags, crack, bus, card], fx,
    before() { K.door.rotation.y = 0; K.bulb.intensity = 0; D.put(K.fridge, [1.72, 0, -1.72]); jar.lid.position.set(0, .184, 0); jar.lid.rotation.set(0, 0, 0); },
    shots: [
        // SHOTS
        // 1 A PERSON TALKS: medium shot, slow push in, hands do something, a cut every 2 s
        [0, (u, k, t) => { go('kitchen', LIGHT.room); D.put(jar, [.06, K.top, .40], [0, -.2, 0]); gran.at([-.42, 0, .02], .45).pose({ face: 'warm', talk: Math.abs(sin(u * 11)) * .7, look: [.25, -.1], lean: .15, head: [.10, .06, .08 + sin(u * 3) * .04], hr: [.20, .86, .30], pr: 'open', dr: [0, 1, .2], nr: [0, 0, 1], hl: [-.12, .62, .26], pl: 'grip' }, t); cam(k, { a: [.42, 1.0, 1.62], b: [.32, .98, 1.40], la: [-.16, .94, .1], f: 40, f2: 37, ap: .04, sz: 3 }, t); }],
        // 2 EFFORT: strain face, trembling, sweat, speed lines, a title with the age
        [1.7, (u, k, t) => { go('kitchen', LIGHT.low); const p = Math.max(0, sin(u * 8)), sh = sin(t * 50) * .006; D.put(jar, [.02 + sh, K.top, -.08], [0, u * 2 * p, sh]); hero.at([.02, 0, -.58], 0).pose({ face: 'strain', lean: .34 + p * .08, crouch: .10, head: [sh * 8, .24, p * .12], hl: V(-.09 + sh, .73, -.09), hr: V(.03 + sh, .885, -.10), pl: 'grip', pr: 'grip', nr: [0, -1, 0], el: [-1, .1, 0], er: [1, .3, 0] }, t); cam(k, { a: [.85, .94, .98], b: [.50, .96, .92], la: [.02, .97, -.35], f: 46, ap: .035, sz: 3, foc: 1.25 }, t); D.rumble(t, .007); D.sweat(hero.head.localToWorld(V(.25, .20, .06)), u); D.speed({ n: 46, r0: .52 }); }],
        // 3 SOMETHING HEAVY LANDS: it falls for 0.2 s, then crack + ring of dust + chunks + one knock of the camera
        [3.3, (u, k, t) => { go('street', LIGHT.day); const L = .22, y = u < L ? lerp(.35, 0, inn(u / L)) : 0; D.put(bags[0], [4.4, .15 + y, -1.5], [0, .25, 0]); D.put(crack, [4.4, .164, -1.5], [-PI / 2, 0, 0], u < L ? .001 : .35 + .75 * out((u - L) / .3)); kid8.at([4.42, .15, -1.98], 0).pose({ face: 'shock', look: [0, -.8], head: [0, .35, 0], lean: .2, hl: [-.24, .70, .20], hr: [.24, .70, .20], pl: 'open', pr: 'open' }, t); cam(k, { a: [4.02, .52, -.10], b: [4.08, .54, -.28], la: [4.42, .68, -1.6], f: 48, ap: .03, sz: 4, e: out }, t); const t0 = t - u + L; D.shake(t, t0, .07, 6); fx.puff(t, t0, V(4.4, .2, -1.5), { n: 14, size: .085, sp: 2, ring: true, life: .6, up: .15 }); fx.chunk(t, t0, V(4.4, .2, -1.5), { n: 16, size: .045, sp: 1.2, up: 1.9, floor: .15, c: ['#ddd0cf', '#b9a9b8'] }); }],
        // 4 IMPOSSIBLE STRENGTH, no effort: the hero looks bored while the thing goes up
        [5.0, (u, k, t) => { go('kitchen', LIGHT.room); const l = back(clamp((u - .45) / .45), 1.4); D.put(K.fridge, [1.72, l * .98, -1.55], [0, 0, -l * .05 + sin(t * 3) * .01 * l]); kid12.at([1.16, 0, -1.22], lerp(.9, .15, l)).pose({ face: ['calm', 'flat', l], crouch: .30 * (1 - l) + .02, lean: .15 * (1 - l), head: [lerp(.3, -.35, l), lerp(.4, 0, l), 0], hr: V(1.47, lerp(.30, .985, l), lerp(-1.18, -1.40, l)), pr: 'open', dr: [.5, .1, -1], nr: [0, 1, 0], hl: [-.24, .44, .06] }, t); cam(k, { a: [.35, 1.05, 1.95], b: [.75, 1.10, 1.35], la: [.85, 1.05, -1.3], lb: [1.1, 1.15, -1.3], f: 46, ap: .02, sz: 4 }, t); }],
        // 5 THE THREAT: low camera, it gets big fast, dust, rumble, speed lines, zoom blur at the end
        [7.0, (u, k, t) => { go('street', LIGHT.day); const z = lerp(-30, -.62, k ** 1.4); busAt(z, { t, hop: sin(t * 13) * .5 }); wheelDust(t, z); hero.at([-.30, 0, .55], PI).pose({ face: 'scared', lean: .06, hl: [-.34, .90, .30], pl: 'open', dl: [0, 1, .1], nl: [0, 0, 1] }, t); cam(k, { a: [.95, .85, 1.95], b: [.62, .95, 1.62], la: [.02, 1.12, -4], lb: [.08, 1.08, -2], f: 50, f2: 54, foc: 2.4, ap: .012, sz: 11, sh: [0, 0, -4] }, t); D.rumble(t, .01 + inn(k) * .05); D.speed({ n: 60, r0: .46, y: .45 }); S.fin.zb.value = inn(k) * .10; }],
        // 6 THE HIT: a new camera side, 0.1 s negative, 0.3 s black and white, chunks, big knock. No blur here (ap 0)
        [HIT, (u, k, t) => { go('street', LIGHT.day); crushed(t); cam(k, { a: [2.55, .80, 2.35], b: [2.48, .81, 2.28], la: [.05, 1.0, .2], f: 38, ap: 0, sz: 7 }, t); D.shake(t, HIT, .10, 6); fx.chunk(t, HIT, V(0, .9, .1), { n: 34, size: .10, sp: 3.2, up: 3.2, c: ['#ffc21a', '#c9cfe2', '#6d6a86'], life: 1.6 }); D.impact(u, V(0, .95, 0)); }],
        // 7 AFTER THE HIT: wide, slow, dust ring, the hero has not moved. Hold it 2 seconds or more
        [HIT + .40, (u, k, t) => { go('street', LIGHT.day); crushed(t); hero.pose({ ...brace, face: ['strain', 'calm', ease((u - 1.1) / .3)], head: [0, .02, 0] }, t); cam(k, { a: [3.2, .85, 3.0], b: [2.6, 1.15, 3.2], la: [0, 1.15, -.5], lb: [0, 1.2, -.4], f: 46, f2: 42, ap: .012, sz: 8, e: x => x, foc: 4.2 }, t); D.shake(t, HIT, .10, 3.5); fx.chunk(t, HIT, V(0, .9, .1), { n: 34, size: .10, sp: 3.2, up: 3.2, c: ['#ffc21a', '#c9cfe2', '#6d6a86'], life: 1.6 }); fx.puff(t, HIT + .05, V(0, .1, .5), { n: 26, size: .26, sp: 7, ring: true, life: 1.7, up: .9 }); fx.ring(t, HIT, V(0, .05, .4), { r: 7, life: .7 }); }],
        // 8 IT OPENS: shaking grows, then flash + streaks + the lid flies + the zoom jumps back
        [12.6, (u, k, t) => { go('kitchen', LIGHT.low); const pop = u - .85, sh = pop < 0 ? sin(t * 58) * .005 * (1 + u * 2) : 0, p = clamp(pop / .5), open = pop > 0, t0 = t - u + .85; D.put(jar, [.05 + sh, K.top, -.03]); if (open) { jar.lid.position.set(out(p) * .25, .184 + out(p), 0); jar.lid.rotation.set(p * 9, 0, p * 5); } else jar.lid.rotation.y = -ease(u / .85) * .7; hero.at([.05, 0, -.56], 0).pose({ face: open ? 'shock' : 'strain', lean: open ? lerp(.36, -.12, out(p)) : .36, look: [0, open ? .2 : -.4], head: [sh * 8, open ? -.05 : .30, 0], hl: V(-.05 + sh, .74, -.04), hr: open ? [.34, 1.02, .30] : V(.07 + sh, .885, -.05), pl: 'grip', pr: open ? 'open' : 'grip', nr: open ? null : [0, -1, 0] }, t); cam(k, { a: [-.28, .76, 1.12], b: [-.18, .78, .92], la: [.04, .95, -.2], f: 43, f2: open ? 52 : 40, ap: .035, sz: 3, foc: 1.1 }, t); if (!open) { D.rumble(t, .004 + u * .012); D.speed({ n: 60, r0: .46 }); } else { D.flash((1 - pop / .22) * .9); D.shake(t, t0, .06, 5); fx.streak(t, t0, V(.05, .88, -.03), S.camera, { n: 34, sp: 7, len: .28, w: .022, c: ['#ffd24a', '#fff6cf', '#ff8a2b'], life: .5 }); fx.puff(t, t0, V(.05, .9, -.03), { n: 8, size: .06, sp: 1.6, up: .5, life: .5 }); D.speed({ n: 80, r0: .42, c: 'rgba(255,226,120,.9)' }); } }],
        // 9 THE SECRET CLUE: a prop held up to the camera, sharp in front, person soft behind
        [14.3, (u, k, t) => { go('kitchen', LIGHT.room); const r = back(clamp(u / .3), 1.4); hero.at([0, 0, .75], 0).pose({ face: 'awe', look: [0, -.5], head: [0, .22, 0], hl: [-.15, .72 + r * .05, .40], hr: [.15, .72 + r * .05, .40], pl: 'grip', pr: 'grip', dl: [.3, 1, 0], dr: [-.3, 1, 0] }, t); D.put(card, [0, .84 * r + .45 * (1 - r), 1.21], [-.12, 0, 0]); cam(k, { a: [.04, 1.03, 2.0], b: [0, 1.0, 1.84], la: [0, 1.05, 1.1], f: 48, ap: .05, foc: .68, sz: 3, e: out }, t); }],
        // 10 THE SLY LOOK: extreme close-up, eyes to the camera, a twinkle on the glasses, dark speed lines
        [15.6, (u, k, t) => { go('kitchen', LIGHT.room); gran.at([-.15, 0, 1.15], 0).pose({ face: 'sly', look: [0, 0], head: [0, .16 - .12 * ease(u / .8), .04], blink: 0 }, t); cam(k, { a: [-.02, 1.06, 2.05], b: [-.10, 1.07, 1.78], la: [-.14, 1.09, 1.2], f: 36, f2: 30, ap: .05, sz: 2.5, e: out }, t); D.star(gran.head.localToWorld(V(.16, .05, .27)), (u - .45) / .55, 260); if (u > .4) D.speed({ n: 70, r0: .44, c: 'rgba(27,18,54,.85)' }); }],
        // 11 WALK AND CARRY: the camera walks along, bags follow the hands, the body swings
        [17.0, (u, k, t) => { go('street', LIGHT.day); const z = -3.6 + u * .62; kid8.at([4.5, .15, z], .05).pose({ face: 'strain', ...walk(u * 5.2, .09, .05, .08), lean: .24, crouch: .18, side: sin(u * 5.2) * .08, head: [0, .05, sin(u * 5.2) * .12], hl: [-.27, .335, .10], hr: [.27, .335, .10], pl: 'fist', pr: 'fist', dl: [0, -1, 0], dr: [0, -1, 0] }, t); [-1, 1].forEach((s, i) => { const h = kid8.world(V(s * .27, .02, .12)); D.put(bags[i], [h.x + s * .03, .16 + Math.max(0, sin(u * 5.2 + (s > 0 ? PI : 0))) * .02, h.z], [0, s * .2, sin(u * 10) * .03]); }); cam(k, { a: [3.75, .55, .35], b: [3.9, .62, .65], la: [4.55, .82, -3.4], lb: [4.58, .78, -2.2], f: 41, ap: .012, foc: 3.4, sz: 7, sh: [5, 0, -3] }, t); D.title('AGE 8', u - .15, 1.6); }],
        // 12 THE TWIST: a door is open, something far too big stands there, the people are small in front of it
        [18.7, (u, k, t) => { go('kitchen', LIGHT.room); K.door.rotation.y = 1.75; K.bulb.intensity = 7; hero.at([3.75, 0, -.84], PI / 2 - .1).pose({ face: 'awe', lean: -.08, head: [0, -.32, 0], hl: [-.24, .48, .05], hr: [.24, .48, .05] }, t); gran.at([3.65, 0, .84], PI / 2 + .15).pose({ face: 'warm', hr: [.24, .5, .05] }, t); cam(k, { a: [1.75, .85, -.12], b: [2.25, .60, -.10], la: [5.2, 1.10, -.05], lb: [5.2, 1.30, -.05], f: 50, f2: 60, foc: 3, ap: .010, sz: 6, e: out, sh: [3, 0, 0] }, t); D.shake(t, t - u + .05, .03, 5); }],
        // END SHOTS
    ]
});
