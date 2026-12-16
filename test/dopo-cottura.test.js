// Dopo la cottura: difetti, consigli e nuova versione della ricetta. Si eseguono con:  node --test test/dopo-cottura.test.js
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
  const run = code => vm.runInContext(code, ctx);
  run(`const __realNow=Date.now; var __t=null; Date.now=()=>__t==null?__realNow():__t;`);
  return { run, element };
}
const day = new Date(Date.now() + 3 * 24 * H); day.setHours(10, 15, 0, 0);
const NOW = day.getTime();
function setup(a, style, pk, extra = ``) {
  a.run(`__t=${NOW}; state.style='contemporanea'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.notes={}; state.plan=null; state.prepMode='plan';
    state.room=20; state.fridge=4; ui.reviewed=false; state.link=null; state.method='diretto'; state.warm=false; state.nightOk=false; requestChange({k:'style',v:'${style}'});
    state.dinner=new Date(${NOW}+3*24*${H}); state.dinner.setHours(STYLES['${style}'].bread?19:20,30,0,0); state.plan='${pk}'; ${extra} R=compute(); rateUi={sel:[],off:new Set()};`);
}
const ctxOf = (a, checks = {}) => a.run(`({...faultCtx(),checks:${JSON.stringify(checks)}})`);
const fix = (a, sel, checks) => a.run(`(()=>{ const x={...faultCtx(),checks:${JSON.stringify(checks || {})}}; const adv=diagnose(${JSON.stringify(sel)},x); return {adv,ch:fixChanges(adv,x)}; })()`);

test(`ogni difetto di ogni categoria dà almeno un consiglio, con testi e modifiche valide`, () => {
  const a = app();
  for (const style of a.run(`Object.keys(STYLES)`)) {
    const pk = a.run(`STYLES['${style}'].bread`) ? `giornata` : `h24`;
    for (const oven of a.run(`Object.keys(OVENS).filter(k=>OVENS[k].cats.includes(catOf('${style}'))&&(!STYLES['${style}'].ovens||STYLES['${style}'].ovens.includes(k)))`)) {
      setup(a, style, pk, `state.oven='${oven}';`);
      const ids = a.run(`(FAULTS[catOf(state.style)]).map(f=>f.id)`);
      for (const checks of [{}, { proof: `oltre` }, { proof: `fermo` }]) for (const id of ids) {
        const tag = `${style} ${oven} ${id} ${JSON.stringify(checks)}`;
        const { adv, ch } = fix(a, [id], checks);
        assert.ok(adv.length >= 1, tag);
        for (const x of adv) { assert.ok(x.t && x.p, tag); assert.doesNotMatch(x.t + x.p, /undefined|NaN/, tag); }
        for (const c of ch) {
          assert.ok([`yk`, `hyd`, `oil`, `tz`, `note`].includes(c.k), tag);
          if (c.k === `note`) assert.doesNotMatch(c.txt, /undefined|NaN/, tag);
          if (c.k === `yk`) assert.ok(c.to >= .5 && c.to <= 2, tag);
        }
      }
    }
  }
});

test(`cornicione basso: con la prova del dito decide se servono meno o più lievito, senza segnali non tocca il lievito`, () => {
  const a = app();
  setup(a, `contemporanea`, `h24`);
  const yk = ch => (ch.find(c => c.k === `yk`) || {}).to;
  assert.equal(yk(fix(a, [`basso`], { proof: `oltre` }).ch), .8);
  assert.equal(yk(fix(a, [`basso`], { proof: `fermo` }).ch), 1.2);
  assert.equal(yk(fix(a, [`basso`], { frigo: `ceduto` }).ch), .8);
  assert.equal(yk(fix(a, [`basso`], {}).ch), undefined);
  // senza segnali: nota sulla prova del dito nell'appretto
  assert.ok(fix(a, [`basso`], {}).ch.some(c => c.k === `note` && c.step === `appretto`));
});

test(`segnali opposti si annullano; idratazione e olio restano nei limiti`, () => {
  const a = app();
  setup(a, `contemporanea`, `h24`);
  // "sa di lievito" (meno) e "cornicione basso" con impasto giovane (più): il lievito resta com'è
  const { ch } = fix(a, [`acida`, `basso`], { proof: `fermo` });
  assert.equal(ch.find(c => c.k === `yk`), undefined);
  // gommosa + secca: entrambe +2 d'acqua, ma al massimo +3 e mai oltre la farina
  const x = ctxOf(a);
  const h = fix(a, [`gommosa`, `secca`]).ch.find(c => c.k === `hyd`);
  if (h) { assert.ok(h.to - x.hyd <= 3); assert.ok(h.to <= Math.max(x.maxHyd, x.hyd)); }
});

