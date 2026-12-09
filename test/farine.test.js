// Test del mix di farine: calcolo delle caratteristiche, limiti, mix consigliati, dosi e pagina Ingredienti.
// Si eseguono con:  node --test test/farine.test.js
const test = require(`node:test`);
const assert = require(`node:assert/strict`);
const fs = require(`node:fs`);
const path = require(`node:path`);
const vm = require(`node:vm`);

const html = fs.readFileSync(path.join(__dirname, `..`, `index.html`), `utf8`);
const all = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const ei = all.findIndex(m => /id="engine"/.test(m[1]));
const scripts = all.slice(ei).map(m => m[2]);
const H = 36e5;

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
  return { run: code => vm.runInContext(code, ctx), element, data };
}
function setup(a, style, extra = ``) {
  a.run(`state.style='contemporanea'; state.flour='media'; state.flourMix=null; state.oven='casa_acciaio'; state.over={}; state.plan=null; state.prepMode='plan'; state.method='diretto';
    ui.reviewed=false; ui.mixDraft=null; state.link=null; requestChange({k:'style',v:'${style}'});
    state.room=20; state.dinner=new Date(Date.now()+3*24*H); state.dinner.setHours(20,0,0,0); ${extra}; R=compute();`);
}
const J = x => JSON.parse(JSON.stringify(x));

test(`con le farine singole le regole del mix danno gli stessi numeri di prima`, () => {
  const a = app();
  for (const k of [`debole`, `media`, `forte`, `tipo1`, `integrale`, `semola`, `segale`]) {
    const F = a.run(`FLOURS.${k}`);
    const level = a.run(`Math.round(interp(LEVEL_W,${F.w})*100)/100`);
    assert.equal(level, F.level, `${k}: forza`);
    assert.equal(a.run(`Math.round(interp(HYD_L,${level})+${F.absorb || 0})`), F.maxHyd, `${k}: acqua`);
    if (k !== `segale`) assert.ok(a.run(`interp(HOURS_L,${level})`) >= F.maxH, `${k}: ore`);
  }
  // il mix di partenza: 70% farina per pizza + 30% Manitoba (W 291). Dal 9 dicembre 2026, con la curva senza gradino,
  // 54 ore e 73% d'acqua (prima 72 e 78%), ancora forte abbastanza per la canotto. I numeri di FLOURS.mix sono questi.
  const M = a.run(`mixFlour(null,'pizza')`);
  assert.equal(M.name, `Mix: 70% farina per pizza + 30% Manitoba`);
  assert.equal(M.maxH, 54); assert.equal(M.maxHyd, 73); assert.equal(M.level, 2.28);
  const D = a.run(`FLOURS.mix`);
  assert.deepEqual([D.level, D.maxH, D.maxHyd], [M.level, M.maxH, M.maxHyd]);
  assert.ok(M.level >= a.run(`STYLES.canotto.minLevel`));
  assert.equal(a.run(`mixFlour(null,'pane').name`), `Mix: 70% farina 0 + 30% Manitoba`);
});

test(`il mix si sistema da solo: farine ammesse, limiti, totale 100`, () => {
  const a = app();
  const P = (l, c) => J(a.run(`mixParts(${JSON.stringify(l)},'${c}')`));
  const DEF = [{ k: `media`, pct: 70 }, { k: `forte`, pct: 30 }];
  assert.deepEqual(P(null, `pizza`), DEF);
  assert.deepEqual(P([{ k: `forte`, pct: 100 }], `pizza`), DEF, `una farina sola non è un mix`);
  assert.deepEqual(P([{ k: `semola`, pct: 50 }, { k: `media`, pct: 50 }], `pizza`), [{ k: `semola`, pct: 30 }, { k: `media`, pct: 70 }], `nella pizza la semola arriva al 30%`);
  assert.deepEqual(P([{ k: `segale`, pct: 20 }, { k: `media`, pct: 80 }], `pizza`), DEF, `la segale non va nei mix per la pizza`);
  assert.deepEqual(P([{ k: `media`, pct: 50 }, { k: `media`, pct: 50 }], `pane`), DEF, `niente doppioni`);
  // pizza al massimo 2 farine, pane 3
  assert.equal(P([{ k: `media`, pct: 40 }, { k: `forte`, pct: 30 }, { k: `debole`, pct: 30 }], `pizza`).length, 2);
  assert.equal(P([{ k: `media`, pct: 40 }, { k: `forte`, pct: 30 }, { k: `integrale`, pct: 30 }], `pane`).length, 3);
  // la segale non supera il 30%, l'integrale nella pizza il 30%
  assert.deepEqual(P([{ k: `media`, pct: 40 }, { k: `segale`, pct: 60 }], `pane`), [{ k: `media`, pct: 70 }, { k: `segale`, pct: 30 }]);
  assert.deepEqual(P([{ k: `media`, pct: 50 }, { k: `integrale`, pct: 50 }], `pizza`), [{ k: `media`, pct: 70 }, { k: `integrale`, pct: 30 }]);
  // a passi del 5%, ogni farina almeno il 10%
  assert.deepEqual(P([{ k: `media`, pct: 97 }, { k: `forte`, pct: 3 }], `pizza`), [{ k: `media`, pct: 90 }, { k: `forte`, pct: 10 }]);
  for (const c of [`pizza`, `pane`, `bun`]) for (const p of a.run(`MIX_PRESETS.${c}`)) {
    assert.deepEqual(P(p.parts, c), J(p.parts), `${c}: ${p.name} è già valido`);
    assert.ok(p.pro.length && p.con.length, `${c}: ${p.name} spiega pregi e difetti`);
  }
});

