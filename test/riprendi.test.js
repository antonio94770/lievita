// "Ho già iniziato" da una fase successiva: prima lievitazione, frigo, ultima lievitazione, pane formato in frigo.
// Si eseguono con:  node --test test/riprendi.test.js
// Stesso DOM minimo di test/iniziato.test.js, con l'orologio spostabile.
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
// "adesso": tra tre giorni alle hh, al minuto esatto (l'orologio dell'app si sposta lì)
function at(a, hh, dayAdd = 3) {
  const d = new Date(Date.now() + dayAdd * 24 * H); d.setHours(0, 0, 0, 0);
  const t = d.getTime() + hh * H;
  a.clock.v = t - Date.now();
  return t;
}
// impasto ripreso: stile, fase, da quando (ore prima di adesso), crescita, consistenza
function resume(a, style, phase, agoH, extra = ``) {
  a.run(`state.method='diretto'; state.flour='media'; state.oven='casa_acciaio'; state.over={}; state.plan=null; state.prepMode='plan'; state.n=4;
    state.room=20; state.fridge=4; state.nightOk=false; state.warm=false; ui.reviewed=false; state.link=null; requestChange({k:'style',v:'${style}'});
    requestChange({k:'prepMode',v:'started'}); state.startedPhase='${phase}'; state.startedRise=null; state.startedFeel=null; state.startedBulk=false;
    state.prepFrom=Date.now()-(${agoH * H}); ${extra}`);
}
const mid = a => a.run(`buildPlan('mid',params(state),state,Date.now())`);
const plan = (a, t) => a.run(`state.dinner=new Date(${t}); R=compute(); R`);
// il piano all'ora più vicina possibile
const soonest = a => { const m = mid(a); assert.ok(m.range, m.reason); return a.run(`state.dinner=new Date(${m.range.earliest}); buildPlan('mid',params(state),state,Date.now())`); };

const CASES = [
  [`contemporanea`, `casa_acciaio`], [`classica`, `portatile`], [`teglia`, `casa_teglia`],
  [`pagnotta`, `pentola`], [`semola`, `casa_pietra`], [`filoni`, `casa_pietra`], [`ciabatta`, `casa_pietra`], [`siciliano`, `casa_teglia`],
  [`cassetta`, `casa_teglia`], [`bun`, `casa_teglia`], [`potato_roll`, `casa_teglia`], [`brioche`, `legna`]
];

test(`ogni stile, fase e temperatura: un piano da adesso fino all'ora scelta, più vicina e più lontana`, () => {
  for (const [style, oven] of CASES) for (const room of [16, 20, 26]) {
    const a = app(); at(a, 15);
    const phases = a.run(`midPhaseKeys('${style}')`).filter(k => k !== `impasto`);
    assert.ok(phases.length >= 3, style);
    for (const phase of phases) for (const ago of [0.5, 2, phase === `frigo` ? 14 : 1]) {
      const tag = `${style} ${room} °C ${phase} da ${ago} h`;
      resume(a, style, phase, ago, `state.oven='${oven}'; state.room=${room};`);
      const m = mid(a);
      if (!m.range) { assert.ok(m.reason, tag); continue; }
      for (const t of [m.range.earliest, m.range.latest]) {
        const R = plan(a, t);
        assert.equal(R.pk, `mid`, `${tag}: ${R.reason || R.plans.mid.reason}`);
        const now = a.run(`Date.now()`), live = R.steps.filter(s => !s.past);
        // si riparte da adesso: nessun passaggio da fare prima di adesso, salvo la fase in corso
        assert.ok(live.length, tag);
        assert.equal(live[0].key, phase, `${tag}: si parte dalla fase in corso (${live[0].key})`);
        for (const s of live.slice(1)) assert.ok(s.start >= now - MIN || s.key === `condimento`, `${tag}: ${s.key} prima di adesso`);
        // la fase in corso è cominciata quando ha detto l'utente
        assert.ok(Math.abs(live[0].start - a.run(`state.prepFrom`)) < MIN, `${tag}: inizio della fase`);
        // l'ora scelta è quella del piano
        const end = R.pl.bread ? R.steps.find(s => s.key === `raffreddamento`).end : R.pl.tFirst;
        assert.ok(Math.abs(end - t) < MIN, `${tag}: ora ${new Date(end)} invece di ${new Date(t)}`);
        // il forno si accende dopo adesso: non si stende prima che sia caldo
        const pre = R.steps.find(s => s.key === `preriscaldo`);
        assert.ok(pre.start >= now - MIN, `${tag}: forno acceso prima di adesso`);
        // i consigli ci sono, nel passaggio in corso
        assert.match(live[0].body, /Da dove riparti/, tag);
        assert.ok(R.steps.every((s, i) => i === 0 || s.start >= R.steps[i - 1].start - 3 * H), `${tag}: ordine`);
      }
      // prima della più vicina o dopo la più lontana: il motivo, con l'ora
      assert.match(a.run(`state.dinner=new Date(${m.range.earliest - H}); buildPlan('mid',params(state),state,Date.now()).reason`), /al più presto/, tag);
      assert.match(a.run(`state.dinner=new Date(${m.range.latest + 2 * H}); buildPlan('mid',params(state),state,Date.now()).reason`), /al più tardi/, tag);
    }
  }
});

