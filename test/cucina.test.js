// Test della modalità cucina interattiva: controlli sull'impasto e adattamento degli orari.
// Si eseguono con:  node --test test/cucina.test.js
// Come gli altri test, eseguo motore e interfaccia di index.html con un DOM minimo e un orologio finto.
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
// piano a 5 giorni da adesso alle 20: lontano dalla notte e sempre raggiungibile
function plan(a, style, extra = ``) {
  a.run(`__t=null; state.style='contemporanea'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.plan=null; state.prepMode='plan'; state.n=4;
    state.room=20; state.fridge=4; ui.reviewed=false; state.link=null; state.method='diretto'; requestChange({k:'style',v:'${style}'});
    state.dinner=new Date(Date.now()+5*24*H); state.dinner.setHours(20,0,0,0); ${extra} R=compute();`);
  return a.run(`R`);
}
// apre la modalità cucina da zero, senza stato salvato
function open(a) { a.run(`__t=null; localStorage.removeItem(COOK_KEY); openCook();`); }
const keys = a => a.run(`cook.steps.map(s=>s.key)`);
const gates = a => a.run(`JSON.parse(JSON.stringify(cook.gates))`);
const dinner = a => a.run(`tlDinner(cookT())`);
const at = (a, t) => a.run(`__t=${t}`);
const startOf = (a, m) => a.run(`tlS(cookT(),${m})`);
const endOf = (a, m) => a.run(`tlE(cookT(),${m})`);
const answer = (a, i, mode, opt, extra = `{}`) => { a.run(`cook.i=${i}; ckAnswer(${i},'${mode}','${opt}',${extra})`); return a.run(`JSON.parse(JSON.stringify(cook.ck['${i}:${mode}']))`); };
const screen = (a, i) => { a.run(`cook.i=${i}; renderCook()`); return a.element(`#cook`).innerHTML; };
const clean = s => !/undefined|NaN|\[object Object\]|Infinity/.test(s);
const idx = (a, k) => keys(a).indexOf(k);
const lastIdx = (a, k) => keys(a).lastIndexOf(k);

/* ---------- motore: linea del tempo ---------- */
function timeline(a, phases) {
  // phases: [[key, ore]] in fila, più la cottura alla fine
  let t = 0; const steps = phases.map(([key, h]) => { const s = { key, start: t, end: t + h * H }; t += h * H; return s; });
  steps.push({ key: `cottura`, start: t, end: t + 10 * MIN });
  a.run(`var T={steps:${JSON.stringify(steps)},os:Array(${steps.length}).fill(0),oe:Array(${steps.length}).fill(0)}`);
}

test(`motore: il frigo lungo assorbe ritardi e anticipi, la cena resta ferma`, () => {
  const a = app();
  timeline(a, [[`puntata`, 2], [`staglio`, .25], [`frigo`, 18], [`appretto`, 4]]);
  const d0 = a.run(`tlDinner(T)`);
  // ritardo di un'ora prima del frigo: il frigo si accorcia, la cena no
  assert.equal(a.run(`tlPush(T,1,${H})`), 0);
  assert.equal(a.run(`tlDinner(T)`), d0);
  assert.equal(a.run(`tlE(T,2)-tlS(T,2)`), 17 * H);
  // il frigo non scende sotto il 75% (né sotto 8 ore): oltre, slitta la cena
  assert.equal(a.run(`tlPush(T,1,${10 * H})`), 10 * H - 3.5 * H);
  timeline(a, [[`puntata`, 2], [`staglio`, .25], [`frigo`, 18], [`appretto`, 4]]);
  // anticipo senza toccare la cena: il frigo si allunga, al massimo del 30%
  assert.equal(a.run(`tlPull(T,1,${H},false)`), H);
  assert.equal(a.run(`tlDinner(T)`), d0);
  assert.equal(a.run(`tlE(T,2)-tlS(T,2)`), 19 * H);
  assert.ok(Math.abs(a.run(`tlPull(T,1,${10 * H},false)`) - 4.4 * H) < 1);
  assert.equal(a.run(`tlDinner(T)`), d0);
});

test(`motore: allungare o accorciare l'appretto usa il frigo che lo precede`, () => {
  const a = app();
  timeline(a, [[`puntata`, 2], [`staglio`, .25], [`frigo`, 18], [`appretto`, 4]]);
  const d0 = a.run(`tlDinner(T)`);
  // appretto più lungo di un'ora: si esce prima dal frigo, la cena non cambia
  let r = a.run(`tlResize(T,3,${H},3,0)`);
  assert.equal(r.fridge, -H); assert.equal(r.late, 0);
  assert.equal(a.run(`tlE(T,3)-tlS(T,3)`), 5 * H);
  assert.equal(a.run(`tlDinner(T)`), d0);
  // più corto di due ore: si resta in frigo di più
  timeline(a, [[`puntata`, 2], [`staglio`, .25], [`frigo`, 18], [`appretto`, 4]]);
  r = a.run(`tlResize(T,3,${-2 * H},3,0)`);
  assert.equal(r.fridge, 2 * H); assert.equal(r.slow, 0);
  assert.equal(a.run(`tlE(T,3)-tlS(T,3)`), 2 * H);
  assert.equal(a.run(`tlDinner(T)`), d0);
  // dopo essere usciti dal frigo non si può più: senza frigo dopo, resta da frenare l'impasto
  timeline(a, [[`puntata`, 2], [`staglio`, .25], [`frigo`, 18], [`appretto`, 4]]);
  r = a.run(`tlResize(T,3,${-H},5,0)`);
  assert.equal(r.fridge, 0); assert.equal(r.slow, H);
  assert.equal(a.run(`tlDinner(T)`), d0);
  // in giornata, senza frigo: più lungo sposta la cena, più corto la anticipa solo se richiesto
  timeline(a, [[`puntata`, 2], [`staglio`, .25], [`appretto`, 4]]);
  r = a.run(`tlResize(T,2,${H / 2},0,0)`); assert.equal(r.late, H / 2);
  assert.equal(a.run(`tlDinner(T)`), d0 - 18 * H + H / 2);
  timeline(a, [[`puntata`, 2], [`staglio`, .25], [`appretto`, 4]]);
  r = a.run(`tlResize(T,2,${-H},0,0,true)`); assert.equal(r.early, H);
  assert.equal(a.run(`tlDinner(T)`), d0 - 18 * H - H);
  // le pieghe restano legate all'inizio della puntata
  a.run(`T={steps:[{key:'puntata',start:0,end:${2 * H}},{key:'pieghe1',start:${20 * MIN},end:${25 * MIN}},{key:'staglio',start:${2 * H},end:${2.25 * H}},{key:'cottura',start:${2.25 * H},end:${2.5 * H}}],os:[0,0,0,0],oe:[0,0,0,0]}; tlResize(T,0,${H / 2},0,0);`);
  assert.deepEqual(a.run(`JSON.stringify(T.os)`), JSON.stringify([0, 0, H / 2, H / 2]));
});

