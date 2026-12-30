/* Food Empire: draws the world, handles touch, mouse and keys, menus, saving. Rules are in sim.js, numbers and texts in data.js. */
{
const $ = id => document.getElementById(id), T = THREE, { G } = Sim, KEY = 'foodEmpire.save';
let raw = null, canSave = true; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { try { localStorage.getItem(KEY); } catch { canSave = false; } }
const old = !!raw && !(raw.v >= 3); if (old) try { localStorage.setItem(KEY + '.v' + (raw.v || 1), JSON.stringify(raw)); } catch { } // spare copy of the older game
Sim.load(raw); const opt = () => G.S.opts; opt().gfx ||= 'hi'; opt().lang ||= /^it/i.test(navigator.language || '') ? 'it' : 'en';
const tx = (path, ...a) => { let o = L[opt().lang]; for (const k of path.split('.')) o = o?.[k]; return String(o ?? path).replace(/\{(\d)\}/g, (_, n) => a[n] ?? ''); };
/* 950 $, 9.500 $, 10k $, 1,5M $ */
const fmt = (n, unit = true) => { n = Math.floor(n + 1e-6); let s; const loc = opt().lang === 'it' ? 'it-IT' : 'en-US'; if (n < 1e4) s = n.toLocaleString(loc, { useGrouping: 'always' }); else { let i = 0, v = n; const U = ['', 'k', 'M', 'B', 'T', 'Q']; while (v >= 1000 && i < 5) { v /= 1000; i++; } v = Math.floor(v * (v < 100 ? 10 : 1) + 1e-6) / (v < 100 ? 10 : 1); s = v.toLocaleString(loc) + U[i]; } return unit ? s + ' $' : s; };
const itemName = id => { const [k, r] = id.split(':'), n = tx('item.' + k); return r ? (['roll', 'drink'].includes(k) ? tx('rec.' + r) : `${n} (${tx('rec.' + r)})`) : n; };
const roleName = (i, k) => (i && L[opt().lang].barRole[k]) || tx('role.' + k);
const upName = (i, p) => p.type === 'hire' ? roleName(i, p.key) : p.type === 'rec' ? `${tx('recipe')}: ${tx('rec.' + p.key)}` : p.type === 'bot' ? tx(p.at === 'register' ? 'up.till' : 'up.bot') : `${tx('up.' + p.key)}, ${tx('level', p.lvl)}`;
const padName = k => L[opt().lang].pad[k] || tx('st.' + k), roleAt = (i, id) => tx('role.' + SHOPS[i].st.find(a => a.id === id).role);
/* What an upgrade does, in plain words with the numbers before and after. */
function explain(i, p) {
  const l = p.lvl, pc = n => Math.round(n * 100), num = n => n.toLocaleString(opt().lang === 'it' ? 'it-IT' : 'en-US', { maximumFractionDigits: 1 });
  switch (p.type) {
    case 'hire': return p.at ? tx('ex.hire', tx('role.' + p.key), tx('st.' + p.at)) : tx('ex.' + p.key);
    case 'dep': return tx('ex.dep', tx('st.' + p.at), 8 + 6 * (l - 1), 8 + 6 * l); case 'spd': return tx('ex.spd', pc(1 + .35 * (l - 1)), pc(1 + .35 * l)); case 'reg': return tx('ex.reg', pc(1 + .3 * (l - 1)), pc(1 + .3 * l));
    case 'bot': return p.at === 'register' ? tx('ex.till') : tx('ex.bot', roleAt(i, p.at)); case 'rec': return tx('ex.rec', fmt(Sim.priceOf(i, p.key)));
  }
  if (p.key === 'mac') return l === 1 ? tx('ex.mac1') : tx('ex.mac', pc(1 + .4 * (l - 2)), pc(1 + .4 * (l - 1))); if (p.key === 'pri') return tx('ex.pri', pc(1 + .35 * (l - 1)), pc(1 + .35 * l)); if (p.key === 'exp') return tx('ex.exp', 8 * (l - 1), 8 * l);
  const d = l - 1 - Sim.lvl(i, 'cli'); return tx('ex.cli', num(Sim.perMin(i, d)), num(Sim.perMin(i, d + 1)));
}
/* Names, explanations and reasons for everything on the hotel side */
const hName = id => { const [a, x, y, l] = id.split(':'); return id === 'bar' || id === 'rec' ? tx('up2.' + id) : a === 'fl' ? tx('up2.fl', x) : a === 'room' ? tx('up2.room', ROOM(+x).n) : a === 'f' ? `${tx('piece.' + y)} (${L[opt().lang].q[l]})` : a === 'lob' ? tx('lobby.' + x) : tx('up2.' + x, y) + (/spd|ads/.test(x) ? `, ${tx('level', y)}` : ''); };
const hWhy = id => { const [a, x, y, l] = id.split(':'), pc = n => Math.round(n * 100), S = Sim; if (a === 'fl') return tx('ex2.fl'); if (a === 'room') return tx('ex2.room', fmt(S.nightPrice({ lv: { bed: 1, bath: 0, desk: 0, light: 0, decor: 0 } }))); if (a === 'f') { const q = G.S.hotel.rooms[x]; return q ? tx('ex2.piece', fmt(S.nightPrice(q)), fmt(S.nightPrice(q, 1))) : ''; } if (a === 'lob') return tx('ex2.lob'); if (/spd/.test(x)) return tx('ex2.' + x, pc(1 + .4 * (y - 1)), pc(1 + .4 * y)); if (x === 'ads') { const n = y - 1 - S.hl('st:ads'), f = v => (60 / S.arrive(v)).toLocaleString(opt().lang, { maximumFractionDigits: 1 }); return tx('ex2.ads', f(n), f(n + 1)); } return tx('ex2.' + (x || id)); };
const hNeed = o => o.need && tx(o.need[0], o.need[1]);
const planName = p => p.id ? (/^f:/.test(p.id) ? `${tx('roomN', ROOM(+p.id.split(':')[1]).n)}: ` : '') + hName(p.id) : upName(p.i, p.p) + (p.p.at ? ` · ${tx('st.' + p.p.at)}` : '');
const needs = (i, p) => tx('ex.need', upName(i, SHOPS[i].seq.find(q => q.id === p.req)));
const skillEx = (k, l) => { const v = { move: n => 100 + 16 * n, carry: n => 4 + 2 * n, hand: n => 100 + 30 * n, reach: n => Math.round((.95 + .3 * n) / .95 * 100), dbl: n => 8 * n, tips: n => 100 + 50 * n }[k]; return tx('sx.' + k, v(l), v(l + 1)); };

/* ---------- renderer ---------- */
let ren; try { ren = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { $('ist').textContent = tx('noGL'); $('go').remove(); throw new Error('no WebGL'); }
/* Khronos-style neutral tone curve: keeps the bright food colours, rolls off only the highlights */
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; float x = min(color.r, min(color.g, color.b)); float o = x < .08 ? x - 6.25 * x * x : .04; color -= o; float p = max(color.r, max(color.g, color.b)); if (p < .76) return color; float d = .24, n = 1. - d * d / (p + d - .76); color *= n / p; float g = 1. - 1. / (.15 * (p - n) + 1.); return mix(color, vec3(n), g); }');
ren.toneMapping = T.CustomToneMapping; ren.toneMappingExposure = 1;
/* a small sky-and-lamps studio, used for reflections on metal, glaze and varnish */
const env = (() => { const s = new T.Scene(), sky = new T.Mesh(new T.SphereGeometry(20, 32, 20), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float h = p.y; vec3 c = mix(vec3(1.0,.86,.68), vec3(.5,.74,1.1), smoothstep(0.,.75,h)); c = mix(c, vec3(.36,.27,.18), smoothstep(.04,-.12,h)); gl_FragColor = vec4(c * .95, 1.); }' })); s.add(sky);
  for (const [x, y, z, w, h, v] of [[-9, 11, 8, 7, 4, 9], [10, 9, 6, 3, 6, 4.5], [0, 14, -8, 12, 2, 5], [-13, 4, -6, 2, 5, 3]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * .95, v * .86), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } const g = new T.PMREMGenerator(ren), tm = ren.toneMapping; const t = g.fromScene(s, .02).texture; g.dispose(); return t; })();
const icons = {}; // product pictures, photographed from the game's own 3D models
{ const sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 10); sc.environment = env; sc.add(new T.HemisphereLight(0xffffff, 0xd8b08a, 1.2)); const d = new T.DirectionalLight(0xffffff, 2); d.position.set(1, 3, 2); sc.add(d); ren.setPixelRatio(1); ren.setSize(112, 112);
  const ids = ['coin']; for (const s of SHOPS) { let withR = false; for (const a of s.st) { withR ||= !!a.rs; withR ? s.recipes.forEach(([r]) => ids.push(a.out + ':' + r)) : ids.push(a.out); } }
  const box = new T.Box3(), v = new T.Vector3(), ctr = new T.Vector3(); for (const id of ids) { const m = Models.item(id); sc.add(m); box.setFromObject(m); box.getCenter(ctr); const r = box.getSize(v).length() / 2; cam.position.set(.35, .75, 1).setLength(r / Math.sin(.25)).add(ctr); if (id === 'coin') cam.position.set(ctr.x, ctr.y, 1.1); cam.near = .1; cam.updateProjectionMatrix(); cam.lookAt(ctr); ren.render(sc, cam); icons[id] = ren.domElement.toDataURL(); sc.remove(m); } }
