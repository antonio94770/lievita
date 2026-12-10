// Confronto tra le dosi di lievito di Calcolapizza (Necchi Pizza Genio, 9 dicembre 2026) e il motore di Lievita
// sulle stesse fasi. Si esegue con:  node docs/ricerca/confronto-necchi.js [index.html]
// Le dosi Necchi vengono dalla risposta di https://pizzagenio.necchi.it/api/calcola (Napoletana classica,
// W 260, farina 00, 60% d'acqua, metodo automatico). Le fasi sono quelle che Calcolapizza restituisce:
// impasto 30 minuti, riposo a temperatura di casa, frigo in massa, appretto. Il frigo è a 4 °C:
// Calcolapizza non chiede la temperatura del frigo. Vedi docs/ricerca/necchi-calcolapizza-2026-12-09.md.
const fs = require(`node:fs`);
const path = require(`node:path`);
const vm = require(`node:vm`);

const file = process.argv[2] || path.join(__dirname, `..`, `..`, `index.html`);
const src = fs.readFileSync(file, `utf8`).match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const ctx = { Math, Date, Object, JSON, String, Number, Array };
vm.createContext(ctx);
vm.runInContext(src + `;this.E={heqOf,yeastPct};`, ctx);
const E = ctx.E;

const A = `ambiente`, F = `frigo`;
const dir = (T, h) => [[A, 0.5, T], [A, h - 0.5, T]];
const fr = (T, ri, frigo, app) => [[A, 0.5, T], [A, ri, T], [F, frigo, 4], [A, app, T]];
// [nome, casa °C, lievito fresco Necchi in %, fasi [tipo, ore, °C], frigo in massa?]
const CASI = [
  [`8 h, casa 16 °C, in giornata`, 16, 0.528, dir(16, 8)],
  [`12 h, casa 16 °C, in giornata`, 16, 0.344, dir(16, 12)],
  [`24 h, casa 16 °C, frigo`, 16, 0.212, fr(16, 1.5, 16, 6), true],
  [`48 h, casa 16 °C, frigo`, 16, 0.111, fr(16, 1.5, 40, 6), true],
  [`6 h, casa 20 °C, in giornata`, 20, 0.592, dir(20, 6)],
  [`8 h, casa 20 °C, in giornata`, 20, 0.434, dir(20, 8)],
  [`12 h, casa 20 °C, in giornata`, 20, 0.283, dir(20, 12)],
  [`24 h, casa 20 °C, frigo`, 20, 0.178, fr(20, 1, 17.5, 5), true],
  [`48 h, casa 20 °C, frigo`, 20, 0.093, fr(20, 1, 41.5, 5), true],
  [`72 h, casa 20 °C, frigo`, 20, 0.063, fr(20, 1, 65.5, 5), true],
  [`6 h, casa 22 °C, in giornata`, 22, 0.534, dir(22, 6)],
  [`8 h, casa 22 °C, in giornata`, 22, 0.392, dir(22, 8)],
  [`24 h, casa 22 °C, frigo`, 22, 0.164, fr(22, 1, 18.5, 4), true],
  [`8 h, casa 24 °C, in giornata`, 24, 0.354, dir(24, 8)],
  [`24 h, casa 24 °C, frigo`, 24, 0.152, fr(24, 0.5, 20, 3), true],
  [`6 h, casa 26 °C, in giornata`, 26, 0.435, dir(26, 6)],
  [`8 h, casa 26 °C, in giornata`, 26, 0.319, dir(26, 8)],
  [`12 h, casa 26 °C, in giornata`, 26, 0.208, dir(26, 12)],
  [`24 h, casa 26 °C, frigo`, 26, 0.138, fr(26, 0.5, 20.5, 2.5), true],
  [`8 h, casa 28 °C, in giornata`, 28, 0.288, dir(28, 8)],
  [`24 h, casa 28 °C, frigo`, 28, 0.125, fr(28, 0.5, 20.5, 2.5), true],
  // ricettario Necchi (casa 22–24 °C, preso 23): napoletana 2 h + 18 h frigo in massa + 4 h; romana express ~6 h
  [`Ricettario: napoletana 24 h (casa 23 °C)`, 23, 0.260, fr(23, 1.5, 18, 4), true],
  [`Ricettario: romana express 6 h (casa 23 °C)`, 23, 0.688, dir(23, 6)],
];

const r = [];
for (const [nome, room, nk, fasi, massa] of CASI) {
  const lv = E.yeastPct(E.heqOf(fasi, room, !!massa));
  r.push(nk / lv);
  console.log(`${nome}: Lievita ${lv.toFixed(3)}% · Necchi ${nk.toFixed(3)}% · Necchi/Lievita ${(nk / lv).toFixed(2)}`);
}
