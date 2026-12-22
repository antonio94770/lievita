// Promemoria: avvisi della preparazione in corso, ripresa dal passaggio giusto, server push e service worker.
// Si eseguono con:  node --test test/notifiche.test.js
const test = require(`node:test`);
const assert = require(`node:assert/strict`);
const fs = require(`node:fs`);
const path = require(`node:path`);
const vm = require(`node:vm`);
const { pathToFileURL } = require(`node:url`);

const root = path.join(__dirname, `..`);
const html = fs.readFileSync(path.join(root, `index.html`), `utf8`);
const all = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const scripts = all.slice(all.findIndex(m => /id="engine"/.test(m[1]))).map(m => m[2]);
const H = 36e5, MIN = 6e4;
const T0 = +new Date(2026, 11, 22, 10);

function app(data = new Map(), clock = { now: T0 }) {
  const elements = new Map(), sent = [];
  const element = key => {
    if (!elements.has(key)) elements.set(key, { innerHTML: ``, hidden: false, value: ``, dataset: {}, className: ``, textContent: ``, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, setAttribute() {}, focus() {}, remove() {}, scrollIntoView() {}, classList: { add() {}, remove() {}, toggle() {} } });
    return elements.get(key);
  };
  element(`#cook`).hidden = true; element(`#view-rec`).hidden = true;
  const RD = Date;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(clock.now); } static now() { return clock.now; } }
  const Notification = { permission: `granted`, requestPermission: async () => `granted` };
  const sub = { toJSON: () => ({ endpoint: `https://fcm.googleapis.com/x`, keys: {} }), unsubscribe: async () => {} };
  const ctx = vm.createContext({
    Date: FD, Notification, PushManager: function () {}, URLSearchParams, Uint8Array, atob, crypto,
    document: { querySelector: element, addEventListener() {}, body: Object.assign(element(`body`), { appendChild() {} }), activeElement: { matches: () => false }, visibilityState: `visible`,
      createElement: () => ({ textContent: ``, set innerHTML(h) { this.textContent = h.replace(/<[^>]+>/g, ``); } }) },
    window: { addEventListener() {}, scrollTo() {} },
    navigator: { serviceWorker: { ready: Promise.resolve({ pushManager: { getSubscription: async () => sub } }) } },
    location: { protocol: `https:`, origin: `https://esempio.it`, pathname: `/lievita/`, search: ``, hash: `` }, history: { replaceState() {} },
    fetch: async (url, o) => { sent.push({ url, method: o.method, body: o.body && JSON.parse(o.body) }); return { ok: true }; },
    localStorage: { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k) },
    setInterval() { return 1; }, clearInterval() {}, setTimeout() { return 1; }, clearTimeout() {}, console
  });
  vm.runInContext(scripts[0] + scripts[1].split(`/* ---------- avvio ---------- */`)[0], ctx);
  return { run: c => vm.runInContext(c, ctx), element, data, clock, sent };
}
function plan(a, extra = ``) {
  a.run(`state.style='contemporanea'; state.plan='h24'; state.dinner=new Date(2026,11,23,20); ui.page=LAST; ui.reached=LAST; ${extra}; R=compute();`);
}
function reopen(a) {
  const b = app(a.data, a.clock);
  b.run(`load(); if(mem.last) restoreForm(mem.last); resumeCook(); R=compute();`);
  return b;
}

test(`gli avvisi sono i passaggi da fare ancora davanti, con l'ora spostata dai ritardi`, () => {
  const a = app(); plan(a);
  assert.equal(a.run(`alertList(Date.now()).length`), 0, `senza preparazione niente avvisi`);
  a.run(`commitRun()`);
  const L = a.run(`alertList(Date.now())`), steps = a.run(`R.steps`);
  assert.equal(JSON.stringify(L.map(x => x.m)), JSON.stringify(steps.map((s, m) => s.hands ? m : -1).filter(m => m >= 0)));
  assert.ok(L.every(x => x.at > a.clock.now && x.title && x.q.startsWith(`?cucina=1&passo=`)));
  // un'ora di ritardo sulla pesata: gli avvisi seguono, il calendario anche
  a.clock.now = steps[0].start; a.run(`openCook()`); a.clock.now += H; a.run(`cookNext()`);
  const next = a.run(`tlS(cookT(),2)`), al = a.run(`alertList(Date.now())`).find(x => x.m === 2);
  assert.equal(al.at, Math.round(next));
  assert.equal(a.run(`calSteps().find(s=>s.m===2).start`), next);
  assert.ok(!a.run(`calSteps()`).some(s => s.m === 0), `i passaggi fatti non tornano nel calendario`);
});

