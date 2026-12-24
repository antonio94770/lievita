// Fasce orarie per ogni giorno di lavoro (dayRanges) e scelta automatica impasto in massa / panetti.
// Si eseguono con:  node --test test/fasce.test.js
const test = require(`node:test`);
const assert = require(`node:assert/strict`);
const fs = require(`node:fs`);
const path = require(`node:path`);
const vm = require(`node:vm`);

const html = fs.readFileSync(path.join(__dirname, `..`, `index.html`), `utf8`);
const all = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const ei = all.findIndex(m => /id="engine"/.test(m[1]));
const scripts = all.slice(ei).map(m => m[2]);
const H = 36e5, MIN = 6e4;

function app() {
  const elements = new Map();
  const element = key => {
    if (!elements.has(key)) elements.set(key, {
      innerHTML: ``, hidden: false, value: ``, dataset: {}, className: ``, textContent: ``,
      addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
      setAttribute() {}, focus() {}, scrollIntoView() {}, classList: { add() {}, remove() {}, toggle() {} }
    });
    return elements.get(key);
  };
  const data = new Map();
  const ctx = vm.createContext({
    document: { querySelector: element, addEventListener() {}, body: element(`body`), activeElement: { matches: () => false },
      createElement: () => ({ textContent: ``, set innerHTML(h) { this.textContent = h.replace(/<[^>]+>/g, ``); } }) },
    window: { addEventListener() {}, scrollTo() {} },
    navigator: {}, location: { pathname: `/`, search: ``, hash: `` }, history: { replaceState() {} },
    localStorage: { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k), removeItem: k => data.delete(k) },
    setInterval() {}, clearInterval() {}, setTimeout() {}, console
  });
  vm.runInContext(scripts[0] + scripts[1].split(`/* ---------- avvio ---------- */`)[0], ctx);
  const run = code => vm.runInContext(code, ctx);
  run(`const __realNow=Date.now; var __t=null; Date.now=()=>__t==null?__realNow():__t;`);
  return { run, element };
}

// Giorno base lontano dalla notte: tra 3 giorni alle 12:00
const base = new Date(Date.now() + 3 * 24 * H); base.setHours(0, 0, 0, 0);
const DAY0 = base.getTime();
const NOW = DAY0 + 12 * H;
const dk = offset => {
  const d = new Date(DAY0); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, `0`)}-${String(d.getDate()).padStart(2, `0`)}`;
};
const atDay = (offset, h, m = 0) => {
  const d = new Date(DAY0); d.setDate(d.getDate() + offset); d.setHours(h, m, 0, 0);
  return d.getTime();
};

function setup(a, style, extra = ``) {
  a.run(`__t=${NOW}; state.method='diretto'; state.style='contemporanea'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.plan=null;
    state.prepMode='plan'; state.dayFrom=null; state.dayRanges={}; state.warm=false; state.nightOk=false; state.room=20; state.fridge=4; ui.reviewed=false; state.link=null;
    requestChange({k:'style',v:'${style}'}); ${extra}`);
}

test(`oggi 16:00–19:00 per pizza domani alle 20:00: consiglia solo impasto in frigo senza panetti`, () => {
  const a = app();
  const d0 = dk(0), din = atDay(1, 20, 0);
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.plan='h24'; state.dayRanges={'${d0}':{from:'16:00',to:'19:00'}}; R=compute();`);
  assert.equal(a.run(`R.none`), undefined);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.equal(a.run(`R.pl.bulkFridge`), true, `senza fare i panetti oggi`);
  assert.deepEqual(Array.from(a.run(`R.pl.phases.map(p=>p[0])`)), [`impasto`, `puntata`, `frigo`, `staglio`, `appretto`]);
  // tutti i passaggi attivi di oggi stanno dentro 16:00–19:00
  const s0 = a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d0}')`);
  assert.ok(s0.length >= 4, `pesata, autolisi, impasto, pieghe, infrigo`);
  for (const s of s0) {
    assert.ok(s.start >= atDay(0, 16, 0) - 1000, `${s.key} inizia alle ${new Date(s.start).toTimeString()}`);
    assert.ok(s.end <= atDay(0, 19, 0) + 1000, `${s.key} finisce alle ${new Date(s.end).toTimeString()}`);
  }
  assert.ok(!s0.some(s => s.key === `staglio`), `lo staglio non è oggi`);
  assert.ok(s0.some(s => s.key === `infrigo`), `si mette in frigo in blocco`);
  // lo staglio è domani appena fuori dal frigo
  const staglio = a.run(`R.steps.find(s=>s.key==='staglio')`);
  assert.equal(a.run(`dayKey(${staglio.start})`), dk(1));
  assert.match(staglio.title, /Fuori dal frigo: forma i panetti/);
  // spiegazione chiara e lista Prima di partire coerente ("il contenitore", non "4 panetti")
  assert.match(a.run(`R.pl.shiftNote`), /senza i panetti|unico blocco/);
  const readyFrigo = a.run(`readyList(R).checks.find(x=>x.id==='frigo').note`);
  assert.match(readyFrigo, /il contenitore/);
  // anche in modalità cucina i controlli si agganciano bene
  const gates = a.run(`Object.values(planGates(R.steps, R.pl)).flatMap(g=>Object.values(g).map(x=>x.id))`);
  assert.ok(gates.includes(`rise`) && gates.includes(`frigo`) && gates.includes(`proof`));
});

