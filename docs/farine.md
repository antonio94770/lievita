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
| Semola rimacinata | no | 90% | no | colore giallo, profumo, mollica che dura |
| Segale | no | 30% | no | sapore acidulo, mollica umida; quasi senza glutine |

La segale è nuova e c'è solo nei mix del pane: da sola non fa un pane che cresce. Il tetto del 30% è prudente: con più segale e solo lievito di birra il pane viene basso e colloso, e di solito si passa al lievito madre.

## Il modello

1. **Forza.** La W di un mix è circa la media pesata delle W: è la regola pratica usata da mulini e pizzaioli. Ogni farina ha una `w` indicativa: 00 185, per pizza 265, Manitoba 350, tipo 1 265, integrale 225, semola 265, segale 120. Per integrale, semola e segale non è la W del pacco, ma il valore che riproduce il loro `level`.
2. **Livello** dalla forza, per interpolazione su `LEVEL_W`: 120→0,5, 185→1, 225→1,5, 265→2, 290→2,5, 350→3.
3. **Acqua massima** dal livello (`HYD_L`: 55, 60, 65, 70, 78, 82) più `absorb`, la media pesata dell'acqua in più che bevono crusca e semola. Tipo 1 e semola +5, segale +10, integrale +15.
4. **Ore massime** dal livello (`HOURS_L`: 12, 24, 36, 48, 72, 72), meno le ore che ogni farina regge in meno rispetto alla sua forza (integrale 12, semola 24), pesate. Il risultato è arrotondato a 6 ore, minimo 12.
5. **Velocità di fermentazione** `ferm`: media pesata (tipo 1 1,1; integrale e segale 1,2). Moltiplica le ore equivalenti nel pane e, da oggi, anche nella pizza diretta. Le farine della pizza non hanno `ferm`, quindi i piani esistenti non cambiano.

Con le farine singole queste regole restituiscono esattamente `level`, `maxHyd` e `maxH` di `FLOURS` (lo verifica `test/farine.test.js`). Il mix di partenza dà livello 2,5, 78% e 72 ore, come prima.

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
| Polselli | Ideale per Pizza, Vivace | W |
| Molino Rossetto | Farina W330 | W, proteine |

Sono rimaste fuori le farine senza W né proteine sulla scheda del mulino, e quelle con dati non confrontabili:

- **Le 5 Stagioni**: niente W, proteine solo “sulla sostanza secca”, che sono più alte di quelle scritte sul pacco;
- **Molino Spadoni**: valori solo nelle immagini;
- **Divella**: W non dichiarata.

Per queste si usano le proteine del pacco (sotto). Le farine si aggiungono a `FLOUR_PRODUCTS` con la fonte, e il test `test/marche.test.js` controlla che la categoria sia coerente con la W.

## Come si usano nel calcolo

- `k` è la categoria di `FLOURS` da cui la farina prende le regole (per i mix, per i nomi del pane, per i consigli).
- **Con la W dichiarata** (00, 0, Manitoba) forza, acqua massima e ore si ricavano dalla W media con le tabelle del mix (`LEVEL_W`, `HYD_L`, `HOURS_L`). Caputo Pizzeria (W 260–280): forza media, 72% d'acqua, 54 ore. Caputo Classica (W 220–240) regge meno acqua della categoria “per pizza”.
- **Ore del mulino** (`h`): se il mulino le indica sono un tetto (Petra 5063: 48 ore).
- **Senza W** (Barilla 00, integrali, semole): valgono i numeri della categoria. Anche tipo 1, integrale e semola restano con i numeri della loro categoria, perché la loro W non si legge come quella delle farine bianche.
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
