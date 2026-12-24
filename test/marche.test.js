// Test di farine e forni per marca, proteine del pacco, ghiaccio, temperatura della farina, quantità dalla farina
// e segnalazioni (3 dicembre 2026). Si eseguono con:  node --test test/marche.test.js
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
    setInterval() {}, clearInterval() {}, setTimeout() {}, console, URLSearchParams
  });
  vm.runInContext(scripts[0] + scripts[1].split(`/* ---------- avvio ---------- */`)[0], ctx);
  return { run: code => vm.runInContext(code, ctx), element, data };
}
function setup(a, style, extra = ``) {
  a.run(`state.style='contemporanea'; state.flour='media'; state.flourMix=null; state.flourProd=null; state.flourProt=null; state.flourT=null;
    state.oven='casa_acciaio'; state.ovenModel=null; state.over={}; state.plan=null; state.prepMode='plan'; state.method='diretto'; state.mixer=false; state.n=4;
    ui.reviewed=false; ui.mixDraft=null; state.link=null; requestChange({k:'style',v:'${style}'});
    state.room=20; state.fridge=4; state.dinner=new Date(Date.now()+3*24*H); state.dinner.setHours(20,0,0,0); ${extra}; R=compute();`);
}
const J = x => JSON.parse(JSON.stringify(x));