const img = id => `<img alt="" src="${icons[id]}">`;
$('coin').src = icons.coin;
const small = Math.min(innerWidth, innerHeight) < 600; let ratio = Math.min(devicePixelRatio || 1, small ? 2 : 1.75); ren.setPixelRatio(ratio); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; $('stage').prepend(ren.domElement);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 160); scene.background = new T.Color(0x9bd05d);
scene.environment = env; scene.add(new T.HemisphereLight(0xfff3e0, 0x9a7c62, .75)); const sun = new T.DirectionalLight(0xffe2b4, 3.1); sun.castShadow = true; sun.shadow.radius = 3; sun.shadow.mapSize.setScalar(small ? 2048 : 3072); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
scene.add(Models.street());
const plain = (c, o = 1) => new T.MeshBasicMaterial({ toneMapped: false, color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 });
const waterMat = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n), W = [[1, 2, .9], [3, 1, 1.7], [2, 5, 2.6], [5, 3, .4], [7, 4, 1.1], [4, 9, 3], [11, 6, 2]], q = Math.PI * 2 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 0, b = 0; for (const [u, v, f] of W) { const k = Math.cos((u * i + v * j) * q + f) / Math.hypot(u, v); a += k * u * .3; b += k * v * .3; } const l = Math.hypot(a, b, 2.4), o = (j * n + i) * 4; d.data[o] = 127.5 + a / l * 127; d.data[o + 1] = 127.5 + b / l * 127; d.data[o + 2] = 127.5 + 2.4 / l * 127; d.data[o + 3] = 255; } x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(9, 6); return new T.MeshPhysicalMaterial({ color: 0x1f9dbd, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, normalMap: t, normalScale: new T.Vector2(.55, .55), clearcoatNormalMap: t, clearcoatNormalScale: new T.Vector2(.3, .3) }); })();
const water = new T.Mesh(new T.PlaneGeometry(60, 40, 40, 26), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(-34.75, -.45, 1); /* left of the sushi floor */ const water2 = water.clone(); water2.position.set(-2.5, -.46, -28.2); scene.add(water, water2);
{ const bank = Models.Kit; const k = new bank(); k.m('grass').box(34, .5, 8, 0x86bf5e, -21.7, -.6, 14).m('stone').box(34, .5, 5, 0xe9d3b0, -21.7, -.585, 10); { const m = k.mesh(false); m.position.y = -.05; scene.add(m); } }

globalThis.foodEmpireView = { ren, cam, scene, zoom: 1 }; // for checking speed and close-ups
/* The player's character belongs to this phone: it has its own place, so restarting or moving a game never changes it. */
const MEKEY = 'foodEmpire.me', cleanName = n => [...String(n ?? '').replace(/[<>&"`\\\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 14).join(''), esc = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function goodLook(o) { const l = { ...Models.DEF }; if (o.sex === 'f') l.sex = 'f'; for (const k in Models.LOOK) if (Number.isInteger(o[k]) && o[k] >= 0 && o[k] < Models.LOOK[k].length) l[k] = o[k]; return { ...l, name: cleanName(o.name) }; }
function loadMe() { try { const o = JSON.parse(localStorage.getItem(MEKEY)); const l = o && goodLook(o); return l && l.name ? l : null; } catch { return null; } }
/* ---------- shops in the scene ---------- */
const views = SHOPS.map((d, i) => { const g = new T.Group(); g.position.x = d.X; scene.add(g); return { i, g, st: {}, workers: {}, sig: {}, built: null }; });
function signTex(s, color) { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); x.fillStyle = color; x.beginPath(); x.roundRect ? x.roundRect(4, 4, 1016, 152, 44) : x.rect(4, 4, 1016, 152); x.fill(); x.lineWidth = 9; x.strokeStyle = '#ffc23c'; x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 100; do x.font = `700 ${f}px Fredoka, "Trebuchet MS", sans-serif`; while (x.measureText(s).width > 930 && (f -= 4)); x.fillText(s, 512, 86); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const shopSign = i => signTex(tx('shop.' + SHOPS[i].id), Models.TH[i].sign);
function build(v) {
  const S = G.S.shops[v.i], d = SHOPS[v.i]; if (v.built !== S.open) {
    v.g.clear(); v.built = S.open; v.st = {}; v.workers = {}; v.robots = {}; v.sig = {}; v.ex = v.conv = v.wing = v.till = null; v.lv = v.we = '';
    v.sign = new T.Mesh(new T.PlaneGeometry(6.8, 1.06), new T.MeshBasicMaterial({ transparent: true, toneMapped: false })); v.g.add(v.sign);
    if (S.open) {
      const base = Models.shop(v.i); v.g.add(base); v.sign.position.set(3.7, 3.35, -7.9); v.sign.rotation.x = -.35;
      for (const s of [...d.st, REG, COUNTER]) { const m = base.st[s.id]; m.position.set(s.x, 0, s.z); v.g.add(m); m.stock = new T.Group(); m.add(m.stock); v.st[s.id] = m; if (s.field) { m.plants = []; for (let k = 0; k < 6; k++) { const p = Models.plant(s.out); p.position.set((k % 3 - 1) * 1.45, .16, k < 3 ? -.72 : .72); m.add(p); m.plants.push(p); } } }
      const b = new Models.Kit().cyl(.34, .28, .62, 0x7d8a90, 0, 0, 0).ring(.33, .02, 0xdfe7ec, 0, .5, 0).ring(.3, .02, 0xdfe7ec, 0, .15, 0).cyl(.37, .37, .06, 0x55636a, 0, .62, 0).ball(.33, 0x55636a, 0, .67, 0, 1, .3, 1).ring(.08, .02, 0xdfe7ec, 0, .77, 0, 0).mesh(); b.position.set(BIN.x, 0, BIN.z); v.g.add(b);
    } else { const m = HotelView.site(26.5 - SHOPS[v.i].X, 42.9 - SHOPS[v.i].X); v.g.add(m); v.sign.visible = false; }
    v.sign.material.map = shopSign(v.i);
  }
  if (!S.open) return;
  if (v.ex) { v.g.remove(v.ex); v.ex.geometry.dispose(); } v.ex = Models.extras(v.i, { pri: Sim.lvl(v.i, 'pri'), cli: Sim.lvl(v.i, 'cli') }); if (v.ex) v.g.add(v.ex);
  const mac = Sim.lvl(v.i, 'mac'), exp = Sim.lvl(v.i, 'exp'), RC = [0xe8503a, 0x2f9c8c][v.i], next = v.i ? G.S.hotel.rec : G.S.shops[1].open, wk = exp + '/' + next, gone = r => r === 'cashier' ? Sim.bot(v.i, 'register') : r !== 'manager' && d.st.some(a => a.role === r && Sim.bot(v.i, a.id));
  if (v.we !== wk) { v.we = wk; if (v.wing) { v.g.remove(v.wing); v.wing.traverse(o => o.geometry?.dispose()); } v.wing = Models.wing(v.i, exp, next); v.g.add(v.wing); }
  if (mac && v.lv !== mac + '/' + exp) { v.lv = mac + '/' + exp; if (v.conv) { v.g.remove(v.conv); v.conv.children.forEach(o => o.geometry?.dispose()); } v.conv = Models.conveyor(v.i, mac, exp); v.g.add(v.conv); v.goods = new T.Group(); v.conv.add(v.goods); v.st.counter.stock.position.y = .08; }
  for (const r in v.workers) if (gone(r)) { v.g.remove(v.workers[r]); delete v.workers[r]; }
  for (const s of d.st) if (Sim.bot(v.i, s.id) && !v.robots[s.id]) { // a robot takes one worker's place
    const b = Sim.robotSpot(s), m = s.field ? Models.harvester(RC) : Models.robot(RC, 2); if (s.field) m.position.set(s.x, 0, s.z); else { m.position.set(b.x, s.id === 'pier' ? -.02 : 0, b.z); m.w = s.id === 'pier' ? [[-1.5, .35, .3], [1.3, 1, -.8]] : s.src ? [[-1.15, 1, 0], [-.75, 1.1, -.35]] : b.z > -7 ? [[-.9, 1.25, .95], [0, 1.45, .95], [.9, 1.25, .95]] : [[-.92, 1.25, 1.55], [0, 1.5, 1.45], [.92, 1.25, 1.55]]; } v.g.add(m); v.robots[s.id] = m;
  }
  if (Sim.bot(v.i, 'register') && !v.till) { v.till = Models.autoTill(RC); v.till.position.set(1.35, 0, 1.75); v.g.add(v.till); }
  for (const [r] of d.hires) if (r !== 'carrier' && !gone(r) && Sim.has(v.i, 'h:' + r) && !v.workers[r]) { const s = r === 'cashier' ? REG : r === 'manager' ? { wx: -.9, wz: 1.8, wr: 0 } : d.st.find(a => a.role === r), p = Models.worker(r, v.i); p.position.set(s.wx, 0, s.wz); p.rotation.y = s.wr; p.job = r === 'cashier' ? 'register' : s.id; v.g.add(p); v.workers[r] = p; }
}
build(views[0]); // the rest is built when you get near it
/* ---------- the hotel in the scene ---------- */
const HV = { rec: null, recKey: '', floors: [], keys: [], rooms: [] };
function buildHotel() {
  const h = G.S.hotel, key = h.rec + LOBBY.filter(l => h.b['lob:' + l]).join() + opt().lang;
  if (HV.recKey !== key) { HV.recKey = key; if (HV.rec) { scene.remove(HV.rec); HV.rec.traverse(o => o.geometry?.dispose()); } HV.rec = h.rec ? HotelView.reception(h.b) : new T.Group().add(HotelView.site(REC.x0, REC.x1)); if (h.rec) { const m = new T.Mesh(new T.PlaneGeometry(6, .94), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, map: signTex('Hotel', '#7a3b2a') })); m.position.set(48.9, 3.3, -7.85); m.rotation.x = -.35; HV.rec.add(m); } scene.add(HV.rec); }
  for (let f = 1; f <= 2; f++) { const k2 = h.floors >= f ? h.rooms.map(q => +!!q).join('') + f : ''; if (HV.keys[f] === k2) continue; HV.keys[f] = k2; if (HV.floors[f]) { scene.remove(HV.floors[f]); HV.floors[f] = null; HV.rooms.forEach((r, k) => { if (r && ROOM(k).f === f) HV.rooms[k] = null; }); } if (k2) { const g = HotelView.floor(f, h.rooms); g.position.y = f * FH; scene.add(g); HV.floors[f] = g; } }
  h.rooms.forEach((q, k) => { if (!q) return; const key = JSON.stringify(q.lv), m = ROOM(k); let r = HV.rooms[k]; if (r?.key === key) return; if (r) { r.g.parent?.remove(r.g); r.g.traverse(o => o.geometry && o !== r.mess && o.geometry.dispose()); } r = HV.rooms[k] = { key, g: HotelView.room(k, q), mess: HotelView.mess() }; r.g.add(r.mess); r.g.position.set(m.cx, 0, m.cz); HV.floors[m.f].add(r.g); });
}
buildHotel();
const inScene = p => (scene.add(p), p), custV = new Map(), carrV = new Map(), guestV = new Map(), maidV = new Map(); let clerk = null;
let me = loadMe(), hero = inScene(Models.hero(me || undefined));
const baseY = () => G.S.f * FH;
const arrow = new T.Mesh(new T.ConeGeometry(.3, .6, 28), new T.MeshPhysicalMaterial({ color: 0xffb92e, metalness: .4, roughness: .2, clearcoat: 1, emissive: 0x6a4000 })); arrow.rotation.x = Math.PI; scene.add(arrow);
/* particles */
const PN = 180, parts = Array.from({ length: PN }, () => ({ l: 0 })), pm = new T.InstancedMesh(new T.SphereGeometry(.085, 10, 8), new T.MeshStandardMaterial({ roughness: .35 }), PN); pm.frustumCulled = false; for (let i = 0; i < PN; i++) pm.setColorAt(i, new T.Color(1, 1, 1)); scene.add(pm); let pi = 0; const M4 = new T.Matrix4(), Q = new T.Quaternion(), V1 = new T.Vector3(), V2 = new T.Vector3(), E = new T.Euler(), CO = new T.Color();
function puff(x, y, z, c, o = {}) { const p = parts[pi]; Object.assign(p, { x, y, z, b: y > FH ? Math.floor(y / FH) * FH : 0, vx: (Math.random() - .5) * (o.s ?? 4), vy: (o.up ?? 4) * (.6 + Math.random() * .6), vz: (Math.random() - .5) * (o.s ?? 4), g: o.g ?? 11, l: o.l ?? .9, m: o.l ?? .9, k: o.k ?? 1 }); pm.setColorAt(pi, CO.setHex(c)); pm.instanceColor.needsUpdate = true; pi = (pi + 1) % PN; }
const burst = (x, y, z, cs, n, o) => { for (let i = 0; i < n; i++) puff(x, y, z, cs[i % cs.length], o); };
function particles(dt) { for (let i = 0; i < PN; i++) { const p = parts[i]; if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const b = (p.b || 0) + .05; if (p.y < b && p.g > 0) { p.y = b; p.vy *= -.3; } } const s = p.l > 0 ? Math.min(1, p.l / p.m * 2) * p.k : 0; M4.compose(V1.set(p.x || 0, p.y || 0, p.z || 0), Q.setFromEuler(E.set(p.l * 5, p.l * 4, 0)), V2.setScalar(s)); pm.setMatrixAt(i, M4); } pm.instanceMatrix.needsUpdate = true; }

/* ---------- keeping the picture in step with the rules ---------- */
function stack(g, ids, place) { g.clear(); ids.forEach((id, k) => { const m = Models.item(id); place(m, k); g.add(m); }); }
const expand = (o, max) => { const out = []; for (const id in o) for (let k = 0; k < o[id] && out.length < max; k++) out.push(id); return out; };
function stocks(v) {
  const S = G.S.shops[v.i], d = SHOPS[v.i];
  for (const s of d.st) { const b = S.st[s.id], m = v.st[s.id], sig = JSON.stringify([b.in, b.out]); if (m.plants) m.plants.forEach((p, k) => { const q = b.plots[k]; p.visible = q >= 0; p.scale.set(1, Math.max(.12, q), 1); });
    if (v.sig[s.id] === sig) continue; v.sig[s.id] = sig; m.stock.clear();
    const lay = (ids, x, y, z) => ids.forEach((id, k) => { const o = Models.item(id); o.position.set(x + (k % 2 - .5) * .36, y + (k >> 2) * .19, z + ((k >> 1) % 2 - .5) * .46); o.scale.setScalar(.85); m.stock.add(o); });
    if (s.src) lay(expand(b.out, 14), s.field ? 2.7 : s.id === 'pier' ? 0 : .95, s.field ? 0 : s.id === 'pier' ? .3 : s.id === 'butcher' ? .9 : .3, s.field ? .6 : 0); else { lay(expand(b.in, 12), -.92, .84, 0); lay(expand(b.out, 12), .92, .84, 0); } }
  const sig = JSON.stringify(S.counter); if (v.sig.c !== sig) { v.sig.c = sig; const g = v.st.counter.stock; g.clear(); d.recipes.forEach(([r], k) => { const n = Math.min(6, S.counter[d.final + ':' + r] || 0), w = 4.4 / d.recipes.length; for (let j = 0; j < n; j++) { const o = Models.item(d.final + ':' + r); o.position.set(-2.2 + w * (k + .5) + (j % 2 - .5) * Math.min(.5, w * .1), .84 + (j >> 1) * .22, (j % 2 - .5) * .4); o.scale.setScalar(.9); g.add(o); } }); }
}
const turn = (g, r, k) => { let d = r - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * k; };
const carrySig = new WeakMap(); function carry(p, hands) { const s = hands.join(); if (carrySig.get(p) === s) return; carrySig.set(p, s); stack(p.stack, hands, (m, k) => { m.position.set(hands.length > 6 ? (k % 2 - .5) * .36 : 0, (hands.length > 6 ? k >> 1 : k) * .2, 0); m.scale.setScalar(.95); }); }
/* goods riding the conveyor */
function belt(v, dt, run) { const d = SHOPS[v.i], S = G.S.shops[v.i], g = v.goods; if (run) v.conv.scroll(Sim.beltSpeed(v.i) * dt); let n = 0; for (const a of d.st) for (const o of S.st[a.id].belt) { let m = g.children[n]; if (!m) { m = Models.item(o.id); g.add(m); } const q = Sim.line(v.i, a, o.id), p = Sim.along(q, o.d); if (m.iid !== o.id) { m.geometry = Models.itemGeo(o.id); m.iid = o.id; } m.visible = true; m.position.set(p[0], Models.BY + .015, p[1]); n++; } for (; n < g.children.length; n++) g.children[n].visible = false; }
let clock = 0, ambient = 0;
const nearX = (x, m) => Math.abs(x - focus.x) < m;
function people(dt) {
  const S = G.S; hero.visible = !(G.lift > 0); hero.position.set(S.x, baseY(), S.z); turn(hero, G.face, .3); carry(hero, S.hands); Models.pose(hero, dt, G.moving, S.hands.length > 0, ['work', 'farm', 'serve'].includes(G.busy), 1 + .1 * S.skills.move);
  const live = new Set(), low = S.f && light;
  SHOPS.forEach((d, i) => { if (!S.shops[i].open) return; const cx = G.ctx[i];
    for (const c of cx.cust) { live.add(c); let p = custV.get(c); if (!p) { p = inScene(Models.customer(c.look, c.vip)); p.rotation.y = c.r; custV.set(c, p); } p.visible = nearX(c.x, 30) && !low; if (p.food) p.food.visible = p.visible; if (!p.visible) { p.position.set(c.x, 0, c.z); continue; } p.position.set(c.x, 0, c.z); turn(p, c.r, .2); if (c.st === 'out' && c.seat == null && c.bs == null && !p.bag) { p.bag = 1; carry(p, Array(Math.min(3, c.qty)).fill(d.final + ':' + c.rec)); }
      const stool = c.bs != null && !c.mv && c.st !== 'out', seated = c.st === 'sit' || (c.st === 'eat' && !stool); Models.pose(p, dt, c.mv, !!p.bag, c.st === 'eat'); Models.sit(p, seated || stool, stool ? .3 : .11);
      if (c.seat != null || c.bs != null) { if (!p.food) { p.food = new T.Group(); scene.add(p.food); } const on = seated || stool, n = on ? c.got : 0; while (p.food.children.length < n) { const m = Models.item(d.final + ':' + c.rec), e = p.food.children.length; if (stool) m.position.set(c.x + (e % 2 - .5) * .24 * Math.min(1, n - 1), .86, 2.1); else { const q = SEAT(c.seat); m.position.set(d.X + q.px + (e % 2) * q.col * .06, .84 + e * .16, q.pz); } p.food.add(m); } if (!on && p.food.children.length) p.food.clear(); if (c.st === 'eat' && !stool) p.food.children.forEach(m => m.scale.setScalar(Math.max(.15, Math.min(1, c.eat / 4)))); } }
    for (const c of cx.carr) { live.add(c); let p = carrV.get(c); if (!p) { p = inScene(Models.worker('carrier', i)); carrV.set(c, p); } p.visible = !low; p.position.set(c.x, 0, c.z); turn(p, c.r, .3); carry(p, c.hands); Models.pose(p, dt, c.mv, c.hands.length > 0, false); } });
  for (const V of [custV, carrV]) for (const [c, p] of V) if (!live.has(c)) { scene.remove(p); if (p.food) scene.remove(p.food); V.delete(c); }
  for (const v of views) { const dx = focus.x - v.g.position.x, m = light ? 8 : whole() ? 26 : 15, near = !low && dx > (v.i ? -5 : -13) - m && dx < (v.i ? 12 : 26) + m; v.g.visible = near; if (near && v.built === null) build(v); if (!near || !v.built) continue; const wk = G.ctx[v.i].wk || {}, mine = S.cur === v.i && !S.f;
    for (const r in v.workers) { const p = v.workers[r]; Models.pose(p, dt, false, false, !!wk[p.job]); }
    for (const id in v.st) { const m = v.st[id]; if (!m.anim) continue; const b = S.shops[v.i].st[id], on = wk[id] || (mine && G.act && G.act.id === id && G.busy === 'work') || b?.soak.length > 0; if (on) m.busyT = .25; else m.busyT -= dt; m.anim(clock, m.busyT > 0); }
    for (const id in v.robots) { const m = v.robots[id], on = !!wk[id]; if (m.anim) { m.anim(clock, on); continue; } const n = m.w.length, t = clock * 1.6 + id.length, w = on ? m.w[Math.floor(t) % n] : m.w[n - 1]; m.reachTo(w[0], w[1] + (on ? (t % 1 < .45 ? .4 : 0) : .45), w[2], Math.min(1, dt * (on ? 9 : 2))); }
    if (v.conv) belt(v, dt, true);
    stocks(v); }
  hotelPeople(dt);
}
function hotelPeople(dt) {
  const S = G.S, h = S.hotel, low = S.f && light; HV.rec.visible = !low && focus.x > (light ? 28 : 18) - (whole() ? 14 : 0); for (let f = 1; f <= 2; f++) if (HV.floors[f]) HV.floors[f].visible = S.f === f;
  const seen = f => f === 0 ? !low && focus.x > 18 : f === S.f;
  for (const c of G.guests) { let p = guestV.get(c); if (!p) { p = inScene(Models.customer(c.look, c.vip)); p.rotation.y = c.r; p.bag = HotelView.bag(c.look); p.bag.position.set(.42, 0, -.12); p.add(p.bag); guestV.set(c, p); } p.visible = seen(c.f) && !c.hide; const sleep = c.st === 'sleep'; if (sleep) { p.rotation.set(-Math.PI / 2, 0, 0); p.position.set(c.x, c.f * FH + .54, c.z + .52); p.bag.visible = false; Models.pose(p, 0, false, false, false); p.legs.forEach(l => l.rotation.x = 0); p.arms.forEach(a => a.rotation.x = 0); } else { p.rotation.x = 0; p.bag.visible = true; p.position.set(c.x, c.f * FH, c.z); turn(p, c.r, .2); if (p.visible) Models.pose(p, dt, c.mv, false, false); } }
  for (const [c, p] of guestV) if (!G.guests.includes(c)) { scene.remove(p); guestV.delete(c); }
  G.hk.forEach((o, n) => { let p = maidV.get(o); if (!p) { p = inScene(HotelView.maid(n)); maidV.set(o, p); } p.visible = seen(o.f) && !o.hide; p.position.set(o.x, o.f * FH, o.z); turn(p, o.busy ? clock * 2 : o.r, .2); if (p.visible) Models.pose(p, dt, o.mv, false, o.busy); }); for (const [o, p] of maidV) if (!G.hk.includes(o)) { scene.remove(p); maidV.delete(o); }
  if (h.b['st:recep'] && !clerk) { clerk = inScene(HotelView.clerk()); clerk.position.set(DESK.x - .7, 0, DESK.z - 1); } if (clerk) { clerk.visible = !!h.b['st:recep'] && HV.rec.visible; Models.pose(clerk, dt, false, false, !!G.wk2); }
  HV.rooms.forEach((r, k) => { if (r) r.mess.visible = !!h.rooms[k]?.dirty; });
}
function atmosphere(dt) {
  const w = water.geometry.attributes.position; if (Math.abs(focus.x) < 34) { for (let i = 0; i < w.count; i++) w.setZ(i, Math.sin(clock * 1.4 + w.getX(i) * .9 + w.getY(i) * .6) * .09); w.needsUpdate = true; } waterMat.normalMap.offset.set(clock * .012, clock * .02);
  ambient -= dt; if (ambient > 0) return; ambient = .22; const R = Math.random; if (focus.x < 28 && !G.S.f) puff(-13 + R() * 25, 4.1, -9 + R() * 12, 0xffb9d2, { s: 1.4, up: -.3, g: .35, l: 5, k: .8 });
  if (G.S.hotel.b['lob:fountain'] && !G.S.f && focus.x > 36) for (let q = 0; q < 3; q++) puff(53.6, 1.5, 3.8, 0xbfeefa, { s: 1.6, up: 1.8, g: 6, l: .7, k: .5 }); if (G.S.f) for (const c of G.guests) if (c.st === 'sleep' && c.f === G.S.f && R() < .12) puff(c.x + .3, c.f * FH + 1.2, c.z - .7, 0xffffff, { s: .3, up: .7, g: 0, l: 1.6, k: .9 });
}

/* ---------- camera ---------- */
const focus = new T.Vector3(G.S.x, 0, G.S.z), lean = new T.Vector3(), dirStd = new T.Vector3(0, .79, .61).normalize(); let dist = 20, ppu = 40; const whole = () => opt().view === 'all';
function camera(dt, snap) {
  const S = G.S, W = innerWidth, H = innerHeight, asp = W / H; let tx0, tz0, td;
  if (whole()) { const th = Math.tan(cam.fov * Math.PI / 360), e = Sim.lvl(0, 'exp'), [a, b] = S.f ? [28.8, 58] : G.zone === 2 ? [42.5, 58.5] : G.zone === 1 ? [25.5, 44] : [-13, e ? hallEnd(e) + .5 : 13]; tx0 = (a + b) / 2; tz0 = -.6; td = Math.max((b - a) / 2 / (th * asp) * (asp < 1 ? 1.06 : 1.12) + (asp < 1 ? 0 : 5), 11.5 / th * .92); }
  else { const g = goalNow; const on = opt().follow && g && g.id && !G.input.on && g.pos; const dx = on ? g.pos.x - S.x : 0, dz = on ? g.pos.z - S.z : 0, m = Math.hypot(dx, dz) || 1, k = on ? Math.min(3.2, m * .4) / m : 0; lean.lerp(V1.set(dx * k, 0, dz * k), snap ? 1 : Math.min(1, dt * 1.8)); tx0 = S.x + lean.x; tz0 = S.z + lean.z + .4; td = (asp < .8 ? 28 : 25) * foodEmpireView.zoom; }
  const k = snap ? 1 : 1 - Math.exp(-dt * 5); focus.x += (tx0 - focus.x) * k; focus.z += (tz0 - focus.z) * k; focus.y += (baseY() - focus.y) * k; dist += (td - dist) * k; cam.position.copy(dirStd).multiplyScalar(dist).add(focus); cam.lookAt(focus); cam.updateMatrixWorld(); ppu = H / 2 / Math.tan(cam.fov * Math.PI / 360) / dist;
  const r = Math.min(24, dist * .72), sc = sun.shadow.camera; if (Math.abs(sc.right - r) > 1) { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix(); } const q = v => Math.round(v * 4) / 4; sun.target.position.set(q(focus.x), q(focus.y), q(focus.z)); sun.position.set(q(focus.x) - 11, q(focus.y) + 24, q(focus.z) + 9);
}
function size() { ren.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); camera(0, true); mkSize(); } addEventListener('resize', size);

