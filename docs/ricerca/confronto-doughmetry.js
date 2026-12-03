// Confronto tra le dosi di lievito di DoughMetry (3 dicembre 2026) e il motore di Lievita sulle stesse fasi.
// Si esegue con:  node docs/ricerca/confronto-doughmetry.js [index.html]
// Le fasi sono quelle mostrate da DoughMetry nella "tabella di marcia" (impasto, puntata, sviluppo dei panetti,
// frigo, fuori dal frigo). Il frigo è a 4 °C: DoughMetry non chiede la temperatura del frigo.
const fs = require(`node:fs`);
const path = require(`node:path`);
const vm = require(`node:vm`);

const file = process.argv[2] || path.join(__dirname, `..`, `..`, `index.html`);
const src = fs.readFileSync(file, `utf8`).match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const ctx = { Math, Date, Object, JSON, String, Number, Array };
vm.createContext(ctx);
vm.runInContext(src + `;this.E={heqOf,yeastPct};`, ctx);
const E = ctx.E;

// [nome, temperatura di casa, lievito fresco DoughMetry in %, fasi [tipo, ore, °C]]
const CASI = [
  [`Napoletana classica a mano, 33,5 h, casa 20 °C`, 20, 0.100, [[`ambiente`, 0.67, 20], [`ambiente`, 1, 20], [`ambiente`, 3.13, 20], [`frigo`, 23.03, 4], [`ambiente`, 5.67, 20]]],
  [`Napoletana classica a mano, 24,5 h, casa 20 °C`, 20, 0.100, [[`ambiente`, 0.67, 20], [`ambiente`, 1, 20], [`ambiente`, 3.13, 20], [`frigo`, 14.03, 4], [`ambiente`, 5.67, 20]]],
  [`Napoletana classica a mano, 24,5 h, casa 26 °C`, 26, 0.100, [[`ambiente`, 0.67, 26], [`ambiente`, 1, 26], [`ambiente`, 2.25, 26], [`frigo`, 16.92, 4], [`ambiente`, 3.67, 26]]],
  [`Pizza facile, 5 h, casa 22 °C`, 22, 0.70, [[`ambiente`, 0.83, 22], [`ambiente`, 2, 22], [`ambiente`, 1.52, 22]]],
  [`Pizza facile, 8 h, casa 22 °C`, 22, 0.50, [[`ambiente`, 0.83, 22], [`ambiente`, 3.75, 22], [`ambiente`, 2.77, 22]]],
];

for (const [nome, room, dm, fasi] of CASI) {
  const heq = E.heqOf(fasi, room, false);
  const lv = E.yeastPct(heq);
  console.log(`${nome}: Lievita ${lv.toFixed(2)}% · DoughMetry ${dm.toFixed(2)}% · DoughMetry/Lievita ${(dm / lv).toFixed(2)}`);
}
