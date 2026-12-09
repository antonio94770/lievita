# Mix di farine

Dal 30 novembre 2026 la scheda “Mix di farine” della pagina Ingredienti non è più fissa (70% farina per pizza + 30% Manitoba): l'utente compone il suo mix.

- **Pizza:** 2 farine.
- **Pane e bun:** fino a 3 farine.

Percentuali a passi del 5%, ogni farina almeno il 10%, totale sempre 100. Il mix si salva in `flourMix` (`[{k,pct}]`), solo quando `flour` è `mix`. Le ricette vecchie con `flour:'mix'` e senza `flourMix` usano il mix di partenza, quindi restano identiche.

## Farine ammesse

| Farina | Pizza | Pane | Bun | Cosa porta |
|---|---|---|---|---|
| 00 debole | fino al 90% | fino al 90% | fino al 90% | impasto più estensibile, mollica tenera, meno forza |
| Per pizza / farina 0 | 90% | 90% | 90% | base equilibrata |
| Manitoba | 90% | 90% | 90% | forza: più acqua, più ore, più volume |
| Tipo 1 | 50% | 90% | 30% | profumo di grano, colore nocciola, fermenta un po' più in fretta |
| Integrale | 30% | 90% | no | fibre e sapore, beve più acqua, fermenta più in fretta, meno volume |
| Semola rimacinata | 30% (dal 9 dicembre 2026) | 90% | no | colore giallo, profumo, mollica che dura |
| Segale | no | 30% | no | sapore acidulo, mollica umida; quasi senza glutine |

La segale è nuova e c'è solo nei mix del pane: da sola non fa un pane che cresce. Il tetto del 30% è prudente: con più segale e solo lievito di birra il pane viene basso e colloso, e di solito si passa al lievito madre.

## Il modello

1. **Forza.** La W di un mix è circa la media pesata delle W: è la regola pratica usata da mulini e pizzaioli. Ogni farina ha una `w` indicativa: 00 185, per pizza 265, Manitoba 350, tipo 1 265, integrale 225, semola 265, segale 120. Per integrale, semola e segale non è la W del pacco, ma il valore che riproduce il loro `level`.
2. **Livello** dalla forza, per interpolazione su `LEVEL_W`: 120→0,5, 185→1, 225→1,5, 265→2, 310→2,5, 350→3. Fino all'8 dicembre 2026 il 2,5 era a W 290: tra W 265 e 290 l'acqua saliva di 8 punti e le ore di 24, poi più niente. Nessun mulino promette 72 ore a una W 290 (vedi `docs/ricerca/audit-farine-2026-12-07.md`), quindi ora la curva sale senza gradino.
3. **Acqua massima** dal livello (`HYD_L`: 55, 60, 65, 70, 76, 82) più `absorb`, la media pesata dell'acqua in più che bevono crusca e semola. Tipo 1 e semola +5, segale +10, integrale +15.
4. **Ore massime** dal livello (`HOURS_L`: 12, 24, 36, 48, 60, 72), meno le ore che ogni farina toglie al mix (`lost`: tipo 1 12, integrale 24, semola 24), pesate. La crusca taglia la maglia: la media delle W sovrastima la forza di un mix con farine scure (50% Manitoba + 50% integrale: 42 ore, prima 66). Il risultato è arrotondato a 6 ore, minimo 12.
5. **Velocità di fermentazione** `ferm`: media pesata (tipo 1 1,1; integrale e segale 1,2). Moltiplica le ore equivalenti nel pane e, da oggi, anche nella pizza diretta. Le farine della pizza non hanno `ferm`, quindi i piani esistenti non cambiano.

Con le farine bianche queste regole restituiscono esattamente `level`, `maxHyd` e `maxH` di `FLOURS` (lo verifica `test/farine.test.js`); tipo 1, integrale e semola da sole restano con i numeri di `FLOURS`, perché `lost` vale solo nei mix. Dal 9 dicembre 2026 il mix di partenza 70/30 (W 291) dà livello 2,28, 73% e 54 ore (prima 2,5, 78% e 72): niente più 72 ore e la canotto si ferma al 73%. Per 72 ore serve una farina da W 350, cioè la Manitoba da sola. Le soglie che erano al livello 2,5 (canotto, ciabatta, brioche bun, biga) sono scese a 2,25, così restano sulla stessa W di prima, circa 290: il 30% di Manitoba con la farina per pizza basta ancora, il 25% no.

