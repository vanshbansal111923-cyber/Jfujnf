// The cast, from scratch: sculpted 3D cartoon people. Limbs and bodies are soft tubes rebuilt every frame, so they can bend, squash and stretch.
import { THREE, V, PI, sin, cos, clamp, lerp, hash, toon, flat, mesh, group, box, ball, cyl, rbox, blob, sdfMesh, smin, cap, elli, canvasTex, hullMat, INK } from './core.js';
const CASTER = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export const PEOPLE = []; // everybody who was made, so the director can hide and check them
export class Loft {
    constructor(parent, mat, { nu = 22, nv = 22, hull = 1 } = {}) {
        Object.assign(this, { nu, nv });
        const n = (nu + 1) * (nv + 1), I = [], uv = [];
        for (let j = 0; j <= nv; j++)
            for (let i = 0; i <= nu; i++)
                uv.push(i / nu, j / nv);
        for (let j = 0; j < nv; j++)
            for (let i = 0; i < nu; i++) {
                const a = j * (nu + 1) + i, b = a + nu + 1;
                I.push(a, a + 1, b, a + 1, b + 1, b);
            }
        const g = this.g = new THREE.BufferGeometry();
        this.p = new Float32Array(n * 3);
        this.n = new Float32Array(n * 3);
        g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(I);
        this.m = mesh(parent, g, mat, [0, 0, 0], { hull });
        this.m.userData.body = true;
        this.m.frustumCulled = false;
        if (this.m.userData.hullMesh)
            this.m.userData.hullMesh.frustumCulled = false;
    }
    // pts: centre line, rad(v) -> [side, front], front: which way is the front of the tube
    update(pts, rad, front = Z, capA = 1, capB = 1) {
        const { nu, nv, p, n } = this, cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), o = V(), T = V(), B = V(), F = V(), L = cv.getLength();
        const e = 3;
        let f = front.clone();
        for (let j = 0; j <= nv; j++) {
            let v = j / nv, k = 1, sh = 0;
            const r0 = rad(0), r1 = rad(1);
            if (j < e && capA) {
                const a = j / e;
                k = sin(a * PI / 2);
                sh = -(1 - k) * 0;
                v = (1 - cos(a * PI / 2)) * Math.min(.4, r0[1] * capA / L);
            }
            else if (j > nv - e && capB) {
                const a = (nv - j) / e;
                k = sin(a * PI / 2);
                v = 1 - (1 - cos(a * PI / 2)) * Math.min(.4, r1[1] * capB / L);
            }
            else {
                const a = capA ? Math.min(.4, r0[1] * capA / L) : 0, b = capB ? 1 - Math.min(.4, r1[1] * capB / L) : 1, i0 = capA ? e : 0, i1 = capB ? nv - e : nv;
                v = a + (b - a) * (j - i0) / (i1 - i0);
            }
            cv.getPoint(clamp(v), o);
            cv.getTangent(clamp(v), T);
            B.crossVectors(T, f).normalize();
            F.crossVectors(B, T).normalize();
            f.copy(F);
            const [rx, rz] = rad(v);
            for (let i = 0; i <= nu; i++) {
                const a = i / nu * 2 * PI, q = (j * (nu + 1) + i) * 3, c = -cos(a) * rz * k, s = -sin(a) * rx * k;
                p[q] = o.x + F.x * c + B.x * s;
                p[q + 1] = o.y + F.y * c + B.y * s;
                p[q + 2] = o.z + F.z * c + B.z * s;
            }
        }
        n.fill(0);
        const id = this.g.index.array;
        for (let i = 0; i < id.length; i += 3) {
            const a = id[i] * 3, b = id[i + 1] * 3, c = id[i + 2] * 3, x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
            for (const q of [a, b, c]) {
                n[q] += nx;
                n[q + 1] += ny;
                n[q + 2] += nz;
            }
        }
        for (let j = 0; j <= nv; j++) {
            const a = j * (nu + 1) * 3, b = a + nu * 3;
            for (let q = 0; q < 3; q++)
                n[a + q] = n[b + q] = n[a + q] + n[b + q];
        }
        for (let i = 0; i < n.length; i += 3) {
            const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
            n[i] /= l;
            n[i + 1] /= l;
            n[i + 2] /= l;
        }
        if (capA) {
            const t = cv.getTangent(0).negate();
            for (let i = 0; i <= nu; i++)
                n.set([t.x, t.y, t.z], i * 3);
        }
        if (capB) {
            const t = cv.getTangent(1);
            for (let i = 0; i <= nu; i++)
                n.set([t.x, t.y, t.z], (nv * (nu + 1) + i) * 3);
        }
        this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
    }
}
const key = (ks, v) => {
    let i = 0;
    while (i < ks.length - 2 && v > ks[i + 1][0])
        i++;
    const a = ks[i], b = ks[i + 1], k = clamp((v - a[0]) / (b[0] - a[0] || 1)), e = k * k * (3 - 2 * k);
    return [lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
};
// ---------- hands ----------
export const CURL = { rest: [.35, .45, .3, .25], open: [-.05, .06, .05, .55], fist: [1.55, 1.6, 1.1, -.5], point: [1.55, 1.6, 1.1, -.4], grip: [.75, .85, .6, .1], stop: [-.12, .02, 0, .8], pinch: [.8, .7, .4, -.1] }, HG = {};
export const handGeo = name => HG[name] ||= (() => {
    const [c1, c2, c3, th] = CURL[name], sg = [], spread = name === 'open' ? .22 : name === 'stop' ? .10 : .05;
    [[-.20, .40, .30, 0], [-.07, .46, .37, 1], [.07, .46, .36, 2], [.20, .41, .30, 3]].forEach(([bx, by, L, i]) => {
        const ptg = name === 'point' && i === 3;
        let a = 0, p = [bx, by, 0];
        const ang = (i - 1.5) * spread;
        [[c1, .44], [c2, .32], [c3, .27]].forEach(([c, l], j) => {
            a += ptg ? .03 : c * (1 + (i - 1.5) * -.06);
            const q = [p[0] + sin(ang) * L * l * 1.25, p[1] + cos(a) * L * l * 1.25, p[2] + sin(a) * L * l * 1.25];
            sg.push([p, q, .082 - j * .006, .078 - j * .008]);
            p = q;
        });
    });
    const tb = [.20, .13, .04], fold = th < 0;
    const t1 = fold ? [.27, .30, .14] : [.24 + sin(th) * .22, .15 + cos(th) * .20, .08], t2 = fold ? [.08, .42, .30] : [t1[0] + sin(th * .7) * .17, t1[1] + cos(th * .7) * .17, name === 'grip' ? .22 : .11];
    const f = (x, y, z) => {
        let d = elli(x, y, z, [0, .25, 0], [.27, .29, .135]);
        d = smin(d, cap(x, y, z, [0, -.1, 0], [0, .1, 0], .135, .16), .12);
        let g = 9;
        for (const [a, b, r0, r1] of sg)
            g = Math.min(g, cap(x, y, z, a, b, r0, r1));
        d = smin(d, g, .05);
        d = smin(d, Math.min(cap(x, y, z, tb, t1, .10, .085), cap(x, y, z, t1, t2, .085, .075)), .07);
        return d;
    };
    return sdfMesh(f, [-.45, -.25, -.28], [.62, 1.0, .62], .030);
})();
// ---------- faces: drawn on the front of the head ----------
export const FACE = { calm: {}, happy: { smile: .8, brow: .05 }, joy: { arc: 1, smile: 1, open: .55, brow: .10, blush: .6 }, smug: { lid: .42, smile: .55, brow: -.02, asym: .10 }, flat: { lid: .46, smile: 0, brow: -.03 }, worry: { ang: -.34, smile: -.45, brow: .06 }, scared: { wide: 1, ang: -.40, brow: .12, wave: 1 }, shock: { wide: 1, brow: .16, open: .8, round: 1 }, strain: { shut: 1, ang: .30, brow: -.08, grit: 1, blush: .9 }, mad: { lid: .26, ang: .42, brow: -.06, smile: -.3 }, focus: { lid: .22, ang: .30, brow: -.05, smile: -.1 }, sad: { ang: -.42, smile: -.7, brow: .03, lid: .12 }, sly: { lid: .40, ang: .12, smile: .75, brow: .03, asym: .09 }, awe: { brow: .16, open: .45, round: .8, big: .16 }, sleepy: { lid: .58, brow: .06, smile: .1 }, warm: { arc: 1, smile: .7, brow: .06, blush: .35 } };
export const mixFace = (a, b, k) => {
    const A = typeof a === 'string' ? FACE[a] : a, B = typeof b === 'string' ? FACE[b] : b, o = {};
    for (const q of new Set([...Object.keys(A), ...Object.keys(B)]))
        o[q] = ['arc', 'shut', 'wave', 'grit'].includes(q) ? (k < .5 ? A[q] : B[q]) || 0 : lerp(A[q] || 0, B[q] || 0, k);
    return o;
};
function drawFace(x, N, C, f, P) {
    const R = N / 2;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, N, N);
    x.translate(R, R);
    x.scale(R, R);
    {
        const fs = C.faceS || 1.2;
        x.translate(0, C.tuft ? .0 : -.03);
        x.scale(fs, fs);
        x.translate(0, C.tuft ? -.07 : -.055);
    }
    const lx = (P.look?.[0] || 0) * .07, ly = -(P.look?.[1] || 0) * .06, ink = INK, ey = .06 + (C.eyeY || 0), ex = C.eyeX || .31, bl = P.blink || 0;
    x.lineCap = x.lineJoin = 'round';
    if (C.cheeks || f.blush)
        for (const s of [-1, 1]) {
            const g = x.createRadialGradient(s * .52, .30, 0, s * .52, .30, .17);
            g.addColorStop(0, `rgba(255,96,110,${.55 * Math.max(f.blush || 0, C.cheeks || 0)})`);
            g.addColorStop(1, 'rgba(255,96,110,0)');
            x.fillStyle = g;
            x.fillRect(s * .52 - .2, .1, .4, .4);
        }
    if (C.wrinkles) {
        x.strokeStyle = 'rgba(27,18,54,.55)';
        x.lineWidth = .014;
        for (const s of [-1, 1]) {
            x.beginPath();
            x.arc(s * .33, .17, .16, s > 0 ? .5 : 1.9, s > 0 ? 1.25 : 2.65);
            x.stroke();
            x.beginPath();
            x.moveTo(s * .27, .36);
            x.quadraticCurveTo(s * .33, .44, s * .29, .54);
            x.stroke();
            x.beginPath();
            x.moveTo(s * .56, .02);
            x.lineTo(s * .64, -.02);
            x.moveTo(s * .57, .07);
            x.lineTo(s * .65, .07);
            x.stroke();
        }
    }
    if (C.mark === 'freckles')
        for (const s of [-1, 1])
            for (const [a, b] of [[.44, .24], [.53, .21], [.62, .25], [.49, .31], [.58, .32]]) {
                x.fillStyle = 'rgba(150,70,50,.55)';
                x.beginPath();
                x.arc(s * a, b, .016, 0, 7);
                x.fill();
            }
    if (C.mark === 'plaster') {
        x.save();
        x.translate(.54, .27);
        x.rotate(-.42);
        x.fillStyle = C.markC || '#ffb089';
        x.strokeStyle = ink;
        x.lineWidth = .016;
        x.beginPath();
        x.roundRect(-.125, -.045, .25, .09, .042);
        x.fill();
        x.stroke();
        x.fillStyle = 'rgba(255,255,255,.75)';
        x.fillRect(-.042, -.037, .084, .074);
        x.restore();
    }
    if (C.mark === 'star') {
        x.save();
        x.translate(.55, .25);
        x.fillStyle = C.markC || '#ffd24a';
        x.strokeStyle = ink;
        x.lineWidth = .016;
        x.beginPath();
        for (let i = 0; i < 10; i++) { const q = i & 1 ? .038 : .085, a = i * PI / 5; x[i ? 'lineTo' : 'moveTo'](sin(a) * q, -cos(a) * q); }
        x.closePath();
        x.fill();
        x.stroke();
        x.restore();
    }
    for (const s of [-1, 1]) {
        const cx = s * ex, es = C.eyeS || 1, w = .115 * es * (1 + (f.big || 0)), h = .195 * es * (1 + (f.big || 0));
        x.save();
        x.translate(cx, ey);
        if (f.arc && !(P.wink === s)) {
            x.strokeStyle = ink;
            x.lineWidth = .052;
            x.beginPath();
            x.arc(0, .08, .15, PI * 1.12, PI * 1.88);
            x.stroke();
        }
        else if (f.shut) {
            x.strokeStyle = ink;
            x.lineWidth = .05;
            x.beginPath();
            x.moveTo(-s * -.13, -.07);
            x.lineTo(-s * .08, .02);
            x.lineTo(-s * -.13, .11);
            x.stroke();
        }
        else if (bl > .7 || P.wink === s) {
            x.strokeStyle = ink;
            x.lineWidth = .048;
            x.beginPath();
            x.arc(0, -.10, .17, PI * .2, PI * .8);
            x.stroke();
        }
        else {
            const wd = f.wide || 0, lid = clamp(Math.max(f.lid || 0, bl));
            x.save();
            if (lid > .01) {
                const y = -h * 1.08 + 2 * h * lid;
                x.beginPath();
                x.save();
                x.translate(0, y);
                x.rotate(-(f.ang || 0) * .45 * s);
                x.rect(-1, 0, 2, 2);
                x.restore();
                x.clip();
            }
            if (wd > .4) {
                const r = .20 * es;
                x.fillStyle = ink;
                x.beginPath();
                x.arc(0, 0, r, 0, 7);
                x.fill();
                x.fillStyle = '#fff';
                x.beginPath();
                x.arc(0, 0, r - .032, 0, 7);
                x.fill();
                x.fillStyle = ink;
                x.beginPath();
                x.arc(lx * 1.2, ly * 1.2, .055, 0, 7);
                x.fill();
            }
            else {
                x.fillStyle = ink;
                x.beginPath();
                x.ellipse(lx, ly, w, h, 0, 0, 7);
                x.fill();
                const g = x.createLinearGradient(0, -h, 0, h);
                g.addColorStop(.35, 'rgba(98,72,190,0)');
                g.addColorStop(1, 'rgba(120,92,220,.85)');
                x.fillStyle = g;
                x.beginPath();
                x.ellipse(lx, ly + .02, w * .82, h * .84, 0, 0, 7);
                x.fill();
                x.fillStyle = '#fff';
                x.beginPath();
                x.ellipse(lx + .034, ly - h * .42, .040, .058, .3, 0, 7);
                x.fill();
                x.beginPath();
                x.arc(lx - .040, ly + h * .40, .020, 0, 7);
                x.fill();
            }
            x.restore();
            if (lid > .04) {
                const y = -h * 1.08 + 2 * h * lid;
                x.save();
                x.translate(lx * .5, y);
                x.rotate(-(f.ang || 0) * .45 * s);
                x.strokeStyle = ink;
                x.lineWidth = .044;
                x.beginPath();
                x.moveTo(-.16 * es, .012);
                x.quadraticCurveTo(0, -.022, .16 * es, .012);
                x.stroke();
                x.restore();
            }
            if (C.lash) {
                x.strokeStyle = ink;
                x.lineWidth = .030;
                for (const [a, b] of [[.10, -.13], [.125, -.06]]) {
                    x.beginPath();
                    x.moveTo(s * a + lx, b - .02 + lid * .2);
                    x.lineTo(s * (a + .085) + lx, b - .085 + lid * .2);
                    x.stroke();
                }
            }
        }
        x.restore();
        const by = ey - .335 - (es - 1) * .16 - (f.brow || 0) - (s > 0 ? f.asym || 0 : 0) - (P.browUp || 0) * .06 + (f.arc ? .05 : 0), ba = -(f.ang || 0) * s, bw = C.browW || .155, bt = C.browT || .036;
        x.save();
        x.translate(cx * 1.02, by);
        x.rotate(ba);
        x.fillStyle = C.browC || ink;
        x.beginPath();
        x.moveTo(-bw, .022);
        x.quadraticCurveTo(-bw * .2, -bt * 1.9, bw, .012);
        x.quadraticCurveTo(bw * 1.1, .03, bw * .94, bt * .9);
        x.quadraticCurveTo(-bw * .1, -bt * .2, -bw * .96, bt * 1.3);
        x.closePath();
        x.fill();
        x.restore();
    }
    // mouth
    const my = .50 + (C.mouthY || 0), mx = lx * .5 + .0, talk = P.talk || 0, lip = talk > .05, op = lip ? talk : f.open || 0, rd = lip ? P.round ?? .4 : f.round || 0, sm = f.smile ?? .12;
    x.save();
    x.translate(mx, my);
    x.strokeStyle = ink;
    x.fillStyle = ink;
    x.lineWidth = .040;
    if (f.grit && !lip) {
        const w = .20, h = .085;
        x.beginPath();
        x.roundRect(-w, -h, 2 * w, 2 * h, .05);
        x.fillStyle = '#fff';
        x.fill();
        x.stroke();
        x.lineWidth = .018;
        x.beginPath();
        x.moveTo(-w, 0);
        x.lineTo(w, 0);
        for (const q of [-.1, 0, .1]) {
            x.moveTo(q, -h);
            x.lineTo(q, h);
        }
        x.stroke();
    }
    else if (op > .06) {
        const w = lerp(.215, .095, rd) * (1 + op * .12) * (f.arc ? 1.25 : 1), h = .04 + .20 * op, up = sm * .06;
        const p = new Path2D();
        p.moveTo(-w, -up - h * .25);
        p.bezierCurveTo(-w * .5, -h * .62 + up * .3, w * .5, -h * .62 + up * .3, w, -up - h * .25);
        p.bezierCurveTo(w * 1.06, h * .55, w * .55, h * 1.15, 0, h * 1.15);
        p.bezierCurveTo(-w * .55, h * 1.15, -w * 1.06, h * .55, -w, -up - h * .25);
        p.closePath();
        x.save();
        x.clip(p);
        x.fillStyle = '#5a1230';
        x.fillRect(-1, -1, 2, 2);
        x.fillStyle = '#ff6f7d';
        x.beginPath();
        x.ellipse(0, h * 1.12, w * .75, h * .62, 0, 0, 7);
        x.fill();
        if (op > .22 && rd < .75) {
            x.fillStyle = '#fff';
            x.fillRect(-1, -h, 2, h * .66);
        }
        x.restore();
        x.stroke(p);
    }
    else if (f.wave) {
        x.beginPath();
        x.moveTo(-.17, .02);
        x.bezierCurveTo(-.12, -.06, -.07, -.05, -.04, .01);
        x.bezierCurveTo(0, .06, .04, .05, .07, 0);
        x.bezierCurveTo(.1, -.05, .14, -.04, .17, .02);
        x.stroke();
    }
    else {
        const w = .10 + Math.abs(sm) * .09, a = f.asym ? .04 : 0;
        x.beginPath();
        x.moveTo(-w, -sm * .05 + a);
        x.quadraticCurveTo(0, sm * .11, w, -sm * .05 - a);
        x.stroke();
        if (sm > .5) {
            x.lineWidth = .026;
            x.beginPath();
            x.moveTo(w - .01, -sm * .05 - a - .03);
            x.lineTo(w + .035, -sm * .05 - a + .01);
            x.stroke();
        }
    }
    x.restore();
}
// ---------- head dress ----------
export function tuft(parent, R, n, c) {
    const g = group(parent), m = cm(c, { rim: .5, gloss: .5, gs: 22 });
    const L = [[[0, .90, .10], [.02, 1.22, .16], [.18, 1.52, .20], [.56, 1.58, .20], .135], [[-.10, .92, .02], [-.16, 1.20, .02], [-.10, 1.44, .02], [.10, 1.70, .02], .110], [[.10, .92, -.02], [.24, 1.10, .00], [.46, 1.20, .04], [.76, 1.12, .08], .100]].slice(0, n), s = [.74, .86, 1][n - 1];
    for (const [a, b, d, e, w] of L) {
        const pts = [a, b, d, e].map(([x, y, z]) => new THREE.Vector3(x * R * (n === 1 ? .8 : 1), (.90 + (y - .90) * s) * R, z * R)), cv = new THREE.CatmullRomCurve3(pts), N = 26, geo = new THREE.TubeGeometry(cv, N, 1, 14), P = geo.attributes.position, nr = geo.attributes.normal;
        for (let i = 0; i < P.count; i++) {
            const u = Math.floor(i / 15) / N, rr = w * R * 1.55 * s * Math.pow(Math.max(0, 1 - u), .95) * (.80 + .55 * sin(Math.min(1, u * 1.7) * PI) * .55) + .0006, q = cv.getPointAt(u);
            P.setXYZ(i, q.x + nr.getX(i) * rr, q.y + nr.getY(i) * rr, q.z + nr.getZ(i) * rr * .8);
        }
        geo.computeVertexNormals();
        mesh(g, geo, m, [0, 0, 0], { hull: 1 }).userData.body = true;
    }
    return g;
}
function beanie(parent, R, c1, c2) {
    const knit = (n, a) => canvasTex(2048, 64, (x, w, h) => {
        x.fillStyle = '#fff';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < n; i++) {
            const g = x.createLinearGradient(i * w / n, 0, (i + 1) * w / n, 0);
            g.addColorStop(0, `rgba(120,30,40,${a})`);
            g.addColorStop(.24, 'rgba(120,30,40,0)');
            g.addColorStop(.84, 'rgba(120,30,40,0)');
            g.addColorStop(1, `rgba(120,30,40,${a})`);
            x.fillStyle = g;
            x.fillRect(i * w / n, 0, w / n + 1, h);
        }
    });
    const g = group(parent), m = toon(c1, { map: knit(30, .6), rim: .35 }), N = 30;
    const dome = new THREE.SphereGeometry(R * 1.075, 180, 36, 0, 2 * PI, 0, PI * .43), p = dome.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0 * a;
        p.setXYZ(i, x * k, y * 1.10 + (y > R * .9 ? .012 : 0), z * k);
    }
    dome.computeVertexNormals();
    mesh(g, dome, m, [0, 0, 0], { hull: 1 });
    const pr = [];
    for (let i = 0; i <= 14; i++) {
        const a = i / 14 * 2 * PI;
        pr.push(new THREE.Vector2(R * 1.075 + cos(a) * .032, sin(a) * .066));
    }
    const band = new THREE.LatheGeometry(pr, 180), q = band.attributes.position;
    for (let i = 0; i < q.count; i++) {
        const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), k = 1 + 0 * a;
        q.setX(i, x * k);
        q.setZ(i, z * k);
    }
    band.computeVertexNormals();
    mesh(g, band, toon(c2, { map: knit(40, .6), rim: .35 }), [0, R * .30, 0], { hull: 1 });
    const sp = [];
    for (let i = 0; i < 46; i++) {
        const y = 1 - 2 * (i + .5) / 46, a = i * 2.39996, r = Math.sqrt(1 - y * y);
        sp.push([[cos(a) * r * .062, y * .062, sin(a) * r * .062], .026 + hash(i) * .012]);
    }
    g.pom = blob(g, [...sp, [[0, 0, 0], .06]], .0085, toon('#fff6e6', { rim: .3 }), [0, R * 1.19 + .05, 0], { hull: 1, k: .012 });
    return g;
}
const HAIR = {
    grandma: R => {
        const s = [];
        for (let i = 0; i < 40; i++) {
            const y = 1 - (i + .5) / 40 * 1.12, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), x = cos(a) * r, z = sin(a) * r;
            if (z > .50 && y < .60)
                continue;
            if (z > .2 && y < .12)
                continue;
            s.push([[x * R * 1.02, y * R * 1.04 + .015, z * R * 1.0 - .012], .068 + hash(i * 3) * .018]);
        }
        for (const [x, y, z, r] of [[.02, 1.12, -.30, .125], [.34, 1.06, -.10, .075], [-.34, 1.06, -.12, .078], [.0, 1.16, .22, .082], [-.2, 1.16, .02, .085], [.22, 1.16, .0, .085]])
            s.push([[x * R, y * R, z * R], r]);
        return [s, .03];
    },
    // the number .74 is the hairline: higher = more forehead, so the eyebrows stay visible
    bob: R => [Array.from({ length: 46 }, (_, i) => {
            const y = 1 - (i + .5) / 46 * 1.35, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y));
            return [[cos(a) * r * R * 1.03, y * R * 1.05, sin(a) * r * R - .02], .062];
        }).filter(([[x, y, z]]) => !(z > .05 && y < R * .74)), .06],
    spiky: R => {
        const s = HAIR.bob(R)[0].filter(([[x, y, z]]) => y > (z < -.03 ? -R * .5 : R * .05)).map(([c, r]) => [c, r * 1.16]);
        for (const [ax, az, L] of [[0, .62, .30], [.42, .50, .27], [-.42, .50, .27], [.75, .10, .27], [-.75, .10, .27], [.15, .12, .36], [-.32, .02, .34], [.45, -.30, .31], [-.62, -.42, .28], [0, -.55, .33], [.72, -.62, .25], [-.15, -.95, .27], [.98, -.18, .20], [-.98, -.22, .20]]) {
            const d = V(ax, .95 - .45 * (ax * ax + az * az), az).normalize(), q = V(d.x + .22, d.y + .25, d.z + .08).normalize(), o = d.clone().multiplyScalar(R * .98);
            for (let j = 0; j < 6; j++) { const k = j / 5, c = o.clone().addScaledVector(q, k * L * R * 1.9); s.push([[c.x, c.y, c.z], lerp(.066, .010, k)]); }
        }
        return [s, .034];
    },
    curls: R => [Array.from({ length: 48 }, (_, i) => {
            const y = 1 - (i + .5) / 48 * 1.05, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y));
            return [[cos(a) * r * R * 1.08, y * R * 1.10 + .02, sin(a) * r * R * 1.04 - .02], .066 + hash(i) * .02];
        }).filter(([[x, y, z]]) => !(z > .06 && y < R * .74)), .02],
    // only the sides and the back: under a cap, or an older man
    sides: R => [HAIR.bob(R)[0].filter(([[x, y, z]]) => y < R * .30 && y > -R * .35), .06],
    bun: R => [HAIR.bob(R)[0].filter(([[x, y, z]]) => y > -R * .25).concat([[[.03, R * 1.28, -.06], .10], [[-.05, R * 1.36, -.05], .06], [[.09, R * 1.38, -.07], .05]]), .05],
    pony: R => [HAIR.bob(R)[0].filter(([[x, y, z]]) => y > -R * .15).concat([[[0, R * .75, -R * 1.18], .075], [[0, R * .45, -R * 1.42], .085], [[0, R * .1, -R * 1.45], .07], [[0, -R * .2, -R * 1.36], .045]]), .05]
};
const HC = {};
const hairGeo = (n, R, fine) => HC[n + R + fine] ||= (() => {
    const [s, k] = HAIR[n](R);
    const lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const [c, r] of s)
        for (let i = 0; i < 3; i++) {
            lo[i] = Math.min(lo[i], c[i] - r - .03);
            hi[i] = Math.max(hi[i], c[i] + r + .03);
        }
    return sdfMesh((x, y, z) => {
        let d = 9;
        for (const [c, r] of s)
            d = smin(d, Math.hypot(x - c[0], y - c[1], z - c[2]) - r, k);
        return Math.max(d, -(Math.hypot(x, y * 1.03, z) - R * .97));
    }, lo, hi, fine);
})();
// ---------- clothes painted on the body tube (u .5 = front, v 0 = hips) ----------
const CLOTH = {
    hoodie: (c, dk) => canvasTex(1024, 512, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        const rib = h * .13;
        x.fillStyle = dk;
        x.fillRect(0, h - rib, w, rib);
        x.strokeStyle = 'rgba(27,18,54,.35)';
        x.lineWidth = 4;
        for (let i = 0; i < 64; i++) {
            x.beginPath();
            x.moveTo(i * 16, h - rib);
            x.lineTo(i * 16, h);
            x.stroke();
        }
        x.strokeStyle = INK;
        x.lineWidth = 7;
        x.beginPath();
        x.moveTo(0, h - rib);
        x.lineTo(w, h - rib);
        x.stroke();
        x.fillStyle = dk;
        x.beginPath();
        x.moveTo(w * .42, h * .50);
        x.lineTo(w * .58, h * .50);
        x.lineTo(w * .645, h * .68);
        x.lineTo(w * .645, h * .85);
        x.lineTo(w * .355, h * .85);
        x.lineTo(w * .355, h * .68);
        x.closePath();
        x.fill();
        x.lineJoin = 'round';
        x.stroke();
        x.lineWidth = 9;
        x.strokeStyle = '#fffaf0';
        for (const s of [-1, 1]) {
            x.beginPath();
            x.moveTo(w * (.5 + s * .028), h * .08);
            x.quadraticCurveTo(w * (.5 + s * .042), h * .22, w * (.5 + s * .03), h * .37);
            x.stroke();
        }
    }),
    tee: (c, dk) => canvasTex(512, 256, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        x.fillStyle = dk;
        x.fillRect(0, h * .42, w, h * .16);
    }),
    cardigan: (c, dk) => canvasTex(1024, 512, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(27,18,54,.22)';
        x.lineWidth = 3;
        for (let i = 0; i < 40; i++)
            for (let j = 0; j < 16; j++) {
                const a = i * w / 40, b = j * h / 16;
                x.beginPath();
                x.moveTo(a + 4, b + 6);
                x.lineTo(a + 13, b + 24);
                x.lineTo(a + 22, b + 6);
                x.stroke();
            }
        x.fillStyle = '#fff8ea';
        x.beginPath();
        x.moveTo(w * .435, 0);
        x.lineTo(w * .565, 0);
        x.lineTo(w * .54, h);
        x.lineTo(w * .46, h);
        x.closePath();
        x.fill();
        x.save();
        x.clip();
        for (let i = 0; i < 60; i++) {
            const a = w * (.43 + hash(i) * .14), b = h * hash(i + 90);
            x.fillStyle = ['#e8506a', '#3f9fb5', '#f2a63c'][i % 3];
            for (let k = 0; k < 5; k++) {
                x.beginPath();
                x.arc(a + cos(k * 1.257) * 6, b + sin(k * 1.257) * 6, 5, 0, 7);
                x.fill();
            }
            x.fillStyle = '#ffe9a0';
            x.beginPath();
            x.arc(a, b, 4, 0, 7);
            x.fill();
        }
        x.restore();
        x.strokeStyle = dk;
        x.lineWidth = 26;
        for (const s of [-1, 1]) {
            x.beginPath();
            x.moveTo(w * (.5 + s * .070), 0);
            x.lineTo(w * (.5 + s * .045), h);
            x.stroke();
        }
        x.strokeStyle = INK;
        x.lineWidth = 6;
        for (const s of [-1, 1])
            for (const o of [-13, 13]) {
                x.beginPath();
                x.moveTo(w * (.5 + s * .070) + o, 0);
                x.lineTo(w * (.5 + s * .045) + o, h);
                x.stroke();
            }
        for (let i = 0; i < 4; i++) {
            x.fillStyle = '#7a3b1a';
            x.beginPath();
            x.arc(w * (.5 + .066 - i * .006), h * (.2 + i * .2), 12, 0, 7);
            x.fill();
            x.stroke();
        }
    }),
    skirt: (c, pal) => canvasTex(1024, 512, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 130; i++) {
            const a = hash(i) * w, b = hash(i + 200) * h;
            x.fillStyle = pal[i % pal.length];
            for (let k = 0; k < 5; k++) {
                x.beginPath();
                x.arc(a + cos(k * 1.257) * 12, b + sin(k * 1.257) * 12, 10, 0, 7);
                x.fill();
            }
            x.fillStyle = '#ffe9a0';
            x.beginPath();
            x.arc(a, b, 7, 0, 7);
            x.fill();
        }
        x.fillStyle = 'rgba(27,18,54,.16)';
        for (let i = 0; i < 16; i++) {
            x.beginPath();
            x.moveTo((i + .5) * w / 16, 0);
            x.lineTo((i + .75) * w / 16, h);
            x.lineTo((i + .35) * w / 16, h);
            x.fill();
        }
    }),
    robe: (c, dk) => canvasTex(1024, 512, (x, w, h) => {
        x.fillStyle = c;
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#fff4f2';
        for (let i = 0; i < 70; i++) {
            x.beginPath();
            x.arc(hash(i) * w, hash(i + 40) * h, 9, 0, 7);
            x.fill();
        }
        x.fillStyle = '#fff';
        x.beginPath();
        x.moveTo(w * .455, 0);
        x.lineTo(w * .545, 0);
        x.lineTo(w * .50, h * .46);
        x.closePath();
        x.fill();
        x.strokeStyle = dk;
        x.lineWidth = 34;
        for (const s of [-1, 1]) {
            x.beginPath();
            x.moveTo(w * (.5 + s * .062), 0);
            x.lineTo(w * (.5 + s * .012), h * .55);
            x.lineTo(w * .512, h);
            x.stroke();
        }
        x.strokeStyle = INK;
        x.lineWidth = 6;
        x.beginPath();
        x.moveTo(w * .512, h * .5);
        x.lineTo(w * .512, h);
        x.stroke();
    })
};
const MC = {}, cm = (c, o = {}) => MC[c + JSON.stringify(o)] ||= toon(c, o);
// ---------- one person. feet at y 0, looks along +z ----------
export class Person {
    constructor(scene, C) {
        this.C = { R: .27, legs: .50, torso: .40, arm: .44, sw: .165, w: 1, lw: .072, ...C };
        C = this.C;
        const g = this.g = group(scene);
        this.lod = C.lod || 0;
        const R = C.R, hd = this.head = group(g), lod = this.lod, nu = lod ? 14 : 24, nv = lod ? 12 : 24;
        this.N = lod ? 256 : 1024;
        this.cv = document.createElement('canvas');
        this.cv.width = this.cv.height = this.N;
        this.x = this.cv.getContext('2d');
        this.tex = new THREE.CanvasTexture(this.cv);
        this.tex.colorSpace = THREE.SRGBColorSpace;
        this.tex.anisotropy = 8;
        const sg = new THREE.SphereGeometry(R, lod ? 32 : 72, lod ? 22 : 52), p = sg.attributes.position, uv = sg.attributes.uv;
        for (let i = 0; i < p.count; i++) {
            let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
            const u = z > 0 ? x / R : Math.sign(x) * .999, v = z > 0 ? y / R : .97;
            uv.setXY(i, .5 + u * .5, .5 + v * .5);
            const low = clamp(-y / R);
            p.setXYZ(i, x * (1 + .025 * sin(low * PI)), y * .965, z * .97);
        }
        sg.computeVertexNormals();
        this.skin = toon(C.skin || '#fdf6f2', { map: this.tex, rim: .22, wrap: .17 });
        this.hm = mesh(hd, sg, this.skin, [0, 0, 0], { hull: 1.15 });
        this.hm.userData.body = true;
        this.hm.castShadow = false;
        {
            const c = new THREE.Mesh(new THREE.SphereGeometry(R * .80, 20, 14), CASTER);
            c.castShadow = true;
            c.userData.fx = 1;
            hd.add(c);
        }
        if (C.tuft)
            this.tuft = tuft(hd, R, C.tuft, C.tuftC || '#7a4a2f');
        if (C.beanie)
            this.hat = beanie(hd, R, ...C.beanie);
        if (C.hair) {
            this.hair = mesh(hd, hairGeo(C.hair, R, lod ? .026 : .0125), cm(C.hairC, { rim: .4, brush: .10, bs: 9 }), [0, 0, 0], { hull: 1 });
            this.hair.userData.body = true;
        }
        if (C.capC) {
            const c = cm(C.capC, { rim: .3 });
            mesh(hd, new THREE.SphereGeometry(R * 1.07, 32, 14, 0, 2 * PI, 0, PI * .42), c, [0, .01, 0], { hull: 1, s: [1, 1.02, 1] });
            mesh(hd, rbox(R * 1.15, .02, R * .8, .01), c, [0, R * .36, R * 1.22], { hull: 1, r: [.12, 0, 0] });
        }
        if (C.glasses) {
            const m = cm(C.glasses, { gloss: .5 }), gg = this.glasses = group(hd);
            for (const s of [-1, 1]) {
                const t = mesh(gg, new THREE.TorusGeometry(.082, .0125, 10, 36), m, [s * .092, -.018, R * .955], { hull: .7, r: [0, s * .30, 0] });
                t.scale.set(1.08, .90, 1);
                mesh(gg, new THREE.ConeGeometry(.017, .05, 10), m, [s * .176, .038, R * .885], { hull: .7, r: [0, 0, s * -.95] });
                mesh(gg, new THREE.CircleGeometry(.078, 28), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: .16, depthWrite: false }), [s * .092, -.018, R * .958], { r: [0, s * .30, 0], s: [1.08, .9, 1], cast: false });
            }
            mesh(gg, new THREE.TorusGeometry(.017, .009, 8, 14, PI), m, [0, -.006, R * .985], { hull: .7 });
        }
        if (C.earrings)
            for (const s of [-1, 1])
                ball(hd, .022, [s * R * .985, -R * .38, .03], cm(C.earrings, { gloss: .8 }), { hull: .8, n: 14 });
        if (C.mask) {
            mesh(hd, new THREE.TorusGeometry(R * 1.05, .011, 8, 40), cm('#5a4a9a'), [0, R * .5, -.01], { r: [PI / 2 + .1, 0, 0], hull: .7 });
            const m = mesh(hd, new THREE.SphereGeometry(R * 1.07, 40, 12, PI * .22, PI * .56, PI * .25, PI * .16), cm(C.mask, { gloss: .2, side: THREE.DoubleSide }), [0, 0, .004], { hull: 1 });
            void m;
        }
        if (C.beard)
            this.beard = blob(hd, Array.from({ length: 11 }, (_, i) => {
                const a = lerp(-1.25, 1.25, i / 10);
                return [[sin(a) * R * .93, -R * (.42 + .40 * cos(a)), cos(a) * R * .72], .05 + .02 * cos(a)];
            }), .016, cm(C.beard, { rim: .3 }), [0, 0, 0], { hull: 1 });
        const M = (k, c, d) => MC['cl' + k + c + d] ||= toon('#ffffff', { map: CLOTH[k](c, d), brush: .05, bs: 5, rim: .28 });
        this.torso = new Loft(g, M(C.top || 'hoodie', C.c1, C.c2), { nu: lod ? 18 : 34, nv: nv + 4 });
        const sl = cm(C.sleeve || C.c1, { brush: .05, bs: 5, rim: .28 });
        this.arms = [-1, 1].map(() => new Loft(g, sl, { nu, nv }));
        this.cuffs = [-1, 1].map(() => new Loft(g, cm(C.cuff || C.c2 || C.c1), { nu, nv: 10 }));
        this.legs_ = [-1, 1].map(() => new Loft(g, cm(C.pants || '#3b3f6e', { brush: .06, bs: 6, rim: .25 }), { nu, nv }));
        if (!lod || C.neckline)
            this.neck = new Loft(g, cm(C.skin || '#fdf6f2'), { nu: 16, nv: 8 });
        if (C.skirt)
            this.skirt = new Loft(g, M('skirt', ...C.skirt), { nu: 34, nv: 18 });
        if (C.robeSkirt)
            this.skirt = new Loft(g, M('robe', C.c1, C.c2), { nu: 34, nv: 18 });
        if (C.belt)
            this.belt = new Loft(g, cm(C.belt), { nu: 26, nv: 8 });
        if ((C.top || 'hoodie') === 'hoodie') {
            const s = [];
            for (let i = 0; i < 17; i++) {
                const a = i / 17 * 2 * PI, b = .5 - .5 * cos(a);
                s.push([[sin(a) * (.115 + b * .045), -.012 - b * .015, cos(a) * .085 - b * .055 + .012], .036 + b * .040]);
            }
            s.push([[0, -.10, -.165], .078], [[.05, -.055, -.16], .07], [[-.05, -.055, -.16], .07]);
            this.hood = lod ? blob(g, s, .03, sl, [0, 0, 0], { hull: 1, k: .05 }) : blob(g, s, .014, sl, [0, 0, 0], { hull: 1, k: .045 });
            this.hood.userData.body = true;
        }
        if (C.pearls) {
            this.pearls = group(g);
            for (let i = 0; i < 15; i++) {
                const a = (i / 14 - .5) * 3.6;
                ball(this.pearls, .017, [sin(a) * .095, -.02 - cos(a) * .035, cos(a) * .10], cm('#fffdf5', { gloss: .6 }), { hull: .6, n: 12 });
            }
        }
        this.shoes = [-1, 1].map(s => {
            const q = group(g), c = cm(C.shoe || '#ffffff', { rim: .2 });
            if (C.slipper) {
                blob(q, [...Array.from({ length: 26 }, (_, i) => {
                        const a = i * 2.39996, y = hash(i) * .06;
                        return [[cos(a) * .052 * (.6 + hash(i + 3) * .5), .03 + y * .7, .045 + sin(a) * .085], .030];
                    })], lod ? .02 : .012, cm(C.slipper, { rim: .3 }), [0, 0, 0], { hull: 1, k: .014 });
            }
            else {
                mesh(q, rbox(.112, .036, .235, .017), cm(C.sole || '#ffffff'), [0, .018, .045], { hull: 1 });
                blob(q, [[[0, .058, .125], .050], [[0, .068, .07], .052], [[0, .085, .0], .054], [[0, .075, -.03], .050], [[0, .12, -.012], .046]], lod ? .022 : .012, c, [0, 0, 0], { hull: 1, k: .05 });
                if (!lod)
                    for (let i = 0; i < 3; i++)
                        mesh(q, rbox(.058, .011, .014, .005), cm(C.lace || '#ffffff'), [0, .118 - i * .013, .052 + i * .026], { r: [.45, 0, 0] });
            }
            return q;
        });
        this.hands = [-1, 1].map(s => {
            const q = group(g), k = C.hand || .158;
            q.k = k;
            q.m = mesh(q, handGeo('rest'), cm(C.handC || C.skin || '#fdf6f2', { rim: .2 }), [0, 0, 0], { hull: 1, s: [k * s, k, k] });
            q.m.userData.body = true;
            if (s < 0) {
                q.m.material = q.m.material.clone();
                q.m.material.side = THREE.DoubleSide;
                q.m.material.onBeforeCompile = cm(C.handC || C.skin || '#fdf6f2', { rim: .2 }).onBeforeCompile;
                q.m.material.customProgramCacheKey = () => 'toon1';
            }
            q.name_ = 'rest';
            return q;
        });
        this.last = {};
        PEOPLE.push(this);
        this.top = R; // how high hair or hat stands over the middle of the head
        hd.traverse(m => { if (m.isMesh && m.geometry) { m.geometry.computeBoundingBox(); let y = m.geometry.boundingBox.max.y * m.scale.y + (m === this.hm ? 0 : m.position.y); this.top = Math.max(this.top, Math.min(y, R * 2.2)); } });
        this.seed = C.seed || hash(R * 99 + (C.c1 || '').length) * 20;
    }
    set visible(v) {
        this.g.visible = v;
    }
    get visible() {
        return this.g.visible;
    }
    at(p, yaw = 0, s = 1) {
        if (![...(p.isVector3 ? p.toArray() : p), yaw, s].every(Number.isFinite) || (!p.isVector3 && p.length !== 3)) throw new Error(`${this.C.name || 'someone'}: at([x, y, z], turn) got something that is not a number: at([${p.isVector3 ? p.toArray() : p}], ${yaw})`);
        this.g.visible = true;
        this.g.position.set(...(p.isVector3 ? p.toArray() : p));
        this.g.rotation.set(0, yaw, 0);
        this.g.scale.setScalar(s);
        this.g.updateMatrixWorld(true);
        return this;
    }
    local(w) {
        return this.g.worldToLocal(w.clone());
    }
    world(l) {
        return this.g.localToWorld(l.clone());
    }
    // P: face|[a,b,k], look, blink, talk, round, lean (forward), side, twist, crouch, bob, bend, head [yaw,pitch,roll], hl/hr hand targets (local array, or world Vector3), pl/pr hand pose, dl/dr finger direction, nl/nr palm normal, fl/fr feet [x,y,z,pitch], stretch
    pose(P, t) {
        const C = this.C, S = C.scaleBody || 1, sd = this.seed, br = sin(t * 2.4 + sd), idle = P.still ? 0 : 1;
        const legL = C.legs * S, tor = C.torso * S * (1 + (P.stretch || 0)), pel = V(P.px || 0, legL + .035 - (P.crouch || 0) * legL + (P.bob || 0), P.pz || 0), lf = (P.lean || 0) + br * .008 * idle, ls = (P.side || 0) + sin(t * 1.1 + sd) * .012 * idle, tw = P.twist || 0;
        const up = V(sin(ls), cos(ls) * cos(lf), sin(lf)).normalize(), nb = pel.clone().addScaledVector(up, tor * (1 + br * .008)), right = V(cos(tw) * cos(ls), -sin(ls), -sin(tw)).normalize(), fwd = V().crossVectors(right, up).normalize();
        right.crossVectors(up, fwd);
        const mid = pel.clone().lerp(nb, .5).addScaledVector(fwd, -(P.bend || 0));
        const w = C.w * S ** .75, sq = 1 - (P.stretch || 0) * .5;
        const dress = C.top === 'cardigan' || C.top === 'robe';
        const TR = C.tr || [[0, .150, .122], [.12, .163, .132], [.45, .160, .130], [.78, .158, .112], [.92, .120, .092], [1, .070, .066]];
        this.torso.update([pel, mid, nb], v => {
            const [a, b] = key(TR, v);
            return [a * w * sq * (1 + br * .006), b * w * sq * (1 + br * .012)];
        }, fwd, .25, .3);
        // head
        const h = P.head || [0, 0, 0], HR = C.R, hx = h[0] + sin(t * .9 + sd) * .03 * idle, hp = h[1] + sin(t * 1.3 + sd * 2) * .02 * idle, hr = h[2] + sin(t * .7 + sd) * .018 * idle;
        const hc = nb.clone().addScaledVector(up, HR * .90 + (P.headUp || 0)).add(V(-sin(hr) * .05, 0, .012 + sin(hp) * .05).applyAxisAngle(Y, tw));
        this.head.position.copy(hc);
        this.head.rotation.set(hp + lf * .35, hx + tw * .8, hr + -ls * .3, 'YXZ');
        const hs = P.hs || [1, 1];
        this.head.scale.set(hs[0], hs[1], hs[0]);
        if (this.hat) {
            this.hat.rotation.set(-.12 + (P.hatT || 0), 0, .05);
            this.hat.position.y = P.hatY || 0;
            this.hat.pom.position.x = sin(t * 5 + sd) * .004 + (P.pom || 0);
        }
        if (this.tuft) {
            this.tuft.rotation.set(sin(t * 3.1 + sd) * .035, 0, sin(t * 2.3 + sd) * .05 + (P.pom || 0));
        }
        if (this.glasses) {
            const gu = P.glassUp || 0;
            this.glasses.position.set(0, gu * .235, gu * -.09);
            this.glasses.rotation.x = -gu * .62;
        }
        if (this.neck)
            this.neck.update([nb.clone().addScaledVector(up, -.05), nb.clone().lerp(hc, .3), hc], () => [.056 * S ** .5, .054 * S ** .5], fwd, 0, 0);
        if (this.hood) {
            this.hood.position.copy(nb).addScaledVector(up, -.012);
            this.hood.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd));
            this.hood.scale.setScalar(S ** .5);
        }
        if (this.pearls) {
            this.pearls.position.copy(nb).addScaledVector(up, .0);
            this.pearls.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd));
        }
        if (this.skirt) {
            const wv = P.sway || 0, hem = V(pel.x + wv, legL * (C.hem ?? .28), pel.z - lf * .15);
            this.skirt.update([nb.clone().lerp(pel, C.robeSkirt ? .72 : .82), pel, hem], v => {
                const [a, b] = key([[0, .150, .124], [.35, .175, .150], [1, C.hemW || .235, (C.hemW || .235) * .9]], v);
                return [a * w, b * w];
            }, fwd, .2, .12);
        }
        if (this.belt)
            this.belt.update([pel.clone().lerp(nb, .20), pel.clone().lerp(nb, .33)], () => [.171 * w, .142 * w], fwd, .1, .1);
        // legs
        [-1, 1].forEach((s, i) => {
            const f = (s < 0 ? P.fl : P.fr) || [s * .078 * w, 0, 0, 0], ft = f.isVector3 ? this.local(f) : V(f[0], f[1], f[2]), pt = f[3] || 0, hip = pel.clone().addScaledVector(right, s * .078 * w).addScaledVector(up, .02), an = ft.clone().add(V(0, .085 * S ** .5 + .01, 0)).add(V(0, sin(-pt) * -.0, 0));
            const d = an.clone().sub(hip), L = legL * .965, l = Math.min(d.length(), L * 1.25), b = Math.sqrt(Math.max(0, (L / 2) ** 2 - (l / 2) ** 2)), pole = V(s * .25, 0, 1).applyAxisAngle(Y, (f[4] || 0));
            pole.addScaledVector(d, -pole.dot(d) / d.lengthSq()).normalize();
            const kn = hip.clone().add(an).multiplyScalar(.5).addScaledVector(pole, b + .004);
            const lw = C.lw * S ** .6;
            this.legs_[i].update([hip, hip.clone().lerp(kn, .55), kn, kn.clone().lerp(an, .5), an], v => {
                const a = lerp(lw * 1.08, lw * (C.flare || .86), v);
                return [a, a];
            }, Z, .3, .2);
            const q = this.shoes[i];
            q.position.copy(ft);
            q.rotation.set(pt, (f[4] || 0) + s * .10, 0, 'YXZ');
            q.scale.setScalar(S ** .6);
        });
        // arms
        [-1, 1].forEach((s, i) => {
            let h = s < 0 ? P.hl : P.hr;
            if (!h)
                h = [s * (.232 + .008 * br) * w, nb.y - .062 * S - C.arm * S * .97 + br * .003, .035];
            const tg = h.isVector3 ? this.local(h) : V(...h), sh = nb.clone().addScaledVector(up, -.062 * S).addScaledVector(right, s * C.sw * w * .80), L = C.arm * S, d = tg.clone().sub(sh);
            let l = d.length();
            const mx = L * (1 + (P.reach || .10));
            if (l > mx) {
                tg.copy(sh).addScaledVector(d.multiplyScalar(1 / l), mx);
                d.copy(tg).sub(sh);
                l = mx;
            }
            const b = Math.sqrt(Math.max(0, (L / 2) ** 2 - (l / 2) ** 2)), pole = (s < 0 ? P.el : P.er) ? V(...(s < 0 ? P.el : P.er)) : V(s * .75, -.7, -.45).applyAxisAngle(Y, tw);
            pole.addScaledVector(d, -pole.dot(d) / (d.lengthSq() || 1)).normalize();
            const el = sh.clone().add(tg).multiplyScalar(.5).addScaledVector(pole, b), aw = (C.aw || .052) * S ** .6;
            const wr = tg.clone(), dir = wr.clone().sub(el).normalize();
            this.arms[i].update([sh.clone().addScaledVector(d, -.04), sh.clone().lerp(el, .6), el, el.clone().lerp(wr, .45), wr.clone().addScaledVector(dir, -.012)], v => {
                const a = aw * lerp(1.22, 1.0, clamp(v * 1.6)) * (1 + .10 * sin(clamp((v - .72) / .28) * PI));
                return [a, a];
            }, Z, .3, .3);
            this.cuffs[i].update([wr.clone().addScaledVector(dir, -.036), wr.clone().addScaledVector(dir, .008)], () => [aw * .98, aw * .98], Z, .1, .1);
            const q = this.hands[i], nm = (s < 0 ? P.pl : P.pr) || 'rest';
            if (!CURL[nm]) throw new Error(`there is no hand "${nm}". Hands: ${Object.keys(CURL).join(' ')}`);
            if (q.name_ !== nm) {
                q.name_ = nm;
                q.m.geometry = handGeo(nm);
                q.m.userData.hullMesh.geometry = q.m.geometry;
            }
            const fd = (s < 0 ? P.dl : P.dr), pn = (s < 0 ? P.nl : P.nr);
            const yA = fd ? V(...fd).normalize() : dir.clone(), zA = pn ? V(...pn) : V(-s * .9, 0, .25).applyAxisAngle(Y, tw);
            zA.addScaledVector(yA, -zA.dot(yA));
            if (zA.lengthSq() < 1e-4)
                zA.set(0, 0, 1);
            zA.normalize();
            const xA = V().crossVectors(yA, zA);
            q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA));
            q.position.copy(wr);
            q.scale.setScalar(S ** .5);
        });
        // face
        for (const q of [P.face].flat()) if (typeof q === 'string' && !FACE[q]) throw new Error(`there is no face "${q}". Faces: ${Object.keys(FACE).join(' ')}`);
        const f = Array.isArray(P.face) ? mixFace(...P.face) : typeof P.face === 'object' ? P.face : FACE[P.face || 'calm'];
        let bl = P.blink;
        if (bl === undefined) {
            const per = 2.3 + hash(sd) * 1.6, k = (t + sd) % per;
            bl = k < .10 ? 1 : 0;
        }
        const lk = P.look || [(hash(Math.floor((t + sd) / 1.3) * 3.1) - .5) * .7, (hash(Math.floor((t + sd) / 1.3) * 5.3) - .5) * .4];
        drawFace(this.x, this.N, C, f, { ...P, look: lk, blink: bl });
        this.tex.needsUpdate = true;
        this.g.updateMatrixWorld(true);
        return this;
    }
}
export const walk = (ph, st = .16, lift = .07, w = .078) => {
    const f = (p, s) => {
        const c = cos(p), q = sin(p);
        return [s * w, Math.max(0, q) * lift, c * st, -c * .35 * (q > 0 ? 1 : .3)];
    };
    return { fl: f(ph, -1), fr: f(ph + PI, 1), bob: Math.abs(sin(ph)) * .028 - .012 };
};
// ---------- the cast ----------
// Every person is one list of options. Copy one, change it, and you have somebody new. All options: references/characters.md
// The starter hero. CHANGE IT: your channel needs its own face. One thing people remember = here the plaster on the cheek.
export const HERO = { name: 'HERO', top: 'hoodie', c1: '#4f8dff', c2: '#2f62d0', hair: 'spiky', hairC: '#5a3426', browC: '#3a2018', skin: '#ffdcc2', mark: 'plaster', faceS: 1.22, eyeS: 1.08, eyeX: .30, browT: .060, browW: .165, pants: '#4a4468', shoe: '#ff5a5f', sole: '#ffffff', seed: 3 };
// the same hero, younger: smaller body, almost the same head size, that is what makes a child
export const HERO5 = { ...HERO, name: 'HERO age 5', scaleBody: .62, R: .235, hand: .125, seed: 5 }, HERO8 = { ...HERO, name: 'HERO age 8', scaleBody: .74, R: .25, hand: .135, seed: 6 }, HERO12 = { ...HERO, name: 'HERO age 12', scaleBody: .88, R: .26, hand: .15, seed: 7 };
export const GIRL = { ...HERO8, name: 'GIRL', mark: 'freckles', hair: 'pony', hairC: '#b5452c', browC: '#7a2c1c', c1: '#ffb52e', c2: '#e08f10', pants: '#3f6f8f', shoe: '#ffffff', skin: '#ffe3d0', lash: 1, seed: 23 };
// four children for the background. lod: 1 = simpler and faster, use it for people who are small in the picture
export const KIDS = [['curls', '#3a2440', '#ffd24a', '#e8a020', '#c98a62'], ['pony', '#e8b04a', '#ff7fa6', '#d9557f', '#fdf0e6'], ['bob', '#2b2344', '#e8506a', '#b83350', '#e8b48c'], ['curls', '#7a3f2a', '#8fd46a', '#5fa844', '#8a5a44']].map(([hair, hairC, c1, c2, skin], i) => ({ ...HERO8, name: 'kid ' + (i + 1), mark: null, hair, hairC, browC: null, c1, c2, skin, lod: 1, seed: 20 + i * 3 }));
export const DRIVER = { ...HERO, name: 'DRIVER', mark: null, hair: 'sides', hairC: '#8f8aa8', browC: '#6f6a88', capC: '#3f5fa8', c1: '#4f6fc0', c2: '#3a539a', top: 'tee', beard: '#8f8aa8', skin: '#f2c8a6', lod: 1, seed: 41 };
export const GRANDMA = { name: 'GRANDMA', top: 'cardigan', c1: '#f2b63a', c2: '#d9902a', sleeve: '#f2b63a', cuff: '#d9902a', hair: 'grandma', hairC: '#f4f1ff', glasses: '#e2374a', earrings: '#ff7fa6', pearls: 1, wrinkles: 1, cheeks: .5, browC: '#a79ec4', browT: .05, browW: .13, skirt: ['#2f8f9f', ['#ffd9e2', '#ffc24a', '#ffffff']], pants: '#fbeee6', slipper: '#ff8fb3', legs: .40, torso: .42, w: 1.06, hem: .22, hemW: .235, lw: .052, seed: 11, tr: [[0, .165, .14], [.35, .172, .145], [.7, .166, .134], [.88, .134, .108], [1, .072, .068]] };
export const MOM = { name: 'MOM', top: 'robe', c1: '#ff9fc0', c2: '#ff6f9f', sleeve: '#ff9fc0', cuff: '#ff6f9f', hair: 'bun', hairC: '#7a3f2a', mask: '#b89cff', lash: 1, cheeks: .35, robeSkirt: 1, belt: '#ff6f9f', pants: '#fff0e8', slipper: '#ffffff', legs: .52, torso: .42, hem: .30, hemW: .215, lw: .055, seed: 17 };