test(`biga e poolish: nessuna correzione del lievito, solo consigli e note`, () => {
  const a = app();
  setup(a, `contemporanea`, `prefermento`, `state.flour='forte'; state.method='biga'; state.prefPct=100; state.prefTemp=18; state.prefHours=16;`);
  assert.ok(a.run(`!!R.pl.pref`));
  const { adv, ch } = fix(a, [`acida`, `basso`], { proof: `oltre` });
  assert.ok(adv.length);
  assert.equal(ch.find(c => c.k === `yk`), undefined);
});

test(`la correzione del lievito cambia la dose del diretto, entro i tetti, e si azzera con i valori dello stile`, () => {
  const a = app();
  for (const [style, pk] of [[`contemporanea`, `h24`], [`classica`, `giornata`], [`teglia`, `h24`], [`pagnotta`, `giornata`], [`bun`, `giornata`]]) {
    setup(a, style, pk);
    const y0 = a.run(`R.pl.yp`);
    a.run(`state.over.yk=.8; R=compute();`);
    const y1 = a.run(`R.pl.yp`);
    const cap = a.run(`STYLES['${style}'].bun?BUN_YCAP:3`);
    assert.ok(Math.abs(y1 - Math.min(cap, y0 * .8)) < 1e-9 || y0 >= cap, `${style} ${y0} → ${y1}`);
    a.run(`state.over.yk=2; R=compute();`);
    assert.ok(a.run(`R.pl.yp`) <= cap + 1e-9, style);
    a.run(`applyChange({k:'reset'}); R=compute();`);
    assert.equal(a.run(`params(state).yk`), 1, style);
  }
});

test(`applyFix: lievito moltiplicato, note aggiunte senza doppioni, originali intatti`, () => {
  const a = app();
  const r = a.run(`(()=>{ const over={hyd:65}, notes={stesura:'Mia nota.'};
    const ch=[{k:'yk',from:1,to:.8},{k:'hyd',from:65,to:67},{k:'note',step:'stesura',txt:'Non schiacciare il bordo.'},{k:'note',step:'cottura',txt:'Grill.'}];
    const f=applyFix(over,notes,ch), g=applyFix(f.over,f.notes,[{k:'note',step:'stesura',txt:'Non schiacciare il bordo.'},{k:'yk',from:.8,to:1}]);
    return {over,notes,f,g}; })()`);
  assert.equal(JSON.stringify(r.over), `{"hyd":65}`);
  assert.equal(JSON.stringify(r.notes), `{"stesura":"Mia nota."}`);
  assert.equal(JSON.stringify(r.f.over), `{"hyd":67,"yk":0.8}`);
  assert.equal(r.f.notes.stesura, `Mia nota. Non schiacciare il bordo.`);
  assert.equal(r.f.notes.cottura, `Grill.`);
  assert.equal(r.g.notes.stesura, `Mia nota. Non schiacciare il bordo.`);
  assert.equal(r.g.over.yk, undefined);
  // la correzione si accumula sulla precedente
  setup(a, `contemporanea`, `h24`, `state.over.yk=.8;`);
  assert.equal(fix(a, [`acida`]).ch.find(c => c.k === `yk`).to, .6);
});

test(`differenze tra versioni: il lievito corretto compare nella lista`, () => {
  const a = app();
  setup(a, `contemporanea`, `h24`);
  const d = a.run(`(()=>{ const s0=snap(); state.over.yk=.8; const s1=snap(); return diffCfg(s0,s1); })()`);
  assert.ok(d.some(x => x === `Lievito rispetto al calcolo: come da calcolo → −20%`), JSON.stringify(d));
});