test(`motore: le risposte diventano decisioni sensate`, () => {
  const a = app();
  const rise = (g, t, f, e) => a.run(`riseVerdict(${g},${t},${f},${e})`);
  // in giornata: quasi fermo dopo 2 ore va aspettato, al massimo un'ora per volta
  let v = rise(.05, .3, false, 2); assert.equal(v.v, `slow`); assert.ok(v.wait > 0 && v.wait <= 1);
  assert.equal(rise(.25, .3, false, 2).v, `ok`);
  v = rise(.85, .3, false, 2); assert.equal(v.v, `fast`); assert.ok(v.kf > 1 && v.kf <= 1.6);
  // prima di un frigo lungo un impasto lento va bene: il frigo lo recupera
  assert.equal(rise(.05, .25, true, 2).v, `ok`);
  assert.equal(rise(1.3, .25, true, 2).v, `fast`);
  // pane in giornata: deve quasi raddoppiare
  assert.equal(rise(.5, .9, false, 2.5).v, `slow`);
  assert.equal(rise(.85, .9, false, 2.5).v, `ok`);
  // prova del dito: lento, pronto prima, andato oltre
  const proof = (p, e, r) => a.run(`proofVerdict(${p},${e},${r})`);
  v = proof(.3, 3, 1); assert.equal(v.v, `slow`); assert.ok(v.wait >= .25 && v.wait <= 1.5);
  assert.equal(proof(.65, 3, .25).v, `slow`);
  assert.equal(proof(.65, 3, .5).v, `ok`);
  assert.ok(a.run(`timeToTarget(3,.65)`) < 3 * .35 / .65, `la crescita accelera: serve meno della stima lineare`);
  assert.ok(a.run(`riseSpeedAfterWait(2.5,3.5)`) > .85);
  assert.equal(proof(1, 3, .25).v, `ok`);
  v = proof(1, 3, 1); assert.equal(v.v, `fast`); assert.ok(v.ahead > 0);
  assert.equal(proof(1.35, 3, 1).v, `over`);
  // frigo: per frenare un'ora a 20 °C servono più di un'ora di frigo (l'impasto si raffredda piano)
  const F = a.run(`slowFridgeH(1,20,4)`); assert.ok(F > 1 && F < 2, F);
  // temperatura dell'impasto: più caldo accorcia la puntata, più freddo la allunga
  assert.ok(a.run(`doughTempDelta(27,23,2)`) < 0);
  assert.ok(a.run(`doughTempDelta(19,23,2)`) > 0);
  assert.equal(a.run(`nextWaterT(20,25,23)`), 14);
});

/* ---------- interfaccia: dove si fanno i controlli ---------- */
test(`ogni piano ha i suoi controlli nei punti giusti`, () => {
  const a = app();
  const styles = a.run(`Object.keys(STYLES)`);
  for (const style of styles) for (const pk of [`giornata`, `h24`]) {
    const R = plan(a, style, `state.plan='${pk}';`);
    if (R.none) continue;
    open(a);
    const G = gates(a), k = keys(a), ids = Object.values(G).flatMap(g => Object.values(g).map(x => x.id));
    const where = `${style} ${pk}`;
    assert.ok(G[k.indexOf(`impasto`)] && G[k.indexOf(`impasto`)].after.id === `impasto`, `${where}: manca il controllo dell'impasto`);
    assert.ok(ids.includes(`rise`), `${where}: manca il controllo della puntata`);
    assert.ok(ids.includes(`proof`), `${where}: manca il controllo dell'appretto`);
    if (k.includes(`frigo`)) assert.ok(ids.includes(`frigo`), `${where}: manca il controllo all'uscita dal frigo`);
    if (k.some(x => /^pieghe/.test(x))) assert.ok(ids.includes(`pieghe`), `${where}: manca il controllo dopo le pieghe`);
    // il controllo della puntata arriva quando la puntata finisce
    const rg = Object.keys(G).find(i => G[i].before && G[i].before.id === `rise`);
    assert.equal(a.run(`cook.steps[${rg}].start`), a.run(`cook.steps[${k.lastIndexOf(`puntata`)}].end`), `${where}: controllo della puntata fuori posto`);
  }
});

test(`ogni risposta di ogni controllo dà un risultato chiaro, senza valori rotti`, () => {
  const a = app();
  const cases = [[`contemporanea`, `giornata`], [`contemporanea`, `h24`], [`teglia`, `h24`], [`classica`, `h48`], [`pagnotta`, `giornata`], [`pagnotta`, `h24`], [`bun`, `giornata`], [`bun`, `h24`], [`bauletto`, `giornata`]];
  for (const [style, pk] of cases) {
    if (!a.run(`!!STYLES['${style}']`)) continue;
    const R = plan(a, style, `state.plan='${pk}';`);
    if (R.none) continue;
    open(a);
    const G = gates(a);
    for (const [i, g] of Object.entries(G)) for (const [mode, def] of Object.entries(g)) {
      const opts = a.run(`(()=>{ cook.i=${i}; return CHECKS['${def.id}'].opts(ckCtx(${i},'${mode}')).map(o=>o.id); })()`);
      for (const opt of opts) {
        open(a);
        // si risponde all'ora prevista: prima del passaggio, o alla fine se il controllo è dopo
        at(a, mode === `before` ? startOf(a, i) : endOf(a, i));
        const ask = screen(a, i);
        if (mode === `before`) assert.match(ask, /ck-opts/, `${style} ${pk} ${def.id}: la domanda non compare`);
        assert.ok(clean(ask), `${style} ${pk} ${def.id}: domanda con valori rotti`);
        const rec = answer(a, i, mode, opt, def.id === `impasto` ? `{t:26}` : `{}`);
        assert.ok([`ok`, `wait`].includes(rec.st), `${style} ${pk} ${def.id} ${opt}: stato ${rec.st}`);
        assert.ok(rec.res.head && rec.res.html, `${style} ${pk} ${def.id} ${opt}: risposta vuota`);
        assert.ok(clean(rec.res.html) && clean(rec.res.head), `${style} ${pk} ${def.id} ${opt}: ${rec.res.html}`);
        assert.ok(a.run(`cook.os.concat(cook.oe).every(Number.isFinite)`), `${style} ${pk} ${def.id} ${opt}: orari non validi`);
        // l'ordine dei passaggi non si rompe e nessuno finisce prima di cominciare
        assert.ok(a.run(`cook.steps.every((s,m)=>tlE(cookT(),m)>=tlS(cookT(),m)-1)`), `${style} ${pk} ${def.id} ${opt}: passaggio con durata negativa`);
        const out = screen(a, i);
        assert.ok(clean(out), `${style} ${pk} ${def.id} ${opt}: schermata con valori rotti`);
        if (rec.st === `wait`) assert.match(out, /Ricontrolliamo alle/);
        if (rec.res.alt) { a.run(`ckAnswer(${i},'${mode}','${opt}',{alt:true},true)`); assert.ok(a.run(`cook.os.every(Number.isFinite)`)); }
      }
    }
  }
});

