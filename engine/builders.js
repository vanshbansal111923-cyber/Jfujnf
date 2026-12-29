// Quick new places: light moods, a room, an outdoor ground, simple furniture. Use these when no ready set fits your story.
import { THREE, V, PI, sin, cos, clamp, lerp, hash, rng, toon, mesh, group, box, ball, cyl, lathe, blob, tubeGeo, canvasTex, bake, INK, FONT } from './core.js';
import { PAINT, M, MT, text, plane, tree, bush, flowers, windowUnit } from './sets.js';
import { Person, HERO } from './people.js';
// ---------- light. S.light(LIGHT.day). dir = where the sun comes from [x, y, z]; always light faces from the camera side
export const LIGHT = {
    day: { dir: [.55, .62, .5], sun: '#fff0d0', sunI: 2.7, sky: '#cfd2ff', gnd: '#a99cc8', hemiI: 1.6, fog: '#cfe6f4', fogD: .0035, rimK: 1 },
    window: { dir: [-.35, .62, -.55], sun: '#ffe3b0', sunI: 3.0, sky: '#d9ccff', gnd: '#c79a9a', hemiI: 1.75, rim: '#ffe9c4', rimK: 1 },
    room: { dir: [-.5, .7, .55], sun: '#ffe3b0', sunI: 2.3, sky: '#d9ccff', gnd: '#c79a9a', hemiI: 1.55, rim: '#ffe9c4', rimK: 1 },
    low: { dir: [-.34, .40, .85], sun: '#ffe3b0', sunI: 2.3, sky: '#d9ccff', gnd: '#c79a9a', hemiI: 1.55, rim: '#ffe9c4', rimK: 1 },
    sunset: { dir: [-.75, .30, .45], sun: '#ffb070', sunI: 2.9, sky: '#c9a8ff', gnd: '#b0708f', hemiI: 1.45, fog: '#ffc9a0', fogD: .006, rim: '#ffd0a0', rimK: 1.2 },
    night: { dir: [-.5, .5, .7], sun: '#a8bcff', sunI: 1.5, sky: '#7a70d0', gnd: '#5a4a96', hemiI: 1.3, rim: '#a8c0ff', rimK: .8 },
    alarm: { dir: [.2, .55, .8], sun: '#ff9a80', sunI: 2.2, sky: '#ff8fa8', gnd: '#8a3a6a', hemiI: 1.25, rim: '#ffd0a0', rimK: 1.2 }
};
// sky colours for SET.sky(scene, SKY.day)
export const SKY = { day: {}, sunset: { top: '#6a5fd0', mid: '#ff9f8a', hor: '#ffe0a0', cloud: '#ffd9c4', shade: '#e8a0b0' }, night: { top: '#141044', mid: '#2a2470', hor: '#5a4aa8', stars: .9 }, space: { top: '#0a0826', mid: '#140f3a', hor: '#2a1c5a', stars: 1 } };
// ---------- only one place is visible at a time: const go = places({ school, park }, S);  go('school', LIGHT.room)
export const places = (all, S) => (name, light = LIGHT.day) => { if (!all[name]) throw new Error(`no place called "${name}"`); for (const k in all) all[k].visible = k === name; S.light(light); };
const floorTex = { planks: (c, r) => PAINT.planks(c, r), tiles: (c, r) => PAINT.tiles(c, '#b9a9c0', r), check: (c, r) => PAINT.check('#fff4e0', c, r) };
// ---------- a room. Middle of the floor = [0, 0, 0], back wall at z = -d/2, camera usually stands at z > 0 and looks to -z
export function room(scene, { w = 5.4, d = 5, h = 2.8, wall = '#bfe3d6', stripe = '#b2dacb', floor = 'planks', floorC = '#cf9a66', trim = '#fffaf0', window = { x: -1.2, y: 1.55, w: 1.5, h: 1.05 }, outside = '#8fd46a', rug = null } = {}) {
    const g = group(scene), S = group(g), wm = MT(PAINT.paper(wall, stripe, [w / 1.8, 1.6]), { brush: .10, bs: .8 }), tm = M(trim, { brush: .06 }), zB = -d / 2;
    mesh(S, new THREE.PlaneGeometry(w, d), MT(floorTex[floor](floorC, [w / 2, d / 2]), { brush: .08 }), [0, 0, 0], { r: [-PI / 2, 0, 0], cast: false });
    const W = (ww, hh, p, ry) => plane(S, ww, hh, p, wm, { r: [0, ry, 0] });
    if (window) {
        const { x, y, w: a, h: b } = window, L = x - a / 2 + w / 2, R = w / 2 - x - a / 2;
        W(L, h, [-w / 2 + L / 2, h / 2, zB], 0);
        W(R, h, [w / 2 - R / 2, h / 2, zB], 0);
        W(a, y - b / 2, [x, (y - b / 2) / 2, zB], 0);
        W(a, h - y - b / 2, [x, (h + y + b / 2) / 2, zB], 0);
        for (const s of [-1, 1]) {
            box(S, [a + .16, .08, .16], [x, y + s * (b / 2 + .03), zB + .02], tm);
            box(S, [.08, b, .16], [x + s * (a / 2 + .04), y, zB + .02], tm);
        }
        box(S, [.05, b, .06], [x, y, zB + .02], tm);
        box(S, [a, .045, .06], [x, y + .10, zB + .02], tm);
        const o = group(g);
        mesh(o, new THREE.PlaneGeometry(50, 26), MT(PAINT.grass(outside, [14, 8])), [0, -.4, zB - 13.5], { r: [-PI / 2, 0, 0], cast: false });
        tree(o, [x - 1.8, -.4, zB - 6], 1.3, 2, '#6fc06a');
        tree(o, [x + 1.9, -.4, zB - 7.5], 1.5, 3, '#ff9fb8');
        for (let i = 0; i < 6; i++) bush(o, [x - 2.5 + i, -.3, zB - 3.4 - hash(i)], 1.5, i);
        bake(o);
    }
    else W(w, h, [0, h / 2, zB], 0);
    W(d, h, [-w / 2, h / 2, 0], PI / 2);
    W(d, h, [w / 2, h / 2, 0], -PI / 2);
    W(w, h, [0, h / 2, d / 2], PI);
    plane(S, w, d, [0, h, 0], M('#fff3df'), { r: [PI / 2, 0, 0] });
    for (const [q, p, ry] of [[w, [0, .07, zB + .015], 0], [d, [-w / 2 + .015, .07, 0], PI / 2], [d, [w / 2 - .015, .07, 0], PI / 2], [w, [0, .07, d / 2 - .015], 0]]) box(S, [q, .14, .03], p, tm, { r: [0, ry, 0] });
    if (rug) { mesh(S, new THREE.CircleGeometry(1.15, 56), M(rug, { brush: .2, bs: 6 }), [0, .004, .3], { r: [-PI / 2, 0, 0], cast: false }); mesh(S, new THREE.RingGeometry(.92, 1.02, 56), M('#fff4dd'), [0, .006, .3], { r: [-PI / 2, 0, 0], cast: false }); }
    bake(S);
    return g;
}
// ---------- outside: grass, path, trees around, far hills. Add SET.sky(scene) once yourself
export function park(scene, { ground = '#86cf62', path = true, trees = 12, size = 60, hill = '#7fb58f' } = {}) {
    const g = group(scene), S = group(g), r = rng(9);
    mesh(S, new THREE.PlaneGeometry(size * 2, size * 2), MT(PAINT.grass(ground, [size / 1.5, size / 1.5]), { brush: .16, bs: .35 }), [0, 0, 0], { r: [-PI / 2, 0, 0], cast: false });
    if (path) mesh(S, new THREE.PlaneGeometry(size * 2, 2.6), MT(PAINT.slab([size, 1.4]), { brush: .1 }), [0, .008, 0], { r: [-PI / 2, 0, 0], cast: false });
    for (let i = 0; i < trees; i++) { const a = lerp(-1.25, 1.25, (i + .5) / trees), q = 8 + r() * 8; tree(S, [sin(a) * q * 1.4, 0, -cos(a) * q - 1], 1 + r() * .5, i + 1, ['#58b368', '#7cc95e', '#ff9fb8', '#4aa88a'][i % 4]); }
    for (let i = 0; i < 14; i++) bush(S, [(i - 6.5) * 1.3, 0, -4.2 - r() * 1.6], 1 + r() * .7, i, i & 1 ? '#4aa562' : '#6bbf5a');
    for (let i = 0; i < 4; i++) flowers(S, [(i - 1.5) * 2.6, 0, -2.3], 12, 1.4, i + 1);
    bake(S);
    const far = group(g);
    for (const [x, z, w, h] of [[-120, -170, 130, 46], [40, -200, 170, 60], [170, -120, 120, 44]]) mesh(far, new THREE.SphereGeometry(1, 32, 16), toon(hill, { brush: .12, bs: .03, rim: 0 }), [x, -6, z], { s: [w, h, w * .6], cast: false, ink: false });
    return g;
}
// ---------- furniture and simple props. Every one returns a group: move it with .position / .rotation, hide it with .visible
export function table(parent, p = [0, 0, 0], { w = 1.2, d = .7, h = .62, c = '#c98650', leg = '#a8623a' } = {}) { const g = group(parent, p); box(g, [w, .05, d], [0, h - .025, 0], MT(PAINT.planks(c, [1, 1])), { hull: .8 }); for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, [.06, h - .05, .06], [a * (w / 2 - .07), (h - .05) / 2, b * (d / 2 - .07)], M(leg, { brush: .2 }), { hull: .7 }); g.top = h; return g; }
export function chair(parent, p = [0, 0, 0], ry = 0, c = '#5fb0e8') { const g = group(parent, p, ry), m = M(c, { brush: .12, bs: 4 }); box(g, [.38, .04, .38], [0, .37, 0], m, { hull: .7 }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(g, .018, .022, .37, [a * .15, .185, b * .15], m, { n: 10 }); box(g, [.38, .34, .04], [0, .68, -.17], m, { hull: .7, b: .02 }); for (const a of [-1, 1]) box(g, [.035, .2, .035], [a * .15, .44, -.17], m); return g; }
export function shelf(parent, p = [0, 0, 0], { w = 1.2, rows = 3, h = 1.5, seed = 1, c = '#a8623a' } = {}) { const g = group(parent, p), m = M(c, { brush: .25, bs: 4 }); for (const s of [-1, 1]) box(g, [.05, h, .28], [s * w / 2, h / 2, 0], m, { hull: .7 }); for (let j = 0; j <= rows; j++) box(g, [w, .04, .28], [0, .03 + j * (h - .06) / rows, 0], m); const cs = ['#e2374a', '#5fb0e8', '#ffd24a', '#79c96a', '#b07cff', '#ff8f5a']; for (let j = 0; j < rows; j++) for (let x = -w / 2 + .07, i = 0; x < w / 2 - .06; i++) { const q = i * 7 + j * 13 + seed, a = .035 + hash(q) * .03, b = (h / rows) * (.52 + hash(q + 3) * .26); if (hash(q + 9) > .14) box(g, [a, b, .2], [x + a / 2, .05 + j * (h - .06) / rows + b / 2, 0], M(cs[(q * 5) % 6 | 0]), { b: .006 }); x += a + .008; } bake(g); return g; }
// a board or poster with your own words: sign(parent, [x, y, z], 1.8, 1, ['2 + 2 = ?'], { bg: '#2f7a5f', fg: '#ffffff' })
export function sign(parent, p, w, h, lines, { bg = '#2f7a5f', fg = '#fffaf0', frame = '#a8623a', ry = 0, size = .34, glow = 0 } = {}) { const g = group(parent, p, ry); box(g, [w + .10, h + .10, .05], [0, 0, 0], M(frame, { brush: .2 }), { hull: .7 }); plane(g, w, h, [0, 0, .028], glow ? toon('#ffffff', { map: text('', w, h, { bg, fg, lines, size }), glow, emap: text('', w, h, { bg, fg, lines, size }) }) : MT(text('', w, h, { bg, fg, lines, size }))); return g; }
// a sheet of paper or a note to hold up to the camera: note(parent, .3, .22, [['LEVEL 1', .35, .3], ['DONE', .72, .3, '#2f8f5f']])  each line: text, height 0..1, size 0..1, colour
export function note(parent, w, h, lines, { bg = '#fff6dc', fg = INK, back = '#e2374a' } = {}) { const g = group(parent), t = canvasTex(1024, Math.round(1024 * h / w), (x, A, B) => { x.fillStyle = bg; x.fillRect(0, 0, A, B); x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [s, y, z, c] of lines) { x.font = `900 ${z * B}px ${FONT}`; const k = Math.min(1, A * .9 / x.measureText(s).width); x.font = `900 ${z * B * k}px ${FONT}`; x.fillStyle = c || fg; x.fillText(s, A / 2, y * B); } }); box(g, [w + .02, h + .02, .012], [0, 0, -.008], M(back), { b: .004, hull: .8 }); plane(g, w, h, [0, 0, .001], MT(t)); return g; }
// ---------- a cat: a small person without hair, with ears, whiskers, tail and a tie. Things added to .head move with the head.
// Copy it for a dog (hanging ears), a bear (round ears), a rabbit (long ears). Extra options go to the Person: cat(scene, { fur: '#8f8aa8' }, { name: 'BOSS' })
export function cat(scene, { fur = '#f2a65a', dark = '#d9803a', inner = '#ffc9c0', tie = '#3f6fd8' } = {}, more = {}) {
    const p = new Person(scene, { ...HERO, name: 'CAT', hair: null, mark: null, browC: '#7a4320', skin: fur, handC: '#fff4e4', top: 'tee', c1: fur, c2: dark, sleeve: fur, cuff: fur, pants: fur, shoe: '#fff4e4', sole: '#fff4e4', lace: '#fff4e4', scaleBody: .66, R: .27, hand: .13, seed: 52, ...more }), R = .27;
    for (const s of [-1, 1]) {
        blob(p.head, [[[s * .150, .205, 0], .066], [[s * .180, .270, 0], .044], [[s * .202, .325, 0], .020]], .012, M(fur), [0, 0, 0], { hull: 1, k: .04 });
        ball(p.head, .040, [s * .168, .238, .050], M(inner), { s: [.75, 1.25, .35] });
        for (const y of [-1, 0, 1]) cyl(p.head, .0035, .0035, .15, [s * .245, -.075 + y * .030, .165], M('#2b2344'), { r: [0, s * -.5, PI / 2 + s * y * .16], n: 6 });
    }
    for (const x of [-.055, 0, .055]) box(p.head, [.022, .085, .02], [x, .232 - Math.abs(x) * .25, .125 - Math.abs(x) * .2], M(dark), { r: [-.95, 0, 0], b: .009 });
    const t = p.tie = group(p.g); box(t, [.052, .045, .03], [0, 0, 0], M(tie), { hull: .8, b: .012 }); box(t, [.066, .15, .022], [0, -.095, 0], M(tie), { hull: .8, b: .012 });
    t.position.set(0, .575, .088); t.rotation.x = -.10;
    p.tail = blob(p.g, Array.from({ length: 12 }, (_, i) => [[.10 + sin(i * .30) * .20, .30 + i * .040, -.13 - sin(i * .28) * .05], .036]), .014, M(fur), [0, 0, 0], { hull: 1, k: .03 });
    return p;
}