test(`flusso completo: voto con difetti, versione 2 con le modifiche; annullando la ricetta torna com'era`, () => {
  const a = app();
  setup(a, `contemporanea`, `h24`);
  a.run(`mem.recipes=[{id:'r1',name:'Prova',created:1,versions:[{date:1,note:'',diff:[],cfg:snap(),bakes:[]}]}]; state.link={id:'r1',v:0};`);
  // simula le risposte: prova del dito "oltre" sul passaggio dell'appretto
  a.run(`cook.steps=R.steps; cook.gates=planGates(R.steps,R.pl); cook.ck={};
    for(const i in cook.gates) for(const m in cook.gates[i]) if(cook.gates[i][m].id==='proof') cook.ck[ckKey(i,m)]={st:'ok',n:1,hist:[{opt:'oltre',at:1}]};`);
  assert.equal(a.run(`cookChecks().proof`), `oltre`);
  a.run(`rateUi={sel:['basso','acida'],off:new Set()}`);
  const ch = a.run(`rateChanges(faultCtx())`);
  assert.ok(ch.some(c => c.k === `yk` && c.to < 1));
  assert.ok(a.run(`fixHtml()`).includes(`La prossima volta`));
  // annullare: torna com'era
  a.run(`fixQueue={changes:rateChanges(faultCtx()),note:'n'}; startFix();`);
  assert.ok(a.run(`state.over.yk`) < 1);
  a.run(`closeModal()`);
  assert.equal(a.run(`state.over.yk`), undefined);
  // salvare: versione 2 con la modifica e la nota precompilata
  a.run(`fixQueue={changes:rateChanges(faultCtx()),note:'Dopo la cottura'}; startFix();`);
  assert.equal(a.element(`#v-note`).value, `Dopo la cottura`);
});

test(`la scheda del voto mostra i difetti della categoria`, () => {
  const a = app();
  for (const [style, word] of [[`contemporanea`, `Cornicione basso`], [`pagnotta`, `Mollica fitta`], [`bun`, `Bassi e densi`]]) {
    setup(a, style, `giornata`);
    a.run(`renderRate()`);
    assert.ok(a.element(`#cook`).innerHTML.includes(word), style);
  }
});

test(`un consiglio per titolo; per il lievito conta la correzione più forte; una sola modifica alle dosi spuntata di base`, () => {
  const a = app();
  setup(a, `contemporanea`, `h24`);
  const { adv, ch } = fix(a, [`basso`, `pallida`], { proof: `oltre` });
  assert.equal(adv.filter(x => x.t === `Meno lievito`).length, 1);
  assert.equal(ch.find(c => c.k === `yk`).to, .8);
  a.run(`rateUi={sel:['gommosa','secca'],off:new Set()}; rateUi.off=fixDefaultOff(faultCtx());`);
  const r = a.run(`(()=>{ const all=fixAll(faultCtx()).ch, on=rateChanges(faultCtx()); return {doses:all.filter(c=>c.k!=='note').length, on:on.filter(c=>c.k!=='note').length, notes:all.filter(c=>c.k==='note').length===on.filter(c=>c.k==='note').length}; })()`);
  assert.ok(r.doses >= 2);
  assert.equal(r.on, 1);
  assert.ok(r.notes);
});

test(`proofSignal: niente falsi positivi da 24h rise=uguale o preriscaldo meta=ok; usa maglia debole, prefermento e liquido bun`, () => {
  const a = app();
  setup(a, `contemporanea`, `h24`);
  // 24 ore: "uguale" prima del frigo è normale, e prova del dito "pronto" non deve mai suggerire +20% lievito
  assert.equal(fix(a, [`basso`], { rise: `uguale`, frigo: `poco`, proof: `pronto` }).ch.find(c => c.k === `yk`), undefined);
  assert.equal(fix(a, [`basso`], { rise: `uguale` }).ch.find(c => c.k === `yk`), undefined);
  // prova del dito "meta" al preriscaldo risultata "ok" non deve suggerire più lievito
  assert.equal(fix(a, [`basso`], { proof: `meta`, proofV: `ok` }).ch.find(c => c.k === `yk`), undefined);
  // due o più attese per impasto lento segnalano comunque "under"
  assert.equal(fix(a, [`basso`], { proof: `pronto`, slowWaits: 2 }).ch.find(c => c.k === `yk`).to, 1.2);
  // segnale "over" da frigo: il testo cita il frigo, non la prova del dito
  const overFr = fix(a, [`basso`], { frigo: `ceduto` }).adv.find(x => x.t === `Meno lievito`);
  assert.match(overFr.p, /In frigo/);
  // maglia debole dai controlli compare nei consigli per strappi e pane piatto
  assert.ok(fix(a, [`strappa`], { impasto: `strappa` }).adv.some(x => x.t === `Maglia glutinica più forte`));
  setup(a, `pagnotta`, `giornata`, `state.oven='pentola';`);
  assert.ok(fix(a, [`piatto`], { pieghe: `molle` }).adv.some(x => x.t === `Maglia glutinica più forte`));
  // bun all'acqua: il consiglio su "si sono allargati" parla di acqua e non di latte
  setup(a, `bun`, `giornata`, `state.over={liq:'acqua'};`);
  const bunP = fix(a, [`piatti`], {}).adv.find(x => /meno acqua/i.test(x.t));
  assert.ok(bunP && !/latte/i.test(bunP.p), JSON.stringify(bunP));
});