test(`pizza messa in frigo ieri sera: resta in frigo quanto serve, poi panetti fuori e cena all'ora`, () => {
  const a = app(), now = at(a, 16);
  resume(a, `contemporanea`, `frigo`, 19);              // in frigo dalle 21 di ieri
  const R = plan(a, now + 4.5 * H);
  assert.equal(R.pk, `mid`, R.reason);
  const fr = R.steps.find(s => s.key === `frigo`), ap = R.steps.find(s => s.key === `appretto`);
  assert.ok(fr.end > now && fr.end <= now + H, `fuori dal frigo poco dopo adesso: ${new Date(fr.end)}`);
  assert.ok(ap.end - ap.start >= 2.5 * H, `appretto ${(ap.end - ap.start) / H}`);
  // impasto, puntata e staglio sono già fatti e si leggono in una riga
  for (const k of [`impasto`, `puntata`, `staglio`]) assert.ok(R.steps.find(s => s.key === k).past, k);
  // con la cena più tardi il frigo si allunga
  const R2 = plan(a, now + 8 * H);
  assert.ok(R2.steps.find(s => s.key === `frigo`).end > fr.end + 3 * H);
  // dosi e "Prima di partire": niente lista, gli ingredienti sono già nell'impasto
  assert.equal(a.run(`readyKeys(state).length`), 0);
});

test(`pizza in frigo in un unico blocco: fuori, panetti con l'impasto freddo, almeno 3,5 ore prima di stendere`, () => {
  const a = app(), now = at(a, 15);
  resume(a, `contemporanea`, `frigo`, 18, `state.startedBulk=true;`);
  const R = plan(a, now + 7 * H);
  assert.equal(R.pk, `mid`, R.reason);
  const keys = R.steps.filter(s => !s.past).map(s => s.key);
  assert.ok(keys.indexOf(`frigo`) < keys.indexOf(`staglio`) && keys.indexOf(`staglio`) < keys.indexOf(`appretto`), keys.join());
  const st = R.steps.find(s => s.key === `staglio`), ap = R.steps.find(s => s.key === `appretto`);
  assert.match(st.title, /Fuori dal frigo/);
  assert.ok(ap.end - st.start >= 3.5 * H - MIN, `${(ap.end - st.start) / H}`);
});

test(`crescita e consistenza cambiano i tempi e i consigli`, () => {
  const a = app(), now = at(a, 18);
  // prima lievitazione da 1 ora: più del doppio vuol dire che corre, si va avanti subito
  resume(a, `contemporanea`, `puntata`, 1, `state.startedRise='doppio';`);
  const fast = soonest(a);
  assert.equal(fast.mid.over, true);
  assert.equal(fast.mid.rem, 0);
  resume(a, `contemporanea`, `puntata`, 1, `state.startedRise='uguale';`);
  const slow = soonest(a);
  assert.ok(slow.mid.rem > 0.25, `rem ${slow.mid.rem}`);
  assert.ok(slow.range.earliest > fast.range.earliest);
  // appiccicoso in prima lievitazione: pieghe con le mani bagnate, niente farina
  a.run(`state.startedRise=null; state.startedFeel='appiccica';`);
  const R = plan(a, mid(a).range.earliest);
  const adv = a.run(`midAdviceHtml(R.pl,R.steps,false)`);
  assert.match(adv, /mani bagnate/);
  assert.match(adv, /Non aggiungere farina/);
  // panetti: la prova del dito "l'impronta resta" vuol dire andato oltre
  resume(a, `contemporanea`, `appretto`, 4, `state.startedRise='oltre';`);
  const o = soonest(a);
  assert.equal(o.mid.over, true);
  plan(a, o.range.earliest);
  assert.match(a.run(`midAdviceHtml(R.pl,R.steps,false)`), /andato oltre/);
  // sodo in ultima lievitazione: è giovane
  resume(a, `pagnotta`, `appretto`, 1, `state.oven='pentola'; state.startedRise='fermo'; state.startedFeel='sodo';`);
  const Rs = plan(a, mid(a).range.earliest);
  assert.equal(Rs.pk, `mid`, Rs.reason);
  assert.match(a.run(`midAdviceHtml(R.pl,R.steps,false)`), /ancora giovane/);
});

