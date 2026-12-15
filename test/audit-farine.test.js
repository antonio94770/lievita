// Test delle correzioni dopo l'audit su farine e acqua del 7 dicembre 2026 (docs/ricerca/audit-farine-2026-12-07.md).
// Si eseguono con:  node --test test/audit-farine.test.js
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
  return { run: code => vm.runInContext(code, ctx), element };
}
function setup(a, style, extra = ``) {
  a.run(`state.style='contemporanea'; state.flour='media'; state.flourMix=null; state.flourProd=null; state.flourProt=null; state.oven='casa_acciaio'; state.over={}; state.plan=null; state.prepMode='plan'; state.method='diretto'; state.mixer=false;
    ui.reviewed=false; ui.mixDraft=null; ui.flourGoal=null; state.link=null; requestChange({k:'style',v:'${style}'});
    state.room=20; state.dinner=new Date(Date.now()+3*24*H); state.dinner.setHours(20,0,0,0); ${extra}; R=compute();`);
}
const J = x => JSON.parse(JSON.stringify(x));
const PANE = [`pagnotta`, `filoni`, `ciabatta`, `siciliano`, `pugliese`, `semola`, `integrale`, `cassetta`];
const PIZZA = [`classica`, `contemporanea`, `canotto`, `romana`, `teglia`];

test(`laminazione solo nel pane a forma libera di grano tenero`, () => {
  const a = app();
  const lam = (style, flour, hyd, mix) => {
    setup(a, style, `state.flour='${flour}'; ${mix ? `state.flourMix=${JSON.stringify(mix)};` : ``} state.plan='h24'; state.over={hyd:${hyd}}`);
    return { engine: a.run(`lamOn(STYLES[state.style],flourParts(state),R.P.hyd)`), steps: a.run(`R.steps.some(s=>/^Laminazione/.test(s.title))`),
      box: a.run(`hydChoices(state).find(x=>x.cur).lam`) };
  };
  for (const [style, flour, hyd, mix, want] of [
    [`pagnotta`, `forte`, 76, null, true],
    [`pagnotta`, `mix`, 76, [{ k: `media`, pct: 70 }, { k: `integrale`, pct: 30 }], true],
    [`pagnotta`, `mix`, 76, [{ k: `forte`, pct: 50 }, { k: `integrale`, pct: 50 }], false],
    [`pagnotta`, `integrale`, 77, null, false],
    [`pagnotta`, `mix`, 76, [{ k: `media`, pct: 50 }, { k: `semola`, pct: 50 }], false],
    [`pagnotta`, `mix`, 76, [{ k: `media`, pct: 80 }, { k: `semola`, pct: 20 }], true],
    [`semola`, `semola`, 72, null, false],
    [`integrale`, `integrale`, 75, null, false],
    [`cassetta`, `forte`, 74, null, false],
    [`ciabatta`, `forte`, 78, null, false],
  ]) {
    const r = lam(style, flour, hyd, mix), tag = `${style} ${flour} ${hyd}% ${JSON.stringify(mix)}`;
    assert.equal(r.engine, want, tag); assert.equal(r.steps, want, `${tag}: passaggi`); assert.equal(r.box, want, `${tag}: quanta acqua`);
    assert.equal(a.run(`howCtx().lam`), want, `${tag}: animazioni e video`);
  }
  // senza laminazione le pieghe restano in ciotola, non a bobina
  lam(`semola`, `semola`, 72);
  assert.ok(a.run(`R.steps.filter(s=>/^pieghe/.test(s.key)).every(s=>!/bobina/.test(s.body+s.title))`));
});

test(`più integrale: solo farine scure, mai una farina bianca`, () => {
  const a = app();
  for (const s of [`classica`, `contemporanea`, `canotto`, `teglia`, `pagnotta`, `filoni`, `integrale`]) {
    setup(a, s);
    const L = J(a.run(`flourAdvice(state,'fibre').map(c=>c.parts)`));
    assert.ok(L.length >= 1, s);
    for (const parts of L) {
      const dark = parts.filter(p => [`integrale`, `segale`, `tipo1`].includes(p.k)).reduce((x, p) => x + p.pct, 0);
      assert.ok(dark >= 20, `${s}: ${JSON.stringify(parts)}`);
    }
  }
  // canotto e teglia hanno un mix forte con integrale
  setup(a, `canotto`);
  assert.ok(a.run(`flourAdvice(state,'fibre').some(c=>c.parts.some(p=>p.k==='integrale'))`));
  // nei pani di semola l'obiettivo non c'è
  for (const s of [`semola`, `siciliano`, `pugliese`]) assert.ok(!a.run(`goalsFor('${s}').some(g=>g.k==='fibre')`), s);
});