/* ---------- labels over the world ---------- */
const labs = new Map(), lroot = $('labels'); let labT = 0; const vis = new Set();
function lab(key, x, y, z, cls, html, go, fresh) {
  let l = labs.get(key); if (!l) { const e = document.createElement('div'); e.innerHTML = '<div></div>'; lroot.append(e); l = { e, b: e.firstChild, h: '', c: null }; labs.set(key, l); }
  if (html !== null && l.h !== html) { l.b.innerHTML = html; l.h = html; } if (l.c !== cls) { l.e.className = 'lb ' + cls; l.c = cls; } if (go) l.e.dataset.go = go;
  l.p = [x, y, z]; vis.add(key);
}
function placeLabels() { const W = innerWidth, H = innerHeight; for (const [k, l] of labs) { const [x, y, z] = l.p, wide = l.c.includes(' near'); V1.set(x, y, z).project(cam); const sx = (V1.x + 1) / 2 * W, sy = (1 - V1.y) / 2 * H, on = sx > -60 && sx < W + 60 && sy > 0 && sy < H + 40; if (l.on !== on) { l.on = on; l.e.style.display = on ? '' : 'none'; } if (on) l.e.style.transform = `translate(${(wide ? Math.max(130, Math.min(W - 130, sx)) : sx).toFixed(1)}px,${sy.toFixed(1)}px)`; } }
const bar = f => `<div class="bar"><i style="width:${Math.round(f * 100)}%"></i></div>`;
const chip = ref => { const o = ref[0] === 'H' ? Sim.offer(ref.slice(2)) : (() => { const [i, k] = ref.split('|'), p = Sim.padNext(+i, k); return p && !Sim.locked(+i, p) ? { can: G.S.money >= Sim.cost(p), need: null, done: false } : { done: true }; })(); return o.done || o.need || !o.can ? '' : `<b class="up" data-go="up:${ref}"><svg viewBox="0 0 24 24"><path d="M12 3l8 9h-5v8H9v-8H4z"/></svg></b>`; };
function shopLabels(i) {
  const S = G.S, d = SHOPS[i], s = S.shops[i], X = d.X, g = goalNow, mini = ppu < 24 ? ' mini' : '', tiny = mini && innerWidth < 640, cls = id => (g && g.id === id && g.shop === i ? 'goal' : '') + mini, K = 's' + i, go = id => `at:${i}:${id}`;
  for (const a of d.st) {
    const b = s.st[a.id], bits = []; if (a.in) for (const k of a.in) bits.push(img(Object.keys(b.in).find(x => Sim.kind(x) === k) || [k, k + ':' + d.recipes[0][0]].find(x => icons[x])) + Sim.kindCount(b.in, k)); const o = Sim.outLoad(b), oi = Object.keys(b.out)[0] || b.soak[0]?.id || [a.out, a.out + ':' + d.recipes[0][0]].find(x => icons[x]);
    const me = G.act === a && a.src && G.busy === 'work', p = me ? G.pp.p : b.p;
    lab(K + a.id, X + a.x, 2.35, a.z - (a.src ? .6 : .2), cls(a.id), `<div class="tag">${tx('st.' + a.id)}${chip(i + '|' + a.id)}<small>${bits.length ? bits.join(' ') + ' › ' : ''}${img(oi)}${o}${tiny ? '' : '/' + Sim.cap(i, a.id)}</small>${bar(Math.min(1, p))}</div>`, go(a.id)); }
  lab(K + 'reg', X + REG.x - .2, 1.95, REG.z, cls('register'), `<div class="tag">${tx('st.register')}${chip(i + '|register')}<small>${img('coin')}${fmt(s.till)}</small></div>`, go('register'));
  lab(K + 'cou', X + COUNTER.x + 1.3, 2.1, COUNTER.z - .4, cls('counter'), `<div class="tag">${tx('st.counter')}${chip(i + '|counter')}<small>${Sim.recipes(i).map(([r]) => img(d.final + ':' + r) + (s.counter[d.final + ':' + r] || 0)).slice(0, innerWidth < 600 || mini ? 4 : 9).join(' ')}</small></div>`, go('counter'));
  if (!mini && S.hands.length) lab(K + 'bin', X + BIN.x, 1.1, BIN.z, cls('bin'), `<div class="tag">${tx('st.bin')}${G.act === BIN ? `<small>${tx('tapBin')}</small>` : ''}</div>`, go('bin'));
  for (const c of G.ctx[i].cust) if ((c.st === 'q' && (c.slot === 0 || ppu > 34)) || (c.st === 'sit' && !tiny)) lab('c' + c.id, c.x, c.st === 'sit' ? 1.85 : c.bs != null ? 2.15 : 2, c.z, 'cu', `<div class="bub${c.vip ? ' vip' : ''}">${img(d.final + ':' + c.rec)}${c.qty - c.got}</div>`);
}
/* ---------- character maker ---------- */
let making = null; const MK = {}; // MK: its own little stage
function mkStage() {
  if (MK.s) return; const s = MK.s = new T.Scene(), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), g = x.createRadialGradient(256, 200, 20, 256, 230, 400); g.addColorStop(0, '#ffe08a'); g.addColorStop(.5, '#f79a4a'); g.addColorStop(1, '#d8432c'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); s.background = new T.CanvasTexture(c); s.background.colorSpace = T.SRGBColorSpace;
  s.environment = env; s.add(new T.HemisphereLight(0xfff3e0, 0xb06a4a, 1.1)); const l = new T.DirectionalLight(0xffe8c8, 3); l.position.set(-3, 6, 5); l.castShadow = true; l.shadow.mapSize.setScalar(1024); Object.assign(l.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2, near: 1, far: 16 }); l.shadow.bias = -.0008; l.shadow.normalBias = .02; s.add(l);
  MK.turn = new T.Group(); s.add(MK.turn); MK.turn.add(new Models.Kit().m('wood').cyl(.92, 1, .16, 0xa8612c, 0, -.16, 0).m('gold').ring(.95, .03, 0xffc53d, 0, -.03, 0).m('cloth').cyl(.74, .74, .02, 0xb3202e, 0, -.004, 0).mesh()); MK.cam = new T.PerspectiveCamera(28, 1, .1, 60);
}
function mkDress() { const old = MK.hero; MK.hero = Models.hero(making.l); if (old) { MK.turn.remove(old); MK.hero.ph = old.ph; const k = JSON.stringify({ ...making.l, name: 0 }); if (MK.lastL && JSON.stringify({ ...MK.lastL, name: 0 }) !== k && !(me && JSON.stringify({ ...me, name: 0 }) === JSON.stringify({ ...MK.lastL, name: 0 }))) Models.forget(MK.lastL); } MK.lastL = { ...making.l }; MK.turn.add(MK.hero); }
function mkDraw() {
  const l = making.l, M = Models.LOOK, hex = c => '#' + c.toString(16).padStart(6, '0'), row = (k, f) => `<span class="mkl" id="mkl-${k}">${tx('mk.' + k)}</span><div class="mkr" role="group" aria-labelledby="mkl-${k}" data-row="${k}">${f}</div>`, btn = (k, v, y, t, c) => `<button type="button" data-k="${k}" data-i="${v}" aria-pressed="${y}" class="${y ? 'y' : ''}${c != null ? ' sw2' : ''}"${c != null ? ` style="background:${hex(c)}" aria-label="${tx('mk.' + k)} ${v + 1}"` : ''}>${t}</button>`;
  const sw = k => row(k, M[k].map((c, i) => btn(k, i, l[k] === i, '', c)).join('')), ch = k => row(k, M[k].map((n, i) => btn(k, i, l[k] === i, tx('mk.v.' + (k === 'hat' && n === 'chef' ? 'chefhat' : n)))).join('')), b = $('mkb'), sc = b.scrollTop, xs = Object.fromEntries([...b.querySelectorAll('[data-row]')].map(e => [e.dataset.row, e.scrollLeft]));
  if (!$('mkn')) { b.innerHTML = `<h2></h2><label for="mkn"></label><input id="mkn" name="chef" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><div id="mko"></div><small></small>`; $('mkn').value = l.name || ''; $('mkn').addEventListener('input', () => { making.l.name = cleanName($('mkn').value); $('mkn').classList.remove('bad'); mkName(); }); }
  b.querySelector('h2').textContent = tx(making.first ? 'mk.title' : 'mk.edit'); b.querySelector('label').textContent = tx('mk.name'); $('mkn').placeholder = tx('mk.nameP'); b.querySelector('small').textContent = tx('mk.later');
  $('mko').innerHTML = row('sex', btn('sex', 'm', l.sex === 'm', tx('mk.m')) + btn('sex', 'f', l.sex === 'f', tx('mk.f'))) + sw('skin') + ch('hair') + sw('hairC') + ch('fit') + sw('col') + ch('hat'); b.scrollTop = sc; for (const e of b.querySelectorAll('[data-row]')) e.scrollLeft = xs[e.dataset.row] || 0;
  $('mks').textContent = tx(making.first ? 'mk.go' : 'mk.save'); $('maker').querySelector('[data-mk=rnd]').textContent = tx('mk.rnd'); const c = $('maker').querySelector('[data-mk=cancel]'); c.textContent = tx('mk.cancel'); c.hidden = making.first; mkName();
}
const mkName = () => { const e = $('mkt').firstChild; e.textContent = making.l.name || '…'; };
function openMaker(first) { show(null); keys.clear(); G.input.x = G.input.z = 0; mkStage(); making = { first, l: { ...Models.DEF, name: '', ...me }, spin: 0, touched: !first }; $('mkb').innerHTML = ''; $('maker').hidden = false; document.body.classList.add('making'); mkDress(); mkDraw(); mkSize(); MK.turn.rotation.y = -.25; }
function closeMaker(keep) {
  const first = making.first; if (keep) { me = goodLook(making.l); try { localStorage.setItem(MEKEY, JSON.stringify(me)); } catch { } scene.remove(hero); hero = inScene(Models.hero(me)); }
  making = null; $('maker').hidden = true; document.activeElement?.blur?.(); document.body.classList.remove('making'); ren.shadowMap.needsUpdate = true; lastT = performance.now(); hudT = 0; if (first) { begin(); toast(tx(me.sex === 'f' ? 'mk.hiF' : 'mk.hi', me.name), 'g', 4500); } else if (keep) toast(tx('mk.saved'), 'g');
}
$('maker').querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (!making.l.name) { $('mkn').classList.add('bad'); $('mkb').scrollTop = 0; toast(tx('mk.need'), 'r'); return $('mkn').focus(); } Sound.play('buy'); closeMaker(true); });
$('mkb').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'mkn') { e.preventDefault(); e.target.blur(); } });
/* first time only: boy and girl start with a different look, until something is picked by hand */
const START = { m: { hair: 0, hairC: 1, fit: 0, col: 0, hat: 1 }, f: { hair: 6, hairC: 2, fit: 0, col: 7, hat: 1 } };
$('maker').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !making) return; const { k, i, mk } = b.dataset, l = making.l; if (mk === 'cancel') return closeMaker(false);
  if (mk === 'rnd') { for (const q in Models.LOOK) l[q] = Math.floor(Math.random() * Models.LOOK[q].length); making.touched = true; making.spin = 7; } else if (k === 'sex') { l.sex = i; if (!making.touched) Object.assign(l, START[i]); } else if (k) { l[k] = +i; if (k !== 'skin') making.touched = true; } else return;
  Sound.init(); Sound.play('pop'); mkDress(); mkDraw(); const y = $('mkb').querySelector(`[data-k="${k}"][data-i="${i}"]`); if (y) y.focus({ preventScroll: true });
});
{ let px = null; const m = $('maker'); m.addEventListener('pointerdown', e => { if (!e.target.closest('form')) { px = e.clientX; m.setPointerCapture(e.pointerId); } }); m.addEventListener('pointermove', e => { if (px != null) { MK.turn.rotation.y += (e.clientX - px) * .012; px = e.clientX; making.held = 1.6; } }); for (const t of ['pointerup', 'pointercancel']) m.addEventListener(t, () => px = null); }
function mkSize() { if (!making) return; const W = innerWidth, H = innerHeight, c = MK.cam, wide = W >= H, card = Math.min(430, W * .56) + 16, th = 2 * Math.tan(c.fov * Math.PI / 360); c.aspect = W / H; c.setViewOffset(W, H, wide ? card / 2 : 0, wide ? 0 : H * .255, W, H); const d = wide ? Math.max(2.5 / th, 2.1 / (th * (W - card) / H)) : Math.max(2.25 / (th * .37), 2.2 / (th * W / H)); c.position.set(0, 1.35, d); c.lookAt(0, .84, 0); c.updateProjectionMatrix(); }
function mkFrame(dt) { making.held = Math.max(0, (making.held || 0) - dt); if (making.spin > .02) { MK.turn.rotation.y += making.spin * dt * 1.6; making.spin *= Math.exp(-dt * 2.2); } else if (!making.held) { const w = Math.sin(clock * .7) * .38, d = Math.atan2(Math.sin(w - MK.turn.rotation.y), Math.cos(w - MK.turn.rotation.y)); MK.turn.rotation.y += d * Math.min(1, dt * 2); } Models.pose(MK.hero, dt, false, false, false); if (!ren.shadowMap.autoUpdate) ren.shadowMap.needsUpdate = true; ren.render(MK.s, MK.cam); }

