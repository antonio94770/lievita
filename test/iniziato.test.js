// Partire tardi per una notte in frigo e riprendere un impasto già iniziato. Si eseguono con:  node --test test/iniziato.test.js
// Stesso DOM minimo di test/ripresa.test.js, con l'orologio spostabile.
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

function app(data = new Map(), clock = { v: 0 }) {
  const elements = new Map();
  const element = key => {
    if (!elements.has(key)) elements.set(key, {
      innerHTML: ``, hidden: false, value: ``, dataset: {}, className: ``, textContent: ``,
      addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
      setAttribute() {}, focus() {}, scrollIntoView() {}, classList: { add() {}, remove() {}, toggle() {} }
    });
    return elements.get(key);
  };
  const RD = Date;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + clock.v); } static now() { return RD.now() + clock.v; } }
  const ctx = vm.createContext({
    Date: FD,
    document: { querySelector: element, addEventListener() {}, body: element(`body`), activeElement: { matches: () => false },
      createElement: () => ({ textContent: ``, set innerHTML(h) { this.textContent = h.replace(/<[^>]+>/g, ``); } }) },
    window: { addEventListener() {}, scrollTo() {} },
    navigator: {}, location: { pathname: `/`, search: ``, hash: `` }, history: { replaceState() {} },
    localStorage: { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k), removeItem: k => data.delete(k) },
    setInterval() { return 1; }, clearInterval() {}, setTimeout() {}, console
  });
  vm.runInContext(scripts[0] + scripts[1].split(`/* ---------- avvio ---------- */`)[0], ctx);
  return { run: code => vm.runInContext(code, ctx), element, data, clock };
}
// "adesso": tra tre giorni alle hh (l'orologio dell'app si sposta lì)
function at(a, hh, dayAdd = 3) {
  const d = new Date(Date.now() + dayAdd * 24 * H); d.setHours(0, 0, 0, 0);
  const t = d.getTime() + hh * H;
  a.clock.v = t - Date.now();
  return t;
}
function setup(a, style, extra = ``) {
  a.run(`state.method='diretto'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.plan=null; state.prepMode='plan'; state.n=1;
    state.room=20; state.fridge=4; state.nightOk=false; state.warm=false; ui.reviewed=false; state.link=null; requestChange({k:'style',v:'${style}'}); ${extra}`);
}
const plan = (a, pk, dinner) => a.run(`state.dinner=new Date(${dinner}); state.plan='${pk}'; R=compute(); R`);

test(`pagnotta per domani alle 16 partendo alle 20:30: notte in frigo, pieghe entro le 23`, () => {
  for (const room of [16, 18, 20, 22, 24]) for (const mode of [`plan`, `now`]) {
    const a = app(), now = at(a, 20.5), dinner = now - 20.5 * H + 24 * H + 16 * H, tag = `${room} °C, ${mode}`;
    setup(a, `pagnotta`, `state.oven='pentola'; state.room=${room}; state.prepMode='${mode}';`);
    const R = plan(a, `h24`, dinner);
    assert.equal(R.pk, `h24`, `${tag}: ${R.plans.h24.reason}`);
    const pl = R.pl, fr = pl.phases.find(p => p[0] === `frigo`);
    assert.ok(fr && fr[1] >= 8 - 1e-9, `${tag}: frigo ${fr && fr[1]}`);
    assert.ok(pl.begin >= now && pl.begin - now <= 15 * MIN, `${tag}: si parte subito`);
    // pieghe e puntata finiscono entro le 23 (l'orologio va avanti di qualche millisecondo: si parte alle 20:45)
    assert.ok(R.steps.find(s => s.key === `frigo`).start <= now - 20.5 * H + 23.25 * H, tag);
    assert.ok(R.steps.filter(s => /^pieghe/.test(s.key)).every(s => s.end <= now - 20.5 * H + 23 * H), tag);
    assert.ok(R.steps.find(s => s.key === `raffreddamento`).end === dinner, tag);
    assert.ok(R.I.ypct > 0.3 && R.I.ypct < 1.5, `${tag}: lievito ${R.I.ypct}`);
    assert.match(pl.shiftNote, /il frigo dura/);
  }
});

