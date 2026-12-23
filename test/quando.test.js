// Pagina Quando: da un'ora d'inizio alle ore in cui può essere pronto. Si eseguono con:  node --test test/quando.test.js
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
// "adesso" fisso: tra tre giorni alle 14, lontano dalla notte
const day = new Date(Date.now() + 3 * 24 * H); day.setHours(14, 0, 0, 0);
const NOW = day.getTime();
function setup(a, style, extra = ``) {
  a.run(`__t=${NOW}; state.method='diretto'; state.style='contemporanea'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.plan=null;
    state.prepMode='plan'; state.warm=false; state.room=20; state.fridge=4; ui.reviewed=false; state.link=null; requestChange({k:'style',v:'${style}'}); ${extra}`);
}
const opts = (a, start) => a.run(`readyOptions(state,${start},${NOW})`);
// applica la scelta come fa il pulsante e ricalcola il piano
function choose(a, o, start) {
  a.run(`state.prepMode='from'; state.prepFrom=${start}; state.dinner=new Date(${o.t}); state.plan='${o.pk}'; state.warm=${!!o.warm};
    ${o.n ? `state.n=${o.n}; state.over.ball=${o.ball};` : ``} R=compute();`);
  return a.run(`R`);
}

test(`da un'ora d'inizio: per ogni stile l'ora più vicina possibile, e un quarto d'ora prima non si fa`, () => {
  const a = app();
  for (const style of a.run(`Object.keys(STYLES)`)) {
    setup(a, style);
    const start = NOW + 2 * H, list = opts(a, start);
    assert.ok(list.length >= 2, `${style}: ${JSON.stringify(list)}`);
    assert.ok(list.some(o => o.pk === `giornata`) && list.some(o => o.pk === `h24`), style);
    for (const o of list) {
      const tag = `${style} ${o.pk}${o.n ? ` ${o.n}×${o.ball}` : ``}`;
      const h = new Date(o.t).getHours() + new Date(o.t).getMinutes() / 60;
      assert.ok(h >= 7 && h <= 23, `${tag}: ${h}`);
      setup(a, style);
      const r = choose(a, o, start);
      assert.ok(!r.none && r.pk === o.pk, `${tag}: ${r.reason}`);
      assert.ok((r.pl.begin ?? r.pl.mixStart) >= start, `${tag}: non si parte prima dell'ora indicata`);
      // un quarto d'ora prima (se di giorno) lo stesso percorso non è possibile
      const e = o.t - 15 * 60e3, eh = new Date(e).getHours();
      if (eh >= 7 && !o.n) assert.equal(a.run(`state.dinner=new Date(${e}); buildPlan('${o.pk}',params(state),state,${NOW}).ok`), false, `${tag}: non è il più vicino`);
    }
    // in ordine di tempo
    assert.deepEqual(list.map(o => o.t), list.map(o => o.t).slice().sort((x, y) => x - y), style);
  }
});

test(`pagnotta dalle 16: pronta alle 22, prima con due pani piccoli sulla teglia`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.n=1; state.oven='casa_teglia'; state.flour='forte'; state.over={hyd:77.5,salt:2.5,ball:730};`);
  const start = NOW + 2 * H, list = opts(a, start);
  const g = list.find(o => o.pk === `giornata` && !o.n && !o.warm), small = list.find(o => o.n);
  assert.equal(new Date(g.t).getHours(), 22);
  assert.ok(small, JSON.stringify(list));
  assert.equal(small.n, 2); assert.equal(small.ball, 360);
  assert.ok(small.t <= g.t - 30 * 60e3);
  // la stessa farina in tutto: i pezzi non pesano più del pane intero
  assert.ok(small.n * small.ball <= 730);
  const r = choose(a, small, start);
  assert.equal(r.I.n, 2);
  assert.equal(r.pl.bk.cool, 1);
  // stampo e pugliese restano interi; i bun non si dividono
  for (const style of [`cassetta`, `pugliese`, `bun`]) { setup(a, style); assert.ok(!opts(a, start).some(o => o.n), style); }
});

test(`biga e poolish: l'ora più vicina con il prefermento`, () => {
  const a = app();
  for (const m of [`biga`, `poolish`]) {
    setup(a, `classica`, `state.method='${m}'; state.flour='forte';`);
    const list = opts(a, NOW + H);
    assert.equal(list.length, 1); assert.equal(list[0].pk, `prefermento`);
    const r = choose(a, list[0], NOW + H);
    assert.ok(!r.none, r.reason);
  }
});