const starRow = n => `<i class="st">${'★'.repeat(n)}<u>${'★'.repeat(5 - n)}</u></i>`;
function labels() {
  vis.clear(); const S = G.S, h = S.hotel, g = goalNow, mini = ppu < 24 ? ' mini' : '';
  if (!S.f) {
    if (focus.x < 40) shopLabels(0); if (S.shops[1].open && focus.x > 12) shopLabels(1);
    const plot = (id, x) => { const o = Sim.offer(id); if (!o.done) lab('plot' + id, x, 1.6, 0, 'plot' + mini, `<div class="tag">${hName(id)}<small>${hNeed(o) || fmt(o.cost)}</small></div>`, 'up:H|' + id); }; plot('bar', 34.6); if (S.shops[1].open) plot('rec', 50.4);
    if (h.rec) { const w = G.guests.filter(c => c.st === 'q').length; lab('desk', DESK.x, 1.9, DESK.z - .3, (g?.id === 'desk' ? 'goal' : '') + mini, `<div class="tag">${tx('st.desk')}${starRow(h.star)}<small>${w && Sim.roomsOpen() && Sim.freeRoom() < 0 ? tx('n.noroom') : `${w} · ${Sim.roomsOpen()} ${tx('roomsG').toLowerCase()}`}</small></div>`, 'desk'); for (const c of G.guests) if (c.st === 'q' && c.slot === 0) lab('g' + c.id, c.x, 2.05, c.z, 'cu', `<div class="bub${c.vip ? ' vip' : ''}"><svg viewBox="0 0 24 24"><path d="M3 5v14h2v-3h14v3h2v-7a4 4 0 00-4-4h-6v5H5V5zm5 3a2 2 0 100 4 2 2 0 000-4z"/></svg></div>`); }
  } else h.rooms.forEach((q, k) => { const m = ROOM(k); if (m.f !== S.f) return; if (!q) { const o = Sim.offer('room:' + k); return lab('r' + k, m.cx, S.f * FH + 1.2, m.cz, 'plot' + mini, `<div class="tag">${m.n}<small>${o.need ? hNeed(o) : fmt(o.cost)}</small></div>`, 'up:H|room:' + k); }
    const st = Sim.roomState(k), n = Sim.nextPiece(k); lab('r' + k, m.cx + .6, S.f * FH + 1.5, m.cz - 1.9, (g?.id === 'room:' + k ? 'goal' : '') + mini, `<div class="tag ${st}">${m.n}${n ? chip('H|' + n.id) : ''}<small>${tx('st2.' + st)}</small>${st === 'dirty' && q.p ? bar(q.p) : ''}</div>`, 'room:' + k); });
  if (h.floors && (S.f || G.zone === 2)) lab('lift', LIFT.x, S.f * FH + 3.1, LIFT.z + .2, mini, `<div class="lifts">${Array.from({ length: h.floors + 1 }, (_, f) => `<b data-go="fl:${f}" class="${f === S.f ? 'y' : ''}">${f || tx('liftB')}</b>`).join('')}</div>`, 'lift');
  if (me && playing) lab('me', S.x, baseY() + 2.02, S.z, 'cu' + mini, `<div class="nm">${esc(me.name)}</div>`);
  for (const [k, l] of labs) if (!vis.has(k)) { l.e.remove(); labs.delete(k); }
}
function fly(x, y, z, t, c) { if (document.hidden) return; V1.set(x, y, z).project(cam); if (Math.abs(V1.x) > 1 || Math.abs(V1.y) > 1) return; const e = document.createElement('div'), s = document.createElement('span'); e.className = 'fly'; s.textContent = t; if (c) s.style.color = c; e.append(s); e.style.transform = `translate(${(V1.x + 1) / 2 * innerWidth}px,${(1 - V1.y) / 2 * innerHeight}px)`; lroot.append(e); setTimeout(() => e.remove(), 1250); }

