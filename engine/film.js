// The director: shots, camera, talking, held props, titles, stars, shake, and the automatic picture check.
import { THREE, V, W, H, PI, sin, cos, clamp, lerp, ease, back, hash, INK, FONT, canvasTex, mesh, speedLines, run } from './core.js';
import { PEOPLE } from './people.js';
export const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// yaw(from, to): the turn that makes a person standing at `from` look at `to`
export const yaw = (a, b) => { if (a.length !== 3 || b.length !== 3) throw new Error('yaw(from, to) needs two places like [x, y, z]'); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
export const FILM = new URLSearchParams(location.search).get('film') || '';
// Reads films/<name>/timing.json (made by tools/voice.py). A film without a voice gives its length: director(S, { dur: 8 })
export async function director(S, { name = FILM, dur = 6 } = {}) {
    const r = await fetch(`/films/${name}/timing.json`);
    const T = r.ok ? await r.json() : { dur, lines: [], words: [], mouth: [] };
    const D = { T, dur: T.dur, over: [], texts: [], S };
    const line = {};
    for (const [id, who, a, b] of T.lines)
        line[id] = [a, b];
    D.line = line;
    const need = id => { if (!line[id]) throw new Error(`film.js asks for the voice line "${id}", but timing.json only has: ${Object.keys(line).join(', ') || 'no lines (run tools/voice.py first)'}`); return line[id]; };
    // ---------- time from the voice: use these for shot starts, then the shots follow when the voice changes
    D.start = (id, off = 0) => need(id)[0] + off;
    D.end = (id, off = 0) => need(id)[1] + off;
    // the moment a word is spoken: D.word('n2', 'bus')
    D.word = (id, w, off = 0) => { const [a, b] = need(id), k = String(w).toLowerCase(), q = (T.words || []).find(x => x[1] >= a - .05 && x[1] <= b + .05 && x[0].toLowerCase().replace(/[^a-z0-9']/g, '') === k); return (q ? q[1] : (a + b) / 2) + off; };
    // mouth for the person who speaks with this speaker letter: {...D.tk('H', t)}
    D.tk = (who, t) => {
        const m = T.mouth[Math.round(t * 30)];
        return m && m[0] === who ? { talk: m[1], round: m[2] } : { talk: 0 };
    };
    // ---------- camera. a -> b: camera position, la -> lb: the point it looks at, f -> f2: zoom (small number = closer)
    // ap: background blur (0 none, .05 strong), foc: distance that is sharp, sz: size of the area with good shadows (metres), roll: tilt
    D.cam = (k, { a, b = a, la, lb = la, f = 40, f2 = f, e = ease, foc = null, ap = .03, sz = 4, sh = null, hand = 1, roll = 0, mx = 13 }, t) => {
        const q = e(clamp(k)), p = L3(a, b, q), l = L3(la, lb, q), hh = hand * .008;
        const c = S.camera;
        c.position.set(p[0] + sin(t * 1.7) * hh, p[1] + sin(t * 2.3 + 1) * hh, p[2] + sin(t * 1.3 + 2) * hh);
        c.fov = lerp(f, f2, q);
        c.near = .03;
        c.updateProjectionMatrix();
        c.up.set(sin(roll), cos(roll), 0);
        c.lookAt(l[0], l[1], l[2]);
        S.foc = foc ?? Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]);
        S.ap = ap;
        S.mx = mx;
        S.focus(sh ? V(...sh) : V(l[0], 0, l[2]), sz);
    };
    // one knock that fades: call it every frame after D.cam, t0 = moment of the hit (film seconds)
    D.shake = (t, t0, amp = .05, dec = 5, fr = 38) => {
        const a = t - t0;
        if (a < 0 || a > 1.6)
            return;
        const k = amp * Math.exp(-a * dec), c = S.camera;
        c.position.x += sin(a * fr) * k;
        c.position.y += sin(a * fr * 1.27 + 1) * k;
        c.rotation.z += sin(a * fr * .9) * k * .25;
    };
    // shaking the whole time (engines, effort)
    D.rumble = (t, amp) => {
        const c = S.camera, f = Math.floor(t * 30);
        c.position.x += (hash(f) - .5) * amp;
        c.position.y += (hash(f + 99) - .5) * amp;
    };
    // the hit: two frames negative, then black and white, lines run to `at`. u = seconds since the hit
    D.impact = (u, at, { neg = .10, len = .40 } = {}) => {
        S.fin.imp.value = u < 0 || u >= len ? 0 : u < neg ? 2 : 1;
        S.camera.updateMatrixWorld(true);
        const p = at.clone().project(S.camera);
        S.fin.ctr.value.set(p.x * .5 + .5, p.y * .5 + .5);
    };
    D.flash = k => { S.fin.flash.value = clamp(k); };
    D.fade = k => { S.fin.fade.value = clamp(k); };
    // put a prop into a hand. side: -1 left, 1 right. off is in hand sizes [side, along the fingers, out of the palm]
    D.hold = (o, P, side, off = [0, 0, 0], rot = null) => {
        const q = P.hands[side < 0 ? 0 : 1];
        q.updateWorldMatrix(true, false);
        const k = q.k;
        o.position.copy(q.localToWorld(V(off[0] * k, off[1] * k, off[2] * k)));
        if (rot) {
            q.getWorldQuaternion(o.quaternion);
            o.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
        }
        o.visible = true;
    };
    // place a prop: D.put(jar, [x, y, z], [rx, ry, rz])
    D.put = (o, p, r = [0, 0, 0], s = null) => { if (![...(p.isVector3 ? p.toArray() : p), ...r].every(Number.isFinite)) throw new Error(`D.put got something that is not a number: [${p.isVector3 ? p.toArray() : p}], [${r}]`); o.visible = true; o.position.set(...(p.isVector3 ? p.toArray() : p)); o.rotation.set(...r); if (s) o.scale.setScalar(s); return o; };
    // where a point in the world is on the screen (pixels of 1920 x 1080)
    D.scr = v => {
        const q = v.clone().project(S.camera);
        return [(q.x * .5 + .5) * W, (.5 - q.y * .5) * H];
    };
    // ---------- things drawn on top of the picture
    // big text. Keep it low on the left (default) or give x, y. u = seconds since it appears, d = how long it stays
    D.title = (txt, u, d = 1.7, { y = 930, x: X = 90, s = 118, c = '#ffd24a', center = false } = {}) => D.over.push(x => {
        if (u < 0 || u > d)
            return;
        const k = back(clamp(u / .22), 2.2), o = clamp((d - u) / .15);
        x.save();
        x.font = `900 ${s}px ${FONT}`;
        const w = x.measureText(txt).width, z = Math.min(1, (W - 160) / w), L = center ? (W - w * z) / 2 : X;
        D.texts.push({ txt, box: [L, y - s * .8 * z, L + w * z, y + s * .1] });
        x.globalAlpha = o;
        x.translate(center ? W / 2 : X, y);
        x.scale(k * z, k * z);
        x.textAlign = center ? 'center' : 'left';
        x.textBaseline = 'alphabetic';
        x.lineJoin = 'round';
        x.lineWidth = s * .20;
        x.strokeStyle = INK;
        x.strokeText(txt, 0, 0);
        x.fillStyle = c;
        x.fillText(txt, 0, 0);
        x.restore();
    });
    // a twinkle at a point of the world, k runs 0 -> 1
    D.star = (v, k, s = 150, c = '#fff') => { const p = v.clone(); D.over.push(x => {
        if (k <= 0 || k >= 1)
            return;
        const [a, b] = D.scr(p), r = s * sin(k * PI);
        x.save();
        x.translate(a, b);
        x.fillStyle = c;
        x.beginPath();
        for (let i = 0; i < 8; i++) {
            const q = i & 1 ? r * .10 : r, an = i * PI / 4;
            x[i ? 'lineTo' : 'moveTo'](sin(an) * q, cos(an) * q);
        }
        x.closePath();
        x.fill();
        x.restore();
    }); };
    // comic speed lines from the edges. n how many, r0 how far from the middle they start (.4 near, .55 only the edge), c colour, x y centre 0..1
    D.speed = (o = {}) => D.over.push((x, t) => speedLines(x, o.x ?? .5, o.y ?? .5, t, o));
    D.sweat = (v, u, s = 26) => { const p = v.clone(); D.over.push(x => {
        const [a, b] = D.scr(p);
        for (let i = 0; i < 3; i++) {
            const q = (u * 1.5 + i / 3) % 1, z = s * (1 - q * .4);
            x.save();
            x.translate(a + (i - 1) * s * 1.6 + (i - 1) * q * 60, b - sin(q * PI) * 60 + q * 50);
            x.beginPath();
            x.moveTo(0, -z * 1.3);
            x.bezierCurveTo(z * .9, 0, z * .7, z, 0, z);
            x.bezierCurveTo(-z * .7, z, -z * .9, 0, 0, -z * 1.3);
            x.fillStyle = '#9fe4ff';
            x.lineWidth = 5;
            x.strokeStyle = INK;
            x.globalAlpha = 1 - q ** 4;
            x.fill();
            x.stroke();
            x.restore();
        }
    }); };
    // your own drawing on top: D.draw((x, t) => { ... canvas 2D commands, 1920 x 1080 ... })
    D.draw = f => D.over.push(f);
    // ---------- run the film. shots = [[start second, (u, k, t) => {...}], ...]
    // u = seconds since the shot started, k = 0..1 through the shot, t = seconds since the film started
    // people / props in `hide` are switched off before every frame, so a shot only shows what it places itself
    D.play = ({ shots, hide = [], fx = null, before = null }) => {
        const L = shots.map(([s, f]) => ({ s: Math.max(0, Math.round(s * 30) / 30), f }));
        L.forEach((q, i) => { if (i && q.s <= L[i - 1].s) throw new Error(`shot ${i + 1} starts at ${q.s.toFixed(2)} s, but shot ${i} starts at ${L[i - 1].s.toFixed(2)} s. Starts must go up.`); });
        if (L[0].s !== 0) throw new Error('the first shot must start at 0');
        window.SHOTS = L.map((q, i) => ({ start: q.s, end: i + 1 < L.length ? L[i + 1].s : D.dur, src: String(q.f) }));
        window.CHECK = () => check();
        run(S, { dur: D.dur, at(t) {
            let i = 0;
            while (i + 1 < L.length && t >= L[i + 1].s - 1e-4) i++;
            const s = L[i].s, len = (i + 1 < L.length ? L[i + 1].s : D.dur) - s;
            D.over = []; D.texts = []; D.i = i;
            for (const p of PEOPLE) p.visible = false;
            for (const o of hide) o.visible = false;
            if (fx) fx.begin();
            if (before) before(t);
            L[i].f(t - s, clamp((t - s) / len), t, len);
            if (fx) fx.end();
        }, over(x, t) { for (const f of D.over) f(x, t); } });
    };
    // ---------- automatic check of the frame that was just drawn: heads cut by the frame, hands behind the body or over the face, text on faces
    const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const check = () => {
        const E = [], cam = S.camera, th = Math.tan(cam.fov * PI / 360), heads = [];
        for (const p of PEOPLE) {
            if (!shown(p.g)) continue;
            const n = p.C.name || 'someone', c = p.head.getWorldPosition(V()), sc = p.head.getWorldScale(V()).x, d = c.clone().applyMatrix4(cam.matrixWorldInverse).z;
            if (d > -.1) continue;
            const [x, y] = D.scr(c), r = p.C.R * sc / -d / th * H / 2;
            if (x < 0 || x > W || y < 0 || y > H || r < 45) continue;
            heads.push([n, x, y, r]);
            const up = r * p.top / p.C.R;
            if (r < H * .40) for (const [side, cut] of [['left', r - x], ['right', x + r - W], ['top', up - y], ['bottom', y + r - H]])
                if (cut > r * (side === 'top' ? .34 : .22)) E.push(`${n}: head is cut at the ${side} edge`);
            p.hands.forEach((h, i) => {
                const w = h.getWorldPosition(V()), l = p.g.worldToLocal(w.clone()), nm = i ? 'right' : 'left';
                if (l.z < -.12 && Math.abs(l.x) < .24) E.push(`${n}: ${nm} hand is behind the body`);
                const m = h.localToWorld(V(0, .4 * h.k, .05 * h.k)), [hx, hy] = D.scr(m), hd = m.applyMatrix4(cam.matrixWorldInverse).z; // middle of the hand
                if (hd > d && Math.hypot(hx - x, hy - y) < r * .62) E.push(`${n}: ${nm} hand covers the face`);
            });
        }
        for (const { txt, box: [a, b, c, e] } of D.texts) {
            if (a < 0 || c > W) E.push(`text "${txt}" leaves the frame`);
            for (const [n, x, y, r] of heads) { const qx = clamp(x, a, c), qy = clamp(y, b, e); if (Math.hypot(qx - x, qy - y) < r * .75) E.push(`text "${txt}" covers ${n}'s face`); }
        }
        return E;
    };
    return D;
}
// cracks on a floor or wall
export function crackDecal(parent, size = 1.6) {
    const t = canvasTex(1024, 1024, (x) => {
        x.clearRect(0, 0, 1024, 1024);
        x.strokeStyle = '#2a1c46';
        x.lineCap = 'round';
        for (let i = 0; i < 13; i++) {
            let a = i / 13 * 6.283 + hash(i) * .3, px = 512, py = 512;
            const n = 5 + hash(i * 3) * 4 | 0;
            for (let j = 0; j < n; j++) {
                x.lineWidth = 19 * (1 - j / n) + 2;
                x.beginPath();
                x.moveTo(px, py);
                a += (hash(i * 7 + j) - .5) * 1.1;
                const l = 38 + hash(i + j * 5) * 48;
                px += cos(a) * l;
                py += sin(a) * l;
                x.lineTo(px, py);
                x.stroke();
                if (hash(i * 11 + j) > .6) {
                    x.lineWidth *= .6;
                    x.beginPath();
                    x.moveTo(px, py);
                    x.lineTo(px + cos(a + 1) * 60, py + sin(a + 1) * 60);
                    x.stroke();
                }
            }
        }
        x.fillStyle = '#2a1c46';
        x.beginPath();
        for (let i = 0; i < 9; i++)
            x.lineTo(512 + cos(i * .7) * (34 + hash(i) * 26), 512 + sin(i * .7) * (34 + hash(i) * 26));
        x.fill();
    });
    const m = mesh(parent, new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [0, 0, 0], { r: [-PI / 2, 0, 0], cast: false, recv: false });
    return m;
}
