// Test per più pagnotte, più teglie, tempi di divisione e cottura insieme/a turni.
// Si eseguono con:  node --test test/cotture-multiple.test.js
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
  return { run, element };
}

function setup(a, style, extra = ``) {
  a.run(`state.style='contemporanea'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.plan=null; state.prepMode='plan'; state.bakeTogether=null; state.n=1; state.tn=1; state.tw=30; state.th=40;
    ui.reviewed=false; state.link=null; requestChange({k:'style',v:'${style}'});
    state.dinner=new Date(Date.now()+5*24*H); state.dinner.setHours(20,0,0,0); state.room=20; ${extra} R=compute();`);
  return a.run(`R`);
}

test(`due pagnotte da 900 g: dosi, tempi di formatura e cottura insieme o una per volta`, () => {
  const a = app();
  const one = setup(a, `pagnotta`, `state.n=1; state.oven='casa_teglia'; state.plan='h24';`);
  const twoTog = setup(a, `pagnotta`, `state.n=2; state.oven='casa_teglia'; state.plan='h24';`);
  const twoSeq = setup(a, `pagnotta`, `state.n=2; state.oven='casa_teglia'; state.plan='h24'; state.bakeTogether=false;`);

  // dosi raddoppiate
  assert.equal(twoTog.I.n, 2);
  assert.equal(twoTog.I.piece, 900);
  assert.ok(twoTog.I.flour >= one.I.flour * 1.95 && twoTog.I.flour <= one.I.flour * 2.05);

  // formatura aumenta da 15 min (1 pane) a 20 min (2 pani)
  const f1 = one.pl.phases.find(p => p[0] === `formatura`)[1];
  const f2 = twoTog.pl.phases.find(p => p[0] === `formatura`)[1];
  assert.equal(Math.round(f1 * 60), 15);
  assert.equal(Math.round(f2 * 60), 20);

  // su teglia di casa di base cuociono insieme (1 infornata, +4 min per due pagnotte grandi, 15 min incisione)
  assert.equal(twoTog.pl.bk.batches, 1);
  assert.equal(twoTog.pl.bk.together, true);
  assert.equal(twoTog.pl.bk.per, one.pl.bk.per + 4);
  assert.equal(twoTog.pl.stesDur, 15);
  assert.ok(twoTog.W.some(w => /4–5 cm di spazio/.test(w.t)));

  // scegliendo "un pane per volta": 2 infornate, inizio cottura anticipato e tabella infornate
  assert.equal(twoSeq.pl.bk.batches, 2);
  assert.equal(twoSeq.pl.bk.together, false);
  assert.equal(twoSeq.pl.bk.total, 2 * twoSeq.pl.bk.per + twoSeq.pl.bk.gap);
  assert.ok(twoSeq.pl.cottStart < twoTog.pl.cottStart);
  assert.equal(twoSeq.pl.stesDur, 10);
  const cott = twoSeq.steps.find(s => s.key === `cottura`);
  assert.match(cott.body, /1ª infornata/);
  assert.match(cott.body, /2ª infornata/);
  assert.ok(twoSeq.W.some(w => /un pane per volta/.test(w.t)));
});

test(`due pagnotte da 900 g: pietra/acciaio, pentola e forno a legna`, () => {
  const a = app();
  // su pietra o acciaio due pagnotte grandi (>= 700 g) di base cuociono una per volta (gap 10 min)
  const stoneDef = setup(a, `pagnotta`, `state.n=2; state.oven='casa_pietra'; state.plan='h24';`);
  assert.equal(stoneDef.pl.bk.batches, 2);
  assert.equal(stoneDef.pl.bk.together, false);
  assert.equal(stoneDef.pl.bk.gap, 10);

  // ma l'utente può dire che nella sua pietra ci stanno insieme
  const stoneTog = setup(a, `pagnotta`, `state.n=2; state.oven='casa_pietra'; state.plan='h24'; state.bakeTogether=true;`);
  assert.equal(stoneTog.pl.bk.batches, 1);
  assert.equal(stoneTog.pl.bk.together, true);

  // in pentola di ghisa resta sempre un pane per volta, anche se bakeTogether=true
  const pot = setup(a, `pagnotta`, `state.n=2; state.oven='pentola'; state.plan='h24'; state.bakeTogether=true;`);
  assert.equal(pot.pl.bk.batches, 2);
  assert.equal(pot.pl.bk.together, false);
  assert.equal(a.run(`bakeOptInfo(state).canTogether`), false);

  // nel forno a legna di base entrano insieme
  const wood = setup(a, `pagnotta`, `state.n=2; state.oven='legna'; state.plan='h24';`);
  assert.equal(wood.pl.bk.batches, 1);
  assert.equal(wood.pl.bk.together, true);
});

