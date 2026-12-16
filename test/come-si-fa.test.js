// Test delle animazioni "come si fa" (HOW, howScenes). Si eseguono con:  node --test test/come-si-fa.test.js
// Come test/pane.test.js, eseguo motore e interfaccia di index.html con un DOM minimo.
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

function app(data = new Map(), sess = new Map()) {
  const elements = new Map();
  const element = key => {
    if (!elements.has(key)) elements.set(key, {
      innerHTML: ``, hidden: false, value: ``, dataset: {}, className: ``, textContent: ``,
      addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
      setAttribute() {}, focus() {}, scrollIntoView() {}, classList: { add() {}, remove() {}, toggle() {} }
    });
    return elements.get(key);
  };
  const ctx = vm.createContext({
    document: { querySelector: element, addEventListener() {}, body: element(`body`), activeElement: { matches: () => false },
      createElement: () => ({ textContent: ``, set innerHTML(h) { this.textContent = h.replace(/<[^>]+>/g, ``); } }) },
    window: { addEventListener() {}, scrollTo() {} },
    navigator: {}, location: { pathname: `/`, search: ``, hash: `` }, history: { replaceState() {} },
    localStorage: { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k), removeItem: k => data.delete(k) },
    sessionStorage: { setItem: (k, v) => sess.set(k, v), getItem: k => sess.get(k), removeItem: k => sess.delete(k) },
    setInterval() {}, clearInterval() {}, setTimeout() {}, console
  });
  vm.runInContext(scripts[0] + scripts[1].split(`/* ---------- avvio ---------- */`)[0], ctx);
  const run = code => vm.runInContext(code, ctx);
  return { run, element, data, sess };
}
const BUNS = [`bun`, `potato_roll`, `brioche`, `bun_olio`];
// panini pronti a 5 giorni da adesso alle 13: lontano dalla notte e sempre raggiungibile

function plan(a, style, extra = ``) {
  a.run(`state.style='contemporanea'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.plan=null; state.prepMode='plan'; state.n=4;
    ui.reviewed=false; state.link=null; state.method='diretto'; requestChange({k:'style',v:'${style}'});
    state.dinner=new Date(Date.now()+5*24*H); state.dinner.setHours(20,0,0,0); ${extra} R=compute();`);
  return a.run(`R`);
}
const sceneOk = (svg) => /^<svg class="hw" viewBox="0 0 200 140"/.test(svg) && !/undefined|NaN/.test(svg);

test(`ogni passaggio di ogni stile, forno e metodo ha la sua animazione`, () => {
  const a = app();
  const styles = a.run(`Object.keys(STYLES)`);
  const ovens = a.run(`Object.keys(OVENS)`);
  let seen = new Set();
  for (const style of styles) for (const oven of ovens) for (const mixer of [false, true]) for (const plan24 of [`giornata`, `h24`]) {
    if (!a.run(`OVENS['${oven}'].cats.includes(catOf('${style}'))&&(!STYLES['${style}'].ovens||STYLES['${style}'].ovens.includes('${oven}'))`)) continue;
    const R = plan(a, style, `state.oven='${oven}'; state.mixer=${mixer}; state.plan='${plan24}';`);
    if (R.none) continue;
    for (const s of a.run(`R.steps.map(s=>s.key)`)) {
      const sc = a.run(`howScenes('${s}',howCtx())`);
      assert.ok(sc.length > 0, `${style} ${oven}: manca l'animazione per ${s}`);
      for (const [svg, cap] of sc) { assert.ok(sceneOk(svg), `${style} ${oven} ${s}: disegno non valido`); assert.ok(cap.length > 20); }
      seen.add(s.replace(/\d+$/, ``));
    }
  }
  for (const k of [`impasto`, `puntata`, `pieghe`, `staglio`, `formatura`, `frigo`, `appretto`, `preriscaldo`, `stesura`, `cottura`, `incisione`, `raffreddamento`, `tangzhong`]) assert.ok(seen.has(k), `non provato: ${k}`);
});

