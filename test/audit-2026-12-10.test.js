// Test di regressione delle correzioni dell'audit del 10 dicembre 2026.
// Si eseguono con:  node --test test/audit-2026-12-10.test.js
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
    setInterval() {}, clearInterval() {}, setTimeout() {}, console, URLSearchParams
  });
  vm.runInContext(scripts[0] + scripts[1].split(`/* ---------- avvio ---------- */`)[0], ctx);
  const run = code => vm.runInContext(code, ctx);
  run(`const __realNow=Date.now; var __t=null; Date.now=()=>__t==null?__realNow():__t;`);
  return { run, element, data };
}

const BASE = new Date(`2026-12-10T10:00:00+01:00`).getTime();

function setup(a, style, extra = ``) {
  a.run(`__t=${BASE}; state.style='contemporanea'; state.flour='media'; state.flourMix=null; state.flourProd=null; state.flourProt=null; state.flourT=null;
    state.oven='casa_acciaio'; state.ovenModel=null; state.over={}; state.notes={}; state.plan=null; state.prepMode='plan'; state.method='diretto';
    state.mixer=false; state.n=4; state.tw=30; state.th=40; state.tn=1; state.bakeTogether=null; state.nightOk=false; state.warm=false; state.yeast='fresco';
    state.room=20; state.fridge=4; state.startedYeast=null; state.startedPhase='impasto'; state.link=null; ui.reviewed=false; ui.readyOrig=null;
    requestChange({k:'style',v:'${style}'});
    state.dinner=new Date('2026-12-13T20:00:00+01:00'); ${extra}; R=compute();`);
}

test(`motore autonomo: <script id="engine"> esegue pane e bun senza dipendere dal secondo script`, () => {
  const ctx = vm.createContext({ console, Math, Date, Number, String, Array, Object, Set, Map, JSON, RegExp, Infinity, NaN, isFinite, Intl });
  vm.runInContext(scripts[0] + `;globalThis.E={state,params,buildPlan,ingredients};`, ctx);
  ctx.E.state.style = `pagnotta`; ctx.E.state.flour = `media`; ctx.E.state.oven = `pentola`; ctx.E.state.n = 1;
  ctx.E.state.dinner = new Date(`2026-12-13T19:00:00+01:00`);
  const pl = ctx.E.buildPlan(`h24`, ctx.E.params(ctx.E.state), ctx.E.state, BASE);
  assert.ok(pl.ok);
  assert.match(pl.bk.how, /<ol>/);
});

test(`remixWaterT: poolish 50% a 20 °C con impastatrice non chiede ghiaccio, a 26 °C sì`, () => {
  const a = app();
  setup(a, `contemporanea`, `state.flour='forte'; state.method='poolish'; state.prefPct=50; state.prefTemp=21; state.prefHours=14; state.room=20; state.mixer=true;`);
  assert.ok(a.run(`R.I.remixT.raw > 14 && R.I.remixT.raw < 24`), `acqua poolish 20 °C: ${a.run(`R.I.remixT.raw`)}`);
  assert.ok(!a.run(`R.I.ice`), `niente ghiaccio a 20 °C`);
  setup(a, `contemporanea`, `state.flour='forte'; state.method='poolish'; state.prefPct=50; state.prefTemp=24; state.prefHours=12; state.room=26; state.mixer=true;`);
  assert.ok(a.run(`R.I.remixT.raw < 4 && R.I.ice >= 5`), `ghiaccio solo col caldo vero`);
});

test(`passaggi lunghi divisi (azione + attesa): nessun ritardo fantasma su frigo, preriscaldo e condimento`, () => {
  const a = app();
  // Pagnotta 24 h: infrigo (azione) + frigo (attesa); completare frigo alla sua fine non sposta la cena
  setup(a, `pagnotta`, `state.oven='pentola'; state.plan='h24';`);
  a.run(`localStorage.removeItem(COOK_KEY); openCook();`);
  const resFrigo = a.run(`(() => {
    const iIn = cook.steps.findIndex(s => s.key === 'infrigo');
    const iWait = cook.steps.findIndex(s => s.key === 'frigo');
    const d0 = tlDinner(cookT());
    cook.i = iIn; __t = cook.steps[iIn].start; cook.arr[iIn] = __t; commitStep();
    cook.i = iWait; __t = cook.steps[iWait].end; cook.arr[iWait] = cook.steps[iWait].start; commitStep();
    return { handsIn: cook.steps[iIn].hands, handsWait: cook.steps[iWait].hands, shiftMs: tlDinner(cookT()) - d0 };
  })()`);
  assert.equal(resFrigo.handsIn, true);
  assert.equal(resFrigo.handsWait, false);
  assert.equal(resFrigo.shiftMs, 0);

  // Pizza pietra: preriscaldo (azione) + riscaldamento (attesa); completare riscaldamento a fine ora non sposta la cena
  setup(a, `contemporanea`, `state.oven='casa_pietra'; state.plan='h24';`);
  a.run(`localStorage.removeItem(COOK_KEY); openCook();`);
  const resPre = a.run(`(() => {
    const iPre = cook.steps.findIndex(s => s.key === 'preriscaldo');
    const iHeat = cook.steps.findIndex(s => s.key === 'riscaldamento');
    const d0 = tlDinner(cookT());
    cook.i = iPre; __t = cook.steps[iPre].start; cook.arr[iPre] = __t; commitStep();
    cook.i = iHeat; __t = cook.steps[iHeat].end; cook.arr[iHeat] = cook.steps[iHeat].start; commitStep();
    return { handsPre: cook.steps[iPre].hands, handsHeat: cook.steps[iHeat].hands, timer: cook.steps[iHeat].timer, shiftMs: tlDinner(cookT()) - d0 };
  })()`);
  assert.equal(resPre.handsPre, true);
  assert.equal(resPre.handsHeat, false);
  assert.equal(resPre.timer, 60);
  assert.equal(resPre.shiftMs, 0);

  // Condimento finito 30 min tardi ma molto prima del preriscaldo: zero ritardo sulla cena
  a.run(`localStorage.removeItem(COOK_KEY); openCook();`);
  const shiftCond = a.run(`(() => {
    const ci = cook.steps.findIndex(s => s.key === 'condimento');
    const d0 = tlDinner(cookT());
    cook.i = ci; __t = cook.steps[ci].end + 30*MIN; cook.arr[ci] = cook.steps[ci].start + 30*MIN; commitStep();
    return tlDinner(cookT()) - d0;
  })()`);
  assert.equal(shiftCond, 0);
});