test(`l'ora d'inizio limita il piano, anche nei giorni prima`, () => {
  const a = app();
  setup(a, `contemporanea`);
  const start = NOW + 5 * H;
  assert.equal(a.run(`preparationWindow({prepMode:'from',prepFrom:${start}},${NOW}).start`), start);
  assert.equal(a.run(`preparationWindow({prepMode:'from',prepFrom:${NOW - H}},${NOW}).start`), NOW);
  assert.equal(a.run(`preparationWindow({prepMode:'from'},${NOW}).start`), NOW);
  // 24 ore con la cena domani alle 20: si parte dopo l'ora indicata
  a.run(`state.prepMode='from'; state.prepFrom=${start}; state.plan='h24'; state.dinner=new Date(${NOW}+30*H); R=compute();`);
  if (!a.run(`R.none`) && a.run(`R.pk`) === `h24`) assert.ok(a.run(`R.pl.mixStart`) >= start);
});

test(`pagina Quando: ora d'inizio, scelte da toccare e scorciatoie`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.n=1; state.oven='casa_teglia'; state.over={ball:900};`);
  a.run(`applyChange({k:'prepMode',v:'from'})`);
  assert.ok(a.run(`state.prepFrom`) >= NOW);
  a.run(`state.prepFrom=${NOW + 2 * H}; state.dinner=new Date(${NOW}+3*H); R=compute();`);
  const html = a.run(`whenAvail()`);
  assert.match(html, /id="prep-from"/);
  assert.match(html, /Quando può essere pronto\?/);
  assert.match(html, /Partendo/);
  assert.match(html, /data-ready-at="\d+" data-pk="giornata" data-n="2" data-ball="450"/);
  assert.match(html, /Scegli uno degli orari possibili qui sotto/);
  assert.ok(!/undefined|NaN|Infinity/.test(html));
  // il pulsante: ora, pani e percorso
  const small = opts(a, NOW + 2 * H).find(o => o.n);
  a.run(`applyReady({readyAt:'${small.t}',pk:'giornata',n:'2',ball:'450'})`);
  assert.equal(a.run(`+state.dinner`), small.t);
  assert.equal(a.run(`state.n`), 2);
  assert.equal(a.run(`state.over.ball`), 450);
  assert.equal(a.run(`state.plan`), `giornata`);
  assert.ok(!a.run(`R.none`));
  // con "solo il giorno stesso" niente scelte, ma l'avviso indica dove trovarle
  a.run(`state.prepMode='day'; state.prepClock='16:00'; state.dinner=new Date(${NOW}+3*H);`);
  const d = a.run(`whenAvail()`);
  assert.doesNotMatch(d, /data-ready-at/);
  assert.match(d, /data-org="start"/);
  // scorciatoie: il pane a pranzo e a cena, la pizza alle 20
  a.run(`__t=null;`);
  const chips = a.run(`dinnerChips()`), times = [...chips.matchAll(/data-dinner-at="(\d+)"/g)].map(m => new Date(+m[1]));
  assert.equal(times.length, 4);
  assert.ok(times.every(t => [`12:30`, `19:00`].includes(`${t.getHours()}:${String(t.getMinutes()).padStart(2, `0`)}`)), chips);
  setup(a, `contemporanea`); a.run(`__t=null;`);
  const pz = [...a.run(`dinnerChips()`).matchAll(/data-dinner-at="(\d+)"/g)].map(m => new Date(+m[1]));
  assert.ok(pz.every(t => t.getHours() === 20 && t.getMinutes() === 0));
});

test(`biga con una farina non adatta: nessuna scelta, senza errori`, () => {
  const a = app();
  setup(a, `classica`, `state.method='biga'; state.flour='media';`);
  assert.equal(opts(a, NOW + H).length, 0);
  a.run(`R=compute();`);
  assert.match(a.run(`whenAvail()`), /Nessun percorso possibile/);
});

test(`spunta "anche di notte": orari tra le 23 e le 7 permessi ovunque`, () => {
  const a = app();
  // inizio alle 20: senza la spunta il pane in giornata è pronto il giorno dopo, con la spunta nella notte
  setup(a, `pagnotta`, `state.n=1; state.oven='casa_teglia';`);
  const start = NOW + 6 * H;
  const g0 = opts(a, start).find(o => o.pk === `giornata` && !o.n);
  a.run(`state.nightOk=true;`);
  assert.equal(a.run(`nightAt(new Date(${NOW}).setHours(2))`), false);
  const g1 = opts(a, start).find(o => o.pk === `giornata` && !o.n);
  assert.ok(g1.t < g0.t, `${new Date(g1.t)} ${new Date(g0.t)}`);
  const h = new Date(g1.t).getHours();
  assert.ok(h >= 23 || h < 7, `pronto di notte: ${h}`);
  const r = choose(a, g1, start);
  assert.ok(!r.none && r.pk === `giornata`, r.reason);
  assert.ok(!r.W.some(w => /di notte/.test(w.t)), `nessun avviso sulla notte`);
  // frigo lungo: senza la spunta un impasto alle 2 di notte si sposta, con la spunta resta lì
  const two = new Date(NOW); two.setHours(2, 0, 0, 0);
  assert.equal(a.run(`avoidNight(${+two},2,18,${+two - 24 * H}).mix`), +two);
  a.run(`state.nightOk=false;`);
  assert.notEqual(a.run(`avoidNight(${+two},2,18,${+two - 24 * H}).mix`), +two);
  // la spunta si ricorda e compare nella pagina
  a.run(`state.nightOk=true; rememberForm();`);
  assert.equal(a.run(`mem.last.nightOk`), true);
  a.run(`R=compute();`);
  assert.match(a.run(`whenAvail()`), /id="night-ok" checked/);
  a.run(`state.nightOk=false;`);
});

test(`24 ore partendo più tardi: il frigo si accorcia invece di rifiutare`, () => {
  const a = app();
  const day0 = new Date(NOW); day0.setHours(0, 0, 0, 0);
  const dinner = day0.getTime() + 24 * H + 20 * H;
  for (const [hh, ok] of [[12, true], [19, true], [21.5, false]]) {
    const now = day0.getTime() + hh * H;
    setup(a, `contemporanea`, `state.oven='casa_acciaio'; state.n=4;`);
    const pl = a.run(`__t=${now}; state.dinner=new Date(${dinner}); buildPlan('h24',params(state),state,${now})`);
    assert.equal(!!pl.ok, ok, `alle ${hh}: ${pl.reason}`);
    if (!ok) continue;
    assert.ok(pl.begin >= now, `alle ${hh}: non si parte nel passato`);
    assert.ok(pl.fridgeH >= 8, `alle ${hh}: frigo ${pl.fridgeH}`);
    if (hh === 19) assert.ok(pl.begin - now < 15 * MIN && /il frigo dura/.test(pl.shiftNote), `alle 19 si parte subito`);
  }
});

test(`pane per domani a pranzo: si forma la sera e passa la notte in frigo nel cestino`, () => {
  const a = app();
  const day0 = new Date(NOW); day0.setHours(0, 0, 0, 0);
  const lunch = day0.getTime() + 24 * H + 12.5 * H;
  const plan = (style, hh, room, extra = ``) => {
    const now = day0.getTime() + hh * H;
    setup(a, style, `state.oven='pentola'; state.n=1; state.room=${room}; ${extra}`);
    return a.run(`__t=${now}; state.dinner=new Date(${lunch}); state.plan='h24'; R=compute(); R`);
  };
  for (const style of [`pagnotta`, `semola`]) for (const [hh, room] of [[9, 20], [16, 20], [19, 24], [12, 16]]) {
    const tag = `${style} alle ${hh} a ${room} °C`, R = plan(style, hh, room), pl = R.pl;
    assert.equal(R.pk, `h24`, `${tag}: ${R.plans.h24.reason}`);
    assert.deepEqual(Array.from(pl.phases, p => p[0]), [`impasto`, `puntata`, `formatura`, `frigobreve`], tag);
    const fb = pl.phases[3][1];
    assert.ok(fb >= 8 && fb <= 14 * 1.35, `${tag}: frigo ${fb}`);
    assert.ok(pl.begin >= day0.getTime() + hh * H, tag);
    // nessuna lavorazione di notte: si forma entro le 23, al mattino solo forno
    assert.ok(!R.W.some(w => /cadono di notte/.test(w.t)), tag);
    const f = R.steps.find(s => s.key === `formatura`);
    assert.ok(new Date(f.end).getHours() < 23 && new Date(f.start).getHours() >= 7, tag);
    assert.ok(!R.steps.some(s => s.key === `appretto` || s.key === `frigo`), tag);
    assert.match(R.steps.find(s => s.key === `frigobreve`).body, /tutta la notte/);
    assert.match(R.steps.find(s => s.key === `incisione`).body, /dal frigo adesso/);
    assert.ok(/forno freddo/.test(pl.shiftNote), tag);
    // lievito: calcolato, da provare; tra la notte con l'impasto intero e la giornata
    assert.ok(R.I.ypct >= 0.5 && R.I.ypct <= 1.2, `${tag}: ${R.I.ypct}`);
  }
  // troppo tardi: si formerebbe dopo le 23, e il messaggio lo dice
  const late = plan(`pagnotta`, 20, 20);
  assert.ok(late.none || late.pk !== `h24`);
  assert.match(late.plans.h24.reason, /entro le 23/);
  // con la spunta "anche di notte" si può
  assert.equal(plan(`pagnotta`, 20, 20, `state.nightOk=true;`).pk, `h24`);
  // ancora più tardi il frigo sarebbe troppo corto anche di notte
  assert.doesNotMatch(plan(`pagnotta`, 21.5, 20, `state.nightOk=true;`).plans.h24.reason, /entro le 23/);
  // il pane per cena resta con l'impasto intero in frigo e l'appretto
  setup(a, `pagnotta`, `state.oven='pentola'; state.n=1; state.room=20; state.nightOk=false;`);
  const cena = a.run(`__t=${day0.getTime() + 9 * H}; state.dinner=new Date(${lunch + 6.5 * H}); state.plan='h24'; R=compute(); R.pl.phases.map(p=>p[0])`);
  assert.deepEqual(Array.from(cena), [`impasto`, `puntata`, `frigo`, `formatura`, `appretto`, `frigobreve`]);
});

test(`orari d'ufficio: in "So per quando mi serve" si scelgono inizio (giorno/ora) e disponibilità del giorno della cena`, () => {
  const a = app();
  const day0 = new Date(NOW); day0.setHours(0, 0, 0, 0);
  const now14 = day0.getTime() + 14 * H;                // oggi alle 14:00
  const start1830 = day0.getTime() + 18.5 * H;          // oggi alle 18:30 (fine ufficio)
  const tomorrow20 = day0.getTime() + 24 * H + 20 * H;  // domani alle 20:00
  const tomorrow17 = day0.getTime() + 24 * H + 17 * H;  // domani alle 17:00

  // 1. Pizza domani alle 20: inizio da oggi alle 18:30, domani libero dalle 17:00 -> 24 ore funziona, giornata no, nessun blocco
  setup(a, `contemporanea`, `state.room=20; state.fridge=4; state.oven='casa_acciaio';`);
  a.run(`__t=${now14}; state.dinner=new Date(${tomorrow20}); state.prepMode='after'; state.prepFrom=${start1830}; state.dayFrom='17:00'; R=compute();`);
  assert.equal(a.run(`timeBlock()`), null, `h24 funziona quindi la pagina non va bloccata`);
  assert.equal(a.run(`R.plans.giornata.ok`), false, `dalle 17 alle 20 non ci sta la giornata`);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.ok(a.run(`R.pl.begin`) >= start1830, `nessun passaggio prima delle 18:30 di oggi`);
  // tutti i passaggi attivi del giorno della pizza sono >= domani alle 17:00
  const pizzaSteps = a.run(`R.steps.filter(s=>s.hands && new Date(s.start).toDateString()===new Date(${tomorrow20}).toDateString())`);
  assert.ok(pizzaSteps.length > 0);
  for (const s of pizzaSteps) assert.ok(s.start >= tomorrow17, `${s.key} alle ${new Date(s.start).toTimeString()}`);
  assert.match(a.run(`R.pl.shiftNote`), /17:00/);

  // 2. Domani libero solo dalle 18:30 con pizza alle 20:00 -> troppo poco per 2h di appretto freddo, avviso chiaro
  a.run(`state.dayFrom='18:30'; R=compute();`);
  assert.equal(a.run(`R.plans.h24.ok`), false);
  assert.match(a.run(`R.plans.h24.reason`), /18:30/);
  assert.match(a.run(`timeBlock()`), /18:30/);

  // 3. Pagnotta in pentola domani alle 20:00 con rientro alle 16:30 -> preheat alle 16:19 bloccato con orario consigliato; alle 20:30 passa a shapedNight!
  setup(a, `pagnotta`, `state.oven='pentola'; state.n=1; state.room=20; state.fridge=4;`);
  a.run(`__t=${now14}; state.dinner=new Date(${tomorrow20}); state.prepMode='after'; state.prepFrom=${start1830}; state.dayFrom='16:30'; state.plan='h24'; R=compute();`);
  assert.equal(a.run(`R.plans.h24.ok`), false);
  assert.match(a.run(`R.plans.h24.reason`), /accendere il forno/);
  a.run(`state.dinner=new Date(${tomorrow20 + 0.5 * H}); R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`, a.run(`R.plans.h24.reason`));
  assert.ok(a.run(`R.pl.shapedNight`), `usa la notte nel cestino per evitare formatura nel pomeriggio`);
  assert.ok(a.run(`R.pl.begin`) >= start1830);
  const breadDay2 = a.run(`R.steps.filter(s=>s.hands && new Date(s.start).toDateString()===new Date(${tomorrow20}).toDateString())`);
  assert.ok(breadDay2.length > 0);
  for (const s of breadDay2) assert.ok(s.start >= day0.getTime() + 24 * H + 16.5 * H, `${s.key}`);

  // 4. Burger bun domani alle 20:30: inizio oggi dalle 18:30, domani dalle 17:00 -> funziona
  setup(a, `bun`, `state.room=20; state.fridge=4;`);
  a.run(`__t=${now14}; state.dinner=new Date(${tomorrow20 + 0.5 * H}); state.prepMode='after'; state.prepFrom=${start1830}; state.dayFrom='17:00'; state.plan='h24'; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`, a.run(`R.plans.h24.reason`));
  assert.ok(a.run(`R.pl.begin`) >= start1830);
  const bunDay2 = a.run(`R.steps.filter(s=>s.hands && new Date(s.start).toDateString()===new Date(${tomorrow20}).toDateString())`);
  for (const s of bunDay2) assert.ok(s.start >= tomorrow17, `${s.key}`);

  // 5. Dopodomani sera (48 ore): posso decidere di partire domani alle 18:30
  const afterTom20 = tomorrow20 + 24 * H, tom1830 = start1830 + 24 * H;
  setup(a, `contemporanea`, `state.room=20; state.fridge=4;`);
  a.run(`__t=${now14}; state.dinner=new Date(${afterTom20}); state.prepMode='after'; state.prepFrom=${tom1830}; state.dayFrom=null; R=compute();`);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.ok(a.run(`R.pl.begin`) >= tom1830);

  // 6. UI pagina Quando: con cena domani compaiono 3 scelte di inizio, input datetime-local e spunta giorno della cena
  setup(a, `contemporanea`, `state.room=20; state.fridge=4;`);
  a.run(`__t=${now14}; state.dinner=new Date(${tomorrow20}); state.prepMode='plan'; state.dayFrom=null; applyChange({k:'prepMode',v:'after'}); R=compute();`);
  assert.equal(new Date(a.run(`state.prepFrom`)).getHours(), 18, `default alle 18:00 se è prima delle 18`);
  const html1 = a.run(`whenAvail()`);
  assert.match(html1, /data-val="after"/);
  assert.match(html1, /id="prep-from"/);
  assert.match(html1, /id="day-from-on"/);
  assert.doesNotMatch(html1, /id="day-from"/);
  a.run(`state.dayFrom='17:30'; R=compute();`);
  const html2 = a.run(`whenAvail()`);
  assert.match(html2, /id="day-from"/);
  // se la cena è oggi, niente spunta del giorno dopo
  a.run(`state.dinner=new Date(${day0.getTime() + 21 * H}); state.prepMode='plan'; R=compute();`);
  assert.doesNotMatch(a.run(`whenAvail()`), /id="day-from-on"/);
  // persistenza: restoreForm con prepFrom passato torna a plan, dayFrom resta
  a.run(`restoreForm({prepMode:'after',prepFrom:${now14 - H},dayFrom:'17:30'});`);
  assert.equal(a.run(`state.prepMode`), `plan`);
  assert.equal(a.run(`state.dayFrom`), `17:30`);
});