/* ---------- interfaccia: come si adattano gli orari ---------- */
test(`pizza in giornata: puntata lenta, si aspetta e la cena slitta; dopo l'attesa vale l'ultima risposta`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const g = idx(a, `staglio`), d0 = dinner(a);
  at(a, startOf(a, g));
  let rec = answer(a, g, `before`, `uguale`);
  assert.equal(rec.st, `wait`);
  assert.ok(dinner(a) > d0, `la cena deve slittare`);
  assert.ok(startOf(a, g) >= rec.until - 1, `lo staglio si sposta all'ora del nuovo controllo`);
  // ricontrollo all'ora indicata: adesso è a posto
  at(a, rec.until);
  rec = answer(a, g, `before`, `quarto`);
  assert.equal(rec.st, `ok`); assert.equal(rec.n, 2);
  assert.ok(a.run(`ckPending(${g})`) === null, `dopo la risposta si fa il passaggio`);
  assert.ok(dinner(a) > d0);
});

test(`pizza in giornata: puntata veloce, si propone il frigo per tenere l'orario oppure di anticipare`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const g = idx(a, `staglio`), ap = lastIdx(a, `appretto`), d0 = dinner(a);
  at(a, startOf(a, g));
  const rec = answer(a, g, `before`, `quasi`);
  assert.equal(rec.st, `ok`);
  assert.equal(dinner(a), d0, `la cena resta ferma`);
  assert.match(a.run(`ckAdjHtml(${ap})`), /in frigo per/, `l'appretto riceve l'indicazione del frigo`);
  assert.ok(rec.res.alt, `si offre di anticipare`);
  a.run(`ckAnswer(${g},'before','quasi',{alt:true},true)`);
  assert.ok(dinner(a) < d0, `con l'alternativa la cena si anticipa`);
  assert.equal(a.run(`ckAdjHtml(${ap})`), ``, `e il frigo non serve più`);
  assert.equal(a.run(`cook.ck['${g}:before'].n`), 1, `l'alternativa non conta come nuova risposta`);
});

test(`24 ore: fuori dal frigo molto cresciuti, si resta in frigo di più e la cena non cambia`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='h24';`); open(a);
  const f = lastIdx(a, `frigo`), g = f + 1, ap = lastIdx(a, `appretto`), d0 = dinner(a);
  const appretto0 = endOf(a, ap) - startOf(a, ap);
  at(a, startOf(a, g));
  const rec = answer(a, g, `before`, `molto`);
  assert.equal(rec.st, `ok`);
  assert.equal(dinner(a), d0);
  assert.ok(endOf(a, ap) - startOf(a, ap) < appretto0, `l'appretto fuori dal frigo si accorcia`);
  assert.ok(endOf(a, f) - startOf(a, f) > a.run(`cook.steps[${f}].end-cook.steps[${f}].start`), `il frigo si allunga`);
  assert.match(rec.res.html, /in frigo ancora/);
});

test(`24 ore: puntata veloce prima del frigo, si va in frigo e domani si esce più tardi`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='h24';`); open(a);
  const g = idx(a, `staglio`), ap = lastIdx(a, `appretto`), d0 = dinner(a), out0 = startOf(a, ap);
  at(a, startOf(a, g) - 20 * MIN);              // controlla 20 minuti prima: ormai è pronto
  const rec = answer(a, g, `before`, `doppio`);
  assert.equal(rec.st, `ok`);
  assert.equal(dinner(a), d0);
  assert.ok(startOf(a, g) <= a.run(`__t`) + 1, `lo staglio si anticipa ad adesso`);
  assert.ok(startOf(a, ap) > out0, `i panetti escono dal frigo più tardi`);
});

test(`prova del dito: lento sposta il forno, pronto prima frena in frigo, andato oltre anticipa il forno`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const g = idx(a, `preriscaldo`), st = idx(a, `stesura`), d0 = dinner(a);
  assert.equal(a.run(`cook.gates[${g}].before.id`), `proof`);
  // all'ora del forno ancora piccoli e sodi: si aspetta prima di accenderlo (mentre "meta" è già in linea col preriscaldo)
  at(a, startOf(a, g));
  let rec = answer(a, g, `before`, `meta`);
  assert.equal(rec.st, `ok`); assert.equal(dinner(a), d0);
  open(a); at(a, startOf(a, g));
  rec = answer(a, g, `before`, `fermo`);
  assert.equal(rec.st, `wait`); assert.ok(dinner(a) > d0);
  // pronti già all'ora del forno: si accende e intanto frigo, la cena resta
  open(a); at(a, startOf(a, g));
  rec = answer(a, g, `before`, `pronto`);
  assert.equal(rec.st, `ok`); assert.equal(dinner(a), d0);
  assert.match(a.run(`ckAdjHtml(${st})`), /togli i panetti dal frigo/);
  // andati oltre un'ora prima dell'ora del forno: si anticipa (e si può tenere l'orario)
  open(a); at(a, startOf(a, g) - H);
  rec = answer(a, g, `before`, `oltre`);
  assert.ok(dinner(a) < d0, `il forno si anticipa`);
  assert.ok(rec.res.alt, `si può tenere l'orario`);
  a.run(`ckAnswer(${g},'before','oltre',{alt:true},true)`);
  assert.equal(dinner(a), d0);
});

test(`forno a legna: controllo prima di accendere il fuoco e di nuovo prima di stendere`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata'; state.oven='legna';`); open(a);
  const pre = idx(a, `preriscaldo`), st = idx(a, `stesura`);
  assert.equal(a.run(`cook.gates[${pre}].before.id`), `proof`);
  assert.equal(a.run(`cook.gates[${st}].before.id`), `proof`);
  // pronti già due ore prima: si accende il fuoco e i panetti aspettano in frigo
  at(a, startOf(a, pre));
  const d0 = dinner(a), rec = answer(a, pre, `before`, `pronto`);
  assert.equal(rec.st, `ok`); assert.equal(dinner(a), d0);
  assert.match(rec.res.html, /in frigo per/);
  // al momento di stendere, ancora sodi: si aspetta con il forno caldo
  at(a, startOf(a, st));
  const r2 = answer(a, st, `before`, `meta`);
  assert.equal(r2.st, `wait`);
  assert.match(r2.res.html, /Tieni il forno caldo/);
});