test(`panetti pronti e cena lontana: in frigo adesso, poi fuori a finire`, () => {
  const a = app(), now = at(a, 14);
  resume(a, `contemporanea`, `appretto`, 3, `state.startedRise='pronto';`);
  const R = plan(a, now + 6 * H);
  assert.equal(R.pk, `mid`, R.reason);
  assert.equal(R.pl.mid.hold, true);
  const frIn = R.steps.find(s => s.key === `infrigo` && !s.past);
  const fr = R.steps.find(s => s.key === `frigo` && !s.past);
  assert.ok(frIn && fr, `c'è l'azione e il frigo per aspettare`);
  assert.equal(frIn.title, `Metti i panetti in frigo`);
  assert.ok(frIn.hands && !fr.hands);
  assert.ok(frIn.start - now < 20 * MIN, `subito`);
  assert.match(a.run(`midAdviceHtml(R.pl,R.steps,false)`), /in frigo adesso/);
  // con la cena vicina invece si accende il forno
  const R2 = plan(a, mid(a).range.earliest);
  assert.equal(R2.pl.mid.hold, false);
  assert.match(a.run(`midAdviceHtml(R.pl,R.steps,false)`), /accendi il forno/i);
});

test(`il forno va acceso prima: l'ora più vicina tiene conto dell'accensione`, () => {
  const a = app(), now = at(a, 18);
  resume(a, `classica`, `appretto`, 5, `state.oven='legna'; state.startedRise='pronto';`);
  const m = mid(a);
  assert.ok(m.range.earliest >= now + 120 * MIN, `${(m.range.earliest - now) / H}`);
  resume(a, `contemporanea`, `appretto`, 5, `state.oven='fornetto'; state.startedRise='pronto';`);
  const f = mid(a);
  assert.ok(f.range.earliest >= now + 15 * MIN && f.range.earliest <= now + 60 * MIN, `${(f.range.earliest - now) / H}`);
});

test(`pane formato in frigo per la notte: in forno freddo all'ora giusta`, () => {
  const a = app(), now = at(a, 8);
  resume(a, `pagnotta`, `frigobreve`, 10, `state.oven='pentola'; state.n=1;`);
  const m = mid(a);
  assert.ok(m.range, m.reason);
  const R = plan(a, m.range.earliest + H);
  assert.equal(R.pk, `mid`, R.reason);
  const fb = R.steps.find(s => s.key === `frigobreve`);
  assert.ok(fb && !fb.past, `il frigo è la fase in corso`);
  assert.ok(R.steps.find(s => s.key === `preriscaldo`).start < fb.end + MIN);
  // troppo a lungo in frigo: non oltre il limite
  resume(a, `pagnotta`, `frigobreve`, 30, `state.oven='pentola'; state.n=1;`);
  assert.match(a.run(`preparationWindow(state,Date.now()).reason`), /più di 24 ore/);
});

test(`ora nel futuro o fase sconosciuta: il motivo`, () => {
  const a = app(), now = at(a, 15);
  resume(a, `contemporanea`, `frigo`, -1);
  assert.match(a.run(`preparationWindow(state,Date.now()).reason`), /futuro/);
  a.run(`state.prepFrom=${now - 2 * H}; state.startedPhase='frigobreve';`);
  assert.equal(mid(a).ok, false);
});

test(`modalità cucina: i passaggi già fatti risultano fatti, si riprende dalla fase in corso`, () => {
  const a = app(), now = at(a, 16);
  resume(a, `contemporanea`, `frigo`, 19);
  const R = plan(a, now + 4.5 * H);
  a.run(`openCook({ready:true});`);
  assert.equal(a.run(`cook.ready`), false, `niente lista "Hai tutto?"`);
  assert.equal(R.steps[a.run(`cook.i`)].key, `frigo`);
  // dopo un ricaricamento (un minuto dopo) il piano è lo stesso
  a.run(`markStarted(); saveCook();`);
  a.clock.v += MIN;
  const R2 = a.run(`R=compute(); R`);
  assert.equal(R2.steps.length, R.steps.length);
  assert.equal(R2.steps.find(s => s.key === `appretto`).start, R.steps.find(s => s.key === `appretto`).start);
});