test(`ora di inizio: le proposte rispettano la disponibilità anche il giorno in cui si finisce`, () => {
  const a = app();
  const start = a.run(`at(${NOW},18,1)+30*MIN`);
  setup(a, `contemporanea`, `state.flour='forte'; state.prepMode='from'; state.prepFrom=${start}; R=compute();`);
  const free = opts(a, start).find(o => o.pk === `h24`);
  a.run(`applyChange({k:'dayFrom',v:'18:00'}); R=compute();`);
  const limited = opts(a, start).find(o => o.pk === `h24`);
  assert.ok(limited.t > free.t);
  assert.match(a.run(`whenAvail()`), /id="day-from"[^>]+value="18:00"/);
  const html = a.run(`whenAvail()`);
  for (const method of [`diretto`, `biga`, `poolish`]) assert.match(html, new RegExp(`data-set="method" data-val="${method}"`));
  a.run(`applyReady({readyAt:'${limited.t}',pk:'h24'});`);
  const r = a.run(`R`);
  assert.equal(r.pk, `h24`);
  assert.ok(r.pl.begin >= start);
  const readyDay = new Date(limited.t).toDateString();
  const steps = r.steps.filter(s => s.hands && new Date(s.start).toDateString() === readyDay);
  assert.ok(steps.length);
  assert.ok(steps.every(s => new Date(s.start).getHours() >= 18));
  a.run(`changeOrg('dinner'); changeOrg('start');`);
  assert.equal(a.run(`state.prepMode`), `from`);
  assert.equal(a.run(`state.prepFrom`), start);
  assert.equal(a.run(`state.dayFrom`), `18:00`);
});

