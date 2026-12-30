/* Food Empire: every shape in the game. Smooth, bevelled high-poly models merged per object, drawn with one
   layered material: base colour + grain/weave/brushed detail + bump + roughness + metal + clear varnish. */
const Models = (() => {
  const T = THREE, PI = Math.PI, col = new T.Color();

  /* ---------- detail layers (generated, tileable) ---------- */
  const N = 256, LAYERS = 12;
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const noise = (u, v, fx, fy, s) => { const x = u * fx, y = v * fy, x0 = Math.floor(x), y0 = Math.floor(y), a = x - x0, b = y - y0, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (i, j) => hash(((x0 + i) % fx + fx) % fx, ((y0 + j) % fy + fy) % fy, s); return (h(0, 0) * (1 - p) + h(1, 0) * p) * (1 - q) + (h(0, 1) * (1 - p) + h(1, 1) * p) * q; };
  const fbm = (u, v, fx, fy, s, o = 4) => { let t = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { t += a * noise(u, v, fx << i, fy << i, s + i); n += a; a *= .5; } return t / n; };
  /* each returns [brightness, roughness, height], .5 = neutral */
  const LAY = [
    (u, v) => { const n = fbm(u, v, 24, 24, 1, 2); return [.5 + (fbm(u, v, 3, 3, 7) - .5) * .05, .5 + (n - .5) * .25, .5 + (n - .5) * .06]; },                                      // 0 satin paint
    (u, v) => { const w = fbm(u, v, 2, 5, 11) * 5, g = Math.abs(Math.sin((v * 7 + w * .55) * PI)), f = fbm(u, v, 5, 120, 13, 2), d = Math.pow(1 - g, 5); return [.53 - d * .17 + (f - .5) * .16, .45 + d * .3 + (f - .5) * .3, .5 - d * .24 + (f - .5) * .3]; }, // 1 wood grain
    (u, v) => { const f = fbm(u, v, 3, 170, 17, 2); return [.5 + (f - .5) * .12, .5 + (f - .5) * .7, .5 + (f - .5) * .1]; },                                                     // 2 brushed metal
    (u, v) => { const f = fbm(u, v, 14, 14, 23), g = fbm(u, v, 3, 3, 29); return [.5 + (g - .5) * .1 + (f - .5) * .08, .55, f]; },                                                // 3 plaster, stone
    (u, v) => { const a = Math.sin(u * PI * 48), b = Math.sin(v * PI * 48), w = ((Math.floor(u * 48) + Math.floor(v * 48)) % 2 ? Math.abs(a) : Math.abs(b)); return [.44 + w * .1, .55, w * .8]; },   // 4 woven cloth
    (u, v) => { const f = fbm(u, v, 18, 18, 31), g = fbm(u, v, 5, 5, 37); return [.5 + (f - .5) * .42 + (g - .5) * .2, .5, f]; },                                                 // 5 leaves, grass
    (u, v) => { const f = fbm(u, v, 26, 26, 41), g = fbm(u, v, 6, 6, 43); return [.5 + (f - .5) * .4, .6, f * .6 + g * .4]; },                                                     // 6 soil
    (u, v) => { const f = fbm(u, v, 12, 12, 47), g = fbm(u, v, 40, 40, 53, 2); return [.5 + (f - .5) * .18, .5 + (f - .5) * .5, f * .6 + g * .4]; },                                 // 7 food
    (u, v) => { const r = Math.floor(v * 8), x = (u * 4 + (r % 2) * .5) % 1, y = v * 8 - r, m = Math.min(Math.min(x, 1 - x) * 2, Math.min(y, 1 - y)) , k = Math.min(1, m / .1), t = hash(Math.floor(u * 4 + (r % 2) * .5) % 4, r, 59); return [k < .7 ? .62 : .42 + t * .16, .5, k * .8 + fbm(u, v, 30, 30, 61, 2) * .2]; },  // 8 brick
    (u, v) => { const f = fbm(u, v, 70, 6, 67, 3); return [.5 + (f - .5) * .5, .5 + (f - .5) * .4, f]; },                                                                          // 9 hair, straw
    (u, v) => { const g = fbm(u, v, 4, 4, 71), h = Math.abs(fbm(u, v, 5, 5, 73) - .5); return [.51 + (g - .5) * .08 - (h < .02 ? .05 : 0), .5, .5]; },                                // 10 marble, glaze
    (u, v) => { const x = Math.abs((u * 12) % 1 - .5), y = Math.abs((v * 12) % 1 - .5), m = Math.max(x, y); return [m > .4 ? .56 : .46, .5, m > .4 ? .9 : .2]; },                    // 11 rubber tread
  ];
  function detail() { const d = new Uint8Array(N * N * 4 * LAYERS); let p = 0; for (let l = 0; l < LAYERS; l++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = LAY[l](x / N, y / N); d[p++] = Math.max(0, Math.min(255, c[0] * 255)); d[p++] = Math.max(0, Math.min(255, c[1] * 255)); d[p++] = Math.max(0, Math.min(255, c[2] * 255)); d[p++] = 255; }
    const t = new T.DataArrayTexture(d, N, N, LAYERS); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

  /* ---------- the layered material ---------- */
  const uni = { uLay: { value: detail() } };
  const mat = new T.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .75 });
  mat.onBeforeCompile = s => {
    s.uniforms.uLay = uni.uLay;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; attribute vec2 aU; varying vec4 vM; varying vec2 vU;').replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = pow(vColor.rgb, vec3(2.2)); vM = aM; vU = aU;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uLay; varying vec4 vM; varying vec2 vU; vec4 dLay;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n dLay = texture(uLay, vec3(vU, floor(vM.w * 15. + .5))); diffuseColor.rgb *= dLay.r * 2.;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vM.x + (dLay.g - .5) * .5, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;')
      .replace('#include <normal_fragment_maps>', `{ float h = dLay.b * .022; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 gr = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(dt) * normal - gr); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat = clamp(vM.z * 2. - 1., 0., 1.);\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * clamp(1. - vM.z * 2., 0., 1.) * 2.2;');
  };
  /* surface: roughness, metal, varnish (negative = glows), layer, pattern size in metres */
  const SURF = { paint: [.42, 0, .35, 0, 1], gloss: [.2, 0, 1, 10, 1.2], wood: [.55, 0, .22, 1, 1.5], floor: [.42, 0, .45, 1, 2.2], tile: [.16, 0, .9, 10, 3], metal: [.3, 1, 0, 2, .8], gold: [.24, 1, .3, 2, .8], plaster: [.88, 0, 0, 3, 1.6], stone: [.8, 0, 0, 3, 1.2], cloth: [.9, 0, 0, 4, .42], skin: [.52, 0, .12, 0, .5], hair: [.48, 0, .25, 9, .6], leaf: [.75, 0, .05, 5, .9], grass: [.95, 0, 0, 5, 2.4], soil: [1, 0, 0, 6, 1.1], food: [.42, 0, .5, 7, .5], wet: [.16, 0, 1, 7, .6], bake: [.62, 0, .12, 7, .35], brick: [.85, 0, 0, 8, 1.7], glass: [.05, .25, 1, 10, 2], glow: [.5, 0, -1, 0, 1], rubber: [.8, 0, 0, 11, .5], straw: [.85, 0, 0, 9, .5] };
  const AUTO = {}; const auto = (m, ...c) => c.forEach(x => AUTO[x] = m);
  auto('metal', 0xcfd8de, 0x9aa4ab, 0xdfe7ec, 0x3b3b45, 0x2a2224, 0x7a848b, 0x3b4a4a, 0xb8794a, 0x7d8a90, 0x55636a); auto('gold', 0xffc53d, 0xf0a51f, 0xf2b632); auto('wood', 0x7b4a2d, 0x9a6236, 0xc58a55, 0xa87043, 0x7a4a2d, 0xb98050, 0xe6bd84, 0xf5d9a6, 0x6b3a24, 0x5b4636, 0xa8612c, 0x3a2a26, 0x4b332a, 0xb98a5e);
  auto('leaf', 0x5aa84a, 0x4fae52, 0x7dbb3c, 0xa8d65c); auto('soil', 0x8a5a35, 0x734627); auto('straw', 0xe8bd4f, 0xd9b36c, 0xf0cd7a); auto('glass', 0xbfe9ff, 0x8ff0c0); auto('glow', 0xff8a2f, 0xffd23f, 0xff6a2f, 0xfff0b0);

  /* ---------- solids with real bevels ---------- */
  const pc = new Map(), memo = (k, f) => { let g = pc.get(k); if (!g) pc.set(k, g = f()); return g; };
  function rbox(w, h, d, r, s) { // rounded box; texture runs along the longest side
    return memo(`b${w}|${h}|${d}|${r}|${s}`, () => {
      const P = [], Nn = [], U = [], I = [], H = [w / 2, h / 2, d / 2], L = w >= h && w >= d ? 0 : d >= h ? 2 : 1, side = x => { const o = []; for (let i = s; i >= 0; i--) o.push([-(x - r), -Math.tan(PI / 4 * i / s)]); for (let i = 0; i <= s; i++) o.push([x - r, Math.tan(PI / 4 * i / s)]); return o; };
      for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, A = side(H[a]), B = side(H[b]), base = P.length / 3; for (const [ia, oa] of A) for (const [ib, ob] of B) { const l = Math.hypot(oa, ob, 1), n = [0, 0, 0], p = [0, 0, 0]; n[a] = oa / l; n[b] = ob / l; n[ax] = sg / l; p[a] = ia + n[a] * r; p[b] = ib + n[b] * r; p[ax] = sg * (H[ax] - r) + n[ax] * r; P.push(...p); Nn.push(...n); const [ua, ub] = b === L ? [b, a] : [a, b]; U.push(p[ua], p[ub]); }
        const m = B.length; for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < m - 1; j++) { const q = base + i * m + j; sg > 0 ? I.push(q, q + m, q + m + 1, q, q + m + 1, q + 1) : I.push(q, q + m + 1, q + m, q, q + 1, q + m + 1); } }
      return { P, N: Nn, U, I };
    });
  }
  function turned(a, b, h, n) { // cylinder or cone with rounded rims
    return memo(`c${a}|${b}|${h}|${n}`, () => {
      const r = Math.min(.045, h * .22, Math.max(a, b) * .22), pr = [], sl = Math.atan2(b - a, h), cs = Math.cos(sl), sn = Math.sin(sl); pr.push([0, h / 2, 0, 1]);
      const rim = (R, y, top) => { const q = Math.min(r, R * .5), k = q > .012 ? 3 : 1; if (R < .004) { pr.push([0, y, cs, sn]); return; } for (let i = 0; i <= k; i++) { const t = (top ? i : k - i) / k * PI / 2; pr.push([R - q + Math.sin(t) * q, y + (top ? -1 : 1) * (q - Math.cos(t) * q), Math.sin(t), (top ? 1 : -1) * Math.cos(t)]); } };
      rim(a, h / 2, true); const i0 = pr.length - 1; rim(b, -h / 2, false); for (const k of [i0, i0 + 1]) { pr[k][2] = cs; pr[k][3] = sn; } pr.push([0, -h / 2, 0, -1]);
      const P = [], Nn = [], U = [], I = [], m = pr.length, R = Math.max(a, b); for (let j = 0; j <= n; j++) { const t = j / n * PI * 2, x = Math.sin(t), z = Math.cos(t); let l = 0; pr.forEach((p, k) => { if (k) l += Math.hypot(p[0] - pr[k - 1][0], p[1] - pr[k - 1][1]); P.push(p[0] * x, p[1], p[0] * z); Nn.push(p[2] * x, p[3], p[2] * z); U.push(j / n * Math.max(.3, Math.round(R * PI * 2 / .5) * .5), l); }); }
      for (let j = 0; j < n; j++) for (let k = 0; k < m - 1; k++) { const q = j * m + k; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } return { P, N: Nn, U, I };
    });
  }
  function globe(r, w, h) { return memo(`s${r}|${w}|${h}`, () => { const P = [], Nn = [], U = [], I = []; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const t = j / h * PI, p = i / w * PI * 2, n = [Math.sin(t) * Math.sin(p), Math.cos(t), Math.sin(t) * Math.cos(p)]; P.push(n[0] * r, n[1] * r, n[2] * r); Nn.push(...n); U.push(i / w * r * 6, j / h * r * 3); } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * (w + 1) + i; I.push(q, q + w + 1, q + 1, q + 1, q + w + 1, q + w + 2); } return { P, N: Nn, U, I }; }); }
  const wrapGeo = g => { const n = g.attributes.position.count, I = g.index ? [...g.index.array] : Array.from({ length: n }, (_, i) => i), U = [...g.attributes.uv.array]; return { P: [...g.attributes.position.array], N: [...g.attributes.normal.array], U, I }; };

  class Kit {
    constructor(def = 'paint', lod = 1) { this.k = []; this.nv = 0; this.ni = 0; this.def = def; this.lod = lod; this.sf = null; this.ox = 0; this.oz = 0; this.rnd = 1; }
    m(s) { this.sf = s; return this; }                 // use this surface from here on; m() goes back to automatic
    off(x, z) { this.ox = x; this.oz = z; return this; }
    put(g, c, x, y, z, rx, ry, rz, sx, sy, sz, ao) {
      const m = new T.Matrix4().compose(new T.Vector3(x + this.ox, y, z + this.oz), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)), nm = new T.Matrix3().getNormalMatrix(m), e = m.elements, f = nm.elements;
      const S = SURF[this.sf || AUTO[c] || this.def], n = g.P.length / 3, P = new Float32Array(n * 3), Q = new Int16Array(n * 4), U = new Float32Array(n * 2), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4); this.rnd = (this.rnd * 16807) % 2147483647; const q = this.rnd / 2147483647, u0 = q * 7, v0 = q * 13, vary = S === SURF.wood || S === SURF.floor ? .93 + q * .14 : 1, A = [c >> 16 & 255, c >> 8 & 255, c & 255], B = [S[0] * 255, S[1] * 255, (S[2] * .5 + .5) * 255, S[3] * 17];
      let lo = 1e9, hi = -1e9; if (ao) for (let i = 1; i < g.P.length; i += 3) { if (g.P[i] < lo) lo = g.P[i]; if (g.P[i] > hi) hi = g.P[i]; }
      for (let i = 0; i < n; i++) { const a = g.P[i * 3], b = g.P[i * 3 + 1], d = g.P[i * 3 + 2], h = g.N[i * 3], j = g.N[i * 3 + 1], k = g.N[i * 3 + 2]; P[i * 3] = e[0] * a + e[4] * b + e[8] * d + e[12]; P[i * 3 + 1] = e[1] * a + e[5] * b + e[9] * d + e[13]; P[i * 3 + 2] = e[2] * a + e[6] * b + e[10] * d + e[14];
        let X = f[0] * h + f[3] * j + f[6] * k, Y = f[1] * h + f[4] * j + f[7] * k, Z = f[2] * h + f[5] * j + f[8] * k; const l = 32767 / (Math.hypot(X, Y, Z) || 1); Q[i * 4] = X * l; Q[i * 4 + 1] = Y * l; Q[i * 4 + 2] = Z * l; U[i * 2] = g.U[i * 2] / S[4] + u0; U[i * 2 + 1] = g.U[i * 2 + 1] / S[4] + v0;
        const sh = vary * (ao && hi > lo ? .8 + .2 * Math.min(1, (b - lo) / (hi - lo) * 1.8) : 1); for (let t = 0; t < 3; t++) { C[i * 4 + t] = Math.min(255, A[t] * sh); } C[i * 4 + 3] = 255; for (let t = 0; t < 4; t++) M[i * 4 + t] = Math.min(255, B[t]); }
      this.k.push([P, Q, U, C, M, g.I, this.nv]); this.nv += n; this.ni += g.I.length; return this;
    }
    add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return this.put(wrapGeo(g), c, x, y, z, rx, ry, rz, sx, sy, sz); }
    box(w, h, d, c, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { const m = Math.min(w, h, d), r = Math.min(.05, m * .24); return this.put(rbox(w, h, d, r, m < .09 || this.lod < 1 ? 1 : m > .5 ? 3 : 2), c, x, y + h / 2, z, rx, ry, rz, 1, 1, 1, h > .3); }
    cyl(a, b, h, c, x = 0, y = 0, z = 0, s = 10, rx = 0, rz = 0) { const R = Math.max(a, b); return this.put(turned(a, b, h, Math.round((R < .05 ? 10 : R < .12 ? 16 : R < .4 ? 28 : 44) * (this.lod < 1 ? .7 : 1))), c, x, y + h / 2, z, rx, 0, rz, 1, 1, 1, h > .4); }
    ball(r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const n = (r < .05 ? 10 : r < .12 ? 16 : 26) * (this.lod < 1 ? .75 : 1) | 0; return this.put(globe(r, n, Math.max(6, n * .65 | 0)), c, x, y, z, 0, 0, 0, sx, sy, sz); }
    ring(r, t, c, x = 0, y = 0, z = 0, rx = PI / 2, arc = PI * 2, rz = 0) { return this.add(new T.TorusGeometry(r, t, 10, 32, arc), c, x, y, z, rx, 0, rz); }
    tube(pts, r, c, closed = false) { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'catmullrom', .1); return this.add(new T.TubeGeometry(cv, Math.max(8, pts.length * 3), r, 8, closed), c); }
    geo() { const P = new Float32Array(this.nv * 3), Q = new Int16Array(this.nv * 4), U = new Float32Array(this.nv * 2), C = new Uint8Array(this.nv * 4), M = new Uint8Array(this.nv * 4), I = this.nv > 65535 ? new Uint32Array(this.ni) : new Uint16Array(this.ni); let o = 0; for (const [p, q, u, c, m, ix, b] of this.k) { P.set(p, b * 3); Q.set(q, b * 4); U.set(u, b * 2); C.set(c, b * 4); M.set(m, b * 4); for (let i = 0; i < ix.length; i++) I[o++] = ix[i] + b; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 4, true)); g.setAttribute('aU', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 4, true)); g.setAttribute('aM', new T.BufferAttribute(M, 4, true)); g.setIndex(new T.BufferAttribute(I, 1)); this.k = []; return g; }
    mesh(cast = true, recv = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
  }
  const K = (d, l) => new Kit(d, l);

  /* ---------- products ---------- */
  const TINT = { salmon: 0xff8a5c, tuna: 0xd93a4b, shrimp: 0xffb08a, orange: 0xff9a2e, lemonade: 0xffe45c, berry: 0xd8325f, tropical: 0xff6f4a, blue: 0x2fb4ec };
  const rice = (k, x = 0, z = 0) => { k.m('bake').box(.17, .09, .3, 0xfffaf0, x, 0, z); for (let i = 0; i < 9; i++) k.ball(.02, 0xffffff, x + (i % 2 ? .08 : -.08), .025 + (i * 3 % 4) * .016, z - .12 + i * .03, 1, .8, 1.7); return k.m(); };
  const nigiri = (k, c, x = 0, z = 0) => { rice(k, x, z); k.m('wet').box(.185, .055, .35, c, x, .087, z); const l = new T.Color(c).lerp(new T.Color(0xffffff), .5).getHex(); for (let i = -2; i < 3; i++) k.box(.16, .008, .018, l, x, .14, z + i * .062, .5); k.m(); };
  const plate = (k, c = 0xf7f2ea, r = .27) => k.m('gloss').cyl(r, r * .75, .045, c, 0, 0, 0).ring(r - .012, .014, 0xf2b632, 0, .045, 0).m();
  function product(k, r) {
    switch (r) {
      case 'salmon': plate(k, 0x3a4a66); nigiri(k, TINT.salmon, -.1); nigiri(k, TINT.salmon, .1); break;
      case 'tuna': plate(k, 0x3a4a66); nigiri(k, TINT.tuna, -.1); nigiri(k, TINT.tuna, .1); break;
      case 'shrimp': plate(k, 0x3a4a66); nigiri(k, TINT.shrimp, -.1); nigiri(k, TINT.shrimp, .1); k.box(.18, .055, .05, 0xf0603a, -.1, .09, .05).box(.18, .055, .05, 0xf0603a, .1, .09, .05).box(.08, .03, .1, 0xf0603a, -.1, .11, -.2).box(.08, .03, .1, 0xf0603a, .1, .11, -.2); break;
      case 'onigiri': { const s = new T.Shape(); s.moveTo(-.13, 0); s.lineTo(.13, 0); s.quadraticCurveTo(.25, 0, .19, .11); s.lineTo(.07, .3); s.quadraticCurveTo(0, .4, -.07, .3); s.lineTo(-.19, .11); s.quadraticCurveTo(-.25, 0, -.13, 0); k.m('bake').add(new T.ExtrudeGeometry(s, { depth: .1, bevelSize: .03, bevelThickness: .035, bevelSegments: 4, curveSegments: 10 }), 0xfffaf0, 0, .03, -.05); for (let i = 0; i < 12; i++) k.ball(.018, 0xffffff, Math.sin(i * 2.1) * .11, .19 + (i % 4) * .035, .09, 1.5, .8, .7); k.m('leaf').box(.17, .19, .19, 0x1f3b2e, 0, -.005, 0).m(); } break;
      case 'mixed': plate(k, 0x7a2330, .33); nigiri(k, TINT.salmon, -.17); nigiri(k, TINT.tuna, 0); k.cyl(.08, .08, .12, 0x1f3b2e, .17, .05, .09).cyl(.055, .055, .13, 0xffd36b, .17, .05, .09).cyl(.08, .08, .12, 0x1f3b2e, .17, .05, -.1).cyl(.055, .055, .13, 0xff8a5c, .17, .05, -.1); break;
      case 'lobster': plate(k, 0xf7f2ea, .33); k.ball(.13, 0xd92f24, 0, .13, 0, 1, .7, 1.5).box(.16, .05, .12, 0xef5238, 0, .07, -.22).ball(.07, 0xef5238, -.17, .12, .19, 1, .7, 1.4).ball(.07, 0xef5238, .17, .12, .19, 1, .7, 1.4).box(.04, .04, .16, 0xd92f24, -.12, .1, .1, .5).box(.04, .04, .16, 0xd92f24, .12, .1, .1, -.5); break;
      case 'imperial': k.box(.62, .06, .42, 0x1d1a22, 0, 0, 0).box(.66, .03, .46, 0xf2b632, 0, -.01, 0); nigiri(k, TINT.salmon, -.2); nigiri(k, TINT.tuna, 0); nigiri(k, 0xffc53d, .2); k.ball(.05, 0xff7a2f, -.2, .19, 0).ball(.05, 0xffd23f, 0, .19, 0).ball(.05, 0xff7a2f, .2, .19, 0); break;
      default: { // drinks: a real glass each
        const c = TINT[r], tall = r === 'orange' || r === 'lemonade'; if (tall) k.m('wet').cyl(.122, .1, .27, c, 0, .02, 0).m('glass').cyl(.104, .1, .035, 0xe9f7fb, 0, 0, 0).cyl(.128, .122, .06, 0xe9f7fb, 0, .285, 0).m('wet').cyl(.108, .108, .01, c, 0, .338, 0); else k.m('glass').cyl(.1, .1, .02, 0xe9f7fb, 0, 0, 0).cyl(.016, .016, .14, 0xe9f7fb, 0, .01, 0).m('wet').cyl(.155, .05, .18, c, 0, .14, 0).m('glass').cyl(.165, .155, .035, 0xe9f7fb, 0, .315, 0).m('wet').cyl(.14, .14, .01, c, 0, .343, 0);
        const y = tall ? .3 : .32; k.m('gloss').cyl(.014, .014, .3, r === 'berry' ? 0xffffff : 0xe8503a, .04, y - .16, 0, 8, 0, -.25); if (r === 'tropical') k.m('cloth').cyl(.004, .11, .06, 0xffd23f, -.1, y + .08, .02).m('wood').cyl(.006, .006, .2, 0xe8cf9e, -.1, y - .08, .02); if (r === 'berry') k.m('wet').ball(.035, 0x7a1f4a, -.06, y, .03).ball(.035, 0xd8325f, 0, y + .01, .05); if (r !== 'berry') k.m('wet').cyl(.06, .06, .018, r === 'blue' ? 0xffe45c : c, .13, y - .02, 0, 16, 0, PI / 2); k.m();
      }
    }
  }
  const cache = {};
  function itemGeo(id) {
    if (cache[id]) return cache[id]; const [t, r] = id.split(':'), k = K('food', .7), c = TINT[r];
    if (['roll', 'drink'].includes(t)) product(k, r);
    else switch (t) {
      case 'fish': k.m('wet').ball(.13, 0x5aa9d6, 0, .1, 0, .6, .85, 1.7).ball(.1, 0xd9f0fa, 0, .07, .02, .62, .7, 1.8).add(new T.ConeGeometry(.12, .16, 14), 0x3f86b5, 0, .1, -.26, PI / 2, 0, 0, .4, 1, 1).ball(.022, 0x222222, .07, .13, .13).ball(.022, 0x222222, -.07, .13, .13); break;
      case 'cut': k.m('wet').box(.13, .06, .3, 0xff8a5c, -.11, 0, 0).box(.13, .06, .3, 0xff9d74, .06, 0, 0, .15).box(.02, .065, .3, 0xffd2bd, -.11, 0, 0).box(.02, .065, .3, 0xffd2bd, .06, 0, 0, .15); break;
      case 'fruit': k.m('wet').ball(.12, 0xff9a2e, -.1, .12, 0).ball(.105, 0xffe45c, .1, .11, .05, 1.2, .95, .95).ball(.1, 0xe5413a, 0, .11, -.12).m('leaf').box(.06, .01, .03, 0x4fae52, -.08, .235, 0, .5); break;
      case 'juice': k.m('wet').cyl(.135, .152, .22, 0xffb43c, 0, .02, 0).m('glass').cyl(.13, .136, .06, 0xe9f7fb, 0, .24, 0).m('glass').ring(.08, .018, 0xe9f7fb, .16, .15, 0, 0); break;
      case 'coin': k.m('gold').cyl(.2, .2, .06, 0xffc53d, 0, .15, 0, 14, PI / 2).cyl(.13, .13, .08, 0xf0a51f, 0, .14, 0, 14, PI / 2); break;
    }
    return cache[id] = k.geo();
  }
  const item = id => { const m = new T.Mesh(itemGeo(id), mat); m.castShadow = m.receiveShadow = true; return m; };


  /* ---------- people ---------- */
  const SKIN = [0xffd2ae, 0xeeb083, 0xc4835a, 0x865438], HAIR = [0x2c1c18, 0x6b3a1f, 0xd9a441, 0xa33b22, 0x1c1c28, 0xbfb9b2], SHIRT = [0x3f86d6, 0xe8503a, 0xffb52e, 0x4fae72, 0x8a5bd6, 0xf587b0, 0x2f9c9c, 0xf5f0e6];
  const pcache = {}, shell = (r1, r2, h, a0, a1) => new T.CylinderGeometry(r1, r2, h, 18, 3, true, a0, a1);
  function person(o) { // o: skin hair style shirt pants hat apron vip, and for the player: girl fit col
    const key = JSON.stringify(o); let p = pcache[key];
    if (!p) {
      const b = K('cloth', .8), dark = new T.Color(o.shirt).multiplyScalar(.82).getHex();
      b.add(new T.LatheGeometry([[0, .29], [.2, .29], [.262, .32], [.272, .4], [.245, .52], [.215, .64], [.19, .72], [.13, .775], [0, .79]].map(q => new T.Vector2(...q)), 28), o.shirt).ring(.264, .02, dark, 0, .345, 0).m('skin').cyl(.085, .095, .12, o.skin, 0, .75, 0).m('cloth').ring(.105, .03, o.vip ? 0xffc53d : 0xffffff, 0, .775, .012);
      if (!o.apron && !o.fit) for (const y of [.46, .56, .66]) b.m('gloss').ball(.018, 0xffffff, 0, y, .262 - (y - .46) * .27);
      b.m('skin').ball(.285, o.skin, 0, 1.02, 0, 1, .98, .95).ball(.06, o.skin, -.282, 1.01, 0, .6, 1, .9).ball(.06, o.skin, .282, 1.01, 0, .6, 1, .9).ball(.036, o.skin, 0, .985, .282, 1, .85, 1);
      for (const s of [-1, 1]) b.m('gloss').ball(.054, 0xffffff, s * .1, 1.045, .243, .88, 1.15, .5).ball(.035, 0x3a2118, s * .098, 1.04, .262, .9, 1.15, .5).ball(.012, 0xffffff, s * .098 + .012, 1.058, .28).m('hair').box(.085, .02, .025, o.hair, s * .1, 1.115, .254, 0, 0, s * -.12).m('skin').ball(.045, 0xf08f7c, s * .175, .955, .212, 1, .62, .45);
      b.m('paint').ring(.05, o.girl ? .015 : .011, o.girl ? 0xd8465a : 0x9b3c38, 0, .945, .262, 0, PI, PI);
      if (o.girl) for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.m('paint').box(.011, .034, .012, 0x2a1a20, s * (.115 + i * .019), 1.085 - i * .009, .256 - i * .008, 0, 0, s * -(.35 + i * .3)); b.m('gold').ball(.018, 0xffc53d, s * .3, .955, .03); }
      b.m('hair'); if (o.style === 5) { for (let i = 0; i < 46; i++) { const t = Math.acos(1 - 1.25 * (i + .5) / 46), a = i * 2.4, x = Math.sin(t) * Math.sin(a), z = Math.sin(t) * Math.cos(a), y = Math.cos(t); if (z > .3 && y < .52) continue; b.ball(.1, o.hair, x * .31, 1.08 + y * .3, z * .3 - .03); } b.ball(.3, o.hair, 0, 1.1, -.06, 1.04, .95, .95); } else if (o.style !== 3) { b.ball(.302, o.hair, 0, 1.075, -.045, 1.02, .93, .98); for (let i = -3; i < 4; i++) b.ball(.085, o.hair, i * .072, 1.235 - Math.abs(i) * .024, .165 - Math.abs(i) * .018, .8, .62, 1); b.ball(.07, o.hair, -.26, 1.09, .09, .6, 1.2, .8).ball(.07, o.hair, .26, 1.09, .09, .6, 1.2, .8); }
      if (o.style === 1) b.ball(.2, o.hair, 0, .9, -.17, 1.25, 1.35, .72).ball(.1, o.hair, -.21, .84, -.07, .8, 1.5, .9).ball(.1, o.hair, .21, .84, -.07, .8, 1.5, .9); if (o.style === 6) { b.ball(.1, o.hair, 0, 1.24, -.3).ball(.12, o.hair, 0, 1.12, -.4, .85, 1.3, .8).ball(.1, o.hair, 0, .92, -.42, .8, 1.5, .8).ball(.065, o.hair, 0, .74, -.4, .8, 1.5, .8).m('cloth').ring(.07, .022, 0xe8503a, 0, 1.235, -.31, .5).m('hair'); }
      if (o.style === 7) for (let i = 0; i < 17; i++) { const a = i * 2.4, q = Math.sqrt(i / 17) * .23, x = Math.sin(a) * q, z = Math.cos(a) * q - .03; b.cyl(.004, .075, .2, o.hair, x * 1.1, 1.27 - q * .55, z * 1.1, 10, z * 1.9 + .15, -x * 1.9); }
      if (o.style === 8) { b.ball(.17, o.hair, -.235, .99, -.05, .62, 1.25, 1.15).ball(.17, o.hair, .235, .99, -.05, .62, 1.25, 1.15).ball(.24, o.hair, 0, .97, -.15, 1.12, 1, .62); for (let i = -4; i < 5; i++) b.ball(.055, o.hair, i * .05, 1.165 - Math.abs(i) * .006, .235 - Math.abs(i) * .014, 1, 1.05, .6); }
      if (o.style === 2) b.ball(.125, o.hair, 0, 1.4, -.06).m('cloth').ring(.075, .02, 0xe8503a, 0, 1.32, -.055); if (o.style === 4) b.m('hair').ball(.11, o.hair, -.315, 1.0, -.08, .85, 1.3, .85).ball(.11, o.hair, .315, 1.0, -.08, .85, 1.3, .85).m('cloth').ball(.04, 0xe8503a, -.275, 1.12, -.07).ball(.04, 0xe8503a, .275, 1.12, -.07);
      const F = o.fit, C = o.col, C2 = C == null ? 0 : new T.Color(C).multiplyScalar(.72).getHex(), CL = C == null ? 0 : new T.Color(C).lerp(new T.Color(0xffffff), .45).getHex();
      if (F === 'happi') { b.m('cloth'); for (const s of [-1, 1]) b.box(.055, .4, .03, 0xffffff, s * .062, .37, .245, 0, -.16, s * .2); b.add(shell(.268, .3, .16, 0, PI * 2), C, 0, .385, 0).cyl(.262, .272, .1, C2, 0, .47, 0).box(.12, .09, .04, CL, 0, .475, .265).box(.05, .16, .025, CL, .05, .35, .285, 0, 0, .2).m('paint').cyl(.075, .075, .012, 0xffffff, 0, .59, -.236, 20, PI / 2).cyl(.05, .05, .014, C2, 0, .59, -.24, 20, PI / 2); }
      if (F === 'hoodie') b.m('cloth').ring(.15, .065, C, 0, .76, -.05, PI / 2 - .35).ball(.17, C2, 0, .74, -.17, 1.05, .7, .6).box(.27, .13, .045, C2, 0, .37, .245, 0, -.05).box(.012, .15, .012, 0xffffff, -.05, .57, .238, 0, -.2).box(.012, .15, .012, 0xffffff, .05, .57, .238, 0, -.2).cyl(.277, .277, .05, C2, 0, .315, 0);
      if (F === 'overalls') { b.m('cloth').add(shell(.262, .288, .2, 0, PI * 2), C, 0, .385, 0).add(shell(.222, .262, .19, -.62, 1.24), C, 0, .58, .006).box(.13, .09, .02, C2, 0, .53, .246, 0, -.17); for (const s of [-1, 1]) b.box(.05, .27, .025, C, s * .115, .6, .175, 0, -.42).box(.05, .34, .025, C, s * .1, .47, -.205, 0, .28).m('gold').ball(.022, 0xffc53d, s * .115, .655, .205).m('cloth'); for (let i = 0; i < 3; i++) b.ring(.236 - i * .02, .007, CL, 0, .56 + i * .06, 0); }
      if (F === 'dress') { b.m('cloth').add(new T.LatheGeometry([[0, .5], [.235, .5], [.262, .42], [.32, .28], [.375, .13], [.36, .115], [0, .16]].map(q => new T.Vector2(...q)).reverse(), 32), C).ring(.366, .014, CL, 0, .13, 0).cyl(.236, .246, .055, C2, 0, .485, 0); for (const s of [-1, 1]) b.ball(.07, 0xffffff, s * .065, .755, .1, 1, .35, .8); for (let i = 0; i < 12; i++) b.ball(.018, 0xffffff, Math.sin(i * .524) * .34, .22, Math.cos(i * .524) * .34, 1, 1, .5); b.ball(.04, C2, -.05, .51, -.25, 1.4, .9, .5).ball(.04, C2, .05, .51, -.25, 1.4, .9, .5); }
      if (F === 'suit') { b.m('cloth').box(.13, .3, .02, 0xffffff, 0, .49, .222, 0, -.2).add(new T.ConeGeometry(.036, .22, 12), 0xc8303a, 0, .6, .246, PI - .2, 0, 0, 1, 1, .45).ball(.026, 0xc8303a, 0, .725, .218); for (const s of [-1, 1]) b.box(.07, .28, .022, C2, s * .085, .5, .228, s * .2, -.2, s * .22); b.m('gloss').ball(.018, 0xffc53d, 0, .42, .273).m('cloth').box(.075, .035, .016, 0xffffff, .15, .575, .19, .6); }
      if (o.apron) { b.m('cloth').add(shell(.258, .288, .3, -1.05, 2.1), o.apron, 0, .45, .004).add(shell(.215, .25, .17, -.5, 1), o.apron, 0, .665, .006).add(new T.CylinderGeometry(.286, .287, .1, 14, 1, true, -.45, .9), new T.Color(o.apron).multiplyScalar(.85).getHex(), 0, .43, .008).ring(.263, .014, o.apron, 0, .585, 0).ball(.05, o.apron, -.05, .585, -.25, 1.2, .7, .5).ball(.05, o.apron, .05, .585, -.25, 1.2, .7, .5); }
      b.m('cloth');
      if (o.hat === 'bow') { b.m('gloss').ball(.032, C2 || 0xc8303a, .17, 1.35, .02); for (const s of [-1, 1]) b.m('cloth').ball(.075, C || 0xe8503a, .17 + s * .078, 1.355 + s * -.035, .02, 1.1, .85, .5); b.m('cloth'); }
      if (o.hat === 'chef') { b.cyl(.235, .225, .17, 0xffffff, 0, 1.24, -.02); for (let i = 0; i < 9; i++) b.ball(.13, 0xffffff, Math.sin(i * .698) * .15, 1.46, Math.cos(i * .698) * .15 - .02, 1, .85, 1); b.ball(.2, 0xffffff, 0, 1.5, -.02, 1, .6, 1); }
      if (o.hat === 'cap') { const c = o.hatC || 0x3f86d6; b.ball(.305, c, 0, 1.13, -.025, 1, .85, 1).cyl(.19, .19, .03, c, 0, 1.17, .25, 20, .1).ball(.03, 0xffffff, 0, 1.39, -.025).ring(.302, .016, 0xffffff, 0, 1.16, -.025); }
      if (o.hat === 'straw') { b.m('straw').cyl(.46, .5, .035, 0xf0cd7a, 0, 1.2, 0).cyl(.19, .27, .2, 0xf0cd7a, 0, 1.22, 0).ball(.19, 0xf0cd7a, 0, 1.41, 0, 1, .35, 1).ring(.48, .018, 0xd9b04a, 0, 1.215, 0).m('cloth').cyl(.272, .282, .055, 0xd8433f, 0, 1.235, 0); }
      if (o.hat === 'band') { b.ring(.292, .04, 0xffffff, 0, 1.165, -.02, PI / 2 + .1).box(.09, .035, .07, 0xffffff, -.05, 1.13, -.33, .3, .5).box(.09, .035, .07, 0xffffff, .05, 1.1, -.34, -.3, .7).m('gloss').ball(.035, 0xe8503a, 0, 1.19, .305, 1, 1, .4); }
      if (o.hat === 'top') { b.m('metal').ring(.055, .009, 0x222233, -.1, 1.045, .282, 0).ring(.055, .009, 0x222233, .1, 1.045, .282, 0).box(.09, .012, .012, 0x222233, 0, 1.045, .292).m('cloth').ball(.035, 0xe8503a, 0, .755, .195).add(new T.ConeGeometry(.045, .2, 12), 0xe8503a, 0, .63, .235, -.22, 0, 0, 1, 1, .4).box(.08, .05, .02, 0xffffff, .13, .62, .205, .5); }
      if (o.vip) { b.m('gold').cyl(.205, .19, .1, 0xffc53d, 0, 1.33, -.03).ring(.205, .018, 0xffc53d, 0, 1.34, -.03); for (let i = 0; i < 6; i++) { const x = Math.sin(i * 1.047) * .175, z = Math.cos(i * 1.047) * .175 - .03; b.cyl(.004, .055, .14, 0xffc53d, x, 1.41, z).m('gloss').ball(.026, i % 2 ? 0xe8503a : 0x3f86d6, x, 1.56, z).ball(.03, i % 2 ? 0x4fae72 : 0xe8503a, Math.sin(i * 1.047) * .205, 1.38, Math.cos(i * 1.047) * .205 - .03).m('gold'); } b.m('cloth').add(shell(.24, .36, .5, 2, 2.28), 0xb3202e, 0, .52, 0); }
      const L = K('cloth', .8); if (o.fit === 'dress') L.m('skin').cyl(.066, .058, .3, o.skin, 0, -.27, 0).m('cloth').cyl(.066, .068, .07, 0xffffff, 0, -.25, 0).m('gloss').ball(.1, C2, 0, -.265, .04, .85, .6, 1.35).m('rubber').box(.16, .035, .26, 0xf2e8d8, 0, -.33, .04); else L.cyl(.085, .075, .3, o.pants, 0, -.27, 0).cyl(.082, .085, .04, new T.Color(o.pants).multiplyScalar(.8).getHex(), 0, -.25, 0).m('gloss').ball(.1, 0x3a2620, 0, -.265, .04, .85, .6, 1.35).m('rubber').box(.16, .035, .26, 0xf2e8d8, 0, -.33, .04);
      const A = K('cloth', .8); if (o.fit === 'dress' || o.fit === 'overalls') A.ball(.09, o.shirt, 0, -.015, 0).cyl(.078, .082, .1, o.shirt, 0, -.11, 0).m('skin').cyl(.056, .05, .2, o.skin, 0, -.29, 0); else if (o.fit === 'happi') A.ball(.08, o.shirt, 0, -.01, 0).cyl(.078, .105, .23, o.shirt, 0, -.235, 0).ring(.1, .014, 0xffffff, 0, -.23, 0); else A.ball(.078, o.shirt, 0, -.01, 0).cyl(.075, .062, .25, o.shirt, 0, -.26, 0).ring(.062, .013, dark, 0, -.25, 0); A.m('skin').ball(.068, o.skin, 0, -.315, 0, .9, 1.05, 1).ball(.026, o.skin, .035, -.305, .055);
      p = pcache[key] = { body: b.geo(), leg: L.geo(), arm: A.geo() };
    }
    const g = new T.Group(), mk = (geo, x, y) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, 0); g.add(m); return m; };
    g.body = mk(p.body, 0, 0); g.legs = [mk(p.leg, -.1, .34), mk(p.leg, .1, .34)]; g.arms = [mk(p.arm, -.25, .7), mk(p.arm, .25, .7)]; [...g.legs, ...g.arms].forEach(m => m.castShadow = false); g.stack = new T.Group(); g.stack.position.set(0, .62, .42); g.add(g.stack); g.scale.setScalar(1.12); g.ph = Math.random() * 6;
    return g;
  }
  /* The player's own character. A look is a set of picks from these lists; the lists may only grow at the end, so saved looks stay right. */
  const LOOK = { skin: [0xffe0c2, 0xffd2ae, 0xeeb083, 0xd99a68, 0xc4835a, 0xa56a43, 0x865438, 0x5f3a27], hairC: [0x1c1c28, 0x3a211a, 0x6b3a1f, 0xa8662e, 0xe0b04a, 0xf3dfa8, 0xa33b22, 0xbfb9b2, 0x3f86d6, 0xf06aa6],
    col: [0xe8503a, 0xffb52e, 0x4fae72, 0x2f9c9c, 0x3f86d6, 0x27406b, 0x8a5bd6, 0xf587b0, 0x33333f, 0xf5f0e6], hair: ['short', 'long', 'bun', 'bald', 'pigtails', 'curly', 'ponytail', 'spiky', 'bob'], fit: ['chef', 'happi', 'hoodie', 'overalls', 'dress', 'suit'], hat: ['none', 'band', 'chef', 'cap', 'bow'] };
  const DEF = { sex: 'm', skin: 1, hair: 0, hairC: 1, fit: 0, col: 0, hat: 1 };
  function lookOf(l) { l = { ...DEF, ...l }; const c = LOOK.col[l.col], f = LOOK.fit[l.fit], h = LOOK.hat[l.hat], o = { skin: LOOK.skin[l.skin], hair: LOOK.hairC[l.hairC], style: l.hair, girl: l.sex === 'f', hat: h === 'none' ? '' : h, hatC: c, pants: 0x2b3a67 };
    if (f === 'chef') return { ...o, shirt: 0xffffff, apron: c }; return { ...o, fit: f, col: c, shirt: f === 'overalls' ? 0xfff4dc : c, pants: f === 'overalls' || f === 'suit' ? c : f === 'happi' ? 0x2a2a3c : 0x2b3a67 }; }
  const hero = l => person(lookOf(l)), forget = l => { const k = JSON.stringify(lookOf(l)), p = pcache[k]; if (p) { for (const g in p) p[g].dispose(); delete pcache[k]; } };
  const customer = (n, vip) => person({ skin: SKIN[n % 4], hair: HAIR[(n * 5 + 1) % 6], style: n % 5, shirt: vip ? 0x8a2be2 : SHIRT[(n * 3) % 8], pants: [0x2b3a67, 0x5b4636, 0x3b3b45, 0x7a2f45][(n >> 1) % 4], hat: !vip && n % 7 === 3 ? 'cap' : '', hatC: SHIRT[(n + 2) % 8], vip });
  function worker(role, i) {
    const n = role.length + i * 3, base = { skin: SKIN[n % 4], hair: HAIR[n % 6], style: n % 3, pants: 0x3b3b45, shirt: [0x33415c, 0xffffff][i], apron: [0xffffff, 0x1f5a57][i], hat: i ? '' : 'chef' };
    if (/fisher|picker/.test(role)) return person({ ...base, hat: 'straw', shirt: 0x3f86d6, apron: 0 });
    if (role === 'carrier') return person({ ...base, hat: 'cap', hatC: 0xffb52e, shirt: 0xffb52e, apron: 0 }); if (role === 'cashier') return person({ ...base, hat: 'cap', hatC: 0xe8503a, apron: 0xe8503a });
    if (role === 'manager') return person({ ...base, hat: 'top', shirt: 0x2a2a3c, apron: 0, pants: 0x2a2a3c }); return person(base);
  }
  function pose(g, dt, moving, carry, working, sp = 1) {
    g.ph += dt * (moving ? 11 * sp : 3); const s = Math.sin(g.ph), w = moving ? s * .75 : 0; g.legs[0].rotation.x = w; g.legs[1].rotation.x = -w; const bob = moving ? Math.abs(s) * .06 : s * .008; g.body.position.y = bob; g.stack.position.y = .62 + bob;
    let a = -w * .8, b = w * .8; if (carry) a = b = -1.25; else if (working) { a = -1.1 + Math.sin(g.ph * 4) * .4; b = -1.1 - Math.sin(g.ph * 4) * .4; } g.arms[0].rotation.x += (a - g.arms[0].rotation.x) * .4; g.arms[1].rotation.x += (b - g.arms[1].rotation.x) * .4;
  }


  const TH = [
    { floor: [0xc58a55, 0xbb7f4b], wall: 0xf3e3c8, trim: 0x8f2a28, roof: 0x6f1f24, table: 0x7b4a2d, top: 0xe6bd84, yard: 0x59b7cf, sign: '#8f2a28' },
    { floor: [0x7a4e36, 0x6f4630], wall: 0x1f5a57, trim: 0x4a2c20, roof: 0x173f3d, table: 0x5a3626, top: 0xf3e7d3, yard: 0xa3c95a, sign: '#173f3d' },
  ];
  /* ---------- shops ---------- */
  function leaves(k, x, y, z, r, c, s = 1) { const g = memo('leaf' + (s | 0), () => { const q = globe(1, 26, 18), P = q.P.slice(), Nn = q.N.slice(); for (let i = 0; i < P.length; i += 3) { const a = P[i], b = P[i + 1], d = P[i + 2], n = 1 + (Math.sin(a * 7 + s) * Math.sin(b * 8) * Math.sin(d * 7 + s * 2)) * .16 + Math.sin(a * 17) * Math.sin(b * 15 + 1) * Math.sin(d * 16) * .07; P[i] *= n; P[i + 1] *= n; P[i + 2] *= n; } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(P, 3)); h.setIndex(q.I); h.computeVertexNormals(); return { P, N: [...h.attributes.normal.array], U: q.U.map(v => v * 1), I: q.I }; }); k.m('leaf').put(g, c, x, y, z, 0, x * 3 + y, 0, r, r * .88, r); }
  function tree(k, x, z, c, s = 1) { k.m('wood'); k.cyl(.1 * s, .23 * s, 1.5 * s, 0x7a4a2d, x, 0, z).tube([[x, 1 * s, z], [x + .3 * s, 1.5 * s, z + .1 * s], [x + .6 * s, 1.8 * s, z + .2 * s]], .06 * s, 0x7a4a2d).tube([[x, .9 * s, z], [x - .3 * s, 1.4 * s, z], [x - .55 * s, 1.7 * s, z - .05 * s]], .06 * s, 0x7a4a2d); const h = new T.Color(c), v = q => new T.Color().copy(h).offsetHSL((q - .5) * .02, 0, (q - .5) * .1).getHex(); [[0, 2.15, 0, .78], [.6, 1.85, .25, .56], [-.58, 1.9, -.1, .58], [.12, 1.75, .55, .5], [-.1, 1.85, -.55, .52], [.35, 2.45, -.2, .5], [-.32, 2.5, .15, .5], [.02, 2.75, 0, .42], [-.5, 1.6, .42, .36], [.65, 2.2, -.2, .36]].forEach(([a, b, d, r], n) => leaves(k, x + a * s, b * s, z + d * s, r * s, v((n * 37 % 10) / 10), n % 3 + 1)); k.m(); }
  function bush(k, x, z, c, fl) { leaves(k, x, .75, z, .42, c, 1); leaves(k, x + .22, .66, z + .16, .28, c, 2); leaves(k, x - .24, .68, z + .1, .28, c, 3); for (let n = 0; n < 9; n++) { const a = n * 2.4, r = .28 + (n % 3) * .07, q = fl[n % fl.length], fx = x + Math.sin(a) * r, fy = .88 + (n * 7 % 5) * .06, fz = z + Math.cos(a) * r * .8 + .08; for (let p = 0; p < 5; p++) k.m('leaf').ball(.032, q, fx + Math.sin(p * 1.257) * .035, fy, fz + Math.cos(p * 1.257) * .035, 1, .6, 1); k.m('gloss').ball(.022, 0xffe07a, fx, fy + .02, fz); } k.m(); }
  function table(k, th, s) { const w = s.w, d = s.d, lux = th.table; k.m('wood').box(w - .08, .66, d - .08, lux, 0, .08, 0).box(w - .2, .1, d - .2, 0x2c211e, 0, 0, 0).m(th.topM || 'gloss').box(w + .16, .1, d + .16, th.top, 0, .74, 0); const n = Math.max(2, Math.round(w / .85)), q = (w - .16) / n; for (let i = 0; i < n; i++) { const x = -w / 2 + .08 + q * (i + .5); k.m('wood').box(q - .08, .5, .05, lux, x, .15, d / 2 - .03).box(q - .26, .32, .05, new T.Color(lux).multiplyScalar(1.18).getHex(), x, .24, d / 2 - .012).m('gold').ball(.03, 0xffc53d, x + q * .3, .56, d / 2 + .03); } k.m('paint').box(w - .06, .05, .05, th.trim, 0, .68, d / 2).m(); }
  const flower = (k, x, z, c) => { k.m('leaf').cyl(.012, .015, .26, 0x4fae52, x, 0, z); for (let p = 0; p < 6; p++) k.ball(.045, c, x + Math.sin(p * 1.047) * .055, .28, z + Math.cos(p * 1.047) * .055, 1, .5, 1); k.m('gloss').ball(.032, 0xffd23f, x, .295, z).m(); };
  /* thousands of real grass blades, drawn in one go per lawn */
  const tuft = (() => { const P = [], C = [], I = []; for (let b = 0; b < 7; b++) { const a = b * .9, r = .05 + (b % 3) * .03, bx = Math.sin(a) * r, bz = Math.cos(a) * r, h = .16 + (b * 5 % 4) * .035, lx = Math.sin(a) * .07, lz = Math.cos(a) * .07, wx = Math.cos(a) * .016, wz = -Math.sin(a) * .016, o = P.length / 3; for (let s = 0; s < 4; s++) { const t = s / 3, w = 1 - t * .9; P.push(bx + lx * t * t - wx * w, h * t, bz + lz * t * t - wz * w, bx + lx * t * t + wx * w, h * t, bz + lz * t * t + wz * w); C.push(...Array(2).fill([.2 + t * .26, .42 + t * .3, .08 + t * .08]).flat()); if (s < 3) { const q = o + s * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); return g; })(), tuftMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), lawns = [];
  function grass(n, x0, x1, z0, z1, seed, skip) { const m = new T.InstancedMesh(tuft, tuftMat, n), q = new T.Object3D(); let c = 0; for (let i = 0; i < n * 2 && c < n; i++) { const x = x0 + hash(i, 1, seed) * (x1 - x0), z = z0 + hash(i, 2, seed) * (z1 - z0); if (skip.some(s => Math.abs(x - s.x) < s.w / 2 + .3 && Math.abs(z - s.z) < s.d / 2 + .3)) continue; q.position.set(x, -.02, z); q.rotation.y = i; q.scale.setScalar(.7 + hash(i, 3, seed) * .8); q.updateMatrix(); m.setMatrixAt(c++, q.matrix); } m.count = c; m.receiveShadow = true; m.computeBoundingSphere(); lawns.push(m); return m; }
  /* ---------- robots and the conveyor ---------- */
  const beltMat = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#23262c'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < .5 ? '#2b2f37' : '#1b1d22'; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } x.strokeStyle = '#4a505c'; x.lineWidth = 9; x.lineJoin = 'round'; for (const y of [14, 78]) { x.beginPath(); x.moveTo(20, y); x.lineTo(64, y + 30); x.lineTo(108, y); x.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshStandardMaterial({ map: t, roughness: .7, envMapIntensity: .5 }); })();
  const BY = .9; // height of the belt
  function strip(q, w, y) { // flat ribbon along a path, its pattern scrolls
    const P = [], U = [], I = [], Nn = [], n = q.p.length; q.p.forEach((p, k) => { const a = q.p[Math.max(0, k - 1)], b = q.p[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; P.push(p[0] + nx * w / 2, y, p[1] + nz * w / 2, p[0] - nx * w / 2, y, p[1] - nz * w / 2); Nn.push(0, 1, 0, 0, 1, 0); U.push(0, -q.L[k] / .8, 1, -q.L[k] / .8); if (k < n - 1) { const i = k * 2; I.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new T.Mesh(g, beltMat); beltMat.side = T.DoubleSide; m.receiveShadow = true; return m;
  }
  const shift = (q, o) => q.p.map((p, k) => { const a = q.p[Math.max(0, k - 1)], b = q.p[Math.min(q.p.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o]; });
  function conveyor(i, lv, exp = 0) {
    const d = SHOPS[i], th = TH[i], g = new T.Group(), k = K('metal'), S = Sim, trims = [0, 0x9aa4ab, 0x3f86d6, 0xffc53d][lv], paths = [], W = .78;
    const f = d.st.find(s => s.src && s.id !== 'cow'), x0 = f.x + (f.field ? 1.5 : f.id === 'pier' ? 0 : .92) - .55; paths.push([S.rounded([[i === 2 ? -10.9 : x0, -6.95], [10.9, -6.95], [10.9, COUNTER.z], [2.62, COUNTER.z]], .55), W]);
    if (i === 2) paths.push([S.rounded([[-9.9, .2], [-10.9, .2], [-10.9, -6.6]], .5), W - .12]);
    if (exp) paths.push([S.rounded([[11.2, 0], [HALL + SEC * exp + .1, 0]]), W]);
    const spur = (x, z0, z1) => { k.m('metal').box(.62, .1, Math.abs(z1 - z0), 0x9aa4ab, x, BY - .14, (z0 + z1) / 2); for (let z = Math.min(z0, z1) + .07; z < Math.max(z0, z1); z += .115) k.cyl(.045, .045, .56, 0xdfe7ec, x, BY - .33, z, 12, 0, PI / 2); for (const s of [-1, 1]) k.m('paint').box(.05, .14, Math.abs(z1 - z0), th.trim, x + s * .32, BY - .1, (z0 + z1) / 2); };
    const spurX = (z, x0, x1) => { k.m('metal').box(x1 - x0, .1, .62, 0x9aa4ab, (x0 + x1) / 2, BY - .14, z); for (let x = x0 + .07; x < x1; x += .115) k.cyl(.045, .045, .56, 0xdfe7ec, x, BY - .33, z, 12, PI / 2); };
    for (const s of d.st) { const back = s.z - s.d / 2 + .22; if (s.id === 'cow') continue; if (s.x > 8.5 && s.z > -3) { spurX(s.z - .3, s.x + 1.1, 10.55); spurX(s.z + .3, s.x + 1.1, 10.55); continue; } if (!s.src) spur(s.x - .92, -6.58, back); spur(s.x + (s.src ? (s.field ? 1.5 : s.id === 'pier' ? 0 : .92) : .92), -6.58, back); }
    for (const [q, w] of paths) {
      g.add(strip(q, w - .12, BY)); const bed = shift(q, 0);
      for (const s of [-1, 1]) { const e = shift(q, s * w / 2); k.m('metal').tube(e.filter((_, n) => n % 2 === 0 || n === e.length - 1 || e.length < 14).map(p => [p[0], BY + .1, p[1]]), .032, 0xdfe7ec); for (let n = 1; n < e.length; n++) { const a = e[n - 1], b = e[n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > .01) k.m('paint').box(l + .015, .17, .05, th.trim, (a[0] + b[0]) / 2, BY - .13, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])).m('gold').box(l + .012, .035, .06, trims, (a[0] + b[0]) / 2, BY - .07, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); } }
      for (let t = .35; t < q.len; t += 1.75) { const p = S.along(q, t), n = S.along(q, t + .05), r = Math.atan2(-(n[1] - p[1]), n[0] - p[0]); if (p[1] > 1 && p[0] < 8.2) continue; const deep = i === 0 && p[0] < -4.7; k.m('metal'); for (const s of [-1, 1]) { const lx = p[0] + Math.sin(r) * s * w * .42, lz = p[1] + Math.cos(r) * s * w * .42; k.cyl(.042, .042, deep ? 1.4 : .78, 0x9aa4ab, lx, deep ? -.6 : 0, lz).m('rubber').cyl(.09, .1, .05, 0x22252b, lx, deep ? -.45 : 0, lz).m('metal'); } k.box(.07, .06, w * .84, 0x7a848b, p[0], .3, p[1], r); }
    }
    for (const [x, z] of [[10.9, -5], [2, -7.05]]) k.m('paint').box(.5, .34, .46, th.trim, x, .34, z).m('metal').cyl(.13, .13, .3, 0x9aa4ab, x, .4, z + .3, 20, PI / 2); // motors
    for (const [x, z] of [[10.45, -7.35], [11.35, 2.3]]) k.m('metal').cyl(.03, .03, 1.5, 0x9aa4ab, x, 0, z).m('glow').cyl(.07, .07, .12, 0x46e07f, x, 1.5, z).cyl(.07, .07, .12, 0xffb52e, x, 1.62, z).cyl(.07, .07, .12, 0xff4a3a, x, 1.74, z);
    g.add(k.mesh()); g.scroll = v => { beltMat.map.offset.y = (beltMat.map.offset.y + v / .8) % 1; }; return g;
  }
  /* Two-link arm that swings between the goods, the machine and the belt. */
  const armGeo = {}; function robot(c, lv) {
    const key = c + '|' + lv; const G = armGeo[key] ||= (() => { const acc = [0, 0x9aa4ab, 0x3f86d6, 0xffc53d][lv];
      const base = K().m('metal').cyl(.3, .34, .12, 0x3b3b45).cyl(.21, .25, .5, 0x9aa4ab, 0, .1).ring(.23, .03, acc, 0, .56).m('paint').cyl(.24, .22, .16, c, 0, .58); for (let n = 0; n < 8; n++) base.m('metal').cyl(.025, .025, .04, 0xdfe7ec, Math.sin(n * .785) * .28, .11, Math.cos(n * .785) * .28);
      const link = (l, w) => { const k = K().m('paint').box(w, w * 1.25, l - .1, c, 0, -w * .625, l / 2).m('metal').cyl(w * .85, w * .85, w * 1.9, 0x3b3b45, 0, -w * .95, 0, 24, 0, PI / 2).cyl(w * .5, w * .5, w * 2.1, 0xdfe7ec, 0, -w * 1.05, 0, 20, 0, PI / 2).m('gold').box(w * 1.06, w * .22, l * .5, acc, 0, -w * .1, l / 2).m('rubber').tube([[w * .6, .05, .1], [w * .85, .13, l * .4], [w * .6, .06, l - .1]], .025, 0x22252b); return k.geo(); };
      const grip = K().m('metal').cyl(.075, .06, .16, 0x3b3b45, 0, -.12).cyl(.1, .1, .05, 0xdfe7ec, 0, -.15).m('paint').box(.05, .2, .1, c, -.085, -.32).box(.05, .2, .1, c, .085, -.32).m('rubber').box(.05, .07, .11, 0x22252b, -.065, -.37).box(.05, .07, .11, 0x22252b, .065, -.37); return { base: base.geo(), a: link(1.05, .2), b: link(1.0, .15), g: grip.geo() }; })();
    const g = new T.Group(), M = (geo, p) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; p.add(m); return m; }; M(G.base, g); const turn = new T.Group(); turn.position.y = .82; g.add(turn); const a = M(G.a, turn), b = M(G.b, a), h = M(G.g, b); b.position.z = 1.05; h.position.z = 1; g.hold = new T.Group(); g.hold.position.y = -.44; h.add(g.hold);
    const cur = new T.Vector3(0, 1.3, .9); g.reachTo = (x, y, z, k) => { // target in robot space
      cur.lerp(new T.Vector3(x, y, z), k); const yaw = Math.atan2(cur.x, cur.z), r = Math.max(.25, Math.hypot(cur.x, cur.z)), v = cur.y + .42 - .82, L = Math.min(2.03, Math.hypot(r, v)), A = 1.05, B = 1, up = Math.atan2(v, r), i1 = Math.acos(Math.max(-1, Math.min(1, (A * A + L * L - B * B) / (2 * A * L)))), i2 = Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - L * L) / (2 * A * B)))); turn.rotation.y = yaw; a.rotation.x = -(up + i1); b.rotation.x = PI - i2; h.rotation.x = -(a.rotation.x + b.rotation.x); };
    g.reachTo(0, 1.3, .9, 1); return g;
  }
  function harvester(c) { // gantry over the field
    const g = new T.Group(), k = K().m('metal'); for (const z of [-1.7, 1.75]) { k.box(4.9, .1, .12, 0x9aa4ab, 0, 1.25, z); for (const x of [-2.4, 2.4]) k.cyl(.06, .07, 1.25, 0x3b3b45, x, 0, z); } g.add(k.mesh()); const c1 = K().m('metal').box(.2, .14, 3.6, 0xdfe7ec, 0, 1.33, 0).m('paint').box(.44, .3, .5, c, 0, 1.42, -1.7).box(.44, .3, .5, c, 0, 1.42, 1.7).mesh(); g.add(c1);
    const h = K().m('paint').box(.5, .34, .5, c, 0, 1.1, 0).m('metal').cyl(.05, .05, .6, 0x9aa4ab, 0, .55, 0).m('glow').ball(.05, 0x46e07f, 0, 1.48, .1).mesh(); c1.add(h); const cut = K().m('metal'); for (let n = 0; n < 4; n++) cut.box(.6, .03, .09, 0xdfe7ec, 0, 0, 0, n * PI / 4); const cm = cut.mesh(); cm.position.y = .58; h.add(cm); g.anim = (t, on) => { if (!on) return; c1.position.x = Math.sin(t * .9) * 1.9; h.position.z = Math.sin(t * 2.3) * 1.2; cm.rotation.y = t * 14; }; return g;
  }
  function autoTill(c) { const g = new T.Group(), k = K().m('metal').cyl(.07, .09, .85, 0x9aa4ab, 0, .84, -.12).cyl(.2, .24, .08, 0x3b3b45, 0, .84, -.12).m('paint').box(.86, .6, .12, c, 0, 1.55, -.1).m('gloss').box(.76, .5, .03, 0x14202c, 0, 1.6, -.03).m('glow').box(.1, .14, .02, 0x7fe9ff, -.16, 1.82, -.008).box(.1, .14, .02, 0x7fe9ff, .16, 1.82, -.008).ring(.13, .018, 0x7fe9ff, 0, 1.78, -.008, 0, PI, PI).m('gold').box(.9, .05, .15, 0xffc53d, 0, 2.15, -.1).m('metal').box(.34, .05, .26, 0x9aa4ab, .3, .87, .28).m('glow').box(.28, .012, .02, 0xff4a3a, .3, .925, .28); g.add(k.mesh()); return g; }

  /* Each station: a merged body plus a few moving parts returned as anim(t, busy). */
  function station(s, th, K0) {
    const g = new T.Group(), k = K0 ? K0.off(s.x, s.z) : K(); let anim = null; const part = (kit, x, y, z) => { const m = kit.mesh(); m.position.set(x, y, z); g.add(m); return m; };
    if (!s.src) table(k, th, s); const Y = .84;
    switch (s.id) {
      case 'pier': k.box(1.6, .45, .7, 0x9a6236, 0, 0, 0).box(1.7, .1, .1, 0xc58a55, 0, .42, -.32).box(1.7, .1, .1, 0xc58a55, 0, .42, .32).box(.1, .1, .7, 0xc58a55, -.8, .42, 0).box(.1, .1, .7, 0xc58a55, .8, .42, 0); break;
      case 'board': k.box(.95, .07, .62, 0xf5d9a6, 0, Y, 0).cyl(.05, .05, .3, 0x3a2a26, .32, Y + .02, -.3, 6); { const m = part(K().box(.05, .2, .42, 0xdfe7ec, 0, 0, .05).box(.05, .08, .2, 0x3a2a26, 0, .1, -.26), .08, Y + .1, 0); anim = (t, b) => { m.position.y = Y + .1 + (b ? Math.abs(Math.sin(t * 11)) * .22 : .02); }; } break;
      case 'plate': k.box(.9, .05, .6, 0x1d1a22, 0, Y, 0).cyl(.2, .16, .22, 0xe8bd7a, 0, Y + .04, -.16, 10).ball(.17, 0xfffaf0, 0, Y + .24, -.16, 1, .5, 1); { const m = part(K().ball(.09, 0xfffaf0, 0, 0, 0, 1, .7, 1.5), 0, Y + .12, .14); anim = (t, b) => { m.rotation.y = b ? t * 6 : 0; m.position.y = Y + .12 + (b ? Math.abs(Math.sin(t * 7)) * .1 : 0); }; } break;
      case 'fruit': k.box(2.6, .5, 1.1, 0x9a6236, 0, 0, 0).box(2.7, .08, 1.2, 0xc58a55, 0, .48, 0); [[0xff9a2e, -.88], [0xffe45c, -.3], [0xe5413a, .28]].forEach(([c, x], n) => { k.m('wood').box(.54, .2, .98, 0xc58a55, x, .54, 0).m('wet'); for (let q = 0; q < 15; q++) k.ball(.1, c, x - .16 + (q % 3) * .16, .76 + (q % 2) * .04, -.36 + (q / 3 | 0) * .18); k.m(); }); for (const x of [-1.2, 1.2]) k.m('wood').cyl(.04, .04, 2, 0x7b4a2d, x, .5, -.5); for (let n = 0; n < 9; n++) k.m('cloth').box(.3, .04, .9, n % 2 ? 0xffffff : 0xe8503a, -1.2 + n * .3, 2.35, -.2, 0, .28); break;
      case 'juicer': k.m('metal').cyl(.3, .34, .5, 0xdfe7ec, 0, Y, -.1).m('paint').box(.5, .5, .4, 0xe8503a, 0, Y + .42, -.18).m('glass').cyl(.28, .18, .3, 0xe9f7fb, 0, Y + .92, -.1).m('wet').ball(.1, 0xff9a2e, -.06, Y + 1.12, -.08).ball(.1, 0xffe45c, .1, Y + 1.13, -.14).m(); { const m = part(K().m('metal').cyl(.12, .16, .1, 0xcfd8de, 0, 0, 0).box(.04, .05, .5, 0xcfd8de, .16, .05, .1), 0, Y + .5, .1); anim = (t, b) => { if (b) m.rotation.y = t * 10; }; } break;
      case 'shaker': k.m('metal').box(1, .03, .7, 0xcfd8de, 0, Y, 0).m('glass'); for (let n = 0; n < 5; n++) k.m('glass').cyl(.035, .06, .4, [0x2fb4ec, 0xd8325f, 0x4fae52, 0xffb52e, 0x9b6bff][n], -.4 + n * .2, Y + .02, -.42).m('gold').cyl(.03, .03, .05, 0xffc53d, -.4 + n * .2, Y + .42, -.42); k.m(); { const m = part(K().m('metal').cyl(.1, .13, .34, 0xe8eef2, 0, -.17, 0).cyl(.07, .1, .12, 0xe8eef2, 0, .17, 0).m('gold').ring(.115, .012, 0xffc53d, 0, .05, 0), 0, Y + .3, .08); anim = (t, b) => { m.rotation.z = b ? Math.sin(t * 22) * .5 : 0; m.position.y = Y + .22 + (b ? .25 + Math.abs(Math.sin(t * 11)) * .15 : 0); }; } break;
      case 'register': k.box(.7, .26, .5, 0x3b3b45, 0, Y, 0).box(.6, .32, .08, 0x3b3b45, 0, Y + .2, .2, 0, -.3).box(.5, .2, .03, 0x8ff0c0, 0, Y + .27, .14, 0, -.3).box(.6, .06, .5, 0xffc53d, 0, Y + .02, -.06); break;
      case 'counter': k.box(4.7, .03, .3, th.trim, 0, Y, .42); break;
    }
    if (!s.src && !/counter|register/.test(s.id)) { k.m('metal').box(.3, .18, .04, 0x3b3b45, .1, .5, s.d / 2 + .01).m('glow').ball(.022, 0x46e07f, .02, .59, s.d / 2 + .035).ball(.022, 0xffb52e, .1, .59, s.d / 2 + .035).m('metal').cyl(.03, .03, .03, 0xdfe7ec, .19, .575, s.d / 2 + .035, 12, PI / 2); for (const x of [-1, 1]) k.m('gloss').box(.62, .025, .8, 0xffffff, x * .92, Y - .005, 0).m('metal').box(.66, .015, .84, 0xdfe7ec, x * .92, Y - .008, 0); k.m(); }
    if (s.id === 'register') { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) k.m('gloss').box(.07, .03, .06, c === 3 ? 0x46b06a : 0xf5f0e6, -.18 + c * .1, Y + .25, -.2 + r * .08); k.m('paint').box(.18, .02, .2, 0xffffff, .28, Y + .34, .06, 0, .4).m('gold').ball(.05, 0xffc53d, -.55, Y + .06, .1, 1, .7, 1).m(); }
    if (s.id === 'counter') { k.m('metal'); for (const x of [-2.3, 0, 2.3]) k.cyl(.025, .025, .5, 0xdfe7ec, x, Y, .5); k.box(4.7, .03, .03, 0xdfe7ec, 0, Y + .5, .5).m('gloss'); for (let j = 0; j < 9; j++) k.m('wood').box(.46, .42, .04, new T.Color(th.table).multiplyScalar(1.15).getHex(), -2.1 + j * .525, .16, s.d / 2 + .015); k.m(); }
    if (s.field) { k.box(s.w, .12, s.d, 0x8a5a35, 0, 0, 0); for (let i = 0; i < 6; i++) k.box(1.3, .08, 1.3, 0x734627, (i % 3 - 1) * 1.45, .1, i < 3 ? -.72 : .72); for (let r = 0; r < 24; r++) k.m('soil').box(1.25, .07, .1, 0x7d4e2c, (r % 3 - 1) * 1.45, .16, ((r / 3 | 0) % 4 - 1.5) * .3 + (r < 12 ? -.72 : .72)); for (const z of [-1.5, 1.5]) k.m('wood').box(4.5, .22, .1, 0x9a6236, 0, 0, z); for (const x of [-2.2, 2.2]) k.box(.1, .22, 3, 0x9a6236, x, 0, 0); k.m(); }
    if (K0) K0.m().off(0, 0); else g.add(k.mesh()); g.anim = anim; g.busyT = 0; return g;
  }
  function plant(kind) { const k = K('leaf', .6); for (let i = 0; i < 16; i++) { const x = (i % 4 - 1.5) * .3, z = ((i / 4 | 0) - 1.5) * .3, h = .55 + (i * 7 % 5) * .05; if (kind === 'wheat') k.m('straw').cyl(.012, .017, h, 0xd9b04a, x, 0, z, 4).ball(.03, 0xe8bd4f, x + .03, h - .03, z, .8, 1.6, .8).ball(.03, 0xe8bd4f, x - .03, h + .03, z, .8, 1.6, .8).ball(.055, 0xf5c84e, x, h + .06, z, .8, 1.9, .8, 0); else k.cyl(.035, .04, h * 1.7, i % 2 ? 0xa8d65c : 0x7dbb3c, x, 0, z, 5).box(.04, .04, .4, 0x4fae52, x, h * 1.55, z, i, .5); } return k.mesh(true, false); }

  function shop(i) { // floor, back wall and garden of an open shop
    const g = new T.Group(), th = TH[i], k = K(), f = K('floor');
    const fx0 = -4.6, fx1 = 11.9;
    if (i === 2 || i === 4) { f.m('tile'); for (let x = 0; x < 11; x++) for (let z = 0; z < 10; z++) f.box(1.485, .1, 1.515, th.floor[(x + z) % 2], fx0 + .75 + x * 1.5, -.1, -7.7 + .76 + z * 1.53); f.m('stone').box(fx1 - fx0, .06, 15.3, 0xd8c8c4, (fx0 + fx1) / 2, -.1, 0); }
    else { for (let z = 0; z < 32; z++) { let x = fx0, n = z * 5 % 7; while (x < fx1 - .05) { const l = Math.min(fx1 - x, 2.1 + ((n += 3) % 4) * .5); f.m('floor').box(l - .02, .1, .465, th.floor[n % 2], x + l / 2, -.1, -7.45 + z * .48); x += l; } } f.m('wood').box(fx1 - fx0, .05, 15.4, 0x4b332a, (fx0 + fx1) / 2, -.1, 0); }
    if (!i) { for (let z = 0; z < 5; z++) f.box(5.9, .12, .62, z % 2 ? 0xb98050 : 0xa87043, -7.45, -.12, -5.6 + z * .66); for (const [x, z] of [[-10.2, -5.9], [-10.2, -2.6], [-7.4, -5.95], [-7.4, -2.55]]) k.cyl(.13, .13, 1.1, 0x7a4a2d, x, -.6, z, 7).ball(.15, 0xf5d9a6, x, .52, z); k.box(.3, .35, 12.6, 0x8b8f96, -4.75, -.25, 1.35); }
    // back wall, layered: plinth, panelling, plaster or brick, beams, windows, shelves
    const mid = (fx0 + fx1) / 2, len = fx1 - fx0, wm = i === 3 ? 'brick' : 'plaster'; k.m(wm).box(len, 2.5, .25, th.wall, mid, 0, -8.05).m('wood').box(len + .4, .22, .5, th.trim, mid, 2.45, -8).box(len, .16, .36, th.trim, mid, 0, -7.95).box(len, .07, .34, th.trim, mid, .82, -7.95);
    for (let x = fx0 + .3; x < fx1; x += .6) k.m('wood').box(.56, .66, .06, new T.Color(th.trim).lerp(new T.Color(th.wall), .35).getHex(), x, .16, -7.9); for (const x of [fx0 + .12, 3.1, 8.2, fx1 - .12]) k.m('wood').box(.22, 2.5, .36, th.trim, x, 0, -7.97);
    for (let x = fx0 - .1; x < fx1 + .3; x += .42) k.m(i === 2 || i === 4 ? 'gloss' : 'stone').cyl(.13, .13, 1, th.roof, x + .1, 2.3, -8.15, 16, PI / 2 + .3); k.m('wood').box(len + .8, .1, .14, th.trim, mid, 2.6, -7.62);
    for (const x of [-2.6, 1.3, 6.3, 10]) { k.m('wood').box(1.42, 1.02, .12, th.trim, x, 1.05, -7.92).m('glass').box(1.2, .8, .13, 0xbfe9ff, x, 1.16, -7.9).m('wood').box(.05, .82, .16, th.trim, x, 1.15, -7.88).box(1.2, .05, .16, th.trim, x, 1.54, -7.88).box(1.6, .07, .3, th.trim, x, 1.0, -7.84).m('cloth'); for (let c = 0; c < 6; c++) for (const s of [-1, 1]) if (c < 3) k.cyl(.05, .07, .78, i === 0 ? 0xffffff : th.roof, x + s * (.62 - c * .085), 1.17, -7.8); }
    for (const x of [-.8, 4.4]) { k.m('wood').box(1.5, .06, .3, 0x9a6236, x, 1.35, -7.78).box(1.5, .06, .3, 0x9a6236, x, 1.85, -7.78); for (let j = 0; j < 10; j++) { const c = [0xe8503a, 0xffb52e, 0x4fae72, 0x3f86d6, 0xf587b0][(j * 3 + i) % 5], jx = x - .58 + (j % 5) * .29, jy = j < 5 ? 1.41 : 1.91; k.m('gloss').cyl(.09, .09, .22, c, jx, jy, -7.78).m('metal').cyl(.095, .095, .05, 0xdfe7ec, jx, jy + .21, -7.78).m('paint').box(.12, .09, .012, 0xffffff, jx, jy + .06, -7.685); } }
    // front planters
    for (const x of [-4.4, 11.8]) { k.box(.9, .45, .9, th.trim, x, 0, 6.9); k.m('soil').box(.78, .05, .78, 0x734627, x, .43, 6.9); bush(k, x, 6.9, i === 4 ? 0xff7ac0 : 0x5aa84a, [0xff5573, 0xffffff, 0xffc23c]); }
    // the world of each shop
    if (i === 0) {
      tree(k, -11.6, -9.6, 0xffb3cf, 1.35); tree(k, 13.2, -9.3, 0xffa3c4, 1.2); tree(k, 3.5, -10.6, 0xffc6da, 1.3); k.m('grass').box(4, .5, 2.6, 0x6fae57, -11.6, -.55, -9.7).box(20, .5, 2.6, 0x6fae57, 5, -.55, -10.3).m();
      for (const x of [-1, 4, 8.6]) k.cyl(.02, .02, .3, 0x3a2a26, x, 2.15, -7.55, 4).m('glow').ball(.22, 0xf0432a, x, 2, -7.55, 1, 1.15, 1).m().cyl(.09, .09, .04, 0x3a2a26, x, 2.22, -7.55, 8).cyl(.09, .09, .04, 0x3a2a26, x, 1.74, -7.55, 8);
      k.cyl(.12, .14, 2.6, 0xd8392b, -9.5, -.4, 2, 8).cyl(.12, .14, 2.6, 0xd8392b, -6.7, -.4, 2, 8).box(3.8, .2, .28, 0xd8392b, -8.1, 2.1, 2).box(4.3, .14, .4, 0x2a2224, -8.1, 2.32, 2).box(3.1, .14, .2, 0xd8392b, -8.1, 1.65, 2);
      for (const [x, z] of [[-11.5, 0], [-6, 5], [-10.5, 5.2], [-12, -4.5], [-6.2, .2]]) k.cyl(.4, .4, .04, 0x5aa84a, x, -.26, z, 9).ball(.12, 0xff9fc4, x + .1, -.18, z, 1, .7, 1);
    }
    if (i === 1) { // the bar: stools, brass rail, pendant lamps, neon, barrel tables
      k.m(wm).box(.25, 1, 3.7, th.wall, -4.65, 0, -5.95).m('wood').box(.38, .1, 3.8, th.trim, -4.65, 1, -5.95);
      for (let b = 0; b < 5; b++) { const x = 3.5 + .95 * b; k.m('metal').cyl(.24, .27, .05, 0x3b3b45, x, 0, 2.98).cyl(.045, .045, .56, 0xdfe7ec, x, .04, 2.98).m('gold').ring(.17, .018, 0xffc53d, x, .24, 2.98).m('cloth').cyl(.24, .22, .1, 0xc8442e, x, .58, 2.98).m('gold').ring(.235, .016, 0xffc53d, x, .61, 2.98); }
      k.m('gold').box(4.7, .05, .05, 0xffc53d, 5.6, .2, 2.5); for (const x of [3.4, 4.9, 6.4, 7.8]) k.m('metal').cyl(.012, .012, 1, 0x3a2a26, x, 2.25, 1.9).m('gold').cyl(.05, .2, .16, 0xffc53d, x, 2.12, 1.9).m('glow').ball(.1, 0xffdf9a, x, 2.1, 1.9);
      k.m('glow').ring(.42, .035, 0xff5fa2, 8.9, 1.9, -7.7, 0).ring(.26, .03, 0x55e0ff, 8.9, 1.9, -7.68, 0).box(.05, .6, .04, 0x55e0ff, 8.9, 1.2, -7.68);
      for (const [x, z] of [[10.7, -2.6], [10.7, .4], [-2.6, -1.6]]) { k.m('wood').cyl(.36, .36, .85, 0x9a6236, x, 0, z).m('metal').cyl(.385, .385, .06, 0x3a2a26, x, .16, z).cyl(.385, .385, .06, 0x3a2a26, x, .62, z).m('wood').cyl(.52, .52, .07, 0xb98a5e, x, .85, z).m('glow').ball(.06, 0xffdf9a, x, 1.02, z).m('glass').cyl(.09, .09, .16, 0xbfe9ff, x, .92, z); }
      k.m();
    }
    const extra = {}; for (const s of [...SHOPS[i].st, REG, COUNTER]) extra[s.id] = station(s, th, k); g.add(k.mesh(), f.mesh(false)); g.st = extra; return g;
  }
  function extras(i, lv, hires) { // things that appear with each upgrade
    const th = TH[i], k = K();
    for (const a of SHOPS[i].st) { // each station shows its own storage and tools
      const D = Sim.slv(i, 'dep', a.id), S = Sim.slv(i, 'spd', a.id), x = a.x - a.w / 2 - .42, z = a.z - (a.src ? 0 : .1); for (let n = 0; n < D; n++) k.m('wood').box(.56, .42, .5, n % 2 ? 0xc58a55 : 0xa87043, x, n * .42, z).box(.6, .05, .54, 0x7b4a2d, x, n * .42 + .18, z).m('gold').ball(.03, 0xffc53d, x, n * .42 + .3, z + .26);
      if (!a.src) for (let n = 0; n < S; n++) k.m('metal').cyl(.03, .03, .34, 0xdfe7ec, a.x - .3 + n * .3, .9, a.z - .46).m('gloss').ball(.07, [0xe8503a, 0x3f86d6, 0xffc53d][n], a.x - .3 + n * .3, 1.26, a.z - .46); else for (let n = 0; n < S; n++) k.m('wood').cyl(.03, .03, .9, 0x9a6236, a.x + a.w / 2 + .3 + n * .16, 0, a.z + .1, 10, .1).m('metal').box(.16, .2, .04, 0xcfd8de, a.x + a.w / 2 + .3 + n * .16, .86, a.z + .06); }
    const C = Sim.slv(i, 'dep', 'counter'); for (let n = 0; n < C; n++) k.m('wood').box(1.3, .3, .4, 0xa87043, 4.1 + n * 1.45, .06, 1.12).m('gloss').box(1.2, .06, .34, 0xffffff, 4.1 + n * 1.45, .36, 1.12);
    if (lv.pri) { k.box(.1, 1.6, .1, th.trim, 9.3, 0, .7).box(1.2, .9, .1, 0x2f4a3c, 9.3, 1.2, .7).box(1.3, .1, .14, 0xffc53d, 9.3, 2.05, .7); for (let n = 0; n < lv.pri; n++) k.cyl(.12, .12, .05, 0xffc53d, 8.95 + n * .35, 1.6, .76, 10, PI / 2); }
    for (let n = 0; n < lv.cli; n++) { k.m('gloss'); const x = [11.8, -4.4, 10.9][n], z = 6.9; [0xe8503a, 0xffc53d, 0x3f86d6].forEach((c, j) => k.cyl(.012, .012, 1.5, 0xffffff, x + (j - 1) * .2, .8, z, 4, 0, (1 - j) * .15).ball(.24, c, x + (j - 1) * .34, 2.45 + (j % 2) * .25, z, 1, 1.2, 1)); }
    
    return k.k.length ? k.mesh() : null;
  }
  function street() {
    const k = K(), f = K('grass'), W = 74, LOT = 0;
    f.m('stone').box(W + 60, .1, 5, 0xb9a58a, W / 2 - 13, -.14, 10); { let n = 0; for (let r = 0; r < 6; r++) for (let x = -13.4 + (r % 2) * .55; x < W - 13.2; x += 1.1) { n = (n * 7 + 3) % 11; f.box(1.05, .1, .79, [0xe9d3b0, 0xe2c9a3, 0xeed9b8, 0xdcc19a][n % 4], x + .5, -.115, 7.9 + r * .84); } } f.box(W + 60, .22, .3, 0xa89a86, W / 2 - 13, -.14, 12.75).m('grass');
    f.box(W + 60, .08, 30, 0x86bf5e, W / 2 - 13, -.2, 27.6).box(W + 30, .5, 32, 0x86bf5e, 13.5 + (W + 30) / 2, -.62, -8.5);
    for (let i = 0; i < 3; i++) { const X = [0, 24, 46][i]; for (const x of i === 2 ? [-4, 13] : [-9, 9]) { k.cyl(.07, .1, 2.6, 0x3b4a4a, X + x, 0, 12.3, 7).ball(.2, 0xfff0b0, X + x, 2.75, 12.3).cyl(.13, .15, .3, 0x3b4a4a, X + x, 0, 12.3).cyl(.05, .26, .16, 0x3b4a4a, X + x, 2.95, 12.3, 8); } for (let b = 0; b < 4; b++) k.box(1.9, .06, .12, 0x9a6236, X, .44, 12 + b * .14); for (let b = 0; b < 3; b++) k.box(1.9, .11, .05, 0x9a6236, X, .6 + b * .15, 12.5 + b * .02); k.box(.02, .02, .02, 0x9a6236, X, 0, 12.4).box(.1, .42, .4, 0x3b4a4a, X - .7, 0, 12.2).box(.1, .42, .4, 0x3b4a4a, X + .7, 0, 12.2); tree(k, X - 13.4, 14.6, 0x6fb04a, 1.1); tree(k, X + 4, 15.4, 0x8cc65a, 1.2); tree(k, X + 17, 15.6, 0x6fb04a, 1.15); }
    for (let i = 0; i < 32; i++) flower(k, -13 + i * 2.27, 13.4 + (i * 7 % 10) / 8, [0xff5573, 0xffffff, 0xffb52e, 0x9b6bff][i % 4]); const g = new T.Group(); g.add(k.mesh(), f.mesh(false)); for (let i = 0; i < 2; i++) g.add(grass(560, i * 36 - 13.5, i * 36 + 22.5, 13, 19, i + 9, [])); return g;
  }
  /* Right side of the shop: a plain wall, or the dining room with one section per expansion. */
  function wing(i, n, door) {
    const th = TH[i], k = K(), wm = i === 3 ? 'brick' : 'plaster', post = (x, z) => k.m('wood').box(.36, 1.2, .3, th.trim, x, 0, z).m('gold').ball(.11, 0xffc53d, x, 1.28, z), solid = (x, z0, z1) => { k.m(wm).box(.25, 1, z1 - z0, th.wall, x, 0, (z0 + z1) / 2).m('wood').box(.38, .1, z1 - z0 + .1, th.trim, x, 1, (z0 + z1) / 2).box(.34, .14, z1 - z0, th.trim, x, 0, (z0 + z1) / 2); for (let z = z0 + .2; z <= z1; z += 2.4) post(x, z); }, wall = (x, z0, z1) => { if (!door || x < 12.1 && n) return solid(x, z0, z1); solid(x, z0, 3.7); solid(x, 6.3, z1); k.m('wood').box(1.5, .06, 2.6, th.trim, x, -.03, 5).m(); };
    if (!n) { wall(12.05, -7.7, 7.5); return k.mesh(); }
    const x1 = hallEnd(n), len = x1 - 11.9, mid = (x1 + 11.9) / 2; wall(12.05, -7.7, -4.2); wall(x1 + .1, -4.1, 7.4);
    const f = K('floor'); if (i === 2 || i === 4) { f.m('tile'); for (let x = 11.9; x < x1 - .05; x += 1.5) for (let z = 0; z < 8; z++) { const w = Math.min(1.5, x1 - x); f.box(w - .015, .1, 1.455, th.floor[(Math.round((x - 11.9) / 1.5) + z) % 2], x + w / 2, -.1, -3.45 + z * 1.47); } f.m('stone').box(len, .06, 11.7, 0xd8c8c4, mid, -.1, 1.7); }
    else { for (let z = 0; z < 25; z++) { let x = 11.9, q = z * 5 % 7; while (x < x1 - .05) { const l = Math.min(x1 - x, 2.1 + ((q += 3) % 4) * .5); f.box(l - .02, .1, .465, th.floor[q % 2], x + l / 2, -.1, -3.95 + z * .48); x += l; } } f.m('wood').box(len, .05, 11.7, 0x4b332a, mid, -.1, 1.7); }
    // back wall with windows and lamps
    k.m(wm).box(len, 2.1, .25, th.wall, mid, 0, -4.25).m('wood').box(len + .3, .2, .46, th.trim, mid, 2.05, -4.22).box(len, .16, .36, th.trim, mid, 0, -4.2).box(len, .07, .34, th.trim, mid, .82, -4.2); for (let x = 12.1; x < x1; x += .42) k.m(i === 2 || i === 4 ? 'gloss' : 'stone').cyl(.13, .13, .9, th.roof, x, 1.95, -4.4, 16, PI / 2 + .3);
    for (let m = 0; m < n; m++) {
      const cx = HALL + SEC * (m + .5); k.m('wood').box(1.9, .9, .12, th.trim, cx, .98, -4.12).m('glass').box(1.7, .7, .13, 0xbfe9ff, cx, 1.08, -4.1).m('wood').box(.05, .72, .16, th.trim, cx, 1.07, -4.08); for (const q of [-1.5, 1.5]) k.m('metal').cyl(.04, .04, .16, 0x3b4a4a, cx + q, 1.5, -4.05, 12, PI / 2).m('glow').ball(.13, 0xffdf9a, cx + q, 1.5, -3.9);
      k.m('cloth').box(3.3, .025, 1.95, new T.Color(th.trim).lerp(new T.Color(0xffffff), .25).getHex(), cx, .005, 1.35).box(3, .03, 1.65, th.trim, cx, .006, 1.35);
      for (const sd of [-1, 1]) { const z = sd * 1.22; k.m('metal').cyl(.4, .46, .06, 0x3b3b45, cx, 0, z).cyl(.08, .08, .7, 0x9aa4ab, cx, .04, z).m('wood').box(1.5, .09, 1.55, th.top === 0xffffff ? 0xf6e6d8 : th.top, cx, .74, z).box(1.4, .08, 1.45, th.table, cx, .67, z).m('gloss').cyl(.05, .06, .1, 0xffffff, cx, .83, z + sd * .3).m('leaf').ball(.075, [0xff5573, 0xffffff, 0xffc23c][(m + sd + 3) % 3], cx, .98, z + sd * .3).m('gloss').cyl(.045, .05, .13, 0xb3202e, cx - .12, .83, z + sd * .12).cyl(.045, .05, .13, 0x3a2a26, cx + .12, .83, z + sd * .12); }
      for (let q = 0; q < 8; q++) { const s = SEAT(m * 8 + q), bx = s.x + s.col * .23; k.m('wood').box(.46, .06, .46, th.table, s.x, .34, s.z).box(.07, .62, .44, th.table, bx, .36, s.z); for (const u of [-.18, .18]) for (const w of [-.18, .18]) k.cyl(.028, .022, .34, th.table, s.x + u, 0, s.z + w); k.m('cloth').box(.42, .07, .42, th.trim, s.x, .39, s.z).box(.05, .34, .36, th.trim, bx - s.col * .05, .58, s.z); }
    }
    for (const [x, z] of [[x1 - .5, 6.8], [12.7, -3.6], [x1 - .5, -3.6]]) { k.m('gloss').cyl(.3, .22, .46, th.trim, x, 0, z).m('soil').cyl(.26, .26, .03, 0x734627, x, .45, z); for (let q = 0; q < 9; q++) { const a = q * .7, h = .55 + (q % 3) * .16; k.m('leaf').tube([[x, .46, z], [x + Math.sin(a) * .16, .46 + h * .8, z + Math.cos(a) * .16], [x + Math.sin(a) * .42, .46 + h * .75, z + Math.cos(a) * .42]], .035, q % 2 ? 0x4fae52 : 0x5aa84a); } }
    const g = new T.Group(); g.add(k.mesh(), f.mesh(false)); return g;
  }
  const sit = (g, on, h = .11) => { g.position.y = on ? h : 0; if (on) { g.legs[0].rotation.x = g.legs[1].rotation.x = -1.45; g.body.position.y = 0; } };
  const quality = hi => { mat.clearcoat = hi ? 1 : 0; mat.needsUpdate = true; lawns.forEach(m => m.visible = hi); lawns.hi = hi; };
  return { mat, Kit, item, itemGeo, person, hero, LOOK, DEF, forget, customer, worker, pose, station, plant, shop, extras, street, TH, tree, bush, leaves, flower, grass, part: K, conveyor, robot, harvester, autoTill, wing, sit, quality, BY };
})();