**Limiti.** È una stima: la media delle W è un'approssimazione nota, e crusca e segale indeboliscono la maglia più di quanto dica la media. I valori `absorb` e `ferm` sono prudenti e vanno provati in cucina, come quelli delle farine singole del pane (`docs/pane.md`).

## Mix consigliati

`MIX_PRESETS`, con pregi e difetti scritti da noi:

- **Pizza:**
  - il rinforzo classico 70/30;
  - 50/50 per canotto e teglia;
  - 00 rinforzata 80/20;
  - contemporanea con tipo 1 (50 Manitoba + 50 tipo 1);
  - rustica con 20% integrale.
- **Pane:**
  - semi-integrale 70/30;
  - metà semola;
  - rustico con segale (60 farina 0 + 25 integrale + 15 segale);
  - pane alto con tipo 1 (40 Manitoba + 60 tipo 1);
  - integrale che cresce (50/50 Manitoba e integrale).
- **Bun:**
  - 70 Manitoba + 30 farina 0, più facile da formare;
  - 80 Manitoba + 20 tipo 1.

## Nell'app

- **Editor (`mixEditorHtml`):**
  - barra colorata, una riga per farina con il menu e i pulsanti ±5 (`mixStep` prende i punti da un'altra farina), “Aggiungi una terza farina” (`mixAdd`), “Togli”;
  - riquadro “Cosa ottieni”: forza, acqua e ore massime, fermentazione più veloce, confronto con l'acqua dello stile e con `minLevel`;
  - mix consigliati.
- **Conferma:** prima di aver visto il piano il mix cambia subito. Dopo, o con una ricetta aperta, resta in bozza (`ui.mixDraft`) finché non si preme “Usa questo mix”, che apre la solita finestra di conferma (`flourMix`).
- **Dosi:** `mixGrams` divide la farina a 5 g; la prima farina prende il resto, così il totale torna. Le dosi compaiono nella tabella degli ingredienti (“di cui…”), nella pesata (“mescolale bene”), nella biga o nel poolish e nella lista “Prima di partire”, con una voce per farina (`farina`, `farina-<chiave>`).
- **Avvisi:** canotto, ciabatta e brioche bun dicono di alzare la Manitoba. Il pane di semola non avvisa se il mix ha almeno metà semola, e il pane integrale se ha almeno il 30% di integrale.

# Farine per marca (3 dicembre 2026)

Nella pagina Ingredienti, sopra le schede dei tipi, c'è “Cerca la tua farina”: un elenco di farine vere da cercare per marca o nome (`FLOUR_PRODUCTS`). Sotto resta la scelta per tipo, come prima. L'idea viene dall'analisi di DoughMetry (`docs/ricerca/doughmetry-2026-12-03.md`), ma i dati sono nostri: presi uno per uno dalle schede dei mulini, non dal loro catalogo.

## Da dove vengono i dati

Ogni farina ha la sua fonte (`src`), letta il 3 dicembre 2026:

| Marca | Farine | Dati sulla scheda |
|---|---|---|
| Caputo | Pizzeria, Classica, Alba, Nuvola, Aria, Saccorosso, Nuvola Super, Manitoba Oro, Tipo 1, Integrale | W, P/L, proteine |
| Barilla | 00, Tipo 0 Manitoba, Integrale, Semola rimacinata | proteine; W solo per la Manitoba (“oltre 350”) |
| Molino Grassi | 00 Pizza e Focaccia, Semola rimacinata per pane | W o proteine |
| Petra | 5063, 0102 HP | W, proteine, ore di lievitazione (48 ore in frigo) |
| Polselli | Ideale per Pizza, Classica, Vivace, Super, Italiana (tipo 1) | W |
| Molino Rossetto | Farina W330 | W, proteine |

Sono rimaste fuori le farine senza W né proteine sulla scheda del mulino, e quelle con dati non confrontabili:

- **Le 5 Stagioni**: niente W, proteine solo “sulla sostanza secca”, che sono più alte di quelle scritte sul pacco;
- **Molino Spadoni**: valori solo nelle immagini;
- **Divella**: W non dichiarata.

Per queste si usano le proteine del pacco (sotto). Le farine si aggiungono a `FLOUR_PRODUCTS` con la fonte, e il test `test/marche.test.js` controlla che la categoria sia coerente con la W.

## Come si usano nel calcolo

- `k` è la categoria di `FLOURS` da cui la farina prende le regole (per i mix, per i nomi del pane, per i consigli).
- **Con la W dichiarata** (00, 0, Manitoba) forza, acqua massima e ore si ricavano dalla W media con le tabelle del mix (`LEVEL_W`, `HYD_L`, `HOURS_L`). Caputo Pizzeria (W 260–280): forza media, 71% d'acqua, 48 ore. Caputo Classica (W 220–240) regge meno acqua della categoria “per pizza”.
- **Ore del mulino** (`h`): se il mulino le indica sono un tetto (Petra 5063: 48 ore).
- **Senza W** (Barilla 00, integrali, semole): valgono i numeri della categoria. Anche tipo 1, integrale e semola restano con i numeri della loro categoria, perché la loro W non si legge come quella delle farine bianche (Petra lo scrive sulla scheda della sua tipo 1: con tanta fibra l'alveografo non dà risultati significativi).
- **Eccezione `useW`:** Petra 0102 HP, tipo 1 in parte da grano germogliato, con W 320–340 e un uso dichiarato per la pizza (60–70% d'acqua, 24–48 ore in frigo). Prende forza, acqua e ore dalla W (livello 2,75, 79%, tetto di 48 ore), senza acqua in più per la crusca, e con `cats` compare anche nella pizza. Passando dal pane alla pizza la farina resta.
- La scelta si salva in `flourProd` (id) insieme a `flour` (la categoria). `prodOf` la considera solo se la categoria è ancora quella del prodotto: scegliendo un tipo il nome si toglie (`choicePatch`).

## Le proteine del pacco

Il pacco del supermercato riporta quasi sempre le proteine, quasi mai la W. Con “Non la trovi? Usa le proteine scritte sul pacco” l'utente scrive i grammi per 100 g (tra 8 e 16) e l'app sceglie la categoria (`flourProt`):

- sulle farine dell'elenco con W e proteine dichiarate vale circa **W = 60 × proteine − 480**;
- per prudenza togliamo 20 punti: `wFromProt(p) = 60·p − 500`, tra 150 e 380;
- sotto W 215 è debole, fino a 320 media, oltre forte. In pratica: fino a 11,5 g debole, da 12 a 13,5 g media, da 14 g forte.

Dalle proteine si sceglie **solo la categoria**, con i suoi numeri: le proteine da sole non bastano a dire la forza, e una stima più fine darebbe numeri più severi della categoria stessa. Vale solo per le farine bianche; per tipo 1, integrale e semola si sceglie il tipo.

## Nell'app

- Ogni farina dell'elenco ha un'etichetta per lo stile scelto: “adatta”, “con meno acqua” (lo stile vuole più acqua di quanta ne regge) o “troppo debole” (sotto il `minLevel` dello stile, per esempio la canotto).
- La scheda della farina scelta mostra forza, acqua, ore e il link alla scheda del mulino.
- Il nome della farina compare nel piano (ingredienti, “Le tue scelte”), nella lista “Prima di partire”, nelle differenze tra versioni e nelle segnalazioni.
- Niente foto delle confezioni: sono dei mulini e non si copiano. Solo il tipo (00, 0, 1…) in un riquadro.

# Come lo vuoi, cosa cambia e quanta acqua (6 dicembre 2026)

Prima la pagina Ingredienti dava solo numeri tecnici (W, acqua massima, ore) e chiedeva all'utente di sapere già quale farina o mix voleva. Nel pane non diceva nemmeno quante ore reggeva il mix. L'idratazione era un numero da scrivere in “Personalizza la ricetta”, senza spiegare cosa cambia, ed era ferma anche quando si aggiungevano farine che bevono più acqua.

## Il carattere delle farine

`FLOUR_TRAITS` dà a ogni farina un punteggio da 0 a 5 su cinque caratteri. Sono indicazioni scritte da noi per confrontare le farine, non misure:

| Farina | Volume | Sapore | Si conserva | Facile a mano | Fibre |
|---|---|---|---|---|---|
| 00 debole | 1,5 | 1 | 2 | 3 (pizza 4,5) | 0 |
| Farina 0 / per pizza | 3 | 2 | 2,5 | 4 | 0 |
| Manitoba | 5 | 1,5 | 2,5 | 3 (pizza 2, bun 2,5) | 0 |
| Tipo 1 | 3 | 4 | 3 | 3 | 2 |
| Integrale | 1,5 | 4,5 | 3 | 2 | 5 |
| Semola rimacinata | 2 | 4 | 4,5 | 2,5 | 1 |
| Segale | 0 | 5 | 5 | 0,5 | 4 |

- Nella pizza “facile” vuol dire che si stende bene (la Manitoba tira indietro); nei bun che si forma bene.
- Il carattere di un mix è la media pesata (`flourProfile`). Per una farina di marca con la W dichiarata, il volume segue la forza vera (`cfgProfile`).
- `profileSay` traduce le differenze rispetto alla farina dello stile in frasi (“cresce un po' di più, con una mollica più aperta”), con “appena” sotto 0,4 punti e “un po'” sotto 1. Aggiunge il colore: mollica più scura con almeno il 20% di integrale e segale, più gialla con la semola, nocciola con la tipo 1.
- `styleFlour(S)`: la farina per cui è pensato lo stile (nella pizza la farina per pizza).

Esempio: 70% farina 0, 20% Manitoba e 10% tipo 1 rispetto alla sola farina 0: cresce appena di più, sapore appena più deciso, appena più fibre; regge il 76% d'acqua (la farina 0 il 70%) e 66 ore.

## L'acqua segue la farina

Crusca e semola bevono più acqua (`absorb`, già usato per l'acqua massima). Ora l'idratazione consigliata si sposta di `HYD_ABSORB` = 0,6 punti per ogni punto di `absorb` di differenza rispetto alla farina dello stile (`hydShift`), poi resta entro quello che regge la farina:

- pagnotta (68%) con il 30% di integrale: 71%;
- pagnotta con sola integrale: 72% (dal 9 dicembre 2026 nel pane a forma libera l'acqua sale al massimo di 4 punti, `FREE_SHIFT`: senza stampo un integrale troppo bagnato si allarga; Fulvio Marino fa il suo pane integrale al 70%). Nello stampo nessun tetto;
- pane di semola (72%) con farina 0: 69%;
- pane di semola con la Manitoba: 72%. La Manitoba beve quasi quanto la semola (farinografo Molino Grassi: 60 ± 2 contro almeno 59, la 00 da W 290 almeno 56), quindi dove lo stile parte da semola o integrale conta come la semola (`FORTE_DRINK`) e l'acqua non scende. Nella pizza non cambia niente.

Vale per pizza e pane, non per il latte dei bun, e solo se l'utente non ha scelto la sua acqua. Il piano lo dice tra gli adattamenti. Stima da provare in cucina.

## Come lo vuoi

In cima alla pagina Ingredienti l'utente sceglie un obiettivo (`FLOUR_GOALS`):

- **pane:** alto e con i buchi, più saporito, che dura giorni, facile, più integrale;
- **pizza:** cornicione alto, più sapore, facile da stendere, per lievitazioni lunghe, con un po' di integrale;
- **bun:** il più soffice, facile da formare, più sapore.

`flourAdvice` mette in fila le farine singole della categoria e i mix consigliati (`flourCandidates`) con un punteggio: somma pesata dei caratteri dell'obiettivo, ore che reggono (solo per le lievitazioni lunghe), meno una penalità per ogni farina in più (più forte per “facile”) e se lo stile vuole più acqua di quanta ne regge la farina. Restano fuori (`candidateOk`):

- le farine sotto la forza minima dello stile (canotto, ciabatta, brioche);
- quelle che non reggono le ore della lievitazione scelta;
- per i pani di semola meno di metà semola, per il pane integrale meno del 30% di integrale;
- nei bun con uova o tanto burro le farine deboli;
- (dal 7 dicembre 2026) le farine sotto la forza che chiede il metodo della pizza (`methodMinLevel`: biga 2,25 (2,5 fino all'8 dicembre 2026), biga lunga 3, poolish 2), nei bun più del 30% di tipo 1, nel pan bauletto metà semola o più;
- per “più integrale” e “con un po' di integrale” (`dark`) le proposte con meno del 20% tra integrale, segale e tipo 1.

Dal 7 dicembre 2026 una farina forte nell'impasto diretto in giornata, o di 24 ore sotto il 72% d'acqua, perde punti (`strongPen`): da 0 al livello 2,5 (W 310) a 4,5 dal livello 3 (la Manitoba), perché viene tenace e gommosa. Non vale per bun, pani morbidi e per l'obiettivo “lievitazioni lunghe”. `goalsFor(style)` toglie gli obiettivi che non hanno senso per lo stile (`skip`: il cornicione alto nella romana, l'integrale nei pani di semola) e nella teglia adatta “alto” a “Alta e piena di bolle”. Nuovo mix pizza “Forte con un po' di integrale” (80% Manitoba + 20% integrale) per canotto e teglia. Dettagli in `docs/ricerca/audit-farine-2026-12-07.md`.

Si propongono le prime tre, con almeno un mix se ce n'è uno adatto. Ogni proposta mostra cosa cambia rispetto alla farina dello stile, l'acqua consigliata, le ore che regge, la fermentazione più veloce, i pregi e difetti già scritti, e “Usa questa farina” o “Usa questo mix”. Un mix scelto da qui imposta anche `flour:'mix'` (`choicePatch`). Dopo aver visto il piano chiede conferma come ogni altro cambio di farina; la finestra dice cosa cambia rispetto a prima e dove va l'acqua.

“Le farine a confronto” mostra la tabella dei caratteri, segale compresa. Nuovi mix consigliati: pizza “Un tocco di tipo 1”; pane “Bianco e più alto”, “Di tutti i giorni, più saporito” (l'esempio sopra), “Con un po' di semola”. “Contemporanea con tipo 1” si chiama ora “Forza e sapore con tipo 1”, perché si propone anche per altri stili.

## Cosa ottieni

Sotto le schede dei tipi, per la farina scelta (`flourNowHtml`) e nel mix (`mixEditorHtml`), il riquadro “Cosa ottieni” ha le barre del carattere (la tacca è la farina dello stile), le frasi di `profileSay`, l'acqua consigliata e quella massima, la notte in frigo (pane) o le ore (pizza), la fermentazione più veloce (dal 3%), gli avvisi. Sotto ogni farina del mix c'è un esempio di marca (la farina 0: “es. Caputo Nuvola”).

## Quanta acqua

Dopo la farina, per pizza e pane, la sezione “Quanta acqua?” (`hydChoices`, `hydBoxHtml`) propone la consigliata, 5 punti in meno, 4 e 8 in più, al massimo una oltre quello che regge la farina, più quella scelta dall'utente se è diversa. Per ognuna:

- **difficoltà** da facile a da esperti, sull'acqua “percepita”: meno quella che bevono crusca e semola (0,6 nello stampo, 0,25 a forma libera perché la crusca taglia comunque il glutine), meno 4 punti per stampo e ciabatta (non si formano), meno 4 con l'impastatrice. Soglie pane 64, 70, 76; pizza 63, 69, 74;
- **cosa viene**: mollica, crosta, cornicione, quanto si attacca. Romana (croccantezza, mattarello) e teglia (bolle all'interno, fondo, stesura con le dita) hanno testi propri dal 7 dicembre 2026. La frase iniziale dice che più acqua aiuta solo se farina e forno la reggono; avvisa per la pizza tonda nel forno di casa e per chi impasta a mano con la consigliata dal 70%;
- **passaggi che cambiano**, con le stesse soglie del motore (`HYD_FOLD` 66% pieghe, `HYD_LAM` 72% laminazione e pieghe a bobina nel pane con `lamOn`, `HYD_BOWL_PIZZA` 70% impasto in ciotola nella pizza). Il test controlla che ogni scelta dia davvero quei passaggi nel piano.

Toccare una scheda cambia subito l'acqua prima di aver visto il piano (`soft`), con la conferma dopo. La consigliata toglie la scelta dell'utente, così l'acqua torna a seguire la farina. “Come si lavora un impasto con tanta acqua” spiega mani bagnate, pieghe, laminazione e formatura. In “Personalizza la ricetta” resta il numero esatto, con un rimando a questa sezione.

Test in `test/obiettivi.test.js`.

## Mix con la semola nella pizza (9 dicembre 2026)

La semola rimacinata entra nei mix per la pizza fino al 30%, con il mix consigliato “Un po' di semola” (85% farina per pizza + 15% semola: 71% d'acqua, 42 ore). Serve soprattutto a teglia e tonda romana, per un fondo più croccante e dorato. Riferimenti: Forno e Pietra mette 55 g di semola su 365 g di farina nella teglia in giornata (circa 15%), e nelle ricette di romana si arriva intorno al 9%.
