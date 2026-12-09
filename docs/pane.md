# Pane: modello, assunzioni e limiti

Dal 25 novembre 2026 Lievita prepara anche il pane in casa. È un **percorso calcolato, da provare in cucina**: nessuna dose del pane è ancora stata verificata dal team. L'app lo dice nel piano.

## Come è innestato nel codice

- I pani sono voci di `STYLES` con `bread:true`. Così ricette salvate, versioni, note, calendario, modalità cucina ed esportazione funzionano senza un formato nuovo: una ricetta di pane è una ricetta con `style:'pagnotta'` (o un altro pane).
- `catOf(style)` dice se uno stile è `pizza` o `pane`. `FLOURS[k].cats` e `OVENS[k].cats` dicono in quale categoria compaiono farine e forni.
- `buildPlan` passa a `buildBreadPlan` quando lo stile è un pane. Le scelte di cottura sono in `breadBakeInfo`, i passaggi in `makeBreadSteps`, i testi su differenze e segreti in `breadCompareHtml` e `breadSecretsHtml`.
- Cambiando stile da pizza a pane (`switchStyle`) si passa alla farina consigliata per quel pane, a un forno adatto, all'impasto diretto e a un pane solo; al ritorno, a farina e forno da pizza e a 4 pizze.

## Tipi di pane

| Chiave | Pane | Farina consigliata | Acqua | Altro | Forma | Cottura |
|---|---|---|---|---|---|---|
| `pagnotta` | Pagnotta casereccia | 0 media | 68% | sale 2% | cestino | 240 → 220 °C, vapore |
| `filoni` | Filoncini | 0 media | 65% | sale 2% | filone | 240 → 220 °C, vapore |
| `ciabatta` | Ciabatta | forte (almeno il mix) | 78% | sale 2,2%, pieghe sempre | non si forma | 240 → 220 °C, vapore |
| `siciliano` | Pane siciliano (mafalda) | semola rimacinata | 65% | sale 2,2%, zucchero o malto 1%, sesamo | serpentina, non si incide | 230 → 210 °C, vapore |
| `pugliese` | Pane pugliese (tipo Altamura) | semola rimacinata | 70% | sale 2%, pane da 1,3 kg | piegato “a cavallo”, non si incide | 240 → 220 °C, vapore, 15 min finali a 170 °C con lo sportello socchiuso |
| `semola` | Pane di semola | semola rimacinata | 72% | sale 2% | cestino | 230 → 210 °C, vapore |
| `integrale` | Pane integrale in cassetta | integrale | 75% | sale 2% | stampo | 220 → 200 °C, vapore |
| `cassetta` | Pan bauletto | 0 media | 60% | sale 1,8%, olio 5%, zucchero 4% | stampo | 180 °C, senza vapore |

**Forni limitati.** Uno stile può avere `ovens`, l'elenco dei forni ammessi: siciliano e pugliese escludono la pentola di ghisa, dove la forma non entra. La pagina Cucina mostra solo quelli; se un forno escluso arriva da una ricetta salvata, `breadBakeInfo` usa la teglia e lo dice in un avviso.

**Asciugatura della crosta.** Con `dry` gli ultimi minuti si cuociono a 170 °C con lo sportello socchiuso: 15 minuti per il pugliese, 10 per il pane di semola, in entrambi i casi solo da 800 g in su (un pane piccolo si seccherebbe) (proposta 4 della ricerca del 25 novembre, ricavata da Forno e Pietra). Il pane pugliese, oltre 1,1 kg, raffredda 3 ore.

Il pane di Altamura DOP usa lievito madre e grani locali: l'app propone una versione di casa con il lievito di birra e lo dice in un avviso.

`ball` è il peso crudo di ogni pane (pagnotta 900 g, filoncino 300 g, ciabatta 450 g, stampo 750–800 g). L'utente lo cambia nella pagina Quando, e il valore finisce in `over.ball`, salvato con la ricetta.

## Lievitazioni

Solo impasto diretto, con due percorsi:

- **In giornata** (3–8 ore; se un passaggio dall'inizio alla fine della cottura cade di notte si parte alle 7:30 con almeno 3 ore, altrimenti la giornata non è proposta: il pane pronto alle 13 o per colazione va fatto con la notte in frigo): impasto 30 min, puntata pari al 55% del tempo dopo impasto e formatura (1–4,5 ore), formatura 15 min, appretto con il resto. Con le pieghe (idratazione ≥ 66% o ciabatta) ogni serie parte dopo un riposo contato dalla fine della precedente (vedi sotto, “Pieghe del pane”).
- **24 ore**: impasto, puntata (2 ore con pieghe, altrimenti 1,5), frigo con l'impasto in un'unica massa, formatura, appretto di `3,5 h / fT(casa)` tra 2,5 e 5 ore (il pane formato con l'impasto freddo è lento). Lo spostamento notturno è lo stesso della pizza (funzione `avoidNight`).

Biga e poolish per il pane non sono ancora supportati.

### Impasti molto bagnati e frigo breve (27 novembre 2026)

Dal confronto con la pagnotta in pentola di Davide Zambelli (`docs/ricerca/zambelli-pane-2026-11-27.md`):

- **Impasto in ciotola** quando l'idratazione è almeno del 72% e si impasta a mano (esclusa la ciabatta, che ha già il suo testo): 15 minuti di riposo dopo aver mescolato, poi 3–4 minuti tirando l'impasto dal fondo verso l'alto e ruotando la ciotola. Sul piano un impasto così si attacca dappertutto. Con l'impastatrice non cambia nulla.
- **Laminazione** come prima serie di pieghe, con le stesse condizioni (chiave `pieghe1`, così le note restano al loro posto): sul piano bagnato l'impasto si allarga in un foglio sottilissimo e si richiude a pacchetto. Dura 10 minuti. Dal 7 dicembre 2026 vale solo per i pani a forma libera di grano tenero (`lamOn`): non nello stampo, dove la forma la tiene lo stampo, e non con metà o più di integrale e segale (la crusca strappa il foglio) o di semola (glutine corto e tenace). Lì, e quindi anche nel pane di semola al 72% e nel pane integrale in cassetta, restano le pieghe in ciotola, senza pieghe a bobina.

**Pieghe del pane (4 dicembre 2026).** Prima le serie partivano ogni 20 minuti dall'inizio della puntata, come nella pizza: dopo i 10 minuti della laminazione l'impasto riposava solo 10 minuti. Ora ogni serie parte dopo un riposo contato dalla fine della precedente: 30 minuti quando la puntata lo permette (da 2 ore in su), al minimo 15; le pieghe finiscono almeno 10 minuti prima della formatura, altrimenti se ne fanno meno. Nel pane molto bagnato (≥ 72%, non ciabatta) dopo la laminazione la 2ª e la 3ª serie sono **pieghe a bobina** (coil fold): l'impasto si solleva dal centro e i lembi si ripiegano sotto, senza schiacciare le bolle. Con l'impastatrice, quando segue la laminazione, l'impasto si ferma quando è liscio e si stacca dalle pareti, senza arrivare al velo: un impasto meno lavorato tiene una mollica più aperta, e la forza la danno laminazione e pieghe. Animazione `HOW.coil`, video `HOW_VID.pieghe_bobina` (tu_valentina, “Pieghe coil folds, dette anche pieghe a bobina”, 2:45–3:55: un giro completo in ciotola; nel video consiglia 20–30 minuti di riposo tra un giro e l'altro). Revisione nata dal confronto con una risposta di Gemini sul piano di una pagnotta al 76%: la dose di lievito non è stata cambiata, resta da provare in cucina.
- **Frigo breve** (`frigobreve`, `CHILL_H` = 1,5 ore, le ricette dicono 1–2) dopo l'appretto, per i pani tondi nel cestino (`shape:'boule'`: pagnotta e pane di semola). L'impasto freddo si capovolge senza allargarsi e si incide netto, e il forno si scalda mentre il pane aspetta. In giornata c'è solo se a temperatura di casa restano almeno 3 ore; con la notte in frigo si accorcia il frigo lungo. In `heqOf` conta tutto alla temperatura media tra casa e frigo, perché in un'ora e mezza il pane si raffredda poco. In modalità cucina la prova del dito si fa **prima** di metterlo in frigo (dopo, l'impasto freddo risponde piano anche quando è pronto e il controllo ingannerebbe): se è in anticipo va in frigo subito e ci resta di più, se è indietro si aspetta fuori e gli orari slittano. Durata e effetto sulla crescita in forno vanno provati in cucina.

### Notte in frigo partendo più tardi, e pane formato in frigo (30 novembre 2026)

Prima la notte in frigo durava sempre 24 ore esatte: per il pane alle 12:30 di domani si doveva iniziare oggi alle 08:54, e se quell'ora era passata il percorso veniva scartato, anche di pochi minuti. In più, con l'impasto intero in frigo, per il pane a pranzo la formatura cadeva alle 4 di notte (appretto di 3,5 ore e frigo breve prima della cottura).

- **Partenza più tardi** (`lateStart`, vale anche per la pizza): se l'inizio previsto è passato si parte al prossimo quarto d'ora e il frigo si accorcia. Il lievito si ricalcola dalle ore equivalenti. Il piano lo dice in una nota.
  - Con la notte in frigo (24 ore, pane e pizza) basta che restino **8 ore** di frigo; con 48 e 72 ore resta anche il limite del 65% del previsto, così non diventano una sola notte. Prima del 4 dicembre 2026 il limite del 65% valeva anche per la 24 ore e scartava il caso tipico: pagnotta per domani alle 16, impasto alle 20:30.
  - Se puntata e pieghe finirebbero dopo le 23, la puntata prima del frigo si accorcia fino a mezz'ora (2 ore → 1,5 con le pieghe, 1,5 → 1 senza); il tempo tolto va al frigo. Se non basta, si accettano fino a mezzanotte, con l'avviso dei passaggi di notte: si parte adesso per scelta.
  - Nella pagnotta, se il frigo resterebbe sotto le 8 ore, il pane va in forno senza il frigo breve nel cestino e quell'ora e mezza passa alla notte.
- **Ho già iniziato a impastare** (`prepMode:'started'`, `prepFrom` = ora dell'impasto, `startedAt`): il piano parte esattamente da lì (`lateStart` con `anchor`), senza controlli sulla notte per i passaggi già fatti. In giornata le ore sono quelle che restano fino al pane (almeno 3, al massimo 8, 4 nei bun); con la notte in frigo il frigo va da 8 ore al 135% del previsto. Fuori da questi limiti l'app dice fino a che ora può essere pronto. Solo impasto diretto (con biga o poolish c'è “Ho già biga o poolish”), al massimo 48 ore indietro (`STARTED_MAX`). In modalità cucina i passaggi già passati risultano fatti e si riprende da quello in corso (`startedIndex`).
  - **Lievito già messo** (`startedYeast`): la dose vera, come fresco sulla farina stimata del piano (`startedYp`; il secco vale tre volte), dà con la curva al contrario (`heqForYp`) le ore equivalenti che servono. Con il frigo, a ora finale ferma, `fitYeast` sposta ore tra il frigo e la lievitazione fuori più vicina (l'appretto dopo il frigo, o la puntata del pane formato la sera): frigo almeno 8 ore, fuori tra 1,5 e 8 ore, a 5 minuti. Senza frigo le ore sono fissate da inizio e fine: si accetta uno scarto fino all'8%, altrimenti si dice a che ora sarà pronto. Esempio: pagnotta da 900 g iniziata alle 19:30, pronta alle 16 del giorno dopo: con 4,5 g di fresco (0,85%) frigo 12 ore e appretto 1 h 35 min invece di 10 ore e 3 h 30 min; con 2 g non ci sta e il pane può essere pronto dalle 17:45.
- **“Sono già qui” in modalità cucina** (`jumpTo`): nella tabella di marcia si sceglie il passaggio a cui si è arrivati. I passaggi prima risultano fatti e quello scelto comincia adesso: in ritardo si usa `tlPush` (il frigo lungo assorbe), in anticipo `tlPull` fino alla fine (prima si allunga il frigo, poi si anticipa l'ora finale).
- **Pane formato in frigo per la notte** (`shapedNight`, solo pagnotta e pane di semola, `shape:'boule'`): quando con l'impasto intero in frigo la formatura cadrebbe di notte, o il percorso non ci sta più, il pane si forma la sera e passa la notte nel cestino. Fasi: impasto, puntata più lunga a temperatura di casa (`3 / fT(casa)` ore, tra 2 e 4,5: 3 ore a 20 °C), formatura, `frigobreve` di `SHAPED_H` = 14 ore (tra il 65 e il 135%, almeno 8), poi in forno freddo, senza appretto. Le lavorazioni prima del frigo restano prima delle 23 (salvo “anche di notte”). È la tecnica dei panificatori per il pane del mattino, ed è lo stesso frigo breve della pagnotta, solo più lungo.
- In `heqOf` il `frigobreve` conta le prime 2 ore alla media tra casa e frigo e il resto alla temperatura del frigo (per 1,5 ore non cambia nulla). Esempio: a 20 °C circa 1% di lievito fresco, tra la notte con l'impasto intero (0,4–0,6%) e la giornata. **Calcolato, da provare in cucina**: soprattutto quanto deve crescere la puntata e se dopo 14 ore il pane freddo è pronto per il forno.
- Modalità cucina: a fine puntata deve essere **cresciuto di circa metà** (`shaped` nel controllo `rise`: sotto un terzo si aspetta, quasi raddoppiato si forma subito). Niente prova del dito sul pane freddo. La notte in frigo fa da cuscinetto come il frigo lungo (`tlFridge`): un'attesa a fine puntata la accorcia e il pane resta pronto alla stessa ora.
- Per il pane a cena resta l'impasto intero in frigo con l'appretto. Gli altri pani (filoncini, ciabatta, stampo…) non hanno ancora questa variante: per il pane a pranzo la formatura può ancora cadere di notte, e l'app lo segnala.

### Poco tempo: prima lievitazione al caldo (27 novembre 2026)

Nato dal confronto con un piano scritto da un'altra chat: pane di semola iniziato alle 16:30, sfornato alle 19:15. Si tratta del 3% di lievito fresco, acqua a 35 °C, un'ora di puntata nel forno spento con la luce accesa e circa 40 minuti di appretto. La dose che dà il nostro modello per quelle fasi è la stessa (circa 2,6–3%). Il limite fisso di 3 ore, invece, non lo permetteva.

- Spunta “Se il tempo è poco, posso far lievitare al caldo” nella pagina Quando (`state.warm`, ricordata in `mem.last` e in `cookCfg`). Compare solo per il pane (non i bun), quando la giornata non ci sta (o se è già attiva), con la casa sotto i 26 °C.
- Vale solo in giornata e solo quando le 3 ore a temperatura di casa non ci stanno: con più tempo il piano resta quello di sempre.
- Fasi (`warmSplit`): impasto 30 minuti a temperatura di casa, puntata a 27 °C (`WARM_T`) per almeno un'ora, formatura, appretto a temperatura di casa che copre il preriscaldo (il forno deve essere libero; almeno 30 minuti). Niente frigo breve.
- Il minimo non è più fisso (`warmMin`): è il tempo più corto in cui il lievito calcolato resta entro il 3% sulla farina. Il pan bauletto (`yeastK` 4) di solito non ci rientra e non ha la scorciatoia.
- DDT 26 °C, acqua fino a 35 °C.
- Nella pagina Quando “Quando può essere pronto?” propone anche questa scelta se fa guadagnare almeno mezz'ora; un tocco attiva la spunta. Ogni scelta mostra anche l'ora in cui il pane esce dal forno.
- L'app avvisa che il pane sa un po' di lievito, ha meno profumo e si conserva meno. **Calcolato, da provare in cucina.**

## Orari: si conta dall'ora del pane pronto

L'ora scelta dall'utente è quella in cui il pane è **cotto e raffreddato**. All'indietro: raffreddamento (1 ora fino a 450 g, 2 ore oltre, 1,5 ore per il pan bauletto), cottura, 10 minuti per incidere e infornare, poi l'appretto.

- Tempo in forno per infornata: `14 + 0,035 × peso` minuti (pan bauletto `15 + 0,03 × peso`), ciabatta × 0,85, tra 15 e 65. Dà circa 25 minuti per un filoncino da 300 g, 46 per una pagnotta da 900 g.
- Pentola: prima del preriscaldo a vuoto a 250 °C l'app ricorda di controllare le istruzioni della pentola (smalto, pomelli). Tra un pane e l'altro il forno torna a 250 °C, e ogni pane si incide appena prima di entrare. La carta forno deve reggere la temperatura: molte arrivano a 220–230 °C, quindi l'app lo dice in pentola, su pietra e acciaio e per la pizza sulla teglia rovente.
- Con più infornate il passaggio di cottura elenca gli orari di ognuna (in pentola anche quando togliere il coperchio); il timer vale per una fase e si riavvia.
- Infornate: in pentola un pane per volta, con 10 minuti per riscaldarla; altrimenti `cap` pani per volta (2, i filoncini 4; nel forno a legna almeno 6), con 5 minuti tra un'infornata e l'altra.
- Vapore: con la teglia d'acqua per il 40% della cottura (al massimo 15 minuti); in pentola con il coperchio per il 50% (al massimo 25).
- Preriscaldamento: teglia 30 minuti, pentola 45, acciaio 50, pietra 60, legna 120.

## Lievito

Stesso modello della pizza (`heqOf`, `yeastPct`), con due differenze:

1. **`yeastK` = 2** per i pani semplici, come per la teglia, e **4** per il pan bauletto (era 2,5 fino al 25 novembre 2026: le ricette arricchite raccolte stanno quasi tutte più in alto). Il pane è una massa grande che deve quasi raddoppiare due volte, più di un panetto da pizza; zucchero e grassi rallentano il lievito. Il frigo conta come per la teglia: le prime 4 ore alla temperatura media tra casa e frigo.
2. **`ferm`** delle farine con crusca: le ore equivalenti si moltiplicano per 1,1 (tipo 1) e 1,2 (integrale), perché queste farine fermentano più in fretta (più enzimi e sali minerali). Il risultato è un po' meno lievito.

Controllo di plausibilità, non una taratura (i test in `test/pane.test.js` lo verificano):

| Caso | Modello (fresco) | Valori tipici delle ricette di pane diretto |
|---|---|---|
| 24 ore, 17–18 in frigo, casa a 20 °C | circa 0,5% | 0,3–0,6% |
| 8 ore in giornata a 20 °C | circa 0,7% | 0,5–1% |
| 3,5 ore in giornata a 20 °C | 2,5–3% | 1,5–3% (il “pane veloce”) |

I valori a destra sono intervalli indicativi. Il 25 novembre 2026 sono stati confrontati con 31 ricette puntuali (video e siti, italiani e stranieri) in `docs/ricerca/riferimenti-pane.json`: per i pani semplici la mediana è 1,24 volte la dose dell'app (0,92 con il frigo), con una dispersione enorme; per i pani arricchiti 2,15 volte. Analisi e proposte in `docs/ricerca/pane-ricette-2026-11-25.md`.

## Temperatura dell'acqua

Come per la pizza, `3 × DDT − 2 × casa − attrito`, ma con la temperatura finale voluta un grado più alta: 24 °C in giornata e 23 °C con il frigo.

## Segreti e accorgimenti

Nel piano c'è il pannello “Segreti e accorgimenti”, diviso in sei gruppi: impasto, lievitazione e umidità, formatura e incisione, forno e vapore, dopo la cottura, “se qualcosa va storto”. I passaggi della modalità cucina ripetono i consigli che servono in quel momento: prova del velo, autolisi, contenitore trasparente, tazza d'acqua bollente nel forno spento per l'umidità (con l'avviso di toglierla prima di accenderlo), incisione a 45°, teglia d'acqua per il vapore, come togliere il vapore, prova del suono e temperatura al cuore (96–98 °C, pan bauletto 92–95), raffreddamento su griglia e conservazione.

Sono tecniche comuni della panificazione, riscritte con parole nostre. Prima di pubblicare va fatta la stessa revisione dei testi prevista per la pizza (punto 4 dei prossimi passi in `AGENTS.md`).

## Da fare

1. ~~Raccogliere ricette di pane diretto con dose, tempi e temperature~~ fatto (31 ricette, vedi sopra). Applicato: `yeastK` del pan bauletto da 2,5 a 4; tra i segreti c'è l'appretto in frigo per 1,5–2 ore.
2. Provare in cucina almeno pagnotta 24 ore, filoncini in giornata e pan bauletto.
3. Biga e poolish per il pane, poi il lievito madre.
