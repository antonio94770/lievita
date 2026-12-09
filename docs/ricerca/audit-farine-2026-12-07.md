# Audit su farine, consigli e acqua (7 dicembre 2026)

Gemini 4 Neon (High), nell'editor Antigravity, ha analizzato farine, consigli per obiettivo, mix, farine di marca e idratazione di pizza, pane e bun. Abbiamo controllato ogni affermazione nel codice e facendo girare il motore in Node: quelle sul codice erano tutte giuste. Qui ci sono i risultati, cosa abbiamo corretto e cosa resta aperto. Le fonti esterne citate (schede dei mulini, video di pizzaioli e panificatori) vengono da ricerche senza pagine aperte e **non sono state ancora controllate**: valgono come piste, non come dati. Il prompt per verificarle è `prompt/8-farine-aperte.txt`.

## Confermato e corretto

| Problema | Cosa succedeva | Correzione |
|---|---|---|
| Laminazione dove non serve | Bastava `hyd >= 72`. Il pane integrale in cassetta (stampo, 100% integrale, 75%) e il pane di semola (72%) avevano la laminazione “in un foglio sottilissimo” e le pieghe a bobina. | `lamOn(S, parts, hyd)`: solo pane a forma libera (non ciabatta, non stampo), dal 72%, con meno di metà integrale e segale (`LAM_DARK`) e meno di metà semola (`LAM_SEMOLA`). Altrimenti pieghe in ciotola. Lo usano piano, “Quanta acqua?”, animazioni e video (`howCtx().lam`). |
| “Con un po' di integrale” → Manitoba pura | Su contemporanea e canotto la 100% Manitoba (zero fibre) usciva seconda. | Obiettivo `fibre` con `dark: 20`: almeno il 20% tra integrale, segale e tipo 1. Nuovo mix pizza “Forte con un po' di integrale” (80% Manitoba + 20% integrale) per canotto e teglia. |
| Manitoba pura prima per “alto” | Anche in giornata e a 24 ore con poca acqua (classica, contemporanea, romana, pagnotta, filoncini), contro i nostri stessi testi (`INFO.flour.forte`, difetto “gommosa”). | `strongPen`: nell'impasto diretto in giornata, o di 24 ore sotto il 72%, il punteggio scende da 0 (livello 2,5, il mix 70/30) a 4,5 punti (livello 3). Non per bun e pani morbidi. Con 48 ore, ciabatta e canotto la Manitoba resta la prima. |
| Consigli che ignorano biga e poolish | Con la biga poteva consigliare una farina che poi il piano rifiuta. | `methodMinLevel`: biga 2,5, biga lunga 3, poolish 2, le stesse soglie di `buildPrefermentPlan`. |
| Cornicione alto nella romana | La romana non ha cornicione. | `goalsFor(style)` toglie gli obiettivi con `skip`: “alto” per la romana, “più integrale” per i pani di semola (nessuna farina adatta). |
| Bun “più sapore” → 100% tipo 1 | Contraddiceva `bunWarnings`. | Nei bun al massimo il 30% di tipo 1, come nei mix. |
| Pan bauletto “che dura” → 100% semola | Non è più un pan bauletto. | Nel pane morbido in stampo meno di metà semola. Manitoba: “si conserva” da 3 a 2,5, come la farina 0. |
| `hydResult` uguale per tutte le pizze | Alla romana e alla teglia prometteva cornicione e stesura. | Testi propri: romana (croccantezza, mattarello), teglia (bolle all'interno, fondo, stesura con le dita). Anche la frase iniziale di “Quanta acqua?” cambia per stile. |
| Il mito dell'idratazione | “Più acqua dà un cornicione più leggero” senza condizioni. | “…se la farina la regge e il forno è abbastanza caldo”. Avviso per la pizza tonda nel forno di casa oltre il 70% e per chi impasta a mano con la consigliata dal 70%. La consigliata non cambia. |
| `prodVerdict` | Confrontava l'acqua dello stile, non quella con la farina (`hydShift`). Dava “adatta” alla 00 nei bun ricchi e a qualsiasi farina nei pani di semola e integrale. | Usa `hydShift`, controlla i bun ricchi come `candidateOk`, segnala “non è semola” e “non è integrale”. |
| Digeribilità | `INFO.plan` e l'avviso sul troppo lievito promettevano pizza “più” o “meno digeribile”. | Sapore, profumo e stesura al posto della digeribilità. |

Test in `test/audit-farine.test.js`; aggiornati `test/pane.test.js`, `test/come-si-fa.test.js` e `test/obiettivi.test.js`.

## Confermato, ancora aperto

- **Caputo Tipo 1:** la scheda dice 12% di proteine nel testo e 14% nella tabella, e consiglia 65% d'acqua e 8–12 ore. Restano i numeri della categoria tipo 1 (75%, 48 ore), con le proteine della tabella.
- **Polselli Manitoba (W 380):** la pagina dava errore il 9 dicembre 2026; si aggiunge quando si legge.

## Discutibile o non verificato

- Semola “che si strappa” se laminata: dipende dalla semola e dalla mano. Abbiamo tolto la laminazione dal 50% di semola in su per prudenza, non perché sia sbagliata in sé.

## Seconda parte: le schede dei mulini (9 dicembre 2026)

Con il prompt `prompt/8-farine-aperte.txt` Gemini 4 Neon ha letto le schede dei mulini e proposto otto modifiche. Questa volta le pagine erano aperte davvero. Le abbiamo riaperte noi il 9 dicembre 2026, e i numeri citati tornano tutti:

| Fonte | Cosa dice |
|---|---|
| Petra 5063 | W 260–280, acqua 55–70%, fino a 12 ore a 20 °C e 48 ore a 4 °C |
| Petra 0102 HP (tipo 1, in parte germogliato) | W 320–340, pizza al 60–70%, 4–6 ore a temperatura ambiente o 24–48 ore in frigo |
| Petra 1 (tipo 1) | W e P/L non espressi: con tanta fibra l'alveografo non dà risultati significativi; 60–90% d'acqua |
| Caputo Tipo 1 | W 250–270, 65% d'acqua, 8–12 ore; proteine 12% nel testo e 14% nella tabella |
| Polselli Classica, Vivace, Super, Italiana | W 270, 290, 360 (00) e 300 (tipo 1); niente proteine né ore |
| Molino Grassi 00 Pizza e Focaccia | W 290 ± 30, farinografo: assorbimento almeno 56 |
| Molino Grassi Manitoba Bio | W 380 ± 40, assorbimento 60 ± 2 |
| Molino Grassi semola per pane | W almeno 200, P/L almeno 1,7, assorbimento almeno 59 |
| Molino Grassi Tipo 1 Forte | W 380 ± 30, con glutine vitale aggiunto (solo in sacchi da 25 kg) |
| Molino Rachello, guida alla forza | pizza 24 ore W 260–320, alta idratazione W 300–350, biga e poolish W 260–320 |
| Fulvio Marino, pane integrale | 1 kg di integrale e 700 g d'acqua (70%), in cestino, a forma libera |
| Forno e Pietra, teglia in giornata | 55 g di semola su 365 g di farina (circa 15%) |
| Petra, pane 100% integrale | 80% d'acqua, cotto in pentola chiusa |

Il farinografo misura l'acqua per una consistenza fissa, non l'idratazione di una ricetta. Serve a confrontare le farine tra loro: la Manitoba (60) beve quasi quanto la semola (59) e più di una 00 da W 290 (56).

Cosa abbiamo fatto delle proposte:

1. **Curva senza gradino** (livello 2,5 a W 310, 76%, 60 ore): fatto. Il mix di partenza 70/30 passa da 78% e 72 ore a 73% e 54 ore; il testo del mix “Il rinforzo classico” è stato riscritto.
2. **Soglia di canotto e biga a 2,25:** fatto, anche per ciabatta e brioche bun, così tutte restano a circa W 290. Caputo Nuvola (W 270–290, livello 2,17) resta sotto.
3. **Petra 0102 HP dalla sua W:** fatto (`useW`): livello 2,75, 79%, tetto di 48 ore, anche nella pizza.
4. **Ore tolte dalla crusca nei mix:** fatto con un campo esplicito (`lost`: tipo 1 12, integrale e semola 24). Non abbiamo preso la metà di `absorb` per l'acqua massima: avrebbe abbassato anche il pane integrale in stampo.
5. **Pane integrale a forma libera:** l'acqua sale al massimo di 4 punti (pagnotta integrale al 72%, non più 77%).
6. **Semola nei mix per la pizza** fino al 30%, con il mix “Un po' di semola” (85/15).
7. **Manitoba nei pani di semola:** conta come la semola, quindi l'acqua non scende.
8. **A mano o con l'impastatrice:** nessuna modifica alle consigliate.

## Rifinitura dopo il controllo (9 dicembre 2026)

- **Obiettivo “Per lievitazioni lunghe”:** `strongPen` non penalizza più la Manitoba quando l'utente cerca una farina per 48–72 ore anche se il piano attuale è a 24 ore (es. romana o contemporanea a 24 h).
- **Petra 0102 HP (`useW`):** in `hydShift` conta come la Manitoba nei pani di semola e integrale (non scende più al 69% nel pane di semola o al 66% nell'integrale); in `flourProfile` la facilità di stesura nella pizza non scende mai sotto quella della Manitoba (2,0).
- **Romana e teglia senza “cornicione”:** etichette (`TRAIT_LBL`), frasi di confronto (`TRAIT_SAY`, `profileSay`), obiettivo “alto” della teglia (“Alta e piena di bolle”) e `flourEffect` usano termini propri dello stile; nella romana sparisce anche l'invito a salire d'acqua in “Quanta acqua?”.
- **Bun:** `bunWarnings` con tipo 1 consiglia al massimo il 30% con Manitoba (coerente con `mixIn.bun`) e non suggerisce di tagliare con Manitoba le tipo 1 già forti (es. Petra 0102 HP); aggiunta la riga sui liquidi di uova e patate in `bunCompareHtml` e nella sezione Personalizza.
- **Difficoltà in “Quanta acqua?”:** lo sconto per `absorb` è 0,25 a forma libera (resta 0,6 nello stampo) e l'impastatrice vale −4 punti invece di −2.
- **Testi precisi:** `prodVerdict` sul pane integrale dice “un altro pane nello stampo” (non “pane bianco”); `flourEffect` su una farina singola troppo debole non dice “serve più Manitoba” ma “serve una farina più forte o un mix con Manitoba”; il mix pizza “Un po' di semola” indica il limite del 71% per la teglia.

Test in `test/audit-farine.test.js` (seconda parte).