test(`timer e controlli da ripetere hanno il loro avviso; in pausa no`, () => {
  const a = app(); plan(a); a.clock.now = a.run(`R.steps[0].start`); a.run(`openCook()`);
  a.run(`cook.timer={i:cook.i,end:Date.now()+20*MIN}`);
  assert.equal(a.run(`alertList(Date.now()).find(x=>x.kind==='t').at`), a.clock.now + 20 * MIN);
  a.run(`cook.timer.paused=5*MIN`);
  assert.ok(!a.run(`alertList(Date.now()).some(x=>x.kind==='t')`));
  const i = a.run(`R.steps.findIndex(s=>s.key==='staglio')`);
  a.run(`cook.timer=null; for(let m=0;m<${i};m++) cook.done[m]=Date.now(); cook.i=${i}; ckRec(${i},'before',true); Object.assign(ckRec(${i},'before'),{st:'wait',until:Date.now()+30*MIN})`);
  const L = a.run(`alertList(Date.now())`);
  assert.equal(L.find(x => x.kind === `c`).at, a.clock.now + 30 * MIN);
  assert.ok(!L.some(x => x.kind === `s` && x.m === i), `un solo avviso per il controllo in attesa`);
});

test(`promemoria messi prima di iniziare: riaprendo più tardi dosi e orari non cambiano e si vede il piano`, () => {
  const a = app(); plan(a, `state.over={hyd:70}`);
  const sig = a.run(`cookSig(R.steps)`), yeast = a.run(`R.I.yeast`);
  a.run(`commitRun()`);
  a.clock.now += 3 * H;
  const b = reopen(a);
  assert.equal(b.run(`cookSig(R.steps)`), sig); assert.equal(b.run(`R.I.yeast`), yeast);
  assert.equal(b.run(`waitingStart(cookRun().s)`), true);
  b.clock.now = b.run(`R.steps[0].start`);
  assert.equal(b.run(`waitingStart(cookRun().s)`), false);
});

test(`toccando l'avviso si torna al passaggio: finita l'attesa va avanti, altrimenti chiede`, () => {
  const a = app(); plan(a); a.clock.now = a.run(`R.steps[0].start`); a.run(`openCook()`);
  const p = a.run(`R.steps.findIndex(s=>s.key==='puntata')`);
  while (a.run(`cook.i`) < p) { a.clock.now = Math.max(a.clock.now, a.run(`tlE(cookT(),cook.i)`)); a.run(`cookNext()`); }
  a.run(`closeCook()`);
  const q = a.run(`stepQuery(${p + 1},cook.t0)`);
  a.clock.now = a.run(`tlS(cookT(),${p + 1})`) + MIN;
  const b = reopen(a); b.element(`#cook`).hidden = true;
  b.run(`openFromAlert(${JSON.stringify(q)})`);
  assert.equal(b.element(`#cook`).hidden, false); assert.equal(b.run(`cook.i`), p + 1);
  // due passaggi più avanti: non salta da solo
  b.run(`openFromAlert(stepQuery(${p + 3},cook.t0))`);
  assert.equal(b.run(`cook.i`), p + 1); assert.match(b.element(`#modal`).innerHTML, /Sei già a/);
  b.element(`#al-jump`).onclick(); assert.equal(b.run(`cook.i`), p + 3);
  // avviso di un'altra preparazione: si riapre senza spostarsi
  b.run(`openFromAlert('?cucina=1&passo=9&p=123')`); assert.equal(b.run(`cook.i`), p + 3);
});

test(`dopo un ricaricamento restano le note e la ricetta collegata`, () => {
  const a = app(); plan(a, `state.notes={puntata:'la mia nota'}`);
  a.run(`mem.recipes=[{id:'r1',name:'Mia',created:1,versions:[{date:1,note:'',diff:[],cfg:snap(),bakes:[]}]}]; state.link={id:'r1',v:0}; rememberForm();`);
  a.clock.now = a.run(`R.steps[0].start`); a.run(`openCook(); cookNext();`);
  const b = reopen(a);
  assert.equal(b.run(`state.notes.puntata`), `la mia nota`); assert.equal(b.run(`state.link.id`), `r1`);
  b.run(`state.notes.staglio='altra'; syncRun();`);
  assert.equal(reopen(b).run(`state.notes.staglio`), `altra`);
});