test(`pagina Quando: fasi, ora, crescita, consistenza e ore possibili; il piano mostra da dove ripartire`, () => {
  const a = app(), now = at(a, 16);
  resume(a, `contemporanea`, `frigo`, 19, `state.startedRise='poco'; state.startedFeel='appiccica';`);
  a.run(`midFitDinner();`);
  const h = a.run(`whenAvail()`);
  assert.match(h, /data-org="midway" aria-pressed="true"/);
  for (const k of [`impasto`, `puntata`, `frigo`, `appretto`, `pref`]) assert.match(h, new RegExp(`data-mid-phase="${k}"`));
  assert.match(h, /data-mid-phase="frigo" aria-pressed="true"/);
  assert.match(h, /L’ho messo in frigo/);
  assert.match(h, /data-mid-bulk="1"/);
  assert.match(h, /data-mid-rise="poco"[^>]*aria-pressed="true"/);
  assert.match(h, /data-mid-feel="appiccica"[^>]*aria-pressed="true"/);
  assert.match(h, /Al più presto/);
  assert.match(h, /data-dinner-at=/);
  // pane: niente biga o poolish, c'è il pane formato in frigo
  resume(a, `pagnotta`, `frigo`, 10, `state.oven='pentola';`);
  const hb = a.run(`whenAvail()`);
  assert.doesNotMatch(hb, /data-mid-phase="pref"/);
  assert.match(hb, /data-mid-phase="frigobreve"/);
  // la scelta di lievitazione è nella pagina Quando, sotto l'ora
  a.run(`state.prepMode='plan';`);
  assert.match(a.run(`whenAvail()`), /Quanta lievitazione\?[\s\S]*id="plans"/);
  // il piano
  resume(a, `contemporanea`, `frigo`, 19, `state.startedFeel='appiccica';`);
  a.run(`state.dinner=new Date(${now + 4.5 * H}); ui.page=LAST; ui.reached=LAST; renderAll();`);
  const out = a.element(`#out`).innerHTML;
  assert.match(out, /Come continuare/);
  assert.match(out, /Da dove riparti/);
  assert.match(out, /Già fatto/);
  assert.match(out, /Dosi di riferimento/);
  assert.doesNotMatch(out, /Prima di partire/);
  assert.match(out, /Riprendi/);
  assert.match(out, /appiccicoso/i);
});

test(`le scelte di ripresa non finiscono nelle ricette salvate`, () => {
  const a = app(), now = at(a, 16);
  resume(a, `contemporanea`, `frigo`, 19);
  plan(a, now + 4.5 * H);
  assert.notEqual(a.run(`snap().plan`), `mid`);
  a.run(`restoreForm({prepMode:'started',startedPhase:'frigo',prepFrom:${now - 50 * H},plan:'mid'})`);
  assert.equal(a.run(`state.prepMode`), `started`, `il frigo vale fino a 4 giorni`);
  assert.equal(a.run(`state.plan`), null);
  a.run(`restoreForm({prepMode:'started',startedPhase:'appretto',prepFrom:${now - 50 * H}})`);
  assert.equal(a.run(`state.prepMode`), `plan`);
});

test(`riprendi: teglia usa target 0,3 in puntata, appretto oltre limita il frigo a 2 h e niente doppio controllo frigo in cucina`, () => {
  const a = app(), now = at(a, 14);
  // teglia in puntata da 1,5 h con crescita "un quarto" (~0,25 su target 0,3): quasi pronta, non 2,5 h di attesa
  resume(a, `teglia`, `puntata`, 1.5, `state.flour='forte'; state.oven='casa_teglia'; state.startedRise='quarto';`);
  const Rteg = plan(a, now + 5.5 * H);
  assert.equal(Rteg.pk, `mid`, Rteg.reason);
  assert.ok(Rteg.pl.mid.rem <= .5, `teglia puntata rem ${Rteg.pl.mid.rem}`);

  // appretto già andato oltre: finestra massima non supera poche ore (niente 24-40 h di frigo) e avviso esplicito anche con hold
  resume(a, `contemporanea`, `appretto`, 4, `state.startedRise='oltre';`);
  const m = mid(a);
  assert.ok(m.range && (m.range.latest - now) / H <= 4, `latest ${(m.range.latest - now) / H} h`);
  const Rover = plan(a, m.range.latest);
  assert.equal(Rover.pk, `mid`, Rover.reason);
  if (Rover.pl.mid.hold) assert.match(a.run(`midAdviceHtml(R.pl,R.steps,false)`), /già andato oltre/);

  // in frigo con crescita già dichiarata e uscita entro 2 h: in modalità cucina non ripete il controllo frigo
  resume(a, `contemporanea`, `frigo`, 18, `state.startedRise='molto';`);
  const Rfr = plan(a, now + 4 * H);
  assert.equal(Rfr.pk, `mid`, Rfr.reason);
  a.run(`openCook();`);
  assert.ok(!Object.values(a.run(`cook.gates`)).some(g => g.before && g.before.id === `frigo`), `nessun doppio controllo frigo`);
});