test(`niente Manitoba pura in testa negli impasti diretti brevi e poco idratati`, () => {
  const a = app();
  for (const [s, plan] of [[`classica`, `giornata`], [`contemporanea`, `giornata`], [`contemporanea`, `h24`], [`pagnotta`, `h24`], [`filoni`, `giornata`]]) {
    setup(a, s, `state.plan='${plan}'`);
    assert.notEqual(a.run(`flourAdvice(state,'alto')[0].k`), `forte`, `${s} ${plan}`);
  }
  // con lunghe lievitazioni, tanta acqua o la canotto la Manitoba torna la più adatta
  for (const [s, plan] of [[`contemporanea`, `h48`], [`ciabatta`, `h24`], [`canotto`, `h24`]]) {
    setup(a, s, `state.plan='${plan}'`);
    assert.equal(a.run(`flourAdvice(state,'alto')[0].k`), `forte`, `${s} ${plan}`);
  }
  // il cornicione alto non è un obiettivo della romana
  assert.ok(!a.run(`goalsFor('romana').some(g=>g.k==='alto')`));
  assert.deepEqual(J(a.run(`flourAdvice({...state,style:'romana'},'alto')`)), []);
});

test(`con biga e poolish i consigli rispettano la forza che chiede il metodo`, () => {
  const a = app();
  for (const [extra, min] of [[`state.method='biga'`, 2.25], [`state.method='biga'; state.prefKind='lunga'`, 3], [`state.method='poolish'`, 2]]) {
    setup(a, `classica`, extra);
    for (const g of J(a.run(`goalsFor(state.style).map(x=>x.k)`))) {
      const L = J(a.run(`flourAdvice(state,'${g}').map(c=>c.F.level)`));
      // la biga lunga vuole la sola Manitoba: chi chiede più integrale non trova farine adatte
      assert.ok(L.length >= 1 || (min === 3 && g === `fibre`), `${extra} ${g}`);
      for (const lv of L) assert.ok(lv >= min, `${extra} ${g}: ${lv}`);
    }
  }
});

test(`bun e pan bauletto: niente tipo 1 pura nei bun, niente semola pura nel bauletto`, () => {
  const a = app();
  for (const s of [`bun`, `potato_roll`, `smash`, `brioche`, `bun_olio`]) {
    setup(a, s);
    for (const g of J(a.run(`goalsFor(state.style).map(x=>x.k)`))) for (const parts of J(a.run(`flourAdvice(state,'${g}').map(c=>c.parts)`)))
      assert.ok((parts.find(p => p.k === `tipo1`) || { pct: 0 }).pct <= 30, `${s} ${g}`);
  }
  setup(a, `cassetta`);
  for (const g of J(a.run(`goalsFor(state.style).map(x=>x.k)`))) for (const parts of J(a.run(`flourAdvice(state,'${g}').map(c=>c.parts)`)))
    assert.ok((parts.find(p => p.k === `semola`) || { pct: 0 }).pct < 50, `cassetta ${g}`);
});

test(`quanta acqua: testi propri per romana e teglia, avvisi per forno di casa e mano`, () => {
  const a = app();
  setup(a, `romana`);
  let box = a.run(`hydBoxHtml()`);
  assert.doesNotMatch(box, /[Cc]ornicione/); assert.match(box, /mattarello/);
  setup(a, `teglia`);
  box = a.run(`hydBoxHtml()`);
  assert.doesNotMatch(box, /[Cc]ornicione|Si stende facilmente senza bucarla/); assert.match(box, /in teglia/);
  setup(a, `contemporanea`, `state.oven='casa_pietra'`);
  assert.match(a.run(`hydBoxHtml()`), /Nel forno di casa la pizza tonda/);
  setup(a, `contemporanea`, `state.oven='portatile'`);
  assert.doesNotMatch(a.run(`hydBoxHtml()`), /Nel forno di casa la pizza tonda/);
  setup(a, `canotto`, `state.flour='forte'`);
  assert.match(a.run(`hydBoxHtml()`), /A mano, oltre il 70%/);
  setup(a, `canotto`, `state.flour='forte'; state.mixer=true`);
  assert.doesNotMatch(a.run(`hydBoxHtml()`), /A mano, oltre il 70%/);
});