test(`fasce molto strette (17:00–19:00 e 17:45–19:00) vs fascia ampia (14:00–20:00)`, () => {
  const a = app();
  const d0 = dk(0), din = atDay(1, 20, 0);
  // 17:00–19:00 (2 ore): accorcia puntata, tiene autolisi e va in massa in frigo
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.plan='h24'; state.dayRanges={'${d0}':{from:'17:00',to:'19:00'}}; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.equal(a.run(`R.pl.bulkFridge`), true);
  assert.ok(a.run(`R.pl.autLead`) > 0);
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d0}')`)) {
    assert.ok(s.start >= atDay(0, 17, 0) - 1000 && s.end <= atDay(0, 19, 0) + 1000, s.key);
  }
  // 17:45–19:00 (1h 15m): rinuncia all'autolisi e va in massa in frigo
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.plan='h24'; state.dayRanges={'${d0}':{from:'17:45',to:'19:00'}}; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.equal(a.run(`R.pl.bulkFridge`), true);
  assert.equal(a.run(`R.pl.autLead`), 0);
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d0}')`)) {
    assert.ok(s.start >= atDay(0, 17, 45) - 1000 && s.end <= atDay(0, 19, 0) + 1000, s.key);
  }
  // 14:00–20:00 (6 ore): ci stanno comodamente anche i panetti oggi, niente massa unica
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.plan='h24'; state.dayRanges={'${d0}':{from:'14:00',to:'20:00'}}; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.equal(a.run(`R.pl.bulkFridge`), false);
  assert.deepEqual(Array.from(a.run(`R.pl.phases.map(p=>p[0])`)), [`impasto`, `puntata`, `staglio`, `frigo`, `appretto`]);
  // 18:30–19:00 (30 min): impossibile, motivo chiaro
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.plan='h24'; state.dayRanges={'${d0}':{from:'18:30',to:'19:00'}}; R=compute();`);
  assert.equal(a.run(`R.plans.h24.ok`), false);
  assert.match(a.run(`R.plans.h24.reason`), /fasce orarie/);
});

test(`domani libero solo dalle 17:30: non propone massa unica (non ha senso), tiene i panetti oggi`, () => {
  const a = app();
  const d0 = dk(0), d1 = dk(1), din = atDay(1, 20, 0);
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.plan='h24'; state.dayRanges={'${d0}':{from:'16:00',to:'19:00'},'${d1}':{from:'17:30',to:'21:00'}}; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.equal(a.run(`R.pl.bulkFridge`), false, `domani ci sono solo 2h 08m prima di stendere: i panetti vanno fatti oggi`);
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d0}')`)) {
    assert.ok(s.start >= atDay(0, 16, 0) - 1000 && s.end <= atDay(0, 19, 0) + 1000, `oggi: ${s.key}`);
  }
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d1}')`)) {
    assert.ok(s.start >= atDay(1, 17, 30) - 1000, `domani: ${s.key} alle ${new Date(s.start).toTimeString()}`);
  }
});

test(`48 ore con giorno intermedio "Non posso": 48 ore funziona, 24 ore bloccato`, () => {
  const a = app();
  const d0 = dk(0), d1 = dk(1), d2 = dk(2), din = atDay(2, 20, 0);
  setup(a, `contemporanea`, `state.flour='forte'; state.dinner=new Date(${din}); state.dayRanges={'${d0}':{from:'16:00',to:'19:00'},'${d1}':{off:true},'${d2}':{from:'15:00',to:'21:00'}}; R=compute();`);
  assert.equal(a.run(`R.plans.h48.ok`), true, a.run(`R.plans.h48.reason`));
  assert.equal(a.run(`R.plans.h24.ok`), false, `domani non si può lavorare`);
  a.run(`state.plan='h48'; R=compute();`);
  assert.equal(a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d1}').length`), 0, `nessun passaggio attivo nel giorno off`);
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d0}')`)) {
    assert.ok(s.start >= atDay(0, 16, 0) - 1000 && s.end <= atDay(0, 19, 0) + 1000, s.key);
  }
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d2}')`)) {
    assert.ok(s.start >= atDay(2, 15, 0) - 1000 && s.start <= atDay(2, 21, 0) + 1000, s.key);
  }
});