test(`biga e poolish: prefermento, maturazione e frigo hanno l'animazione`, () => {
  const a = app();
  for (const m of [`biga`, `poolish`]) {
    const R = plan(a, `contemporanea`, `state.oven='portatile'; state.method='${m}'; state.prefPct=${m === `biga` ? 100 : 30};`);
    if (R.none) continue;
    for (const s of a.run(`R.steps.map(s=>s.key)`)) assert.ok(a.run(`howScenes('${s}',howCtx()).length`) > 0, `${m}: manca ${s}`);
  }
  // biga in frigo: entra, riposa, esce
  for (const dir of [`in`, `rest`, `out`]) assert.ok(sceneOk(a.run(`HOW.fridge(howCtx(),'${dir}')`)));
});

test(`cucina e piano mostrano i gesti e come deve venire il prodotto`, () => {
  const a = app();
  plan(a, `contemporanea`, `state.oven='portatile';`);
  a.run(`ui.page=LAST; renderAll();`);
  const out = a.element(`#out`).innerHTML;
  assert.match(out, /Guarda come si fa/);
  assert.match(out, /macchie scure “leopardate”/);
  // prima della stesura c'è la prova del dito: la segno come saltata per vedere il passaggio
  a.run(`openCook(); cook.i=R.steps.findIndex(s=>s.key==='stesura'); Object.assign(ckRec(cook.i,'before',true),{st:'ok',res:{skip:true}}); renderCook();`);
  const ck = a.element(`#cook`).innerHTML;
  assert.match(ck, /class="how"/);
  assert.match(ck, /senza toccare il bordo/);
  a.run(`cook.i=R.steps.findIndex(s=>s.key==='cottura'); renderCook();`);
  assert.match(a.element(`#cook`).innerHTML, /Come deve venire/);
  a.run(`closeCook();`);
  // il forno cambia il disegno: più macchie nel forno a legna che nel forno di casa con la teglia
  const spots = o => (a.run(`ART.style('classica','${o}')`).match(/var\(--a-char\)/g) || []).length;
  assert.ok(spots(`legna`) > spots(`casa_pietra`));
  assert.ok(spots(`casa_pietra`) > spots(`casa_teglia`));
});