test(`le caratteristiche del mix seguono le farine che lo compongono`, () => {
  const a = app();
  const M = (l, c) => J(a.run(`mixFlour(${JSON.stringify(l)},'${c}')`));
  const weak = M([{ k: `debole`, pct: 80 }, { k: `forte`, pct: 20 }], `pizza`);
  const strong = M([{ k: `media`, pct: 50 }, { k: `forte`, pct: 50 }], `pizza`);
  // la Manitoba rinforza la 00: più ore e più acqua della 00 da sola, meno della farina per pizza
  assert.ok(weak.maxH > 24 && weak.maxH < 48 && weak.maxHyd > 60 && weak.maxHyd < 70);
  assert.ok(strong.level > 2.25 && strong.maxHyd >= 76 && strong.maxH === 60);
  // integrale e segale bevono più acqua, fermentano più in fretta e reggono meno ore
  const rye = M([{ k: `media`, pct: 60 }, { k: `integrale`, pct: 25 }, { k: `segale`, pct: 15 }], `pane`);
  assert.ok(rye.ferm > 1 && rye.level < 2 && rye.maxH < 48);
  assert.ok(M([{ k: `media`, pct: 70 }, { k: `integrale`, pct: 30 }], `pane`).maxHyd > 70);
  assert.equal(M([{ k: `media`, pct: 70 }, { k: `forte`, pct: 30 }], `pizza`).ferm, undefined);
});

test(`il mix entra nel piano: acqua, lievito e lievitazioni lunghe`, () => {
  const a = app();
  // canotto (74%) con un mix debole: l'idratazione scende e c'è l'avviso
  setup(a, `canotto`, `state.flour='mix'; state.flourMix=[{k:'debole',pct:80},{k:'forte',pct:20}]`);
  assert.equal(a.run(`R.P.hyd`), a.run(`R.P.F.maxHyd`));
  assert.ok(a.run(`R.W.some(w=>/il tuo mix è troppo debole/.test(w.t))`));
  assert.equal(a.run(`R.plans.h48.flourOk`), false, `oltre le 36 ore è rischioso`);
  // con il mix classico la canotto non ha avvisi sulla farina (l'acqua si ferma al 73%, quella che il mix regge)
  setup(a, `canotto`, `state.flour='mix'; state.flourMix=null`);
  assert.equal(a.run(`R.P.hyd`), 73);
  assert.ok(!a.run(`R.W.some(w=>/troppo debole|serve il mix/.test(w.t))`));
  // integrale nella pizza: fermenta più in fretta, quindi meno lievito a parità di orari
  setup(a, `contemporanea`, `state.flour='media'; state.plan='h24'`);
  const y0 = a.run(`R.plans.h24.yp`);
  setup(a, `contemporanea`, `state.flour='mix'; state.flourMix=[{k:'media',pct:80},{k:'integrale',pct:20}]; state.plan='h24'`);
  assert.ok(a.run(`R.plans.h24.yp`) < y0);
});