test(`partendo tardi la puntata si accorcia al massimo di mezz'ora; dopo mezzanotte no`, () => {
  const a = app(), now = at(a, 20.5), dinner = now - 20.5 * H + 40 * H;
  setup(a, `pagnotta`, `state.oven='pentola'; state.prepMode='now';`);
  const pl = plan(a, `h24`, dinner).pl;
  assert.equal(pl.phases[1][0], `puntata`);
  assert.ok(pl.phases[1][1] >= 1.5 - 1e-9 && pl.phases[1][1] < 2, `puntata ${pl.phases[1][1]}`);
  assert.match(pl.shiftNote, /così finisci prima \(alle 23:10\)|entro le 23/);
  // alle 22:30 le pieghe finirebbero dopo mezzanotte: niente notte in frigo
  const b = app(); at(b, 22.5);
  setup(b, `pagnotta`, `state.oven='pentola'; state.prepMode='now';`);
  assert.equal(plan(b, `h24`, dinner).plans.h24.ok, false);
  // alle 21:15 (o 21:30, al quarto d'ora) si accettano le pieghe tra le 23 e mezzanotte, con l'avviso
  const c = app(); at(c, 21.25);
  setup(c, `pagnotta`, `state.oven='pentola'; state.prepMode='now';`);
  const Rc = plan(c, `h24`, dinner);
  assert.equal(Rc.pk, `h24`, Rc.plans.h24.reason);
  assert.ok(Rc.W.some(w => /cadono di notte/.test(w.t)));
});

test(`pizza per domani sera partendo alle 21: la notte in frigo basta di 8 ore`, () => {
  const a = app(), now = at(a, 21), dinner = now - 21 * H + 24 * H + 13 * H;
  setup(a, `contemporanea`, `state.n=4;`);
  const R = plan(a, `h24`, dinner);
  assert.equal(R.pk, `h24`, R.plans.h24.reason);
  assert.ok(R.pl.fridgeH >= 8 - 1e-9 && R.pl.fridgeH < 12, `frigo ${R.pl.fridgeH}`);
  // la 48 ore non scende a una sola notte
  assert.equal(R.plans.h48.ok, false);
});

test(`ho già iniziato a impastare: il piano parte dall'ora indicata`, () => {
  const a = app(), now = at(a, 20.5), t0 = now - 20.5 * H, started = t0 + 19.5 * H;
  setup(a, `pagnotta`, `state.oven='pentola'; requestChange({k:'prepMode',v:'started'}); state.prepFrom=${started};`);
  // "Ho già iniziato" è la terza scelta della pagina Quando, con la fase "impasto"
  assert.equal(a.run(`orgOf(state.prepMode)`), `midway`);
  assert.equal(a.run(`midPhase(state)`), null);
  const R = plan(a, `h24`, t0 + 40 * H);
  assert.equal(R.pk, `h24`, R.plans.h24.reason);
  assert.equal(R.pl.mixStart, started);
  assert.equal(R.steps.find(s => s.key === `impasto`).start, started);
  assert.match(R.pl.shiftNote, /Hai iniziato a impastare/);
  // il frigo si allunga se si è iniziato prima, entro il 135%
  const early = a.run(`state.prepFrom=${t0 + 14 * H}; R=compute(); R`);
  assert.equal(early.pl.mixStart, t0 + 14 * H, early.plans.h24.reason);
  // troppo presto o troppo tardi per quell'ora: il motivo
  assert.match(a.run(`state.prepFrom=${t0 + 2 * H}; buildPlan('h24',params(state),state,Date.now()).reason`), /frigo durerebbe/);
  // in giornata: l'ora più tarda possibile partendo da lì
  a.run(`state.prepFrom=${t0 + 9.5 * H}; state.dinner=new Date(${t0 + 16 * H});`);
  const g = a.run(`buildPlan('giornata',params(state),state,Date.now())`);
  assert.equal(g.ok, true, g.reason);
  assert.equal(g.mixStart, t0 + 9.5 * H);
  a.run(`state.dinner=new Date(${t0 + 23 * H});`);
  assert.match(a.run(`buildPlan('giornata',params(state),state,Date.now()).reason`), /al più tardi/);
  // nel futuro, o con biga e poolish: no
  assert.match(a.run(`state.prepFrom=${now + H}; buildPlan('giornata',params(state),state,Date.now()).reason`), /nel futuro/);
});

test(`ho già iniziato: le ore possibili partono dall'impasto e la pagina Quando le mostra`, () => {
  const a = app(), now = at(a, 20.5), t0 = now - 20.5 * H;
  setup(a, `pagnotta`, `state.oven='pentola'; requestChange({k:'prepMode',v:'started'}); state.prepFrom=${t0 + 19.5 * H}; R=compute();`);
  const opts = a.run(`readyOptions(state,state.prepFrom,Date.now())`);
  assert.ok(opts.some(o => o.pk === `h24`), JSON.stringify(opts));
  for (const o of opts) {
    const pl = a.run(`state.dinner=new Date(${o.t}); buildPlan('${o.pk}',params(state),state,Date.now())`);
    if (!o.n && !o.warm) assert.equal(pl.mixStart, t0 + 19.5 * H, o.pk);
  }
  const html = a.run(`whenAvail()`);
  assert.match(html, /data-org="midway" aria-pressed="true"/);
  assert.match(html, /data-mid-phase="impasto" aria-pressed="true"/);
  assert.match(html, /Ho iniziato a impastare/);
  assert.match(html, /id="prep-from"/);
});