test(`ora di inizio: solo il giorno scelto, anche da domani, con gli stessi vincoli nel piano`, () => {
  const a = app();
  const start = a.run(`at(${NOW},10,1)`);
  const end = a.run(`at(${start},0,1)`);
  setup(a, `pagnotta`, `state.prepMode='from'; state.prepFrom=${start}; state.dayFrom='22:00'; R=compute();`);
  assert.ok(opts(a, start).some(o => o.t < end), `si applica l’ora di inizio quando il pane è pronto lo stesso giorno`);
  a.run(`applyChange({k:'prepMode',v:'startDay'}); R=compute();`);
  const html = a.run(`whenAvail()`);
  assert.match(html, /data-val="startDay" aria-pressed="true"/);
  assert.match(html, /id="prep-from"/);
  assert.doesNotMatch(html, /id="day-from-on"/);
  const list = opts(a, start);
  assert.ok(list.length && list.every(o => o.t >= start && o.t < end));
  const normal = list.find(o => !o.n && !o.warm);
  assert.ok(normal);
  a.run(`applyReady({readyAt:'${normal.t}',pk:'${normal.pk}'});`);
  assert.equal(a.run(`R.pl.tFirst`), normal.t);
  assert.ok(a.run(`R.pl.begin`) >= start);
  a.run(`changeOrg('dinner');`);
  assert.equal(a.run(`state.prepMode`), `day`);
  assert.equal(a.run(`state.prepClock`), `10:00`);
  a.run(`changeOrg('start'); rememberForm(); restoreForm(mem.last);`);
  assert.equal(a.run(`state.prepMode`), `startDay`);
  assert.equal(a.run(`state.prepFrom`), start);
  a.run(`state.dinner=new Date(${end}+12*H); R=compute();`);
  assert.equal(a.run(`R.none`), true);
  assert.match(a.run(`timeBlock()`), /entro la fine del giorno/);
  a.run(`state.prepFrom=${end}-MIN; R=compute();`);
  assert.match(a.run(`soonHtml()`), /Nessun percorso possibile entro la fine del giorno scelto/);
});