/* ---------- goal, HUD, messages ---------- */
let goalNow = null, shown = 0;
function goalText(g) { switch (g.k) { case 'buy': return /^(bar|rec|fl|room)/.test(g.plan.id || '') ? hName(g.plan.id) : tx('goal.buy', planName(g.plan)); case 'save': return tx('goal.save', planName(g.plan), fmt(Math.ceil(g.left))); case 'bring': return tx('goal.bring', itemName(g.item), tx('st.' + g.id)); case 'get': return tx('goal.get', tx('item.' + g.item).toLowerCase()); case 'work': case 'take': return tx('goal.' + g.k, tx('st.' + g.id)); case 'clean': return tx('goal.clean', ROOM(g.room).n); default: return tx('goal.' + g.k); } }
const setT = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
function hud() {
  const S = G.S, h = S.hotel, g = Sim.goal(); g.pos = null; if (g.id) { if (g.id === 'desk') g.pos = { x: DESK.x, z: DESK.z, f: 0 }; else if (g.room != null) { const m = ROOM(g.room); g.pos = { x: m.cx + .6, z: m.cz, f: m.f }; } else { const a = [...SHOPS[g.shop].st, REG, COUNTER, BIN].find(a => a.id === g.id); g.pos = { x: SHOPS[g.shop].X + a.x, z: a.z, f: 0 }; } if (g.pos.f !== S.f) g.pos = { x: LIFT.x, z: LIFT.z, f: S.f }; } goalNow = g;
  setT('gtxt', goalText(g)); $('goal').classList.toggle('can', g.k === 'buy'); setT('sname', S.f ? tx('floorN', S.f) : tx('shop.' + ['sushi', 'bar', 'rec'][G.zone])); const pc = G.zone < 2 ? (S.shops[G.zone].open ? Sim.pct(G.zone) : 0) : h.star * 20; $('spct').innerHTML !== (h.star ? starRow(h.star) : pc + '%') && ($('spct').innerHTML = h.star ? starRow(h.star) : pc + '%'); $('sbar').style.width = pc + '%';
  const cnt = {}; S.hands.forEach(id => cnt[id] = (cnt[id] || 0) + 1); const lh = `${tx('load')} ${S.hands.length}/${Sim.handCap()}<span>${Object.entries(cnt).map(([id, n]) => img(id) + n).join(' ') || tx('none')}</span>`; if ($('load').h !== lh) { $('load').h = lh; $('load').innerHTML = lh; }
  const r = Sim.rush(); $('rush').style.display = r ? 'block' : 'none'; if (r) setT('rush', `${tx('rush')} ×1,5`.replace(',', opt().lang === 'it' ? ',' : '.') + ` · ${Math.ceil(RUSH_EVERY + RUSH_LEN - S.rushT)} s`);
  $('skb').lastElementChild.style.display = Object.keys(SKILLS).some(k => S.skills[k] < 4 && Sim.skillCost(k) <= S.money) ? 'block' : 'none'; const n = countBuys(); $('upb').lastElementChild.style.display = n ? 'block' : 'none'; if (n) $('upb').lastElementChild.textContent = n;
}
const hotelIds = () => [...['bar', 'rec', 'fl:1', 'fl:2'], ...Object.keys(HCOST).filter(k => /^st/.test(k)), ...LOBBY.map(l => 'lob:' + l)];
const chain = id => !/:[23]$/.test(id) || !/^st/.test(id) || G.S.hotel.b[id.replace(/\d$/, n => n - 1)]; // one level at a time
function countBuys() { const S = G.S; let n = 0; SHOPS.forEach((d, i) => { if (S.shops[i].open) for (const k in d.pads) { const p = Sim.padNext(i, k); if (p && !Sim.locked(i, p) && Sim.cost(p) <= S.money) n++; } }); for (const id of hotelIds()) if (chain(id) && Sim.offer(id).can) n++; if (S.hotel.floors) for (let k = 0; k < ROOMS; k++) if (S.hotel.rooms[k] ? Sim.nextPiece(k)?.can : Sim.offer('room:' + k).can) n++; return Math.min(99, n); }
function toast(t, c = '', ms = 3200) { const e = document.createElement('div'); e.textContent = t; e.className = c; $('toasts').append(e); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => e.remove(), ms); }