test(`ho già iniziato: la modalità cucina riparte dal passaggio in corso, senza ritardi`, () => {
  const a = app(), now = at(a, 20.5), t0 = now - 20.5 * H;
  setup(a, `pagnotta`, `state.oven='pentola'; requestChange({k:'prepMode',v:'started'}); state.prepFrom=${t0 + 19.5 * H};`);
  const R = plan(a, `h24`, t0 + 40 * H);
  a.run(`openCook({ready:true});`);
  assert.equal(a.run(`cook.ready`), false, `niente lista "Hai tutto?"`);
  const i = a.run(`cook.i`), cur = R.steps[i];
  // alle 20:30 la prima serie di pieghe (20:15) è passata e si è nel riposo prima della seconda (20:20–20:50)
  assert.equal(cur.key, `riposo1`);
  for (let m = 0; m < i; m++) { const d = a.run(`cook.done[${m}]`); assert.ok(d <= R.steps[m].end && d <= a.run(`Date.now()`), R.steps[m].key); }
  assert.ok(a.run(`activeCook()`), `la preparazione è in corso e sopravvive al ricaricamento`);
  assert.ok(a.run(`cook.os.every(x=>x===0)`));
  // alle 20:52 è l'ora della seconda serie di pieghe
  const a2 = app(), now2 = at(a2, 20.87), t02 = now2 - 20.87 * H;
  setup(a2, `pagnotta`, `state.oven='pentola'; requestChange({k:'prepMode',v:'started'}); state.prepFrom=${t02 + 19.5 * H};`);
  const R1b = plan(a2, `h24`, t02 + 40 * H);
  a2.run(`openCook({ready:true});`);
  assert.equal(R1b.steps[a2.run(`cook.i`)].key, `pieghe2`);
  // durante la puntata, prima delle pieghe, si è sull'attesa
  const b = app(); const n2 = at(b, 19.9);
  setup(b, `pagnotta`, `state.oven='pentola'; requestChange({k:'prepMode',v:'started'}); state.prepFrom=${n2 - 0.4 * H};`);
  const R2 = plan(b, `h24`, n2 - 19.9 * H + 40 * H);
  b.run(`openCook();`);
  assert.equal(R2.steps[b.run(`cook.i`)].key, `puntata`);
});

test(`ho già iniziato: si ricorda per due giorni, una ricetta salvata riparte da capo`, () => {
  const a = app(), now = at(a, 20.5);
  a.run(`restoreForm({prepMode:'started',prepFrom:${now - H}})`);
  assert.equal(a.run(`state.prepMode`), `started`);
  assert.equal(a.run(`state.prepFrom`), now - H);
  a.run(`restoreForm({prepMode:'started',prepFrom:${now - 3 * 24 * H}})`);
  assert.equal(a.run(`state.prepMode`), `plan`);
});

