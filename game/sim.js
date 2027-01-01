/* Food Empire: the rules. No 3D and no DOM, so it can also be run and tested on its own. */
const Sim = (() => {
  const G = { on: {}, S: null, input: { x: 0, z: 0 }, path: null, target: null, act: null, moving: false, face: 0, wave: 0, cust: [], carr: [], nid: 1, spawnT: 1, dwell: 0, busy: null, ctx: [], guests: [], hk: [], trip: null, lift: 0, inc: [] };
  let use = () => {};
  const emit = (t, d) => G.on[t] && G.on[t](d || {});
  const sum = o => { let n = 0; for (const k in o) n += o[k]; return n; };
  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; if (o[k] <= 0) delete o[k]; };
  const kind = id => id.split(':')[0], recOf = id => id.split(':')[1];
  const kindCount = (o, k) => { let n = 0; for (const i in o) if (kind(i) === k) n += o[i]; return n; };

  /* ---------- state ---------- */
  const freshShop = (d, i) => ({ open: i === 0, bought: {}, st: Object.fromEntries(d.all.map(s => [s.id, { in: {}, out: {}, soak: [], belt: [], p: 0, plots: s.field ? Array(6).fill(-1) : undefined }])), counter: {}, till: 0, sold: {}, rev: {}, count: 0, earned: 0, miss: 0, queue: [], tables: [], held: [], deco: {} });
  const shuffle = a => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  /* The order of the places belongs to this game. It gives every place its plot, its prices and its earnings. */
  function applyOrder() { G.S.park.order.forEach((id, k) => { const d = SHOPS[placeI(id)]; d.slot = k; d.X = P0 + PW * k; d.v = PLACE_V(k); }); }
  const placeAt = k => (G.S.park.order[k] ? placeI(G.S.park.order[k]) : -1), placesOpen = () => { let n = 0; while (n < PLACES.length && G.S.shops[placeAt(n)].open) n++; return n; };
  const fresh = () => ({ v: 3, money: 0, earned: 0, rate: 0, pr: 0, f: 0, hotel: { rec: false, floors: 0, b: {}, rooms: Array.from({ length: ROOMS }, () => null), count: 0, earned: 0, star: 0 }, ach: {}, cnt: { vip: 0, ride: 0 }, adT: 0, park: { order: shuffle(PLACES.map(p => p.id)) }, skills: { move: 0, carry: 0, hand: 0, reach: 0, dbl: 0, tips: 0 }, shops: SHOPS.map(freshShop), hands: [], x: -2, z: 1.8, cur: 0, rushT: 0, time: 0, won: false, last: Date.now(), opts: { lang: null, view: 'std', follow: true, music: true, sfx: true }, started: false });
  /* Old saves keep working: anything missing is filled from a fresh game, anything unknown is dropped. */
  function load(raw) {
    const f = fresh(), num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
    if (raw && typeof raw === 'object') {
      if ((raw.v || 1) < 2) raw = upgrade(raw); if (raw.v < 3) raw = upgrade3(raw);
      for (const k of ['money', 'earned', 'x', 'z', 'f', 'rushT', 'time', 'last', 'rate', 'pr', 'adT']) f[k] = num(raw[k], f[k]);
      f.won = !!raw.won; f.started = !!raw.started; Object.assign(f.opts, raw.opts);
      for (const k in f.skills) f.skills[k] = Math.max(0, Math.min(4, num(raw.skills?.[k], 0)));
      f.shops.forEach((s, i) => {
        const r = raw.shops?.[i]; if (!r) return;
        s.open = i === 0 || !!r.open; if (i && r.id !== SHOPS[i].id) { s.open = false; return; }
        for (const k of ['till', 'count', 'earned', 'miss']) s[k] = num(r[k], 0); for (const k in DECO) { const q = r.deco?.[k]; if (Number.isInteger(q) && q > 0 && q < DECO[k].length) s.deco[k] = q; }
        for (const k of ['bought', 'counter', 'sold', 'rev']) s[k] = { ...r[k] };
        for (const k in s.st) if (r.st?.[k]) { const q = r.st[k], plots = s.st[k].plots; s.st[k] = { in: { ...q.in }, out: { ...q.out }, soak: q.soak || [], belt: q.belt || [], p: num(q.p, 0), plots: plots && (q.plots || plots) }; }
        s.full = !!r.full || SHOPS[i].seq.every(p => p.late || s.bought[p.id]); // the 100% reward is never taken back
        s.queue = r.queue || []; s.tables = r.tables || []; s.held = r.held || [];
      });
      const od = raw.park?.order; if (Array.isArray(od)) { const ok = od.filter((id, k) => PLACES.some(p => p.id === id) && od.indexOf(id) === k); f.park.order = [...ok, ...f.park.order.filter(id => !ok.includes(id))]; }
      { let gap = false; for (const id of f.park.order) { const q = f.shops[placeI(id)]; if (!q.open) gap = true; else if (gap) q.open = false; } }
      for (const a of ACH) if (raw.ach?.[a.id]) f.ach[a.id] = 1; for (const k in f.cnt) f.cnt[k] = Math.max(0, num(raw.cnt?.[k], 0));
      f.hands = (raw.hands || []).filter(x => typeof x === 'string');
      const h = raw.hotel; if (h) { const o = f.hotel; o.rec = !!h.rec; o.floors = Math.max(0, Math.min(2, num(h.floors, 0))); o.b = { ...h.b }; o.count = num(h.count, 0); o.earned = num(h.earned, 0); o.star = num(h.star, 0); o.rooms = o.rooms.map((_, k) => { const q = h.rooms?.[k]; return q && { lv: Object.fromEntries(PIECES.map(p => [p, Math.max(0, Math.min(3, num(q.lv?.[p], 0)))])), dirty: !!q.dirty }; }); }
    }
    f.shops.forEach((s, i) => s.id = SHOPS[i].id); G.S = f; applyOrder(); SHOPS.forEach((_, i) => stations(i)); Object.assign(G, { path: null, target: null, trip: null, hop: null, ride: null, hubT: HUBS.map((_, k) => 3 + k * 2), achT: 2, lift: 0, guests: [], hk: [], inc: [], t0: f.time, rt: 0, act: null }); if (f.f > f.hotel.floors) f.f = 0; buildGrid();
    G.ctx = SHOPS.map(() => ({ cust: [], carr: [], spawnT: 1, wave: 0, manT: 0, wk: {}, acc: 0 })); f.shops.forEach((s, i) => s.open && openCtx(i)); syncHk();
    use(f.f); if (!free(f.x, f.z)) { const p = nearestFree(f.x, f.z) || [-2, 2]; f.x = p[0]; f.z = p[1]; } use(0); zone(); return f;
  }
  /* Puts the bought stations in the production line. Every line is a chain: each station takes what the one before makes,
     and the last one makes the finished product. Goods that were in the wrong place afterwards move to the right one. */
  function stations(i) {
    const d = SHOPS[i], s = G.S.shops[i]; d.st = d.all.filter(a => !a.extra || s.bought['st:' + a.id]); d.st.forEach((a, k) => { const last = k === d.st.length - 1, nx = d.st[k + 1]; a.out = last ? d.final : a.mk; a.rs = last ? 1 : 0; if (k) a.in = [d.st[k - 1].out]; a.feed = !last && !!(a.extra || nx.extra && nx.id === 'pack'); a.tight = !!nx?.extra; }); if (!s.open) return;
    const move = (id, n) => { const k = kind(id), c = consumer(d, k); if (!c) return; if (c.id === 'counter') add(s.st[d.st[d.st.length - 1].id].out, id, n); else add(s.st[c.id].in, id, n); };
    for (const a of d.st) { const b = s.st[a.id]; for (const id of Object.keys(b.in)) if (!a.in || !a.in.includes(kind(id))) { const n = b.in[id]; delete b.in[id]; move(id, n); } for (const id of Object.keys(b.out)) if (kind(id) !== a.out) { const n = b.out[id]; delete b.out[id]; move(id, n); } b.belt = b.belt.filter(o => kind(o.id) === a.out && !a.feed || (move(o.id, 1), false)); }
  }
  const extras = i => SHOPS[i].more.filter(a => has(i, 'st:' + a.id)).length;
  /* Turns a 1.0 save into a 1.1 save. Nothing that was bought or earned is lost. */
  function upgrade(o) {
    const n = JSON.parse(JSON.stringify(o)); n.v = 2; n.was1 = true; n.x = -2; n.z = 1.8; let last = 0;
    (n.shops || []).forEach((s, i) => { s.money = s.paid || 0; if (s.open) last = i; if (i) return; const b = s.bought ||= {}, d = SHOPS[i], top = k => (b[`u:${k}:3`] ? 3 : b[`u:${k}:2`] ? 2 : b[`u:${k}:1`] ? 1 : 0), dep = top('dep'), sta = top('sta'), mac = top('mac'), sp = Math.max(sta, mac); delete s.paid; s.part = {};
      for (const a of d.st) { for (let l = 1; l <= dep; l++) b[`dep:${a.id}:${l}`] = 1; for (let l = 1; l <= sp; l++) b[`spd:${a.id}:${l}`] = 1; if (mac) b['bot:' + a.id] = 1; } for (let l = 1; l <= dep; l++) b['dep:counter:' + l] = 1; for (let l = 1; l <= sta; l++) b['reg:' + l] = 1; if (mac > 1) b['bot:register'] = 1; });
    if (n.shops?.[last]) n.shops[last].money += Number(o.money) || 0; delete n.money; return n; // the shared purse goes to the shop being built up
  }
  /* 1.1 -> 2.0: one building, one purse. The sushi restaurant and the abilities stay; the money of all five shops is added up. */
  function upgrade3(o) {
    const n = JSON.parse(JSON.stringify(o)); n.v = 3; const a = n.shops || [], part = q => Object.values(q.part || {}).reduce((x, y) => x + (Number(y) || 0), 0); n.money = a.reduce((t, q) => t + (Number(q.money) || 0) + part(q) + (q.open ? 0 : Number(q.openPaid) || 0), 0);
    n.earned = Number(a[0]?.earned) || 0; if (n.cur) { n.x = -2; n.z = 1.8; } n.cur = 0; n.f = 0; n.won = false; n.shops = a.slice(0, 1); n.hands = (n.hands || []).filter(id => /^(fish|cut|roll)/.test(id)); delete n.hotel; return n;
  }
  function pack() { SHOPS.forEach((_, i) => G.S.shops[i].open && inCtx(i, stash)); G.S.last = Date.now(); return JSON.stringify(G.S); }
  function stash() { // put moving things back into the saved shop
    const s = G.S.shops[G.S.cur];
    s.queue = G.cust.filter(c => c.st === 'q').map(({ rec, qty, got, acc, vip, look, bs }) => ({ rec, qty, got, acc, vip, look, bs }));
    s.tables = G.cust.filter(c => c.seat != null && c.st !== 'out').map(({ rec, qty, got, acc, vip, look, seat, eat }) => ({ rec, qty, got, acc, vip, look, seat, eat }));
    s.held = G.carr.flatMap(c => c.hands);
  }
  /* Restaurant and bar run at the same time, each with its own customers and staff. */
  const CK = ['cust', 'carr', 'spawnT', 'wave', 'manT', 'wk'];
  function inCtx(i, fn) { const S = G.S, c = G.ctx[i], sv = CK.map(k => G[k]), cur = S.cur; for (const k of CK) G[k] = c[k]; S.cur = i; const v = fn(); for (const k of CK) c[k] = G[k]; CK.forEach((k, j) => G[k] = sv[j]); S.cur = cur; return v; }
  function openCtx(i) { inCtx(i, () => fill(i)); }
  const stoolX = b => 3.5 + .95 * b, STZ = 2.98;
  function fill(i) {
    const S = G.S, d = SHOPS[i], s = S.shops[i];
    G.cust = s.queue.map((c, k) => ({ ...c, id: G.nid++, st: 'q', x: d.X + (d.stools ? stoolX(c.bs || 0) : 1.6 + k * 1.05), z: d.stools ? STZ : 3.6, wait: 0, slot: k, r: Math.PI, mv: false }));
    for (const c of s.tables) { const q = SEAT(c.seat); G.cust.push({ ...c, id: G.nid++, st: c.eat > 0 ? 'eat' : 'sit', x: d.X + q.x, z: q.z, r: q.r, wait: 0, mv: false }); }
    G.carr = []; syncCarriers(); if (G.carr[0]) G.carr[0].hands = s.held.slice();
    else s.held.forEach(id => { const c = consumer(d, kind(id)); c && (c.id === 'counter' ? add(s.counter, id, 1) : add(s.st[c.id].in, id, 1)); });
    s.held = []; G.spawnT = 1;
  }
  function zone() { const S = G.S, z = S.f ? 3 : S.x < 26.2 ? 0 : S.x < 43 ? 1 : S.x < 58.3 ? 2 : 4; G.zone = z; G.vi = z === 4 ? placeAt(Math.max(0, Math.floor((S.x - 58.7) / PW))) : -1; S.cur = z === 1 && S.shops[1].open ? 1 : z === 4 && S.shops[G.vi]?.open ? G.vi : 0; return z; }
  function syncCarriers() {
    const d = SHOPS[G.S.cur], n = carriers(d.i) + (tabs(d.i) ? 1 : 0);
    while (G.carr.length > n) for (const id of G.carr.pop().hands) { const c = consumer(d, kind(id)); if (c) put(d.i, c, id); }
    while (G.carr.length < n) G.carr.push({ id: G.nid++, x: d.X + 1 + G.carr.length * 2, z: -3.4, hands: [], job: null, path: null, t: 0, r: 0, mv: false });
  }

  /* ---------- derived numbers ---------- */
  const carriers = i => (has(i, 'h:carrier') ? 1 + (has(i, 'car:2') ? 1 : 0) + (has(i, 'car:3') ? 1 : 0) : 0);
  const spots = i => (SHOPS[i].place ? 2 + 2 * lvl(i, 'pl') : 0), worth = i => 1 + .35 * lvl(i, 'pri') + .25 * extras(i), playFee = i => SHOPS[i].v * 2.2 * worth(i), terrace = i => 4 * lvl(i, 'ter'), terFee = i => SHOPS[i].v * 1.5 * worth(i), spotOf = (i, c) => (c.tk != null ? TSPOT(c.tk) : SHOPS[i].place.spots[c.sp]); // guests pay again after using a place
  const has = (i, id) => !!G.S.shops[i].bought[id];
  const lvl = (i, c) => (has(i, `u:${c}:3`) ? 3 : has(i, `u:${c}:2`) ? 2 : has(i, `u:${c}:1`) ? 1 : 0);
  const belt = i => lvl(i, 'mac') > 0;             // the conveyor; it takes over from the carrier only
  const slv = (i, k, id) => (has(i, `${k}:${id}:3`) ? 3 : has(i, `${k}:${id}:2`) ? 2 : has(i, `${k}:${id}:1`) ? 1 : 0); // level of one station
  const cap = (i, id) => 8 + 6 * slv(i, 'dep', id), spd = (i, id) => 1 + .35 * slv(i, 'spd', id);
  const bot = (i, id) => has(i, 'bot:' + id), power = (i, id) => .85 * (bot(i, id) ? 1.6 : 1);
  const regLv = i => (has(i, 'reg:3') ? 3 : has(i, 'reg:2') ? 2 : has(i, 'reg:1') ? 1 : 0), regSpeed = i => .9 * (bot(i, 'register') ? 1.6 : 1) * (1 + .3 * regLv(i));
  const seats = i => (belt(i) ? 8 * lvl(i, 'exp') : 0), queueCap = i => SHOPS[i].stools || 5 + lvl(i, 'cli') + (rush() ? 4 : 0);
  const handCap = () => 4 + 2 * G.S.skills.carry, hand = () => 1 + .3 * G.S.skills.hand;
  const speed = () => 4.4 * (1 + .16 * G.S.skills.move), reach = () => .95 + .3 * G.S.skills.reach;
  const recipes = i => SHOPS[i].recipes.filter(([r], k) => k === 0 || has(i, 'r:' + r));
  const priceOf = (i, r) => SHOPS[i].v * SHOPS[i].recipes.find(x => x[0] === r)[1] * worth(i);
  const pct = i => { const q = SHOPS[i].seq, n = q.filter(p => has(i, p.id)).length; return n === q.length ? 100 : Math.floor(n / q.length * 100); };
  const next = i => SHOPS[i].seq.find(p => !has(i, p.id)) || null;                                  // recommended
  const padNext = (i, k) => SHOPS[i].pads[k].list.find(p => !has(i, p.id)) || null;                  // on one pad
  const locked = (i, p) => !!p.req && !has(i, p.req);
  const infl = () => priceFactor(priceLevel(G.S.earned)), wave = (base, min) => nice(Math.max(base * infl(), G.S.pr * min)); // never under the old price, and never under so many minutes of income
  const shopSum = SHOPS.map(d => d.seq.reduce((a, p) => a + p.cost, 0)), cost = p => wave(p.cost * (SHOPS[p.si].place ? SHOPS[p.si].v : 1), SHOP_MIN * p.cost / shopSum[p.si]);
  const isBuild = id => /^(bar|rec|fl|v:|hub:)/.test(id), hotelSum = Object.keys(HCOST).filter(k => !isBuild(k)).reduce((a, k) => a + HCOST[k], 0) + LOBBY_COST.reduce((a, c) => a + c, 0) + PIECE_COST.flat().reduce((a, c) => a + c, 0) * ROOMS + Array.from({ length: ROOMS }, (_, k) => room$(k)).reduce((a, c) => a + c, 0);
  /* Income per minute, averaged over two minutes and smoothed, so a rush hour or one big till does not shake the prices. */
  function rating(dt) {
    G.rt += dt; if (G.rt < 1) return; const d = G.rt; G.rt = 0; const S = G.S, t = S.time; while (G.inc.length && G.inc[0][0] < t - 120) G.inc.shift(); const w = Math.min(120, t - G.t0); if (w < 40) return;
    const avg = G.inc.reduce((a, x) => a + x[1], 0) / w * 60; S.rate = S.rate ? S.rate + (avg - S.rate) * (1 - Math.exp(-d / 60)) : avg; if (Math.abs(S.rate - S.pr) > S.pr * .07) S.pr = S.rate;
  }
  /* Transport: what one station earns is a small share of your income, so it stays useful at any size. */
  const hub = k => !!G.S.hotel.b['hub:' + HUBS[k].id], hubL = (k, t) => { let l = 0; while (G.S.hotel.b[`hu:${HUBS[k].id}:${t}:${l + 1}`]) l++; return l; }, hubs = () => HUBS.filter((_, k) => hub(k)).length;
  const hubPay = (k, t, n = 0) => { const L = q => hubL(k, q) + (q === t ? n : 0); return Math.max(G.S.pr, 3000) * (.009 + .004 * k + .006 * L('fare')) * (1 + .15 * L('fleet')) * (1 + .12 * L('hall')); }; // per minute
  const hubUp = () => HUBS.reduce((a, _, k) => a + (hub(k) ? .02 + .01 * hubL(k, 'hall') : 0), 0);
  function transit(dt) { HUBS.forEach((_, k) => { if (!hub(k)) return; G.hubT[k] -= dt; if (G.hubT[k] > 0) return; const T = 14 / (1 + .25 * hubL(k, 'fleet')); G.hubT[k] = T; const v = hubPay(k) * T / 60; earn(v); emit('trip', { k, v }); }); }
  const starUp = () => 1 + hubUp() + .08 * G.S.hotel.star; // a famous hotel fills the restaurant and the bar too
  function earn(v, shop) { const S = G.S; S.money += v; if (shop !== false) { S.earned += v; G.inc.push([S.time, v]); } }
  const income = () => { const t = G.S.time; return G.inc.reduce((a, x) => a + (x[0] >= t - 60 ? x[1] : 0), 0); };
  const interval = i => 5 * Math.pow(.76, lvl(i, 'cli')), tabs = i => (SHOPS[i].tables && has(i, 'h:carrier') ? SHOPS[i].tables.length * 2 : 0), crowd = i => (tabs(i) ? 1.35 : 1) + .45 * (belt(i) ? lvl(i, 'exp') : 0), perMin = (i, dc = 0) => 60 / (5 * Math.pow(.76, lvl(i, 'cli') + dc)) * crowd(i) * starUp();
  const rush = () => G.S.rushT >= RUSH_EVERY;
  const cCap = () => 5;
  /* ---------- floor, walls and walking ---------- */
  const C = .45, X0 = -13.5, Z0 = -21.45, GH = Math.ceil((SOUTH + 21.9) / C), grids = []; let grid, GW = 162;
  /* Ground floor: street, pier, restaurant, dining room, bar, reception. */
  const rects = () => {
    const S = G.S, np = placesOpen(), out = [[-13, np || S.hotel.star ? Math.min(P0 + PW * (np + 1), P0 + PW * PLACES.length) - 5.2 : 58, 7.4, SOUTH], [-4.6, 11.8, -7.5, 7.6], [-10.3, -4, -5.9, -2.6]], e = lvl(0, 'exp'); if (e) out.push([11.5, hallEnd(e) - .1, -3.9, 7.6]);
    if (S.shops[1].open) out.push([26.6, 42.8, -7.5, 7.6], [25.2, 27.2, 3.8, 6.2]); if (S.hotel.rec) out.push([REC.x0, REC.x1, -7.5, 7.6], [42.2, 44, 3.8, 6.2]);
    for (let k = 0; k < np; k++) { const X = P0 + PW * k; out.push([X - 4.6, X + 11.8, -7.5, 7.6], [X + AREA.gx0, X + AREA.gx1, -9, -7], [X + AREA.x0, X + AREA.x1, AREA.z0, AREA.z1]); } return out;
  };
  /* Terrace tables, and the walls and desks of the stations. */
  const southSolids = () => { const o = []; SHOPS.forEach((d, i) => { if (G.S.shops[i].open) for (let m = 0; m < lvl(i, 'ter'); m++) o.push([d.X + TERX[m] - .5, d.X + TERX[m] + .5, 14.7, 15.7]); }); HUBS.forEach((h, k) => { if (!hub(k)) return; const a = h.x - h.w / 2, b = h.x + h.w / 2; o.push([a, h.x - 1.9, 25, 25.3], [h.x + 1.9, b, 25, 25.3], [h.x - 4.6, h.x - 2.4, 27, 27.9]); if (k === 2) o.push([h.x + 2.5, b - .6, 27.2, 28.6]); if (k === 3) o.push([h.x + 8, h.x + 11, 26, 29]); }); return o; };
  const areaSolids = () => SHOPS.flatMap((d, i) => { const p = d.place, o = []; if (!p || !G.S.shops[i].open) return o; if (p.sol) for (let k = 0; k < spots(i); k++) { const q = p.sol(p.spots[k], k); if (q) o.push(q); } for (const b of [p.block, p.block2]) if (b) o.push(b); return o.map(q => [d.X + q[0], d.X + q[1], q[2], q[3]]); });
  const lobbySolid = { sofa: [[44.3, 46, 1.2, 4.6]], fountain: [[52.4, 54.8, 2.6, 5]], piano: [[44.2, 46.4, -6.4, -4.4]], aquarium: [[48, 51.2, -7.6, -6.7]], statue: [[55.6, 56.8, -.6, .6]] };
  /* Upper floors: landing with the lift, corridor, six rooms. */
  function floorPlan(f) {
    const r = [[50.6, 57.2, -7.4, 7.4], [29.6, 51, -1.3, 1.3]], o = [[53.9, 56.1, -7.6, -6.2]]; G.S.hotel.rooms.forEach((q, k) => { const m = ROOM(k); if (!q || m.f !== f) return; const { cx, cz } = m; r.push([cx - 3.35, cx + 3.35, cz - 2.95, cz + 2.95], [cx + 1.75, cx + 3.05, m.row ? 1 : -2, m.row ? 2 : -1]); const S = (x, z, w, d) => o.push([cx + x - w / 2, cx + x + w / 2, cz + z - d / 2, cz + z + d / 2]); S(-1.9, -1.75, 1.6, 2.2); if (q.lv.bath) S(-2.3, 1.9, 1.8, .9); if (q.lv.desk) S(3, -.4, .6, 1.5); }); return [r, o];
  }
  const solids = () => SHOPS.flatMap((d, i) => (G.S.shops[i].open ? [...d.st, REG, COUNTER, BIN, ...(d.stools ? [{ x: 5.4, z: STZ, w: 4.4, d: .4 }] : []), ...(d.tables || []).map(([x, z]) => ({ x, z, w: .9, d: .9 }))].map(s => [d.X + s.x - s.w / 2, d.X + s.x + s.w / 2, s.z - s.d / 2, s.z + s.d / 2]) : []));
  let R = [], O = [];
  /* Floor taken by the conveyor and its robots. */
  const beltSolids = () => SHOPS.flatMap((d, i) => { if (!G.S.shops[i].open || !belt(i)) return []; const X = d.X, o = [[X - 11, X + 11.35, -7.6, -6.5], [X + 10.5, X + 11.35, -7.3, 2.2], [X + 7.9, X + 11.35, 1.4, 2.2]]; if (i === 2) o.push([X - 11.3, X - 10.5, -7, .7]); const e = lvl(i, 'exp'); if (e) { o.push([X + 11.3, X + HALL + SEC * e + .1, -.4, .4]); for (let m = 0; m < e; m++) { const c = X + HALL + SEC * (m + .5); o.push([c - .8, c + .8, .4, 2], [c - .8, c + .8, -2, -.4]); } } return o; });
  const botSolids = () => SHOPS.flatMap((d, i) => { if (!G.S.shops[i].open) return []; const X = d.X, o = []; for (const s of d.st) { const b = robotSpot(s); if (bot(i, s.id) && b.z > -7) o.push([X + b.x - .25, X + b.x + .25, b.z - .25, b.z + .25]); } return o; });
  const side = s => s.x > 8.5 && s.z > -3;
  /* Where each station's robot is bolted down. */
  const robotSpot = s => side(s) ? { x: s.x, z: s.z - 1.05 } : s.id === 'pier' ? { x: -9.7, z: -4.6 } : s.field ? { x: s.x, z: -7.2 } : s.src && !s.tight ? { x: s.x + 1.75, z: s.z } : { x: s.x, z: -7.5 };
  /* The line itself: out of a station, along the back wall, down the right side, over the counter to the till. */
  const BZ = -6.95, BX = 10.9, pathC = {};
  const column = (d, r) => COUNTER.x - 2.2 + 4.4 / d.recipes.length * (d.recipes.findIndex(x => x[0] === r) + .5);
  function rounded(p, rad = .42) {
    const o = [p[0]]; for (let k = 1; k < p.length - 1; k++) { const a = p[k - 1], b = p[k], c = p[k + 1], l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(rad, l1 / 2, l2 / 2); if (q < .02) { o.push(b); continue; } const A = [b[0] + (a[0] - b[0]) / l1 * q, b[1] + (a[1] - b[1]) / l1 * q], C2 = [b[0] + (c[0] - b[0]) / l2 * q, b[1] + (c[1] - b[1]) / l2 * q]; for (let t = 0; t <= 8; t++) { const u = t / 8, v = 1 - u; o.push([v * v * A[0] + 2 * u * v * b[0] + u * u * C2[0], v * v * A[1] + 2 * u * v * b[1] + u * u * C2[1]]); } } o.push(p[p.length - 1]);
    const L = [0]; for (let k = 1; k < o.length; k++) L.push(L[k - 1] + Math.hypot(o[k][0] - o[k - 1][0], o[k][1] - o[k - 1][1])); return { p: o, L, len: L[L.length - 1] };
  }
  function line(i, a, id, seat) {
    const d = SHOPS[i], to = consumer(d, a.out), key = i + a.id + '>' + to.id + (seat != null ? 't' + seat : to === COUNTER ? recOf(id) : ''); if (pathC[key]) return pathC[key];
    const z = BZ + (a.id === 'cow' ? -.15 : a.id === 'coop' ? .15 : 0), p = [];
    if (a.id === 'cow') p.push([a.x - 1.3, a.z], [-10.9, a.z], [-10.9, z]); else if (side(a)) p.push([a.x + 1.1, a.z + .3], [BX, a.z + .3]); else { const x = a.x + (a.field ? 1.5 : a.id === 'pier' ? 0 : .92); p.push([x, a.z - a.d / 2 + .25], [x, z]); }
    if (to === COUNTER) { if (!side(a)) p.push([BX, z]); if (seat != null) { const q = SEAT(seat); p.push([BX, 0], [q.px, 0], [q.px, q.pz]); } else p.push([BX, COUNTER.z], [column(d, recOf(id)), COUNTER.z]); }
    else if (side(to)) p.push([BX, z], [BX, to.z - .3], [to.x + 1.1, to.z - .3]); else p.push([to.x - .92, z], [to.x - .92, to.z - to.d / 2 + .25]);
    return pathC[key] = rounded(p);
  }
  function along(q, d) { let k = 1; while (k < q.L.length - 1 && q.L[k] < d) k++; const t = Math.max(0, Math.min(1, (d - q.L[k - 1]) / (q.L[k] - q.L[k - 1] || 1))), a = q.p[k - 1], b = q.p[k]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  const beltSpeed = i => 1.9 * (1 + .4 * (lvl(i, 'mac') - 1));
  function conveyor(i, d, s, dt) {
    const v = beltSpeed(i) * dt, first = G.cust.find(c => c.slot === 0 && c.st === 'q');
    for (const a of d.st) {
      if (a.feed) continue; const b = s.st[a.id], to = consumer(d, a.out), B = b.belt; let lim = 1e9;
      for (let k = 0; k < B.length; k++) {
        const o = B[k], len = line(i, a, o.id, o.s).len; o.d = Math.min(o.d + v, len, to === COUNTER ? 1e9 : Math.max(o.d, lim)); lim = o.d - .42; if (o.d < len - .001) continue;
        if (o.s != null) { const c = G.cust.find(c => c.seat === o.s && c.st === 'sit' && c.rec === recOf(o.id)); if (c) served(i, c); else put(i, to, o.id); B.splice(k--, 1); } else if (room(i, to, o.id) > 0) { put(i, to, o.id); B.splice(k--, 1); }
      }
      if (!sum(b.out) || (B.length && B[B.length - 1].d < .42)) continue;
      const hungry = first && b.alt && b.out[d.final + ':' + first.rec] > 0 && !s.counter[d.final + ':' + first.rec]; b.alt = false; // tables and queue take turns
      if (to === COUNTER && !hungry) { const c = G.cust.find(c => c.st === 'sit' && b.out[d.final + ':' + c.rec] > 0 && c.qty - c.got > B.filter(o => o.s === c.seat && recOf(o.id) === c.rec).length); if (c) { const id = d.final + ':' + c.rec; add(b.out, id, -1); B.push({ id, d: 0, s: c.seat }); b.alt = true; continue; } }
      const inb = id => d.st.reduce((n, q) => n + (consumer(d, q.out) === to ? s.st[q.id].belt.filter(o => (to === COUNTER ? o.s == null && o.id === id : kind(o.id) === kind(id))).length : 0), 0);
      const ids = Object.keys(b.out).filter(id => room(i, to, id) - inb(id) > 0); if (!ids.length) continue;
      const want = first && d.final + ':' + first.rec, id = ids.includes(want) ? want : ids.sort((x, y) => (s.counter[x] || 0) + inb(x) - (s.counter[y] || 0) - inb(y))[0]; add(b.out, id, -1); B.push({ id, d: 0 });
    }
  }
  function free(x, z) {
    let ok = false; for (const r of R) if (x >= r[0] + .1 && x <= r[1] - .1 && z >= r[2] + .1 && z <= r[3] - .1) { ok = true; break; }
    if (!ok) return false;
    for (const o of O) if (x > o[0] - .32 && x < o[1] + .32 && z > o[2] - .32 && z < o[3] + .32) return false;
    return true;
  }
  function buildGrid() {
    const S = G.S; grids.length = 0; GW = Math.max(162, Math.ceil((P0 + PW * (placesOpen() + 1) - X0) / C)); for (let f = 0; f <= S.hotel.floors; f++) { let r, o; if (f) [r, o] = floorPlan(f); else { r = rects(); o = [...solids(), ...beltSolids(), ...botSolids(), ...areaSolids(), ...southSolids()]; if (S.hotel.rec) { o.push([DESK.x - DESK.w / 2, DESK.x + DESK.w / 2, DESK.z - DESK.d / 2, DESK.z + DESK.d / 2], [53.9, 56.1, -7.6, -6.2]); for (const l in lobbySolid) if (S.hotel.b['lob:' + l]) o.push(...lobbySolid[l]); } }
      R = r; O = o; const g = new Uint8Array(GW * GH); // drawn box by box, so it stays quick on a phone
      for (const q of r) for (let j = Math.max(0, Math.ceil((q[2] + .1 - Z0) / C)); j < GH && Z0 + j * C <= q[3] - .1; j++) for (let i = Math.max(0, Math.ceil((q[0] + .1 - X0) / C)); i < GW && X0 + i * C <= q[1] - .1; i++) g[j * GW + i] = 1;
      for (const q of o) for (let j = Math.max(0, Math.floor((q[2] - .32 - Z0) / C)); j < GH && Z0 + j * C < q[3] + .32; j++) for (let i = Math.max(0, Math.floor((q[0] - .32 - X0) / C)); i < GW && X0 + i * C < q[1] + .32; i++) if (X0 + i * C > q[0] - .32 && Z0 + j * C > q[2] - .32) g[j * GW + i] = 0; grids[f] = { r, o, g }; } use(0);
  }
  use = f => { const q = grids[f] || grids[0]; R = q.r; O = q.o; grid = q.g; }; // walk on this floor from now on
  const ci = x => Math.max(0, Math.min(GW - 1, Math.round((x - X0) / C))), cj = z => Math.max(0, Math.min(GH - 1, Math.round((z - Z0) / C)));
  function nearestFree(x, z) {
    const a = ci(x), b = cj(z);
    for (let r = 0; r < 40; r++) { let best = null, bd = 1e9; for (let j = b - r; j <= b + r; j++) for (let i = a - r; i <= a + r; i++) { if (Math.max(Math.abs(i - a), Math.abs(j - b)) !== r || i < 0 || j < 0 || i >= GW || j >= GH || !grid[j * GW + i]) continue; const e = (X0 + i * C - x) ** 2 + (Z0 + j * C - z) ** 2; if (e < bd) { bd = e; best = [X0 + i * C, Z0 + j * C]; } } if (best) return best; }
    return null;
  }
  function sight(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .15); for (let k = 0; k <= n; k++) if (!free(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false; return true; }
  let pg = new Float32Array(0), pf = new Int32Array(0), ps = new Int32Array(0), pn = 0; // kept between searches
  function findPath(ax, az, bx, bz) {
    if (!free(bx, bz)) { const p = nearestFree(bx, bz); if (!p) return null; [bx, bz] = p; }
    if (free(ax, az) && sight(ax, az, bx, bz)) return [[bx, bz]];
    const s0 = nearestFree(ax, az), e0 = nearestFree(bx, bz); if (!s0 || !e0) return null;
    const s = cj(s0[1]) * GW + ci(s0[0]), e = cj(e0[1]) * GW + ci(e0[0]), ex = e % GW, ez = (e / GW) | 0;
    if (pg.length !== GW * GH) { pg = new Float32Array(GW * GH); pf = new Int32Array(GW * GH); ps = new Int32Array(GW * GH); pn = 0; } pn++; const g = pg, from = pf, heap = [];
    const push = (f, n) => { let i = heap.length; heap.push([f, n]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, n]; };
    const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return top; };
    const h = n => Math.hypot(n % GW - ex, ((n / GW) | 0) - ez);
    g[s] = 0; from[s] = -1; ps[s] = pn; push(h(s), s); let found = false;
    while (heap.length) {
      const [f, n] = pop(); if (n === e) { found = true; break; } if (f > g[n] + h(n) + .001) continue;
      const x = n % GW, z = (n / GW) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= GW || nz >= GH) continue;
        const m = nz * GW + nx; if (!grid[m] || (dx && dz && (!grid[z * GW + nx] || !grid[nz * GW + x]))) continue;
        const c = g[n] + (dx && dz ? 1.414 : 1); if (ps[m] !== pn || c < g[m] - .0001) { ps[m] = pn; g[m] = c; from[m] = n; push(c + h(m), m); }
      }
    }
    if (!found) return null;
    const pts = [[bx, bz]]; for (let n = e; n !== -1; n = from[n]) pts.unshift([X0 + (n % GW) * C, Z0 + ((n / GW) | 0) * C]);
    const out = []; let cx = ax, cz = az, k = 0;
    while (k < pts.length) { let j = pts.length - 1; while (j > k && !sight(cx, cz, pts[j][0], pts[j][1])) j--; out.push(pts[j]); [cx, cz] = pts[j]; k = j + 1; }
    return out;
  }
  function follow(o, sp, dt) { // walk along o.path; true when arrived
    let left = sp * dt; o.mv = false;
    while (o.path && o.path.length && left > 0) {
      const [tx, tz] = o.path[0], dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
      if (d > .001) { o.r = Math.atan2(dx, dz); o.mv = true; }
      if (d <= left) { o.x = tx; o.z = tz; left -= d; o.path.shift(); } else { o.x += dx / d * left; o.z += dz / d * left; left = 0; }
    }
    return !o.path || !o.path.length;
  }

  /* ---------- stock ---------- */
  const consumer = (d, k) => (k === d.final ? COUNTER : d.st.find(s => s.in && s.in.includes(k)));
  function room(i, c, id) { const s = G.S.shops[i]; return c.id === 'counter' ? cap(i, 'counter') - (s.counter[id] || 0) : cap(i, c.id) - kindCount(s.st[c.id].in, kind(id)); }
  function put(i, c, id) { const s = G.S.shops[i]; c.id === 'counter' ? add(s.counter, id, 1) : add(s.st[c.id].in, id, 1); }
  const outLoad = b => sum(b.out) + b.soak.length;
  function chooseRecipe(i) { // the kitchen follows the orders in the queue, then evens out the stock
    const s = G.S.shops[i], have = {}, line1 = {}, want = {}, sit = {}; let cnt = false; const see = (id, n) => { const r = recOf(id); if (r) { have[r] = (have[r] || 0) + n; if (!cnt) line1[r] = (line1[r] || 0) + n; } };
    for (const k in s.st) { const b = s.st[k]; for (const id in b.in) see(id, b.in[id]); for (const id in b.out) see(id, b.out[id]); b.soak.forEach(x => see(x.id, 1)); b.belt.forEach(x => see(x.id, 1)); }
    cnt = true; for (const id in s.counter) see(id, s.counter[id]); G.carr.forEach(c => c.hands.forEach(id => see(id, 1))); G.S.hands.forEach(id => see(id, 1));
    G.cust.forEach((c, k) => { if (c.st !== 'out') want[c.rec] = (want[c.rec] || 0) + (c.qty - c.got) * (c.slot === 0 ? 1.5 : 1); if (c.st === 'sit' || c.st === 'walk') sit[c.rec] = (sit[c.rec] || 0) + c.qty - c.got; });
    let best = null, bs = -1e9; for (const [r] of recipes(i)) { const v = Math.max((want[r] || 0) - (have[r] || 0), ((sit[r] || 0) - (line1[r] || 0)) * 1.2 - (sit[r] ? 0 : 99)); if (v > bs) { bs = v; best = r; } } return best;
  }
  function canWork(i, a) { const b = G.S.shops[i].st[a.id]; return a.in.every(k => kindCount(b.in, k) > 0) && outLoad(b) < cap(i, a.id); }
  function finish(i, a) {
    const b = G.S.shops[i].st[a.id]; let rec;
    for (const k of a.in) { const id = Object.keys(b.in).find(x => kind(x) === k); rec ??= recOf(id); add(b.in, id, -1); }
    if (a.rs) rec = chooseRecipe(i);
    const id = a.out + (rec ? ':' + rec : ''), n = 1 + (Math.random() < .08 * G.S.skills.dbl && outLoad(b) + 1 < cap(i, a.id) ? 1 : 0);
    for (let k = 0; k < n; k++) a.soak ? b.soak.push({ id, t: a.soak / spd(i, a.id) }) : add(b.out, id, 1);
    emit('made', { i, st: a, id, n });
  }
  function work(i, a, power, dt) { const b = G.S.shops[i].st[a.id]; if (!canWork(i, a)) { b.p = 0; return false; } b.p += dt * power * spd(i, a.id) / a.t; while (b.p >= 1) { b.p -= 1; finish(i, a); if (!canWork(i, a)) { b.p = 0; break; } } return true; }
  /* Fields: sow a plot, wait for it to grow, harvest it. Returns goods harvested. */
  function farm(b, power, dt, store) {
    let k = b.plots.findIndex(p => p >= 1); if (k >= 0) { store.p += dt * power / .45; if (store.p >= 1) { store.p = 0; b.plots[k] = -1; return 2; } return 0; }
    k = b.plots.indexOf(-1); if (k >= 0) { store.p += dt * power / .35; if (store.p >= 1) { store.p = 0; b.plots[k] = 0; } return 0; } return -1;
  }

  /* ---------- player ---------- */
  const near = (s, x, z, X) => Math.hypot(Math.max(0, Math.abs(x - X - s.x) - s.w / 2), Math.max(0, Math.abs(z - s.z) - s.d / 2));
  /* Send the player somewhere, on any floor. */
  function travel(f, x, z, target) { const S = G.S; G.target = target || null; if (f !== S.f) { G.trip = { f, x, z, target }; x = LIFT.sx; z = LIFT.sz; } else G.trip = null;
    if (!S.f && Math.abs(x - S.x) > 38 && Math.max(x, S.x) > 58) { G.trip = G.trip || { f, x, z, target }; G.path = null; const k = bestHub(Math.abs(x - S.x)); if (k >= 0) return startRide(k, x, z); G.hop = [x, z]; G.lift = .7; emit('lift'); return; } /* far away: the shuttle */ use(S.f); G.path = findPath(S.x, S.z, x, z); use(0); }
  const rideT = (k, d) => Math.max(HUBS[k].min, Math.min(HUBS[k].max, d / HUBS[k].speed)), bestHub = d => { let b = -1; HUBS.forEach((_, k) => { if (hub(k) && (b < 0 || rideT(k, d) < rideT(b, d))) b = k; }); return b; };
  function startRide(k, x, z) { const S = G.S; G.ride = { k, x0: S.x, z0: S.z, x1: x, z1: z, t: 0, T: rideT(k, Math.abs(x - S.x)) }; G.path = null; G.act = null; S.cnt.ride++; emit('ride', { k }); }
  /* Takes the player to a shop (number), the reception ('rec') or a station ('hub:bus') */
  function rideTo(k, to) { if (!hub(k) || G.ride) return false; const x = to === 'rec' ? 49.6 : typeof to === 'string' ? HUBS.find(h => 'hub:' + h.id === to).x : SHOPS[to].X + 2.4, z = typeof to === 'string' && to !== 'rec' ? 26.6 : 9.6; G.trip = null; G.target = null; if (G.S.f) { G.S.f = 0; emit('floor', { f: 0 }); } startRide(k, x, z); return true; }
  function goTo(id, shop) {
    if (id === 'desk') return travel(0, DESK.sx, DESK.sz, { id }); if (id === 'lift') return travel(G.S.f, LIFT.sx, LIFT.sz, { id });
    if (id.startsWith('room:')) { const k = +id.slice(5), m = ROOM(k); return travel(m.f, m.cx + .6, m.cz + .6, { id }); }
    const i = shop ?? G.S.cur, s = [...SHOPS[i].st, REG, COUNTER, BIN].find(a => a.id === id); if (s) travel(0, SHOPS[i].X + s.sx, s.sz, { id, shop: i });
  }
  function toFloor(f) { if (f === G.S.f || f > G.S.hotel.floors) return; travel(f, LIFT.sx - 1.6, LIFT.sz + 1.6); }
  function walkTo(x, z) { travel(G.S.f, x, z); }
  function movePlayer(dt) {
    const S = G.S, m = Math.hypot(G.input.x, G.input.z); G.moving = false;
    if (G.ride) { const q = G.ride; q.t += dt; const u = Math.min(1, q.t / q.T), e = u * u * (3 - 2 * u); S.x = q.x0 + (q.x1 - q.x0) * e; S.z = [LANE[q.x1 < q.x0 ? 1 : 0], LANE[q.x1 < q.x0 ? 1 : 0], RAIL, 14][q.k]; G.face = q.x1 > q.x0 ? Math.PI / 2 : -Math.PI / 2; zone(); if (u < 1) return; G.ride = null; use(0); const p = nearestFree(q.x1, q.z1) || [q.x1, q.z1]; S.x = p[0]; S.z = p[1]; zone(); emit('rideEnd', { k: q.k }); const t = G.trip; G.trip = null; if (t) travel(t.f, t.x, t.z, t.target); return; }
    if (G.lift > 0) { G.lift -= dt; if (G.lift > 0) return; const t = G.trip; G.trip = null; if (G.hop) { use(0); const p = nearestFree(...G.hop) || G.hop; G.hop = null; S.x = p[0]; S.z = p[1]; zone(); emit('floor', { f: 0 }); if (t) travel(t.f, t.x, t.z, t.target); return; } if (t) { S.f = t.f; emit('floor', { f: S.f }); travel(S.f, t.x, t.z, t.target); } return; }
    use(S.f);
    if (m > .12) {
      G.path = null; G.target = null; G.trip = null; const k = Math.min(1, m) * speed() * dt / m, nx = S.x + G.input.x * k, nz = S.z + G.input.z * k;
      G.face = Math.atan2(G.input.x, G.input.z); G.moving = true;
      const stuck = !free(S.x, S.z); if (stuck || free(nx, S.z)) S.x = nx; if (stuck || free(S.x, nz)) S.z = nz;
    } else if (G.path) { const o = { x: S.x, z: S.z, path: G.path, r: G.face }; const done = follow(o, speed(), dt); S.x = o.x; S.z = o.z; G.face = o.r; G.moving = o.mv; if (done) { G.path = null; G.moving = false; if (G.trip) { G.lift = .8 / (1 + .3 * hl('st:lift')); emit('lift'); } } }
    use(0); zone();
  }
  function player(dt) {
    movePlayer(dt); G.busy = null; if (G.moving || G.lift > 0 || G.ride) { G.dwell = 0; G.act = null; return; } if (G.zone === 2 || G.zone === 3) return hotelWork(dt); if (G.zone === 1 && !G.S.shops[1].open || G.zone === 4 && !G.S.shops[G.vi]?.open) return; inCtx(G.S.cur, () => shopWork(dt));
  }
  function shopWork(dt) {
    const S = G.S, i = S.cur, d = SHOPS[i], s = S.shops[i];
    const R0 = reach(); let best = null, bd = 1e9;
    for (const a of [...d.st, REG, COUNTER, BIN]) { const q = near(a, S.x, S.z, d.X); const lim = a === BIN ? .9 : R0; if (q > lim) continue; const v = G.target && G.target.id === a.id && (G.target.shop ?? i) === i ? -1 : q + (a === BIN ? 1 : 0); if (v < bd) { bd = v; best = a; } }
    if (G.act !== best) { G.act = best; G.dwell = 0; G.pp = { p: 0 }; } if (!best) return; G.dwell += dt; G.face = turnTo(best, d.X);
    G.mv = (G.mv || 0) + dt; const tick = .11 / Math.min(1.6, hand()), H = S.hands, space = () => handCap() - H.length;
    if (best === BIN) { if (H.length && G.dwell > .9) { G.busy = 'bin'; if (G.mv > tick) { G.mv = 0; H.pop(); emit('drop', { st: BIN }); } } return; }
    if (best === REG) {
      if (s.till > 0) { const v = s.till; s.till = 0; earn(v); emit('collect', { i, v }); }
      if (serve(i, hand(), dt)) G.busy = 'serve'; return;
    }
    const give = H.findIndex(id => consumer(d, kind(id)) === best && room(i, best, id) > 0);
    if (give >= 0) { G.busy = 'move'; if (G.mv > tick) { G.mv = 0; put(i, best, H.splice(give, 1)[0]); emit('drop', { st: best }); } return; }
    if (best === COUNTER) return;
    const b = s.st[best.id], take = () => { G.busy = 'move'; if (G.mv > tick) { G.mv = 0; const id = Object.keys(b.out)[0]; add(b.out, id, -1); H.push(id); emit('take', { st: best }); } };
    if (best.src) {
      if (space() <= 0) return; if (sum(b.out)) return take();
      if (best.field) { const n = farm(b, hand() * spd(i, best.id), dt, G.pp); if (n >= 0) G.busy = 'farm'; if (n > 0) { for (let k = 0; k < n + (Math.random() < .08 * S.skills.dbl ? 1 : 0); k++) space() > 0 ? H.push(best.out) : sum(b.out) < cap(i, best.id) && add(b.out, best.out, 1); emit('made', { i, st: best, id: best.out, n, me: 1 }); } }
      else { G.busy = 'work'; G.pp.p += dt * hand() * spd(i, best.id) / best.t; if (G.pp.p >= 1) { G.pp.p = 0; const n = Math.random() < .08 * S.skills.dbl && space() > 1 ? 2 : 1; for (let k = 0; k < n; k++) H.push(best.out); emit('made', { i, st: best, id: best.out, n, me: 1 }); } }
      return;
    }
    const o = sum(b.out), can = canWork(i, best);
    if (o && space() > 0 && (!can || o >= space() || G.taking)) { G.taking = true; return take(); } G.taking = false;
    if (work(i, best, hand(), dt)) G.busy = 'work';
  }
  const turnTo = (a, X) => Math.atan2(X + a.x - G.S.x, a.z - G.S.z);
  /* ---------- buying ---------- */
  const hl = k => { let l = 0; while (G.S.hotel.b[`${k}:${l + 1}`]) l++; return l; }, H = () => G.S.hotel;
  const points = q => (q ? PIECES.reduce((a, p) => a + q.lv[p], 0) : 0), roomsOpen = () => H().rooms.filter(Boolean).length, lobbyN = () => LOBBY.filter(l => H().b['lob:' + l]).length;
  const nightPrice = (q, extra = 0) => NIGHT * (1 + .13 * (points(q) + extra)) * STAR_MULT[Math.max(1, H().star)];
  const status = () => ({ rooms: roomsOpen(), pts: H().rooms.reduce((a, q) => a + points(q), 0), lobby: lobbyN(), recep: H().b['st:recep'] ? 1 : 0, hk: hl('st:hk'), drinks: G.S.shops[1].open ? recipes(1).length : 0 });
  function stars() { const t = status(); let n = 0; for (const q of STARS) { if (Object.keys(q).some(k => t[k] < q[k])) break; n++; } return n; }
  /* Everything the hotel side can buy, as { id, cost, need }. need = why not yet. */
  function offer(id) {
    const h = H(), b = h.b, o = { id, need: null, done: false }, need = (ok, k, v) => { if (!ok && !o.need) o.need = [k, v]; }, [a, x, y, l] = id.split(':');
    if (id === 'bar') { o.cost = HCOST.bar; o.done = G.S.shops[1].open; need(lvl(0, 'exp') > 2, 'needExp'); }
    else if (a === 'v') { const i = placeI(x), k = SHOPS[i].slot; o.cost = PLACE_COST(k); o.done = G.S.shops[i].open; o.slot = k; if (k) need(G.S.shops[placeAt(k - 1)].open, 'needPlace', G.S.park.order[k - 1]); else need(h.star >= 1, 'needStar', 1); }
    else if (a === 'hub') { const q = HUBS.find(z => z.id === x), [n, v] = q.need; o.cost = q.base; o.done = !!b[id]; need(n === 'needBar' ? G.S.shops[1].open : n === 'needRec' ? h.rec : n === 'needStar' ? h.star >= v : placesOpen() >= v, n, v); }
    else if (a === 'hu') { const k = HUBS.findIndex(z => z.id === x); o.cost = HUBS[k].base * [.12, .3, .7][l - 1]; o.min = HUB_MIN[l - 1]; o.done = !!b[id]; need(hub(k), 'needHub', x); need(+l === 1 || b[`hu:${x}:${y}:${l - 1}`], 'needHub', x); }
    else if (id === 'rec') { o.cost = HCOST.rec; o.done = h.rec; need(G.S.shops[1].open, 'needBar'); }
    else if (a === 'fl') { o.cost = HCOST[id]; o.done = h.floors >= +x; need(h.rec, 'needRec'); need(h.floors >= x - 1, 'needFl', x - 1); if (+x > 1) need(h.star >= 3, 'needStar', 3); }
    else if (a === 'room') { o.cost = room$(+x); o.done = !!h.rooms[x]; need(h.floors >= ROOM(+x).f, 'needFl', ROOM(+x).f); need(+x % 6 === 0 || h.rooms[x - 1], 'needRoom', ROOM(Math.max(0, x - 1)).n); }
    else if (a === 'f') { const q = h.rooms[x]; o.cost = PIECE_COST[l - 1][PIECES.indexOf(y)]; o.done = !!q && q.lv[y] >= +l; need(!!q, 'needRoom', ROOM(+x).n); if (+l === 2) need(h.star >= 2, 'needStar', 2); if (+l === 3) need(h.star >= 4, 'needStar', 4); }
    else if (a === 'lob') { const k = LOBBY.indexOf(x); o.cost = LOBBY_COST[k]; o.done = !!b[id]; need(h.rec, 'needRec'); if (LOBBY_STAR[k]) need(h.star >= LOBBY_STAR[k], 'needStar', LOBBY_STAR[k]); }
    else { o.cost = HCOST[id]; o.done = !!b[id]; need(h.rec, 'needRec'); }
    o.cost = wave(o.cost, o.min ? o.min : isBuild(id) ? BUILD_MIN : HOTEL_MIN * o.cost / hotelSum); o.can = !o.done && !o.need && G.S.money >= o.cost; return o;
  }
  const nextPiece = k => { const q = H().rooms[k]; if (!q) return null; return PIECES.filter(p => q.lv[p] < 3).map(p => offer(`f:${k}:${p}:${q.lv[p] + 1}`)).sort((a, b) => !!a.need - !!b.need || a.cost - b.cost)[0] || null; };
  function buyHotel(id) {
    const o = offer(id), h = H(), S = G.S; if (!o.can) return false; S.money -= o.cost; const [a, x, y, l] = id.split(':');
    if (id === 'bar') { S.shops[1].open = true; buildGrid(); openCtx(1); } else if (a === 'v') { const i = placeI(x); S.shops[i].open = true; buildGrid(); openCtx(i); } else if (id === 'rec') h.rec = true; else if (a === 'fl') h.floors = +x; else if (a === 'room') h.rooms[x] = { lv: { bed: 1, bath: 0, desk: 0, light: 0, decor: 0 }, dirty: false }; else if (a === 'f') h.rooms[x].lv[y] = +l; else h.b[id] = 1;
    settle(); syncHk(); emit('hbuy', { id }); rate(); return true;
  }
  function rate() { const h = H(), n = stars(); if (n > h.star) { h.star = n; emit('star', { n }); if (n === 5 && !G.S.won) { G.S.won = true; emit('win'); } } }
  function settle() { buildGrid(); const S = G.S; use(S.f); if (!free(S.x, S.z)) { const q = nearestFree(S.x, S.z); if (q) [S.x, S.z] = q; } use(0); G.path = null; }
  function buy(i, id) { // restaurant and bar upgrades
    const S = G.S, s = S.shops[i], p = SHOPS[i].seq.find(q => q.id === id); if (!p || !s.open || has(i, id) || locked(i, p) || padNext(i, p.pad) !== p || S.money < cost(p)) return false;
    S.money -= cost(p); s.bought[id] = 1; if (p.type === 'st') { s.bought['h:' + SHOPS[i].more.find(a => a.id === p.at).role] = 1; stations(i); inCtx(i, () => G.carr.forEach(c => { c.job = null; c.path = null; })); } if (/^u:(mac:1|exp|pl|ter)|^bot|^st:/.test(id)) settle(); inCtx(i, syncCarriers); emit('buy', { i, p }); if (!s.full && SHOPS[i].seq.every(q => q.late || has(i, q.id))) { s.full = true; emit('shopDone', { i }); } rate(); return true;
  }

  /* ---------- customers and till ---------- */
  function serve(i, power, dt) {
    const s = G.S.shops[i], c = G.cust.find(c => c.st === 'q' && c.slot === 0); if (!c || !c.here) return false;
    const id = SHOPS[i].final + ':' + c.rec; if (!(s.counter[id] > 0)) return false;
    c.p = (c.p || 0) + dt * power / .5; if (c.p < 1) return true; c.p = 0;
    add(s.counter, id, -1); served(i, c); return true;
  }
  function served(i, c) { // one product reaches a customer, at the till or at a table
    const val = priceOf(i, c.rec) * (rush() ? 1.5 : 1) * (c.vip ? 3 : 1); c.got++; c.acc += val; c.wait = 0; sold(i, c.rec, 1, val);
    if (c.got < c.qty) return emit('serve', { x: c.x, z: c.z }); if (c.seat != null || c.tb != null) { c.st = 'eat'; c.eat = 5; return emit('serve', { x: c.x, z: c.z }); } pay(i, c); if (c.bs != null) { c.st = 'eat'; c.eat = 3.5; }
  }
  function pay(i, c) { const s = G.S.shops[i]; let tip = 0; if (Math.random() < (c.seat != null || c.tb != null ? .45 : .28)) tip = c.acc * (.1 + Math.random() * .2) * (1 + .5 * G.S.skills.tips); s.till += c.acc + tip; s.earned += tip; emit('sale', { i, v: c.acc, tip, vip: c.vip, x: c.x, z: c.z, table: c.seat != null || c.tb != null }); c.st = 'out'; c.k = 0; if (c.vip) G.S.cnt.vip++; if (c.seat != null || c.tb != null || c.bs != null) return; if (!SHOPS[i].place) return void toTerrace(i, c); { const n = spots(i), used = new Set(G.cust.map(q => q.sp)); for (let k = 0; k < n; k++) if (!used.has(k)) { const q = SHOPS[i].place.spots[k]; c.sp = k; c.st = 'go'; c.wp = areaWay(q); return; } } toTerrace(i, c); }
  /* After paying, some guests take it outside to the terrace across the street. */
  function toTerrace(i, c) { const n = terrace(i); if (!n) return false; const used = new Set(G.cust.map(q => q.tk)); for (let k = 0; k < n; k++) if (!used.has(k)) { const q = TSPOT(k); c.tk = k; c.st = 'go'; c.wp = [[q[0], 9.4], [q[0], 13.4], [q[0], q[1]]]; return true; } return false; }
  const areaWay = q => [[1.6, 5.2], [10.4, 5.2], [10.4, q[1] + .1], [q[0], q[1]]]; // round the counter, through the gate
  function sold(i, r, n, val) {
    const s = G.S.shops[i]; s.sold[r] = (s.sold[r] || 0) + n; s.rev[r] = (s.rev[r] || 0) + val; s.count += n; s.earned += val;
    while (s.miss < MILESTONES.length && s.count >= MILESTONES[s.miss]) { const v = MILE_PAY[s.miss] * SHOPS[i].v; earn(v, false); emit('mile', { i, n: MILESTONES[s.miss], v }); s.miss++; }
  }
  function customers(dt) {
    const S = G.S, i = S.cur, d = SHOPS[i], s = S.shops[i], q = G.cust.filter(c => c.st === 'q'), n = seats(i);
    G.spawnT -= dt * (rush() ? 2.6 : 1); if (G.wave > 0) G.spawnT = Math.min(G.spawnT, .45);
    if (G.spawnT <= 0) {
      G.spawnT = interval(i) / crowd(i) / starUp() * (.7 + Math.random() * .6); if (G.wave > 0) G.wave--;
      const busy = new Set(G.cust.filter(c => c.st !== 'out').map(c => c.seat)), open = Array.from({ length: n }, (_, k) => k).filter(k => !busy.has(k)), taken = new Set(G.cust.filter(c => c.st !== 'out').map(c => c.bs)), tbs = tabs(i), tk = new Set(G.cust.filter(c => c.st !== 'out').map(c => c.tb)), ft = Array.from({ length: tbs }, (_, k) => k).filter(k => !tk.has(k)), full = d.stools ? taken.size - (taken.has(undefined) ? 1 : 0) >= d.stools : q.length >= queueCap(i), e = crowd(i) - 1, sit = open.length && (full || Math.random() < (e + .15) / (1 + e));
      const tab = ft.length && (full || Math.random() < .5); if (sit || tab || !full) {
        const rs = recipes(i), w = rs.map(([r]) => (s.counter[d.final + ':' + r] || s.st[d.st[d.st.length - 1].id].out[d.final + ':' + r] ? 3 : 1)); let k = Math.random() * w.reduce((a, b) => a + b, 0), j = 0; while ((k -= w[j]) > 0 && j < rs.length - 1) j++;
        const vip = s.count >= 10 && Math.random() < .06, dir = Math.random() < .5 ? -1 : 1, c = { id: G.nid++, st: 'q', x: d.X + dir * 13, z: 9 + Math.random() * 2, rec: rs[j][0], qty: s.count < 6 ? 1 : 1 + Math.floor(Math.random() * 2.7), got: 0, acc: 0, vip, look: Math.floor(Math.random() * 16), wait: 0, r: 0, mv: true };
        if (sit) { c.seat = open[Math.floor(Math.random() * open.length)]; c.st = 'walk'; c.x = d.X + (dir < 0 ? 2 : hallEnd(lvl(i, 'exp')) + 2); c.wp = way(i, c.seat); } else if (tab) { c.tb = ft[Math.floor(Math.random() * ft.length)]; c.st = 'walk'; const q = TSEAT(d, c.tb); c.wp = [[q.ax, 8.6], [q.ax, q.z], [q.x, q.z]]; } else { if (d.stools) for (let b = 0; b < d.stools; b++) if (!taken.has(b)) { c.bs = b; break; } q.push(c); } G.cust.push(c); if (vip) emit('vip');
      }
    }
    q.forEach((c, k) => {
      c.slot = k; const tx = d.X + (d.stools ? stoolX(c.bs || 0) : 1.6 + k * 1.05), tz = d.stools ? STZ : 3.6; step(c, tx, tz, 3.4 * dt); c.here = Math.hypot(c.x - tx, c.z - tz) < .15; if (!c.mv) c.r = k && !d.stools ? -Math.PI / 2 : Math.PI;
      if (k === 0 && c.here) { c.wait += dt; if (c.wait > 14 && !s.counter[d.final + ':' + c.rec]) { const alt = recipes(i).find(([r]) => s.counter[d.final + ':' + r]); if (alt) { c.rec = alt[0]; c.wait = 0; } } } // tired of waiting: orders something that is ready
    });
    for (const c of G.cust) {
      if (c.st === 'walk') { if (step(c, d.X + c.wp[0][0], c.wp[0][1], 3.6 * dt)) { c.wp.shift(); if (!c.wp.length) { c.st = c.tb != null ? 'tb' : 'sit'; c.r = (c.tb != null ? TSEAT(d, c.tb) : SEAT(c.seat)).r; c.mv = false; } } }
      else if (c.st === 'sit' || c.st === 'tb') { c.wait += dt; if (c.wait > 16 && !(c.tb != null && G.carr.some(o => o.job && o.job.guest === c))) { c.wait = 0; const out = s.st[d.st[d.st.length - 1].id].out, alt = recipes(i).find(([r]) => out[d.final + ':' + r]); if (alt && !out[d.final + ':' + c.rec]) c.rec = alt[0]; } }
      else if (c.st === 'eat') { c.eat -= dt; if (c.eat <= 0 && c.tb != null) { pay(i, c); const q = TSEAT(d, c.tb); c.wp = [[q.ax, q.z], [q.ax, 8.8], [q.ax + (c.id % 2 ? 9 : -9), 10.4]]; } else if (c.eat <= 0 && c.seat == null) { if (!toTerrace(i, c)) { c.st = 'out'; c.k = 0; } } else if (c.eat <= 0) { pay(i, c); c.wp = way(i, c.seat).reverse().slice(1).concat([[SEAT(c.seat).ax + (c.id % 2 ? 9 : -9), 10.4]]); } }
      else if (c.st === 'go') { if (step(c, d.X + c.wp[0][0], c.wp[0][1], 4.8 * dt)) { c.wp.shift(); if (!c.wp.length) { c.st = 'play'; c.mv = false; c.r = spotOf(i, c)[2]; c.nap = (c.tk != null ? 10 : d.place.t) * (.85 + Math.random() * .3); } } }
      else if (c.st === 'play') { c.nap -= dt; if (c.nap <= 0) { const v = (c.tk != null ? terFee(i) : playFee(i)) * (rush() ? 1.5 : 1) * (c.vip ? 3 : 1); s.till += v; s.earned += v; emit('sale', { i, v, tip: 0, vip: c.vip, x: c.x, z: c.z, table: true }); const q = spotOf(i, c); if (c.tk != null) { c.tk = undefined; c.was = 1; c.st = 'out'; c.wp = [[q[0], 12.6], [q[0] + (c.id % 2 ? 11 : -11), 10.2]]; continue; } c.sp = undefined; c.st = 'out'; c.wp = [...areaWay(q).slice(0, 3).reverse(), [c.id % 2 ? 11 : -4, 10], [c.id % 2 ? 19 : -13, 10.4]]; } }
      else if (c.st === 'out') { const w = c.wp ? c.wp[0] && [d.X + c.wp[0][0], c.wp[0][1]] : [[d.X + .2, 6], [d.X - 1, 9.6], [d.X - 14, 10]][c.k]; if (!w) c.gone = true; else if (step(c, w[0], w[1], 3.6 * dt)) { if (c.wp) c.wp.shift(); else if (++c.k > 2) c.gone = true; } }
    }
    G.cust = G.cust.filter(c => !c.gone);
  }
  /* The way from the street to a seat; the far side of the belt is reached around its end. */
  function way(i, k) { const q = SEAT(k), e = hallEnd(lvl(i, 'exp')) - .5; return q.side > 0 ? [[q.ax, 9], [q.ax, q.z], [q.x, q.z]] : [[e, 9], [e, -2.9], [q.ax, -2.9], [q.ax, q.z], [q.x, q.z]]; }
  function step(c, tx, tz, l) { const dx = tx - c.x, dz = tz - c.z, q = Math.hypot(dx, dz); c.mv = q > .02; if (c.mv) c.r = Math.atan2(dx, dz); if (q <= l) { c.x = tx; c.z = tz; return true; } c.x += dx / q * l; c.z += dz / q * l; return false; }

  /* ---------- staff ---------- */
  function workers(dt) {
    const i = G.S.cur, d = SHOPS[i], s = G.S.shops[i]; G.wk = {};
    for (const a of d.st) {
      const b = s.st[a.id], sp = power(i, a.id); if (a.feed) for (const id of Object.keys(b.out)) { const to = d.st[d.st.indexOf(a) + 1]; while (b.out[id] > 0 && room(i, to, id) > 0) { add(b.out, id, -1); put(i, to, id); } } if (b.plots) for (let k = 0; k < 6; k++) if (b.plots[k] >= 0 && b.plots[k] < 1) b.plots[k] = Math.min(1, b.plots[k] + dt * spd(i, a.id) / 5);
      if (b.soak.length) b.soak = b.soak.filter(x => { x.t -= dt; if (x.t > 0) return true; add(b.out, x.id, 1); return false; });
      if (!has(i, 'h:' + a.role)) continue;
      if (!a.src) { G.wk[a.id] = work(i, a, sp, dt); continue; }
      const space = cap(i, a.id) - sum(b.out); if (space <= 0) continue;
      if (a.field) { const n = farm(b, sp * spd(i, a.id), dt, b); G.wk[a.id] = n >= 0; if (n > 0) add(b.out, a.out, Math.min(space, n + (Math.random() < .08 * G.S.skills.dbl ? 1 : 0))); }
      else { G.wk[a.id] = true; b.p += dt * sp * spd(i, a.id) / a.t; if (b.p >= 1) { b.p = 0; add(b.out, a.out, Math.min(space, Math.random() < .08 * G.S.skills.dbl ? 2 : 1)); } }
    }
    if (has(i, 'h:cashier')) G.wk.register = serve(i, regSpeed(i), dt);
    if (has(i, 'h:manager') && s.till > 0) { G.manT = (G.manT || 0) + dt; if (G.manT > 1.2) { G.manT = 0; const v = s.till; s.till = 0; earn(v); emit('auto', { i, v }); } }
    if (belt(i)) conveyor(i, d, s, dt); for (const c of G.carr) carrier(c, i, d, s, dt);
  }
  function carrier(c, i, d, s, dt) {
    const v = 3.6;
    const go = a => { c.path = findPath(c.x, c.z, d.X + a.sx + (c.id % 2 ? .35 : -.35), a.sz); };
    if (!c.job) {
      if (c === G.carr[0] && d.tables && !c.hands.length) { // the first one is the waiter of the bar tables, the others are the transporters
        c.wait1 = true; c.mv = false; if ((c.t -= dt) > 0) return; c.t = .25;
        const g = G.cust.filter(x => x.st === 'tb' && !G.carr.some(o => o.job && o.job.guest === x)).sort((a, b) => b.wait - a.wait).find(x => s.counter[d.final + ':' + x.rec] || s.st[d.st[d.st.length - 1].id].out[d.final + ':' + x.rec]);
        if (g) { const id = d.final + ':' + g.rec, a = d.st[d.st.length - 1], from = s.st[a.id].out[id] ? a : COUNTER, n = Math.min(g.qty - g.got, from === a ? s.st[a.id].out[id] : s.counter[id], 4); c.job = { a: from, take: { [id]: n }, st: 'from', guest: g, to: { ...TSEAT(d, g.tb) } }; go(from); } return;
      }
      if (c.hands.length) { const to = consumer(d, kind(c.hands[0])); if (!to) { c.hands = []; return; } c.job = { to, take: {}, st: 'to' }; go(to); return; }
      c.t -= dt; c.mv = false; if (c.t > 0) return; c.t = .25; const lim = cCap(i); let best = null, bs = 0; const first = G.cust.find(x => x.slot === 0 && x.st === 'q');
      for (const a of d.st) {
        const b = s.st[a.id]; if (a.feed || !sum(b.out)) continue; const to = consumer(d, a.out), take = {}; let n = 0, bonus = 0;
        const inb = id => G.carr.reduce((t, o) => t + (o !== c && o.job && o.job.to === to ? o.hands.concat(...Object.entries(o.job.take).map(([k, m]) => Array(m).fill(k))).filter(k => (to === COUNTER ? k === id : true)).length : 0), 0);
        for (const id in b.out) { const already = to === COUNTER ? 0 : n; const m = Math.min(b.out[id], room(i, to, id) - inb(id) - already, lim - n); if (m > 0) { take[id] = m; n += m; if (to === COUNTER && first && id === d.final + ':' + first.rec && !s.counter[id]) bonus = 1.5; } }
        if (!n) continue; const have = to === COUNTER ? sum(s.counter) / recipes(i).length : kindCount(s.st[to.id].in, a.out);
        const sc = n / lim + (1 - have / cap(i, to.id)) * 1.2 + bonus + (to === COUNTER ? .8 : 0) + (sum(b.out) >= cap(i, a.id) ? .5 : 0); if (sc > bs && (n >= Math.min(3, lim) || have < 2)) { bs = sc; best = { a, to, take, st: 'from' }; }
      }
      if (best) { c.job = best; go(best.a); } return;
    }
    if (!follow(c, v, dt)) return; c.t -= dt; const j = c.job;
    if (j.st === 'from') {
      c.r = Math.atan2(d.X + j.a.x - c.x, j.a.z - c.z); if (c.t > 0) return; const out = j.a === COUNTER ? s.counter : s.st[j.a.id].out, id = Object.keys(j.take).find(k => j.take[k] > 0 && out[k] > 0);
      if (id && c.hands.length < cCap(i)) { add(out, id, -1); add(j.take, id, -1); c.hands.push(id); c.t = .1; return; }
      j.take = {}; if (!c.hands.length) { c.job = null; return; } j.st = 'to'; go(j.to); return;
    }
    c.r = Math.atan2(d.X + j.to.x - c.x, j.to.z - c.z); if (c.t > 0) return;
    if (j.guest) { const g = j.guest; if (g.st === 'tb' && c.hands.length && recOf(c.hands[0]) === g.rec) { c.hands.pop(); c.t = .25; served(i, g); if (c.hands.length && g.st === 'tb') return; } c.job = null; c.t = 0; return; }
    const k = c.hands.findIndex(id => room(i, j.to, id) > 0); if (k >= 0) { put(i, j.to, c.hands.splice(k, 1)[0]); c.t = .1; }
    if (!c.hands.length) { c.job = null; c.t = 0; }
  }

  /* ---------- hotel: check-in, sleeping, cleaning ---------- */
  const occ = k => G.guests.find(g => g.k === k && g.st !== 'q' && g.st !== 'out'), freeRoom = () => { let b = -1, bp = -1; H().rooms.forEach((q, k) => { if (q && !q.dirty && !occ(k) && points(q) > bp) { bp = points(q); b = k; } }); return b; };
  const arrive = (extra = 0) => 9 / (1 + .35 * H().star + .3 * (hl('st:ads') + extra)), hSpeed = k => 1 + .4 * hl(k);
  const roomState = k => (occ(k) ? 'busy' : H().rooms[k]?.dirty ? 'dirty' : 'free');
  function syncHk() { const n = hl('st:hk'); while (G.hk.length < n) G.hk.push({ id: G.nid++, x: 52.5 + G.hk.length, z: 2, f: 1, r: 0, path: null, k: -1, t: 0, mv: false }); G.hk.length = Math.min(G.hk.length, n); }
  function ride(o, f, x, z) { o.legs = o.f === f ? [[f, x, z]] : [[o.f, LIFT.sx, LIFT.sz], ['lift', f], [f, x, z]]; o.path = null; }
  function moving(o, sp, dt) { // walks the planned legs, taking the lift between floors; true when there
    const l = o.legs?.[0]; if (!l) return true; if (l[0] === 'lift') { o.hide = true; o.t = (o.t || 0) + dt; o.mv = false; if (o.t < 1.2) return false; o.t = 0; o.hide = false; o.f = l[1]; o.x = LIFT.sx; o.z = LIFT.sz; o.legs.shift(); return false; }
    if (!o.path) { use(o.f); o.path = findPath(o.x, o.z, l[1], l[2]) || [[l[1], l[2]]]; use(0); } if (follow(o, sp, dt)) { o.path = null; o.legs.shift(); } return !o.legs.length;
  }
  function checkIn(power, dt) {
    const c = G.guests.find(g => g.st === 'q' && g.slot === 0); if (!c || !c.here) return false; const k = freeRoom(); if (k < 0) return false; c.p = (c.p || 0) + dt * power / 1.6; if (c.p < 1) return true;
    const q = H().rooms[k], v = nightPrice(q) * (c.vip ? 2 : 1), m = ROOM(k); c.k = k; c.st = 'go'; c.paid = v; earn(v); H().earned += v; H().count++; ride(c, m.f, m.cx - .5, m.cz - .6); emit('checkin', { v, k, vip: c.vip }); return true;
  }
  function clean(k, power, dt) { const q = H().rooms[k]; q.p = (q.p || 0) + dt * power / 2.6; if (q.p >= 1) { q.p = 0; q.dirty = false; emit('clean', { k }); } }
  function hotelWork(dt) {
    const S = G.S; let a = null; G.pk = -1;
    if (!S.f) { if (H().rec && near(DESK, S.x, S.z, 0) < reach()) a = DESK; } else H().rooms.forEach((q, k) => { const m = ROOM(k); if (q && m.f === S.f && Math.abs(S.x - m.cx) < 3.4 && Math.abs(S.z - m.cz) < 3) { a = { id: 'room:' + k, x: m.cx, z: m.cz }; G.pk = k; } });
    if (!a || G.act?.id !== a.id) G.dwell = 0; G.act = a; if (!a) return; G.dwell += dt;
    if (a === DESK) { G.face = Math.atan2(DESK.x - S.x, DESK.z - S.z); if (checkIn(hand(), dt)) G.busy = 'serve'; } else if (H().rooms[G.pk].dirty) { clean(G.pk, hand(), dt); G.busy = 'work'; }
  }
  function hotel(dt) {
    const h = H(); if (!h.rec || !roomsOpen()) return; const q = G.guests.filter(g => g.st === 'q');
    G.gT = (G.gT ?? 2) - dt; if (G.gT <= 0) { G.gT = arrive() * (.7 + Math.random() * .6); if (q.length < 4 + h.star) { const c = { id: G.nid++, st: 'q', f: 0, x: 49.6 + (Math.random() < .5 ? -13 : 9), z: 10, r: 0, mv: true, look: Math.floor(Math.random() * 16), vip: h.star > 2 && Math.random() < .08, k: -1 }; G.guests.push(c); q.push(c); } }
    q.forEach((c, k) => { c.slot = k; const tz = -.35 + k * 1.05, tx = 49.6 + (k > 5 ? (k - 5) * 1.05 : 0), z = Math.min(tz, 5.2); step(c, tx, z, 3.4 * dt); c.here = Math.hypot(c.x - tx, c.z - z) < .1; if (!c.mv) c.r = Math.PI; });
    for (const c of G.guests) {
      if (c.st === 'go') { if (moving(c, 3.4, dt)) { c.st = 'sleep'; c.t = 0; c.nap = 20 + Math.random() * 8; const m = ROOM(c.k); c.x = m.cx - 1.9; c.z = m.cz - 1.75; c.mv = false; } }
      else if (c.st === 'sleep') { c.nap -= dt; if (c.nap <= 0) { const m = ROOM(c.k); c.x = m.cx - .5; c.z = m.cz - .6; c.st = 'out'; h.rooms[c.k].dirty = true; if (Math.random() < .35) { const v = c.paid * (.1 + Math.random() * .2) * (1 + .5 * G.S.skills.tips); earn(v); h.earned += v; emit('htip', { v, c }); } ride(c, 0, 52.4, 9.8); } }
      else if (c.st === 'out') { if (moving(c, 3.6, dt)) c.gone = true; }
    }
    G.guests = G.guests.filter(c => !c.gone);
    G.wk2 = h.b['st:recep'] ? checkIn(.9 * hSpeed('st:rspd'), dt) : false;
    for (const o of G.hk) {
      if (o.k < 0) { o.busy = false; o.mv = false; const k = h.rooms.findIndex((r, j) => r?.dirty && !G.hk.some(x => x.k === j)); if (k >= 0) { o.k = k; const m = ROOM(k); ride(o, m.f, m.cx + .6, m.cz + .6); } continue; }
      if (!h.rooms[o.k]?.dirty) { o.k = -1; o.legs = null; o.path = null; continue; } if (moving(o, 3.7, dt)) { o.busy = true; clean(o.k, .85 * hSpeed('st:hspd'), dt); }
    }
  }
  function step1(dt) {
    const S = G.S, was = rush(); S.time += dt; S.rushT += dt; if (S.rushT >= RUSH_EVERY + RUSH_LEN) S.rushT = 0; if (rush() !== was) { if (!was) G.ctx.forEach(c => c.wave = 7); emit(was ? 'rushEnd' : 'rush'); }
    rating(dt); transit(dt); feats(dt); player(dt); SHOPS.forEach((d, i) => { if (!S.shops[i].open) return; let t = dt; if (d.place && (S.f || Math.abs(d.X + 3 - S.x) > 36)) { const c = G.ctx[i]; c.acc += dt; if (c.acc < .1) return; t = c.acc; c.acc = 0; } inCtx(i, () => { workers(t); customers(t); }); }); hotel(dt); /* places out of sight take bigger steps */
  }
  /* ---------- achievements and adverts ---------- */
  const feat = { sold: () => G.S.shops.reduce((a, q) => a + q.count, 0), earned: () => G.S.earned, star: () => G.S.hotel.star, places: placesOpen, full: () => G.S.shops.filter(q => q.open && q.full).length, vip: () => G.S.cnt.vip, extra: () => SHOPS.reduce((a, _, i) => a + extras(i), 0), hubs, ride: () => G.S.cnt.ride, deco: () => G.S.shops.filter(q => Object.keys(q.deco).length).length };
  function feats(dt, quiet) { G.achT -= dt; if (G.achT > 0 && !quiet) return; G.achT = 1; for (const a of ACH) if (!G.S.ach[a.id] && feat[a.of]() >= a.goal) { G.S.ach[a.id] = 1; if (!quiet) emit('ach', { a }); } }
  /* What a video may add: the missing part of a price, if most of it is there already. 0 = not now. */
  const adGain = cost => { const S = G.S, m = cost - S.money; return m > S.pr * ADS.secs / 60 && S.time >= S.adT && m <= cost * ADS.share && m <= Math.max(300, S.pr * ADS.minutes) ? Math.ceil(m) : 0; };
  function adPaid(v) { G.S.money += v; G.S.adT = G.S.time + ADS.every; }
  const skillCost = k => wave(SKILLS[k][G.S.skills[k]], SKILL_MIN[G.S.skills[k]]);
  function decorate(i, k, n) { const q = G.S.shops[i]; if (!q.full || !DECO[k] || !(n >= 0 && n < DECO[k].length)) return false; if (n) q.deco[k] = n; else delete q.deco[k]; return true; }
  function buySkill(k) { const S = G.S; if (S.skills[k] > 3 || S.money < skillCost(k)) return false; S.money -= skillCost(k); S.skills[k]++; emit('skill', { k }); return true; }

  /* ---------- what to do next ---------- */
  /* The best next purchase in the whole building: the cheapest useful one, with new departments first. */
  function plan() {
    const S = G.S, h = H(), l = []; SHOPS.forEach((_, i) => { const p = S.shops[i].open && next(i); if (p) l.push({ i, p, cost: cost(p), w: cost(p) }); });
    const put = (id, f = 1) => { const o = offer(id); if (!o.done && !o.need) l.push({ id, cost: o.cost, w: o.cost * f }); }; put('bar', .6); put('rec', .5); put('fl:1', .4); put('fl:2', .5); { const n = placesOpen(); if (n < PLACES.length) put('v:' + S.park.order[n], .6); } HUBS.forEach((q, k) => { put('hub:' + q.id, .5); if (hub(k)) for (const t of HUBK) { const l = hubL(k, t) + 1; if (l < 4) put(`hu:${q.id}:${t}:${l}`, .8); } });
    if (h.rec) { for (let k = 0; k < ROOMS; k++) put('room:' + k, .7); for (const x of LOBBY) put('lob:' + x); for (const x in HCOST) if (/^st/.test(x) && (!/:[23]$/.test(x) || h.b[x.replace(/\d$/, n => n - 1)])) put(x, .6); h.rooms.forEach((_, k) => { const o = nextPiece(k); if (o && !o.need) l.push({ id: o.id, cost: o.cost, w: o.cost }); }); }
    return l.sort((a, b) => a.w - b.w)[0] || null;
  }
  function goal() {
    const S = G.S, h = H(), p = plan(); if (p && S.money >= p.cost) return { k: 'buy', id: null, plan: p };
    if (h.rec && roomsOpen()) { const w = G.guests.some(g => g.st === 'q' && g.here), f = freeRoom(); if (w && f >= 0 && !h.b['st:recep']) return { k: 'desk', id: 'desk' }; const d = h.rooms.findIndex((q, k) => q?.dirty && !G.hk.some(o => o.k === k)); if (d >= 0 && (!hl('st:hk') || G.pk === d)) return { k: 'clean', id: 'room:' + d, room: d }; }
    for (const i of [S.cur, ...SHOPS.keys()]) if (S.shops[i].open) { const g = inCtx(i, () => shopGoal(p)); if (g) return g; }
    return p ? { k: 'save', id: null, plan: p, left: p.cost - S.money } : { k: 'win', id: null };
  }
  function shopGoal(pl) {
    const S = G.S, i = S.cur, d = SHOPS[i], s = S.shops[i], H = S.hands, g = (k, id, x) => ({ k, id, shop: i, ...x });
    if (!has(i, 'h:manager') && s.till > 0 && s.till >= Math.min(d.v * 4, pl ? pl.cost - S.money : 1e9)) return g('collect', 'register');
    const c = G.cust.find(c => c.st === 'q' && c.slot === 0), ready = c && s.counter[d.final + ':' + c.rec] > 0;
    if (!has(i, 'h:cashier') && ready && (H.length === 0 || G.act === REG || kind(H[0]) !== d.final || H.every(id => room(i, COUNTER, id) <= 0))) return g('serve', 'register');
    const load = H.map(id => [id, consumer(d, kind(id))]);
    const srcNow = G.act && G.act.src && d.st.includes(G.act) && H.length < handCap() && !sum(s.st[G.act.id].out) ? G.act : null;
    if (srcNow && H.every(id => kind(id) === srcNow.out)) return g('get', srcNow.id, { item: srcNow.out });
    const twin = d.st.filter(a => a.src); // pastry: carry eggs and milk together
    if (load.some(([, to]) => !to)) return g('bin', 'bin'); // goods from another shop are no use here
    const ok = load.find(([id, to]) => to && room(i, to, id) > 0); if (ok) return g('bring', ok[1].id, { item: ok[0] });
    if (H.length >= handCap()) return g(load[0][1] ? 'bring' : 'bin', load[0][1] ? load[0][1].id : 'bin', { item: H[0] });
    const auto = d.st.every(a => has(i, 'h:' + a.role)) && has(i, 'h:carrier');
    if (!auto) {
      for (const a of [...d.st].reverse()) {
        if (a.src) continue; const b = s.st[a.id]; if (!has(i, 'h:' + a.role) && canWork(i, a)) return g('work', a.id);
        if (sum(b.out) && !has(i, 'h:carrier')) return g('take', a.id); if (b.soak.length && !has(i, 'h:carrier')) return g('take', a.id);
      }
      const need = twin.sort((a, b) => { const f = q => { const t = consumer(d, q.out); return kindCount(s.st[t.id].in, q.out); }; return f(a) - f(b); })[0];
      if (!(has(i, 'h:' + need.role) && has(i, 'h:carrier'))) return g('get', need.id, { item: need.out });
    }
    if (s.till > 0 && !has(i, 'h:manager')) return g('collect', 'register');
    return null;
  }
  return { G, load, fresh, pack, step: step1, goTo, walkTo, toFloor, goal, plan, buy, buyHotel, buySkill, skillCost, offer, nextPiece, cost, infl, income, lvl, has, hl, cap, queueCap, handCap, recipes, priceOf, pct, next, rush, sum, kind, recOf, kindCount, consumer, room, free, outLoad, speed, belt, line, along, robotSpot, column, beltSpeed, rounded, slv, spd, bot, regLv, seats, padNext, locked, perMin, points, nightPrice, status, stars, roomState, roomsOpen, lobbyN, arrive, decorate, stations, extras, terrace, terFee, spotOf, worth, hub, hubs, hubL, hubPay, hubUp, rideTo, rideT, bestHub, feat, feats, adGain, adPaid, tabs, spots, playFee, carriers, placesOpen, placeAt, hSpeed, freeRoom, occ, inCtx };
})();
if (typeof module !== 'undefined') module.exports = Sim;
