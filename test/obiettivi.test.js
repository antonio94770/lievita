// Test di “Come lo vuoi”, del carattere delle farine, dell'acqua che segue la farina e delle scelte d'acqua.
// Si eseguono con:  node --test test/obiettivi.test.js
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
const BUN = [`bun`, `potato_roll`, `brioche`, `bun_olio`];

test(`carattere delle farine: una farina sola dà i suoi valori, un mix la media pesata`, () => {
  const a = app();
  for (const cat of [`pizza`, `pane`, `bun`]) for (const k of Object.keys(a.run(`FLOUR_TRAITS`))) {
    const T = J(a.run(`flourProfile([{k:'${k}',pct:100}],'${cat}')`));
    for (const ax of a.run(`TRAIT_AXES.pane`)) assert.ok(T[ax] >= 0 && T[ax] <= 5, `${cat} ${k} ${ax}`);
  }
  // nella pizza la Manitoba si stende peggio della farina per pizza; nel pane il volume è il suo punto forte
  assert.ok(a.run(`flourProfile([{k:'forte',pct:100}],'pizza').facile`) < a.run(`flourProfile([{k:'media',pct:100}],'pizza').facile`));
  assert.equal(a.run(`flourProfile([{k:'forte',pct:100}],'pane').vol`), 5);
  // il mix dell'esempio: 70% farina 0, 20% Manitoba, 10% tipo 1
  const M = J(a.run(`flourProfile([{k:'media',pct:70},{k:'forte',pct:20},{k:'tipo1',pct:10}],'pane')`));
  assert.equal(M.vol, 3.4); assert.equal(M.gusto, 2.1); assert.equal(M.fibre, .2);
  // farina di marca con la W dichiarata: più forte della sua categoria, più volume
  assert.ok(a.run(`cfgProfile({style:'pagnotta',flour:'media',flourProd:'caputo-aria'}).vol`) > a.run(`cfgProfile({style:'pagnotta',flour:'media'}).vol`));
});

test(`cosa cambia in parole: l'esempio 70/20/10 rispetto alla sola farina 0`, () => {
  const a = app();
  const say = J(a.run(`profileSay(flourProfile([{k:'media',pct:70},{k:'forte',pct:20},{k:'tipo1',pct:10}],'pane'),flourProfile([{k:'media',pct:100}],'pane'),'pane').map(x=>x.t)`));
  assert.ok(say.some(t => /^cresce appena di più/.test(t)), say.join(` | `));
  assert.ok(say.some(t => /sapore di grano appena più deciso/.test(t)), say.join(` | `));
  assert.ok(say.some(t => /appena più fibre/.test(t)));
  // integrale: più fibre e sapore, cresce meno, colore più scuro
  const ig = J(a.run(`profileSay(flourProfile([{k:'integrale',pct:100}],'pane'),flourProfile([{k:'media',pct:100}],'pane'),'pane',[{k:'integrale',pct:100}],[{k:'media',pct:100}]).map(x=>x.t)`));
  for (const re of [/cresce meno/, /sapore di grano più deciso/, /più fibre/, /mollica più scura/]) assert.ok(ig.some(t => re.test(t)), `${re} in ${ig.join(` | `)}`);
  // la stessa farina non cambia niente
  assert.equal(a.run(`profileSay(flourProfile([{k:'media',pct:100}],'pane'),flourProfile([{k:'media',pct:100}],'pane'),'pane').length`), 0);
});

test(`l'acqua segue la farina: crusca e semola bevono di più, la scelta dell'utente resta`, () => {
  const a = app();
  // pagnotta (68%) con il 30% di integrale: 71%, con il messaggio
  setup(a, `pagnotta`, `state.flour='mix'; state.flourMix=[{k:'media',pct:70},{k:'integrale',pct:30}]`);
  assert.equal(a.run(`R.P.hyd`), 71);
  assert.ok(a.run(`R.W.some(w=>/Idratazione alzata dal 68% al 71%.*crusca/.test(w.t))`));
  // pagnotta con sola integrale: sale ma resta entro quello che regge
  setup(a, `pagnotta`, `state.flour='integrale'`);
  assert.ok(a.run(`R.P.hyd`) > 68 && a.run(`R.P.hyd`) <= a.run(`R.P.F.maxHyd`));
  // pane di semola (72%) con farina 0: scende, perché la farina 0 beve meno della semola
  setup(a, `semola`, `state.flour='media'`);
  assert.equal(a.run(`R.P.hyd`), 69);
  assert.ok(a.run(`R.W.some(w=>/abbassata dal 72% al 69%.*beve meno acqua che con la semola/.test(w.t))`));
  // con la farina dello stile niente cambia
  for (const s of [...PANE, ...PIZZA]) {
    setup(a, s);
    assert.equal(a.run(`hydShift(STYLES['${s}'],R.P.F)`), 0, s);
  }
  // i bun: il latte non segue la farina
  setup(a, `bun`, `state.flour='mix'; state.flourMix=[{k:'forte',pct:80},{k:'tipo1',pct:20}]`);
  assert.equal(a.run(`R.P.hyd`), 60);
  // la scelta dell'utente vince
  setup(a, `pagnotta`, `state.flour='integrale'; state.over={hyd:70}`);
  assert.equal(a.run(`R.P.hyd`), 70);
  assert.ok(a.run(`hydRec(state)`) > 70);
});

