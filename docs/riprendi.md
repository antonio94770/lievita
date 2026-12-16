# Riprendere un impasto a metà (“Ho già iniziato”)

Dal 6 dicembre 2026. Nella pagina Quando la terza scelta di “Come ti organizzi?” è **Ho già iniziato**. L'utente dice:

- **a che punto è** (`startedPhase`):
  - `impasto`: ha appena impastato. Vale il percorso di sempre, con `startedAt` e il lievito già messo (vedi `docs/pane.md`).
  - `puntata`: prima lievitazione, impasto intero fuori dal frigo.
  - `frigo`: impasto in frigo. Per la pizza tonda si dice anche se è in panetti o in un unico blocco (`startedBulk`).
  - `appretto`: panetti, palla, pane o panini già formati, in ultima lievitazione. Vale anche appena tolti dal frigo.
  - `frigobreve`: pane formato in frigo nel cestino. Solo per pagnotta e pane di semola.
  - Biga o poolish pronti: è il vecchio `prepMode:'existing'`, ora dentro questa scelta. Solo per la pizza.
- **da quando** è in quella fase (`prepFrom`): fino a 48 ore prima, 96 per il frigo e 24 per il pane formato in frigo (`MID_MAX`);
- **com'è adesso**, facoltativo:
  - quanto è cresciuto (`startedRise`), con le stesse risposte dei controlli della modalità cucina (`RISE_G`, `FRIDGE_G`, `PROOF_P`);
  - com'è al tatto (`startedFeel`: liscio, appiccicoso, molle, sodo).

Il piano si chiama `mid` (`PLANS.mid`) e lo costruisce `buildMidPlan`. Non sostituisce le lievitazioni: con `midPhase(cfg)` è l'unico percorso possibile, e nelle ricette salvate non finisce mai (`snap`, `restoreForm`).

## Come si calcola

1. **Le fasi già fatte** hanno durate di riferimento (`midDur`), alla temperatura di casa. Servono solo alla tabella di marcia; nel piano si raccolgono nella riga “Già fatto”.
2. **La fase in corso** dura quanto è già passato più quello che manca:
   - **prima lievitazione:** si usa la crescita voluta, la stessa dei controlli in cucina (`MID_TARGET`: 0,3 per tutta la pizza, teglia compresa, e 0,9 per pane e bun). Con la crescita detta dall'utente si stima il tempo che manca (`timeToTarget`, limitato verso l'alto) e lo si fonde con quello previsto (`midRem`): con poco tempo passato la stima dalla crescita è incerta. “Più del doppio” vuol dire andato oltre: si va avanti subito e il frigo di attesa resta limitato.
   - **frigo:** il frigo in corso è il cuscinetto. Dura quanto serve per arrivare all'ora scelta, fino al limite della farina (`ageMax`). La crescita in frigo (`fridgeVerdict`) accorcia o allunga la lievitazione fuori. Se è andato oltre, il frigo dura al massimo altre 2 ore.
   - **ultima lievitazione:** si parte dalla prova del dito (`PROOF_P`): “l'impronta resta” vuol dire andato oltre, si limita il frigo di attesa al massimo a 2 ore (avvisando esplicitamente) e si inforna appena il forno è caldo.
3. **Per arrivare all'ora scelta** ci sono diversi modi (`cands`), e si sceglie il più semplice che ci sta:
   - senza frigo, allungando di poco l'ultima lievitazione (`slack`);
   - con il frigo:
     - dopo la prima lievitazione: i panetti fatti vanno in frigo, oppure la massa va in frigo e si forma dopo;
     - durante l'ultima lievitazione: i panetti vanno in frigo e poi finiscono fuori, con un'ora in più perché escono freddi. Il pane tondo va nel cestino in frigo e poi in forno freddo.
4. **Il forno va acceso prima:** l'ora più vicina non può essere prima della fine del preriscaldo (`ovenH`). Se l'impasto è pronto prima, aspetta. I consigli dicono di tenerlo in frigo intanto, se gonfia troppo.
5. **Le ore possibili** (`range.earliest`, `range.latest`) sono al quarto d'ora. Se la finestra è più stretta di un quarto d'ora resta una sola ora, al minuto. Fuori dalla finestra il piano non si fa e l'app dice l'ora più vicina o la più lontana.

Il lievito delle dosi di riferimento è calcolato sulle fasi del piano (`heqOf`). Serve solo come confronto, perché gli ingredienti sono già nell'impasto.

## Pizza in frigo in un unico blocco

Prima la pizza tonda andava in frigo solo in panetti. Ora, se l'utente dice che l'ha messa in un blocco, i passaggi diventano: frigo, “Fuori dal frigo: forma i panetti” con l'impasto ancora freddo, poi almeno 3,5 ore di lievitazione fuori (`Abulk`), come nella teglia. In `makeSteps` ci sono `bulkFridge` e `fromFridge`.

## Cosa vede l'utente

- **Pagina Quando:**
  - le fasi come schede;
  - l'ora in cui è cominciata la fase (per il frigo, di base le 21 della sera prima, se sono passate da 2 a 20 ore);
  - quanto è cresciuto, con i disegni dei controlli in cucina, e com'è al tatto;
  - le ore possibili: al più presto, le ore solite che ci stanno, al più tardi (`midReadyHtml`). Cambiando fase, ora o risposta, l'ora scelta resta se ci sta, se no si sposta alla più vicina (`midFitDinner`).
- **Barra in basso:** il pulsante “Come continuare” porta dritti al piano. Le altre pagine hanno già i valori giusti. Dopo aver visto il piano compare “Torna al piano”.
- **Piano (“Come continuare”):**
  - riquadro “Da dove riparti” con i consigli (`midAdviceHtml`): dove si trova, cosa fare adesso e quando, cosa fare secondo com'è al tatto;
  - dosi di riferimento chiuse, perché sono già nell'impasto;
  - niente “Prima di partire” (`readyKeys` vuoto);
  - i passaggi già fatti in una riga.
  - **La fase in corso** ha in cima gli stessi consigli. Se è il frigo, il testo si sostituisce: diceva come metterlo in frigo, ed è già fatto.
  - **Il frigo aggiunto per aspettare** diventa un passaggio da fare: “Metti i panetti in frigo”, con l'ora in cui toglierli (`midSteps`).
- **Modalità cucina:** come per “Ho appena impastato”, i passaggi prima di adesso risultano fatti e si riparte dalla fase in corso (`startedIndex`), senza la lista “Hai tutto?”. I controlli in cucina restano quelli di sempre, evitando di ripetere il controllo `frigo` se l'utente ha già indicato la crescita in frigo e mancano meno di 2 ore all'uscita.

## Limiti

Sono euristiche, come i controlli della modalità cucina, da provare in cucina:

- le durate delle fasi già fatte sono di riferimento;
- la stima del tempo che manca dipende dalla risposta dell'utente sulla crescita;
- un pane non tondo già formato non ha un frigo per aspettare: va cotto nella sua finestra, che può essere di un'ora sola;
- la notte non conta: chi ha l'impasto in mano può dover fare un passaggio tardi, e le ore lo mostrano.

Test in `test/riprendi.test.js`.