/* ---------- things that happen ---------- */
const SND = { pier: 'splash', board: 'chop', plate: 'pop', fruit: 'take', juicer: 'mix', shaker: 'crunch', field: 'crunch', canefield: 'crunch', mill: 'mix', knead: 'mix', mixer: 'mix', oven: 'sizzle', poven: 'sizzle', coop: 'cluck', cow: 'splash', decor: 'pop', butcher: 'take', cleaver: 'chop', marinade: 'mix', grillst: 'sizzle', packing: 'crunch', wrap: 'crunch', refinery: 'mix', melter: 'sizzle', aroma: 'splash', mold: 'pop' };
let payT = 0; const at = (i, s) => [SHOPS[i].X + s.x, 1.3, s.z];
G.on = {
  made: e => { if (e.me || G.act === e.st) { Sound.play(SND[e.st.id], .09); burst(...at(e.i, e.st), e.st.id === 'pier' ? [0xbfe9ff, 0xffffff] : [0xffe9b8, 0xffffff], 4, { s: 2, up: 2.6, l: .5, k: .7 }); if (e.n > 1 && !e.st.field) fly(...at(e.i, e.st), '×2', '#ffc23c'); } },
  take: () => Sound.play('take'), drop: () => Sound.play('drop'),
  collect: e => { Sound.play('coin'); fly(SHOPS[e.i].X + REG.x, 1.8, REG.z, '+' + fmt(e.v), '#ffc23c'); burst(SHOPS[e.i].X + REG.x, 1.3, REG.z, [0xffc23c, 0xffe07a], 12); },
  sale: e => { if (!G.S.f) fly(e.x, 2, e.z, '+' + fmt(e.v), e.vip ? '#ffc23c' : ''); if (e.tip && !G.S.f) setTimeout(() => fly(e.x, 1.6, e.z, `${tx('n.tip')} +${fmt(Math.max(1, e.tip))}`, '#bff5cf'), 260); if (e.table) burst(e.x, 1.2, e.z, [0xffc23c], 5, { up: 3, l: .6 }); if (G.zone !== e.i) ; else if (!Sim.has(e.i, 'h:manager') || e.vip) Sound.play('coin', .2); else Sound.play('tick', .2); burst(SHOPS[e.i].X + REG.x, 1.3, REG.z, [0xffc23c], e.vip ? 14 : 4, { up: 3, l: .6 }); },
  buy: e => { const v = views[e.i], a = SHOPS[e.i].st.find(q => q.id === (e.p.at || e.p.pad)) || (e.p.pad === 'register' ? REG : COUNTER), x = SHOPS[e.i].X; build(v); toast(tx('n.buy', upName(e.i, e.p) + (e.p.at ? ` (${tx('st.' + e.p.at)})` : '')), 'g'); Sound.play('buy'); burst(x + a.x, 1.4, a.z, [0x23985a, 0xffc23c, 0xffffff, 0xe8503a], 40, { up: 7 }); if (e.p.type === 'bot' || e.p.id === 'u:mac:1' || e.p.key === 'exp') Sound.play('big'); if (e.p.id === 'u:mac:1') toast(tx('n.line'), '', 5000); if (e.p.key === 'exp') { build(v); burst(HALL + SEC * (e.p.lvl - .5), 2, 1, [0xffc23c, 0xe8503a, 0xffffff], 60, { up: 7, s: 7, l: 1.4 }); } save(); },
  hbuy: e => { const [a, x] = e.id.split(':'); if (e.id === 'bar' || e.id === 'rec') views.forEach(v => v.built !== null && build(v)); buildHotel(); const big = /^(bar|rec|fl|room)/.test(e.id); Sound.play(big ? 'big' : 'buy'); const n = e.id === 'bar' ? tx('shop.bar') : e.id === 'rec' ? tx('shop.rec') : a === 'fl' ? tx('floorN', x) : ''; toast(n ? tx('n.built', n) : tx('n.buy', hName(e.id)), 'g', n ? 5000 : 3200); const y = baseY() + 1.5; if (a === 'room' || a === 'f') { const m = ROOM(+x); if (m.f === G.S.f) burst(m.cx, y, m.cz, [0xffc23c, 0xffffff, 0xe8503a], 40, { up: 6, s: 5 }); } else burst(e.id === 'bar' ? 34.6 : 50, 1.8, 1, [0xffc23c, 0xe8503a, 0x3f86d6, 0xffffff], 80, { up: 8, s: 10, l: 1.5 }); save(); },
  star: e => { toast(e.n === 1 ? tx('n.star1') : tx('n.star', e.n), 'g', 6000); Sound.play('big'); for (let q = 0; q < 4; q++) burst(G.S.x - 3 + q * 2, baseY() + 2, G.S.z, [0xffc23c, 0xffe07a, 0xffffff], 28, { up: 8, s: 6, l: 1.6 }); },
  checkin: e => { fly(DESK.x, 2, DESK.z, '+' + fmt(e.v), e.vip ? '#ffc23c' : ''); Sound.play('coin', .3); if (G.zone === 2) burst(DESK.x, 1.4, DESK.z, [0xffc23c], 8, { up: 3, l: .6 }); }, htip: e => { if (e.c.f === G.S.f) fly(e.c.x, e.c.f * FH + 1.8, e.c.z, `${tx('n.tip')} +${fmt(Math.max(1, e.v))}`, '#bff5cf'); }, clean: e => { const m = ROOM(e.k); if (m.f === G.S.f) { burst(m.cx, m.f * FH + .8, m.cz, [0xffffff, 0xbfeefa], 16, { up: 4 }); Sound.play('pop', .1); } },
  lift: () => Sound.play('rush', .5), floor: () => { Sound.play('pop'); focus.x = G.S.x; },
  skill: () => { Sound.play('buy'); burst(G.S.x, .8, G.S.z, [0xffc23c, 0xe8503a], 24, { up: 6 }); save(); },
  mile: e => { toast(tx('n.mile', e.n, fmt(e.v)), 'g'); Sound.play('buy'); }, rush: () => { toast(tx('n.rush'), 'r'); Sound.play('rush'); }, rushEnd: () => toast(tx('n.rushEnd')), vip: () => { toast(tx('n.vip')); Sound.play('pop'); },
  shopDone: e => { toast(tx('n.shopDone', tx('shop.' + SHOPS[e.i].id)), 'g', 5000); Sound.play('big'); if (!G.S.f) for (let k = 0; k < 4; k++) burst(SHOPS[e.i].X - 3 + k * 4, 2, 0, [0xffc23c, 0xe8503a, 0x3f86d6, 0xffffff], 28, { up: 8, s: 7, l: 1.6 }); },
  win: () => setTimeout(() => show('win'), 1800),
};

/* ---------- saving ---------- */
function save() { if (!canSave || !playing) return; try { localStorage.setItem(KEY, Sim.pack()); } catch { canSave = false; toast(tx('n.nosave'), 'r', 6000); } }
/* Restart: the current game is set aside first, and can be swapped back */
const SPARE = KEY + '.before', spare = () => { try { return JSON.parse(localStorage.getItem(SPARE)); } catch { return null; } };
function swapGame(next, msg) {
  const sum = o => Math.max(o?.earned || 0, (o?.shops || []).reduce((t, q) => t + (q.earned || 0), 0)), kept = spare(); if (next || !kept || sum(G.S) >= sum(kept)) try { localStorage.setItem(SPARE, Sim.pack()); } catch { } // a second restart never throws away the better game
  const opts = { ...opt() }; Sim.load({ ...(next || { v: 2 }), opts, started: true }); Object.assign(G, { act: null, busy: null, padLock: null, wave: 0, pay: 0, moving: false, wk: {}, pp: { p: 0 }, dwell: 0 });
  for (const v of views) { v.g.clear(); v.built = null; v.sign = null; } build(views[0]); buildHotel(); shown = G.S.money; focus.y = baseY(); lroot.replaceChildren(); labs.clear(); hud(); labels(); camera(0, true); save(); toast(tx(msg || (next ? 'undone' : 'restarted')), 'g', 4000);
}
/* Moving a game: the whole save as one line of text, squeezed and with a check at the end */
let code = ''; const b64 = u => { let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); }, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), check = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0; return h.toString(36); };
const squeeze = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
async function makeCode() { const u = new TextEncoder().encode(Sim.pack()); let t; try { t = 'Z' + b64(await squeeze(u, new CompressionStream('gzip'))); } catch { t = 'P' + b64(u); } return `FE-${t}-${check(t)}`; }
async function readCode(t) { const m = /^FE-([ZP])([A-Za-z0-9+/=]+)-([a-z0-9]+)$/.exec(t.replace(/\s+/g, '')); if (!m || check(m[1] + m[2]) !== m[3]) return null; try { let u = un64(m[2]); if (m[1] === 'Z') u = await squeeze(u, new DecompressionStream('gzip')); const j = new TextDecoder().decode(u); if (j.length > 5e5 || /[<>&]/.test(j)) return null; const o = JSON.parse(j); return Array.isArray(o.shops) && o.v >= 3 ? o : null; } catch { return null; } }
function copyCode() { const a = $('codeOut'), no = () => { a.focus(); a.select(); toast(tx('copyNo')); }; try { navigator.clipboard.writeText(code).then(() => toast(tx('copied'), 'g'), no); } catch { no(); } }
async function loadCode() { const o = await readCode($('codeIn').value); if (!o) return toast(tx('badCode'), 'r', 5000); show(null); swapGame(o, 'loaded'); }
navigator.storage?.persist?.().catch(() => {}); // ask the phone never to clear the save
globalThis.foodEmpireApp = { tx, toast, save, playing: () => playing || !!making, paused: () => paused, lang: () => opt().lang };
setInterval(save, 2500); addEventListener('pagehide', save);
/* The game only runs while someone is playing: hidden page = stopped, two minutes without a touch = paused. */
let paused = false, idle = 0; const IDLE = 120;
function pause(on) { if (paused === on || !playing) return; paused = on; $('pause').hidden = !on; Sound.pause(on || document.hidden); if (on) { G.input.x = G.input.z = 0; keys.clear(); save(); } lastT = performance.now(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); Sound.pause(true); G.input.x = G.input.z = 0; keys.clear(); pause(true); } else lastT = performance.now(); });
for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(t, () => { idle = 0; }, { capture: true, passive: true });
$('pause').addEventListener('click', () => { Sound.init(); pause(false); }); addEventListener('keydown', () => paused && pause(false));

