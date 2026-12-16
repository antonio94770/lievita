# Dopo la cottura: difetti e prossima versione

Dal 1° dicembre 2026 il voto finale della modalità cucina non è più solo stelle e una nota. L'utente tocca i difetti che ha visto, l'app spiega le cause probabili e propone le modifiche per la volta successiva. Con un tocco le modifiche diventano la versione nuova della ricetta.

## Perché

La prima pizza di un principiante quasi mai viene bene, e chi sbaglia di solito non sa perché. Prima il voto veniva salvato e basta. Ora chiude il giro che distingue Lievita (punto 4 di AGENTS.md): le ricette personali si adattano anche grazie alle cotture.

## Come funziona

1. **Difetti per categoria** (`FAULTS.pizza`, `FAULTS.pane`, `FAULTS.bun`, nel motore):
   - pizza: cornicione basso, gommosa, sa di lievito, si ritira, si buca, appiccicosa, bruciata sotto, fondo crudo, pallida, secca;
   - pane: piatto, mollica fitta, crepato, crosta pallida, mollica umida, crosta dura, sa di lievito;
   - bun: bassi, allargati, troppo scuri, secchi, sgonfi con le rughe, sanno di lievito.
2. **Contesto** (`faultCtx()`): forno, stile e forma, idratazione e limite della farina, olio, tangzhong, ore di frigo, impasto diretto o con prefermento, correzione del lievito già presente. Contano soprattutto le **ultime risposte ai controlli** della modalità cucina (`cookChecks()`).
3. **Lievito troppo o troppo poco?** `proofSignal(ch, x)` lo deduce dai controlli:
   - andato oltre: prova del dito “l'impronta resta”, frigo “enorme o afflosciato”, puntata “più del doppio”;
   - indietro: prova del dito “sodo”, “più gonfio ma sodo” solo se era davvero indietro (non quando era lo stato atteso al preriscaldo), puntata “uguale a prima” solo senza frigo dopo, oppure almeno due attese per impasto lento (`slowWaits`). Se la prova del dito finale è “pronto”, “uguale” prima del frigo non genera mai un falso “indietro”.

   Senza segnali l'app non tocca il lievito. Dà invece la nota sulla prova del dito, perché lo stesso difetto (cornicione basso, pane piatto) può venire da entrambe le cause. I segnali di maglia debole (`impasto`, `pieghe`) e prefermento oltre (`pref`) aggiungono consigli mirati.
4. **Consigli** (`diagnose`): titolo e mezza frase di spiegazione, un consiglio per titolo (vale il primo).
5. **Modifiche** (`fixChanges`):
   - **lievito** (`over.yk`): moltiplica il lievito calcolato, tra 0,5 e 2. Con più difetti vale la correzione più forte, non il prodotto. Segnali opposti si annullano. Si accumula sulle versioni precedenti (0,8 poi 0,75 dà 0,6);
   - **idratazione e olio:** punti sommati, al massimo ±3 d'acqua e ±2 d'olio, mai oltre il limite della farina;
   - **tangzhong:** proposto per i bun secchi, se non c'è già;
   - **note fisse** sui passaggi, solo se il passaggio esiste nel piano. Si aggiungono alle note dell'utente senza doppioni (`applyFix`).
6. **Una cosa alla volta:** di base è spuntata solo la prima modifica alle dosi (`fixDefaultOff`); le note sono spuntate tutte. L'utente può cambiare le spunte.
7. **Nuova versione** (`startFix`):
   - con una ricetta aperta, il voto va sulla versione usata e si apre “Nuova versione” con le differenze e una nota già scritta (“Dopo la cottura del…: difetti”);
   - senza ricetta, prima si salva la ricetta con il voto, poi si apre la versione 2;
   - annullando, la ricetta torna com'era.

La cottura salva anche `faults` (i difetti) e `checks` (le risposte ai controlli), visibili in “Le mie ricette”. Servono per raccogliere, più avanti, i percorsi che non funzionano.

## Correzione del lievito (`over.yk`)

- Si applica solo all'impasto diretto, in `buildPlan` (pizza) e nel percorso del pane e dei bun, prima dei tetti (3%, bun 4%). Con biga e poolish il lievito segue il prefermento: l'app lo dice nel piano.
- Il piano mostra l'avviso “Lievito −20% rispetto al calcolo”, così come “Personalizza la ricetta”. “Torna ai valori dello stile” la azzera.
- Le differenze tra versioni la elencano (“Lievito rispetto al calcolo: come da calcolo → −20%”).

## Limiti

Le regole sono scritte dal team da fonti incrociate sui difetti più comuni, come i controlli della modalità cucina. Sono euristiche, da provare in cucina:

- i fattori 0,75–0,85 e 1,15–1,2;
- i consigli per forno (grill, ripiano, preriscaldo);
- il limite di una sola modifica alle dosi.

Test in `test/dopo-cottura.test.js`.