test(`lievito già messo: con il frigo i tempi si adattano tenendo ferma l'ora del pane`, () => {
  const a = app(), now = at(a, 20.5), t0 = now - 20.5 * H, din = t0 + 40 * H;
  setup(a, `pagnotta`, `state.oven='pentola'; requestChange({k:'prepMode',v:'started'}); state.prepFrom=${t0 + 19.5 * H};`);
  const base = plan(a, `h24`, din);
  const fr = R => R.pl.phases.find(p => p[0] === `frigo`)[1], ap = R => R.pl.phases.find(p => p[0] === `appretto`)[1];
  // più lievito del piano: più frigo, meno lievitazione fuori, stessa ora
  a.run(`state.startedYeast=4.5;`);
  const more = plan(a, `h24`, din);
  assert.equal(more.pk, `h24`, more.plans.h24.reason);
  assert.ok(fr(more) > fr(base) && ap(more) < ap(base), `frigo ${fr(more)} appretto ${ap(more)}`);
  assert.equal(more.pl.mixStart, base.pl.mixStart);
  assert.equal(more.I.yeast, 4.5);
  assert.ok(more.I.yeastDone);
  assert.match(more.pl.shiftNote, /Con 4,5 g di lievito fresco ho adattato i tempi/);
  assert.doesNotMatch(more.pl.shiftNote, /il lievito è un po'/);
  // ore equivalenti coerenti con la dose vera (entro la tolleranza)
  const yp = a.run(`yeastPct(R.pl.heq)*(STYLES.pagnotta.yeastK||2)`);
  assert.ok(Math.abs(yp / more.pl.yp - 1) < 0.15, `${yp} contro ${more.pl.yp}`);
  // poco lievito: per quest'ora non ci sta, e le ore possibili vengono dopo
  a.run(`state.startedYeast=2;`);
  const less = plan(a, `h24`, din);
  assert.ok(less.none);
  assert.match(less.reason, /più piano/);
  const o = a.run(`readyOptions(state,state.prepFrom,Date.now())`);
  assert.ok(o.length && o[0].t > din, JSON.stringify(o));
  // il secco vale tre volte
  a.run(`state.startedYeast=1.5; state.yeast='secco';`);
  const dry = plan(a, `h24`, din);
  assert.equal(dry.pk, `h24`, dry.plans.h24.reason);
  assert.equal(dry.I.yeast, 1.5);
  // si salva con le altre scelte, solo con l'impasto già iniziato
  assert.equal(a.run(`prefConfig(state).startedYeast`), 1.5);
  assert.equal(a.run(`prefConfig({...state,prepMode:'plan'}).startedYeast`), null);
  assert.match(a.run(`whenAvail()`), /id="started-yeast"/);
});

test(`lievito già messo in giornata: se la dose non va per quell'ora, dice quando sarà pronto`, () => {
  const a = app(), now = at(a, 10), t0 = now - 10 * H;
  setup(a, `pagnotta`, `state.oven='pentola'; requestChange({k:'prepMode',v:'started'}); state.prepFrom=${t0 + 9.5 * H}; state.startedYeast=14;`);
  a.run(`state.dinner=new Date(${t0 + 18 * H});`);
  const g = a.run(`buildPlan('giornata',params(state),state,Date.now())`);
  assert.equal(g.ok, false);
  assert.match(g.reason, /sarà pronto verso/);
  const o = a.run(`readyOptions(state,state.prepFrom,Date.now())`).find(x => x.pk === `giornata` && !x.n && !x.warm);
  assert.ok(o && o.t < t0 + 18 * H, JSON.stringify(o));
  assert.equal(plan(a, `giornata`, o.t).pk, `giornata`);
});

test(`modalità cucina: "Sono già qui" riparte dal passaggio scelto`, () => {
  const a = app(), now = at(a, 9), t0 = now - 9 * H;
  setup(a, `contemporanea`, `state.n=4;`);
  const R = plan(a, `giornata`, t0 + 20 * H);
  a.run(`openCook();`);
  const k = R.steps.findIndex(s => s.key === `appretto`), st = R.steps[k].start;
  assert.ok(st > now);
  assert.match(a.run(`cookPlanHtml({os:cook.os,oe:cook.oe},Date.now())`), /data-jump="/);
  // in anticipo: si parte adesso e la pizza è pronta prima
  a.run(`jumpTo(${k})`);
  assert.equal(a.run(`cook.i`), k);
  for (let m = 0; m < k; m++) assert.ok(a.run(`cook.done[${m}]`) > 0, R.steps[m].key);
  assert.ok(Math.abs(a.run(`tlS({steps:cook.steps,os:cook.os,oe:cook.oe},${k})`) - a.run(`Date.now()`)) < MIN);
  assert.ok(a.run(`cook.oe[cook.steps.length-1]`) < 0, `l'ora della pizza si anticipa`);
  assert.ok(a.run(`activeCook()`));
  // in ritardo, con la notte in frigo: il frigo assorbe e la cena resta
  const b = app(), n2 = at(b, 9), u0 = n2 - 9 * H;
  setup(b, `contemporanea`, `state.n=4;`);
  const R2 = plan(b, `h24`, u0 + 24 * H + 20 * H);
  b.clock.v += (R2.steps.find(s => s.key === `staglio`).start - b.run(`Date.now()`)) + 30 * MIN;
  b.run(`openCook();`);
  const f = R2.steps.findIndex(s => s.key === `frigo`);
  if (b.run(`cook.i`) < f) {
    b.run(`jumpTo(${f})`);
    assert.equal(b.run(`cook.i`), f);
    assert.ok(Math.abs(b.run(`cook.oe[cook.steps.length-1]`)) < MIN, `la cena non cambia`);
  }
});