test(`come lo vuoi: consigli adatti allo stile per ogni obiettivo, con almeno un mix`, () => {
  const a = app();
  for (const s of [...PANE, ...PIZZA, ...BUN]) {
    setup(a, s);
    const cat = a.run(`catOf(state.style)`), S = J(a.run(`STYLES['${s}']`));
    for (const g of J(a.run(`goalsFor(state.style).map(x=>x.k)`))) {
      const L = J(a.run(`flourAdvice(state,'${g}').map(c=>({k:c.k,parts:c.parts,level:c.F.level,maxH:c.F.maxH,hyd:c.hyd,maxHyd:c.F.maxHyd}))`));
      const tag = `${s} ${g}`;
      assert.ok(L.length >= 1 && L.length <= 3, tag);
      assert.equal(new Set(L.map(c => JSON.stringify(c.parts))).size, L.length, `${tag}: niente doppioni`);
      const anyMix = a.run(`flourCandidates('${cat}').some(c=>c.k==='mix'&&candidateOk(c,mixFlour(c.parts,'${cat}'),STYLES['${s}'],${g === `lunga` ? 48 : 0}))`);
      if (L.length > 1 && anyMix) assert.ok(L.some(c => c.k === `mix`), `${tag}: almeno un mix`);
      for (const c of L) {
        if (S.minLevel) assert.ok(c.level >= S.minLevel, `${tag}: forza minima`);
        if (S.flour === `semola`) assert.ok((c.parts.find(p => p.k === `semola`) || { pct: 0 }).pct >= 50, `${tag}: resta di semola`);
        if (S.flour === `integrale`) assert.ok((c.parts.find(p => p.k === `integrale`) || { pct: 0 }).pct >= 30, `${tag}: resta integrale`);
        if (S.bun && (S.egg || S.oil >= 8)) assert.ok(c.level >= 2, `${tag}: bun ricco, farina non debole`);
        if (g === `lunga`) assert.ok(c.maxH >= 48, `${tag}: regge le ore`);
        if (!S.bun) assert.ok(c.hyd <= c.maxHyd, `${tag}: acqua entro il limite`);
      }
    }
  }
  // per chi è alle prime armi la pagnotta resta sulla farina 0; chi vuole volume trova la Manitoba
  setup(a, `pagnotta`);
  assert.equal(a.run(`flourAdvice(state,'facile')[0].k`), `media`);
  assert.ok(a.run(`flourAdvice(state,'alto').some(c=>c.parts.some(p=>p.k==='forte'))`));
  assert.ok(a.run(`flourAdvice(state,'fibre').every(c=>c.T.fibre>=1.5)`), `più integrale vuol dire più fibre`);
});

test(`quanta acqua: scelte intorno alla consigliata, passaggi uguali a quelli del piano`, () => {
  const a = app();
  for (const [s, extra] of [[`pagnotta`, ``], [`pagnotta`, `state.mixer=true`], [`ciabatta`, ``], [`semola`, ``], [`cassetta`, ``], [`contemporanea`, ``], [`canotto`, `state.flour='debole'`], [`teglia`, ``]]) {
    setup(a, s, extra);
    const C = J(a.run(`hydChoices(state)`)), rec = a.run(`hydRec(state)`), tag = `${s} ${extra}`;
    assert.equal(C.filter(x => x.rec).length, 1, `${tag}: una consigliata`);
    assert.equal(C.find(x => x.rec).h, rec);
    assert.ok(C.filter(x => x.over).length <= 1, `${tag}: al massimo una oltre la farina`);
    assert.ok(C.every((x, i) => !i || x.h > C[i - 1].h), `${tag}: in ordine`);
    for (const x of C) {
      setup(a, s, `${extra}; state.over={hyd:${x.h}}`);
      const keys = J(a.run(`R.steps.map(s=>s.key)`)), titles = J(a.run(`R.steps.map(s=>s.title)`)).join(` | `);
      assert.equal(keys.includes(`pieghe1`), x.fold, `${tag} ${x.h}%: pieghe`);
      assert.equal(/Laminazione/.test(titles), x.lam, `${tag} ${x.h}%: laminazione`);
      const knead = a.run(`(R.steps.find(s=>s.key==='impasto')||{body:''}).body`);
      assert.equal(/nella ciotola<\/b>|in ciotola 5 minuti/.test(knead), x.bowl, `${tag} ${x.h}%: impasto in ciotola`);
    }
  }
  // l'acqua scelta dall'utente compare anche se non è tra quelle proposte
  setup(a, `pagnotta`, `state.over={hyd:79}`);
  assert.ok(a.run(`hydChoices(state).some(x=>x.h===79&&x.cur&&x.rel===9)`));
  // i bun non hanno la scelta dell'acqua (è latte)
  setup(a, `bun`);
  assert.equal(a.run(`hydChoices(state)`), null);
  assert.equal(a.run(`hydBoxHtml()`), ``);
});

