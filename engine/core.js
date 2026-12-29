// What If cartoon engine. Real 3D cartoon: two-tone light with lavender shadows, thick hull outlines on people and props,
// thin ink on the world, soft contact shade, lens blur, bloom, impact frames.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, RoundedBoxGeometry, mergeVertices };
export const W = 1920, H = 1080, FPS = 30, PI = Math.PI, sin = Math.sin, cos = Math.cos;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = k => {
    k = clamp(k);
    return k * k * (3 - 2 * k);
}, out = k => 1 - (1 - clamp(k)) ** 3, inn = k => clamp(k) ** 3, back = (k, s = 1.9) => {
    k = clamp(k) - 1;
    return 1 + (s + 1) * k ** 3 + s * k * k;
}, spring = (t, f = 3, d = 5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * cos(t * f * 2 * PI), wob = (t, f = 3, d = 5) => t <= 0 ? 0 : Math.exp(-d * t) * sin(t * f * 2 * PI);
export const VL = (a, b, k) => a.clone().lerp(b, k), hash = i => {
    const s = sin(i * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
};
export const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const INK = '#1b1236', FONT = '"Arial Black", Arial, Helvetica, sans-serif';
const QS = new URLSearchParams(location.search), SS = +(QS.get('ss') || 1.25), RW = Math.round(W * SS), RH = Math.round(H * SS);
// ---------- toon material ----------
const ramp = (() => {
    const n = 256, d = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        d[i] = 255 * (.0 + .92 * clamp((k - .525) / .035) + .08 * clamp((k - .80) / .05));
    }
    const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
})();
export const G = { sunDir: { value: V(.4, .8, .5).normalize() }, rimC: { value: new THREE.Color('#fff2dc') }, rimK: { value: 1 }, time: { value: 0 } };
const NOISE = `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
export { NOISE };
// brush: painted colour variation, rim: light edge, gloss: hard cartoon highlight, glow: self light
export function toon(color, { map = null, brush = 0, bs = 1, rim = .25, gloss = 0, gs = 40, glow = 0, vc = false, side = THREE.FrontSide, transparent = false, opacity = 1, emap = null, wear = 0, wrap = 0 } = {}) {
    const m = new THREE.MeshToonMaterial({ color, map, gradientMap: ramp, vertexColors: vc, side, transparent, opacity, emissive: glow ? (emap ? '#ffffff' : color) : '#000000', emissiveIntensity: glow, emissiveMap: emap });
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uSun: G.sunDir, uRim: G.rimC, uRK: G.rimK, uP: { value: new THREE.Vector4(brush, bs, rim, gloss) }, uGs: { value: gs }, uWear: { value: wrap } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vWp = (modelMatrix * q).xyz; }');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uSun, uRim; uniform vec4 uP; uniform float uRK, uGs, uWear;\n' + NOISE)
            .replace('#include <gradientmap_pars_fragment>', `uniform sampler2D gradientMap; vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection){ float d = dot(normal, lightDirection); return vec3(texture2D(gradientMap, vec2(clamp(d * .5 + .5 + uWear, 0., 1.), 0.)).r); }`).replace('#include <color_fragment>', `#include <color_fragment>
      if (uP.x > 0.) { vec3 q = vWp * uP.y; float a = n3(q * vec3(1.3, 3.1, 1.3)) * .6 + n3(q * vec3(5., 9., 5.)) * .4; a = smoothstep(.32, .68, a); diffuseColor.rgb *= 1. + (a - .5) * uP.x; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, .98, 1.06), a * uP.x); }`)
            .replace('#include <opaque_fragment>', `{ vec3 N = normalize(normal), Vw = normalize(vViewPosition), L = normalize((viewMatrix * vec4(uSun, 0.)).xyz); float nl = dot(N, L), f = 1. - max(dot(N, Vw), 0.);
        outgoingLight += uRim * uRK * uP.z * smoothstep(.62, .70, f) * smoothstep(-.1, .25, nl);
        if (uP.w > 0.) { float h = pow(max(dot(N, normalize(L + Vw)), 0.), uGs); outgoingLight += vec3(1.) * uP.w * smoothstep(.45, .55, h); } }
      #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'toon1';
    return m;
}
export const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
// ---------- hull outline: constant look on screen, thicker when close ----------
const hullU = { px: { value: 2 / H }, res: { value: 1 } };
const hullMats = {};
export function hullMat(w = 1, color = INK) {
    const k = w + color;
    return hullMats[k] ||= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: w }, c: { value: new THREE.Color(color) }, px: hullU.px }, vertexShader: `uniform float w, px; varying float vD;
  void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
   p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
   vec4 mv = modelViewMatrix * p; n = normalize(mat3(modelViewMatrix) * n); float d = max(-mv.z, .05), one = d * px / projectionMatrix[1][1]; float world = .0115; float k = clamp(world / one, 1.9, 8.5) * w * one; mv.xyz += n * k; mv.z -= k * .4; gl_Position = projectionMatrix * mv; }`, fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }' });
}
export function mesh(parent, geo, mat, p = [0, 0, 0], { hull = 0, r = [0, 0, 0], s = 1, cast = true, recv = true, ink = true } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p);
    m.rotation.set(...r);
    Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
    m.castShadow = cast;
    m.receiveShadow = recv;
    if (!ink)
        m.userData.noInk = true;
    parent.add(m);
    if (hull) {
        const h = new THREE.Mesh(geo, hullMat(hull));
        h.userData.hull = true;
        m.add(h);
        m.userData.hullMesh = h;
    }
    return m;
}
export const group = (parent, p = [0, 0, 0], ry = 0) => {
    const g = new THREE.Group();
    g.position.set(...p);
    g.rotation.y = ry;
    parent && parent.add(g);
    return g;
};
const RB = {};
export const rbox = (w, h, d, r = .02, n = 3) => RB[[w, h, d, r, n]] ||= new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const box = (parent, [w, h, d], p, mat, o = {}) => mesh(parent, rbox(w, h, d, o.b ?? .015), mat, p, o);
export const cyl = (parent, r0, r1, h, p, mat, o = {}) => mesh(parent, new THREE.CylinderGeometry(r1, r0, h, o.n || 28), mat, p, o);
export const ball = (parent, r, p, mat, o = {}) => mesh(parent, new THREE.SphereGeometry(r, o.n || 28, o.n ? Math.round(o.n * .7) : 20), mat, p, o);
export const lathe = (parent, pts, p, mat, o = {}) => mesh(parent, new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), o.n || 32), mat, p, o);
export function tubeGeo(pts, r, n = 24, m = 8) {
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p)), n, r, m);
}
export function canvasTex(w, h, fn, { rep = null, near = false } = {}) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    fn(x, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(...rep);
    }
    t.userData = { c, x };
    return t;
}
// ---------- surface nets: turns a distance function into a smooth mesh ----------
export function sdfMesh(f, [x0, y0, z0], [x1, y1, z1], step) {
    const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, d = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++)
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++)
                d[id(i, j, k)] = f(x0 + i * step, y0 + j * step, z0 + k * step);
    const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
    for (let k = 0; k < nz - 1; k++)
        for (let j = 0; j < ny - 1; j++)
            for (let i = 0; i < nx - 1; i++) {
                let mask = 0;
                const g = [];
                for (let c = 0; c < 8; c++) {
                    const v = d[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))];
                    g.push(v);
                    if (v < 0)
                        mask |= 1 << c;
                }
                if (mask === 0 || mask === 255)
                    continue;
                let n = 0, a = 0, b = 0, e = 0;
                for (let c = 0; c < 8; c++)
                    for (const ax of [1, 2, 4]) {
                        if (c & ax)
                            continue;
                        const u = g[c], w = g[c | ax];
                        if ((u < 0) === (w < 0))
                            continue;
                        const q = u / (u - w);
                        a += (c & 1) + (ax === 1 ? q : 0);
                        b += (c >> 1 & 1) + (ax === 2 ? q : 0);
                        e += (c >> 2 & 1) + (ax === 4 ? q : 0);
                        n++;
                    }
                vi[id(i, j, k)] = P.length / 3;
                P.push(x0 + (i + a / n) * step, y0 + (j + b / n) * step, z0 + (k + e / n) * step);
            }
    const quad = (a, b, c, e, fl) => {
        if (a < 0 || b < 0 || c < 0 || e < 0)
            return;
        fl ? I.push(a, b, c, a, c, e) : I.push(a, c, b, a, e, c);
    };
    for (let k = 1; k < nz - 1; k++)
        for (let j = 1; j < ny - 1; j++)
            for (let i = 1; i < nx - 1; i++) {
                const v = d[id(i, j, k)] < 0;
                if (v !== d[id(i + 1, j, k)] < 0)
                    quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], v);
                if (v !== d[id(i, j + 1, k)] < 0)
                    quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], v);
                if (v !== d[id(i, j, k + 1)] < 0)
                    quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], v);
            }
    const geo = new THREE.BufferGeometry(), N = new Float32Array(P.length), e = step * .6;
    for (let q = 0; q < P.length; q += 3) {
        const [a, b, c] = [P[q], P[q + 1], P[q + 2]], n = V(f(a + e, b, c) - f(a - e, b, c), f(a, b + e, c) - f(a, b - e, c), f(a, b, c + e) - f(a, b, c - e)).normalize();
        N[q] = n.x;
        N[q + 1] = n.y;
        N[q + 2] = n.z;
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setIndex(I);
    return geo;
}
export const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * .25;
};
export const cap = (x, y, z, a, b, r0, r1 = r0) => {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h);
};
export const elli = (x, y, z, c, r) => {
    const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d);
    return (k - 1) * Math.min(...r);
};
export const blob = (parent, spheres, step, mat, p, o = {}) => {
    let lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const [c, r] of spheres)
        for (let i = 0; i < 3; i++) {
            lo[i] = Math.min(lo[i], c[i] - r - step * 2);
            hi[i] = Math.max(hi[i], c[i] + r + step * 2);
        }
    const k = o.k || .05, n = spheres.length, F = new Float64Array(n * 4);
    spheres.forEach(([c, r], i) => F.set([c[0], c[1], c[2], r], i * 4));
    return mesh(parent, sdfMesh((x, y, z) => {
        let d = 9;
        for (let i = 0; i < n; i++) {
            const X = x - F[i * 4], Y = y - F[i * 4 + 1], Z = z - F[i * 4 + 2], r = F[i * 4 + 3], q = X * X + Y * Y + Z * Z, m = d + k + r;
            if (m > 0 ? q > m * m : true)
                continue;
            d = smin(d, Math.sqrt(q) - r, k);
        }
        return d;
    }, lo, hi, step), mat, p, o);
};
// ---------- stage ----------
const VS = 'varying vec2 uv_; void main(){ uv_ = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function stage() {
    const glc = document.createElement('canvas');
    glc.width = W;
    glc.height = H;
    const r = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1);
    r.setSize(W, H, false);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, W / H, .05, 900), hf = { type: THREE.HalfFloatType };
    const A = new THREE.WebGLRenderTarget(RW, RH, { ...hf, samples: 4 }), N = new THREE.WebGLRenderTarget(RW, RH, { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    N.depthTexture = new THREE.DepthTexture(RW, RH, THREE.FloatType);
    const B = new THREE.WebGLRenderTarget(RW, RH, hf), C = new THREE.WebGLRenderTarget(RW, RH, hf), Q1 = new THREE.WebGLRenderTarget(W / 4, H / 4, hf), Q2 = Q1.clone(), O1 = new THREE.WebGLRenderTarget(W / 2, H / 2, hf), O2 = O1.clone(), D1 = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType });
    const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene(), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    qm.frustumCulled = false;
    qs.add(qm);
    const pass = (mat, target) => {
        qm.material = mat;
        r.setRenderTarget(target);
        r.render(qs, cam2);
    };
    const cu = { near: { value: .05 }, far: { value: 900 }, pj: { value: new THREE.Vector2() } };
    const DEP = 'uniform sampler2D tD; uniform float near, far; float lz(vec2 u){ float d = texture2D(tD, u).r; return near * far / (far - d * (far - near)); }';
    const mk = (u, fs) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 uv_;\n' + fs });
    const mAO = mk({ tD: { value: N.depthTexture }, tN: { value: N.texture }, ...cu, rad: { value: .32 } }, DEP + `uniform sampler2D tN; uniform vec2 pj; uniform float rad; vec3 pos(vec2 u){ float z = lz(u); return vec3((u * 2. - 1.) * pj * z, -z); }
    void main(){ vec3 p = pos(uv_), n = normalize(texture2D(tN, uv_).xyz * 2. - 1.); if (-p.z > 120.) { gl_FragColor = vec4(1.); return; } float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, o = 0.; float R = rad; for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., t = a + float(i) * 2.39996; vec2 d = vec2(cos(t), sin(t)) * R * sqrt(k) / pj / -p.z * .5; vec3 v = pos(uv_ + d) - p; float l = length(v); o += max(dot(v / l, n) - .12, 0.) * smoothstep(R * 1.8, R * .4, l); } gl_FragColor = vec4(vec3(1. - o / 14. * 2.1), 1.); }`);
    const mBl = mk({ t: { value: null }, d: { value: new THREE.Vector2() }, tD: { value: N.depthTexture }, ...cu }, DEP + `uniform sampler2D t; uniform vec2 d; void main(){ float z = lz(uv_), w = 0., s = 0.; for (int i = -4; i <= 4; i++) { vec2 u = uv_ + d * float(i); float k = exp(-float(i * i) * .12) * step(abs(lz(u) - z), .05 * z + .05); s += texture2D(t, u).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.); }`);
    const mInk = mk({ t: { value: A.texture }, tN: { value: N.texture }, tO: { value: null }, tD: { value: N.depthTexture }, ...cu, px: { value: new THREE.Vector2(1 / RW, 1 / RH) }, ink: { value: new THREE.Color(INK) }, amt: { value: 1 }, aoC: { value: new THREE.Color('#5a3f86') }, reach: { value: 60 } }, DEP + `uniform sampler2D t, tN, tO; uniform vec2 px; uniform vec3 ink, aoC; uniform float amt, reach; vec4 nn(vec2 u){ return texture2D(tN, u); }
    void main(){ vec3 c = texture2D(t, uv_).rgb; float z = lz(uv_); vec4 n = nn(uv_); float ao = texture2D(tO, uv_).r; float isObj = step(.25, n.a); c *= mix(mix(aoC, vec3(1.), .25), vec3(1.), mix(1., ao, isObj));
      float w = clamp(5.5 / z, .75, 1.9) * ${SS.toFixed(2)}; vec2 a = px * w; float iz = 1. / z, l = 1. / lz(uv_ - vec2(a.x, 0.)), r = 1. / lz(uv_ + vec2(a.x, 0.)), u = 1. / lz(uv_ + vec2(0., a.y)), d = 1. / lz(uv_ - vec2(0., a.y)); float lap = max(abs(l + r - 2. * iz), abs(u + d - 2. * iz)) / max(iz, max(max(l, r), max(u, d)) * .5); float e = smoothstep(.03, .09, lap);
      vec4 n1 = nn(uv_ - vec2(a.x, 0.)), n2 = nn(uv_ + vec2(a.x, 0.)), n3 = nn(uv_ + vec2(0., a.y)), n4 = nn(uv_ - vec2(0., a.y)); vec3 m = n.xyz * 2. - 1.; float dn = 0.; dn = max(dn, 1. - dot(m, n1.xyz * 2. - 1.)); dn = max(dn, 1. - dot(m, n2.xyz * 2. - 1.)); dn = max(dn, 1. - dot(m, n3.xyz * 2. - 1.)); dn = max(dn, 1. - dot(m, n4.xyz * 2. - 1.)); float ma = min(n.a, min(min(n1.a, n2.a), min(n3.a, n4.a)));
      e = max(e, smoothstep(.35, .8, dn) * .75) * step(.75, ma); e *= (1. - smoothstep(reach * .25, reach, z)) * amt; gl_FragColor = vec4(mix(c, ink * .6 + c * .10, e * .88), 1.); }`);
    const mDof = mk({ t: { value: null }, tD: { value: N.depthTexture }, ...cu, foc: { value: 4 }, ap: { value: 0 }, mx: { value: 14 }, asp: { value: new THREE.Vector2(1 / W, 1 / H) } }, DEP + `uniform sampler2D t; uniform float foc, ap, mx; uniform vec2 asp; float coc(float z){ return clamp(ap * abs(z - foc) / z * 100., 0., mx); }
    void main(){ float z0 = lz(uv_), c0 = coc(z0); vec3 s = texture2D(t, uv_).rgb; float w = 1.; if (mx > .5 && ap > 0.) { float a = 0.; for (int i = 1; i < 40; i++) { float r = sqrt(float(i) / 40.) * mx; a += 2.39996; vec2 u = uv_ + vec2(cos(a), sin(a)) * r * asp; float z = lz(u), c = coc(z); if (z > z0) c = min(c, c0 * 1.6); float k = smoothstep(r - 1., r + 1., c); s += texture2D(t, u).rgb * k; w += k; } } gl_FragColor = vec4(s / w, 1.); }`);
    const mBr = mk({ t: { value: null }, th: { value: 1.0 } }, 'uniform sampler2D t; uniform float th; void main(){ vec3 c = texture2D(t, uv_).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .5, l), 1.); }'), mG = mk({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = -9; i <= 9; i++) { float k = exp(-float(i * i) * .028); s += texture2D(t, uv_ + d * float(i)).rgb * k; w += k; } gl_FragColor = vec4(s / w, 1.); }');
    const fin = { t: { value: null }, b: { value: null }, bk: { value: .5 }, ex: { value: 1 }, sat: { value: 1.08 }, con: { value: 1.06 }, vig: { value: .22 }, warm: { value: new THREE.Color(1.03, 1, .96) }, cool: { value: new THREE.Color(.96, .97, 1.06) }, imp: { value: 0 }, ctr: { value: new THREE.Vector2(.5, .5) }, seed: { value: 0 }, flash: { value: 0 }, fade: { value: 0 }, tint: { value: new THREE.Color('#ffffff') }, zb: { value: 0 }, hm: { value: N.texture }, hr: { value: .34 } };
    const mF = mk(fin, `uniform sampler2D t, b, hm; uniform float hr, bk, ex, sat, con, vig, imp, seed, flash, fade, zb; uniform vec3 warm, cool, tint; uniform vec2 ctr; float h1(float n){ return fract(sin(n * 91.7 + seed * 13.1) * 43758.5453); }
    void main(){ vec2 u = uv_; vec3 c = texture2D(t, u).rgb; if (zb > 0.) { vec2 d = (ctr - u) * zb / 12.; vec3 s = c; for (int i = 1; i < 12; i++) s += texture2D(t, u + d * float(i)).rgb; c = s / 12.; } c += texture2D(b, u).rgb * bk; c *= ex * tint; c = clamp(c, 0., 8.); vec3 k = max(c - .8, 0.); c = min(c, .8) + k / (1. + k * 2.6); c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
      float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, sat); c = (c - .5) * con + .5; c *= mix(cool, warm, smoothstep(.2, .75, l)); vec2 q = uv_ - .5; c *= 1. - vig * smoothstep(.25, .85, length(q * vec2(1.05, 1.))); 
      if (imp > .5) { vec2 d = (uv_ - ctr) * vec2(16. / 9., 1.); float a = atan(d.y, d.x) / 6.2832 + .5, r = length(d); float n = 150., s1 = h1(floor(a * n)), w = abs(fract(a * n) - .5); float ln = step(w, .34 * s1) * step(.22 + s1 * .42, r); float v = step(imp > 1.5 ? .42 : .5, l); v = min(v, 1. - ln); if (imp > 1.5) v = 1. - v; float ha = texture2D(hm, uv_).a, hero = imp > 1.5 ? 0. : step(.35, ha) * step(ha, .65) * step(r, hr); c = mix(mix(vec3(.075, .05, .16), vec3(1., .985, .95), v), c, hero); }
      c = mix(c, vec3(1., .985, .95), flash); c *= 1. - fade; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`);
    const mAA = mk({ t: { value: D1.texture }, p: { value: new THREE.Vector2(1 / W, 1 / H) } }, `uniform sampler2D t; uniform vec2 p; float L(vec3 c){ return dot(c, vec3(.3, .59, .11)); } void main(){ vec3 m = texture2D(t, uv_).rgb; float a = L(texture2D(t, uv_ + p * vec2(-.5, -.5)).rgb), b = L(texture2D(t, uv_ + p * vec2(.5, -.5)).rgb), c = L(texture2D(t, uv_ + p * vec2(-.5, .5)).rgb), d = L(texture2D(t, uv_ + p * vec2(.5, .5)).rgb), k = L(m); float lo = min(k, min(min(a, b), min(c, d))), hi = max(k, max(max(a, b), max(c, d))); if (hi - lo < .06) { gl_FragColor = vec4(m, 1.); return; } vec2 g = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a + b + c + d) * .03, .008)), -6., 6.) * p; vec3 q = .5 * (texture2D(t, uv_ - g / 6.).rgb + texture2D(t, uv_ + g / 6.).rgb), s = q * .5 + .25 * (texture2D(t, uv_ - g * .5).rgb + texture2D(t, uv_ + g * .5).rgb); float w = L(s); gl_FragColor = vec4(w < lo || w > hi ? q : s, 1.); }`);
    // lights
    const sun = new THREE.DirectionalLight('#fff1d8', 2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.bias = -.0004;
    sun.shadow.normalBias = .02;
    sun.shadow.radius = 1.6;
    scene.add(sun, sun.target);
    const hemi = new THREE.HemisphereLight('#c9c4ff', '#8f7fb0', 1.6);
    scene.add(hemi);
    const nMat = new THREE.MeshNormalMaterial(), nMatD = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    const nFlat = new THREE.ShaderMaterial({ vertexShader: '#include <common>\nvoid main(){ vec4 q = vec4(position, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * q; }', fragmentShader: 'void main(){ gl_FragColor = vec4(.5, .5, 1., .5); }', side: THREE.DoubleSide }); // alpha .5 = no ink here, but still has depth
    const nHull = {};
    const S = { r, scene, camera, sun, hemi, fin, cu, mInk, mDof, mAO, pass, out: document.getElementById('out'), glc, foc: 4, ap: .03, mx: 13, dir: V(.5, .8, .5), th: 1.0 };
    S.x = S.out.getContext('2d');
    S.light = ({ dir, sun: sc, sunI, sky, gnd, hemiI, rim, rimK = 1, fog, fogD = 0, bg }) => {
        S.dir.set(...dir).normalize();
        G.sunDir.value.copy(S.dir);
        sun.color.set(sc);
        sun.intensity = sunI;
        hemi.color.set(sky);
        hemi.groundColor.set(gnd);
        hemi.intensity = hemiI;
        G.rimC.value.set(rim || sc);
        G.rimK.value = rimK;
        if (fog) {
            scene.fog = scene.fog || new THREE.FogExp2(fog, fogD);
            scene.fog.color.set(fog);
            scene.fog.density = fogD;
        }
        else
            scene.fog = scene.fog ? Object.assign(scene.fog, { density: 0 }) : null;
        if (bg)
            scene.background = new THREE.Color(bg);
    };
    S.focus = (v, size = 6) => {
        sun.target.position.copy(v);
        sun.position.copy(v).addScaledVector(S.dir, 40);
        sun.target.updateMatrixWorld();
        const c = sun.shadow.camera;
        if (c.right !== size) {
            c.left = c.bottom = -size;
            c.right = c.top = size;
            c.near = 1;
            c.far = 90;
            c.updateProjectionMatrix();
        }
    };
    S.render = () => {
        camera.updateMatrixWorld(true);
        cu.near.value = camera.near;
        cu.far.value = camera.far;
        const th = Math.tan(camera.fov * PI / 360);
        cu.pj.value.set(th * camera.aspect, th);
        hullU.px.value = 2 / H;
        r.setRenderTarget(A);
        r.setClearColor(0x000000, 1);
        r.clear();
        r.render(scene, camera);
        const un = [];
        scene.traverseVisible(o => {
            if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine)
                return;
            const u = o.userData;
            if (o.isSprite || o.isPoints || o.isLine || u.fx || (o.material.transparent && !u.solid)) {
                un.push([o, null]);
                return;
            }
            un.push([o, o.material]);
            o.material = u.hull ? (() => {
                const w = o.material.uniforms.w.value;
                return nHull[w] ||= Object.assign(o.material.clone(), { fragmentShader: 'void main(){ gl_FragColor = vec4(.5, .5, 1., .5); }' });
            })() : u.noInk || u.body ? nFlat : o.material.side === THREE.DoubleSide ? nMatD : nMat;
        });
        for (const [o, m] of un)
            if (!m)
                o.visible = false;
        for (const k in nHull)
            nHull[k].uniforms.px = hullU.px;
        const bg = scene.background, fg = scene.fog, su = r.shadowMap.autoUpdate;
        scene.background = null;
        r.shadowMap.autoUpdate = false;
        r.setRenderTarget(N);
        r.setClearColor(0x8080ff, 0);
        r.clear();
        r.render(scene, camera);
        scene.background = bg;
        r.shadowMap.autoUpdate = su;
        for (const [o, m] of un)
            m ? o.material = m : o.visible = true;
        pass(mAO, O1);
        mBl.uniforms.t.value = O1.texture;
        mBl.uniforms.d.value.set(2 / W, 0);
        pass(mBl, O2);
        mBl.uniforms.t.value = O2.texture;
        mBl.uniforms.d.value.set(0, 2 / H);
        pass(mBl, O1);
        mInk.uniforms.tO.value = O1.texture;
        pass(mInk, B);
        mDof.uniforms.t.value = B.texture;
        mDof.uniforms.foc.value = S.foc;
        mDof.uniforms.ap.value = S.ap;
        mDof.uniforms.mx.value = S.mx;
        pass(mDof, C);
        mBr.uniforms.t.value = C.texture;
        mBr.uniforms.th.value = S.th;
        pass(mBr, Q1);
        for (const k of [1, 2.6]) {
            mG.uniforms.t.value = Q1.texture;
            mG.uniforms.d.value.set(k * 4 / W, 0);
            pass(mG, Q2);
            mG.uniforms.t.value = Q2.texture;
            mG.uniforms.d.value.set(0, k * 4 / H);
            pass(mG, Q1);
        }
        fin.t.value = C.texture;
        fin.b.value = Q1.texture;
        pass(mF, D1);
        pass(mAA, null);
    };
    return S;
}
// ---------- 2D overlays ----------
export function speedLines(x, cx, cy, t, { n = 90, r0 = .42, c = 'rgba(255,255,255,.85)', w = 1, seed = 1 } = {}) {
    const f = Math.floor(t * 15) + seed;
    x.save();
    x.translate(cx * W, cy * H);
    x.fillStyle = c;
    for (let i = 0; i < n; i++) {
        const a = (i + hash(i + f * 3.1)) / n * 2 * PI, r = W * (r0 + hash(i * 2.3 + f) * .28), d = (.0012 + hash(i * 5.7 + f) * .0052) * w;
        x.beginPath();
        x.moveTo(cos(a) * r, sin(a) * r);
        x.lineTo(cos(a - d) * W * 1.3, sin(a - d) * W * 1.3);
        x.lineTo(cos(a + d) * W * 1.3, sin(a + d) * W * 1.3);
        x.fill();
    }
    x.restore();
}
export function run(S, film) {
    window.DUR = film.dur;
    window.frameJPEG = f => {
        const a = performance.now(), t = f / FPS;
        G.time.value = t;
        S.fin.imp.value = 0;
        S.fin.flash.value = 0;
        S.fin.fade.value = 0;
        S.fin.zb.value = 0;
        S.fin.seed.value = Math.floor(t * 15);
        film.at(t);
        S.render();
        S.x.globalAlpha = 1;
        S.x.drawImage(S.glc, 0, 0);
        if (film.over)
            film.over(S.x, t);
        return [S.out.toDataURL('image/jpeg', .95), performance.now() - a];
    };
    window.READY = true;
}
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function bake(g, parent = g.parent) {
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), by = new Map(), kill = [];
    g.traverse(m => {
        if (!m.isMesh || m.userData.keep || m.userData.hull || m.isInstancedMesh)
            return;
        let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const k of Object.keys(q.attributes))
            if (!['position', 'normal', 'uv'].includes(k))
                q.deleteAttribute(k);
        if (!q.attributes.uv)
            q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
        const mx = inv.clone().multiply(m.matrixWorld);
        q.applyMatrix4(mx);
        if (mx.determinant() < 0) {
            const p = q.attributes;
            for (const k in p) {
                const a = p[k].array, n = p[k].itemSize;
                for (let i = 0; i < a.length; i += 3 * n)
                    for (let j = 0; j < n; j++) {
                        const t = a[i + n + j];
                        a[i + n + j] = a[i + 2 * n + j];
                        a[i + 2 * n + j] = t;
                    }
            }
        }
        q.morphAttributes = {};
        const id = m.material.uuid + (m.userData.hullMesh ? m.userData.hullMesh.material.uuid : '') + (m.userData.noInk ? 'n' : '') + m.castShadow;
        if (!by.has(id))
            by.set(id, { m, L: [] });
        by.get(id).L.push(q);
        kill.push(m);
    });
    for (const m of kill) {
        m.parent.remove(m);
    }
    for (const { m, L } of by.values()) {
        const n = new THREE.Mesh(mergeGeometries(L), m.material);
        n.castShadow = m.castShadow;
        n.receiveShadow = m.receiveShadow;
        Object.assign(n.userData, { noInk: m.userData.noInk });
        g.add(n);
        if (m.userData.hullMesh) {
            const h = new THREE.Mesh(n.geometry, m.userData.hullMesh.material);
            h.userData.hull = true;
            n.add(h);
        }
    }
    return g;
}