test(`il server riceve gli avvisi solo se attivati, si aggiorna e si svuota alla fine`, async () => {
  const a = app(); plan(a); a.clock.now = a.run(`R.steps[0].start`) - H;
  a.run(`commitRun()`); await a.run(`pushSend()`);
  assert.equal(a.sent.length, 0, `senza attivazione non parte niente`);
  a.run(`PUSH.url='https://srv.test'; PUSH.key='AAAA'`);
  await a.run(`pushSend()`); a.run(`pushStop()`);
  assert.equal(a.sent.length, 0);
  await a.run(`pushEnable()`);
  assert.equal(a.run(`pushErr`), ``); assert.equal(a.sent.length, 1); assert.equal(a.sent[0].method, `PUT`); assert.match(a.sent[0].url, /\/piano\/[0-9a-f]{32}$/);
  assert.deepEqual(Object.keys(a.sent[0].body.items[0]).sort(), [`at`, `body`, `id`, `q`, `title`]);
  await a.run(`pushSend()`); assert.equal(a.sent.length, 1, `niente richieste uguali`);
  a.run(`cook.timer={i:cook.i,end:Date.now()+20*MIN}`); await a.run(`pushSend()`); assert.equal(a.sent.length, 2, `un timer nuovo aggiorna il server`);
  a.run(`endCookRun()`); assert.equal(a.sent.at(-1).method, `DELETE`);
});

test(`calendario: link al passaggio, righe entro 75 byte e identificativi stabili`, () => {
  const a = app(); plan(a); a.run(`commitRun()`);
  const ics = a.run(`buildIcs()`), ids = s => [...s.matchAll(/UID:(\S+)/g)].map(m => m[1]);
  for (const l of ics.split(`\r\n`)) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.match(ics.replace(/\r\n /g, ``), /URL:https:\/\/esempio\.it\/lievita\/\?cucina=1&passo=0&p=\d+/);
  a.clock.now = a.run(`R.steps[0].start`) + H; a.run(`openCook(); cookNext();`);
  const later = ids(a.run(`buildIcs()`).replace(/\r\n /g, ``));
  assert.ok(later.length && later.every(u => ids(ics.replace(/\r\n /g, ``)).includes(u)), `riscaricandolo gli eventi si aggiornano, non si doppiano`);
});

test(`ricette incomplete o archivio danneggiato non bloccano l'app`, () => {
  const good = { id: `ok1`, name: `Buona`, versions: [{ date: 1, cfg: { style: `classica` } }] };
  const a = app(new Map([[`lievita.v1`, JSON.stringify({ recipes: [good, { id: `x`, versions: [] }, { id: `"><img src=x>`, name: `B`, versions: [{ cfg: { style: `classica` }, bakes: [{ rating: 99 }] }] }] })]]));
  a.run(`load(); renderRecipes();`);
  assert.equal(a.run(`mem.recipes.length`), 2); assert.doesNotMatch(a.element(`#view-rec`).innerHTML, /<img src=x/);
  const d = new Map([[`lievita.v1`, `{"recipes":[{`]]), b = app(d); b.run(`load(); rememberForm();`);
  assert.equal(d.get(`lievita.v1.rotto`), `{"recipes":[{`); assert.equal(b.run(`badStore`), true);
});

test(`la sera tardi non si propone una giornata con passaggi per tutta la notte`, () => {
  const a = app(new Map(), { now: +new Date(2026, 11, 22, 22, 14) });
  a.run(`Object.assign(state,{style:'semola',flour:'semola',prepMode:'plan',plan:null,n:2}); state.dinner=new Date(2026,11,23,9,0); R=compute();`);
  assert.ok(a.run(`!R.plans.giornata.ok`)); assert.match(a.run(`R.plans.giornata.reason`), /di notte/);
  a.run(`state.nightOk=true; R=compute();`); assert.ok(a.run(`R.plans.giornata.ok`));
  // una cena alle 23:30 iniziando nel pomeriggio resta possibile
  const b = app(new Map(), { now: +new Date(2026, 11, 22, 18) });
  b.run(`Object.assign(state,{style:'classica',prepMode:'plan',plan:null}); state.dinner=new Date(2026,11,22,23,30); R=compute();`); assert.ok(b.run(`R.plans.giornata.ok`));
});

