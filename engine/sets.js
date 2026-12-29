// Places, from scratch: painted textures, sky, trees, windows, props (jar, stopwatch, bag) and grandma's kitchen. Sizes are in metres. Everything is modelled here; textures are painted on canvases.
import { THREE, V, PI, sin, cos, clamp, lerp, hash, rng, toon, flat, mesh, group, box, ball, cyl, lathe, rbox, blob, tubeGeo, canvasTex, bake, INK, FONT, G } from './core.js';
const T = {};
const tex = (k, w, h, fn, rep) => T[k + rep] ||= canvasTex(w, h, fn, { rep });
const line = (x, c, w, ...p) => {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q));
    x.stroke();
};
const shadeJit = (c, k) => {
    const q = new THREE.Color(c);
    q.offsetHSL(0, 0, k);
    return '#' + q.getHexString();
};
export const PAINT = {
    planks: (c, rep, n = 6) => tex('pl' + c + n, 512, 512, (x, w, h) => {
        for (let i = 0; i < n; i++) {
            const a = i * h / n;
            x.fillStyle = shadeJit(c, (hash(i * 3.3) - .5) * .09);
            x.fillRect(0, a, w, h / n + 1);
            for (let k = 0; k < 7; k++) {
                x.strokeStyle = 'rgba(70,24,40,.16)';
                x.lineWidth = 1.5 + hash(k + i) * 2;
                const y = a + hash(k * 7 + i) * h / n;
                x.beginPath();
                x.moveTo(0, y);
                x.bezierCurveTo(w * .3, y + 7 * (hash(k) - .5), w * .7, y - 7 * (hash(k + 3) - .5), w, y);
                x.stroke();
            }
            line(x, 'rgba(50,18,50,.75)', 4, [0, a], [w, a]);
            const j = hash(i * 9.1) * w;
            line(x, 'rgba(50,18,50,.6)', 4, [j, a], [j, a + h / n]);
        }
    }, rep),
    tiles: (c, g, rep, n = 4) => tex('ti' + c + n, 512, 512, (x, w, h) => {
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const s = w / n;
        for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++) {
                x.fillStyle = shadeJit(c, (hash(i * 5 + j * 11.3) - .5) * .06);
                x.beginPath();
                x.roundRect(i * s + 4, j * s + 4, s - 8, s - 8, 9);
                x.fill();
                x.fillStyle = 'rgba(255,255,255,.35)';
                x.fillRect(i * s + 14, j * s + 13, s * .34, 6);
            }
    }, rep),
    check: (a, b, rep) => tex('ch' + a + b, 512, 512, (x, w, h) => {
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
                x.fillStyle = shadeJit((i + j) & 1 ? a : b, (hash(i * 3 + j * 7) - .5) * .04);
                x.fillRect(i * 128, j * 128, 128, 128);
            }
        for (let i = 0; i <= 4; i++) {
            line(x, 'rgba(50,20,60,.35)', 3, [i * 128, 0], [i * 128, h]);
            line(x, 'rgba(50,20,60,.35)', 3, [0, i * 128], [w, i * 128]);
        }
    }, rep),
    gingham: (c, rep) => tex('gi' + c, 256, 256, (x, w, h) => {
        x.fillStyle = '#fffaf2';
        x.fillRect(0, 0, w, h);
        x.fillStyle = c;
        x.globalAlpha = .55;
        for (let i = 0; i < 4; i += 2) {
            x.fillRect(i * 64, 0, 64, h);
            x.fillRect(0, i * 64, w, 64);
        }
        x.globalAlpha = 1;
    }, rep),
    paper: (c, d, rep) => tex('pa' + c, 512, 512, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        x.fillStyle = d;
        for (let i = 0; i < 4; i++)
            x.fillRect(i * 128, 0, 62, h);
        x.fillStyle = 'rgba(255,255,255,.6)';
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
                const a = i * 128 + 95, b = j * 128 + (i & 1) * 64 + 30;
                for (let k = 0; k < 5; k++) {
                    x.beginPath();
                    x.arc(a + cos(k * 1.257) * 8, b + sin(k * 1.257) * 8, 6, 0, 7);
                    x.fill();
                }
            }
    }, rep),
    siding: (c, rep) => tex('si' + c, 256, 256, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        for (let j = 0; j < 4; j++) {
            x.fillStyle = 'rgba(60,20,70,.13)';
            x.fillRect(0, j * 64 + 46, w, 18);
            line(x, 'rgba(45,18,60,.55)', 4, [0, j * 64 + 62], [w, j * 64 + 62]);
        }
    }, rep),
    brick: (c, rep) => tex('br' + c, 512, 512, (x, w, h) => {
        x.fillStyle = '#d8c2b4';
        x.fillRect(0, 0, w, h);
        for (let j = 0; j < 8; j++)
            for (let i = -1; i < 5; i++) {
                x.fillStyle = shadeJit(c, (hash(i * 3 + j * 7.7) - .5) * .12);
                x.beginPath();
                x.roundRect(i * 128 + (j & 1) * 64 + 4, j * 64 + 4, 120, 56, 7);
                x.fill();
            }
    }, rep),
    shingle: (c, rep) => tex('sh' + c, 512, 512, (x, w, h) => {
        x.fillStyle = shadeJit(c, -.10);
        x.fillRect(0, 0, w, h);
        for (let j = 7; j >= 0; j--)
            for (let i = -1; i < 9; i++) {
                x.fillStyle = shadeJit(c, (hash(i * 5 + j * 3.1) - .5) * .11);
                x.beginPath();
                x.roundRect(i * 64 + (j & 1) * 32 + 2, j * 64 - 14, 60, 74, 12);
                x.fill();
                x.strokeStyle = 'rgba(40,16,56,.6)';
                x.lineWidth = 3.5;
                x.stroke();
            }
    }, rep),
    grass: (c, rep) => tex('gr' + c, 512, 512, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
            const a = hash(i) * w, b = hash(i + 999) * h;
            x.strokeStyle = i % 3 ? 'rgba(30,110,50,.35)' : 'rgba(220,255,140,.45)';
            x.lineWidth = 3;
            x.beginPath();
            x.moveTo(a, b);
            x.lineTo(a + (hash(i + 5) - .5) * 12, b - 14);
            x.stroke();
        }
    }, rep),
    road: rep => tex('road', 512, 512, (x, w, h) => {
        x.fillStyle = '#6d6a86';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) {
            x.fillStyle = i & 1 ? 'rgba(255,255,255,.08)' : 'rgba(30,16,60,.13)';
            x.fillRect(hash(i) * w, hash(i + 77) * h, 3 + hash(i + 3) * 5, 3);
        }
        for (let k = 0; k < 3; k++) {
            x.strokeStyle = 'rgba(40,24,70,.45)';
            x.lineWidth = 3;
            x.beginPath();
            let a = hash(k + 20) * w, b = hash(k + 30) * h;
            x.moveTo(a, b);
            for (let i = 0; i < 5; i++) {
                a += (hash(k * 9 + i) - .5) * 90;
                b += 26;
                x.lineTo(a, b);
            }
            x.stroke();
        }
    }, rep),
    slab: rep => tex('slab', 512, 512, (x, w, h) => {
        x.fillStyle = '#ddd0cf';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 300; i++) {
            x.fillStyle = 'rgba(80,50,100,.10)';
            x.fillRect(hash(i) * w, hash(i + 77) * h, 5, 4);
        }
        x.strokeStyle = 'rgba(50,28,80,.6)';
        x.lineWidth = 7;
        x.strokeRect(0, 0, w, h);
    }, rep)
};
const mc = {};
export const M = (c, o = {}) => mc[c + JSON.stringify(o)] ||= toon(c, { rim: .12, ...o });
export const MT = (t, o = {}) => toon('#ffffff', { map: t, rim: .08, ...o });
const text = (t, w, h, { bg = '#fff8ea', fg = INK, size = .5, res = 420, border = null, font = FONT, lines = null } = {}) => canvasTex(Math.round(w * res), Math.round(h * res), (x, W, H) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);
    if (border) {
        x.strokeStyle = border;
        x.lineWidth = H * .07;
        x.strokeRect(H * .035, H * .035, W - H * .07, H - H * .07);
    }
    x.fillStyle = fg;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const L = lines || [t];
    L.forEach((l, i) => {
        let s = H * size;
        x.font = `900 ${s}px ${font}`;
        const m = x.measureText(l).width;
        if (m > W * .88) {
            s *= W * .88 / m;
            x.font = `900 ${s}px ${font}`;
        }
        x.fillText(l, W / 2, H * (i + .5 + .03) / L.length);
    });
});
export { text };
export const plane = (parent, w, h, p, mat, o = {}) => mesh(parent, new THREE.PlaneGeometry(w, h), mat, p, { cast: false, ...o });
// ---------- outdoors behind windows and over streets ----------
export function sky(scene, { top = '#3f9be8', mid = '#9ad4f5', hor = '#fff0d2', cloud = '#ffffff', shade = '#c9c6ee', stars = 0 } = {}) {
    const U = { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(hor) }, st: { value: stars } };
    const m = mesh(scene, new THREE.SphereGeometry(600, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, c; uniform float st; varying vec3 d; float h(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.2, 37.7))) * 43758.5); } void main(){ vec3 n = normalize(d); float y = max(n.y, 0.); vec3 k = mix(c, b, smoothstep(0., .16, y)); k = mix(k, a, smoothstep(.12, .62, y)); k += st * step(.9975, h(floor(n * 170.))) * smoothstep(.05, .3, y); gl_FragColor = vec4(k, 1.); }' }), [0, 0, 0], { cast: false, recv: false, ink: false });
    m.userData.fx = 1;
    m.renderOrder = -5;
    const g = group(scene), cm = toon(cloud, { rim: 0 });
    cm.fog = false;
    const r = rng(17);
    if (!stars)
        for (let i = 0; i < 13; i++) {
            const a = i / 13 * 2 * PI + r() * .3, d = 190 + r() * 60, s = [], n = 5 + r() * 4 | 0;
            for (let k = 0; k < n; k++)
                s.push([[(k - n / 2) * .55, r() * .25 + (k > 0 && k < n - 1 ? .25 : 0), r() * .3], .42 + r() * .28]);
            const q = blob(g, s, .11, cm, [sin(a) * d, 38 + r() * 46, cos(a) * d], { k: .12, cast: false, recv: false });
            q.userData.fx = 0;
            q.userData.noInk = true;
            q.scale.set(11 + r() * 6, 7 + r() * 3, 9);
            q.lookAt(0, 30, 0);
        }
    return { m, g, U };
}
export function tree(parent, p, s = 1, seed = 1, c = '#58b368') {
    const r = rng(seed * 77 + 5), g = group(parent, p);
    g.scale.setScalar(s);
    mesh(g, tubeGeo([[0, 0, 0], [.04, .7, .02], [-.03, 1.4, 0], [.03, 2.1, .05]], .13, 12, 10), M('#8a5a48', { brush: .3, bs: 6 }), [0, 0, 0], { hull: .8 });
    const sp = [];
    for (let i = 0; i < 17; i++) {
        const a = i * 2.39996, y = 1 - i / 16 * 1.7, q = Math.sqrt(Math.max(.1, 1 - y * y));
        sp.push([[cos(a) * q * .82, 2.75 + y * .72, sin(a) * q * .82], .40 + r() * .16]);
    }
    const lf = [];
    for (let i = 0; i < 90; i++) {
        const b = sp[i % 17], u = r() * 2 - 1, a = r() * 6.28, q = Math.sqrt(1 - u * u);
        lf.push([[b[0][0] + cos(a) * q * b[1], b[0][1] + u * b[1], b[0][2] + sin(a) * q * b[1]], .085 + r() * .05]);
    }
    blob(g, [...sp, ...lf], .075, toon(c, { brush: .22, bs: 1.6, rim: .5 }), [0, 0, 0], { hull: .8, k: .05 });
    return g;
}
const bushG = {};
export function bush(parent, p, s = 1, seed = 1, c = '#4aa562') {
    const r = rng(seed % 4 * 31 + 9), sp = [];
    for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, y = hash(i + seed % 4), q = Math.sqrt(1 - y * y * .8);
        sp.push([[cos(a) * q * .36, y * .42 + .1, sin(a) * q * .30], .13 + r() * .06]);
    }
    const k = seed % 4;
    let m;
    if (bushG[k])
        m = mesh(parent, bushG[k], toon(c, { brush: .2, bs: 3, rim: .5 }), p, { hull: .8 });
    else {
        m = blob(parent, sp, .035, toon(c, { brush: .2, bs: 3, rim: .5 }), p, { hull: .8, k: .03 });
        bushG[k] = m.geometry;
    }
    m.scale.setScalar(s);
    m.rotation.y = seed;
    return m;
}
export function flowers(parent, p, n = 14, w = 1, seed = 1) {
    const g = group(parent, p);
    for (let i = 0; i < n; i++) {
        const x = (hash(i + seed) - .5) * w, z = (hash(i * 3 + seed) - .5) * .25, h = .12 + hash(i * 7 + seed) * .12, c = ['#ff6f8f', '#ffd24a', '#ffffff', '#b07cff'][i % 4];
        cyl(g, .008, .008, h, [x, h / 2, z], M('#3f9a55'), { n: 5 });
        ball(g, .042, [x, h, z], M(c), { n: 8, s: [1, .6, 1] });
        ball(g, .018, [x, h + .02, z + .01], M('#ffb02e'), { n: 6 });
    }
    return g;
}
export function windowUnit(parent, p, w, h, { ry = 0, frame = '#fffaf0', glass = '#9fd8f2', shut = null, box: fb = false, lit = null, seed = 1 } = {}) {
    const g = group(parent, p, ry), f = M(frame, { brush: .05 });
    const gt = tex('glass' + glass, 256, 256, (x, W, H) => {
        const q = x.createLinearGradient(0, 0, 0, H);
        q.addColorStop(0, shadeJit(glass, -.12));
        q.addColorStop(1, shadeJit(glass, .10));
        x.fillStyle = q;
        x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(255,255,255,.45)';
        for (const [a, b] of [[20, 40], [76, 18]]) {
            x.beginPath();
            x.moveTo(a + 90, 0);
            x.lineTo(a + 90 + b, 0);
            x.lineTo(a + b - 60, H);
            x.lineTo(a - 60, H);
            x.fill();
        }
    });
    plane(g, w, h, [0, 0, .01], lit ? toon(lit, { glow: .8 }) : MT(gt, { gloss: .2 }));
    const t = .07;
    box(g, [w + 2 * t, t, .09], [0, h / 2 + t / 2, .03], f);
    box(g, [w + 2 * t + .08, t * .9, .14], [0, -h / 2 - t / 2, .05], f);
    for (const s of [-1, 1])
        box(g, [t, h, .09], [s * (w / 2 + t / 2), 0, .03], f);
    box(g, [.035, h, .05], [0, 0, .03], f);
    box(g, [w, .035, .05], [0, 0, .03], f);
    if (shut)
        for (const s of [-1, 1]) {
            box(g, [w * .36, h + .08, .05], [s * (w * .5 + t + w * .19), 0, .03], M(shut));
            for (let i = 0; i < 6; i++)
                box(g, [w * .28, .03, .02], [s * (w * .5 + t + w * .19), h * (-.40 + i * .16), .062], M(shadeJit(shut, -.08)));
        }
    if (fb) {
        box(g, [w + .1, .16, .2], [0, -h / 2 - .2, .14], M('#a8623a', { brush: .2 }));
        flowers(g, [0, -h / 2 - .13, .14], 11, w * .9, seed);
    }
    return g;
}
// ---------- props ----------
export function jar(parent, p = [0, 0, 0], s = 1, { label = 'PICKLES', lid = '#e2374a' } = {}) {
    const g = group(parent, p);
    g.scale.setScalar(s);
    lathe(g, [[0, 0], [.066, 0], [.074, .010], [.076, .03], [.076, .135], [.070, .155], [.056, .170], [.056, .184]], [0, 0, 0], new THREE.MeshToonMaterial({ color: '#d6f2d8', transparent: true, opacity: .34, depthWrite: false }), { hull: 0, cast: false }).userData.solid = 0;
    const shell = mesh(g, new THREE.LatheGeometry([[0, 0], [.066, 0], [.074, .010], [.076, .03], [.076, .135], [.070, .155], [.056, .170]].map(q => new THREE.Vector2(...q)), 32), M('#a9d28a', { gloss: .9, gs: 30 }), [0, 0, 0], { hull: 1 });
    void shell;
    const wrap = canvasTex(1024, 256, (x, W, H) => {
        x.fillStyle = '#9ccb72';
        x.fillRect(0, 0, W, H);
        for (let i = 0; i < 15; i++) {
            const a = i / 15 * W + 20, b = H * (.32 + hash(i) * .1);
            x.fillStyle = i & 1 ? '#5f9a3c' : '#6fae45';
            x.beginPath();
            x.ellipse(a, H * .52, 26, 104, (hash(i + 4) - .5) * .5, 0, 7);
            x.fill();
            x.fillStyle = 'rgba(230,255,170,.55)';
            x.beginPath();
            x.ellipse(a - 9, b, 5, 34, 0, 0, 7);
            x.fill();
            for (let k = 0; k < 5; k++) {
                x.fillStyle = 'rgba(30,70,30,.5)';
                x.beginPath();
                x.arc(a + (hash(k + i) - .5) * 28, H * (.25 + k * .13), 4, 0, 7);
                x.fill();
            }
        }
        x.fillStyle = '#fff4dc';
        x.fillRect(W * .365, H * .26, W * .27, H * .52);
        x.strokeStyle = '#e2374a';
        x.lineWidth = 10;
        x.strokeRect(W * .373, H * .30, W * .254, H * .44);
        x.fillStyle = '#2a5a2a';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.font = '900 74px ' + FONT;
        const m = x.measureText(label).width, k = Math.min(1, W * .225 / m);
        x.font = `900 ${74 * k}px ${FONT}`;
        x.fillText(label, W * .5, H * .53);
    });
    mesh(g, new THREE.CylinderGeometry(.0772, .0772, .122, 40, 1, true, PI), toon('#ffffff', { map: wrap, gloss: .7, gs: 26 }), [0, .083, 0]);
    const l = group(g, [0, .184, 0]);
    mesh(l, new THREE.CylinderGeometry(.063, .063, .032, 40), M(lid, { gloss: .7 }), [0, 0, 0], { hull: 1 });
    for (let i = 0; i < 22; i++) {
        const a = i / 22 * 2 * PI;
        box(l, [.006, .026, .006], [sin(a) * .063, 0, cos(a) * .063], M(shadeJit(lid, -.12)), { b: .002, r: [0, a, 0] });
    }
    mesh(l, new THREE.CylinderGeometry(.047, .047, .006, 32), M(shadeJit(lid, .06), { gloss: .6 }), [0, .017, 0]);
    g.lid = l;
    return g;
}
export function stopwatch(parent) {
    const g = group(parent);
    cyl(g, .05, .05, .02, [0, 0, 0], M('#ffd24a', { gloss: .8 }), { hull: 1, r: [PI / 2, 0, 0] });
    const c = canvasTex(256, 256, () => { });
    g.face = plane(g, .082, .082, [0, 0, .0112], new THREE.MeshBasicMaterial({ map: c, transparent: true }));
    g.face.userData.solid = 1;
    cyl(g, .008, .008, .022, [0, .06, 0], M('#ffd24a'), { hull: .8, n: 10 });
    cyl(g, .013, .013, .012, [0, .074, 0], M('#e2374a'), { hull: .8, n: 14 });
    g.draw = s => {
        const { x } = c.userData;
        x.clearRect(0, 0, 256, 256);
        x.fillStyle = '#fffaf0';
        x.beginPath();
        x.arc(128, 128, 124, 0, 7);
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = INK;
        x.stroke();
        for (let i = 0; i < 12; i++) {
            const a = i / 6 * PI;
            line(x, INK, 7, [128 + sin(a) * 92, 128 - cos(a) * 92], [128 + sin(a) * 112, 128 - cos(a) * 112]);
        }
        const a = s / 10 * 2 * PI;
        line(x, '#e2374a', 12, [128 - sin(a) * 20, 128 + cos(a) * 20], [128 + sin(a) * 96, 128 - cos(a) * 96]);
        x.fillStyle = INK;
        x.beginPath();
        x.arc(128, 128, 12, 0, 7);
        x.fill();
        c.needsUpdate = true;
    };
    g.draw(0);
    return g;
}
export function groceryBag(parent, p, s = 1) {
    const g = group(parent, p);
    g.scale.setScalar(s);
    const m = M('#c98f58', { brush: .22, bs: 9 });
    box(g, [.27, .33, .19], [0, .165, 0], m, { b: .012, hull: 1 });
    plane(g, .16, .10, [0, .19, .0965], MT(text('MARKET', .16, .10, { bg: '#c98f58', fg: '#8a3a2a', size: .4, res: 1200 })));
    for (const [x, z, r, c] of [[-.08, .02, .052, '#c8a062'], [0, -.03, .058, '#b98c50'], [.075, .03, .050, '#c8a062'], [.02, .05, .045, '#d4ae70']])
        ball(g, r, [x, .335, z], M(c, { brush: .3, bs: 14 }), { hull: 1, s: [1.15, .85, 1], n: 16 });
    mesh(g, tubeGeo([[-.1, .30, -.05], [-.13, .42, -.05], [-.08, .50, -.06]], .022, 10, 8), M('#f0c98a'), [0, 0, 0], { hull: 1 });
    for (let i = 0; i < 4; i++)
        mesh(g, new THREE.ConeGeometry(.018, .14, 6), M('#58b368'), [.11 + (i % 2) * .02, .40, -.04 + i * .015], { r: [0, i, .15 - i * .1], hull: .8 });
    return g;
}
// ---------- KITCHEN ----------
export function kitchen(scene) {
    const g = group(scene), S = group(g), wall = MT(PAINT.paper('#ffe2ad', '#ffd694', [3, 1.6]), { brush: .10, bs: .8 }), wood = MT(PAINT.planks('#c98650', [1, 1])), mint = M('#79cdb5', { brush: .10, bs: 2 }), mintD = M('#58ad98'), cream = M('#fff4dd', { brush: .06 }), steel = M('#c9cfe2', { gloss: .7 }), brass = M('#f0b63c', { gloss: .7 });
    mesh(S, new THREE.PlaneGeometry(5.4, 5.2), MT(PAINT.check('#f7e6cf', '#d9775f', [2.7, 2.6]), { gloss: 0, brush: .08 }), [0, 0, .2], { r: [-PI / 2, 0, 0], cast: false });
    const W = (w, h, p, ry) => plane(S, w, h, p, wall, { r: [0, ry, 0] });
    // back wall with a real window hole
    const zB = -2.2, wx = -.25, ww = 1.7, wy = 1.62, wh = 1.05;
    W(2.7 + wx - ww / 2, 2.8, [(-2.7 + wx - ww / 2) / 2, 1.4, zB], 0);
    W(2.7 - wx - ww / 2, 2.8, [(2.7 + wx + ww / 2) / 2, 1.4, zB], 0);
    W(ww, wy - wh / 2, [wx, (wy - wh / 2) / 2, zB], 0);
    W(ww, 2.8 - wy - wh / 2, [wx, (2.8 + wy + wh / 2) / 2, zB], 0);
    W(5.2, 2.8, [-2.7, 1.4, .2], PI / 2);
    W(1.5, 2.8, [2.7, 1.4, -1.45], -PI / 2);
    W(2.4, 2.8, [2.7, 1.4, 1.6], -PI / 2);
    W(1.1, .62, [2.7, 2.49, -.15], -PI / 2);
    W(5.4, 2.8, [0, 1.4, 2.8], PI);
    plane(S, 5.4, 5.2, [0, 2.8, .2], M('#fff3df'), { r: [PI / 2, 0, 0] });
    for (const [w, p, ry] of [[5.4, [0, .07, zB + .015], 0], [5.2, [-2.685, .07, .2], PI / 2], [5.4, [0, .07, 2.785], PI]])
        box(S, [w, .14, .03], p, cream, { r: [0, ry, 0] });
    for (const z of [-1.6, -.2, 1.2])
        box(S, [5.4, .16, .16], [0, 2.72, z], M('#a8623a', { brush: .3, bs: 3 }));
    // window: frame, sill, curtains, garden outside
    const fr = cream;
    box(S, [ww + .16, .08, .16], [wx, wy + wh / 2 + .04, zB + .02], fr);
    box(S, [ww + .28, .07, .26], [wx, wy - wh / 2 - .03, zB + .07], fr);
    for (const s of [-1, 0, 1])
        box(S, [s ? .08 : .05, wh, s ? .16 : .06], [wx + s * (ww / 2 + .04), wy, zB + .02], fr);
    box(S, [ww, .045, .06], [wx, wy + .12, zB + .02], fr);
    const cur = toon('#ff8f7a', { brush: .10, bs: 3, side: THREE.DoubleSide, rim: .1 });
    const cg = (sx, w, h) => {
        const q = new THREE.PlaneGeometry(w, h, 40, 14), p = q.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const x = p.getX(i), y = p.getY(i), k = .5 - y / h;
            const pinch = 1 - .42 * sin(clamp(k * 1.25) * PI) ** 2;
            p.setX(i, (x + sx * w / 2) * pinch - sx * w / 2);
            p.setZ(i, sin((x / w) * 38) * .026 * (.6 + k));
        }
        q.computeVertexNormals();
        return q;
    };
    for (const s of [-1, 1]) {
        mesh(S, cg(s, .46, wh + .22), cur, [wx + s * (ww / 2 - .10), wy - .02, zB + .14], { hull: 0 });
        box(S, [.20, .05, .09], [wx + s * (ww / 2 - .02), wy - .14, zB + .15], M('#ffd24a'));
    }
    mesh(S, cg(0, ww + .3, .26), cur, [wx, wy + wh / 2 - .02, zB + .17]);
    cyl(S, .018, .018, ww + .5, [wx, wy + wh / 2 + .13, zB + .15], brass, { r: [0, 0, PI / 2], n: 12 });
    const out_ = group(g, [0, 0, 0]);
    mesh(out_, new THREE.PlaneGeometry(40, 24), MT(PAINT.grass('#8fd46a', [12, 8])), [0, -.4, -15], { r: [-PI / 2, 0, 0], cast: false });
    tree(out_, [-2.4, -.4, -7.5], 1.3, 2, '#6fc06a');
    tree(out_, [2.3, -.4, -9], 1.5, 3, '#ff9fb8');
    for (let i = 0; i < 7; i++)
        bush(out_, [-3 + i * 1.0, -.3, -5.4 - hash(i) * 1.2], 1.5, i);
    for (let i = 0; i < 16; i++)
        box(out_, [.16, 1.0, .05], [-4 + i * .5, .1, -4.6], cream, { b: .03 });
    // counters
    const cy = .80, zc = zB + .32, x0 = -2.68, x1 = 1.05;
    box(S, [x1 - x0, cy - .1, .56], [(x0 + x1) / 2, (cy - .1) / 2 + .08, zc], mint);
    box(S, [x1 - x0, .08, .5], [(x0 + x1) / 2, .04, zc], M('#5a4a6a'));
    box(S, [x1 - x0 + .06, .06, .66], [(x0 + x1) / 2, cy + .01, zc + .02], wood);
    for (let i = 0; i < 6; i++) {
        const x = x0 + .32 + i * .62;
        if (i === 1)
            continue;
        box(S, [.54, .42, .03], [x, .36, zc + .29], mintD, { b: .02 });
        box(S, [.44, .32, .02], [x, .36, zc + .303], mint, { b: .02 });
        box(S, [.54, .15, .03], [x, .67, zc + .29], mintD, { b: .02 });
        ball(S, .022, [x, .67, zc + .325], brass, { n: 12 });
        ball(S, .022, [x + (i & 1 ? -.19 : .19), .42, zc + .33], brass, { n: 12 });
    }
    plane(S, x1 - x0, .28, [(x0 + x1) / 2, cy + .18, zB + .012], MT(PAINT.tiles('#fffdf4', '#cfc0c8', [13, 1], 2)));
    {
        const x = x0 + .94;
        box(S, [.60, .80, .60], [x, .42, zc + .02], M('#ef6a55', { gloss: .3 }), { b: .03 });
        box(S, [.62, .04, .62], [x, .845, zc + .02], M('#3a3350'));
        box(S, [.44, .30, .02], [x, .36, zc + .325], M('#3a3350'));
        box(S, [.36, .22, .02], [x, .36, zc + .33], M('#ffb45a', { glow: .35 }));
        cyl(S, .012, .012, .46, [x, .56, zc + .37], steel, { r: [0, 0, PI / 2], n: 10 });
        for (let i = 0; i < 4; i++)
            cyl(S, .026, .026, .03, [x - .2 + i * .13, .70, zc + .335], cream, { r: [PI / 2, 0, 0], n: 14 });
        for (const [a, b] of [[-.14, -.12], [.14, -.12], [-.14, .15], [.14, .15]])
            mesh(S, new THREE.TorusGeometry(.085, .012, 8, 24), M('#241c3a'), [x + a, .872, zc + b], { r: [PI / 2, 0, 0] });
        const k = g.kettle = group(g, [x + .14, .885, zc + .15]);
        lathe(k, [[0, 0], [.10, 0], [.115, .03], [.10, .11], [.05, .15], [0, .155]], [0, 0, 0], M('#4f7fe0', { gloss: .9 }), { hull: 1 });
        ball(k, .018, [0, .17, 0], M('#241c3a'), { hull: .8, n: 10 });
        mesh(k, tubeGeo([[.09, .05, 0], [.15, .08, 0], [.18, .14, 0]], .018, 10, 8), M('#4f7fe0', { gloss: .9 }), [0, 0, 0], { hull: 1 });
        mesh(k, new THREE.TorusGeometry(.085, .011, 8, 20, PI), M('#241c3a'), [0, .13, 0], { hull: .8 });
    }
    {
        box(S, [.62, .03, .40], [wx, cy + .036, zc + .02], steel);
        box(S, [.54, .012, .32], [wx, cy + .05, zc + .02], M('#8f94b4'));
        mesh(S, tubeGeo([[wx, cy + .04, zc - .2], [wx, cy + .28, zc - .2], [wx, cy + .33, zc - .12], [wx, cy + .27, zc - .04]], .018, 20, 10), steel);
        for (let i = 0; i < 4; i++)
            cyl(S, .10, .11, .014, [wx + .62, cy + .05 + i * .016, zc], i & 1 ? cream : M('#7fc4e8'));
        lathe(S, [[0, 0], [.045, 0], [.05, .02], [.05, .09], [.046, .09]], [wx - .52, cy + .04, zc + .06], M('#ffd24a', { gloss: .5 }));
    }
    {
        const x = -2.0;
        box(S, [1.0, .62, .34], [x, 2.02, zB + .18], mint);
        for (const s of [-1, 1]) {
            box(S, [.46, .54, .02], [x + s * .245, 2.02, zB + .36], mintD, { b: .02 });
            box(S, [.34, .42, .02], [x + s * .245, 2.02, zB + .37], mint, { b: .02 });
            ball(S, .02, [x + s * .06, 1.86, zB + .39], brass, { n: 10 });
        }
    }
    for (const y of [1.45, 1.86]) {
        box(S, [.95, .04, .24], [1.25, y, zB + .13], wood);
        for (let i = 0; i < 6; i++) {
            const c = ['#e2374a', '#ffd24a', '#5fb0e8', '#ff9a4a', '#b07cff', '#79c96a'][(i + (y > 1.5) * 2) % 6], x = .87 + i * .152, h = .13 + hash(i + y) * .07;
            cyl(S, .048, .048, h, [x, y + .02 + h / 2, zB + .13], M(c, { gloss: .6 }), { n: 18 });
            cyl(S, .042, .042, .03, [x, y + .035 + h, zB + .13], M('#a8623a'), { n: 16 });
        }
    }
    // fridge (own group so it can be lifted), magnets, drawings
    const F = g.fridge = group(g, [1.72, 0, -1.72]);
    {
        const fm = M('#f4574a', { gloss: .45, brush: .05 });
        box(F, [.84, 1.72, .72], [0, .90, 0], fm, { b: .09, hull: 1 });
        box(F, [.80, 1.10, .05], [0, .64, .365], fm, { b: .025, hull: .7 });
        box(F, [.80, .48, .05], [0, 1.47, .365], fm, { b: .025, hull: .7 });
        box(F, [.035, .34, .05], [-.32, .92, .42], steel, { hull: .8 });
        box(F, [.035, .22, .05], [-.32, 1.42, .42], steel, { hull: .8 });
        plane(F, .30, .10, [.16, 1.60, .392], MT(text('FROSTY', .3, .1, { bg: '#f4574a', fg: '#fff4dd', size: .7, res: 700 })));
        for (const [x, y, c] of [[.05, .95, '#ffe9a0'], [.24, .80, '#bfe8ff'], [.02, .62, '#ffd3e0']]) {
            plane(F, .17, .20, [x, y, .3915], M(c), { r: [0, 0, (hash(x + y) - .5) * .2] });
            ball(F, .014, [x, y + .08, .396], M('#5fb0e8'), { n: 8 });
        }
        for (const s of [-1, 1])
            for (const z of [-.25, .28])
                cyl(F, .03, .03, .05, [s * .32, .025, z], M('#241c3a'), { n: 10 });
    }
    // table, chairs, lamp, rug
    const t = g.table = group(g, [0, 0, .15]);
    {
        const TH = .60;
        cyl(t, .60, .60, .035, [0, TH, 0], wood, { n: 48, hull: .7 });
        const cl = new THREE.CylinderGeometry(.605, .665, .15, 96, 4, true), p = cl.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const a = Math.atan2(p.getZ(i), p.getX(i)), k = .5 - p.getY(i) / .15, r = 1 + sin(a * 14) * .035 * k;
            p.setX(i, p.getX(i) * r);
            p.setZ(i, p.getZ(i) * r);
        }
        cl.computeVertexNormals();
        const gm = toon('#ffffff', { map: PAINT.gingham('#e2374a', [10, .4]), side: THREE.DoubleSide, rim: .1 });
        mesh(t, cl, gm, [0, TH - .055, 0], { hull: .7 });
        const top = new THREE.CircleGeometry(.606, 64);
        mesh(t, top, MT(PAINT.gingham('#e2374a', [3.4, 3.4])), [0, TH + .0195, 0], { r: [-PI / 2, 0, 0], cast: false });
        lathe(t, [[.0, 0], [.26, 0], [.26, .03], [.10, .07], [.05, .14], [.07, .3], [.05, .45], [.12, TH - .02]], [0, 0, 0], M('#a8623a', { brush: .25, bs: 4 }), { hull: .7 });
        g.top = TH + .02;
    }
    const chair = (x, z, ry) => {
        const c = group(S, [x, 0, z], ry), m = M('#5fb0e8', { brush: .12, bs: 4 });
        box(c, [.36, .035, .36], [0, .36, 0], m);
        for (const a of [-1, 1]) {
            for (const b of [-1, 1])
                cyl(c, .018, .022, .36, [a * .14, .18, b * .14], m, { n: 10 });
            cyl(c, .018, .018, .5, [a * .15, .60, -.16], m, { n: 10 });
        }
        for (const y of [.58, .70, .82])
            box(c, [.32, .05, .02], [0, y, -.16], m);
    };
    chair(-.95, .15, PI / 2 + .2);
    chair(.98, .35, -PI / 2 - .25);
    {
        const y = 1.98;
        cyl(S, .008, .008, .75, [0, y + .5, .15], M('#241c3a'), { n: 6, cast: false });
        const l = lathe(S, [[.03, .16], [.06, .14], [.16, .06], [.25, -.03], [.245, -.035]], [0, y, .15], toon('#ffb02e', { side: THREE.DoubleSide, rim: .2 }), { cast: false });
        void l;
        ball(S, .05, [0, y + .02, .15], M('#fff2c0', { glow: 1.3 }), { n: 14, cast: false });
    }
    mesh(S, new THREE.CircleGeometry(1.25, 64), M('#7fb7c9', { brush: .2, bs: 6 }), [0, .004, .3], { r: [-PI / 2, 0, 0], cast: false });
    mesh(S, new THREE.RingGeometry(1.02, 1.12, 64), M('#fff4dd'), [0, .006, .3], { r: [-PI / 2, 0, 0], cast: false });
    // left wall: pictures, plant, side table; right wall: clock + pantry door; front wall: dresser
    for (const [z, y, w, h, c] of [[-.9, 1.75, .42, .52, '#ffcf6a'], [-.3, 1.62, .34, .34, '#7fc4e8'], [.35, 1.80, .5, .38, '#ff9fb8'], [1.0, 1.65, .36, .46, '#a8dba0']]) {
        box(S, [w + .07, h + .07, .04], [-2.67, y, z], M('#a8623a'), { r: [0, PI / 2, 0] });
        const q = canvasTex(256, 256, (x, W_, H_) => {
            x.fillStyle = c;
            x.fillRect(0, 0, 256, 256);
            x.fillStyle = '#fff';
            x.beginPath();
            x.arc(128, 118, 60, 0, 7);
            x.fill();
            x.fillStyle = INK;
            x.beginPath();
            x.ellipse(108, 116, 9, 15, 0, 0, 7);
            x.ellipse(148, 116, 9, 15, 0, 0, 7);
            x.fill();
            x.lineWidth = 7;
            x.beginPath();
            x.arc(128, 134, 18, .3, 2.8);
            x.stroke();
            if (z > 0) {
                x.fillStyle = '#5a3426';
                x.beginPath();
                x.moveTo(66, 112);
                for (const [u, v] of [[60, 62], [84, 74], [96, 38], [118, 62], [138, 34], [152, 64], [180, 50], [180, 84], [192, 112]]) x.lineTo(u, v);
                x.quadraticCurveTo(128, 66, 66, 112);
                x.fill();
                x.strokeStyle = INK;
                x.lineWidth = 10;
                for (const s of [-1, 1]) {
                    x.beginPath();
                    x.moveTo(128 + s * 10, 92);
                    x.lineTo(128 + s * 34, 86);
                    x.stroke();
                }
            }
            else {
                x.fillStyle = '#e9e4ff';
                x.beginPath();
                x.arc(128, 92, 62, PI, 0);
                x.fill();
            }
            x.fillStyle = '#4f8dff';
            x.fillRect(60, 190, 136, 80);
        });
        plane(S, w, h, [-2.645, y, z], MT(q), { r: [0, PI / 2, 0] });
    }
    {
        box(S, [.42, .5, .42], [-2.42, .25, 1.45], wood);
        lathe(S, [[0, 0], [.10, 0], [.13, .2], [.12, .2]], [-2.42, .5, 1.45], M('#ef6a55'));
        for (let i = 0; i < 11; i++) {
            const a = i * 2.4, r = .16 + hash(i) * .16;
            mesh(S, tubeGeo([[0, .15, 0], [cos(a) * r * .5, .42 + hash(i + 2) * .2, sin(a) * r * .5], [cos(a) * r, .35 + hash(i + 5) * .25, sin(a) * r]], .014, 8, 6), M('#4aa562'), [-2.42, .5, 1.45]);
            ball(S, .075, [-2.42 + cos(a) * r, .87 + hash(i + 5) * .25, 1.45 + sin(a) * r], M('#5fbf72'), { s: [1, .3, .6], n: 12, r: [0, -a, .5] });
        }
    }
    {
        cyl(S, .17, .17, .04, [2.67, 2.05, 1.1], M('#e2374a'), { r: [0, 0, PI / 2], hull: .7 });
        const c = canvasTex(256, 256, x => {
            x.fillStyle = '#fffaf0';
            x.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 12; i++) {
                const a = i / 6 * PI;
                line(x, INK, 9, [128 + sin(a) * 88, 128 - cos(a) * 88], [128 + sin(a) * 108, 128 - cos(a) * 108]);
            }
            line(x, INK, 12, [128, 128], [90, 100]);
            line(x, INK, 9, [128, 128], [128, 48]);
        });
        mesh(S, new THREE.CircleGeometry(.145, 32), MT(c), [2.645, 2.05, 1.1], { r: [0, -PI / 2, 0], cast: false });
    }
    {
        const m = M('#a8623a', { brush: .25, bs: 4 });
        for (const z of [-.72, .42])
            box(S, [.10, 2.2, .09], [2.68, 1.1, z], m);
        box(S, [.10, .10, 1.24], [2.68, 2.22, -.15], m);
        const d = g.door = group(g, [2.68, 0, -.68]);
        box(d, [.05, 2.12, 1.05], [0, 1.07, .53], M('#5fa8c9', { brush: .14, bs: 3 }), { hull: .8 });
        for (const y of [.58, 1.55])
            box(d, [.02, .72, .74], [-.03, y, .53], M('#4a8fb4'));
        ball(d, .035, [-.06, 1.0, .95], brass, { hull: .8, n: 14 });
        const lb = plane(d, .5, .16, [-.032, 1.98, .53], MT(text('PANTRY', .5, .16, { bg: '#fff4dd', size: .62, border: '#e2374a' })), { r: [0, -PI / 2, 0] });
        void lb;
    }
    {
        box(S, [1.6, .8, .4], [-1.2, .4, 2.56], mint);
        box(S, [1.7, .05, .48], [-1.2, .82, 2.54], wood);
        for (const y of [1.25, 1.65]) {
            box(S, [1.6, .04, .24], [-1.2, y, 2.67], wood);
            for (let i = 0; i < 6; i++)
                cyl(S, .10, .10, .015, [-1.85 + i * .26, y + .12, 2.66], i & 1 ? M('#7fc4e8') : cream, { r: [PI / 2 - .2, 0, 0], n: 24 });
        }
        windowUnit(S, [1.2, 1.55, 2.77], 1.1, .95, { ry: PI, glass: '#ffe0a8' });
    }
    bake(S);
    bake(out_);
    // pantry room behind the door, with one very big jar
    const P = g.pantry = group(g, [2.75, 0, -.15]);
    {
        const w = MT(PAINT.planks('#b87848', [2, 2], 5));
        mesh(P, new THREE.PlaneGeometry(5, 6), MT(PAINT.planks('#a8683e', [2, 2])), [2.5, 0, 0], { r: [-PI / 2, 0, 0], cast: false });
        plane(P, 6, 4, [5, 2, 0], w, { r: [0, -PI / 2, 0] });
        plane(P, 5, 4, [2.5, 2, -3], w);
        plane(P, 5, 4, [2.5, 2, 3], w, { r: [0, PI, 0] });
        plane(P, 5, 6, [2.5, 3.9, 0], M('#7a4a30', { brush: .2 }), { r: [PI / 2, 0, 0] });
        for (const y of [.7, 1.5, 2.3, 3.1])
            for (const s of [-1, 1]) {
                box(P, [4.6, .06, .45], [2.6, y, s * 2.7], M('#8a5a38'));
                for (let i = 0; i < 12; i++)
                    jar(P, [.6 + i * .38, y + .03, s * 2.68], 1.6, { lid: ['#e2374a', '#5fb0e8', '#ffd24a'][i % 3] });
            }
        bake(P);
        g.big = jar(P, [2.9, 0, 0], 12, { label: 'LEVEL 2', lid: '#e2374a' });
        g.big.rotation.y = -PI / 2;
        g.bulb = new THREE.PointLight('#ffd68a', 0, 9, 1.2);
        g.bulb.position.set(1.2, 3.2, 0);
        P.add(g.bulb);
    }
    return g;
}
