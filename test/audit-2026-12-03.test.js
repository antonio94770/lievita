// Test di regressione delle correzioni dell'audit del 3 dicembre 2026.
// Si eseguono con:  node --test test/audit-2026-12-03.test.js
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

const day = new Date(Date.now() + 3 * 24 * H); day.setHours(15, 0, 0, 0);
const NOW = day.getTime();

function setup(a, style, extra = ``) {
  a.run(`__t=${NOW}; state.style='contemporanea'; state.flour='media'; state.flourMix=null; state.flourProd=null; state.flourProt=null; state.flourT=null;
    state.oven='casa_acciaio'; state.ovenModel=null; state.over={}; state.notes={}; state.plan=null; state.prepMode='plan'; state.method='diretto';
    state.mixer=false; state.n=4; state.tw=30; state.th=40; state.tn=1; state.nightOk=false; state.warm=false; state.yeast='fresco';
    state.room=20; state.fridge=4; state.link=null; ui.reviewed=false; ui.readyOrig=null;
    requestChange({k:'style',v:'${style}'});
    state.dinner=new Date(${NOW}+3*24*${H}); state.dinner.setHours(20,0,0,0); ${extra}; R=compute();`);
}

test(`dopo la cottura: consigli coerenti con forno di casa, forni elettrici, romana, teglia e pani senza vapore o incisione`, () => {
  const a = app();
  // Forno di casa con canotto (hyd>=70): mai 430 °C / 60-90 secondi
  setup(a, `canotto`, `state.oven='casa_acciaio'; state.flour='forte';`);
  const homeGommosa = a.run(`diagnose(['gommosa'], faultCtx()).map(x=>x.t+' '+x.p+' '+(x.ch&&x.ch.txt||'')).join(' ')`);
  assert.doesNotMatch(homeGommosa, /430 °C|60–90 secondi/);

  // Forni elettrici (fornetto e high-temp electric come Effeuno / Ooni Volt / Necchi Genio): mai "fiamma"
  for (const extra of [`state.oven='fornetto';`, `state.oven='elettrico';`, `state.oven='elettrico'; state.ovenModel='effeuno-p134h';`, `state.oven='elettrico'; state.ovenModel='ooni-volt-2';`, `state.oven='elettrico'; state.ovenModel='necchi-genio';`]) {
    setup(a, `classica`, extra);
    const txt = a.run(`diagnose(['bruciata','cruda'], faultCtx()).map(x=>x.t+' '+x.p+' '+(x.ch&&x.ch.txt||'')).join(' ')`);
    assert.doesNotMatch(txt, /fiamma/i, extra);
  }

  // Teglia: mai pala o cornicione
  setup(a, `teglia`, `state.oven='casa_teglia'; state.flour='forte';`);
  const tegliaTxt = a.run(`diagnose(['basso','strappa','appiccica','pallida'], faultCtx()).map(x=>x.t+' '+x.p+' '+(x.ch&&x.ch.txt||'')).join(' ')`);
  assert.doesNotMatch(tegliaTxt, /\bpala\b|cornicione/i);

  // Romana: mai 60-90s, 430 °C o stesura a mano piatta
  setup(a, `romana`, `state.oven='portatile';`);
  const romTxt = a.run(`diagnose(['basso','strappa','secca','pallida'], faultCtx()).map(x=>x.t+' '+x.p+' '+(x.ch&&x.ch.txt||'')).join(' ')`);
  assert.doesNotMatch(romTxt, /60–90 secondi|430 °C|mano piatta/i);

  // Pan bauletto (senza vapore, morbido): mai teglia d'acqua né incisione
  setup(a, `cassetta`, `state.oven='casa_teglia';`);
  const casTxt = a.run(`diagnose(['pallido','crepato','piatto'], faultCtx()).map(x=>x.t+' '+x.p+' '+(x.ch&&x.ch.txt||'')).join(' ')`);
  assert.doesNotMatch(casTxt, /teglia d'acqua|incidi|trascina il pane/i);

  // Ciabatta, mafalda, pugliese: mai "incidi"
  for (const sk of [`ciabatta`, `siciliano`, `pugliese`]) {
    setup(a, sk, `state.oven='casa_teglia';`);
    const t = a.run(`diagnose(['crepato','piatto'], faultCtx()).map(x=>x.t+' '+x.p+' '+(x.ch&&x.ch.txt||'')).join(' ')`);
    assert.doesNotMatch(t, /incidi con una lama/i, sk);
  }
});

test(`calendario .ics: elenchi leggibili su più righe e nessun riferimento interno a Claude`, () => {
  const a = app();
  setup(a, `contemporanea`, `state.plan='h24';`);
  const ics = a.run(`buildIcs()`);
  assert.match(ics, /- 635 g di farina\\n- 430 g d'acqua/);
  a.run(`openCal();`);
  assert.doesNotMatch(a.element(`#modal`).innerHTML, /claude/i);
});

test(`prefermentForm: il link "Cambia la farina" punta alla pagina Ingredienti (PG.ingr), non a Forno`, () => {
  const a = app();
  setup(a, `contemporanea`, `state.method='biga';`);
  const form = a.run(`prefermentForm()`);
  const ingr = a.run(`PG.ingr`);
  assert.match(form, new RegExp(`data-page="${ingr}"[^>]*>Cambia la farina<`));
  assert.doesNotMatch(form, /data-page="3"[^>]*>Cambia la farina</);
});

test(`shapedNight: fridgeH conta il frigo notturno, la puntata chiede metà volume e la modalità cucina mostra il recupero nel frigo`, () => {
  const a = app();
  const lunch = new Date(NOW + 24 * H); lunch.setHours(12, 30, 0, 0);
  setup(a, `pagnotta`, `state.oven='pentola'; state.n=1; state.dinner=new Date(${lunch.getTime()}); state.plan='h24';`);
  assert.ok(a.run(`R.pl.shapedNight`), `shapedNight attivo`);
  assert.ok(a.run(`R.pl.fridgeH >= 8`), `fridgeH conta le ore in frigo`);
  const pun = a.run(`R.steps.find(s=>s.key==='puntata').body`);
  assert.match(pun, /cresciuto di circa metà/);
  assert.doesNotMatch(pun, /circa raddoppiato/);
  a.run(`openCook();`);
  const fbIdx = a.run(`cook.steps.findIndex(s=>s.key==='frigobreve')`);
  assert.ok(fbIdx >= 0);
  // 30 minuti di ritardo assorbiti dal frigo notturno -> visibili in cookLateHtml e cookPlanHtml
  const P = a.run(`(() => { const os=cook.steps.map((_,m)=>m<=${fbIdx}?30*MIN:0), oe=cook.steps.map((_,m)=>m<${fbIdx}?30*MIN:0); return {os,oe}; })()`);
  const lateHtml = a.run(`cookLateHtml(${JSON.stringify(P)}, ${NOW})`);
  const planHtml = a.run(`cookPlanHtml(${JSON.stringify(P)}, ${NOW})`);
  assert.match(lateHtml, /Recuperato nel frigo/);
  assert.match(planHtml, /accorciato di 30 min/);
});

test(`pizza in giornata alle 8 di mattina: nessun passaggio notturno a sorpresa quando start cade alle 22:58`, () => {
  const a = app();
  const d8 = new Date(NOW + 3 * 24 * H); d8.setHours(8, 0, 0, 0);
  setup(a, `classica`, `state.dinner=new Date(${d8.getTime()}); state.nightOk=false;`);
  const pl = a.run(`buildPlan('giornata', params(state), state, ${NOW})`);
  assert.equal(pl.ok, false, `non deve accettare giornata che impasta alle 23:30`);
});

test(`potato roll con tangzhong: patate e tangzhong non si sovrappongono`, () => {
  const a = app();
  setup(a, `potato_roll`, `state.plan='giornata'; state.over.tz=true;`);
  const pt = a.run(`R.steps.find(s=>s.key==='patate')`);
  const tz = a.run(`R.steps.find(s=>s.key==='tangzhong')`);
  assert.ok(pt && tz);
  assert.ok(pt.end <= tz.start, `patate finiscono (${pt.end}) entro inizio tangzhong (${tz.start})`);
});

test(`applyReady: tornare da pani piccoli a 24 ore ripristina numero e peso originali`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.n=1; state.oven='casa_teglia'; state.prepMode='from'; state.prepFrom=${NOW};`);
  a.run(`applyReady({readyAt:'${NOW + 6 * H}',pk:'giornata',n:'2',ball:'450'})`);
  assert.equal(a.run(`state.n`), 2);
  assert.equal(a.run(`state.over.ball`), 450);
  a.run(`applyReady({readyAt:'${NOW + 24 * H}',pk:'h24'})`);
  assert.equal(a.run(`state.n`), 1);
  assert.equal(a.run(`state.over.ball`), undefined);
});

test(`earliestReady con frigo accorciato: soonHtml mostra la durata reale e shiftNote non rimprovera l'utente`, () => {
  const a = app();
  setup(a, `contemporanea`, `state.flour='forte'; state.prepMode='from'; state.prepFrom=${NOW};`);
  const htmlSoon = a.run(`soonHtml()`);
  assert.match(htmlSoon, /frigo \d+ h/);
  const opt24 = a.run(`readyOptions(state, ${NOW}, ${NOW}).find(o=>o.pk==='h24')`);
  a.run(`state.dinner=new Date(${opt24.t}); state.plan='h24'; R=compute();`);
  assert.doesNotMatch(a.run(`R.pl.shiftNote || ''`), /più tardi del previsto/);
});

test(`isDirty rileva cambi di marca di farina e modello di forno nella stessa categoria`, () => {
  const a = app();
  setup(a, `classica`, `state.flour='media'; state.flourProd='caputo-pizzeria'; state.oven='portatile'; state.ovenModel='ooni-koda-12';`);
  a.run(`mem.recipes=[{id:'r1',name:'Test',created:1,versions:[{date:1,note:'',diff:[],cfg:snap(),bakes:[]}]}]; state.link={id:'r1',v:0};`);
  assert.equal(a.run(`isDirty()`), false);
  a.run(`state.flourProd='caputo-saccorosso';`);
  assert.equal(a.run(`isDirty()`), true, `cambio marca farina`);
  a.run(`state.flourProd='caputo-pizzeria'; state.ovenModel='effeuno-p134h';`);
  assert.equal(a.run(`isDirty()`), true, `cambio modello forno`);
});

test(`prefermenti: remixWaterT usa flourT, calcola il ghiaccio sotto i 4 °C, e remixYeast usa ferm del mix`, () => {
  const a = app();
  setup(a, `contemporanea`, `state.flour='forte'; state.method='biga'; state.prefPct=50; state.prefTemp=18; state.prefHours=18; state.room=26; state.mixer=true;`);
  const tRoom = a.run(`R.I.remixT.raw`);
  a.run(`state.flourT=12; R=compute();`);
  const tCold = a.run(`R.I.remixT.raw`);
  assert.ok(tCold > tRoom, `farina più fredda aumenta la temperatura richiesta dell'acqua`);
  // Poolish 50% a 24 °C in casa calda (26 °C) con impastatrice: raw < 4 °C -> ghiaccio
  setup(a, `contemporanea`, `state.flour='forte'; state.method='poolish'; state.prefPct=50; state.prefTemp=24; state.prefHours=12; state.room=26; state.mixer=true;`);
  assert.ok(a.run(`R.I.remixT.raw < 4`));
  assert.ok(a.run(`R.I.ice >= 5`), `ghiaccio calcolato al rimpasto`);
  assert.match(a.run(`R.steps.find(s=>s.key==='pesata').body`), /ghiaccio tritato/);
  // Mix con tipo 1 riduce il lievito al rimpasto del poolish
  setup(a, `contemporanea`, `state.flour='forte'; state.method='poolish'; state.prefPct=30; state.prefTemp=20; state.prefHours=12;`);
  const yForte = a.run(`R.pl.pref.addYp`);
  setup(a, `contemporanea`, `state.flour='mix'; state.flourMix=[{k:'forte',pct:50},{k:'tipo1',pct:50}]; state.method='poolish'; state.prefPct=30; state.prefTemp=20; state.prefHours=12;`);
  const yMix = a.run(`R.pl.pref.addYp`);
  assert.ok(yMix < yForte, `ferm>1 riduce il lievito al rimpasto (${yMix} < ${yForte})`);
});

test(`micro-dosi e byFlourOpts: idratazione precisa su 1 potato roll e 1 kg di farina più accurato`, () => {
  const a = app();
  setup(a, `potato_roll`, `state.n=1; state.over.ball=80;`);
  const hyd = a.run(`R.I.water / R.I.flour * 100`);
  assert.ok(Math.abs(hyd - 40) <= 2, `1 potato roll hyd ${hyd.toFixed(1)}% vicino al 40%`);
  // byFlourOpts su potato_roll con 1 kg
  setup(a, `potato_roll`);
  const opt = a.run(`byFlourOpts(1)`)[0];
  assert.ok(opt && opt.left <= 20, `left ${opt && opt.left}`);
  a.run(`state.n=${opt.n}; state.over.ball=${opt.ball}; R=compute();`);
  assert.ok(a.run(`R.I.flour >= 975 && R.I.flour <= 1010`), `farina potato_roll ${a.run(`R.I.flour`)} g`);
});

test(`pesata con ghiaccio e bun: niente "acqua fredda e calda" con il ghiaccio, e avviso bilancia per bun con poco lievito`, () => {
  const a = app();
  setup(a, `classica`, `state.room=32; state.mixer=true;`);
  const pes = a.run(`R.steps.find(s=>s.key==='pesata').body`);
  assert.doesNotMatch(pes, /acqua fredda e calda/);
  const aut = a.run(`R.steps.find(s=>s.key==='autolisi').body`);
  assert.match(aut, /d'acqua fredda e <b>\d+ g<\/b> di ghiaccio tritato/);
  // Bun con poco lievito secco (< 0.7 g) -> readyList segnala bilancia da 0,01 g / soluzione
  setup(a, `bun`, `state.n=2; state.yeast='secco'; state.plan='h24';`);
  const bil = a.run(`readyList(R).tools.find(t=>t.id==='bilancia').note`);
  assert.match(bil, /0,01 g/);
});