test(`heqForYp non collassa a 12 minuti sopra il 3% di lievito`, () => {
  const a = app();
  const h295 = a.run(`heqForYp(2.95)`);
  const h300 = a.run(`heqForYp(3.00)`);
  const h350 = a.run(`heqForYp(3.50)`);
  assert.ok(h300 > 2.0 && h300 < h295, `heq(3.00%)=${h300} continuo rispetto a heq(2.95%)=${h295}`);
  assert.ok(h350 > 1.8 && h350 < h300, `heq(3.50%)=${h350}`);
});

test(`buildBreadPlan startedYeast usa massa unica in frigo (teglia=true): dose esatta non sposta i tempi`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.oven='pentola'; state.room=20; state.plan='h24'; state.dinner=new Date('2026-12-11T19:00:00+01:00');`);
  const base = a.run(`({ mixStart: R.pl.mixStart, fridgeH: R.pl.fridgeH, A: R.pl.A, yeast: R.I.yeast })`);
  a.run(`state.prepMode='started'; state.prepFrom=${base.mixStart}; state.startedYeast=${base.yeast}; __t=${base.mixStart + MIN}; R=compute();`);
  assert.equal(a.run(`R.pl.fridgeH`), base.fridgeH);
  assert.equal(a.run(`R.pl.A`), base.A);
});

test(`earliestReady segnala i passaggi notturni e soonHtml mostra l'avviso`, () => {
  const a = app();
  const start = new Date(`2026-12-10T16:00:00+01:00`).getTime();
  setup(a, `filoni`, `state.oven='casa_teglia'; state.prepMode='from'; state.prepFrom=${start}; __t=${start};`);
  const opt24 = a.run(`readyOptions(state, ${start}, ${start}).find(o=>o.pk==='h24')`);
  assert.ok(opt24 && opt24.night != null, `passaggio notturno rilevato su filoni 24 h`);
  const htmlSoon = a.run(`soonHtml()`);
  assert.match(htmlSoon, /Include passaggi di notte/);
  // con nightOk=true l'avviso scompare
  a.run(`state.nightOk=true;`);
  assert.doesNotMatch(a.run(`soonHtml()`), /Include passaggi di notte/);
});

test(`tlResize + doughTempDelta: accorciare la puntata non mette lo staglio prima dell'ultima piega`, () => {
  const a = app();
  const out = a.run(`(() => {
    const T = {
      steps: [
        { key: 'impasto', start: 0, end: 15*MIN },
        { key: 'puntata', start: 15*MIN, end: 105*MIN },
        { key: 'pieghe1', start: 35*MIN, end: 40*MIN },
        { key: 'pieghe2', start: 55*MIN, end: 60*MIN },
        { key: 'pieghe3', start: 75*MIN, end: 80*MIN },
        { key: 'staglio', start: 105*MIN, end: 120*MIN },
        { key: 'frigo',   start: 120*MIN, end: 120*MIN + 16*H },
        { key: 'appretto',start: 120*MIN + 16*H, end: 120*MIN + 20*H },
      ],
      os: Array(8).fill(0), oe: Array(8).fill(0)
    };
    tlResize(T, 1, doughTempDelta(30, 22, 1.5) * H, 0, 15*MIN);
    return { foldEnd: tlE(T, 4), punEnd: tlE(T, 1), staglioStart: tlS(T, 5) };
  })()`);
  assert.ok(out.punEnd >= out.foldEnd + 10 * MIN - 1, `puntata non finisce prima delle pieghe`);
  assert.ok(out.staglioStart >= out.foldEnd + 10 * MIN - 1, `staglio non inizia prima delle pieghe`);
});