/* ---------- server ---------- */
const server = import(pathToFileURL(path.join(root, `server`, `worker.js`)).href);
const UA = { p256dh: `BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4`, auth: `BTBZMqHH6r4Tts7J_aSIgg` };

test(`server: la cifratura riproduce l'esempio della RFC 8291`, async () => {
  const { encrypt, b64u, unb64u } = await server, pub = `BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8`, raw = unb64u(pub);
  const jwk = { kty: `EC`, crv: `P-256`, x: b64u(raw.slice(1, 33)), y: b64u(raw.slice(33)), d: `yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw` }, EC = { name: `ECDH`, namedCurve: `P-256` };
  const pair = { publicKey: await crypto.subtle.importKey(`raw`, raw, EC, true, []), privateKey: await crypto.subtle.importKey(`jwk`, jwk, EC, false, [`deriveBits`]) };
  const out = await encrypt(`When I grow up, I want to be a watermelon`, UA.p256dh, UA.auth, { salt: unb64u(`DGv6ra1nlYgDCS1FRnbzlw`), pair });
  assert.equal(b64u(out), `DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN`);
});

async function device() {
  const S = await server, k = await crypto.subtle.generateKey({ name: `ECDSA`, namedCurve: `P-256` }, true, [`sign`, `verify`]);
  const env = { APP_URL: `https://esempio.it/lievita/`, VAPID_PUBLIC: S.b64u(await crypto.subtle.exportKey(`raw`, k.publicKey)), VAPID_PRIVATE: (await crypto.subtle.exportKey(`jwk`, k.privateKey)).d };
  const db = new Map(), storage = { alarm: null, get: async x => structuredClone(db.get(x)), put: async (x, v) => { db.set(x, structuredClone(v)); }, deleteAll: async () => db.clear(), setAlarm: async t => { storage.alarm = t; }, deleteAlarm: async () => { storage.alarm = null; } };
  const r = new S.Reminder({ storage }, env), put = b => r.fetch(new Request(`https://do/`, { method: `PUT`, body: JSON.stringify(b) }));
  return { S, k, env, db, storage, r, put };
}
const SUB = { endpoint: `https://web.push.apple.com/abc`, keys: UA };

test(`server: firma VAPID valida e indirizzi ammessi solo dei servizi push`, async () => {
  const { S, k, env } = await device();
  const [, t] = /t=([^,]+)/.exec(await S.vapid(SUB.endpoint, env)), [h, c, sig] = t.split(`.`);
  assert.ok(await crypto.subtle.verify({ name: `ECDSA`, hash: `SHA-256` }, k.publicKey, S.unb64u(sig), new TextEncoder().encode(`${h}.${c}`)));
  assert.equal(JSON.parse(Buffer.from(c, `base64url`)).aud, `https://web.push.apple.com`);
  const at = Date.now() + H, items = [{ id: `a`, at, title: `x`, q: `?cucina=1&passo=2&p=5` }, { id: `b`, at: at - 9 * H, title: `vecchio` }];
  assert.equal(S.cleanPlan({ sub: SUB, items }).items.length, 1);
  for (const endpoint of [`https://interno.local/`, `http://fcm.googleapis.com/x`, `https://fcm.googleapis.com.evil.it/`, `https://127.0.0.1/`, `https://web.push.apple.com:8443/x`]) assert.equal(S.cleanPlan({ sub: { ...SUB, endpoint }, items }), null, endpoint);
});