/* ---------- touch, mouse, keys ---------- */
const stage = $('stage'), joy = $('joy'), keys = new Set(); let ptr = null;
stage.addEventListener('pointerdown', e => { Sound.init(); if (ptr || e.button > 0) return; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false, go: e.target.closest?.('[data-go]')?.dataset.go }; try { stage.setPointerCapture(e.pointerId); } catch {} });
stage.addEventListener('pointermove', e => { if (!ptr || e.pointerId !== ptr.id) return; let dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, m = Math.hypot(dx, dy); if (!ptr.drag && m > 9) { ptr.drag = true; joy.style.display = 'block'; joy.style.left = ptr.x + 'px'; joy.style.top = ptr.y + 'px'; } if (!ptr.drag) return; const R = 46; if (m > R) { dx *= R / m; dy *= R / m; } joy.firstChild.style.transform = `translate(${dx}px,${dy}px)`; G.input.x = dx / R; G.input.z = dy / R; });
const up = e => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; joy.style.display = 'none'; G.input.x = G.input.z = 0; if (e.type === 'pointerup' && !p.drag) tap(p); }; stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('contextmenu', e => e.preventDefault());
const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), -.4), hit = new T.Vector3();
function tap(p) {
  if (p.go) { const [a, b, c] = p.go.split(':'); if (a === 'up') return openUp(p.go.slice(3)); if (a === 'at') return Sim.goTo(c, +b); if (a === 'fl') return +b === G.S.f ? 0 : Sim.toFloor(+b); return Sim.goTo(p.go); }
  ground.constant = -baseY() - .4; ray.setFromCamera(new T.Vector2(p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2), cam); if (!ray.ray.intersectPlane(ground, hit)) return;
  if (!G.S.f) { for (const i of [0, 1]) if (G.S.shops[i].open) for (const s of [...SHOPS[i].st, REG, COUNTER, BIN]) if (Math.abs(hit.x - SHOPS[i].X - s.x) < s.w / 2 + .4 && Math.abs(hit.z - s.z) < s.d / 2 + .5) return Sim.goTo(s.id, i); if (G.S.hotel.rec && Math.abs(hit.x - DESK.x) < 2 && Math.abs(hit.z - DESK.z) < .9) return Sim.goTo('desk'); }
  Sim.walkTo(hit.x, hit.z);
}
$('goal').addEventListener('click', () => { Sound.init(); if (goalNow?.id) Sim.goTo(goalNow.id, goalNow.shop); else if (goalNow?.plan) openUp(goalNow.plan.id ? 'H|' + goalNow.plan.id : goalNow.plan.i + '|' + goalNow.plan.p.pad); });
const DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const keyIn = () => { let x = 0, z = 0; for (const k of keys) { x += DIR[k][0]; z += DIR[k][1]; } const m = Math.hypot(x, z) || 1; G.input.x = x / m; G.input.z = z / m; };
addEventListener('keydown', e => { if (e.key === 'Escape') return making && !making.first ? closeMaker(false) : show(null); if (!DIR[e.code] || panel || paused || making || !G.S.started || !playing) return; e.preventDefault(); Sound.init(); keys.add(e.code); keyIn(); }); addEventListener('keyup', e => { if (keys.delete(e.code)) keyIn(); }); addEventListener('blur', () => { keys.clear(); if (!ptr) G.input.x = G.input.z = 0; });

/* ---------- panels ---------- */
let panel = null, openPad = null, tab = 'sushi', focusId = null, playing = false, held = false; const pips = (n, m) => `<div class="pips">${Array.from({ length: m }, (_, k) => `<i class="${k < n ? 'y' : ''}"></i>`).join('')}</div>`;
const PV = {
  skills: () => `<p>${tx('skillsNote')}</p>` + Object.keys(SKILLS).map(k => { const l = G.S.skills[k], c = l < 4 ? Sim.skillCost(k) : 0; return `<div class="row"><div><b>${tx('sk.' + k)}</b><small>${l > 3 ? tx('skD.' + k) : skillEx(k, l)}</small>${pips(l, 4)}</div><button class="big" data-skill="${k}" ${l > 3 || c > G.S.money ? 'disabled' : ''}>${l > 3 ? tx('max') : fmt(c)}</button></div>`; }).join(''),
  settings: () => { const o = opt(), seg = (k, xs) => `<div class="seg">${xs.map(([v, t]) => `<button data-set="${k}" data-v="${v}" class="${o[k] === v ? 'y' : ''}" aria-pressed="${o[k] === v}">${t}</button>`).join('')}</div>`, sw = k => `<button class="sw ${o[k] ? 'y' : ''}" role="switch" aria-checked="${o[k]}" aria-label="${tx(k)}" data-tog="${k}"></button>`;
    return `<div class="row"><div><b>${tx('mk.edit')}</b><small>${esc(me?.name || '')}</small></div><button class="big" data-do="maker">${tx('mk.change')}</button></div><div class="row"><div><b>${tx('lang')}</b></div>${seg('lang', [['it', 'Italiano'], ['en', 'English']])}</div><div class="row"><div><b>${tx('view')}</b></div>${seg('view', [['std', tx('vStd')], ['all', tx('vAll')]])}</div><div class="row"><div><b>${tx('gfx')}</b></div>${seg('gfx', [['hi', tx('gHi')], ['lo', tx('gLo')]])}</div>` + ['follow', 'music', 'sfx'].map(k => `<div class="row"><div><b>${tx(k)}</b></div>${sw(k)}</div>`).join('') + `<div class="row"><div><b>${tx('move')}</b><small>${tx('moveB')}</small></div><button class="big" data-a="move">${tx('go')}</button></div><div class="row"><button class="big red" data-a="restart">${tx('restart')}</button></div>${spare() ? `<div class="row"><div><small>${tx('undoD')}</small></div><button class="big" data-do="undo">${tx('undo')}</button></div>` : ''}<p><small>${tx(canSave ? 'saveNote' : 'n.nosave')} ${tx('ver', VERSION)}</small></p>`; },
  move: () => `<p>${tx('moveB')}</p><h3>${tx('out1')}</h3><textarea class="code" id="codeOut" readonly rows="3" aria-label="${tx('out1')}">${code}</textarea><button class="big" data-do="copy">${tx('copy')}</button><h3>${tx('in1')}</h3><textarea class="code" id="codeIn" rows="3" placeholder="${tx('paste')}" aria-label="${tx('paste')}" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><p><small>${tx('inNote')}</small></p><button class="big" data-do="load">${tx('load1')}</button>`,
  restart: () => `<p>${tx('restartB')}</p><p>${canSave ? tx('restartK') : ''}</p><div class="two-b"><button class="big" data-a="close">${tx('restartN')}</button><button class="big red" data-do="restart">${tx('restartY')}</button></div>`,
  news: () => `<ul>${L[opt().lang].newsL.map(t => `<li>${t}</li>`).join('')}</ul><button class="big" data-a="close">${tx('cont')}</button>`,
  win: () => `<p>${tx('winB', fmt(G.S.earned))}</p><button class="big" data-a="close">${tx('cont')}</button>`,
  /* the building at a glance: stars, takings, menu */
  building: () => {
    const S = G.S, h = S.hotel, l = priceLevel(S.earned), nextAt = 3000 * (Math.pow(1.5, l + 1) - 1);
    let t = `<div class="fig"><div><b>${fmt(Sim.income())}</b><span>${tx('now')}</span></div><div><b>${fmt(S.earned)}</b><span>${tx('earned')}</span></div><div><b>${fmt(h.count, false)}</b><span>${tx('guests')}</span></div></div>${starCard()}<h3>${tx('prices', l + 1)}</h3><p>${tx('pricesEx', Math.round((Sim.infl() - 1) * 100), fmt(nextAt))}</p>${bar(S.earned / nextAt)}`;
    SHOPS.forEach((d, i) => { const s = S.shops[i]; if (!s.open) return; t += `<h3>${tx('shop.' + d.id)}</h3><div class="rec h"><span></span><span></span><span>${tx('price')}</span><span>${tx('sold')}</span><span>${tx('rev')}</span><span>${tx('stock')}</span></div>` + d.recipes.map(([r], k) => { const on = k === 0 || Sim.has(i, 'r:' + r); return `<div class="rec ${on ? '' : 'no'}">${img(d.final + ':' + r)}<span>${tx('rec.' + r)}</span><span>${fmt(Sim.priceOf(i, r))}</span>${on ? `<span>${fmt(s.sold[r] || 0, false)}</span><span>${fmt(s.rev[r] || 0)}</span><span>${s.counter[d.final + ':' + r] || 0}</span>` : `<span style="grid-column:span 3">${tx('locked')}</span>`}</div>`; }).join('');
      const m = s.miss < MILESTONES.length; t += `<div class="row"><div><b>${m ? tx('missionP', Math.floor(s.count), MILESTONES[s.miss]) : tx('missionAll')}</b>${m ? bar(s.count / MILESTONES[s.miss]) : ''}</div>${m ? `<b>${tx('missionR', fmt(MILE_PAY[s.miss] * d.v))}</b>` : ''}</div>`; });
    return t;
  },
  upgrades: () => {
    const S = G.S, h = S.hotel, tabs = [['sushi', 'roll:salmon'], ['bar', 'drink:tropical'], ['rec', 'bell'], ['rooms', 'key']]; let t = `<div class="shops">${tabs.map(([k, ic]) => { const on = k === 'sushi' || (k === 'bar' ? S.shops[1].open : k === 'rec' ? h.rec : h.floors); return `<button data-tab="${k}" class="${tab === k ? 'y' : ''} ${on ? '' : 'no'}">${icons[ic] ? img(ic) : ICO[ic]}${tx('shop.' + k)}</button>`; }).join('')}</div>`;
    const p = Sim.plan(); if (p) t += `<div class="row best"><div><small>${tx('best')}</small><b>${planName(p)}</b><small>${p.id ? hWhy(p.id) : explain(p.i, p.p)}</small></div>${buyBtn(p.id ? 'H|' + p.id : p.i + '|' + p.p.id, p.cost)}</div>`;
    if (tab === 'sushi' || tab === 'bar') { const i = tab === 'bar' ? 1 : 0; if (!S.shops[i].open) return t + hRow('bar'); return t + shopRows(i) + (i || S.shops[1].open ? '' : hRow('bar')) + (i && !h.rec ? hRow('rec') : ''); }
    if (tab === 'rec') { if (!h.rec) return t + hRow('rec'); const st = Object.keys(HCOST).filter(k => /^st/.test(k)); return t + (Sim.offer('fl:1').done ? '' : hRow('fl:1')) + `<h3>${tx('staffG')}</h3>` + st.filter(k => !Sim.offer(k).done && chain(k)).map(hRow).join('') + `<h3>${tx('lobbyG')}</h3>` + LOBBY.map(l => hRow('lob:' + l)).join(''); }
    t += starCard(); for (let f = 1; f <= 2; f++) { if (h.floors < f) { t += hRow('fl:' + f); break; } t += `<h3>${tx('floorN', f)}</h3>`; for (let k = f * 6 - 6; k < f * 6; k++) t += roomRow(k); } return t;
  },
};
const ICO = { bell: '<svg viewBox="0 0 24 24"><path d="M11 5V3h2v2a8 8 0 018 8v2H3v-2a8 8 0 018-8zM2 17h20v3H2z"/></svg>', key: '<svg viewBox="0 0 24 24"><path d="M7 7a5 5 0 014.600 3H22v4h-2v3h-4v-3h-4.400A5 5 0 117 7zm0 3a2 2 0 100 4 2 2 0 000-4z"/></svg>' };
const buyBtn = (ref, cost, off) => `<button class="big" data-buy="${ref}" ${off || cost > G.S.money ? 'disabled' : ''} aria-label="${tx('buyB')} ${fmt(cost)}">${fmt(cost)}</button>`;
function hRow(id) { const o = Sim.offer(id); return `<div class="row${focusId === 'H|' + id ? ' foc' : ''}"><div><b>${hName(id)}</b><small>${o.done ? tx('bought') : o.need ? hNeed(o) : hWhy(id)}</small></div>${o.done ? '<b class="ok">✓</b>' : buyBtn('H|' + id, o.cost, !!o.need)}</div>`; }
function roomRow(k) { const q = G.S.hotel.rooms[k], m = ROOM(k); if (!q) { const o = Sim.offer('room:' + k); return o.need && k % 6 && !G.S.hotel.rooms[k - 1] ? '' : hRow('room:' + k); } const n = Sim.nextPiece(k), on = openPad === 'r' + k, c = n && hName(n.id);
  return `<div class="row lng${focusId === 'r' + k ? ' foc' : ''}"><div><b>${m.n} · ${fmt(Sim.nightPrice(q))} ${tx('night')}</b><small>${n ? n.need ? hNeed(n) : c : tx('complete1')}</small>${pips(Sim.points(q), 15)}</div><button class="lnk" data-list="r${k}" aria-expanded="${on}">${tx(on ? 'hide' : 'pieces')}</button>${n ? buyBtn('H|' + n.id, n.cost, !!n.need) : '<b class="ok">✓</b>'}</div>${on ? `<div class="lst">${PIECES.map(p => { const l = q.lv[p], id = `f:${k}:${p}:${Math.min(3, l + 1)}`, o = Sim.offer(id); return `<div class="pc"><b>${tx('piece.' + p)}</b>${l > 2 ? '<b class="ok">✓</b>' : buyBtn('H|' + id, o.cost, !!o.need)}<p>${l ? L[opt().lang].q[l] : tx('none')}${l > 2 ? '' : ` → ${L[opt().lang].q[l + 1]}${o.need ? '. ' + hNeed(o) : ''}`}</p></div>`; }).join('')}</div>` : ''}`; }