test(`pagina Ingredienti: come lo vuoi, cosa cambia e quanta acqua`, () => {
  const a = app();
  setup(a, `pagnotta`);
  let page = a.run(`pgIngr()`);
  assert.ok(page.includes(`id="goalbox"`) && page.includes(`Come vuoi il pane?`) && page.includes(`data-goal="gusto"`));
  assert.doesNotMatch(page, /id="hydbox"|data-set="yeast"/);
  const liquids = a.run(`pgLiquids()`);
  assert.ok(liquids.includes(`id="hydbox"`) && liquids.includes(`Quanta acqua?`) && liquids.includes(`data-hyd="68"`));
  assert.ok(page.includes(`id="flournow"`) && page.includes(`punto di riferimento`));
  assert.ok(page.includes(`Le farine a confronto`) && page.includes(`solo nei mix`), `la segale c'è nella tabella`);
  // scelto un obiettivo compaiono i consigli, con pregi e difetti
  a.run(`ui.flourGoal='gusto'`);
  const g = a.run(`goalBoxHtml()`);
  assert.ok(g.includes(`data-goal-use="0"`) && g.includes(`la più adatta`) && g.includes(`Rispetto alla sola farina 0`) && g.includes(`class="pc"`));
  // usare un mix consigliato da una farina singola: prima del piano cambia subito farina e mix
  a.run(`const c=flourAdvice(state,'gusto').find(c=>c.k==='mix'); requestChange({k:'flourMix',v:c.parts}); R=compute();`);
  assert.equal(a.run(`state.flour`), `mix`);
  assert.ok(a.run(`state.flourMix.length`) >= 2);
  // il mix mostra il carattere, cosa cambia, acqua e lievitazione
  const m = a.run(`mixEditorHtml()`);
  assert.ok(m.includes(`Cosa ottieni nel pane`) && m.includes(`class="traits"`) && m.includes(`Acqua consigliata`) && m.includes(`Regge la notte in frigo`));
  // una scheda dell'acqua cambia subito prima del piano, e chiede conferma dopo
  setup(a, `pagnotta`);
  a.run(`requestChange({k:'over',o:'hyd',v:72,soft:true})`);
  assert.equal(a.run(`state.over.hyd`), 72);
  a.run(`requestChange({k:'over',o:'hyd',v:null,soft:true})`);
  assert.equal(a.run(`state.over.hyd`), undefined, `la consigliata torna a seguire la farina`);
  a.run(`ui.reviewed=true; requestChange({k:'over',o:'hyd',v:63,soft:true})`);
  assert.equal(a.run(`state.over.hyd`), undefined, `dopo il piano serve la conferma`);
  // la finestra di conferma del cambio di farina dice cosa cambia e dove va l'acqua
  const t = J(a.run(`explain({k:'flour',v:'integrale'},params(state),params({...state,flour:'integrale'}),cfgNow()).t`)).join(` `);
  assert.match(t, /Rispetto a prima nel pane: cresce meno/);
  assert.match(t, /L'acqua consigliata passa dal 68% al 72%/);
  assert.doesNotMatch(t, /abbasso l'idratazione/);
});

test(`nessun errore nel disegno della pagina Ingredienti per ogni stile e farina`, () => {
  const a = app();
  for (const s of [...PANE, ...PIZZA, ...BUN]) {
    setup(a, s);
    const cat = a.run(`catOf(state.style)`);
    for (const k of J(a.run(`Object.keys(FLOURS).filter(k=>FLOURS[k].cats.includes('${cat}'))`))) {
      a.run(`state.flour='${k}'; R=compute();`);
      for (const g of [null, ...J(a.run(`FLOUR_GOALS.${cat}.map(x=>x.k)`))]) {
        a.run(`ui.flourGoal=${g ? `'${g}'` : `null`}`);
        const p = a.run(`pgIngr()`);
        assert.ok(!/undefined|NaN/.test(p.replace(/data-[a-z-]+="[^"]*"/g, ``)), `${s} ${k} ${g}`);
      }
    }
  }
});