test(`impasto: maglia debole fa impastare ancora, la temperatura cambia la puntata`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata'; state.over={hyd:62};`); open(a);
  const i = idx(a, `impasto`), p = idx(a, `puntata`);
  assert.ok(!keys(a).some(k => /^pieghe/.test(k)), `con il 62% non ci sono pieghe`);
  at(a, endOf(a, i));
  // dichiarato fatto: arriva la domanda
  a.run(`cook.i=${i}; renderCook();`);
  a.run(`ckRec(${i},'after',true).st='ask'`);
  assert.match(screen(a, i), /maglia glutinica/);
  let rec = answer(a, i, `after`, `strappa`);
  assert.equal(rec.st, `wait`);
  assert.ok(startOf(a, p) >= rec.until - 1, `la puntata comincia dopo il nuovo impasto`);
  // alla terza volta si va avanti comunque
  answer(a, i, `after`, `strappa`); rec = answer(a, i, `after`, `strappa`);
  assert.equal(rec.st, `ok`);
  // impasto caldo: puntata più corta (in giornata non si anticipa la cena, quindi lo dice)
  open(a); at(a, endOf(a, i));
  const B0 = endOf(a, p) - startOf(a, p);
  rec = answer(a, i, `after`, `velo`, `{t:28}`);
  assert.equal(rec.st, `ok`);
  assert.match(rec.res.html, /28 °C/);
  assert.match(rec.res.html, /acqua a circa/);
  // 24 ore: il frigo assorbe e la puntata si accorcia davvero
  plan(a, `contemporanea`, `state.plan='h24'; state.over={hyd:62};`); open(a);
  const i2 = idx(a, `impasto`), p2 = idx(a, `puntata`), d0 = dinner(a);
  at(a, endOf(a, i2));
  const B1 = endOf(a, p2) - startOf(a, p2);
  answer(a, i2, `after`, `velo`, `{t:28}`);
  assert.ok(endOf(a, p2) - startOf(a, p2) < B1, `puntata più corta`);
  assert.equal(dinner(a), d0);
  assert.ok(B0 > 0);
});

test(`biga e poolish: maturità controllata prima del rimpasto`, () => {
  const a = app();
  for (const method of [`biga`, `poolish`]) {
    plan(a, `contemporanea`, `state.flour='forte'; applyChange({k:'method',v:'${method}'});`);
    a.run(`R=compute()`);
    if (a.run(`R.none`)) continue;
    open(a);
    // la maturità si guarda prima di pesare il rimpasto
    const i = idx(a, `pesata`);
    assert.ok(i >= 0 && i < idx(a, `impasto`), method);
    assert.equal(a.run(`cook.gates[${i}].before.id`), `pref`, method);
    at(a, startOf(a, i));
    assert.match(screen(a, i), method === `biga` ? /La biga è matura/ : /Il poolish è maturo/);
    let rec = answer(a, i, `before`, `giovane`);
    assert.equal(rec.st, `wait`);
    rec = answer(a, i, `before`, `oltre`);
    assert.equal(rec.st, `ok`);
    assert.match(rec.res.html, /subito/);
  }
});

test(`lo stato dei controlli si salva e si ritrova riaprendo la modalità cucina`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const g = idx(a, `staglio`);
  at(a, startOf(a, g));
  answer(a, g, `before`, `uguale`);
  const os = a.run(`cook.os.slice()`);
  a.run(`cook.ck={}; cook.os=[]; openCook();`);
  assert.equal(a.run(`cook.ck['${g}:before'].st`), `wait`);
  assert.deepEqual(a.run(`cook.os`), os);
  // un controllo previsto più avanti si può anticipare
  open(a); a.run(`__t=null`);
  a.run(`cook.i=${g}; renderCook()`);
  assert.match(a.element(`#cook`).innerHTML, /Controlla adesso/);
});

test(`prova del dito con ogni forno, anche con il forno a legna acceso prima dell'appretto dei bun`, () => {
  const a = app();
  for (const style of a.run(`Object.keys(STYLES)`)) for (const pk of [`giornata`, `h24`]) for (const oven of a.run(`Object.keys(OVENS)`)) {
    const R = plan(a, style, `state.plan='${pk}'; state.oven='${oven}';`);
    if (R.none || a.run(`state.oven`) !== oven) continue;
    open(a);
    const ids = Object.values(gates(a)).flatMap(g => Object.values(g).map(x => x.id));
    assert.ok(ids.includes(`proof`), `${style} ${pk} ${oven}: manca la prova del dito`);
  }
  // bun con il forno a legna: il fuoco si accende prima della formatura, la prova è prima di spennellare
  plan(a, `bun`, `state.plan='giornata'; state.oven='legna';`); open(a);
  const pre = idx(a, `preriscaldo`), ap = lastIdx(a, `appretto`), inc = idx(a, `incisione`);
  assert.ok(pre < ap, `il fuoco si accende prima dell'appretto`);
  assert.ok(!(gates(a)[pre] || {}).before, `nessun controllo all'accensione`);
  assert.equal(a.run(`cook.gates[${inc}].before.id`), `proof`);
  at(a, startOf(a, inc));
  const rec = answer(a, inc, `before`, `meta`);
  assert.equal(rec.st, `wait`);
  assert.match(rec.res.html, /Tieni il forno caldo/);
  assert.ok(clean(screen(a, inc)));
});

test(`forno a legna acceso insieme all'appretto: nessuna prova del dito all'accensione, solo prima di stendere`, () => {
  const a = app();
  // pizza 24 ore a 26 °C: appretto di 2 ore, come l'accensione del forno a legna
  plan(a, `contemporanea`, `state.plan='h24'; state.room=26; state.oven='legna';`); open(a);
  const pre = idx(a, `preriscaldo`), ap = lastIdx(a, `appretto`), st = idx(a, `stesura`);
  assert.ok(Math.abs(startOf(a, pre) - startOf(a, ap)) < 20 * MIN, `iniziano insieme`);
  assert.ok(!(gates(a)[pre] || {}).before, `nessun controllo all'accensione, a impasto appena uscito dal frigo`);
  assert.equal(a.run(`cook.gates[${st}].before.id`), `proof`);
  // a 20 °C l'appretto dura di più e il controllo all'accensione resta
  plan(a, `contemporanea`, `state.plan='h24'; state.room=20; state.oven='legna';`); open(a);
  assert.equal(a.run(`cook.gates[${idx(a, `preriscaldo`)}].before.id`), `proof`);
});