test(`elenco delle farine: dati del mulino, categoria esistente e coerente con la W`, () => {
  const a = app();
  const L = J(a.run(`FLOUR_PRODUCTS`));
  assert.ok(L.length >= 15);
  assert.equal(new Set(L.map(p => p.id)).size, L.length, `id unici`);
  for (const p of L) {
    assert.ok(a.run(`!!FLOURS['${p.k}']&&FLOURS['${p.k}'].cats.length>0`), `${p.id}: categoria ${p.k}`);
    assert.ok(/^https:\/\//.test(p.src), `${p.id}: fonte`);
    assert.ok(p.w || p.prot, `${p.id}: W o proteine`);
    // per le farine bianche la categoria è quella che darebbe la W (o le proteine)
    if ([`debole`, `media`, `forte`].includes(p.k)) assert.equal(a.run(`kFromW(prodW(prodById('${p.id}')))`), p.k, `${p.id}: categoria dalla W`);
  }
});

test(`farina con il nome: forza, acqua e ore dalla W dichiarata; ore del mulino come tetto; senza W i numeri della categoria`, () => {
  const a = app();
  const cfg = id => `{style:'classica',flour:prodById('${id}').k,flourProd:'${id}'}`;
  const F = J(a.run(`flourOf(${cfg(`caputo-pizzeria`)})`));
  assert.equal(F.name, `Caputo Pizzeria`);
  assert.equal(F.short, `la Caputo Pizzeria`);
  assert.equal(F.w, 270);
  assert.ok(F.level > a.run(`FLOURS.media.level`) && F.level < a.run(`FLOURS.forte.level`));
  assert.equal(F.maxHyd, 71);
  assert.equal(F.maxH, 48);
  assert.match(F.sub, /W 260–280/);
  // Petra 5063: il mulino dice fino a 48 ore in frigo
  assert.equal(a.run(`flourOf(${cfg(`petra-5063`)}).maxH`), 48);
  // Caputo Classica (W 220–240) è più debole della categoria media: meno acqua
  assert.ok(a.run(`flourOf(${cfg(`caputo-classica`)}).maxHyd`) < a.run(`FLOURS.media.maxHyd`));
  // Barilla 00: solo proteine, niente W dichiarata → numeri della categoria debole
  const B = J(a.run(`flourOf(${cfg(`barilla-00`)})`));
  assert.equal(B.maxHyd, a.run(`FLOURS.debole.maxHyd`)); assert.equal(B.maxH, a.run(`FLOURS.debole.maxH`));
  assert.match(B.sub, /W non dichiarata/);
  // integrale e semola restano con le regole della loro categoria
  assert.equal(a.run(`flourOf({style:'pagnotta',flour:'integrale',flourProd:'caputo-integrale'}).maxHyd`), a.run(`FLOURS.integrale.maxHyd`));
  // se la categoria non è più quella del prodotto, il nome non vale
  assert.equal(a.run(`flourOf({style:'classica',flour:'forte',flourProd:'caputo-pizzeria'}).name`), a.run(`FLOURS.forte.name`));
  assert.equal(a.run(`flourLabel({style:'classica',flour:'forte',flourProd:'caputo-pizzeria'})`), a.run(`FLOURS.forte.name`));
});

test(`proteine del pacco: scelgono la categoria e ne usano i numeri`, () => {
  const a = app();
  assert.equal(a.run(`kFromW(wFromProt(10.5))`), `debole`);
  assert.equal(a.run(`kFromW(wFromProt(11.5))`), `debole`);
  assert.equal(a.run(`kFromW(wFromProt(12.5))`), `media`);
  assert.equal(a.run(`kFromW(wFromProt(13.5))`), `media`);
  assert.equal(a.run(`kFromW(wFromProt(14.5))`), `forte`);
  // la stima resta sotto le farine dei mulini: mai più forte di quanto dichiarato a parità di proteine
  for (const p of J(a.run(`FLOUR_PRODUCTS.filter(p=>p.w&&p.prot&&WHITE.includes(p.k))`))) assert.ok(a.run(`wFromProt(${p.prot})`) <= a.run(`prodW(prodById('${p.id}'))`) + 20, p.id);
  setup(a, `classica`);
  a.run(`requestChange({k:'flourProt',v:12.5})`);
  assert.equal(a.run(`state.flour`), `media`);
  const F = J(a.run(`flourOf(state)`));
  assert.equal(F.name, `Farina con 12,5 g di proteine`);
  assert.equal(F.maxHyd, a.run(`FLOURS.media.maxHyd`)); assert.equal(F.maxH, a.run(`FLOURS.media.maxH`));
  assert.match(a.run(`protSay(11)`), /debole/);
  assert.match(a.run(`protSay(30)`), /tra 8 e 16/);
});

test(`scelta della farina: nome, proteine e tipo si escludono a vicenda, anche con il tipo uguale`, () => {
  const a = app();
  setup(a, `classica`);
  a.run(`requestChange({k:'flourProd',v:'caputo-manitoba-oro'})`);
  assert.deepEqual(J(a.run(`[state.flour,state.flourProd,state.flourProt]`)), [`forte`, `caputo-manitoba-oro`, null]);
  a.run(`requestChange({k:'flourProt',v:11})`);
  assert.deepEqual(J(a.run(`[state.flour,state.flourProd,state.flourProt]`)), [`debole`, null, 11]);
  a.run(`requestChange({k:'flourProd',v:'caputo-pizzeria'})`);
  // toccare la scheda del tipo uguale (media) toglie il nome
  a.run(`requestChange({k:'flour',v:'media'})`);
  assert.deepEqual(J(a.run(`[state.flour,state.flourProd]`)), [`media`, null]);
  // dopo aver visto il piano la modifica chiede conferma e spiega da dove vengono i numeri
  a.run(`requestChange({k:'flourProd',v:'caputo-nuvola'}); ui.reviewed=true; requestChange({k:'flourProd',v:'caputo-pizzeria'})`);
  const m = a.element(`#modal`).innerHTML;
  assert.match(m, /Vuoi cambiare la farina\?/);
  assert.match(m, /Caputo Nuvola/); assert.match(m, /Caputo Pizzeria: Media/);
  assert.equal(a.run(`state.flourProd`), `caputo-nuvola`, `finché non conferma resta com'era`);
  // passando al pane con una farina diversa il nome si toglie
  a.run(`ui.reviewed=false; requestChange({k:'style',v:'siciliano'})`);
  assert.equal(a.run(`state.flourProd`), null);
});

test(`pagina Ingredienti: ricerca, scheda della farina scelta, proteine; solo le farine della categoria`, () => {
  const a = app();
  setup(a, `classica`, `state.flour='media'; state.flourProd='caputo-pizzeria'`);
  const pg = a.run(`pgIngr()`);
  assert.match(pg, /Cerca la tua farina/);
  assert.match(pg, /data-fprod="caputo-pizzeria"[^>]*aria-pressed="true"/);
  assert.match(pg, /Scheda del mulino/);
  assert.match(pg, /Usa le proteine scritte sul pacco/);
  assert.doesNotMatch(pg, /data-fprod="caputo-tipo1"/, `la tipo 1 da sola non è tra le farine della pizza`);
  assert.doesNotMatch(pg, /data-set="flour" data-val="media" aria-pressed="true"/, `con il nome la scheda del tipo non è segnata`);
  a.run(`ui.fq='manitoba'`);
  const list = a.run(`prodListHtml()`);
  assert.match(list, /Manitoba Oro/); assert.doesNotMatch(list, /Caputo Pizzeria/);
  a.run(`ui.fq='nessuna marca così'`);
  assert.match(a.run(`prodListHtml()`), /Nessuna farina trovata/);
  a.run(`ui.fq=''`);
  // canotto: una farina debole è segnalata
  setup(a, `canotto`);
  assert.match(a.run(`prodListHtml()`), /data-fprod="caputo-classica"[\s\S]*?troppo debole/);
  setup(a, `pagnotta`);
  assert.match(a.run(`prodListHtml()`), /data-fprod="caputo-tipo1"/);
});

test(`ricette: farina con il nome e modello di forno si salvano e compaiono nelle differenze; le ricette vecchie restano uguali`, () => {
  const a = app();
  setup(a, `classica`, `state.flour='media'; state.flourProd='caputo-pizzeria'; state.oven='portatile'; state.ovenModel='ooni-koda-12'`);
  const s = J(a.run(`snap()`));
  assert.equal(s.flourProd, `caputo-pizzeria`); assert.equal(s.ovenModel, `ooni-koda-12`);
  const b = { ...s, flourProd: `caputo-nuvola`, ovenModel: `gozney-arc` };
  const d = J(a.run(`diffCfg(${JSON.stringify(s)},${JSON.stringify(b)})`));
  assert.ok(d.includes(`Farina: Caputo Pizzeria → Caputo Nuvola`), d.join(` | `));
  assert.ok(d.includes(`Forno: Ooni Koda 12 → Gozney Arc`), d.join(` | `));
  // una ricetta salvata prima di oggi, senza i campi nuovi
  const old = { ...s }; delete old.flourProd; delete old.ovenModel;
  assert.deepEqual(J(a.run(`diffCfg(${JSON.stringify(old)},${JSON.stringify(old)})`)), []);
  setup(a, `classica`);
  assert.deepEqual(J(a.run(`namedCfg(state)`)), {});
  // le ultime scelte e la preparazione in corso li ricordano
  a.run(`state.flourProd='caputo-pizzeria'; state.flour='media'; state.flourT=12; rememberForm()`);
  assert.equal(a.run(`mem.last.flourProd`), `caputo-pizzeria`); assert.equal(a.run(`mem.last.flourT`), 12);
  assert.equal(a.run(`cookCfg().flourProd`), `caputo-pizzeria`);
});

test(`forni per modello: tipo esistente, nome e temperatura, testi di cottura e grandezza della pietra`, () => {
  const a = app();
  const L = J(a.run(`OVEN_MODELS`));
  assert.equal(new Set(L.map(m => m.id)).size, L.length);
  for (const m of L) {
    assert.ok(a.run(`OVENS['${m.k}'].cats.includes('pizza')`), m.id);
    assert.ok(m.maxT >= 400 && m.pizza >= 28 && m.fuel.length, m.id);
    if (m.src) assert.ok(/^https:\/\//.test(m.src), m.id);
  }
  assert.equal(a.run(`modelOf({oven:'casa_pietra',ovenModel:'ooni-koda-12'})`), null);
  assert.equal(a.run(`ovenOf({oven:'portatile',ovenModel:'ooni-koda-12'}).name`), `Ooni Koda 12`);
  assert.equal(a.run(`ovenOf({oven:'portatile',ovenModel:'ooni-koda-12'}).maxT`), 500);
  assert.equal(a.run(`ovenOf({oven:'portatile'}).name`), a.run(`OVENS.portatile.name`));
  // scegliere un modello sceglie il tipo; scegliere un altro tipo toglie il modello
  setup(a, `classica`);
  a.run(`requestChange({k:'ovenModel',v:'ariete-da-gennaro'})`);
  assert.deepEqual(J(a.run(`[state.oven,state.ovenModel]`)), [`fornetto`, `ariete-da-gennaro`]);
  a.run(`R=compute()`);
  const pre = a.run(`R.steps.find(s=>s.key==='preriscaldo').body`);
  assert.match(pre, /il tuo Ariete Da Gennaro/);
  assert.match(pre, /resistenza superiore/);
  a.run(`requestChange({k:'oven',v:'portatile'})`);
  assert.deepEqual(J(a.run(`[state.oven,state.ovenModel]`)), [`portatile`, null]);
  // pietra da 30 cm: panetti da 250 g troppo grandi; da 40 cm vanno bene
  a.run(`requestChange({k:'ovenModel',v:'ooni-koda-12'}); R=compute()`);
  assert.ok(a.run(`R.W.some(w=>/Koda 12 la pizza più grande è di circa 30 cm/.test(w.t))`));
  assert.match(a.run(`R.steps.find(s=>s.key==='preriscaldo').body`), /fiamma|400–450/);
  a.run(`requestChange({k:'ovenModel',v:'ooni-koda-16'}); R=compute()`);
  assert.ok(!a.run(`R.W.some(w=>/la pizza più grande/.test(w.t))`));
  // il fornetto senza modello avvisa come prima, oltre i 240 g
  a.run(`requestChange({k:'oven',v:'fornetto'}); R=compute()`);
  assert.ok(a.run(`R.W.some(w=>/Nel fornetto la pietra è piccola/.test(w.t))`));
  // il Volt è elettrico: niente fiamma né bombola
  a.run(`requestChange({k:'ovenModel',v:'ooni-volt-2'}); R=compute()`);
  assert.doesNotMatch(a.run(`R.steps.find(s=>s.key==='preriscaldo').body`), /fiamma/);
  assert.ok(!a.run(`readyList(R).tools.some(x=>x.id==='gas')`));
  // il Karu va a legna
  a.run(`requestChange({k:'ovenModel',v:'ooni-karu-12'}); R=compute()`);
  assert.ok(a.run(`readyList(R).tools.some(x=>x.id==='legna')`));
  // pagina Forno: il menu dei modelli c'è solo per la pizza
  assert.match(a.run(`pgOven()`), /id="oven-model"/);
  assert.match(a.run(`pgOven()`), /Pagina del produttore/);
  setup(a, `pagnotta`);
  assert.doesNotMatch(a.run(`pgOven()`), /id="oven-model"/);
});

test(`ghiaccio: solo quando l'acqua dovrebbe stare sotto i 4 °C, nei testi e nella lista; la farina fredda cambia l'acqua`, () => {
  const a = app();
  setup(a, `classica`, `state.room=32; state.mixer=true`);
  const I = J(a.run(`R.I`));
  assert.equal(I.waterT, 4);
  assert.ok(I.ice >= 5 && I.ice <= I.water * .3, `ghiaccio ${I.ice} g su ${I.water} g`);
  assert.match(a.run(`R.steps.find(s=>s.key==='pesata').body`), /ghiaccio tritato/);
  assert.match(a.run(`R.steps.find(s=>s.key==='autolisi').body`), /Il ghiaccio va in questa parte/);
  assert.ok(a.run(`readyList(R).checks.some(x=>x.id==='ghiaccio')`));
  // il totale dell'acqua non cambia: il ghiaccio ne è una parte
  setup(a, `classica`, `state.room=32; state.mixer=true; state.flourT=10`);
  assert.equal(a.run(`R.I.ice`), undefined, `con la farina fredda il ghiaccio non serve`);
  setup(a, `classica`, `state.room=20`);
  assert.equal(a.run(`R.I.ice`), undefined);
  const w20 = a.run(`R.I.waterT`);
  setup(a, `classica`, `state.room=20; state.flourT=16`);
  assert.equal(a.run(`R.I.waterT`), w20 + 4, `farina più fredda di 4 gradi, acqua più calda di 4`);
  // nei bun il liquido è latte: niente ghiaccio
  setup(a, `bun_olio`, `state.room=32; state.mixer=true; state.over.tz=false`);
  assert.equal(a.run(`R.I.ice`), undefined);
});

test(`quantità dalla farina: quanti panetti escono, con il peso scelto o tutti uguali`, () => {
  const a = app();
  setup(a, `classica`);
  const L = J(a.run(`byFlourOpts(1)`));
  assert.equal(L[0].ball, a.run(`params(state).ball`));
  assert.ok(L[0].n >= 5 && L[0].left > 0);
  const u = L.find(o => !o.left);
  assert.ok(u, `c'è la scelta che usa tutta la farina`);
  // usandola, la farina del piano torna circa 1 kg
  a.run(`state.n=${u.n}; state.over.ball=${u.ball}; R=compute()`);
  const f = a.run(`R.I.flour`);
  assert.ok(f > 960 && f <= 1010, `farina ${f} g`);
  assert.match(a.run(`qtyHtml()`), /Parti dalla farina che hai/);
  setup(a, `teglia`);
  assert.doesNotMatch(a.run(`qtyHtml()`), /Parti dalla farina che hai/);
  setup(a, `pagnotta`);
  assert.ok(J(a.run(`byFlourOpts(2)`)).length >= 1);
});

test(`segnalazioni: il testo contiene le scelte solo se la spunta è attiva`, () => {
  const a = app();
  setup(a, `classica`, `state.flour='media'; state.flourProd='caputo-pizzeria'`);
  a.element(`#fb-kind`).value = `Problema`;
  a.element(`#fb-msg`).value = `L'impasto si attacca`;
  a.element(`#fb-cfg`).checked = true;
  a.element(`#cook`).hidden = true; a.element(`#view-rec`).hidden = true;
  const t = a.run(`feedbackText()`);
  assert.match(t, /L'impasto si attacca/);
  assert.match(t, /farina: Caputo Pizzeria/);
  assert.match(t, /casa 20 °C/);
  a.element(`#fb-cfg`).checked = false;
  assert.doesNotMatch(a.run(`feedbackText()`), /Le mie scelte/);
});

test(`forni Necchi ed Effeuno: tipo dedicato elettrico alta temp. con cielo e platea separati`, () => {
  const a = app();
  for (const id of [`necchi-genio`, `necchi-nk9022`, `effeuno-p134h`, `effeuno-n4`]) assert.ok(a.run(`!!OVEN_MODELS.find(m=>m.id==='${id}')`), id);
  // tipo generico "elettrico" sulla pagina Forno, senza dover scegliere la marca
  setup(a, `classica`);
  assert.match(a.run(`pgOven()`), /data-set="oven" data-val="elettrico"/);
  assert.match(a.run(`pgOven()`), /platea e cielo separati/);
  a.run(`requestChange({k:'oven',v:'elettrico'}); R=compute()`);
  assert.equal(a.run(`state.oven`), `elettrico`);
  assert.equal(a.run(`state.ovenModel`), null);
  assert.match(a.run(`R.steps.find(s=>s.key==='preriscaldo').body`), /cielo \(sopra\) a 450 °C e platea \(sotto\) a 400–430 °C/);
  assert.doesNotMatch(a.run(`R.steps.find(s=>s.key==='preriscaldo').body`), /fiamma/);
  assert.ok(!a.run(`readyList(R).tools.some(x=>x.id==='gas'||x.id==='legna')`));
  assert.ok(a.run(`readyList(R).tools.some(x=>x.id==='infrarossi')`));
  assert.equal(a.run(`faultCtx().electric`), true);
  assert.equal(a.run(`faultCtx().sep`), true);
  assert.match(a.run(`ART.oven('elettrico')`), /<svg/);
  // teglia nel forno elettrico alta temp.: niente invito al forno di casa se la teglia entra
  setup(a, `teglia`, `state.tn=1; state.tw=30; state.th=30;`);
  a.run(`requestChange({k:'oven',v:'elettrico'}); R=compute()`);
  assert.match(a.run(`R.steps.find(s=>s.key==='preriscaldo').body`), /cielo \(sopra\) a 280–300 °C e platea \(sotto\) a 300–320 °C/);
  assert.ok(!a.run(`R.W.some(w=>/rende meglio nel forno di casa/.test(w.t))`));
  // migrazione ricette salvate prima del tipo elettrico (portatile + necchi-genio -> elettrico)
  assert.equal(a.run(`migrateCfg({style:'classica',oven:'portatile',ovenModel:'necchi-genio'}).oven`), `elettrico`);
  assert.equal(a.run(`migrateCfg({style:'classica',oven:'portatile',ovenModel:'effeuno-p134h'}).oven`), `elettrico`);
  assert.equal(a.run(`migrateCfg({style:'classica',oven:'portatile',ovenModel:'ooni-koda-12'}).oven`), `portatile`);
  // modelli specifici
  setup(a, `classica`);
  a.run(`requestChange({k:'ovenModel',v:'necchi-genio'}); R=compute()`);
  assert.equal(a.run(`state.oven`), `elettrico`);
  const pre = a.run(`R.steps.find(s=>s.key==='preriscaldo').body`);
  assert.match(pre, /il tuo Necchi Pizza Genio/);
  assert.match(pre, /superiore a 450 °C e inferiore a 400 °C/);
  assert.doesNotMatch(pre, /fiamma/);
  assert.ok(!a.run(`readyList(R).tools.some(x=>x.id==='gas'||x.id==='legna')`));
  assert.match(a.run(`pgOven()`), /elettrico ad alta temperatura/);
  // la romana ha le sue impostazioni
  setup(a, `romana`);
  a.run(`requestChange({k:'ovenModel',v:'necchi-genio'}); R=compute()`);
  assert.match(a.run(`R.steps.find(s=>s.key==='preriscaldo').body`), /300 °C e inferiore a 300 °C/);
  // Effeuno N4: pietra da 42 cm, il panetto da 250 g sta comodo
  setup(a, `classica`);
  a.run(`requestChange({k:'ovenModel',v:'effeuno-n4'}); R=compute()`);
  assert.equal(a.run(`state.oven`), `elettrico`);
  assert.ok(!a.run(`R.W.some(w=>/la pizza più grande/.test(w.t))`));
  // Necchi NK9022: 400 °C, è un fornetto
  a.run(`requestChange({k:'ovenModel',v:'necchi-nk9022'})`);
  assert.equal(a.run(`state.oven`), `fornetto`);
});

test(`Necchi Pizza Genio: cottura con i programmi del produttore, senza tempi del forno a gas in contraddizione`, () => {
  const a = app();
  const step = k => J(a.run(`R.steps.find(s=>s.key==='${k}')`));
  const advice = ids => a.run(`diagnose(${JSON.stringify(ids)}, faultCtx()).map(x=>x.t+' '+x.p+' '+(x.ch&&x.ch.txt||'')).join(' ')`);
  // tonda: 450/400 °C, circa 2 minuti, mezzo giro a metà; coperchio e REAL/SET nel preriscaldo
  setup(a, `classica`);
  a.run(`requestChange({k:'ovenModel',v:'necchi-genio'}); R=compute()`);
  let pre = step(`preriscaldo`).body, cot = step(`cottura`);
  assert.match(pre, /superiore a 450 °C e inferiore a 400 °C/);
  assert.match(pre, /coperchio/);
  assert.match(pre, /REAL.*SET.*15–20 minuti/);
  assert.doesNotMatch(pre, /fiamma|400–450 °C/);
  assert.equal(cot.timer, 2);
  assert.match(cot.body, /circa 2 minuti/);
  assert.match(cot.body, /mezzo giro/);
  assert.match(cot.body, /solo un promemoria/);
  assert.doesNotMatch(cot.body, /60–90 secondi|ogni 20–30 secondi/);
  let txt = advice([`gommosa`, `secca`, `pallida`, `cruda`]);
  assert.match(txt, /sopra 450 °C, sotto 400 °C/);
  assert.match(txt, /circa 2 minuti/);
  assert.match(txt, /20–30 secondi in più/, `a 450 °C non si può alzare la resistenza`);
  assert.match(txt, /temperatura reale torna vicina/);
  assert.doesNotMatch(txt, /60–90 secondi|430 °C/);
  // contemporanea: stesso programma della tonda
  setup(a, `contemporanea`);
  a.run(`requestChange({k:'ovenModel',v:'necchi-genio'}); R=compute()`);
  assert.match(step(`preriscaldo`).body, /450 °C e inferiore a 400 °C/);
  // romana: 300/300 °C, circa 6 minuti; niente 330–380 °C né 2–3 minuti
  setup(a, `romana`);
  a.run(`requestChange({k:'ovenModel',v:'necchi-genio'}); R=compute()`);
  pre = step(`preriscaldo`).body; cot = step(`cottura`);
  assert.match(pre, /300 °C e inferiore a 300 °C/);
  assert.equal(cot.timer, 6);
  assert.match(cot.body, /circa 6 minuti/);
  assert.doesNotMatch(pre + cot.body, /330–380 °C|2–3 minuti/);
  // la romana non promette il cornicione gonfio e leopardato dei forni caldi
  assert.doesNotMatch(a.run(`outlook()`), /cornicione gonfio|leopardat/);
  assert.match(a.run(`outlook()`), /bordo basso e dorato/);
  txt = advice([`gommosa`, `secca`, `pallida`]);
  assert.match(txt, /circa 6 minuti/);
  assert.match(txt, /alza di 20–30 °C la resistenza superiore/);
  assert.doesNotMatch(txt, /2–3 minuti|330–380|350–380/);
  // teglia: programma dedicato, nessun invito al forno di casa; mozzarella dopo 4 minuti, 7 in tutto
  setup(a, `teglia`, `state.tn=1; state.tw=33; state.th=33;`);
  a.run(`requestChange({k:'ovenModel',v:'necchi-genio'}); R=compute()`);
  pre = step(`preriscaldo`).body; cot = step(`cottura`);
  assert.match(pre, /superiore a 280 °C e inferiore a 300 °C/);
  assert.match(pre, /33 × 33 cm/);
  assert.equal(cot.timer, 7);
  assert.match(cot.body, /cuoci 4 minuti/);
  assert.match(cot.body, /mozzarella/);
  assert.match(cot.body, /circa 7 in tutto/);
  assert.ok(!a.run(`R.W.some(w=>/rende meglio nel forno di casa|non entra/.test(w.t))`));
  // una teglia troppo grande per la pietra da 37 cm è ancora segnalata
  setup(a, `teglia`, `state.tn=1; state.tw=30; state.th=40;`);
  a.run(`requestChange({k:'ovenModel',v:'necchi-genio'}); R=compute()`);
  assert.ok(a.run(`R.W.some(w=>/30 × 40 cm non entra/.test(w.t))`));
  assert.ok(!a.run(`R.W.some(w=>/rende meglio nel forno di casa/.test(w.t))`));
  // la scheda del modello dice che si usano i programmi del produttore
  assert.match(a.run(`pgOven()`), /programmi del produttore/);
  // un elettrico senza programmi (Effeuno) resta con i tempi del forno a gas
  setup(a, `classica`);
  a.run(`requestChange({k:'ovenModel',v:'effeuno-p134h'}); R=compute()`);
  assert.match(step(`cottura`).body, /60–90 secondi/);
  assert.match(a.run(`pgOven()`), /tempi di cottura, senza fiamma/);
});

test(`segnalazioni su GitHub: il modulo delle issue si apre già compilato, con i campi del modello`, () => {
  const a = app();
  setup(a, `classica`, `state.flour='media'; state.flourProd='caputo-pizzeria'`);
  a.element(`#fb-kind`).value = `Idea`;
  a.element(`#fb-msg`).value = `Aggiungere la focaccia\ncon le patate`;
  a.element(`#fb-cfg`).checked = true;
  a.element(`#cook`).hidden = true; a.element(`#view-rec`).hidden = true;
  const u = new URL(a.run(`feedbackIssueUrl()`));
  assert.equal(u.origin + u.pathname, `https://github.com/antonio94770/lievita/issues/new`);
  assert.equal(u.searchParams.get(`template`), `segnalazione.yml`);
  assert.equal(u.searchParams.get(`title`), `[Idea] Aggiungere la focaccia`);
  assert.match(u.searchParams.get(`messaggio`), /con le patate/);
  assert.match(u.searchParams.get(`scelte`), /Caputo Pizzeria/);
  assert.match(u.searchParams.get(`dove`), /pagina/);
  // i campi esistono nel modello delle issue
  const yml = fs.readFileSync(path.join(__dirname, `..`, `.github`, `ISSUE_TEMPLATE`, `segnalazione.yml`), `utf8`);
  for (const id of [`messaggio`, `scelte`, `dove`]) assert.ok(yml.split(`\n`).some(l => l.trim() === `id: ${id}`), id);
  // senza spunta, niente scelte
  a.element(`#fb-cfg`).checked = false;
  assert.equal(new URL(a.run(`feedbackIssueUrl()`)).searchParams.get(`scelte`), null);
});