test(`dosi di ogni farina: piano, pesata e lista della spesa`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.flour='mix'; state.flourMix=[{k:'media',pct:60},{k:'integrale',pct:25},{k:'segale',pct:15}]; state.n=2`);
  const fl = a.run(`R.I.flour`), G = J(a.run(`mixGrams(R.I.flour,state.flourMix,'pane')`));
  assert.equal(G.reduce((s, p) => s + p.g, 0), Math.round(fl), `le farine sommano la farina totale`);
  assert.deepEqual(G.map(p => p.k), [`media`, `integrale`, `segale`]);
  // lista della spesa: una voce per farina, con il suo nome
  const L = a.run(`readyList(R)`);
  for (const p of G) {
    const it = L.buy.find(x => x.id === (p.k === `media` ? `farina` : `farina-${p.k}`));
    assert.ok(it, `voce per ${p.k}`); assert.equal(it.qty, `${p.g} g`);
  }
  assert.ok(L.buy.some(x => x.name === `Farina di segale`));
  // la pesata dice quanto pesare di ognuna
  const w = a.run(`R.steps.find(s=>s.key==='pesata').body`);
  for (const p of G) assert.ok(w.includes(`${p.g} g di`), `pesata: ${p.g} g`);
  assert.ok(/mescolale bene/.test(w));
  // pane di semola con metà semola: niente avviso “si fa con la semola”
  setup(a, `semola`, `state.flour='mix'; state.flourMix=[{k:'media',pct:50},{k:'semola',pct:50}]`);
  assert.ok(!a.run(`R.W.some(w=>/si fa con la semola/.test(w.t))`));
  setup(a, `semola`, `state.flour='mix'; state.flourMix=[{k:'media',pct:80},{k:'semola',pct:20}]`);
  assert.ok(a.run(`R.W.some(w=>/si fa con la semola/.test(w.t))`));
});

test(`pagina Ingredienti: editor del mix, passi del 5% e mix consigliati`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.flour='mix'; state.flourMix=null`);
  const page = a.run(`pgIngr()`);
  assert.ok(page.includes(`id="mixbox"`) && page.includes(`Mix consigliati`) && page.includes(`Cosa ottieni`));
  assert.ok(page.includes(`data-mix-add`), `nel pane si può aggiungere una terza farina`);
  // un passo: +5 alla Manitoba, -5 alla farina 0; il totale resta 100
  const s = J(a.run(`mixStep(mixNow(),1,5,'pane')`));
  assert.deepEqual(s, [{ k: `media`, pct: 65 }, { k: `forte`, pct: 35 }]);
  assert.equal(a.run(`mixStep([{k:'media',pct:10},{k:'forte',pct:90}],1,5,'pane')`), null, `non si scende sotto il 10%`);
  assert.equal(a.run(`mixStep([{k:'media',pct:70},{k:'segale',pct:30}],1,5,'pane')`), null, `la segale si ferma al 30%`);
  const add = J(a.run(`mixAdd(mixNow(),'pane')`));
  assert.equal(add.length, 3); assert.equal(add.reduce((t, p) => t + p.pct, 0), 100);
  // nella pizza niente terza farina
  setup(a, `contemporanea`, `state.flour='mix'; state.flourMix=null`);
  assert.ok(!a.run(`pgIngr()`).includes(`data-mix-add`));
  assert.equal(a.run(`mixAdd(mixNow(),'pizza')`), null);
  // prima di vedere il piano il mix cambia subito
  a.run(`mixSet([{k:'media',pct:50},{k:'forte',pct:50}])`);
  assert.deepEqual(J(a.run(`state.flourMix`)), [{ k: `media`, pct: 50 }, { k: `forte`, pct: 50 }]);
  // dopo aver visto il piano resta in bozza finché non si conferma
  a.run(`ui.reviewed=true; mixSet([{k:'debole',pct:80},{k:'forte',pct:20}])`);
  assert.deepEqual(J(a.run(`state.flourMix`)), [{ k: `media`, pct: 50 }, { k: `forte`, pct: 50 }]);
  assert.ok(a.run(`mixEditorHtml()`).includes(`id="mix-apply"`));
  a.run(`applyChange({k:'flourMix',v:ui.mixDraft}); ui.mixDraft=null`);
  assert.equal(a.run(`mixFlour(state.flourMix,'pizza').label`), `80% 00 debole + 20% Manitoba`);
});

test(`salvataggio: ricette, versioni e ripresa ricordano il mix`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.flour='mix'; state.flourMix=[{k:'media',pct:70},{k:'integrale',pct:30}]`);
  assert.deepEqual(J(a.run(`snap().flourMix`)), [{ k: `media`, pct: 70 }, { k: `integrale`, pct: 30 }]);
  assert.deepEqual(J(a.run(`cookCfg().flourMix`)), [{ k: `media`, pct: 70 }, { k: `integrale`, pct: 30 }]);
  // con un'altra farina il mix non si salva nella ricetta
  setup(a, `pagnotta`, `state.flour='media'`);
  assert.equal(a.run(`snap().flourMix`), null);
  // ricette vecchie con il mix e senza flourMix: il mix di sempre
  assert.equal(a.run(`flourOf({style:'classica',flour:'mix'}).name`), `Mix: 70% farina per pizza + 30% Manitoba`);
  // differenze tra versioni
  const d = a.run(`diffCfg({style:'pagnotta',flour:'mix',flourMix:[{k:'media',pct:70},{k:'integrale',pct:30}],oven:'casa_teglia',over:{}},{style:'pagnotta',flour:'mix',flourMix:[{k:'media',pct:50},{k:'semola',pct:50}],oven:'casa_teglia',over:{}})`);
  assert.ok(d.some(x => x === `Mix di farine: 70% farina 0 + 30% integrale → 50% farina 0 + 50% semola rimacinata`));
});