test(`appretto: il forno spento come cella solo quando non va acceso subito`, () => {
  const a = app();
  const body = () => a.run(`R.steps.filter(s=>s.key==='appretto').pop().body`);
  // bun con il forno a legna: il forno di casa resta spento, niente promemoria per liberarlo
  plan(a, `bun`, `state.plan='giornata'; state.room=20; state.oven='legna';`);
  assert.match(body(), /forno di casa spento/);
  assert.doesNotMatch(body(), /quando il forno va acceso/);
  // pane con il forno di casa e un appretto lungo: consiglio e promemoria
  plan(a, `pagnotta`, `state.plan='giornata'; state.room=18; state.oven='casa_teglia';`);
  const b = body(), pre = a.run(`R.steps.find(s=>s.key==='preriscaldo').start`), apS = a.run(`R.steps.filter(s=>s.key==='appretto').pop().start`);
  if (pre >= apS + 30 * MIN) assert.match(b, /prima delle <b><time data-at="\d+">\d\d:\d\d<\/time><\/b>, quando il forno va acceso/);
  // in nessun piano il promemoria chiede di togliere l'impasto dal forno prima che l'appretto cominci
  for (const style of a.run(`Object.keys(STYLES).filter(k=>STYLES[k].bread)`)) for (const oven of a.run(`Object.keys(OVENS)`)) for (const room of [16, 20, 26]) for (const pk of [`giornata`, `h24`]) {
    const R = plan(a, style, `state.plan='${pk}'; state.room=${room}; state.oven='${oven}';`);
    if (R.none || a.run(`state.oven`) !== oven) continue;
    const ap = R.steps.filter(s => s.key === `appretto`).pop(), m = ap.body.match(/prima delle <b><time data-at="\d+">(\d\d):(\d\d)<\/time><\/b>, quando il forno va acceso/);
    if (!m) continue;
    const pre = R.steps.find(s => s.key === `preriscaldo`).start;
    assert.ok(pre >= ap.start + 30 * MIN, `${style} ${oven} ${room} °C ${pk}`);
  }
});

test(`pagnotta con il frigo breve: la prova del dito si fa prima del frigo`, () => {
  const a = app();
  for (const pk of [`giornata`, `h24`]) {
    plan(a, `pagnotta`, `state.plan='${pk}'; state.oven='pentola';`); open(a);
    const fbIn = idx(a, `infrigobreve`), fb = idx(a, `frigobreve`), ap = lastIdx(a, `appretto`), st = idx(a, `incisione`), pre = idx(a, `preriscaldo`);
    assert.ok(fbIn === ap + 1 && fb === fbIn + 1, `${pk}: ${keys(a).join(` `)}`);
    assert.equal(endOf(a, fb), startOf(a, st), `${pk}: dal frigo direttamente in forno`);
    assert.ok(startOf(a, pre) >= startOf(a, fb), `${pk}: il forno si accende mentre il pane è in frigo`);
    const G = gates(a);
    assert.equal(G[fbIn].before.id, `proof`, pk);
    assert.ok(!G[st] && !(G[pre] || {}).before, `${pk}: nessun altro controllo sul pane freddo`);
    const d0 = dinner(a), t0 = startOf(a, fbIn);
    // pronto all'ora giusta
    at(a, t0);
    let rec = answer(a, fbIn, `before`, `pronto`);
    assert.equal(rec.st, `ok`); assert.match(rec.res.html, /in frigo/);
    assert.equal(dinner(a), d0);
    assert.ok(clean(screen(a, fbIn)));
    // ancora indietro: aspetta fuori, poi frigo, e gli orari slittano
    rec = answer(a, fbIn, `before`, `meta`);
    assert.equal(rec.st, `wait`); assert.match(rec.res.html, /temperatura di casa/);
    assert.ok(dinner(a) > d0, `${pk}: la cena slitta`);
    // pronto in anticipo: in frigo subito, più a lungo, stessa ora di cottura
    at(a, t0 - 40 * MIN);
    rec = answer(a, fbIn, `before`, `oltre`);
    assert.match(rec.res.html, /in frigo <b>adesso<\/b>/);
    assert.equal(startOf(a, fbIn), t0 - 40 * MIN);
    assert.equal(startOf(a, fb), t0 - 40 * MIN);
    assert.equal(endOf(a, fb), startOf(a, st));
    assert.equal(dinner(a), d0);
    assert.ok(clean(screen(a, fbIn)));
  }
});

test(`pane formato che passa la notte in frigo: controllo a fine puntata e frigo come cuscinetto`, () => {
  const a = app();
  plan(a, `pagnotta`, `state.n=1; state.oven='pentola'; state.plan='h24'; state.dinner.setHours(12,30,0,0);`);
  assert.equal(a.run(`R.pk`), `h24`);
  assert.deepEqual(Array.from(a.run(`R.pl.phases.map(p=>p[0])`)), [`impasto`, `puntata`, `formatura`, `frigobreve`]);
  open(a);
  const f = idx(a, `formatura`), fb = idx(a, `frigobreve`), G = gates(a);
  assert.equal(G[f].before.id, `rise`);
  assert.equal(G[f].before.shaped, true);
  // niente prova del dito sul pane freddo: al mattino solo forno
  assert.ok(!Object.values(G).some(g => g.before && g.before.id === `proof`));
  const d0 = dinner(a), puntata = idx(a, `puntata`);
  // a fine puntata: cresciuto di metà va bene, un quarto si aspetta, quasi raddoppiato si va avanti subito
  at(a, endOf(a, puntata));
  assert.match(screen(a, f), /cresciuto di circa metà/);
  assert.equal(answer(a, f, `before`, `meta`).st, `ok`);
  assert.equal(dinner(a), d0);
  const slow = answer(a, f, `before`, `quarto`);
  assert.equal(slow.st, `wait`);
  // l'attesa la assorbe la notte in frigo: il pane resta pronto alla stessa ora
  assert.ok(startOf(a, fb) > a.run(`cook.steps[${fb}].start`));
  assert.equal(dinner(a), d0);
  assert.ok(clean(screen(a, f)));
  assert.equal(answer(a, f, `before`, `quasi`).st, `ok`);
  assert.equal(dinner(a), d0);
  assert.ok(clean(screen(a, f)));
});

/* ---------- anticipi e ritardi avanzando nei passaggi ---------- */
test(`partire prima del previsto (24 ore): avviso chiaro, il frigo assorbe e la cena resta ferma`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='h24';`); open(a);
  const d0 = dinner(a), s0 = startOf(a, 0), fr = lastIdx(a, `frigo`);
  const frDur0 = endOf(a, fr) - startOf(a, fr);
  // 1 ora e mezza prima dell'inizio previsto
  at(a, s0 - 90 * MIN);
  const html = screen(a, 0);
  assert.match(html, /Stai partendo prima del previsto/);
  assert.match(html, /il frigo si allunga/);
  assert.match(html, /Parti adesso e adatta il piano/);
  assert.ok(clean(html));
  // prima di confermare gli orari non sono ancora cambiati
  assert.equal(startOf(a, 0), s0);
  // clic su "Parti adesso e adatta il piano"
  a.run(`document.querySelector('#ck-start-now').onclick()`);
  assert.equal(startOf(a, 0), s0 - 90 * MIN, `il primo passaggio parte adesso`);
  assert.equal(endOf(a, fr) - startOf(a, fr), frDur0 + 90 * MIN, `il frigo si allunga di 1h30`);
  assert.equal(dinner(a), d0, `la cena resta alla stessa ora`);
  assert.ok(Number.isFinite(a.run(`cook.started`)), `la preparazione risulta avviata`);
  const after = screen(a, 0);
  assert.doesNotMatch(after, /Stai partendo prima del previsto/);
  assert.match(after, /<s>\d\d:\d\d<\/s>/, `la pillola mostra l'orario originale barrato`);
  assert.match(after, /Assorbito nel frigo/, `riepilogo dell'anticipo assorbito nel frigo`);
  assert.ok(clean(after));
  assert.ok(a.run(`cook.steps.every((s,m)=>tlE(cookT(),m)>=tlS(cookT(),m)-1)`));
});

