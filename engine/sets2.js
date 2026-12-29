// The hill street, houses, cars, the school bus that can be crushed, a bedroom, a little robot, a trophy, and effects (dust, chunks, confetti, rings).
import { THREE, V, PI, sin, cos, clamp, lerp, hash, rng, ease, out, toon, mesh, group, box, ball, cyl, lathe, rbox, blob, tubeGeo, canvasTex, bake, hullMat, INK, FONT, seg } from './core.js';
import { PAINT, M, MT, text, plane, tree, bush, flowers, windowUnit } from './sets.js';
import { Loft, handGeo } from './people.js';
// ---------- STREET: road runs along z, hill at z < -8 ----------
export const hy = z => z > -6 ? 0 : (() => {
    const d = -6 - z, k = clamp(d / 8);
    return d < 8 ? .11 * d * k * 1.0 : .88 + (d - 8) * .22;
})() * (z < -78 ? 1 : 1), slope = z => (hy(z - .3) - hy(z + .3)) / .6;
function strip(parent, x0, x1, z0, z1, y, mat, uvs = 1, nx = 1) {
    const nz = Math.ceil((z1 - z0) / 1.2), P = [], U = [], I = [];
    for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
            const z = lerp(z0, z1, j / nz), x = lerp(x0, x1, i / nx);
            P.push(x, hy(z) + (typeof y === 'function' ? y(x, z) : y), z);
            U.push(x / uvs, z / uvs);
        }
    for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
            const a = j * (nx + 1) + i, b = a + nx + 1;
            I.push(a, b, a + 1, a + 1, b, b + 1);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return mesh(parent, g, mat, [0, 0, 0], { cast: false });
}
export function house(parent, p, ry, { w = 5.4, d = 5, h = 2.7, wall = '#ffd98a', roof = '#d9604f', door = '#3f8fb4', shut = '#58ad98', floors = 1, brick = null, seed = 1, trim = '#fffaf0' } = {}) {
    const g = group(parent, p, ry), H = h * floors, f = M(trim, { brush: .05 }), wm = brick ? MT(PAINT.brick(brick, [w / 1.6, H / 1.6])) : MT(PAINT.siding(wall, [w / 1, H / .9]), { brush: .06 });
    box(g, [w, H + .4, d], [0, H / 2 - .2, 0], wm, { b: .03, hull: 0 });
    box(g, [w + .2, .34, d + .2], [0, .02, 0], M('#b9a9b8', { brush: .2, bs: 3 }));
    const rh = w * .36, sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0);
    sh.lineTo(w / 2, 0);
    sh.lineTo(0, rh);
    sh.closePath();
    const gb = new THREE.ExtrudeGeometry(sh, { depth: d - .02, bevelEnabled: false });
    mesh(g, gb, wm, [0, H, -d / 2 + .01]);
    const L = Math.hypot(w / 2, rh) + .42, an = Math.atan2(rh, w / 2), rm = MT(PAINT.shingle(roof, [(d + .7) / 2, L / 2]), { rim: .15 });
    for (const s of [-1, 1]) {
        const q = group(g, [s * w / 4 + s * .15, H + rh / 2 - .10, 0]);
        q.rotation.set(0, s > 0 ? PI / 2 : -PI / 2, 0);
        const pq = box(q, [d + .7, .13, L], [0, .07, 0], rm, { b: .03, r: [an, 0, 0] });
        void pq;
    }
    box(g, [.22, .16, d + .74], [0, H + rh + .06, 0], M(roof));
    for (const z of [-1, 1])
        for (const s of [-1, 1])
            box(g, [L, .16, .07], [s * w / 4 + s * .12, H + rh / 2 - .04, z * (d / 2 + .33)], f, { r: [0, 0, -s * an] });
    const zf = d / 2, dx = seed % 2 ? -w * .22 : w * .22;
    box(g, [1.02, 2.06, .10], [dx, 1.12, zf + .02], f);
    box(g, [.82, 1.86, .10], [dx, 1.05, zf + .06], M(door, { brush: .12, bs: 3 }));
    for (const y of [.62, 1.45])
        box(g, [.56, .55, .03], [dx, y, zf + .115], M(door, { rim: .3 }));
    ball(g, .045, [dx + .30, 1.02, zf + .14], M('#ffd24a', { gloss: .8 }), { n: 12 });
    for (let i = 0; i < 3; i++)
        box(g, [1.5 - i * .1, .14, .34], [dx, .02 + .0 + (1 - i) * .11, zf + .36 + i * .28], M('#cdbfca', { brush: .15 }));
    {
        const a = box(g, [1.6, .09, .9], [dx, 2.42, zf + .42], MT(PAINT.shingle(roof, [.8, .5])), { r: [.32, 0, 0] });
        void a;
        for (const s of [-1, 1])
            box(g, [.08, 2.3, .08], [dx + s * .68, 1.15, zf + .78], f);
    }
    windowUnit(g, [-dx, 1.45, zf + .01], 1.15, 1.05, { shut, box: true, seed, frame: trim });
    if (floors > 1)
        for (const s of [-1, 1])
            windowUnit(g, [s * w * .22, h + 1.4, zf + .01], .95, 1.0, { shut, frame: trim, seed: seed + s });
    mesh(g, new THREE.CircleGeometry(.34, 28), M('#7fc4e8', { gloss: .3 }), [0, H + rh * .42, zf + .02]);
    mesh(g, new THREE.TorusGeometry(.36, .05, 8, 28), f, [0, H + rh * .42, zf + .03]);
    for (const s of [-1, 1])
        windowUnit(g, [s * (w / 2 + .01), 1.45, -.4], 1.1, 1.0, { ry: s * PI / 2, frame: trim });
    box(g, [.6, 1.5, .6], [-dx * 1.1, H + rh * .72, -d * .2], MT(PAINT.brick('#c9604f', [1, 2])));
    box(g, [.72, .14, .72], [-dx * 1.1, H + rh * .72 + .78, -d * .2], M('#8a5a68'));
    for (let i = 0; i < 5; i++) {
        const x = -w / 2 + .3 + i * (w - .6) / 4;
        if (Math.abs(x - dx) > .8)
            bush(g, [x, .05, zf + .42], .85 + hash(i + seed) * .3, seed + i, i & 1 ? '#4aa562' : '#6bbf5a');
    }
    return g;
}
export function car(parent, p, ry, c = '#5fb0e8') {
    const g = group(parent, p, ry), m = M(c, { gloss: .7, rim: .3 }), k = M('#2b2344');
    box(g, [1.62, .52, 3.6], [0, .58, 0], m, { b: .18, hull: .8 });
    box(g, [1.42, .52, 1.9], [0, 1.02, -.15], M('#bfe6fa', { gloss: .5 }), { b: .20, hull: .8 });
    box(g, [1.36, .10, 1.55], [0, 1.27, -.15], m, { b: .05, hull: .8 });
    for (const s of [-1, 1]) {
        for (const z of [-1.12, 1.12]) {
            cyl(g, .33, .33, .22, [s * .74, .33, z], k, { r: [0, 0, PI / 2], hull: .8 });
            cyl(g, .17, .17, .24, [s * .75, .33, z], M('#d9dcec', { gloss: .5 }), { r: [0, 0, PI / 2], n: 18 });
        }
        ball(g, .12, [s * .55, .62, 1.77], M('#fff6cf', { glow: .4 }), { s: [1, 1, .5], n: 16 });
        box(g, [.26, .12, .05], [s * .58, .62, -1.80], M('#e2374a'));
    }
    box(g, [1.6, .14, .14], [0, .36, 1.8], M('#c9cfe2'));
    box(g, [1.6, .14, .14], [0, .36, -1.8], M('#c9cfe2'));
    return g;
}
export function street(scene) {
    const g = group(scene), S = group(g);
    const Z0 = -92, Z1 = 9, road = MT(PAINT.road([1, 1]), { brush: .10, bs: .5 }), slab = MT(PAINT.slab([1, 1]), { brush: .10, bs: .8 }), kerb = M('#c4b6cc', { brush: .15, bs: 2 }), lawn = MT(PAINT.grass('#86cf62', [1, 1]), { brush: .16, bs: .35 }), white = M('#fffaf0', { brush: .12, bs: 4 });
    strip(S, -3.5, 3.5, Z0, Z1, 0, road, 4);
    for (const s of [-1, 1]) {
        const a = s > 0 ? 3.5 : -3.72, b = s > 0 ? 3.72 : -3.5;
        strip(S, a, b, Z0, Z1, .15, kerb, 1);
        {
            const n = Math.ceil((Z1 - Z0) / 1.2), P = [], I = [];
            for (let j = 0; j <= n; j++) {
                const z = lerp(Z0, Z1, j / n);
                P.push(s * 3.5, hy(z), z, s * 3.5, hy(z) + .15, z);
            }
            for (let j = 0; j < n; j++) {
                const q = j * 2;
                s > 0 ? I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3) : I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
            }
            const k = new THREE.BufferGeometry();
            k.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
            k.setIndex(I);
            k.computeVertexNormals();
            mesh(S, k, M('#9a8bb0'), [0, 0, 0], { cast: false });
        }
        strip(S, s > 0 ? 3.72 : -5.6, s > 0 ? 5.6 : -3.72, Z0, Z1, .15, slab, 1.88);
        strip(S, s > 0 ? 5.6 : -60, s > 0 ? 60 : -5.6, Z0, Z1, (x, z) => .14 + Math.max(0, Math.abs(x) - 16) * .10, lawn, 3, 14);
    }
    for (let z = -88; z < -4; z += 3.4) {
        const q = plane(S, .16, 1.7, [0, hy(z) + .012, z], M('#ffd24a', { brush: .2, bs: 4 }));
        q.rotation.set(-PI / 2 + Math.atan(slope(z)), 0, 0);
    }
    for (let i = 0; i < 8; i++)
        plane(S, .52, 2.4, [-3.05 + i * .87, .012, 0], white, { r: [-PI / 2, 0, 0] });
    plane(S, 7, .3, [0, .012, -2.1], white, { r: [-PI / 2, 0, 0] });
    // cross street at the bottom, houses and park facing the hill
    mesh(S, new THREE.PlaneGeometry(130, 8), MT(PAINT.road([26, 2]), { brush: .1, bs: .5 }), [0, .002, 13], { r: [-PI / 2, 0, 0], cast: false });
    for (let i = -16; i <= 16; i++)
        if (i)
            plane(S, 1.7, .16, [i * 3.4, .014, 13], M('#ffd24a'), { r: [-PI / 2, 0, 0] });
    box(S, [130, .3, 2.2], [0, 0, 18.2], slab);
    mesh(S, new THREE.PlaneGeometry(130, 60), MT(PAINT.grass('#86cf62', [40, 20])), [0, .12, 49], { r: [-PI / 2, 0, 0], cast: false });
    const pal = [['#ffd98a', '#d9604f', '#3f8fb4', '#58ad98'], ['#a8dcf0', '#7a5aa8', '#ef6a55', '#fff4dd'], ['#ffb8a0', '#4f7f9f', '#fff4dd', '#7a5aa8'], ['#c8e8a8', '#c9604f', '#7a4a3a', '#ef9a4a'], ['#f4c8e4', '#5a6aa8', '#ffd24a', '#5f8fc4'], ['#fff0d0', '#4a9f8f', '#e2374a', '#e2374a']];
    const hs = g.houses = [];
    let n = 0;
    for (let i = 0; i < 8; i++)
        for (const s of [-1, 1]) {
            const z = -5.5 - i * 10.4 - (s > 0 ? 3 : 0), c = pal[(n * 5 + 1) % 6];
            hs.push(house(S, [s * 11.4, hy(z) + .12, z], -s * PI / 2, { wall: c[0], roof: c[1], door: c[2], shut: c[3], floors: n % 3 === 1 ? 2 : 1, brick: n % 5 === 3 ? '#d98a6a' : null, seed: n + 1 }));
            n++;
            tree(S, [s * 7.6, hy(z - 5.2) + .12, z - 5.2], 1.05 + hash(n) * .35, n, ['#58b368', '#7cc95e', '#ff9fb8', '#4aa88a'][n % 4]);
        }
    for (let i = -3; i <= 3; i++) {
        const c = pal[(i + 9) % 6];
        house(S, [i * 9.6 + 1, .12, 24], PI, { wall: c[0], roof: c[1], door: c[2], shut: c[3], floors: i % 2 ? 2 : 1, seed: i + 20 });
        tree(S, [i * 9.6 + 5.8, .12, 21.5], 1.1, i + 40, i & 1 ? '#58b368' : '#7cc95e');
    }
    for (let i = 0; i < 9; i++)
        for (const s of [-1, 1]) {
            const z = 3 - i * 10.4, y = hy(z) + .15, q = group(S, [s * 5.3, y, z]);
            cyl(q, .055, .04, 3.4, [0, 1.7, 0], M('#3f4a7a'), { n: 10, hull: .8 });
            mesh(q, tubeGeo([[0, 3.35, 0], [-s * .25, 3.6, 0], [-s * .6, 3.55, 0]], .035, 10, 8), M('#3f4a7a'), [0, 0, 0], { hull: .8 });
            ball(q, .16, [-s * .62, 3.42, 0], M('#fff2c0', { glow: .5 }), { n: 16, hull: .8 });
        }
    for (let i = 0; i < 7; i++)
        for (const s of [-1, 1]) {
            const z = -10 - i * 10.4;
            for (let k = 0; k < 8; k++) {
                const zz = z + k * .62;
                box(S, [.06, .74, .12], [s * 5.95, hy(zz) + .45, zz], white, { b: .02 });
            }
            for (const y of [.3, .6]) {
                const zz = z + 2.17;
                box(S, [.04, .07, 5.0], [s * 5.98, hy(zz) + .13 + y, zz], white, { r: [Math.atan(slope(zz)), 0, 0] });
            }
        }
    for (const [x, z, c, r] of [[-2.6, -24, '#ef6a55', 0], [2.6, -39, '#79cdb5', PI], [-2.6, -58, '#ffd24a', 0]]) {
        const q = car(S, [x, hy(z), z], 0, c);
        q.rotation.set(Math.atan(slope(z)), r, 0, 'XYZ');
    }
    {
        const q = group(S, [4.1, .15, 1.5]);
        cyl(q, .035, .035, 2.4, [0, 1.2, 0], M('#c9cfe2'), { n: 10, hull: .8 });
        const o = new THREE.CylinderGeometry(.34, .34, .04, 8);
        mesh(q, o, M('#e2374a'), [0, 2.3, .03], { r: [PI / 2, PI / 8, 0], hull: .9 });
        plane(q, .5, .2, [0, 2.3, .055], new THREE.MeshBasicMaterial({ map: text('STOP', .5, .2, { bg: '#e2374a', fg: '#fffaf0', size: .9 }) }));
    }
    {
        const q = group(S, [5.9, .15, -9.5], -PI / 2);
        cyl(q, .05, .05, 1, [0, .5, 0], white, { n: 8 });
        mesh(q, new THREE.CapsuleGeometry(.14, .3, 6, 16), M('#5f8fd8', { gloss: .5 }), [0, 1.08, 0], { r: [PI / 2, 0, 0], hull: .8 });
        box(q, [.02, .16, .1], [.15, 1.2, .05], M('#e2374a'));
    }
    bake(S); // far hills
    const far = group(g);
    for (const [x, z, w, h, c] of [[-120, -170, 130, 46, '#7fb58f'], [40, -200, 170, 60, '#8fbfa8'], [170, -120, 120, 44, '#7fb58f'], [-190, -40, 120, 50, '#8fbfa8'], [-80, 190, 180, 52, '#8fbfa8'], [120, 200, 170, 46, '#7fb58f'], [210, 60, 120, 48, '#8fbfa8']])
        mesh(far, new THREE.SphereGeometry(1, 32, 16), toon(c, { brush: .12, bs: .03, rim: 0 }), [x, -6, z], { s: [w, h, w * .6], cast: false, ink: false });
    return g;
}
// ---------- SCHOOL BUS: front bumper at z 0, body behind. crumple(k) folds the nose round a hand at (0, hyt) ----------
function softBox(w, h, d, r, n) {
    const g = new THREE.BoxGeometry(w, h, d, ...n), p = g.attributes.position, q = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
        const v = V().fromBufferAttribute(p, i), c = V(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r)), e = v.clone().sub(c);
        if (e.lengthSq() > 1e-9) {
            e.normalize();
            v.copy(c).addScaledVector(e, r);
            p.setXYZ(i, v.x, v.y, v.z);
            q.setXYZ(i, e.x, e.y, e.z);
        }
    }
    return g;
}
export function bus(parent) {
    const g = group(parent), Y = M('#ffc21a', { gloss: .35, rim: .3, brush: .06, bs: 2 }), YD = M('#e89a10', { brush: .08 }), K = M('#2b2344', { rim: .2 }), gls = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: .10, depthWrite: false }), S = group(g), wd = 2.24;
    box(S, [wd, .16, 5.0], [0, .62, -3.85], K);
    for (const s of [-1, 1]) {
        box(S, [.10, .92, 5.0], [s * (wd / 2 - .05), 1.10, -3.85], Y, { hull: .9, b: .04 });
        for (let i = 0; i <= 6; i++)
            box(S, [.10, .74, i % 6 ? .12 : .22], [s * (wd / 2 - .05), 1.88, -1.45 - i * .80], Y, { hull: .7 });
        for (const y of [.86, 1.22, 1.46])
            box(S, [.03, .065, 5.0], [s * (wd / 2 + .005), y, -3.85], K);
        plane(S, 2.4, .26, [s * (wd / 2 + .012), 1.04, -3.9], MT(text('SCHOOL BUS', 2.4, .26, { bg: '#ffc21a', size: .85 })), { r: [0, s * PI / 2, 0] });
        plane(S, 4.8, .74, [s * (wd / 2 - .04), 1.88, -3.85], gls, { r: [0, s * PI / 2, 0] });
    }
    box(S, [wd, .32, 5.1], [0, 2.38, -3.85], Y, { b: .15, hull: 1, cast: false });
    box(S, [wd - .1, 1.7, .10], [0, 1.45, -6.30], Y, { hull: .8 });
    for (const s of [-1, 1])
        box(S, [.14, 1.0, .16], [s * (wd / 2 - .07), 1.80, -1.38], Y, { hull: .8 });
    box(S, [wd, .24, .16], [0, 1.27, -1.36], Y, { hull: .7 });
    box(S, [.07, .86, .08], [0, 1.80, -1.38], Y);
    plane(S, wd - .2, .86, [0, 1.80, -1.34], gls);
    box(S, [1.7, .26, .10], [0, 2.44, -1.27], K, { hull: .8 });
    plane(S, 1.6, .20, [0, 2.44, -1.215], new THREE.MeshBasicMaterial({ map: text('SCHOOL BUS', 1.6, .20, { bg: '#ffc21a', size: .85 }) }));
    for (const s of [-1, 1])
        for (const q of [.88, .70])
            ball(S, .075, [s * q * 1.12, 2.44, -1.26], M(q > .8 ? '#e2374a' : '#ff9a2b', { glow: .3 }), { n: 14, hull: .8 });
    for (let i = 0; i < 5; i++)
        for (const s of [-1, 1])
            box(S, [.80, .72, .14], [s * .56, 1.05, -2.0 - i * .9], M('#4f8f9f'), { b: .05 });
    bake(S);
    const D = [], dm = (geo, mat, p, o = {}) => {
        geo = geo.index ? geo.toNonIndexed() : geo.clone();
        geo.translate(...p);
        const m = mesh(g, geo, mat, [0, 0, 0], o);
        m.userData.rest = geo.attributes.position.array.slice();
        m.frustumCulled = false;
        D.push(m);
        return m;
    };
    dm(softBox(1.98, .82, 1.42, .14, [30, 14, 22]), Y, [0, 1.02, -.70], { hull: 1 });
    dm(new THREE.BoxGeometry(1.36, .50, .05, 24, 10, 1), K, [0, 1.00, .015], { hull: .7 });
    for (let i = 0; i < 6; i++)
        dm(new THREE.BoxGeometry(1.24, .035, .05, 24, 1, 1), M('#c9cfe2', { gloss: .6 }), [0, .81 + i * .077, .045]);
    dm(softBox(2.3, .26, .22, .08, [34, 4, 4]), K, [0, .54, .02], { hull: 1 });
    for (const s of [-1, 1]) {
        dm(new THREE.CylinderGeometry(.15, .15, .08, 24, 2).rotateX(PI / 2), M('#c9cfe2'), [s * .83, 1.02, .02], { hull: .8 });
        dm(new THREE.SphereGeometry(.125, 20, 14).scale(1, 1, .5), M('#fff6cf', { glow: .55 }), [s * .83, 1.02, .06]);
        dm(softBox(.42, .34, .9, .12, [6, 5, 10]), Y, [s * 1.0, .74, -.72], { hull: 1 });
    }
    g.wheels = [];
    for (const s of [-1, 1])
        for (const z of [-.78, -5.0]) {
            const w = group(g, [s * .96, .46, z]);
            cyl(w, .46, .46, .30, [0, 0, 0], K, { r: [0, 0, PI / 2], hull: 1, n: 36 });
            cyl(w, .24, .24, .32, [0, 0, 0], M('#e4e7f4', { gloss: .5 }), { r: [0, 0, PI / 2], n: 24 });
            for (let i = 0; i < 5; i++)
                ball(w, .035, [s * .165, cos(i * 1.257) * .15, sin(i * 1.257) * .15], K, { n: 8 });
            g.wheels.push(w);
        }
    {
        const d = g.door = group(g, [wd / 2 + .02, .62, -1.9]);
        box(d, [.05, 1.55, .62], [0, .80, 0], Y, { hull: .8 });
        for (const y of [.45, 1.12])
            box(d, [.06, .52, .42], [.005, y, 0], M('#9fd8f2', { gloss: .4 }));
    }
    let last = -1;
    g.crumple = (k, yh = .95) => {
        if (k === last)
            return;
        last = k;
        for (const m of D) {
            const r = m.userData.rest, a = m.geometry.attributes.position, p = a.array;
            for (let i = 0; i < p.length; i += 3) {
                const x = r[i], y = r[i + 1], z = r[i + 2], f = clamp((z + 1.42) / 1.42), q = Math.exp(-(x * x + (y - yh) ** 2 * 1.6) / .16), wide = Math.exp(-(x * x) / .9);
                const nz = sin(x * 9 + y * 5) * .035 + sin(y * 17 - x * 6 + z * 9) * .025 + sin(x * 23 + z * 14) * .015;
                p[i] = x * (1 + k * .10 * f * (1 - wide * .4)) + k * nz * f * .8;
                p[i + 1] = y + k * f * (.16 * wide * (y > 1.1 ? 1 : -.25) + nz * 1.3);
                p[i + 2] = z - k * f * (.42 * q + .40 * wide + .10) + k * nz * f;
            }
            a.needsUpdate = true;
            m.geometry.computeVertexNormals();
            if (m.userData.hullMesh)
                m.userData.hullMesh.geometry = m.geometry;
        }
    };
    g.crumple(0);
    return g;
}
// ---------- effects: every burst is a pure function of time ----------
export class FX {
    constructor(scene, nP = 90, nC = 120, nF = 520) {
        this.g = group(scene);
        const pg = blob(this.g, [[[0, 0, 0], .66], ...Array.from({ length: 15 }, (_, i) => {
                const y = 1 - (i + .5) / 15 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996;
                return [[cos(a) * q * .62, y * .56, sin(a) * q * .62], .27 + hash(i * 3.1) * .13];
            })], .065, M('#fff', {}), [0, 0, 0], { k: .07 });
        const geo = pg.geometry;
        this.g.remove(pg);
        this.P = Array.from({ length: nP }, () => {
            const m = mesh(this.g, geo, toon('#ffffff', { rim: 0, glow: .10, wrap: .12 }), [0, 0, 0], { hull: .55, cast: false });
            m.visible = false;
            m.userData.body = true;
            return m;
        });
        this.C = Array.from({ length: nC }, (_, i) => {
            const m = mesh(this.g, new THREE.DodecahedronGeometry(1, 0), M('#cdbfca', { brush: .2, bs: 6 }), [0, 0, 0], { hull: .8 });
            m.visible = false;
            return m;
        });
        this.F = new THREE.InstancedMesh(new THREE.PlaneGeometry(.055, .085), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), nF);
        this.F.userData.fx = 1;
        this.F.frustumCulled = false;
        this.F.setColorAt(0, new THREE.Color());
        this.g.add(this.F);
        this.S = Array.from({ length: 90 }, () => {
            const m = mesh(this.g, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, transparent: true }), [0, 0, 0], { cast: false, recv: false });
            m.visible = false;
            return m;
        });
        this.R = Array.from({ length: 4 }, () => {
            const m = mesh(this.g, new THREE.RingGeometry(.82, 1, 60), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, transparent: true, depthWrite: false }), [0, 0, 0], { cast: false, recv: false });
            m.visible = false;
            return m;
        });
    }
    begin() {
        this.p = this.c = this.f = this.s = this.r = 0;
    }
    puff(t, t0, at, { n = 10, sp = 1.6, size = .3, life = .9, up = .6, c = '#fff3e4', dir = null, dur = 0, wide = .2, ring = false, seed = 1 } = {}) {
        for (let i = 0; i < n; i++) {
            const a = t - t0 - dur * i / n;
            if (a < 0 || a > life || this.p >= this.P.length)
                continue;
            const m = this.P[this.p++], k = a / life, h = q => hash(i * 7.7 + q * 3.1 + seed) - .5, d = 1 - Math.exp(-a * 5), an = ring ? i / n * 2 * PI + h(1) * .4 : h(1) * 6.28;
            const vx = cos(an) * sp * (ring ? 1 : Math.abs(h(2)) * 2) + (dir ? dir[0] : 0), vz = sin(an) * sp * (ring ? 1 : Math.abs(h(2)) * 2) + (dir ? dir[2] : 0);
            m.visible = true;
            m.position.set(at.x + h(4) * wide + vx * d * .3, at.y + (Math.abs(h(3)) * 1.2 + .1) * up * d + a * .12, at.z + h(5) * wide + vz * d * .3);
            m.scale.setScalar(size * (.35 + .75 * out(k * 3)) * (1 - k ** 2.2) * (.7 + h(6) * .6) + .001);
            m.rotation.set(h(7) * 6 + a, h(8) * 6 + a * .7, 0);
            m.material.color.set(c);
        }
    }
    chunk(t, t0, at, { n = 16, sp = 3.4, size = .09, life = 1.3, up = 3.6, c = '#cdbfca', dir = [0, 0, 0], floor = 0, seed = 1, wide = .2, g = 9.8 } = {}) {
        for (let i = 0; i < n; i++) {
            const a = t - t0;
            if (a < 0 || a > life || this.c >= this.C.length)
                continue;
            const m = this.C[this.c++], h = q => hash(i * 5.3 + q * 2.7 + seed) - .5;
            let y = at.y + (.4 + Math.abs(h(3)) * 1.4) * up * a - g / 2 * a * a;
            m.visible = true;
            m.material = M(Array.isArray(c) ? c[i % c.length] : c, { brush: .2, bs: 6 });
            m.position.set(at.x + h(4) * wide + (h(1) * 2 * sp + dir[0]) * a, Math.max(floor + size * .4, y), at.z + h(5) * wide + (h(2) * 2 * sp + dir[2]) * a);
            const z = size * (.5 + Math.abs(h(6)) * 1.6) * (1 - clamp((a - life * .8) / (life * .2)));
            m.scale.set(z, z * .75, z * 1.1);
            m.rotation.set(a * 9 * h(7), a * 11 * h(8), a * 7 * h(9));
        }
    }
    confetti(t, t0, at, { n = 300, sp = 3.2, up = 5.2, wide = .3, life = 4, seed = 1, rain = false } = {}) {
        const o = new THREE.Object3D(), cs = ['#ff5a6a', '#ffd24a', '#5fd6b4', '#5fb0e8', '#b07cff', '#ff8a2b'].map(c => new THREE.Color(c));
        for (let i = 0; i < n && this.f < this.F.instanceMatrix.count; i++) {
            const h = q => hash(i * 3.7 + q * 9.1 + seed) - .5, a = t - t0 - (rain ? hash(i) * life * .7 : Math.abs(h(9)) * .12);
            if (a < 0 || a > life)
                continue;
            const dr = 1.7, e = (1 - Math.exp(-dr * a)) / dr;
            o.position.set(at.x + h(1) * wide + h(2) * 2 * sp * e + sin(a * 3 + i) * .08, Math.max(.02, at.y + (rain ? 0 : (.35 + Math.abs(h(3)) * 1.3) * up * e) - .72 * Math.max(0, a - (rain ? 0 : .25))), at.z + h(4) * wide + h(5) * 2 * sp * e);
            o.rotation.set(a * 7 * h(6) + i, a * 9 * h(7), a * 5 * h(8));
            o.scale.setScalar(1);
            o.updateMatrix();
            this.F.setMatrixAt(this.f, o.matrix);
            this.F.setColorAt(this.f, cs[i % 6]);
            this.f++;
        }
    }
    streak(t, t0, at, cam, { n = 20, sp = 7, len = .5, w = .02, life = .35, c = '#fff', dir = null, seed = 1, spread = 1, g = 0 } = {}) {
        for (let i = 0; i < n; i++) {
            const a = t - t0 - hash(i + seed) * .05;
            if (a < 0 || a > life || this.s >= this.S.length)
                continue;
            const m = this.S[this.s++], h = q => hash(i * 4.3 + q * 8.9 + seed) - .5, v = V(h(1), h(2), h(3)).normalize().multiplyScalar(spread);
            if (dir)
                v.add(V(...dir));
            v.normalize();
            const k = a / life, d = sp * (1 - Math.exp(-a * 5)) / 5;
            const p = at.clone().addScaledVector(v, d);
            p.y -= g * a * a / 2;
            m.visible = true;
            m.position.copy(p);
            const to = cam.position.clone().sub(p).normalize(), xA = v.clone().addScaledVector(to, -v.dot(to)).normalize(), yA = V().crossVectors(to, xA);
            m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, to));
            m.scale.set(len * (1 - k) * (.5 + Math.abs(h(4))), w * (1 - k * .5), 1);
            m.material.color.set(Array.isArray(c) ? c[i % c.length] : c);
            m.material.opacity = 1;
        }
    }
    ring(t, t0, at, { r = 3, life = .5, c = '#fff', flat = true, rot = null } = {}) {
        const a = (t - t0) / life;
        if (a < 0 || a > 1 || this.r > 3)
            return;
        const m = this.R[this.r++];
        m.visible = true;
        m.position.copy(at);
        m.rotation.set(flat ? -PI / 2 : 0, rot || 0, 0);
        m.scale.setScalar(r * out(a) + .01);
        m.material.color.set(c);
        m.material.opacity = (1 - a) ** 1.5;
    }
    end() {
        for (let i = this.p; i < this.P.length; i++)
            this.P[i].visible = false;
        for (let i = this.c; i < this.C.length; i++)
            this.C[i].visible = false;
        for (let i = this.s; i < this.S.length; i++)
            this.S[i].visible = false;
        for (let i = this.r; i < 4; i++)
            this.R[i].visible = false;
        this.F.count = this.f;
        this.F.instanceMatrix.needsUpdate = true;
        if (this.F.instanceColor)
            this.F.instanceColor.needsUpdate = true;
        this.F.count = this.f;
        this.F.visible = this.f > 0;
        const cap_ = this.F.instanceMatrix.count;
        this.F.count = Math.min(this.f, cap_);
        this.capF = cap_;
    }
}
// ---------- BOT ----------
export class Bot {
    constructor(parent, { body = '#ffcf3a', screen = '#8fe9ff' } = {}) {
        this.sc = screen;
        const g = this.g = group(parent), O = M(body, { gloss: .35, rim: .4 }), K = M('#2b2344', { rim: .3 });
        this.b = group(g);
        box(this.b, [.42, .36, .32], [0, 0, 0], O, { b: .085, hull: 1.1 });
        box(this.b, [.34, .26, .03], [0, .0, .155], K, { b: .05, hull: .7 });
        this.cv = document.createElement('canvas');
        this.cv.width = 512;
        this.cv.height = 392;
        this.x = this.cv.getContext('2d');
        this.tex = new THREE.CanvasTexture(this.cv);
        this.tex.colorSpace = THREE.SRGBColorSpace;
        plane(this.b, .32, .245, [0, 0, .1725], new THREE.MeshBasicMaterial({ map: this.tex, transparent: true })).userData.solid = 1;
        cyl(this.b, .012, .012, .10, [0, .22, 0], K, { hull: .8, n: 10 });
        this.ant = ball(this.b, .034, [0, .285, 0], toon(screen, { glow: .8 }), { hull: .9, n: 16 });
        for (const s of [-1, 1])
            cyl(this.b, .05, .05, .05, [s * .225, 0, 0], K, { r: [0, 0, PI / 2], hull: .9, n: 20 });
        box(this.b, [.24, .05, .2], [0, -.20, 0], K, { b: .02, hull: .8 });
        this.arms = [-1, 1].map(() => new Loft(g, K, { nu: 12, nv: 10 }));
        this.hands = [-1, 1].map(s => {
            const q = group(g);
            q.m = mesh(q, handGeo('rest'), O, [0, 0, 0], { hull: 1, s: .10 });
            q.nm = 'rest';
            return q;
        });
    }
    at(p, ry = 0) {
        this.g.visible = true;
        this.g.position.set(...(p.isVector3 ? p.toArray() : p));
        this.g.rotation.y = ry;
        return this;
    }
    pose({ eye = 'flat', talk = 0, tilt = 0, yaw = 0, pitch = 0, hl = null, hr = null, pl = 'rest', pr = 'rest', look = 0, float = 1 } = {}, t) {
        const y = float * sin(t * 2.6) * .022;
        this.b.position.set(0, .30 + y, 0);
        this.b.rotation.set(pitch, yaw, tilt + sin(t * 1.7) * .02, 'YXZ');
        const x = this.x;
        x.clearRect(0, 0, 512, 392);
        x.fillStyle = this.sc;
        x.strokeStyle = this.sc;
        x.lineCap = 'round';
        const bl = (t + 1.1) % 2.9 < .1;
        for (const s of [-1, 1]) {
            const cx = 256 + s * 100 + look * 34, cy = 160;
            if (bl || eye === 'flat') {
                x.beginPath();
                x.roundRect(cx - 46, cy - (bl ? 8 : 17), 92, bl ? 16 : 40, 10);
                x.fill();
            }
            else if (eye === 'dot') {
                x.beginPath();
                x.roundRect(cx - 30, cy - 46, 60, 92, 18);
                x.fill();
            }
            else if (eye === 'happy') {
                x.lineWidth = 24;
                x.beginPath();
                x.arc(cx, cy + 22, 42, PI * 1.1, PI * 1.9);
                x.stroke();
            }
            else if (eye === 'sad') {
                x.beginPath();
                x.moveTo(cx - 44, cy - 12 + s * -16);
                x.lineTo(cx + 44, cy - 12 + s * 16);
                x.lineTo(cx + 44, cy + 34);
                x.lineTo(cx - 44, cy + 34);
                x.fill();
            }
        }
        if (talk > .05) {
            x.beginPath();
            const h = 14 + talk * 62;
            x.roundRect(256 - 52, 290 - h / 2, 104, h, 14);
            x.fill();
        }
        else {
            x.beginPath();
            x.roundRect(256 - 46, 284, 92, 13, 6);
            x.fill();
        }
        this.tex.needsUpdate = true;
        [-1, 1].forEach((s, i) => {
            const h = s < 0 ? hl : hr, w = h ? V(...h) : V(s * .30, .12 + y, .05), sh = V(s * .235, .30 + y, 0), m = sh.clone().lerp(w, .5).add(V(s * .06, -.04, 0));
            this.arms[i].update([sh, m, w], () => [.022, .022]);
            const q = this.hands[i], nm = s < 0 ? pl : pr;
            if (q.nm !== nm) {
                q.nm = nm;
                q.m.geometry = handGeo(nm);
                q.m.userData.hullMesh.geometry = q.m.geometry;
            }
            q.position.copy(w);
            const d = w.clone().sub(m).normalize();
            q.quaternion.setFromUnitVectors(V(0, 1, 0), d);
        });
        this.g.updateMatrixWorld(true);
    }
}
// ---------- GIANT AWARD ----------
export function award(parent, { name = 'WINNER', number = '1,000,000' } = {}) {
    const g = group(parent), A = M('#ffcf3a', { gloss: 1, gs: 18, rim: .8 }), B = M('#e89a18', { gloss: .5 });
    box(g, [1.0, 1.24, .12], [0, .62, 0], M('#2f2a5e', { rim: .4 }), { b: .035, hull: 1 });
    box(g, [.86, 1.10, .03], [0, .62, .06], M('#443d86'), { b: .02, hull: .5 });
    box(g, [.70, .64, .05], [0, .77, .08], A, { b: .05, hull: .8 });
    const q = group(g, [0, .77, .11]);
    {
        const sh = new THREE.Shape();
        for (let i = 0; i < 10; i++) { const r = i & 1 ? .105 : .235, an = i * PI / 5; sh[i ? 'lineTo' : 'moveTo'](sin(an) * r, cos(an) * r); }
        sh.closePath();
        mesh(q, new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 3 }), M('#fff0a8', { gloss: .8, glow: .12 }), [0, -.01, 0], { hull: .6 });
    }
    const nt = canvasTex(1036, 210, () => { });
    g.num = s => {
        if (g.ns === s)
            return;
        g.ns = s;
        const { x } = nt.userData;
        x.fillStyle = '#443d86';
        x.fillRect(0, 0, 1036, 210);
        x.fillStyle = '#ffd85a';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.font = '900 170px ' + FONT;
        const m = x.measureText(s).width;
        x.save();
        x.translate(518, 112);
        x.scale(Math.min(1, 940 / m), 1);
        x.fillText(s, 0, 0);
        x.restore();
        nt.needsUpdate = true;
    };
    plane(g, .74, .15, [0, .34, .078], MT(nt));
    g.num(number);
    plane(g, .60, .08, [0, .20, .078], MT(text(name, .6, .08, { bg: '#443d86', fg: '#fffaf0', size: .85, res: 1600 })));
    return g;
}
// ---------- BEDROOM ----------
export function bedroom(scene) {
    const g = group(scene), S = group(g), wall = MT(canvasTex(512, 512, (x, w, h) => {
        x.fillStyle = '#8f86d6';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 4; i++) {
            x.fillStyle = '#877dce';
            x.fillRect(i * 128, 0, 60, h);
        }
        x.fillStyle = 'rgba(210,205,255,.35)';
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
                x.beginPath();
                x.arc(i * 128 + 94, j * 128 + (i & 1) * 64 + 30, 6, 0, 7);
                x.fill();
            }
    }, { rep: [3, 1.5] }), { brush: .10, bs: .8 }), wood = MT(PAINT.planks('#d99a5e', [1, 1])), white = M('#fffaf2', { brush: .06 }), K = M('#2b2344', { rim: .3 });
    mesh(S, new THREE.PlaneGeometry(5, 4.8), MT(PAINT.planks('#b87a52', [2.5, 2.4], 5), { brush: .1 }), [0, 0, .3], { r: [-PI / 2, 0, 0], cast: false });
    const zB = -2.1;
    plane(S, 5, 2.8, [0, 1.4, zB], wall);
    plane(S, 5, 2.8, [0, 1.4, 2.7], wall, { r: [0, PI, 0] });
    plane(S, 4.8, 2.8, [2.5, 1.4, .3], wall, { r: [0, -PI / 2, 0] });
    plane(S, 5, 4.8, [0, 2.8, .3], M('#6f66b4'), { r: [PI / 2, 0, 0] });
    // left wall with window
    const wz = -.55, ww = 1.35, wy = 1.6, wh = 1.1;
    plane(S, wz - ww / 2 + 2.1, 2.8, [-2.5, 1.4, (zB + wz - ww / 2) / 2], wall, { r: [0, PI / 2, 0] });
    plane(S, 2.7 - wz - ww / 2, 2.8, [-2.5, 1.4, (2.7 + wz + ww / 2) / 2], wall, { r: [0, PI / 2, 0] });
    plane(S, ww, wy - wh / 2, [-2.5, (wy - wh / 2) / 2, wz], wall, { r: [0, PI / 2, 0] });
    plane(S, ww, 2.8 - wy - wh / 2, [-2.5, (2.8 + wy + wh / 2) / 2, wz], wall, { r: [0, PI / 2, 0] });
    for (const y of [-1, 1])
        box(S, [.16, .08, ww + .2], [-2.47, wy + y * (wh / 2 + .03), wz], white);
    for (const s of [-1, 0, 1])
        box(S, [.12, wh, .06], [-2.47, wy, wz + s * ww / 2], white);
    box(S, [.06, .05, ww], [-2.47, wy, wz], white);
    const cur = toon('#4f8dff', { brush: .1, bs: 3, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
        const q = new THREE.PlaneGeometry(.42, 1.6, 36, 4), p = q.attributes.position;
        for (let i = 0; i < p.count; i++)
            p.setZ(i, sin(p.getX(i) * 62) * .028);
        q.computeVertexNormals();
        mesh(S, q, cur, [-2.36, 1.50, wz + s * (ww / 2 + .12)], { r: [0, PI / 2, 0] });
    }
    cyl(S, .018, .018, 2.1, [-2.36, 2.32, wz], M('#ffd24a'), { r: [PI / 2, 0, 0], n: 10 });
    // desk, big screen, keyboard, mic, pc, lamp
    const dz = -1.68, dt = .66;
    box(S, [2.5, .06, .74], [0, dt, dz], wood, { hull: .6 });
    for (const s of [-1, 1])
        box(S, [.07, dt, .66], [s * 1.18, dt / 2, dz], white);
    box(S, [.44, .50, .60], [.88, .36, dz], white, { b: .03 });
    for (let i = 0; i < 3; i++) {
        box(S, [.38, .13, .02], [.88, .20 + i * .165, dz + .305], M('#e8e0f4'));
        ball(S, .018, [.88, .20 + i * .165, dz + .325], M('#ffb52e'), { n: 10 });
    }
    const sc = g.screen = canvasTex(1024, 576, () => { });
    box(S, [1.30, .76, .05], [0, 1.18, dz - .16], K, { b: .03, hull: .8 });
    box(S, [.08, .20, .05], [0, .78, dz - .17], K);
    box(S, [.40, .025, .22], [0, dt + .04, dz - .14], K);
    g.scrM = new THREE.MeshBasicMaterial({ map: sc });
    const sp = plane(g, 1.235, .695, [0, 1.18, dz - .131], g.scrM);
    sp.userData.solid = 1;
    box(S, [.62, .03, .20], [-.02, dt + .045, dz + .16], K, { b: .015, hull: .6 });
    for (let j = 0; j < 4; j++)
        for (let i = 0; i < 13; i++)
            box(S, [.036, .016, .034], [-.295 + i * .046, dt + .066, dz + .088 + j * .044], M(['#fffaf2', '#ffb52e', '#4f8dff'][(i * 7 + j * 5) % 11 === 0 ? 1 : (i + j * 3) % 9 === 0 ? 2 : 0]), { b: .006 });
    blob(S, [[[0, 0, 0], .034], [[0, .004, .035], .032]], .008, white, [.42, dt + .045, dz + .16], { hull: .7 });
    {
        const q = group(S, [-.95, dt + .03, dz - .1]);
        cyl(q, .07, .07, .02, [0, .01, 0], K, { n: 20 });
        mesh(q, tubeGeo([[0, 0, 0], [-.05, .30, 0], [.20, .48, .10], [.34, .42, .16]], .014, 16, 8), K, [0, 0, 0], { hull: .7 });
        cyl(q, .042, .042, .13, [.36, .36, .17], M('#c9cfe2', { gloss: .7 }), { hull: .8, n: 20 });
        ball(q, .043, [.36, .43, .17], M('#8f94b4'), { n: 16, hull: .8 });
    }
    cyl(S, .05, .045, .11, [-.62, dt + .085, dz + .12], M('#ef6a55', { gloss: .5 }), { hull: .7 });
    for (let i = 0; i < 3; i++)
        cyl(S, .036, .036, .13, [.62 + i * .095, dt + .095, dz + .02 + (i & 1) * .08], M(['#4f8dff', '#b07cff', '#ffd24a'][i], { gloss: .6 }), { hull: .7, n: 18 });
    g.led = toon('#ff4fa8', { glow: 1.5 });
    for (const [w, p, r] of [[2.4, [0, .80, zB + .03], 0], [5, [0, 2.70, zB + .04], 0]])
        box(S, [w, .03, .03], p, g.led); // posters, shelves
    for (const [x, y, w, h, c, tx, fg] of [[-1.35, 1.72, .56, .76, '#ffb52e', ['WHAT', 'IF', '?'], '#fffaf0'], [1.35, 1.78, .60, .44, '#4f8dff', ['DREAM', 'BIG'], '#2b2344']]) {
        box(S, [w + .05, h + .05, .02], [x, y, zB + .015], white);
        plane(S, w, h, [x, y, zB + .028], MT(text('', w, h, { bg: c, fg, lines: tx, size: .24, res: 700 })));
    }
    box(S, [1.1, .04, .24], [1.45, 2.24, zB + .13], wood);
    for (let i = 0; i < 9; i++)
        box(S, [.05, .20 + hash(i) * .08, .16], [1.02 + i * .058, 2.38 + hash(i) * .03, zB + .13], M(['#e2374a', '#5fb0e8', '#ffd24a', '#79c96a', '#b07cff'][i % 5]), { b: .006 });
    ball(S, .09, [1.80, 2.35, zB + .13], M('#ffb52e', { gloss: .4 }), { hull: .7 });
    {
        const q = group(S, [1.72, 0, 1.25]);
        box(q, [1.3, .24, 2.3], [0, .20, 0], wood, { hull: .6 });
        box(q, [1.24, .22, 2.2], [0, .38, 0], white, { b: .08 });
        box(q, [1.32, .20, 1.6], [0, .44, -.3], M('#4f8dff', { brush: .10, bs: 3 }), { b: .09, hull: .7 });
        box(q, [1.34, .06, .22], [0, .54, .44], M('#fffaf2'), { b: .03 });
        box(q, [.8, .18, .42], [0, .55, .82], M('#ffd24a', { brush: .08 }), { b: .08, hull: .7 });
        box(q, [1.36, .82, .08], [0, .55, 1.16], wood, { hull: .6 });
    }
    mesh(S, new THREE.CircleGeometry(.95, 56), M('#ffb52e', { brush: .2, bs: 6 }), [-.1, .004, .1], { r: [-PI / 2, 0, 0], cast: false });
    mesh(S, new THREE.RingGeometry(.62, .74, 56), M('#fffaf2'), [-.1, .006, .1], { r: [-PI / 2, 0, 0], cast: false });
    {
        const m = white;
        for (const x of [-1.62, -.58])
            box(S, [.09, 2.16, .10], [x, 1.08, 2.66], m);
        box(S, [1.13, .10, .10], [-1.1, 2.19, 2.66], m);
        plane(S, .95, 2.12, [-1.1, 1.06, 2.685], M('#ffe2a8', { glow: .9 }), { r: [0, PI, 0] });
        const d = g.door = group(g, [-.63, 0, 2.63]);
        box(d, [.94, 2.10, .05], [-.47, 1.06, 0], M('#ffb36a', { brush: .12, bs: 3 }), { hull: .7 });
        for (const y of [.58, 1.52])
            box(d, [.66, .70, .02], [-.47, y, -.03], M('#f09a4a'));
        ball(d, .035, [-.85, 1.0, -.06], M('#ffd24a', { gloss: .8 }), { hull: .8, n: 14 });
    }
    blob(S, [[[0, .22, 0], .30], [[.1, .42, .08], .2], [[-.2, .2, .1], .22], [[.22, .18, -.1], .2]], .045, M('#b07cff', { brush: .12, bs: 3 }), [-1.95, 0, 1.55], { hull: .8, k: .12 });
    {
        const q = group(S, [2.2, 0, -.55]);
        box(q, [.55, 1.9, 1.0], [0, .95, 0], white, { hull: .6 });
        for (const s of [-1, 1]) {
            box(q, [.03, 1.7, .44], [-.28, .98, s * .235], M('#e4dcf4'));
            ball(q, .02, [-.31, 1.0, s * .05], M('#ffb52e'), { n: 8 });
        }
    }
    bake(S); // chair
    const c = g.chair = group(g, [0, 0, -.72]);
    {
        const m = M('#ffb52e', { rim: .3, brush: .06 });
        box(c, [.46, .09, .44], [0, .36, 0], K, { b: .04, hull: .8 });
        box(c, [.46, .62, .10], [0, .76, .24], m, { b: .05, hull: .9 });
        box(c, [.30, .14, .08], [0, 1.14, .25], K, { b: .04, hull: .8 });
        cyl(c, .03, .03, .26, [0, .2, 0], K, { n: 12 });
        for (let i = 0; i < 5; i++) {
            const a = i * 1.257;
            box(c, [.045, .04, .26], [sin(a) * .13, .07, cos(a) * .13], K, { r: [0, a, 0] });
            ball(c, .035, [sin(a) * .25, .035, cos(a) * .25], K, { n: 10 });
        }
    }
    g.glow = new THREE.PointLight('#a8f0ff', 0, 4.5, 1.1);
    g.glow.position.set(0, 1.25, -1.25);
    g.add(g.glow);
    g.pink = new THREE.PointLight('#ff4fa8', 0, 5, 1.2);
    g.pink.position.set(0, 2.45, -1.7);
    g.add(g.pink);
    g.hall = new THREE.PointLight('#ffd08a', 0, 4, 1.2);
    g.hall.position.set(-1.1, 1.6, 2.2);
    g.add(g.hall);
    let ls = '';
    g.count = (n, { pop = 0, col = null, note = 'POINTS' } = {}) => {
        const k = n + pop.toFixed(2) + col + note;
        if (k === ls)
            return;
        ls = k;
        const { x } = sc.userData;
        x.fillStyle = '#1c1740';
        x.fillRect(0, 0, 1024, 576);
        const q = x.createRadialGradient(512, 300, 40, 512, 300, 620);
        q.addColorStop(0, col || '#4a3fb0');
        q.addColorStop(1, '#1c1740');
        x.fillStyle = q;
        x.fillRect(0, 0, 1024, 576);
        x.save();
        x.translate(512, 108);
        x.fillStyle = '#ffd24a';
        x.beginPath();
        for (let i = 0; i < 10; i++) { const r = i & 1 ? 28 : 64, an = i * PI / 5; x[i ? 'lineTo' : 'moveTo'](sin(an) * r, -cos(an) * r); }
        x.closePath();
        x.fill();
        x.restore();
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.save();
        x.translate(512, 312);
        x.scale(1 + pop * .12, 1 + pop * .12);
        x.fillStyle = '#fffaf0';
        x.font = '900 172px ' + FONT;
        const s = n.toLocaleString('en-US'), m = x.measureText(s).width;
        x.scale(Math.min(1, 900 / m), 1);
        x.fillText(s, 0, 0);
        x.restore();
        x.fillStyle = '#7ff0d0';
        x.font = '900 52px ' + FONT;
        x.fillText(note, 512, 466);
        sc.needsUpdate = true;
    };
    g.count(999999);
    return g;
}
