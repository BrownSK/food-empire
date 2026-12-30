/* Food Empire: all balance numbers, shop layouts and texts live here. No 3D, no DOM. */
const VERSION = '2.3';                       // distance between two shops along the street
const RUSH_EVERY = 150, RUSH_LEN = 25;
const MILESTONES = [1, 10, 50, 100, 250, 500], MILE_PAY = [3, 10, 30, 60, 150, 400]; // reward = base value x this
const SKILLS = {                      // global abilities, 4 levels each
  move:  [150, 2000, 40000, 900000],
  carry: [120, 1500, 30000, 700000],
  hand:  [200, 2500, 50000, 1000000],
  reach: [100, 1200, 25000, 500000],
  dbl:   [300, 4000, 80000, 2000000],
  tips:  [150, 1800, 35000, 800000],
};
/* Stations: x,z = centre, w,d = footprint, wx,wz = where the worker stands, t = seconds of work,
   soak = seconds it carries on alone (baking, marinating), rs = the step where the recipe is chosen. */
const SHOPS = [
  { id: 'sushi', v: 10, open: 0, carriers: 1,
    recipes: [['salmon', 1], ['tuna', 1.3], ['shrimp', 1.6], ['onigiri', 2], ['mixed', 2.5], ['lobster', 3.6], ['imperial', 5.5]],
    recipeCost: [30, 50, 80, 130, 200, 320],
    st: [
      { id: 'pier', src: 1, out: 'fish', t: 1.5, x: -8.4, z: -5.5, w: 1.6, d: .7, sx: -8.4, sz: -4.3, wx: -9.7, wz: -4, wr: -Math.PI / 2, role: 'fisher' },
      { id: 'board', in: ['fish'], out: 'cut', t: 1, x: -.8, z: -5.6, w: 2.6, d: 1.1, role: 'cutter' },
      { id: 'plate', in: ['cut'], out: 'roll', rs: 1, t: 1.2, x: 4.8, z: -5.6, w: 2.6, d: 1.1, role: 'plater' }],
    hires: [['cashier', 10], ['fisher', 18], ['cutter', 32], ['carrier', 25], ['plater', 40], ['manager', 60]] },
  { id: 'bar', v: 40, open: 0, carriers: 1, stools: 5,
    recipes: [['orange', 1], ['lemonade', 1.5], ['berry', 2.2], ['tropical', 3], ['blue', 4]], recipeCost: [60, 110, 190, 320],
    st: [
      { id: 'fruit', src: 1, out: 'fruit', t: 1, x: -1.7, z: -5.5, w: 2.6, d: 1.2, role: 'picker' },
      { id: 'juicer', in: ['fruit'], out: 'juice', t: .9, x: 3.2, z: -5.7, w: 2.6, d: 1.1, role: 'juicerman' },
      { id: 'shaker', in: ['juice'], out: 'drink', rs: 1, t: 1, x: 8, z: -5.7, w: 2.6, d: 1.1, role: 'mixologist' }],
    hires: [['cashier', 14], ['picker', 18], ['juicerman', 28], ['carrier', 28], ['mixologist', 40], ['manager', 60]] },
];
/* Every station has its own upgrade list. Costs are multiples of the shop's base value. */
SHOPS.forEach((s, i) => {
  s.i = i; s.X = [0, 31][i]; s.final = s.st[s.st.length - 1].out; const n = s.st.length, v = s.v, H = Object.fromEntries(s.hires), pads = s.pads = {};
  s.st.forEach(a => { a.sx ??= a.x; a.sz ??= a.z + a.d / 2 + .6; a.wx ??= a.x; a.wz ??= a.z - 1.15; a.wr ??= 0; });
  const it = (id, type, key, cost, lvl, at) => ({ id, type, key, lvl, at, cost: Math.max(1, Math.round(cost)) * v });
  const side = a => a.x > 8.5 && a.z > -3, hasSide = s.st.some(side);
  for (const a of s.st) {
    const pos = a.id === 'pier' ? [-6.2, -3.5] : a.field ? [-8.4, -.8] : side(a) ? [5.9, -1.1] : hasSide && a.x > 8 ? [6.3, -3.2] : [i === 4 && a.id === 'aroma' ? 3.9 : a.x, -2.95];
    const S = [66, 185, 430].map(c => c / n), D = [28, 75, 180].map(c => c / n);
    pads[a.id] = { id: a.id, x: pos[0], z: pos[1], list: [it('h:' + a.role, 'hire', a.role, H[a.role], 0, a.id), it(`dep:${a.id}:1`, 'dep', 'dep', D[0], 1, a.id), it(`spd:${a.id}:1`, 'spd', 'spd', S[0], 1, a.id), it(`dep:${a.id}:2`, 'dep', 'dep', D[1], 2, a.id), it(`spd:${a.id}:2`, 'spd', 'spd', S[1], 2, a.id), it('bot:' + a.id, 'bot', 'bot', 270 / n, 0, a.id), it(`dep:${a.id}:3`, 'dep', 'dep', D[2], 3, a.id), it(`spd:${a.id}:3`, 'spd', 'spd', S[2], 3, a.id)] };
  }
  const up = (k, l, c) => it(`u:${k}:${l}`, 'up', k, c, l), srt = l => l.sort((a, b) => a.cost - b.cost);
  pads.line = { id: 'line', x: -.7, z: -.9, list: [it('h:carrier', 'hire', 'carrier', H.carrier, 0), ...(i ? [] : [up('mac', 1, 40), up('mac', 2, 100), up('mac', 3, 210)])] };
  pads.register = { id: 'register', x: -.6, z: 3.5, list: [it('h:cashier', 'hire', 'cashier', H.cashier, 0), it('h:manager', 'hire', 'manager', H.manager, 0), it('reg:1', 'reg', 'reg', 24, 1), it('reg:2', 'reg', 'reg', 60, 2), it('bot:register', 'bot', 'bot', 90, 0, 'register'), it('reg:3', 'reg', 'reg', 120, 3)] };
  pads.counter = { id: 'counter', x: 3.6, z: -.9, list: srt([...s.recipes.slice(1).map(([r], k) => it('r:' + r, 'rec', r, s.recipeCost[k])), up('pri', 1, 45), up('pri', 2, 120), up('pri', 3, 280), it('dep:counter:1', 'dep', 'dep', 12, 1, 'counter'), it('dep:counter:2', 'dep', 'dep', 35, 2, 'counter'), it('dep:counter:3', 'dep', 'dep', 75, 3, 'counter')]) };
  pads.front = { id: 'front', x: -2.9, z: 6.1, list: i ? [up('cli', 1, 36), up('cli', 2, 100), up('cli', 3, 220)] : [up('cli', 1, 36), up('exp', 1, 60), up('cli', 2, 100), up('exp', 2, 160), up('cli', 3, 220), up('exp', 3, 340)] };
  for (const k in pads) pads[k].list.forEach(p => { p.pad = k; if (p.key === 'exp') p.req = 'u:mac:1'; });
  /* recommended order, used by the goal bar: the staff in the original order, then whatever is cheapest */
  const seq = s.seq = s.hires.map(([r]) => Object.values(pads).flatMap(q => q.list).find(p => p.id === 'h:' + r)), done = new Set(seq.map(p => p.id));
  for (;;) { const c = Object.values(pads).map(q => q.list.find(p => !done.has(p.id))).filter(p => p && (!p.req || done.has(p.req))); if (!c.length) break; c.sort((a, b) => a.cost - b.cost); seq.push(c[0]); done.add(c[0].id); }
});
/* Dining room: each expansion adds a section with two tables of four along the belt. */
const HALL = 12, SEC = 4.2, hallEnd = n => HALL + SEC * n + 1.2;
const SEAT = k => { const m = k >> 3, side = k & 4 ? -1 : 1, col = k & 1 ? 1 : -1, row = k & 2 ? 1 : 0, cx = HALL + SEC * m + SEC / 2; return { side, col, cx, x: cx + col * 1.24, z: side * (row ? 1.66 : .86), px: cx + col * .38, pz: side * (row ? 1.52 : .92), ax: cx + col * 1.85, r: col > 0 ? -Math.PI / 2 : Math.PI / 2 }; };
const REG = { id: 'register', x: 1.6, z: 1.8, w: 1.7, d: 1, sx: 1.6, sz: .7, wx: 1.2, wz: .85, wr: 0 };
const COUNTER = { id: 'counter', x: 5.6, z: 1.8, w: 4.8, d: 1, sx: 5.6, sz: .7 };
const BIN = { id: 'bin', x: -3.6, z: .6, w: .8, d: .8, sx: -2.6, sz: .6 };
/* ---------- the hotel ---------- */
const FH = 4.2;                                        // height of one floor
const REC = { x0: 43.4, x1: 57.4 }, DESK = { id: 'desk', x: 49.6, z: -1.6, w: 3.6, d: 1, sx: 49.6, sz: -2.7 }, LIFT = { id: 'lift', x: 55, z: -6.9, sx: 55, sz: -5.5 };
const ROOMS = 12, ROOM = k => { const f = 1 + (k / 6 | 0), c = k % 3, row = (k % 6) / 3 | 0; return { k, f, row, cx: 32.9 + 7 * c, cz: row ? 4.5 : -4.5, n: f * 100 + k % 6 + 1 }; };
const PIECES = ['bed', 'bath', 'desk', 'light', 'decor'], LOBBY = ['sofa', 'plants', 'rug', 'lamps', 'aquarium', 'fountain', 'piano', 'statue'];
const PIECE_COST = [[0, 1500, 1200, 700, 900], [5200, 5600, 4600, 2800, 3600], [17000, 18000, 15000, 9000, 12000]], LOBBY_COST = [1500, 1800, 2500, 6000, 9000, 20000, 28000, 70000], LOBBY_STAR = [0, 0, 0, 2, 2, 3, 3, 4];
/* What the hotel needs for each star. pts = furniture levels of all rooms added up. */
const STARS = [{ rooms: 1 }, { rooms: 3, pts: 10, lobby: 2, recep: 1 }, { rooms: 6, pts: 30, lobby: 4, hk: 1 }, { rooms: 9, pts: 70, lobby: 6, drinks: 3 }, { rooms: 12, pts: 140, lobby: 8, hk: 3 }];
const STAR_MULT = [1, 1, 1.5, 2.2, 3.2, 4.6], NIGHT = 320;
const HCOST = { bar: 9000, rec: 26000, 'fl:1': 22000, 'fl:2': 80000, 'st:recep': 4000, 'st:rspd:1': 5000, 'st:rspd:2': 22000, 'st:hk:1': 7000, 'st:hk:2': 24000, 'st:hk:3': 80000, 'st:hspd:1': 9000, 'st:hspd:2': 40000, 'st:ads:1': 6000, 'st:ads:2': 26000, 'st:ads:3': 90000 };
const room$ = k => 3200 * Math.pow(1.32, k);
/* Prices follow the money you make: each price level is reached at 1.5 times the takings of the one before, and adds 5%. */
const priceLevel = earned => Math.floor(Math.log(1 + earned / 3000) / Math.log(1.5)), priceFactor = l => Math.pow(1.05, l);
const nice = n => { if (n < 100) return Math.round(n / 5) * 5; const p = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };

const L = {
it: {
  title: 'Food Empire', sub: 'Idle Tycoon', play: 'Inizia', cont: 'Continua',
  story: 'Hai un piccolo ristorante di sushi in Via dei Sapori e nessun dipendente. Pesca, taglia, servi, incassa. Poi allarga l\'edificio: bar, reception e un hotel a cinque stelle.',
  how: 'Trascina il dito o usa WASD per muoverti. Tocca una postazione per andarci. Fermati vicino per lavorare.',
  shop: { sushi: 'Friends Sushi Restaurant', bar: 'Bar', rec: 'Reception', rooms: 'Camere' },
  st: { pier: 'Pontile', board: 'Tagliere', plate: 'Impiattamento', fruit: 'Frutta', juicer: 'Spremitura', shaker: 'Shaker', desk: 'Banco reception', lift: 'Ascensore', register: 'Cassa', counter: 'Bancone', bin: 'Cestino', pad: 'Pedana' },
  item: { fish: 'Pesce', cut: 'Porzioni di pesce', roll: 'Sushi', fruit: 'Frutta', juice: 'Succo', drink: 'Drink' },
  rec: { salmon: 'Salmone', tuna: 'Tonno', shrimp: 'Gambero', onigiri: 'Onigiri', mixed: 'Sushi misto', lobster: 'Aragosta', imperial: 'Sushi imperiale', orange: 'Spremuta', lemonade: 'Limonata', berry: 'Frutti di bosco', tropical: 'Tropicale', blue: 'Laguna blu' },
  role: { cashier: 'Cassiere', fisher: 'Pescatore', cutter: 'Addetto al taglio', carrier: 'Trasportatore', plater: 'Addetto ai piatti', manager: 'Manager', picker: 'Addetto alla frutta', juicerman: 'Addetto alla spremitura', mixologist: 'Barman ai drink' },
  roleD: { cashier: 'Serve i clienti alla cassa', carrier: 'Sposta i prodotti fra le postazioni', manager: 'Ritira gli incassi da solo', _: 'Lavora alla postazione: {0}' },
  up: { mac: 'Nastro trasportatore', dep: 'Deposito più grande', spd: 'Attrezzi migliori', reg: 'Cassa più veloce', pri: 'Prezzi più alti', cli: 'Pubblicità', exp: 'Sala con tavoli', bot: 'Robot', till: 'Cassa automatica' },
  pad: { line: 'Trasporto', register: 'Cassa', counter: 'Bancone', front: 'Ingresso' },
  ex: { hire: '{0} lavora da solo a: {1}. Tu puoi fare altro.', cashier: 'Serve i clienti alla cassa al posto tuo.', carrier: 'Porta i prodotti da una postazione all\'altra al posto tuo.', manager: 'Ritira i soldi dalla cassa da solo.', dep: 'Più spazio qui ({0}): {1} → {2} pezzi per tipo.', spd: 'Qui si lavora più in fretta, tu e i dipendenti: velocità {0}% → {1}%.', bot: 'Un robot sostituisce: {0}. Lavora il 60% più veloce.', till: 'Una macchina sostituisce il cassiere e serve il 60% più veloce.', reg: 'I clienti vengono serviti più in fretta: velocità {0}% → {1}%.', mac1: 'Un nastro porta i prodotti da una postazione all\'altra, fino alla cassa. Sostituisce solo il trasportatore: gli altri restano. Serve anche per la sala con tavoli.', mac: 'Il nastro si muove più in fretta: velocità {0}% → {1}%.', pri: 'Ogni prodotto si vende a di più: prezzi {0}% → {1}%.', cli: 'Più gente conosce il negozio: circa {0} → {1} clienti al minuto, e fila più lunga.', exp: 'Il locale si allarga: {0} → {1} posti a sedere. Il nastro porta i piatti ai tavoli da solo.', rec: 'Nuovo piatto in vendita a {0} l\'uno.', need: 'Prima serve: {0}' },
  sx: { move: 'Velocità di camminata: {0}% → {1}%', carry: 'Prodotti che porti insieme: {0} → {1}', hand: 'Velocità del tuo lavoro: {0}% → {1}%', reach: 'Distanza da cui lavori: {0}% → {1}%', dbl: 'Probabilità di un prodotto in più: {0}% → {1}%', tips: 'Valore delle mance: {0}% → {1}%' },
  mk: { title: 'Crea il tuo personaggio', edit: 'Il tuo personaggio', name: 'Il tuo nome', nameP: 'Scrivi il tuo nome', m: 'Maschio', f: 'Femmina', sex: 'Sei', skin: 'Pelle', hair: 'Capelli', hairC: 'Colore capelli', fit: 'Vestiti', col: 'Colore vestiti', hat: 'In testa', go: 'Inizia a giocare', save: 'Salva', cancel: 'Annulla', rnd: 'Sorprendimi', need: 'Scrivi prima il tuo nome', later: 'Puoi cambiarlo quando vuoi dalle Impostazioni.', change: 'Cambia', saved: 'Personaggio aggiornato', hi: 'Benvenuto nel tuo ristorante, {0}!', hiF: 'Benvenuta nel tuo ristorante, {0}!',
    v: { short: 'Corti', long: 'Lunghi', bun: 'Chignon', bald: 'Rasato', pigtails: 'Codini', curly: 'Ricci', ponytail: 'Coda', spiky: 'A punte', bob: 'Caschetto', chef: 'Chef', happi: 'Kimono', hoodie: 'Felpa', overalls: 'Salopette', dress: 'Vestito', suit: 'Elegante', none: 'Niente', band: 'Fascia', chefhat: 'Cappello da chef', cap: 'Berretto', bow: 'Fiocco' } },
  move: 'Sposta i progressi', moveB: 'Porta la tua partita su un altro telefono o nella nuova app.', out1: '1. Copia il codice da qui', copy: 'Copia codice', copied: 'Codice copiato', copyNo: 'Tieni premuto sul codice e scegli Copia', in1: '2. Incollalo dove vuoi continuare', paste: 'Incolla qui il codice', load1: 'Carica partita', badCode: 'Questo codice non è completo. Copialo di nuovo per intero.', loaded: 'Partita caricata', inNote: 'La partita che c\'è adesso su questo telefono viene messa da parte.',
  inst: 'Metti il gioco sul telefono', instIos: 'Tocca Condividi, poi «Aggiungi alla schermata Home». Apri il gioco da quell\'icona e inizia da lì: i progressi restano nell\'app.', instAnd: 'Tocca il menù del browser, poi «Installa app» o «Aggiungi a schermata Home».', instBtn: 'Installa', instSkip: 'Gioca qui', upd: 'Aggiornamento pronto: arriva alla prossima apertura',
  restart: 'Ricomincia da capo', restartB: 'Riparti dal ristorante di sushi con 0 $. Edificio, personale, potenziamenti, abilità e soldi si azzerano. Lingua e impostazioni restano.', restartK: 'La partita più avanzata viene messa da parte: puoi riprenderla dalle Impostazioni.', restartY: 'Sì, ricomincia', restartN: 'No, continua', undo: 'Riprendi la partita precedente', undoD: 'Scambia questa partita con quella messa da parte.', restarted: 'Nuova partita iniziata', undone: 'Partita precedente ripresa',
  sub2: 'Dal sushi al grande hotel',
  barRole: { cashier: 'Barista', carrier: 'Aiuto barista', manager: 'Responsabile del bar' },
  up2: { bar: 'Costruisci il bar', rec: 'Costruisci la reception', fl: 'Costruisci il piano {0}', room: 'Apri la camera {0}', recep: 'Receptionist', rspd: 'Check-in più veloce', hk: 'Cameriera ai piani {0}', hspd: 'Pulizie più veloci', ads: 'Agenzia di viaggi' },
  ex2: { bar: 'Un nuovo reparto accanto alla sala: frutta, succhi e drink per i clienti agli sgabelli.', rec: 'La hall dell\'hotel con il banco e l\'ascensore. Da qui passano tutti gli ospiti.', fl: 'Un piano nuovo con sei camere da aprire una alla volta.', room: 'Una camera con letto semplice. Gli ospiti pagano {0} a notte.', recep: 'Fa il check-in al posto tuo.', rspd: 'Check-in più rapido: velocità {0}% → {1}%.', hk: 'Pulisce le camere dopo ogni ospite al posto tuo.', hspd: 'Le camere si puliscono prima: velocità {0}% → {1}%.', ads: 'Arrivano più ospiti: circa {0} → {1} al minuto.', piece: 'Camera più bella: {0} → {1} a notte.', lob: 'Rende la hall più bella e conta per le stelle.' },
  piece: { bed: 'Letto', bath: 'Vasca', desk: 'Scrivania e TV', light: 'Luci', decor: 'Tappeto e piante' }, q: ['', 'semplice', 'comfort', 'di lusso'],
  lobby: { sofa: 'Divani', plants: 'Piante', rug: 'Tappeto grande', lamps: 'Lampade', aquarium: 'Acquario', fountain: 'Fontana', piano: 'Pianoforte', statue: 'Statua d\'oro' },
  upgrades: 'Miglioramenti', building: 'Il tuo edificio', buyB: 'Compra', best: 'Consigliato', needStar: 'Serve un hotel a {0} stelle', needExp: 'Prima completa la sala con tavoli (3 livelli)', needBar: 'Prima costruisci il bar', needRec: 'Prima costruisci la reception', needFl: 'Prima costruisci il piano {0}', needRoom: 'Prima apri la camera {0}',
  stars: 'Stelle dell\'hotel', starN: 'Per arrivare a {0} stelle', starMax: 'Cinque stelle: il massimo!', noHotel: 'L\'hotel apre con la prima camera', rq: { rooms: 'Camere aperte', pts: 'Livelli di arredo nelle camere', lobby: 'Arredi nella hall', recep: 'Receptionist', hk: 'Cameriere ai piani', drinks: 'Drink nel menù del bar' }, starEx: 'Più stelle = ospiti che pagano di più e più clienti ovunque.',
  prices: 'Livello prezzi {0}', pricesEx: 'I costi crescono man mano che guadagni: ora +{0}%. Il prossimo livello arriva a {1} di incassi.', now: 'Incassi ultimo minuto', guests: 'Ospiti serviti', night: 'a notte', staffG: 'Personale e servizi', lobbyG: 'Arredo della hall', roomsG: 'Camere', improve: 'Migliora', pieces: 'Scegli arredo', st2: { free: 'Libera', busy: 'Occupata', dirty: 'Da pulire' }, roomN: 'Camera {0}', floorN: 'Piano {0}', ground: 'Piano terra', liftB: 'T',
  pauseT: 'Gioco in pausa', pauseB: 'Il ristorante lavora solo quando ci sei tu. Tocca per continuare.',
  wallet: 'Soldi di questo negozio', all: 'Tutti i negozi', walletNote: 'I soldi di un negozio si usano solo lì, e per aprire il negozio successivo. Le abilità si pagano con i soldi di tutti i negozi insieme.', seats: 'Posti a sedere', free: 'liberi', where: 'Potenziamenti per postazione', go: 'Vai', show: 'Vedi tutto', hide: 'Chiudi elenco', complete1: 'Completo', news: 'Novità 2.0', newsL: ['Un solo edificio che cresce: ristorante, bar, reception e poi le camere dell\'hotel.', 'Gli altri quattro negozi non ci sono più. Il tuo ristorante e le abilità sono rimasti, e i soldi di tutti i negozi sono tuoi.', 'Niente più cerchi verdi per terra: i miglioramenti sono nel pulsante in basso a destra.', 'I soldi sono unici per tutto l\'edificio. I costi salgono piano piano con i tuoi incassi.', 'L\'hotel prende da 1 a 5 stelle in base a camere e arredi.', 'Il gioco va avanti solo mentre giochi.'], ver: 'Versione {0}',
  gfx: 'Grafica', gHi: 'Alta', gLo: 'Leggera',
  sk: { move: 'Velocità', carry: 'Trasporto', hand: 'Manualità', reach: 'Raggio', dbl: 'Produzione doppia', tips: 'Bonus mance' },
  skD: { move: 'Cammini più in fretta', carry: 'Porti 2 prodotti in più', hand: 'Lavori più in fretta', reach: 'Lavori da più lontano', dbl: 'Più probabilità di un prodotto extra', tips: 'Mance più alte' },
  recipe: 'Ricetta', level: 'livello {0}', lock: 'Chiuso', open: 'Aperto', done: 'Autonomo al 100%', perMin: '{0}/min', opens: 'Apre a {0}', first: 'Prima completa: {0}',
  empire: 'Il tuo impero', skills: 'Abilità', settings: 'Impostazioni', skillsNote: 'Valgono in tutto l\'edificio, per sempre.',
  income: 'Rendita automatica', earned: 'Incassi totali', complete: 'Completamento', recipes: 'Ricette', price: 'Prezzo', sold: 'Vendute', rev: 'Incassi', stock: 'Scorte', stocks: 'Scorte alle postazioni', upgrades: 'Potenziamenti', staff: 'Personale', next: 'Prossimo acquisto', bought: 'Acquistato', max: 'Massimo', goto: 'Vai al negozio', missions: 'Missioni', missionP: '{0} di {1} vendite', missionR: 'Premio {0}', missionAll: 'Tutte completate', none: 'Vuoto', locked: 'Da sbloccare',
  lang: 'Lingua', view: 'Visuale', vStd: 'Standard', vAll: 'Negozio intero', follow: 'Segui obiettivo', music: 'Musica', sfx: 'Effetti sonori', close: 'Chiudi', saveNote: 'La partita si salva da sola su questo dispositivo.',
  goal: { buy: 'Compra: {0}', collect: 'Ritira il denaro dalla cassa', serve: 'Servi il cliente alla cassa', bring: 'Porta {0}: {1}', work: 'Lavora: {0}', take: 'Ritira i prodotti: {0}', get: 'Raccogli {0}', save: 'Prossimo acquisto: {0}, mancano {1}', open: 'Apri: {0}', openSave: 'Per aprire {0} mancano {1}', win: 'Cinque stelle! Goditi il tuo hotel', desk: 'Fai il check-in al banco', clean: 'Pulisci la camera {0}', bin: 'Mani piene: svuota nel cestino' },
  pay: 'mancano {0}', stepOff: 'Esci e rientra, o tocca', load: 'Carico', till: 'In cassa {0}', tapBin: 'Resta qui per svuotare',
  n: { buy: '{0}: fatto!', rush: 'Ora di punta! Arriva una folla, vendite x1,5', rushEnd: 'Ora di punta finita', mile: '{0} vendite: premio {1}', off: 'Bentornato! Mentre eri via hai incassato {0}', shopDone: '{0}: autonomo al 100%!', shopOpen: 'Hai aperto: {0}', line: 'Il nastro è in funzione', autotill: 'Cassa automatica in funzione', star: 'L\'hotel ha {0} stelle!', star1: 'Il tuo hotel è aperto: 1 stella!', built: '{0} aperto!', noroom: 'Nessuna camera pulita', vip: 'È arrivato un cliente VIP: paga il triplo', tip: 'Mancia', nosave: 'Questo browser non salva la partita' },
  rush: 'Ora di punta', winT: 'Cinque stelle!', winB: 'Dal banco del sushi al grande hotel: hai raggiunto le cinque stelle. Hai incassato in tutto {0}. Puoi continuare a giocare quando vuoi.',
  noGL: 'Questo browser non riesce a mostrare la grafica 3D. Prova con Chrome, Safari o Edge aggiornati.',
},
en: {
  title: 'Food Empire', sub: 'Idle Tycoon', play: 'Start', cont: 'Continue',
  story: 'You own a tiny sushi place on Via dei Sapori, and you have no staff. Fish, slice, serve, get paid. Then grow the building: a bar, a reception and a five-star hotel.',
  how: 'Drag your finger or use WASD to move. Tap a station to walk there. Stop next to it to work.',
  shop: { sushi: 'Friends Sushi Restaurant', bar: 'Bar', rec: 'Reception', rooms: 'Rooms' },
  st: { pier: 'Pier', board: 'Cutting board', plate: 'Plating', fruit: 'Fruit', juicer: 'Juicer', shaker: 'Shaker', desk: 'Front desk', lift: 'Lift', register: 'Till', counter: 'Counter', bin: 'Bin', pad: 'Pad' },
  item: { fish: 'fish', cut: 'fish portions', roll: 'sushi', fruit: 'fruit', juice: 'juice', drink: 'drink' },
  rec: { salmon: 'Salmon', tuna: 'Tuna', shrimp: 'Shrimp', onigiri: 'Onigiri', mixed: 'Mixed sushi', lobster: 'Lobster', imperial: 'Imperial sushi', orange: 'Orange juice', lemonade: 'Lemonade', berry: 'Berry mix', tropical: 'Tropical', blue: 'Blue lagoon' },
  role: { cashier: 'Cashier', fisher: 'Fisherman', cutter: 'Cutter', carrier: 'Carrier', plater: 'Plating chef', manager: 'Manager', picker: 'Fruit picker', juicerman: 'Juice maker', mixologist: 'Mixologist' },
  roleD: { cashier: 'Serves customers at the till', carrier: 'Moves products between stations', manager: 'Collects the money for you', _: 'Works at: {0}' },
  up: { mac: 'Conveyor belt', dep: 'Bigger storage', spd: 'Better tools', reg: 'Faster till', pri: 'Higher prices', cli: 'Advertising', exp: 'Dining room', bot: 'Robot', till: 'Automatic till' },
  pad: { line: 'Transport', register: 'Till', counter: 'Counter', front: 'Entrance' },
  ex: { hire: '{0} works on their own at: {1}. You are free to do something else.', cashier: 'Serves customers at the till for you.', carrier: 'Carries products from station to station for you.', manager: 'Collects the till money for you.', dep: 'More room here ({0}): {1} → {2} of each product.', spd: 'Work here goes faster, for you and the staff: speed {0}% → {1}%.', bot: 'A robot replaces: {0}. It works 60% faster.', till: 'A machine replaces the cashier and serves 60% faster.', reg: 'Customers are served faster: speed {0}% → {1}%.', mac1: 'A belt moves products between all stations, up to the till. It only replaces the carrier: everyone else stays. You also need it for the dining room.', mac: 'The belt moves faster: speed {0}% → {1}%.', pri: 'Everything sells for more: prices {0}% → {1}%.', cli: 'More people know the shop: about {0} → {1} customers a minute, and a longer queue.', exp: 'The shop gets bigger: {0} → {1} seats. The belt brings food to the tables by itself.', rec: 'A new product, sold for {0} each.', need: 'First you need: {0}' },
  sx: { move: 'Walking speed: {0}% → {1}%', carry: 'Products you carry at once: {0} → {1}', hand: 'Your working speed: {0}% → {1}%', reach: 'Distance you can work from: {0}% → {1}%', dbl: 'Chance of an extra product: {0}% → {1}%', tips: 'Size of tips: {0}% → {1}%' },
  mk: { title: 'Create your character', edit: 'Your character', name: 'Your name', nameP: 'Type your name', m: 'Male', f: 'Female', sex: 'You are', skin: 'Skin tone', hair: 'Hair style', hairC: 'Hair colour', fit: 'Clothes', col: 'Clothes colour', hat: 'On your head', go: 'Start playing', save: 'Save', cancel: 'Cancel', rnd: 'Surprise me', need: 'Type your name first', later: 'You can change this any time in Settings.', change: 'Change', saved: 'Character updated', hi: 'Welcome to your restaurant, {0}!', hiF: 'Welcome to your restaurant, {0}!',
    v: { short: 'Short', long: 'Long', bun: 'Bun', bald: 'Bald', pigtails: 'Pigtails', curly: 'Curly', ponytail: 'Ponytail', spiky: 'Spiky', bob: 'Bob', chef: 'Chef', happi: 'Kimono', hoodie: 'Hoodie', overalls: 'Overalls', dress: 'Dress', suit: 'Suit', none: 'Nothing', band: 'Headband', chefhat: 'Chef hat', cap: 'Cap', bow: 'Bow' } },
  move: 'Move my progress', moveB: 'Take your game to another phone, or into the new app.', out1: '1. Copy the code from here', copy: 'Copy code', copied: 'Code copied', copyNo: 'Press and hold the code, then choose Copy', in1: '2. Paste it where you want to continue', paste: 'Paste the code here', load1: 'Load game', badCode: 'This code is not complete. Copy the whole code again.', loaded: 'Game loaded', inNote: 'The game that is on this phone now is set aside.',
  inst: 'Put the game on your phone', instIos: 'Tap Share, then “Add to Home Screen”. Open the game from that icon and start there: your progress stays in the app.', instAnd: 'Tap the browser menu, then “Install app” or “Add to Home screen”.', instBtn: 'Install', instSkip: 'Play here', upd: 'Update ready: you get it next time you open the game',
  restart: 'Restart the game', restartB: 'You start again in the sushi restaurant with 0 $. Building, staff, upgrades, abilities and money go back to zero. Language and settings stay.', restartK: 'Your most advanced game is set aside, so you can bring it back from Settings.', restartY: 'Yes, restart', restartN: 'No, keep playing', undo: 'Bring back previous game', undoD: 'Swaps this game with the one that was set aside.', restarted: 'New game started', undone: 'Previous game is back',
  sub2: 'From sushi to grand hotel',
  barRole: { cashier: 'Bartender', carrier: 'Barback', manager: 'Bar manager' },
  up2: { bar: 'Build the bar', rec: 'Build the reception', fl: 'Build floor {0}', room: 'Open room {0}', recep: 'Receptionist', rspd: 'Faster check-in', hk: 'Housekeeper {0}', hspd: 'Faster cleaning', ads: 'Travel agency' },
  ex2: { bar: 'A new department next to the dining room: fruit, juice and drinks for guests on bar stools.', rec: 'The hotel lobby with a front desk and a lift. Every guest passes through here.', fl: 'A new floor with six rooms to open one at a time.', room: 'A room with a simple bed. Guests pay {0} a night.', recep: 'Checks guests in for you.', rspd: 'Check-in goes faster: speed {0}% → {1}%.', hk: 'Cleans rooms after every guest for you.', hspd: 'Rooms are cleaned sooner: speed {0}% → {1}%.', ads: 'More guests arrive: about {0} → {1} a minute.', piece: 'A nicer room: {0} → {1} a night.', lob: 'Makes the lobby nicer and counts towards your stars.' },
  piece: { bed: 'Bed', bath: 'Bathtub', desk: 'Desk and TV', light: 'Lights', decor: 'Rug and plants' }, q: ['', 'simple', 'comfort', 'luxury'],
  lobby: { sofa: 'Sofas', plants: 'Plants', rug: 'Grand rug', lamps: 'Lamps', aquarium: 'Aquarium', fountain: 'Fountain', piano: 'Piano', statue: 'Golden statue' },
  upgrades: 'Upgrades', building: 'Your building', buyB: 'Buy', best: 'Recommended', needStar: 'Needs a {0}-star hotel', needExp: 'First finish the dining room (3 levels)', needBar: 'First build the bar', needRec: 'First build the reception', needFl: 'First build floor {0}', needRoom: 'First open room {0}',
  stars: 'Hotel stars', starN: 'To reach {0} stars', starMax: 'Five stars: the very top!', noHotel: 'The hotel opens with its first room', rq: { rooms: 'Rooms open', pts: 'Furniture levels in the rooms', lobby: 'Lobby furniture', recep: 'Receptionist', hk: 'Housekeepers', drinks: 'Drinks on the bar menu' }, starEx: 'More stars = guests pay more, and more customers everywhere.',
  prices: 'Price level {0}', pricesEx: 'Costs rise as you earn: now +{0}%. The next level comes at {1} in takings.', now: 'Takings last minute', guests: 'Guests served', night: 'a night', staffG: 'Staff and services', lobbyG: 'Lobby furniture', roomsG: 'Rooms', improve: 'Improve', pieces: 'Pick furniture', st2: { free: 'Free', busy: 'Occupied', dirty: 'Needs cleaning' }, roomN: 'Room {0}', floorN: 'Floor {0}', ground: 'Ground floor', liftB: 'G',
  pauseT: 'Game paused', pauseB: 'The restaurant only works while you are here. Tap to continue.',
  wallet: 'This shop\'s money', all: 'All shops', walletNote: 'A shop\'s money can only be spent in that shop, and to open the next one. Abilities are paid with the money of all shops together.', seats: 'Seats', free: 'free', where: 'Upgrades by station', go: 'Go', show: 'See all', hide: 'Close list', complete1: 'Complete', news: 'New in 2.0', newsL: ['One building that keeps growing: restaurant, bar, reception, then hotel rooms.', 'The other four shops are gone. Your restaurant and abilities stay, and the money of all shops is yours.', 'No more green circles on the floor: upgrades are in the button at the bottom right.', 'One purse for the whole building. Costs rise slowly with what you earn.', 'The hotel earns 1 to 5 stars for its rooms and furniture.', 'The game only runs while you play.'], ver: 'Version {0}',
  gfx: 'Graphics', gHi: 'High', gLo: 'Light',
  sk: { move: 'Speed', carry: 'Carrying', hand: 'Handiwork', reach: 'Reach', dbl: 'Double output', tips: 'Tip bonus' },
  skD: { move: 'You walk faster', carry: 'You carry 2 more products', hand: 'You work faster', reach: 'You work from further away', dbl: 'Better chance of an extra product', tips: 'Bigger tips' },
  recipe: 'Recipe', level: 'level {0}', lock: 'Closed', open: 'Open', done: 'Runs itself, 100%', perMin: '{0}/min', opens: 'Opens for {0}', first: 'Finish first: {0}',
  empire: 'Your empire', skills: 'Abilities', settings: 'Settings', skillsNote: 'These work in the whole building, forever.',
  income: 'Automatic income', earned: 'Total takings', complete: 'Completion', recipes: 'Recipes', price: 'Price', sold: 'Sold', rev: 'Takings', stock: 'Stock', stocks: 'Stock at the stations', upgrades: 'Upgrades', staff: 'Staff', next: 'Next purchase', bought: 'Bought', max: 'Maxed', goto: 'Walk to this shop', missions: 'Missions', missionP: '{0} of {1} sales', missionR: 'Reward {0}', missionAll: 'All completed', none: 'Empty', locked: 'Locked',
  lang: 'Language', view: 'Camera', vStd: 'Standard', vAll: 'Whole shop', follow: 'Follow goal', music: 'Music', sfx: 'Sound effects', close: 'Close', saveNote: 'The game saves by itself on this device.',
  goal: { buy: 'Buy: {0}', collect: 'Collect the money from the till', serve: 'Serve the customer at the till', bring: 'Take {0} to: {1}', work: 'Work at: {0}', take: 'Pick up products: {0}', get: 'Collect {0}', save: 'Next: {0}, {1} to go', open: 'Open: {0}', openSave: '{1} to go to open: {0}', win: 'Five stars! Enjoy your hotel', desk: 'Check in the guest at the desk', clean: 'Clean room {0}', bin: 'Hands full: empty them in the bin' },
  pay: '{0} to go', stepOff: 'Step off and on, or tap', load: 'Carrying', till: 'In till {0}', tapBin: 'Stay here to empty',
  n: { buy: '{0}: done!', rush: 'Rush hour! A crowd is coming, sales x1.5', rushEnd: 'Rush hour is over', mile: '{0} sales: reward {1}', off: 'Welcome back! You earned {0} while away', shopDone: '{0}: now runs itself, 100%!', shopOpen: 'You opened: {0}', line: 'The conveyor is running', autotill: 'Automatic till running', star: 'Your hotel has {0} stars!', star1: 'Your hotel is open: 1 star!', built: '{0} is open!', noroom: 'No clean room', vip: 'A VIP customer is here: pays triple', tip: 'Tip', nosave: 'This browser is not saving the game' },
  rush: 'Rush hour', winT: 'Five stars!', winB: 'From a sushi counter to a grand hotel: you reached five stars. You have taken {0} in total. Keep playing as long as you like.',
  noGL: 'This browser cannot show the 3D graphics. Try an up-to-date Chrome, Safari or Edge.',
}};
if (typeof module !== 'undefined') Object.assign(globalThis, { VERSION, RUSH_EVERY, RUSH_LEN, MILESTONES, MILE_PAY, SKILLS, SHOPS, REG, COUNTER, BIN, HALL, SEC, hallEnd, SEAT, FH, REC, DESK, LIFT, ROOMS, ROOM, PIECES, LOBBY, PIECE_COST, LOBBY_COST, LOBBY_STAR, STARS, STAR_MULT, NIGHT, HCOST, room$, priceLevel, priceFactor, nice, L });