function shopRows(i) { const d = SHOPS[i]; return Object.keys(d.pads).map(k => { const l = d.pads[k].list, n = l.filter(q => Sim.has(i, q.id)).length, p = Sim.padNext(i, k), on = openPad === i + k, lock = p && Sim.locked(i, p); return `<div class="row${focusId === i + '|' + k ? ' foc' : ''}"><div><small>${padName(k)}</small><b>${p ? upName(i, p) : tx('complete1')}</b>${p ? `<small>${lock ? needs(i, p) : explain(i, p)}</small>` : ''}${pips(n, l.length)}</div><button class="lnk" data-list="${i + k}" aria-expanded="${on}">${tx(on ? 'hide' : 'show')}</button>${p ? buyBtn(i + '|' + p.id, Sim.cost(p), lock) : '<b class="ok">✓</b>'}</div>${on ? `<div class="lst">${l.map(q => `<div class="${Sim.has(i, q.id) ? 'has' : ''}"><b>${upName(i, q)}</b><span>${Sim.has(i, q.id) ? tx('bought') : fmt(Sim.cost(q))}</span><p>${explain(i, q)}</p></div>`).join('')}</div>` : ''}`; }).join(''); }
function starCard() { const h = G.S.hotel, t = Sim.status(), n = h.star, q = STARS[n]; return `<div class="stars"><h3>${tx('stars')} ${starRow(n)}</h3>${q ? `<p>${n ? tx('starN', n + 1) : tx('noHotel')}</p>${Object.keys(q).map(k => `<div class="chk ${t[k] >= q[k] ? 'has' : ''}"><span>${tx('rq.' + k)}</span><b>${Math.min(t[k], q[k])}/${q[k]}</b>${bar(Math.min(1, t[k] / q[k]))}</div>`).join('')}` : `<p>${tx('starMax')}</p>`}<p><small>${tx('starEx')}</small></p></div>`; }
/* Opens the upgrades at the right place: '0|board' = a station, 'H|rec' = something for the hotel */
function openUp(ref) { const [a, id] = ref.split('|'), k = id.split(':'); tab = a === '0' ? 'sushi' : a === '1' || id === 'bar' ? 'bar' : /^(room|f|fl)$/.test(k[0]) && !(id === 'fl:1') ? 'rooms' : 'rec'; if (id === 'rec' && !G.S.hotel.rec) tab = 'rec'; focusId = k[0] === 'f' ? 'r' + k[1] : ref; if (a !== 'H') { const p = SHOPS[+a].seq.find(q => q.id === id); if (p) focusId = a + '|' + p.pad; } if (panel !== 'upgrades') show('upgrades', true); else draw(true); requestAnimationFrame(() => $('pb').querySelector('.foc')?.scrollIntoView({ block: 'center' })); }
function buyRef(ref) { const i = ref.indexOf('|'), a = ref.slice(0, i), id = ref.slice(i + 1); a === 'H' ? Sim.buyHotel(id) : Sim.buy(+a, id); hud(); labels(); draw(true); }
let pbH = ''; function draw(force) { if (!panel || (held && !force)) return; const h = PV[panel](); setT('pt', tx(panel === 'win' ? 'winT' : panel)); if (h !== pbH) { const b = $('pb'), t = b.scrollTop, q = b.querySelector('.shops')?.scrollLeft || 0, f = document.activeElement, sel = b.contains(f) && f.dataset ? Object.entries(f.dataset).map(([k, v]) => `[data-${k}="${v}"]`).join('') : ''; b.innerHTML = h; pbH = h; b.scrollTop = t; const s = b.querySelector('.shops'); if (s) s.scrollLeft = q; if (sel) b.querySelector(sel)?.focus({ preventScroll: true }); } }
function show(p, keep) { if (p === panel) p = null; if (p === 'upgrades' && !keep) { tab = G.S.f ? 'rooms' : ['sushi', 'bar', 'rec'][G.zone]; focusId = null; } panel = p; pbH = ''; $('veil').classList.toggle('on', !!p); if (p) { keys.clear(); G.input.x = G.input.z = 0; draw(true); $('pb').scrollTop = 0; } }
addEventListener('pointerdown', () => held = true, true); addEventListener('pointerup', () => setTimeout(() => held = false, 60), true); addEventListener('pointercancel', () => held = false, true);
document.addEventListener('click', e => {
  if (e.target === $('veil')) return show(null); const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; Sound.init();
  if (d.a === 'move') { Sound.play('ui'); makeCode().then(c => { code = c; show('move'); }); } else if (d.a) { Sound.play('ui'); show(d.a === 'close' ? null : d.a); } else if (d.do === 'maker') openMaker(false); else if (d.do === 'copy') copyCode(); else if (d.do === 'load') loadCode(); else if (d.do) { const n = d.do === 'undo' ? spare() : null; if (d.do === 'undo' && !n) return; show(null); swapGame(n); } else if (d.lang) { opt().lang = d.lang; relang(); } else if (d.skill) { Sim.buySkill(d.skill); draw(true); } else if (d.tab) { tab = d.tab; openPad = focusId = null; draw(true); $('pb').scrollTop = 0; } else if (d.buy) buyRef(d.buy); else if (d.list) { openPad = openPad === d.list ? null : d.list; draw(true); }
  else if (d.set) { opt()[d.set] = d.v; if (d.set === 'lang') relang(); if (d.set === 'gfx') gfx(); draw(true); save(); } else if (d.tog) { const v = opt()[d.tog] = !opt()[d.tog]; if (d.tog !== 'follow') Sound.set(d.tog, v); draw(true); save(); }
});
function relang() { dispatchEvent(new Event('fe-lang')); document.documentElement.lang = opt().lang; setT('ist', tx('story')); setT('iho', tx('how')); setT('go', tx(raw?.started ? 'cont' : 'play')); document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('y', b.dataset.lang === opt().lang)); $('be').ariaLabel = tx('building'); $('upb').ariaLabel = tx('upgrades'); setT('pzt', tx('pauseT')); setT('pzb', tx('pauseB')); $('bs').ariaLabel = tx('settings'); $('bc').ariaLabel = tx('close'); $('skb').ariaLabel = tx('skills'); for (const v of views) if (v.sign) { v.sign.material.map?.dispose(); v.sign.material.map = shopSign(v.i); v.sign.material.needsUpdate = true; } hud(); labels(); }
function begin() { G.S.started = true; playing = true; $('top').hidden = $('bot').hidden = false; if (old && raw.started) show('news'); lastT = performance.now(); }
/* Everyone makes a character once: new players, and players who had the game before this existed. */
$('go').addEventListener('click', () => { Sound.init(); $('intro').remove(); if (me) begin(); else openMaker(true); });

/* ---------- graphics level ---------- */
let light = false, fno = 0;
function gfx() { const hi = opt().gfx !== 'lo'; light = !hi; ren.shadowMap.autoUpdate = hi; Models.quality(hi); ratio = Math.min(devicePixelRatio || 1, hi ? (small ? 2 : 1.75) : 1); ren.setPixelRatio(ratio); ren.setSize(innerWidth, innerHeight); const m = hi ? (small ? 2048 : 3072) : 1024; if (sun.shadow.mapSize.x !== m) { sun.shadow.mapSize.setScalar(m); sun.shadow.map?.dispose(); sun.shadow.map = null; } }

/* ---------- main loop ---------- */
let lastT = performance.now(), hudT = 0, slow = 0, slowN = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = (now - lastT) / 1000; lastT = now; const real = dt; dt = Math.max(0, Math.min(.12, dt)); clock += dt;
  if (making) { if (!paused) mkFrame(dt); return; }
  if (playing && !paused && !document.hidden) { idle += real < 1 ? real : 0; if (idle > IDLE) { idle = 0; pause(true); } }
  if (playing && !paused) for (let t = dt; t > 1e-5; t -= 1 / 30) Sim.step(Math.min(t, 1 / 30));
  G.input.on = Math.hypot(G.input.x, G.input.z) > .12; hudT -= dt; if (hudT <= 0) { hudT = .12; hud(); labels(); } labT += dt; if (labT > .5) { labT = 0; draw(); }
  shown += (G.S.money - shown) * Math.min(1, dt * 12); if (Math.abs(G.S.money - shown) < 1) shown = G.S.money; setT('cash', fmt(shown));
  camera(dt); people(dt); atmosphere(dt); particles(dt); arrow.visible = playing && !!goalNow?.pos; if (arrow.visible) { arrow.position.set(goalNow.pos.x, baseY() + 3.7 + Math.sin(clock * 5) * .2, goalNow.pos.z); arrow.rotation.y = clock * 2; }
  { const l = labs.get('me'); if (l) l.p = [G.S.x, baseY() + 2.02, G.S.z]; } placeLabels(); if (light && ++fno % 3 === 0) ren.shadowMap.needsUpdate = true; ren.render(scene, cam);
  if (playing && real < .5) { slow += real; if (++slowN === 90) { if (slow / 90 > 1 / 32) { if (ratio > 1) { ratio = Math.max(1, ratio * .8); ren.setPixelRatio(ratio); ren.setSize(innerWidth, innerHeight); } else if (!light) { light = true; ren.shadowMap.autoUpdate = false; Models.quality(false); } } slow = slowN = 0; } } // softer picture on slower phones, to stay smooth
}
Sound.set('music', opt().music); Sound.set('sfx', opt().sfx); Sound.shop(0); focus.y = baseY(); shown = G.S.money; size(); relang(); camera(0, true); gfx(); $('go').disabled = false; requestAnimationFrame(frame); document.fonts?.ready.then(() => document.fonts.load('700 40px Fredoka')).then(relang).catch(() => {});
}