test(`server: manda all'ora giusta, riprova se la rete manca, si svuota alla fine o se le notifiche sono state tolte`, async t => {
  const { db, storage, r, put } = await device(), real = Date.now, realFetch = globalThis.fetch, base = real(); let now = base, status = 201, calls = 0, during = null;
  Date.now = () => now; globalThis.fetch = async () => { calls++; if (during) { const f = during; during = null; await f(); } if (status === 0) throw Error(`rete`); return new Response(null, { status }); };
  t.after(() => { Date.now = real; globalThis.fetch = realFetch; });
  const items = [1, 2, 3].map(h => ({ id: `s${h}`, at: base + h * H, title: `Passo ${h}` }));
  assert.equal((await (await put({ sub: SUB, items })).json()).items, 3); assert.equal(storage.alarm, items[0].at);
  now = items[0].at; await r.alarm(); assert.equal(calls, 1); assert.equal(storage.alarm, items[1].at);
  now = items[1].at; status = 0; await r.alarm(); assert.equal(storage.alarm, now + MIN, `riprova dopo un minuto`);
  now += MIN; status = 201; await r.alarm(); assert.equal(db.get(`plan`).items.length, 1);
  // un piano nuovo arriva mentre si invia: non viene sovrascritto da quello vecchio
  now = items[2].at; during = () => put({ sub: SUB, items: [{ id: `s4`, at: base + 5 * H, title: `Passo 4` }] });
  await r.alarm(); assert.equal(db.get(`plan`).items[0].id, `s4`); assert.equal(storage.alarm, base + 5 * H);
  now = base + 5 * H; await r.alarm(); assert.equal(db.size, 0); assert.equal(storage.alarm, null);
  await put({ sub: SUB, items: [{ id: `s9`, at: now + H, title: `x` }, { id: `s10`, at: now + 2 * H, title: `y` }] }); now += H; status = 410; await r.alarm(); assert.equal(db.size, 0);
});

test(`server: solo dall'indirizzo dell'app e con un codice valido`, async () => {
  const { S, env, r } = await device(), id = `a`.repeat(32), e = { ...env, REMINDER: { idFromName: x => x, get: () => ({ fetch: (u, o) => r.fetch(new Request(u, o)) }) } };
  const go = (p, origin, method = `DELETE`) => S.default.fetch(new Request(`https://srv${p}`, { method, headers: { Origin: origin } }), e);
  assert.equal((await go(`/piano/${id}`, `https://altro.it`)).status, 403);
  assert.equal((await go(`/piano/${id}`, `https://esempio.it`)).status, 204);
  assert.equal((await go(`/piano/corto`, `https://esempio.it`)).status, 404);
  assert.equal((await go(`/piano/${id}`, `https://esempio.it`, `OPTIONS`)).headers.get(`Access-Control-Allow-Origin`), `https://esempio.it`);
});

/* ---------- service worker ---------- */
test(`service worker: mostra l'avviso e il tocco riporta all'app aperta o la apre`, async () => {
  const on = {}, log = []; let windows = [];
  const self = { location: { href: `https://esempio.it/lievita/sw.js`, origin: `https://esempio.it` }, addEventListener: (k, f) => { on[k] = f; }, registration: { showNotification: async (t, o) => { log.push([t, o]); } }, clients: { matchAll: async () => windows, openWindow: async u => { log.push([`apri`, u]); } } };
  vm.runInNewContext(fs.readFileSync(path.join(root, `sw.js`), `utf8`), { self, URL, caches: {}, fetch, Response, setTimeout, Promise });
  const fire = async (k, e) => { let p; on[k]({ ...e, waitUntil: x => { p = x; } }); await p; };
  const { payload } = await server, url = `https://esempio.it/lievita/?cucina=1&passo=3&p=7`;
  await fire(`push`, { data: { json: () => JSON.parse(payload({ id: `a`, title: `Pizza: Panetti`, body: `b`, q: `?cucina=1&passo=3&p=7` }, { APP_URL: `https://esempio.it/lievita/` })) } });
  assert.equal(log[0][0], `Pizza: Panetti`); assert.equal(log[0][1].data.url, url);
  const notification = { close() {}, data: { url } };
  await fire(`notificationclick`, { notification }); assert.equal(log[1][1], url);
  windows = [{ url: `https://esempio.it/lievita/`, focus: async () => log.push([`avanti`]), postMessage: m => log.push([`msg`, m.q]) }];
  await fire(`notificationclick`, { notification }); assert.equal(log[2][0], `avanti`); assert.equal(log[3][1], `?cucina=1&passo=3&p=7`);
  windows = []; await fire(`notificationclick`, { notification: { close() {}, data: { url: `https://male.it/` } } }); assert.equal(log[4][1], `https://esempio.it/lievita/?cucina=1`);
});