test(`ogni passaggio di ogni stile, forno e metodo ha il video YouTube con inizio e fine`, () => {
  const a = app();
  const styles = a.run(`Object.keys(STYLES)`);
  const ovens = a.run(`Object.keys(OVENS)`);
  const vidOk = v => v && /^[A-Za-z0-9_-]{11}$/.test(v.id) && Number.isInteger(v.t) && v.t >= 0 && Number.isInteger(v.e) && v.e - v.t >= 20 && v.lbl.length > 10 && v.who.length > 1;
  const used = new Set();
  const checkSteps = (label) => {
    for (const s of a.run(`R.steps.map(s=>s.key)`)) {
      const v = a.run(`howVideo('${s}',howCtx())`);
      assert.ok(vidOk(v), `${label}: video mancante o non valido per ${s}`);
      const url = a.run(`ytUrl(howVideo('${s}',howCtx()))`);
      assert.match(url, /^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}(&t=\d+s)?$/);
      const emb = a.run(`ytEmbedUrl(howVideo('${s}',howCtx()))`);
      assert.match(emb, /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}\?start=\d+&end=\d+&autoplay=1&rel=0&modestbranding=1&playsinline=1$/);
      used.add(`${v.id}@${v.t}-${v.e}`);
    }
  };
  for (const style of styles) for (const oven of ovens) for (const mixer of [false, true]) for (const plan24 of [`giornata`, `h24`]) {
    if (!a.run(`OVENS['${oven}'].cats.includes(catOf('${style}'))&&(!STYLES['${style}'].ovens||STYLES['${style}'].ovens.includes('${oven}'))`)) continue;
    const R = plan(a, style, `state.oven='${oven}'; state.mixer=${mixer}; state.plan='${plan24}';`);
    if (!R.none) checkSteps(`${style} ${oven} ${mixer} ${plan24}`);
    if (a.run(`catOf('${style}')==='bun'||'${style}'==='cassetta'`)) {
      const Rt = plan(a, style, `state.oven='${oven}'; state.mixer=${mixer}; state.plan='${plan24}'; state.over={tz:true};`);
      if (!Rt.none) checkSteps(`${style} ${oven} tz`);
    }
  }
  // pane molto bagnato di grano tenero: laminazione e pieghe a bobina
  for (const mixer of [false, true]) {
    const R = plan(a, `pagnotta`, `state.flour='forte'; state.oven='pentola'; state.mixer=${mixer}; state.plan='h24'; state.over={hyd:76};`);
    assert.ok(!R.none, `pagnotta 76%`);
    checkSteps(`pagnotta 76% mixer=${mixer}`);
  }
  // giornata molto stretta con impastatrice (senza autolisi) -> impasto_mixer
  {
    const R = plan(a, `classica`, `state.oven='casa_acciaio'; state.mixer=true; state.plan='giornata'; state.prepMode='now'; state.dinner=new Date(Date.now()+4*H);`);
    if (!R.none) checkSteps(`giornata stretta mixer senza autolisi`);
  }
  for (const m of [`biga`, `poolish`]) for (const mixer of [false, true]) {
    const R = plan(a, `contemporanea`, `state.flour='forte'; state.oven='portatile'; state.mixer=${mixer}; state.method='${m}'; state.prefPct=${m === `biga` ? 100 : 30}; state.prefTemp=${m === `biga` ? 18 : 20}; state.prefHours=${m === `biga` ? 16 : 12};`);
    assert.ok(!R.none, `prefermento ${m} mixer=${mixer} deve generare un piano`);
    checkSteps(`prefermento ${m} mixer=${mixer}`);
  }
  // tutti gli slot definiti in HOW_VID devono essere effettivamente usati
  for (const [k, v] of Object.entries(a.run(`HOW_VID`))) {
    assert.ok(vidOk(v), `HOW_VID.${k} non valido`);
    assert.ok(used.has(`${v.id}@${v.t}-${v.e}`), `HOW_VID.${k} non raggiunto da nessun piano`);
  }
});