test(`avoidNight, firstNight, giornata e prefermentNightActions coerenti con la notte`, () => {
  const a = app();
  // teglia 24 h per le 22:00: avoidNight evita davvero anche le 23:00 esatte
  setup(a, `teglia`, `state.flour='forte'; state.oven='casa_teglia'; state.plan='h24'; state.dinner=new Date('2026-12-13T22:00:00+01:00');`);
  assert.ok(!a.run(`R.W.some(w=>/cadono di notte/.test(w.t))`), `nessun passaggio alle 23:00 dopo avoidNight`);

  // firstNight controlla anche il bordo finale b
  const a1950 = new Date(`2026-12-10T19:50:00+01:00`).getTime();
  const b2300 = new Date(`2026-12-10T23:00:00+01:00`).getTime();
  assert.equal(a.run(`firstNight(${a1950}, ${b2300})`), b2300);

  // cena alle 23:30 in giornata: niente messaggio assurdo "dalle 7:30"
  setup(a, `contemporanea`, `state.dinner=new Date('2026-12-10T23:30:00+01:00');`);
  assert.doesNotMatch(a.run(`R.plans.giornata.reason || ''`), /dalle 7:30/);

  // prefermentNightActions rispetta state.nightOk=true
  setup(a, `contemporanea`, `state.flour='forte'; state.method='biga'; state.prefPct=50; state.prefTemp=18; state.prefHours=18; state.nightOk=true; state.dinner=new Date('2026-12-13T01:00:00+01:00');`);
  assert.equal(a.run(`prefermentNightActions(R.pl, R.P)`), 0);
});

test(`over.yk < 1 riduce il lievito anche quando il calcolo base raggiunge il tetto`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.oven='pentola'; state.room=18; state.prepMode='now'; state.dinner=new Date('2026-12-10T16:45:00+01:00'); state.plan='giornata';`);
  const yp1 = a.run(`R.pl.yp`);
  assert.equal(yp1, 3);
  a.run(`state.over={yk:0.75}; R=compute();`);
  assert.equal(a.run(`R.pl.yp`), 2.25);
});

test(`lievito secco a freddo con yeastSol, readyList, prodVerdict, explain, Petra clear e faultCtx su mid`, () => {
  const a = app();
  // 1. Lievito secco + acqua < 15 °C + yeastSol: indica acqua tiepida per la soluzione
  setup(a, `contemporanea`, `state.room=26; state.mixer=true; state.yeast='secco'; state.plan='h24';`);
  assert.match(a.run(`R.steps.find(s=>s.key==='impasto').body`), /tiepida \(20–25 °C/);

  // 2. readyList usa pl.bk.oven: ciabatta con state.oven='pentola' propone vapore, non pentola
  setup(a, `ciabatta`, `state.flour='forte'; state.oven='pentola'; state.n=2; state.plan='h24';`);
  const tools = a.run(`readyList(R).tools.map(t=>t.id)`);
  assert.ok(!tools.includes(`pentola`) && tools.includes(`vapore`), `tools: ${tools}`);

  // 3. readyList bun latte > 2L
  setup(a, `bun`, `state.n=40; state.plan='giornata';`);
  assert.match(a.run(`readyList(R).buy.find(x=>x.id==='latte').note`), /prendine due/);

  // 4. explain deselezionando ovenModel usa il ramo giusto
  setup(a, `contemporanea`, `state.oven='portatile'; state.ovenModel='ooni-koda-12';`);
  const exp = a.run(`(() => { const k=cfgNow(); return explain({k:'ovenModel',v:''}, params(k), params({...k,...choicePatch({k:'ovenModel',v:''},k)}), k).t.join(' '); })()`);
  assert.match(exp, /tornano quelli generali/);

  // 5. Petra 0102 HP deselezionata nella pizza non lascia flour='tipo1'
  setup(a, `contemporanea`);
  a.run(`applyChange({k:'flourProd',v:'petra-0102hp'}); applyChange({k:'flourProd',v:''});`);
  assert.ok(a.run(`FLOURS[state.flour].cats.includes('pizza')`));

  // 6. prodVerdict controlla metodo (biga lunga) e ore del piano (72 h)
  setup(a, `contemporanea`, `state.method='biga'; state.prefKind='lunga';`);
  assert.equal(a.run(`prodVerdict(prodFlour(prodById('caputo-pizzeria'),'pizza'), STYLES.contemporanea, state)[0]`), `warn`);
  setup(a, `classica`, `state.plan='h72';`);
  assert.equal(a.run(`prodVerdict(prodFlour(prodById('caputo-classica'),'pizza'), STYLES.classica, state)[0]`), `warn`);

  // 7. faultCtx su mid non propone over.yk
  const now16 = new Date(`2026-12-10T16:00:00+01:00`).getTime();
  setup(a, `contemporanea`, `__t=${now16}; state.prepMode='started'; state.startedPhase='appretto'; state.prepFrom=${now16 - 2 * H}; state.startedRise='pronto'; state.dinner=new Date(${now16 + 2 * H});`);
  assert.equal(a.run(`R.pk`), `mid`);
  assert.equal(a.run(`faultCtx().direct`), false);
});