test(`partire molto prima (oltre il margine del frigo) o in giornata: la cena si anticipa`, () => {
  const a = app();
  // 24 ore, 6 ore in anticipo (oltre il +30% del frigo): il frigo arriva al massimo e il resto anticipa la cena
  plan(a, `contemporanea`, `state.plan='h24';`); open(a);
  const d0 = dinner(a), s0 = startOf(a, 0), fr = lastIdx(a, `frigo`);
  const cap = a.run(`extendCap(cook.steps[${fr}])`);
  at(a, s0 - 6 * H);
  assert.match(screen(a, 0), /il frigo assorbe/);
  a.run(`startStepNow(0)`);
  assert.equal(startOf(a, 0), s0 - 6 * H);
  assert.ok(Math.abs((d0 - dinner(a)) - (6 * H - cap)) < 1000, `la cena si anticipa della parte non assorbita`);

  // in giornata (senza frigo): cliccando "Fatto, avanti" in anticipo chiede conferma e poi adatta tutto
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const dg0 = dinner(a), sg0 = startOf(a, 0), eg0 = endOf(a, 0);
  at(a, sg0 - H);
  screen(a, 0);
  a.run(`document.querySelector('#ck-next').onclick()`);
  // senza conferma non avanza e non sposta gli orari
  assert.equal(a.run(`cook.i`), 0);
  assert.equal(dinner(a), dg0);
  assert.match(a.element(`#modal`).innerHTML, /Stai partendo prima del previsto/);
  assert.match(a.element(`#modal`).innerHTML, /tutti i passaggi si anticipano/);
  // confermando avanza e anticipa il piano
  a.run(`document.querySelector('#ck-early-ok').onclick()`);
  assert.equal(a.run(`cook.i`), 1);
  assert.equal(startOf(a, 1), sg0 - H, `il passaggio successivo parte adesso`);
  assert.equal(dinner(a), dg0 - (eg0 - (sg0 - H)), `la cena si anticipa della stessa durata`);
  assert.ok(a.run(`cook.steps.every((s,m)=>tlE(cookT(),m)>=tlS(cookT(),m)-1)`));
});

test(`avanzare nei passaggi in anticipo o in ritardo adatta gli orari senza toccare il condimento`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const d0 = dinner(a);
  // 1) passaggio manuale iniziato in orario ma finito 7 min prima: adatta senza modale
  at(a, startOf(a, 0));
  a.run(`cook.arr[0]=Date.now();`);
  at(a, endOf(a, 0) - 7 * MIN);
  screen(a, 0);
  a.run(`document.querySelector('#ck-next').onclick()`);
  assert.equal(a.run(`cook.i`), 1, `nessun modale se iniziato in orario e finito un po' prima`);
  assert.equal(startOf(a, 1), endOf(a, 0), `il passaggio successivo parte subito`);
  assert.equal(dinner(a), d0 - 7 * MIN);

  // 2) passaggio manuale iniziato 30 min tardi ma finito in 5 min (invece di 30): ritardo reale al commit
  const s1 = startOf(a, 1), e1 = endOf(a, 1);
  at(a, s1 + 30 * MIN);
  a.run(`cook.arr[1]=Date.now();`);
  at(a, e1 + 20 * MIN);
  a.run(`cookNext()`);
  assert.equal(a.run(`cook.i`), 2);
  assert.equal(startOf(a, 2), e1 + 20 * MIN, `il ritardo passato al passaggio dopo è quello reale (+20 min, non +30)`);

  // 3) attesa (frigo) finita 1 ora prima o 30 min dopo: adatta fuorifrigo e cena
  plan(a, `contemporanea`, `state.plan='h24';`); open(a);
  const fr = lastIdx(a, `frigo`), fu = fr + 1, df0 = dinner(a), frEnd0 = endOf(a, fr);
  at(a, frEnd0 - H);
  screen(a, fr);
  a.run(`document.querySelector('#ck-next').onclick()`);
  assert.equal(a.run(`cook.i`), fr, `su un'attesa in anticipo chiede conferma`);
  a.run(`document.querySelector('#ck-early-ok').onclick()`);
  assert.equal(a.run(`cook.i`), fu);
  assert.equal(endOf(a, fr), frEnd0 - H, `la fine del frigo si aggiorna`);
  assert.equal(startOf(a, fu), frEnd0 - H, `fuori dal frigo parte adesso`);
  assert.equal(dinner(a), df0 - H, `la cena si anticipa di un'ora`);

  // 4) appretto -> condimento e condimento finito prima non spostano il forno né la cena
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const ap = lastIdx(a, `appretto`), co = idx(a, `condimento`), pre = idx(a, `preriscaldo`), dc0 = dinner(a), pre0 = startOf(a, pre);
  assert.equal(co, ap + 1);
  at(a, startOf(a, ap) + 15 * MIN);
  screen(a, ap);
  a.run(`document.querySelector('#ck-next').onclick()`);
  assert.equal(a.run(`cook.i`), co, `passare da appretto a condimento non chiede conferma né sposta gli orari`);
  assert.equal(startOf(a, pre), pre0);
  assert.equal(dinner(a), dc0);
  screen(a, co);
  a.run(`document.querySelector('#ck-next').onclick()`);
  assert.equal(a.run(`cook.i`), pre);
  assert.equal(startOf(a, pre), pre0, `finire il condimento prima non anticipa il forno`);
  assert.equal(dinner(a), dc0);
});

test(`impasto con controllo finale fatto in anticipo: adatta una volta sola prima della domanda`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata'; state.over={hyd:62};`); open(a);
  const imp = idx(a, `impasto`), pun = idx(a, `puntata`), d0 = dinner(a), impEnd = endOf(a, imp);
  at(a, startOf(a, imp) - 45 * MIN);
  screen(a, imp);
  a.run(`document.querySelector('#ck-next').onclick()`);
  assert.match(a.element(`#modal`).innerHTML, /Stai partendo prima del previsto/);
  a.run(`document.querySelector('#ck-early-ok').onclick()`);
  // ora siamo sul controllo after dell'impasto, con la puntata già spostata ad adesso
  const punStart = startOf(a, pun), d1 = dinner(a);
  assert.equal(punStart, a.run(`__t`));
  assert.ok(d1 < d0);
  // rispondiamo "velo" e andiamo avanti: non deve anticipare una seconda volta
  answer(a, imp, `after`, `velo`);
  screen(a, imp);
  a.run(`document.querySelector('#ck-next').onclick()`);
  assert.equal(a.run(`cook.i`), pun);
  assert.equal(startOf(a, pun), punStart, `nessun doppio anticipo dopo il controllo`);
  assert.equal(dinner(a), d1);
});