test(`giorno della cena bloccato o fascia chiusa prima della cottura: rifiuto chiaro`, () => {
  const a = app();
  const d1 = dk(1), din = atDay(1, 20, 0);
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.dayRanges={'${d1}':{from:'16:00',to:'19:00'}}; R=compute();`);
  assert.equal(a.run(`R.none`), true);
  assert.match(a.run(`R.reason`), /19:00/);
  assert.match(a.run(`timeBlock()`), /19:00/);
  setup(a, `contemporanea`, `state.dinner=new Date(${din}); state.dayRanges={'${d1}':{off:true}}; R=compute();`);
  assert.equal(a.run(`R.none`), true);
  assert.match(a.run(`R.reason`), /non puoi lavorare/);
});

test(`pane con fasce giornaliere: fascia stretta oggi vs fascia stretta domani (shapedNight)`, () => {
  const a = app();
  const d0 = dk(0), d1 = dk(1);
  // oggi 17:00–19:00, domani pane pronto alle 20:00 (libero tutto il giorno): impasto intero in frigo oggi
  setup(a, `pagnotta`, `state.oven='pentola'; state.dinner=new Date(${atDay(1, 20, 0)}); state.plan='h24'; state.dayRanges={'${d0}':{from:'17:00',to:'19:00'}}; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`, a.run(`R.plans.h24.reason`));
  assert.equal(a.run(`R.pl.shapedNight`), false);
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d0}')`)) {
    assert.ok(s.start >= atDay(0, 17, 0) - 1000 && s.end <= atDay(0, 19, 0) + 1000, s.key);
  }
  // domani libero solo 16:30–20:00 con pane pronto alle 20:30 (sforni alle 18:30, raffredda fino alle 20:30): passa a shapedNight!
  setup(a, `pagnotta`, `state.oven='pentola'; state.dinner=new Date(${atDay(1, 20, 30)}); state.plan='h24'; state.dayRanges={'${d0}':{from:'15:00',to:'23:00'},'${d1}':{from:'16:30',to:'20:00'}}; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`, a.run(`R.plans.h24.reason`));
  assert.equal(a.run(`R.pl.shapedNight`), true, `forma la sera prima così domani accende solo il forno`);
  for (const s of a.run(`R.steps.filter(s=>s.hands && dayKey(s.start)==='${d1}')`)) {
    assert.ok(s.start >= atDay(1, 16, 30) - 1000 && s.end <= atDay(1, 20, 0) + 1000, s.key);
  }
});

test(`prefermenti e in giornata rispettano dayRanges; earliestReady salta i giorni off`, () => {
  const a = app();
  const d0 = dk(0), d1 = dk(1);
  // in giornata con fascia 16:00–21:00 per cena alle 20:00 (rinuncia all'autolisi e ci sta)
  setup(a, `contemporanea`, `state.dinner=new Date(${atDay(0, 20, 0)}); state.plan='giornata'; state.dayRanges={'${d0}':{from:'16:00',to:'21:00'}}; R=compute();`);
  assert.equal(a.run(`R.pk`), `giornata`, a.run(`R.plans.giornata.reason`));
  assert.ok(a.run(`R.pl.begin`) >= atDay(0, 16, 0) - 1000);
  // biga: se il giorno di preparazione è off, viene rifiutata con motivo chiaro
  setup(a, `classica`, `state.flour='forte'; state.method='biga'; state.dinner=new Date(${atDay(1, 20, 0)}); state.dayRanges={'${d0}':{off:true}}; R=compute();`);
  assert.equal(a.run(`R.none`), true);
  assert.match(a.run(`R.reason`), /non puoi lavorare/);
  // earliestReady salta un giorno off
  setup(a, `contemporanea`, `state.flour='forte'; state.dayRanges={'${d1}':{off:true}};`);
  const list = a.run(`readyOptions(state,${atDay(0, 16, 0)},${NOW})`);
  assert.ok(list.length > 0);
  for (const o of list) assert.notEqual(a.run(`dayKey(${o.t})`), d1, `non propone un giorno off`);
});

test(`UI pagina Quando e persistenza di dayRanges`, () => {
  const a = app();
  const d0 = dk(0), d1 = dk(1);
  setup(a, `contemporanea`, `state.dinner=new Date(${atDay(1, 20, 0)}); state.dayRanges={'${d0}':{from:'16:00',to:'19:00'}}; R=compute();`);
  const html = a.run(`whenAvail()`);
  assert.match(html, /Fasce orarie per ogni giorno/);
  assert.match(html, new RegExp(`data-dr-day="${d0}"`));
  assert.match(html, new RegExp(`data-dr-day="${d1}"`));
  assert.match(html, new RegExp(`data-dr-from="${d0}" value="16:00"`));
  assert.match(html, new RegExp(`data-dr-to="${d0}" value="19:00"`));
  assert.match(html, /Solo impasto oggi, panetti/);
  assert.match(html, /id="dr-clear"/);
  // persistenza e pulizia dei giorni passati
  a.run(`state.dayRanges={'2020-01-01':{from:'10:00',to:'12:00'},'${d0}':{from:'16:00',to:'19:00'}}; rememberForm();`);
  a.run(`state.dayRanges={}; restoreForm(mem.last);`);
  assert.deepEqual(JSON.parse(a.run(`JSON.stringify(state.dayRanges)`)), { [d0]: { from: `16:00`, to: `19:00` } });
});