test(`farine di marca: acqua che segue la farina, bun ricchi e pani di semola o integrale`, () => {
  const a = app();
  const v = (style, id) => J(a.run(`prodVerdict(prodFlour(prodById('${id}'),catOf('${style}')),STYLES['${style}'])`));
  // pane integrale: con una farina bianca l'acqua scende (hydShift), ma la farina non fa quel pane
  assert.equal(v(`integrale`, `caputo-pizzeria`)[1], `non è integrale`);
  assert.equal(v(`semola`, `caputo-manitoba-oro`)[1], `non è semola`);
  assert.equal(v(`semola`, `barilla-semola`)[1], `adatta`);
  assert.equal(v(`bun`, `barilla-00`)[1], `troppo debole`);
  assert.equal(v(`bun`, `caputo-manitoba-oro`)[1], `adatta`);
  // pagnotta (68%) con l'integrale Caputo: vorrebbe il 77%, entro l'80% che regge
  assert.equal(v(`pagnotta`, `caputo-integrale`)[1], `adatta`);
  assert.equal(v(`canotto`, `caputo-pizzeria`)[1], `troppo debole`);
});

test(`niente promesse di digeribilità`, () => {
  const a = app();
  assert.doesNotMatch(JSON.stringify(a.run(`INFO.plan`)), /digeribil/);
});

// ---------- Seconda parte (9 dicembre 2026): dati dei mulini controllati sulle schede ----------

test(`curva della forza senza gradino: W 290 è medio-forte, 72 ore solo da W 350`, () => {
  const a = app();
  assert.equal(a.run(`Math.round(interp(LEVEL_W,290)*100)/100`), 2.28);
  assert.equal(a.run(`interp(LEVEL_W,310)`), 2.5);
  assert.equal(a.run(`interp(HYD_L,2.5)`), 76);
  assert.equal(a.run(`interp(HOURS_L,2.5)`), 60);
  // le ore crescono senza salti
  let prev = 12;
  for (let w = 120; w <= 380; w += 10) { const h = a.run(`interp(HOURS_L,interp(LEVEL_W,${w}))`); assert.ok(h >= prev && h - prev <= 6, `W ${w}`); prev = h; }
  // le soglie restano sulla stessa W di prima (circa 290): il mix con il 30% di Manitoba basta, con il 25% no
  for (const st of [`canotto`, `ciabatta`, `brioche`]) assert.equal(a.run(`STYLES.${st}.minLevel`), 2.25, st);
  assert.ok(a.run(`mixFlour([{k:'media',pct:70},{k:'forte',pct:30}],'pizza').level`) >= 2.25);
  assert.ok(a.run(`mixFlour([{k:'media',pct:75},{k:'forte',pct:25}],'pizza').level`) < 2.25);
  assert.equal(a.run(`methodMinLevel({method:'biga'})`), 2.25);
  assert.equal(a.run(`methodMinLevel({method:'biga',prefKind:'lunga'})`), 3);
});

test(`crusca e semola nei mix tolgono ore fisse; da sole restano quelle della categoria`, () => {
  const a = app();
  const M = (l, c) => J(a.run(`mixFlour(${JSON.stringify(l)},'${c}')`));
  assert.equal(M([{ k: `forte`, pct: 50 }, { k: `integrale`, pct: 50 }], `pane`).maxH, 42);
  assert.equal(M([{ k: `forte`, pct: 50 }, { k: `tipo1`, pct: 50 }], `pane`).maxH, 54);
  // la notte in frigo resta possibile con i mix per il pane consigliati
  for (const p of a.run(`MIX_PRESETS.pane`)) assert.ok(M(p.parts, `pane`).maxH >= 24, p.name);
  assert.equal(a.run(`FLOURS.integrale.maxH`), 24);
  assert.equal(a.run(`FLOURS.tipo1.maxH`), 48);
});