/* ---------- regressioni: audit controlli impasto e timeline ---------- */
test(`preriscaldo: ogni combinazione stile/piano/forno ha almeno una risposta "ok" alla prova del dito`, () => {
  const a = app();
  for (const style of a.run(`Object.keys(STYLES)`)) for (const pk of [`giornata`, `h24`]) for (const oven of a.run(`Object.keys(OVENS)`)) {
    const R = plan(a, style, `state.flour='forte'; state.plan='${pk}'; state.oven='${oven}';`);
    if (R.none || a.run(`state.oven`) !== oven) continue;
    open(a);
    const pre = idx(a, `preriscaldo`), g = gates(a)[pre] && gates(a)[pre].before;
    if (!g || g.id !== `proof`) continue;
    const preT = startOf(a, pre), el = (preT - startOf(a, g.a)) / H, rem = (startOf(a, g.s) - preT) / H;
    const vs = [`fermo`, `meta`, `pronto`, `oltre`].map(opt => a.run(`proofVerdict(PROOF_P['${opt}'],${el},${rem},${!!g.fromFridge}).v`));
    assert.ok(vs.includes(`ok`), `${style}/${pk}/${oven} (el=${el.toFixed(2)}, rem=${rem.toFixed(2)}): ${vs.join(`,`)}`);
  }
});

test(`dopo un'attesa, rispondere ok conserva lo slittamento reale e non riporta il passaggio nel passato`, () => {
  const a = app();
  // 1) proof: attesa di 1h30 su fermo, poi meta -> ok: preriscaldo resta a "adesso" e cena spostata di 1h30
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const pre = idx(a, `preriscaldo`), d0 = dinner(a), pre0 = startOf(a, pre);
  at(a, pre0);
  let rec = answer(a, pre, `before`, `fermo`);
  assert.equal(rec.st, `wait`);
  const until = rec.until;
  at(a, until);
  rec = answer(a, pre, `before`, `meta`);
  assert.equal(rec.st, `ok`);
  assert.equal(startOf(a, pre), until, `preriscaldo agganciato ad adesso, non tornato a pre0`);
  assert.equal(dinner(a) - d0, until - pre0, `cena spostata del ritardo reale dell'attesa`);
  assert.ok(rec.res.changes.dinner && rec.res.changes.dinner[1] === dinner(a));

  // 2) rise: attesa 1h su uguale, poi quarto -> ok: staglio a +1h e cena a +1h + allungamento appretto
  open(a);
  const st = idx(a, `staglio`), d1 = dinner(a), st0 = startOf(a, st);
  at(a, st0);
  rec = answer(a, st, `before`, `uguale`);
  const u2 = rec.until;
  at(a, u2);
  rec = answer(a, st, `before`, `quarto`);
  assert.equal(rec.st, `ok`);
  assert.equal(startOf(a, st), u2);
  assert.ok(dinner(a) - d1 > u2 - st0, `cena include sia l'ora attesa sia l'appretto più lungo`);
});

test(`puntata controllata in anticipo ("Controlla adesso"): non fa formare un pane ancora indietro`, () => {
  const a = app();
  plan(a, `pagnotta`, `state.plan='giornata'; state.oven='pentola';`); open(a);
  const pun = idx(a, `puntata`), fmt = idx(a, `formatura`), d0 = dinner(a);
  at(a, startOf(a, pun) + H);
  const rec = answer(a, fmt, `before`, `quarto`);
  assert.equal(rec.st, `wait`, `non deve procedere a formare 2 ore prima`);
  assert.equal(dinner(a), d0, `controllo anticipato non deve spostare la cena`);
});

test(`tlResize e pieghe: nessun passaggio invertito col frigo e le pieghe in ritardo non spostano la cena`, () => {
  const a = app();
  for (const [room, oven] of [[24, `legna`], [24, `casa_acciaio`], [20, `legna`]]) {
    plan(a, `contemporanea`, `state.plan='h24'; state.room=${room}; state.oven='${oven}';`); open(a);
    const fu = lastIdx(a, `frigo`) + 1, ap = lastIdx(a, `appretto`);
    at(a, startOf(a, fu));
    answer(a, fu, `before`, `ceduto`);
    const starts = a.run(`cook.steps.map((s,m)=>tlS(cookT(),m))`);
    for (let m = 1; m < starts.length; m++) assert.ok(starts[m] >= starts[m - 1] - 1, `${room}C ${oven}: inversione al passo ${m}`);
    assert.ok(endOf(a, ap) - startOf(a, ap) >= 1.5 * H - 1, `appretto post-frigo almeno 1,5 h`);
  }
  // pieghe finite 20 min tardi ma 85 min prima dello staglio: staglio e cena restano fermi
  plan(a, `contemporanea`, `state.plan='giornata'; state.over={hyd:70};`); open(a);
  const p3 = idx(a, `pieghe3`), d0 = dinner(a), p3e = endOf(a, p3);
  at(a, p3e + 20 * MIN);
  a.run(`cook.i=${p3}; cook.arr[${p3}]=${p3e + 15 * MIN}; cookNext();`);
  assert.equal(dinner(a), d0, `ritardo nelle pieghe dentro la puntata non sposta la cena`);
});