test(`due teglie da 37×37: dosi, staglio, cottura una per volta vs insieme e limiti del forno`, () => {
  const a = app();
  const one = setup(a, `teglia`, `state.tw=37; state.th=37; state.tn=1; state.oven='casa_teglia'; state.plan='h24';`);
  const twoSeq = setup(a, `teglia`, `state.tw=37; state.th=37; state.tn=2; state.oven='casa_teglia'; state.plan='h24';`);
  const twoTog = setup(a, `teglia`, `state.tw=37; state.th=37; state.tn=2; state.oven='casa_teglia'; state.plan='h24'; state.bakeTogether=true;`);

  // dosi per 2 teglie 37×37
  assert.equal(twoSeq.I.n, 2);
  assert.equal(Math.round(twoSeq.I.piece), Math.round(37 * 37 * 0.55));
  assert.ok(twoSeq.I.flour >= one.I.flour * 1.95 && twoSeq.I.flour <= one.I.flour * 2.05);

  // staglio aumenta da 15 min (1 teglia) a 20 min (2 teglie) e testi al plurale
  assert.equal(Math.round(one.pl.phases.find(p => p[0] === `staglio`)[1] * 60), 15);
  assert.equal(Math.round(twoSeq.pl.phases.find(p => p[0] === `staglio`)[1] * 60), 20);
  assert.match(twoSeq.steps.find(s => s.key === `staglio`).title, /dividi e forma le palle/i);
  assert.match(twoSeq.steps.find(s => s.key === `appretto`).body, /le palle coperte/);

  // casa_teglia di base: una per volta (2 infornate, 3 min pausa)
  assert.equal(twoSeq.pl.bk.batches, 2);
  assert.equal(twoSeq.pl.bk.together, false);
  assert.equal(twoSeq.pl.bk.gap, 3);
  assert.equal(twoSeq.pl.bk.total, 2 * twoSeq.pl.bk.per + 3);
  assert.equal(twoSeq.pl.stesDur, 30);
  const cottSeq = twoSeq.steps.find(s => s.key === `cottura`);
  assert.equal(cottSeq.end - cottSeq.start, twoSeq.pl.bk.total * MIN);
  assert.match(cottSeq.body, /1ª infornata/);
  assert.match(cottSeq.body, /2ª infornata/);
  assert.ok(twoSeq.W.some(w => /2 infornate/.test(w.t)));

  // insieme su due ripiani: 1 infornata, +4 min cottura, 35 min stesura, istruzioni di scambio ripiani
  assert.equal(twoTog.pl.bk.batches, 1);
  assert.equal(twoTog.pl.bk.together, true);
  assert.equal(twoTog.pl.bk.per, one.pl.bk.per + 4);
  assert.equal(twoTog.pl.stesDur, 35);
  const cottTog = twoTog.steps.find(s => s.key === `cottura`);
  assert.equal(cottTog.end - cottTog.start, twoTog.pl.bk.per * MIN);
  assert.match(cottTog.body, /due ripiani/);
  assert.doesNotMatch(cottTog.body, /2ª infornata/);

  // fornetto e forno portatile: sempre 1 teglia per volta, anche con bakeTogether=true
  for (const ov of [`fornetto`, `portatile`]) {
    const r = setup(a, `teglia`, `state.tw=37; state.th=37; state.tn=2; state.oven='${ov}'; state.plan='h24'; state.bakeTogether=true;`);
    assert.equal(r.pl.bk.batches, 2, ov);
    assert.equal(r.pl.bk.together, false, ov);
    assert.equal(a.run(`bakeOptInfo(state).canTogether`), false, ov);
  }

  // forno a legna: di base insieme, ma l'utente può scegliere una per volta
  const woodTog = setup(a, `teglia`, `state.tw=37; state.th=37; state.tn=2; state.oven='legna'; state.plan='h24';`);
  assert.equal(woodTog.pl.bk.batches, 1);
  assert.equal(woodTog.pl.bk.together, true);
  const woodSeq = setup(a, `teglia`, `state.tw=37; state.th=37; state.tn=2; state.oven='legna'; state.plan='h24'; state.bakeTogether=false;`);
  assert.equal(woodSeq.pl.bk.batches, 2);
  assert.equal(woodSeq.pl.bk.together, false);
});