test('Setup guidato separa quantità, orari, farina e ingredienti e collega il piano alle scelte', () => {
  const a = app();
  setup(a, 'contemporanea', 'state.dinner=new Date(__t+30*H)');
  const page = key => {
    a.run('go(PG.' + key + ')');
    return a.element('#page').innerHTML;
  };
  const quantity = page('quantita');
  assert.match(quantity, /id="n-out"/);
  assert.doesNotMatch(quantity, /id="dinner"/);
  const when = page('quando');
  assert.match(when, /id="dinner"/);
  assert.match(when, /<section [^>]*id="duration">/);
  assert.doesNotMatch(when, /<details [^>]*id="duration"/);
  assert.match(when, /data-val="h24"[^>]*>\s*<b>Una notte in frigo/);
  assert.match(when, /data-val="giornata"/);
  assert.doesNotMatch(when, /id="n-out"/);
  assert.match(page('ingr'), /Farina selezionata/);
  const liquids = page('liquidi');
  assert.match(liquids, /data-set="yeast"/);
  assert.doesNotMatch(liquids, /id="fsearch"/);
  a.run('go(LAST)');
  const plan = a.element('#out').innerHTML;
  assert.match(plan, new RegExp('Quantità</span><b>[^<]*<button[^>]*data-page="' + a.run('PG.quantita') + '"'));
  assert.match(plan, /data-panel="duration"/);
});