test(`acqua: la Manitoba non abbassa il pane di semola, il pane integrale a forma libera sale al massimo di 4 punti`, () => {
  const a = app();
  setup(a, `semola`, `state.flour='forte'`);
  assert.equal(a.run(`R.P.hyd`), a.run(`STYLES.semola.hyd`));
  setup(a, `semola`, `state.flour='media'`);
  assert.equal(a.run(`R.P.hyd`), a.run(`STYLES.semola.hyd`) - 3, `la farina 0 beve meno della semola`);
  setup(a, `pagnotta`, `state.flour='integrale'`);
  assert.equal(a.run(`R.P.hyd`), a.run(`STYLES.pagnotta.hyd`) + 4);
  // nello stampo il pane integrale resta al suo 75%
  setup(a, `integrale`, ``);
  assert.equal(a.run(`R.P.hyd`), a.run(`STYLES.integrale.hyd`));
  // nella pizza la Manitoba non cambia l'acqua
  setup(a, `classica`, `state.flour='forte'`);
  assert.equal(a.run(`R.P.hyd`), a.run(`STYLES.classica.hyd`));
});

test(`Petra 0102 HP: numeri dalla W dichiarata con il tetto di 48 ore, anche nella pizza`, () => {
  const a = app();
  assert.ok(a.run(`prodsFor('pizza').some(p=>p.id==='petra-0102hp')`));
  const F = J(a.run(`flourOf({style:'classica',flour:'tipo1',flourProd:'petra-0102hp'})`));
  assert.deepEqual([F.level, F.maxHyd, F.maxH, F.absorb], [2.75, 79, 48, 0]);
  setup(a, `classica`, `state.flour='tipo1'; state.flourProd='petra-0102hp'`);
  assert.equal(a.run(`R.P.hyd`), a.run(`STYLES.classica.hyd`), `nessuna acqua in più per la crusca`);
  // passando dal pane alla pizza la farina resta
  setup(a, `pagnotta`, `state.flour='tipo1'; state.flourProd='petra-0102hp'`);
  a.run(`switchStyle('classica'); state.style='classica'`);
  assert.equal(a.run(`state.flour`), `tipo1`);
  // senza il prodotto la tipo 1 da sola non è una farina per pizza
  setup(a, `pagnotta`, `state.flour='tipo1'; state.flourProd=null`);
  a.run(`switchStyle('classica'); state.style='classica'`);
  assert.equal(a.run(`state.flour`), `media`);
  // le altre tipo 1 restano con i numeri della categoria
  assert.equal(a.run(`flourOf({style:'pagnotta',flour:'tipo1',flourProd:'polselli-italiana'}).maxHyd`), a.run(`FLOURS.tipo1.maxHyd`));
});

test(`nuove farine Polselli e semola nei mix per la pizza`, () => {
  const a = app();
  const F = id => J(a.run(`flourOf({style:'classica',flour:prodById('${id}').k,flourProd:'${id}'})`));
  assert.equal(F(`polselli-classica`).maxH, 48);
  assert.equal(F(`polselli-super`).maxH, 72);
  const P = J(a.run(`MIX_PRESETS.pizza.find(p=>p.parts.some(x=>x.k==='semola'))`));
  assert.ok(P, `c'è un mix con la semola`);
  const M = J(a.run(`mixFlour(${JSON.stringify(P.parts)},'pizza')`));
  assert.ok(M.maxH < 48 && M.maxH >= 24);
  assert.equal(a.run(`FLOURS.semola.mixIn.pizza`), 30);
});

test(`obiettivo lievitazioni lunghe non penalizza la Manitoba con il piano a 24 ore`, () => {
  const a = app();
  for (const s of [`romana`, `contemporanea`, `classica`]) {
    setup(a, s, `state.plan='h24'`);
    const L = J(a.run(`flourAdvice(state,'lunga')`));
    assert.equal(L[0].k, `forte`, `${s}: Manitoba prima per 48–72 ore`);
    assert.ok(L[0].F.maxH >= 72, `${s}: regge 72 ore`);
  }
});

test(`Petra 0102 HP: assorbimento su semola/integrale e stesura mai peggiore della Manitoba`, () => {
  const a = app();
  setup(a, `semola`, `state.flour='tipo1'; state.flourProd='petra-0102hp'`);
  assert.equal(a.run(`R.P.hyd`), a.run(`STYLES.semola.hyd`), `non scende nel pane di semola`);
  setup(a, `integrale`, `state.flour='tipo1'; state.flourProd='petra-0102hp'`);
  assert.equal(a.run(`R.P.hyd`), 69, `come Manitoba e tipo 1 nello stampo integrale`);
  const petra = a.run(`cfgProfile({style:'classica',flour:'tipo1',flourProd:'petra-0102hp'}).facile`);
  const manitoba = a.run(`cfgProfile({style:'classica',flour:'forte'}).facile`);
  assert.ok(petra >= manitoba, `stesura ${petra} >= Manitoba ${manitoba}`);
});