test(`video adattati a strumento, stile, forma, forno e metodo con player interno`, () => {
  const a = app();
  const vidFor = (style, extra, key) => { plan(a, style, extra); return a.run(`howVideo('${key}',howCtx())`); };
  // autolisi e impasto cambiano tra a mano e impastatrice
  const autMano = vidFor(`contemporanea`, `state.mixer=false;`, `autolisi`);
  const autMix = vidFor(`contemporanea`, `state.mixer=true;`, `autolisi`);
  assert.notEqual(autMano.id, autMix.id);
  const bunMano = vidFor(`bun`, `state.mixer=false;`, `impasto`);
  const bunMix = vidFor(`bun`, `state.mixer=true;`, `impasto`);
  assert.notEqual(bunMano.id, bunMix.id);
  const bigaMano = vidFor(`contemporanea`, `state.flour='forte'; state.mixer=false; state.method='biga'; state.prefPct=100; state.prefTemp=18; state.prefHours=16;`, `impasto`);
  const bigaMix = vidFor(`contemporanea`, `state.flour='forte'; state.mixer=true; state.method='biga'; state.prefPct=100; state.prefTemp=18; state.prefHours=16;`, `impasto`);
  assert.notEqual(bigaMano.id, bigaMix.id);
  // stesura diversa tra napoletana, romana e teglia
  const vNap = vidFor(`contemporanea`, `state.oven='portatile';`, `stesura`);
  const vRom = vidFor(`romana`, `state.oven='portatile';`, `stesura`);
  const vTeg = vidFor(`teglia`, `state.oven='casa_acciaio';`, `stesura`);
  assert.notEqual(vNap.id, vRom.id);
  assert.notEqual(vNap.id, vTeg.id);
  assert.notEqual(vRom.id, vTeg.id);
  // formatura diversa per i pani; il pugliese a cavallo segnala il video in inglese
  const vCia = vidFor(`ciabatta`, `state.oven='casa_pietra';`, `formatura`);
  const vMaf = vidFor(`siciliano`, `state.oven='casa_pietra';`, `formatura`);
  const vPug = vidFor(`pugliese`, `state.oven='casa_pietra';`, `formatura`);
  assert.notEqual(vCia.id, vMaf.id);
  assert.equal(vPug.en, true);
  assert.match(a.run(`howHtml('formatura')`), /class="hw-lang"/);
  // piano (aperto) e modalità cucina mostrano il pulsante inline con intervallo inizio-fine
  plan(a, `contemporanea`, `state.oven='portatile';`);
  a.run(`howOpen.add('stesura'); ui.page=LAST; renderAll();`);
  const out = a.element(`#out`).innerHTML;
  assert.match(out, /class="how-v" data-vid="stesura_tonda"/);
  assert.match(out, /8:38–10:40/);
  a.run(`openCook(); cook.i=R.steps.findIndex(s=>s.key==='stesura'); Object.assign(ckRec(cook.i,'before',true),{st:'ok',res:{skip:true}}); renderCook();`);
  const ck = a.element(`#cook`).innerHTML;
  assert.match(ck, /class="how-v" data-vid="stesura_tonda"/);
  // il player inline usa youtube-nocookie con start, end, playsinline e pulsante Chiudi/Riguarda
  const pl = a.run(`howVidPlayerHtml(HOW_VID.stesura_tonda,'stesura_tonda')`);
  assert.match(pl, /https:\/\/www\.youtube-nocookie\.com\/embed\/A4Qy6YWGNuc\?start=518&end=640&autoplay=1&rel=0&modestbranding=1&playsinline=1/);
  assert.match(pl, /referrerpolicy="strict-origin-when-cross-origin"/);
  assert.match(pl, /si ferma da solo/);
  assert.match(pl, /data-vid-replay="stesura_tonda"/);
  assert.match(pl, /data-vid-close="stesura_tonda"/);
  a.run(`closeCook(); howOpen.clear();`);
});

test(`aprire un video su smartphone e ricaricare la scheda non perde ricetta, note, pagina né passaggio`, () => {
  // 1) sul Piano (prima di avviare la modalità cucina), con idratazione personalizzata, nota e "Guarda come si fa" aperto
  const a = app();
  plan(a, `contemporanea`, `state.oven='portatile'; state.over={hyd:72}; state.notes={stesura:'poca semola'}; ui.page=LAST; ui.reached=LAST; ui.reviewed=true; howOpen.add('stesura'); document.querySelector('#cook').hidden=true;`);
  const dinner = a.run(`+state.dinner`);
  a.run(`saveView();`);
  const b = app(a.data, a.sess);
  b.run(`restoreView(); R=compute();`);
  assert.equal(b.run(`ui.page`), b.run(`LAST`));
  assert.equal(b.run(`state.over.hyd`), 72);
  assert.equal(b.run(`state.notes.stesura`), `poca semola`);
  assert.equal(b.run(`+state.dinner`), dinner);
  assert.equal(b.run(`howOpen.has('stesura')`), true);
  // 2) in modalità cucina (anteprima non ancora avviata): il ricaricamento riapre sullo stesso passaggio
  a.run(`openCook(); cook.i=2; saveView();`);
  const c = app(a.data, a.sess);
  c.run(`const v=restoreView(); R=compute(); if(v&&v.cook){ openCook(); cook.i=v.cookI; renderCook(); }`);
  assert.equal(c.run(`document.querySelector('#cook').hidden`), false);
  assert.equal(c.run(`cook.i`), 2);
});