test(`libero solo dalla sera: nessun passaggio la mattina dello stesso giorno`, () => {
  const a = app(); let ok = 0, moved = 0;
  for (const style of [`pagnotta`, `semola`, `bun_olio`, `contemporanea`]) {
    setup(a, style);
    for (const room of [18, 22, 26]) for (const h of [20, 21.5, 22.5, 23.5]) for (const t of [NOW - 5 * H, NOW]) {
      const din = NOW + (h - 14 + 24) * H;
      const r = JSON.parse(a.run(`__t=${t}; state.room=${room}; state.dinner=new Date(${din}); state.prepMode='plan'; state.plan=null; state.dayFrom='18:00'; R=compute();
        JSON.stringify(R.none?null:{note:R.pl.shiftNote||'',s:R.steps.filter(s=>s.hands).map(s=>[s.key,s.start])})`));
      if (!r) continue;
      ok++; if (/per non farti impastare di notte/.test(r.note)) moved++;
      const five = new Date(din); five.setHours(5, 0, 0, 0); const free = new Date(din); free.setHours(18, 0, 0, 0);
      for (const [k, s] of r.s) assert.ok(s < five || s >= free - MIN, `${style} ${room} °C, pronto alle ${h}: ${k} alle ${new Date(s).toTimeString().slice(0, 5)}`);
    }
  }
  assert.ok(ok > 40, `piani validi: ${ok}`); assert.ok(moved > 0, `almeno uno spostato alla sera prima`);
});