test(`romana e teglia: nessun cornicione nei testi delle farine e niente invito a salire d'acqua nella romana`, () => {
  const a = app();
  setup(a, `romana`, `state.flour='forte'`);
  const rGoal = a.run(`goalBoxHtml()`), rNow = a.run(`flourNowHtml()`);
  assert.doesNotMatch(rGoal + rNow, /[Cc]ornicione/);
  assert.match(rNow, /mattarello/);
  assert.doesNotMatch(rNow, /puoi salire in “Quanta acqua\?”/);
  const rExp = J(a.run(`explain({k:'flour',v:'forte'},params({...state,flour:'media'}),params(state),{...state,flour:'media'}).t`)).join(` `);
  assert.doesNotMatch(rExp, /[Cc]ornicione/); assert.match(rExp, /mattarello/);
  setup(a, `teglia`, `state.flour='forte'`);
  assert.equal(a.run(`goalsFor('teglia').find(g=>g.k==='alto').name`), `Alta e piena di bolle`);
  const tGoal = a.run(`goalBoxHtml()`), tNow = a.run(`flourNowHtml()`);
  assert.doesNotMatch(tGoal + tNow, /[Cc]ornicione/);
  assert.match(tGoal, /Alta e con le bolle/);
  assert.match(tNow, /Più alta e con più bolle/);
  assert.match(tNow, /in teglia/);
  const tExtra = J(a.run(`flourEffect([{k:'forte',pct:100}],{...FLOURS.forte,maxHyd:85},state).life`)).join(` `);
  assert.match(tExtra, /interno più leggero e con più bolle/);
  assert.doesNotMatch(tExtra, /[Cc]ornicione/);
});

test(`bun: avviso tipo 1 coerente con il limite del 30% e nota sui liquidi di uova e patate`, () => {
  const a = app();
  setup(a, `bun`, `state.flour='tipo1'`);
  const w1 = J(a.run(`R.W.map(w=>w.t)`)).join(` `);
  assert.match(w1, /fino al 30%/); assert.doesNotMatch(w1, /metà con metà/);
  setup(a, `bun`, `state.flour='tipo1'; state.flourProd='petra-0102hp'`);
  const w2 = J(a.run(`R.W.filter(w=>/tipo 1/.test(w.t)).map(w=>w.t)`)).join(` `);
  assert.doesNotMatch(w2, /Manitoba/);
  assert.match(a.run(`bunCompareHtml()`), /uova.*acqua.*patate/i);
  assert.match(a.run(`pgPlan()`), /solo il latte.*uova.*patate/i);
});

test(`quanta acqua: difficoltà calibrata per integrale a forma libera, stampo e impastatrice`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.flour='integrale'`);
  assert.ok(a.run(`hydChoices(state).find(x=>x.rec).lvl`) >= 2, `integrale a forma libera al 72% a mano non è facile`);
  setup(a, `integrale`);
  assert.equal(a.run(`hydChoices(state).find(x=>x.rec).lvl`), 1, `integrale nello stampo al 75% resta facile`);
  setup(a, `canotto`, `state.flour='forte'`);
  const byHand = a.run(`hydChoices(state).find(x=>x.rec).lvl`);
  setup(a, `canotto`, `state.flour='forte'; state.mixer=true`);
  const byMixer = a.run(`hydChoices(state).find(x=>x.rec).lvl`);
  assert.ok(byMixer < byHand, `l'impastatrice abbassa la difficoltà (${byMixer} < ${byHand})`);
});

test(`testi precisi in prodVerdict e flourEffect`, () => {
  const a = app();
  const say = a.run(`prodVerdict(prodFlour(prodById('caputo-tipo1'),'pane'),STYLES.integrale)[2]`);
  assert.doesNotMatch(say, /pane bianco/);
  const life = J(a.run(`flourEffect([{k:'media',pct:100}],flourOf({style:'canotto',flour:'media',flourProd:'caputo-nuvola'}),{style:'canotto',flour:'media',flourProd:'caputo-nuvola'}).life`)).join(` `);
  assert.match(life, /serve una farina più forte o un mix con Manitoba/);
});