test(`bun su più teglie: scelta insieme (ventilato) o una teglia per volta`, () => {
  const a = app();
  const seq = setup(a, `bun`, `state.n=12; state.oven='casa_teglia'; state.plan='giornata';`);
  const tog = setup(a, `bun`, `state.n=12; state.oven='casa_teglia'; state.plan='giornata'; state.bakeTogether=true;`);
  assert.equal(seq.pl.bk.batches, 2);
  assert.equal(tog.pl.bk.batches, 1);
  assert.equal(tog.pl.bk.perTray, 9);
  assert.equal(tog.pl.bk.trays, 2);
  assert.equal(tog.pl.bk.T1, 170);
  assert.equal(tog.pl.bk.per, seq.pl.bk.per + 2);
  assert.equal(Math.round(seq.pl.phases.find(p => p[0] === `formatura`)[1] * 60), 20);
  assert.match(tog.pl.bk.pre, /ventilato/);
  assert.match(tog.pl.bk.how, /170 °C ventilato/);
  assert.match(tog.steps.find(s => s.key === `formatura`).body, /Ne entrano 9 per teglia: prepara 2 teglie/);
  const rd = a.run(`readyList(R)`);
  const tr = rd.tools.find(t => t.id === `teglia`);
  assert.match(tr.name, /2 teglie/);
  assert.match(tr.note, /9 panini per teglia/);
});

test(`cambio forno azzera bakeTogether e la conferma mostra le infornate`, () => {
  const a = app();
  setup(a, `pagnotta`, `state.n=2; state.oven='casa_teglia'; state.bakeTogether=true; ui.reviewed=true;`);
  a.run(`requestChange({k:'oven',v:'pentola'});`);
  const m = a.element(`#modal`).innerHTML;
  assert.match(m, /2 infornate ×/);
  a.run(`applyChange({k:'oven',v:'casa_pietra'});`);
  assert.equal(a.run(`state.bakeTogether`), null);
});

test(`interfaccia Quantità, Forno, Piano e salvataggio di bakeTogether`, () => {
  const a = app();
  // con 1 pagnotta nessun selettore di cottura multipla
  setup(a, `pagnotta`, `state.n=1; state.oven='casa_teglia';`);
  a.run(`ui.page=PG.quantita; renderAll();`);
  assert.doesNotMatch(a.element(`#page`).innerHTML, /data-bake-tog/);

  // con 2 pagnotte su casa_teglia il selettore appare in Quantità e in Forno
  setup(a, `pagnotta`, `state.n=2; state.oven='casa_teglia';`);
  a.run(`ui.page=PG.quantita; renderAll();`);
  assert.match(a.element(`#page`).innerHTML, /data-bake-tog="0"/);
  assert.match(a.element(`#page`).innerHTML, /data-bake-tog="1"/);
  a.run(`ui.page=PG.forno; renderAll();`);
  assert.match(a.element(`#page`).innerHTML, /data-bake-tog="0"/);

  // con 2 pagnotte in pentola niente pulsanti, ma spiegazione
  setup(a, `pagnotta`, `state.n=2; state.oven='pentola';`);
  a.run(`ui.page=PG.forno; renderAll();`);
  assert.doesNotMatch(a.element(`#page`).innerHTML, /data-bake-tog/);
  assert.match(a.element(`#page`).innerHTML, /un pane per volta/);

  // con 2 teglie 37×37 in casa_acciaio: selettore in Quantità e Forno, piano e lista Prima di partire senza errori
  setup(a, `teglia`, `state.tw=37; state.th=37; state.tn=2; state.oven='casa_acciaio';`);
  a.run(`ui.page=PG.quantita; renderAll();`);
  assert.match(a.element(`#page`).innerHTML, /Una per volta \(2 infornate\)/);
  assert.match(a.element(`#page`).innerHTML, /Insieme su due ripiani/);
  a.run(`ui.page=LAST; renderAll();`);
  assert.match(a.element(`#out`).innerHTML, /2 teglie 37×37 cm/);
  assert.match(a.element(`#out`).innerHTML, /2 infornate/);

  // persistenza in mem.last e cookCfg (e compatibilità con vecchi salvataggi senza bakeTogether)
  a.run(`state.bakeTogether=true; rememberForm();`);
  assert.equal(a.run(`mem.last.bakeTogether`), true);
  assert.equal(a.run(`cookCfg().bakeTogether`), true);
  a.run(`const old={cfg:cookCfg(),t0:Date.now(),done:[true]}; delete old.cfg.bakeTogether; state.bakeTogether=null;`);
  assert.equal(a.run(`sameCookCfg(old)`), true);
});