test(`proof: nota frigo anche su riscaldamento, niente seconda prova su impasto freddo e mai stesura prima del forno caldo`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.plan='giornata';`); open(a);
  const pre = idx(a, `preriscaldo`), ris = idx(a, `riscaldamento`), st = idx(a, `stesura`);
  at(a, startOf(a, pre));
  const rec = answer(a, pre, `before`, `pronto`);
  assert.equal(rec.res.chilled, true);
  assert.match(a.run(`ckAdjHtml(${ris})`), /togli i panetti dal frigo/, `nota visibile durante il riscaldamento`);
  assert.match(a.run(`ckAdjHtml(${st})`), /togli i panetti dal frigo/);
  assert.equal(a.run(`ckPending(${st})`), null, `niente prova del dito su panetti appena tolti dal frigo`);

  // stesura controllata 20 min prima mentre il forno si scalda: non anticipa stesura prima della fine di riscaldamento
  open(a);
  const st0 = startOf(a, st);
  at(a, st0 - 20 * MIN);
  answer(a, st, `before`, `oltre`);
  assert.ok(startOf(a, st) >= endOf(a, ris) - 1, `stesura non parte prima che il forno sia caldo`);
});

test(`frigo: massa unica usa singolare, sopprime banner anticipo in conflitto e offre alternativa per anticipare`, () => {
  const a = app();
  plan(a, `bun`, `state.plan='h24';`); open(a);
  const fu = lastIdx(a, `frigo`) + 1, d0 = dinner(a), t0 = startOf(a, fu);
  a.run(`for(let m=0;m<${fu};m++) cook.done[m]=1;`);
  at(a, t0);
  assert.match(a.run(`CHECKS.frigo.title(ckCtx(${fu},'before'))`), /l'impasto/);
  const rec = answer(a, fu, `before`, `ceduto`);
  assert.equal(rec.res.holdFridge, true);
  assert.ok(rec.res.alt, `offre alternativa per anticipare`);
  const html = screen(a, fu);
  assert.doesNotMatch(html, /Sei in anticipo rispetto al piano/, `nessun banner in conflitto con "Lascialo in frigo"`);
  a.run(`ckAnswer(${fu},'before','ceduto',{alt:true},true)`);
  assert.ok(dinner(a) < d0, `alternativa anticipa i panini`);
});

test(`impasto caldo, redo su appiccica con pieghe, bun latte, pref oltre e pagnotta chill gaveUp`, () => {
  const a = app();
  // 1) impasto a 28 C + strappa con impastatrice: si ferma e va in frigo, non consiglia di impastare ancora
  plan(a, `contemporanea`, `state.plan='giornata'; state.over={hyd:62}; state.mixer=true;`); open(a);
  let imp = idx(a, `impasto`);
  at(a, endOf(a, imp));
  let rec = answer(a, imp, `after`, `strappa`, `{t:28}`);
  assert.equal(rec.st, `ok`);
  assert.match(rec.res.head, /troppo caldo/);
  assert.match(rec.res.html, /in frigo/);
  assert.doesNotMatch(rec.res.html, /Impasta ancora/);

  // 2) teglia con pieghe: cambiare risposta e ricliccare appiccica non consiglia mai farina
  plan(a, `teglia`, `state.plan='h24';`); open(a);
  imp = idx(a, `impasto`); at(a, endOf(a, imp));
  assert.match(answer(a, imp, `after`, `appiccica`).res.head, /normale/);
  assert.match(answer(a, imp, `after`, `appiccica`).res.head, /normale/);

  // 3) bun al latte con temperatura alta: cita il latte, non l'acqua
  plan(a, `bun`, `state.plan='giornata';`); open(a);
  imp = idx(a, `impasto`); at(a, endOf(a, imp));
  assert.match(answer(a, imp, `after`, `velo`, `{t:28}`).res.html, /usa il latte a circa/);

  // 4) biga oltre controllata 40 min prima: anticipa pesata e lascia nota su impasto
  plan(a, `contemporanea`, `state.flour='forte'; applyChange({k:'method',v:'biga'});`); a.run(`R=compute()`); open(a);
  const pes = idx(a, `pesata`), impB = idx(a, `impasto`), pes0 = startOf(a, pes);
  at(a, pes0 - 40 * MIN);
  answer(a, pes, `before`, `oltre`);
  assert.equal(startOf(a, pes), pes0 - 40 * MIN);
  assert.match(a.run(`ckAdjHtml(${impB})`), /acqua del rimpasto/);

  // 5) pagnotta con frigo breve: 3 attese + fermo non dice "infornare lo stesso"
  plan(a, `pagnotta`, `state.plan='giornata'; state.oven='pentola';`); open(a);
  const fb = idx(a, `infrigobreve`); at(a, startOf(a, fb));
  for (let k = 0; k < 3; k++) answer(a, fb, `before`, `fermo`);
  const g4 = answer(a, fb, `before`, `fermo`);
  assert.doesNotMatch(g4.res.html, /oppure infornare lo stesso/);
  assert.match(g4.res.html, /metterlo comunque in frigo/);
});

test(`modalità cucina: pieghe e riposi separati, timer automatici nelle attese e timeline sempre visibile`, () => {
  const a = app();
  // sia pizza (contemporanea) sia pane (pagnotta) separano ogni serie di pieghe dal relativo riposo
  for (const [style, pk] of [[`contemporanea`, `h24`], [`pagnotta`, `h24`]]) {
    plan(a, style, `state.plan='${pk}';`); open(a);
    const k = keys(a);
    const pun = k.indexOf(`puntata`), p1 = k.indexOf(`pieghe1`), r1 = k.indexOf(`riposo1`), p2 = k.indexOf(`pieghe2`), r2 = k.indexOf(`riposo2`), p3 = k.indexOf(`pieghe3`), r3 = k.indexOf(`riposo3`);
    assert.ok(pun >= 0 && p1 === pun + 1 && r1 === p1 + 1 && p2 === r1 + 1 && r2 === p2 + 1 && p3 === r2 + 1 && r3 === p3 + 1, `${style}: sequenza pieghe/riposi`);
    // le pieghe sono azioni pure (niente timer di riposo attaccato alla piega), i riposi sono attese pure
    for (const f of [p1, p2, p3]) {
      assert.equal(a.run(`cook.steps[${f}].hands`), true, `${style} fold hands`);
      assert.equal(a.run(`cook.steps[${f}].timer`), undefined, `${style} fold no rest timer`);
    }
    for (const r of [pun, r1, r2, r3]) assert.equal(a.run(`cook.steps[${r}].hands`), false, `${style} rest !hands`);

    // 1) su un'attesa (riposo1): hero blu di attesa, timer automatico con fine e countdown, timeline completa inline
    at(a, startOf(a, r1));
    const waitHtml = screen(a, r1);
    assert.match(waitHtml, /class="ck-hero wait"/);
    assert.match(waitHtml, /id="ck-auto-wait"/);
    assert.match(waitHtml, /Fine attesa alle/);
    assert.match(waitHtml, /id="ck-tl-inline"/);
    assert.match(waitHtml, /Timeline completa/);
    assert.match(a.element(`#ck-wclock`).textContent, /^\d+:\d\d$/, `${style}: countdown popolato subito`);
    assert.match(a.element(`#ck-hero-clock`).textContent, /^\d+:\d\d$/, `${style}: hero countdown popolato subito`);

    // 2) su un'azione (pieghe1): hero azione, anteprima del riposo successivo, timeline inline
    at(a, startOf(a, p1));
    const actHtml = screen(a, p1);
    assert.match(actHtml, /class="ck-hero act"/);
    assert.match(actHtml, /Adesso: azione da fare/);
    assert.match(actHtml, /id="ck-tl-inline"/);

    // 3) sul riscaldamento forno (!hands && timer): il timer parte subito in automatico
    const ris = k.indexOf(`riscaldamento`);
    at(a, startOf(a, ris));
    screen(a, ris);
    assert.equal(a.run(`cook.timer && cook.timer.i`), ris, `${style}: timer riscaldamento avviato subito`);

    // 4) su un controllo in anticipo (view === 'later'): mostra hero attesa, countdown automatico e timeline inline
    const pre = k.indexOf(`preriscaldo`);
    if (gates(a)[pre] && gates(a)[pre].before) {
      at(a, startOf(a, pre) - 40 * MIN);
      const laterHtml = screen(a, pre);
      assert.match(laterHtml, /class="ck-hero wait"/);
      assert.match(laterHtml, /id="ck-auto-wait"/);
      assert.match(laterHtml, /id="ck-tl-inline"/);
    }
  }
});
