# Lievita: guida al progetto per agenti e collaboratori

Leggi questo file prima di modificare qualcosa. Raccoglie le decisioni prese finora e il loro motivo.

## L'idea

Lievita è una web app in italiano per chi fa la pizza in casa per la prima volta. L'utente dice:

- che pizza vuole;
- quante pizze, oppure le misure della teglia;
- a che ora vuole la prima pizza in tavola;
- la temperatura di casa e del frigo;
- che forno ha;
- se impasta a mano o con l'impastatrice;
- che farina e che lievito ha.

L'app calcola le dosi, la quantità di lievito e l'orario di ogni passaggio, contando all'indietro dall'ora di cena. Poi lo guida con una modalità cucina, un passaggio alla volta.

Dal 25 novembre 2026 ci sono anche il pane in casa e i panini per burger e smash burger, con il tangzhong (vedi sotto). Più avanti si allargherà agli altri lievitati: focaccia, brioche, cornetti.

## Analisi di mercato (novembre 2026)

Esistono già molte app che calcolano dosi e orari partendo dall'ora di cena. Sono quasi tutte progetti di sviluppatori singoli con poche recensioni, quindi nessuna domina:

- Fornata, Crustly, Doughminator, PizzaCoach Pro, PizzaPlan, Pizzaiolo (Pizzateig Rechner), Impasto, Doughmate, MyPizzaTool, Kneady Pizza;
- l'app Ooni;
- DoughMetry (Vita da Pizzachef), con un catalogo di oltre mille farine e i forni per modello; analisi e confronto delle dosi in `docs/ricerca/doughmetry-2026-12-03.md`;
- Pizza Genio di Necchi (sito del forno: Calcolapizza, guida al forno, ricettario, community): interfaccia più chiara della nostra, calcolo del lievito più povero e sbagliato col caldo; analisi e confronto in `docs/ricerca/necchi-calcolapizza-2026-12-09.md`;
- in Italia PizzApp+ e Lievitati Lab. Lievitati Lab copre già pizza, pane e focaccia con una timeline personalizzata.

Ricette personali, diario delle cotture e versioni esistono, ma sparse tra app diverse e soprattutto in app inglesi per il pane (Rise, DoughBuddy+, BreadAdvisor, MyDoughDiary, Homebaker). Non abbiamo trovato un'app che metta insieme tutto questo:

- la ricetta dell'utente;
- lievito e orari ricalcolati per l'ora di cena e la temperatura;
- note fisse su ogni passaggio;
- versioni della ricetta;
- tutto in italiano e pensato per la pizza.

È questo lo spazio di Lievita.

**Come vogliamo distinguerci:**

1. **Davvero per il principiante.** Domande semplici, nessun gergo tecnico obbligatorio.
2. **Farine reali per paese.** Si parte dall'Italia, con marche come Caputo Pizzeria, Caputo Nuvola e Manitoba. Il motore però ragiona sulle caratteristiche della farina (forza, idratazione massima, ore massime di lievitazione), non sulla marca.
3. **Cottura specifica per ogni forno:** forno di casa con teglia, pietra o acciaio; fornetto tipo G3 Ferrari; forno a gas tipo Ooni o Gozney; forno a legna.
4. **Ricette personali che si adattano** a orario e temperatura, con note per passaggio, versioni e un voto per ogni cottura.
5. **Stili italiani:** napoletana classica, contemporanea, canotto, tonda romana, teglia. Le app straniere ragionano su "Neapolitan" e "New York".

## Decisioni prese

- **Nessuna AI dentro l'app.** I contenuti sono scritti dal team, verificati incrociando più fonti affidabili e riscritti con parole nostre. "Ricette scritte da persone" è anche un argomento di vendita. Le dosi vengono da formule deterministiche.
- **Diritto d'autore.** Tecniche e idee si possono usare. Testi, foto e video altrui non si copiano mai: si riscrive tutto. Se possibile si coinvolgono pizzaioli o panificatori come collaboratori citati.
- **Non tutto si può testare in cucina.** La fiducia nei numeri si costruisce così:
  - modelli consolidati per il rapporto tra lievito, tempo e temperatura;
  - consigli confermati da più fonti;
  - test reali solo sui percorsi principali;
  - in futuro, il voto degli utenti dopo ogni cottura per trovare i percorsi che non funzionano. Si può distinguere tra "testata dal team" e "calcolata".
- **Prima web app, Flutter solo dopo.** Il piano di validazione:
  1. motore verificato;
  2. test con 10–20 persone reali;
  3. web app;
  4. app nativa solo quando sappiamo cosa costruire.
- **Hosting su GitHub Pages:** solo file statici, nessun server.
- **Salvataggio nel browser** (localStorage), più esportazione e importazione in JSON. Limite noto: su iPhone Safari può cancellare i dati dei siti non aperti per circa 7 giorni, a meno che l'app sia aggiunta alla schermata Home. Quando servono account e sincronizzazione, il passo previsto è Supabase (o Firebase), chiamato direttamente dalla pagina statica.
- **Notifiche:** il web non può programmare notifiche affidabili a ore di distanza. La soluzione attuale è un file calendario `.ics` con un avviso per ogni passaggio da fare, più i link a Google Calendar. Le notifiche push vere richiedono un server e, su iPhone, l'app installata nella schermata Home: il codice c'è (dal 22 dicembre 2026, `server/` e `docs/notifiche.md`), ma resta spento finché `PUSH.url` e `PUSH.key` sono vuoti.

## Stato attuale

L'app è `index.html`, funzionante e senza dipendenze: solo i font Google. Dal 24 novembre 2026 è pronta per GitHub Pages:

- `manifest.webmanifest` e `icons/` (sorgente `icons/icon.svg`; le PNG 512, 192 e 180 sono ricavate da quella) per aggiungerla alla schermata Home;
- `sw.js`, service worker per l'uso offline: rete prima per la pagina, copia salvata per icone e manifest, font aggiornati in background. Se cambia l'elenco dei file da salvare, aumentare `VERSION`;
- `.nojekyll` e `.gitignore`. La cartella `tmp/` (PDF, trascrizioni e sottotitoli di terzi) resta fuori dal repository, che su Pages gratuito è pubblico.

Tutti i percorsi sono relativi, perché Pages pubblica l'app in una sottocartella (`utente.github.io/lievita/`). `index.html` contiene due blocchi `<script>`:

1. **`<script id="engine">`: il motore.** Dati (`STYLES`, `FLOURS`, `OVENS`, `PLANS`), funzioni di calcolo e `state`. Non tocca il DOM, quindi si può testare in Node estraendo il blocco.
2. **Il secondo script: l'interfaccia.** Procedura a 8 pagine (cosa: pizza, pane o burger bun, quando con la lievitazione, casa con le temperature, forno, impasto a mano o con l'impastatrice, ingredienti, dettagli (biga e poolish, tangzhong, percentuali), piano; gli indici sono in `PG`, da usare al posto dei numeri) con illustrazioni SVG disegnate nel file, pregi e difetti di stili, farine e lievitazioni (`INFO`), e una finestra che spiega e chiede conferma prima di applicare ogni modifica alla ricetta (sempre per le percentuali; per stile, farina, forno, lievito e lievitazione dopo aver visto il piano o con una ricetta salvata aperta). Poi risultati, note, salvataggio delle ricette con versioni e differenze, calendario, modalità cucina (schermo sempre acceso e timer con suono), voto finale, scheda "Le mie ricette", esportazione e importazione.

Una copia è pubblicata anche come artifact privato su claude.ai, all'indirizzo https://claude.ai/artifact/1tvoFfkSwREv6pd9HrGEH2. Lì il download del file `.ics` non funziona, mentre su GitHub Pages sì.

**Ritardi in modalità cucina (24 novembre 2026).** Ogni "Fatto, avanti" registra l'ora reale. Se l'utente è in ritardo, i passaggi successivi slittano (mai in anticipo): per impasto, pieghe, staglio e stesura conta l'ora in cui finisce; per frigo, appretto e forno l'ora in cui inizia, con 10 minuti di margine. Il frigo lungo (`frigo`, `bigafrigo`) assorbe fino al 25% della sua durata, restando sopra le 8 ore, così l'ora di cena resta ferma quando si può. La "Tabella di marcia" sotto il passaggio mostra gli orari aggiornati, barrando quelli originali. Lo stato si salva in localStorage (`lievita.cook`), legato alla sequenza dei passaggi, e si cancella dopo "Ho finito".

**Modalità cucina interattiva (25 novembre 2026).** In alcuni passaggi l'app chiede com'è l'impasto e adatta tempi e fasi alla risposta:

- maturità di biga o poolish prima del rimpasto;
- maglia glutinica dopo l'impasto, con la prova del velo e la temperatura facoltativa;
- forma dopo l'ultima serie di pieghe;
- crescita a fine puntata;
- crescita in frigo prima di toglierlo;
- prova del dito prima di accendere il forno (con il forno a legna anche prima di stendere).

Ogni domanda spiega ai principianti cosa guardare e perché conta. Le risposte diventano attese ("ricontrolliamo alle…", con timer e suono), passaggi spostati e note sui passaggi successivi ("Adattato per te").

L'ora della cena resta ferma quando si può: il frigo lungo fa da cuscinetto, accorciandosi fino al 25% o allungandosi fino al 30%. Quello che il frigo non assorbe diventa uno slittamento della cena oppure, se l'impasto corre, un'ora di frigo per frenarlo, con il pulsante per anticipare invece la cena.

Quando il fuoco si accende prima dell'appretto o appena cominciato (forno a legna con i bun, o con la pizza a 26 °C), la prova del dito si fa solo prima di stendere o spennellare, e l'appretto non propone il forno spento come cella se va acceso subito. La parte numerica è nel motore (`tlPush`, `tlPull`, `tlResize`, `riseVerdict`, `proofVerdict`…), i testi e le schermate in `CHECKS`, `planGates`, `ckAnswer` e `renderGate`. Vale sempre l'ultima risposta a un controllo, ripartendo dagli orari salvati prima della prima. Sono euristiche da validare in cucina; modello e numeri in `docs/cucina.md`, test in `test/cucina.test.js`.

**Pane (25 novembre 2026).** Nella prima pagina si sceglie Pizza o Pane. I pani sono voci di `STYLES` con `bread:true` (pagnotta, filoncini, ciabatta, siciliano a mafalda con sesamo, pugliese tipo Altamura piegato “a cavallo”, semola, integrale in cassetta, pan bauletto; uno stile può limitare i forni con `ovens`), così ricette, versioni, note, calendario e modalità cucina restano gli stessi. `catOf(style)` dà la categoria; `FLOURS` e `OVENS` hanno `cats` (nuove farine tipo 1, integrale e semola rimacinata; nuovo forno con pentola di ghisa; fornetto e forno a gas solo per la pizza). Solo impasto diretto, in giornata o 24 ore (`BREAD_PLANS`). L'ora scelta è quella del pane **già raffreddato**: all'indietro raffreddamento, infornate, incisione, appretto. Vapore con teglia d'acqua o pentola chiusa, tempi di cottura dal peso, un pane per volta in pentola. Lievito con la curva della pizza × 2 (pan bauletto × 4) e farine con crusca più veloci: **calcolato, da provare in cucina**, e l'app lo dice. Nel piano c'è il pannello “Segreti e accorgimenti” (impasto, umidità, formatura, vapore, conservazione, problemi comuni); nella prima pagina la tabella “Le differenze tra i pani”. Modello, numeri e limiti in `docs/pane.md`; test in `test/pane.test.js`.

**Burger bun e tangzhong (25 novembre 2026).** Terza categoria nella prima pagina. I bun sono voci di `STYLES` con `bread:true, bun:true` (bun al latte, smash burger con patate, brioche bun, bun all'olio) e seguono il percorso del pane; `catOf` dà `bun`. Nei bun `hyd` è il **latte**, con `egg` (uova) e `potato` (patate lesse) in più. Il bun al latte in giornata riproduce la ricetta di Malati di Pizza provata dall'utente (4% di lievito fresco in 3 ore a 20–21 °C; con una notte in frigo, dalle 21 alle 8 e poi 9 ore fuori, a 22 °C, l'utente ha usato 1,2% e i panini sono lievitati troppo: per quegli orari l'app darebbe circa 0,6%, e per il suo piano più corto fuori dal frigo circa 1,1%): `yeastK` 3,5 su 24 ricette, tetto del lievito al 4%. Giornata 3–4 ore oppure notte in frigo; teglia a 180–200 °C senza vapore, 30 minuti per intiepidire, poi la tostatura in padella. Il **tangzhong** (8% della farina con 5 volte il suo peso di latte, preso dal totale, un'ora prima di impastare; almeno un quarto del latte resta libero per il lievito, quindi 6% nel brioche bun e 6,75% nello smash) si sceglie nella pagina Dettagli (prima “Lievitazione”) con la spiegazione dei vantaggi; vale per i bun e il pan bauletto ed è salvato in `over.tz`. Modello in `docs/bun.md`, ricerca in `docs/ricerca/bun-ricette-2026-11-25.md`, test in `test/bun.test.js`.

**Come si fa (25 novembre 2026).** Ogni passaggio ha una o due piccole animazioni dei gesti, disegnate in SVG e animate solo con CSS (`HOW`, `howScenes(key, howCtx())`): impastare a mano o con l'impastatrice, pieghe, lievitazione nel contenitore, staglio con pesata e pirlatura, lembi al centro, arrotolare, allungare, mafalda, piega a cavallo, ciabatta, frigo, preriscaldo, stesura (polpastrelli, mattarello, teglia), condimento, infornata con la pala, cottura del pane con vapore o pentola, incisione, spennellatura dei bun, raffreddamento, prefermento e tangzhong. La scena cambia con stile, forma del pane, forno, impastatrice e metodo. Si vedono in modalità cucina e, nel piano, sotto “Guarda come si fa”. Le parti che si muovono sono disegnate attorno al loro perno (0,0) dentro un gruppo spostato: così rotazioni e scale partono dal punto giusto. Con “riduci movimento” del telefono restano ferme. In cottura, raffreddamento e voto c'è la scheda “Come deve venire” (`outlook()`), e `ART.style(stile, forno)` disegna più o meno macchie scure sul cornicione secondo il forno. Test in `test/come-si-fa.test.js`.

**Correzioni dopo l'audit (27 novembre 2026).** Il rapporto è in `docs/ricerca/audit-ricette-engine-2026-11-27.md`; le correzioni:

- **Ripresa:** con un passaggio già fatto il piano si ricalcola con l'ora in cui è partita la modalità cucina (`lievita.cook` salva `cfg` e `t0`, vedi `planNow`), così dosi e percorso non cambiano; riaprendo l'app si torna in modalità cucina. `mem.last` ricorda anche ora della cena (se futura) e lievitazione.
- **Modalità cucina:** "Prima pizza" è l'ora in cui esce la prima pizza; gli orari nei testi (`tAt`) seguono gli spostamenti (`liveTimes`); la prova del dito c'è sempre prima di stendere o infornare (con il frigo breve del pane, prima del frigo); dopo tre attese a vuoto l'app dice che l'impasto non cresce; con i prefermenti il frigo cuscinetto resta nei limiti del percorso.
- **Dosi e avvisi:** con una biga già fatta con tutta la farina il totale segue la farina del preparato (niente farina negativa); idratazione e olio scelti dall'utente non vengono più descritti come abbassati o aggiunti.
- **Bun:** notte in frigo solo a 5 °C o meno; in giornata al fresco puntata e appretto si allungano (fino a 6 ore) invece di promettere gli stessi tempi con il 4%; uovo da pesare per dosi piccole; 9 smash per teglia.
- **Forni e cottura:** platea del forno a legna a circa 430 °C (volta sui 480 °C); carta forno con il limite di temperatura; pentola: istruzioni del produttore, orari per infornata, forno di nuovo a 250 °C; teglia troppo grande per fornetto e forno a gas segnalata; fornetto con un solo termostato; pietra del forno a gas da far recuperare; lievito secco mescolato alla farina con liquidi freddi.

Test in `test/correzioni.test.js`. Restano da decidere con prove in cucina: zucchero e grassi nella fermentazione, tangzhong nel pan bauletto, temperatura al cuore del pane morbido.

**Preparazione in corso (27 novembre 2026).** Una preparazione non si perde ricaricando la pagina e non scade da sola: finisce solo con "Ho finito" o con "Interrompi" (con conferma). Conta come iniziata (`cookBusy`) con un passaggio fatto, con "Iniziamo", con un timer, con una risposta a un controllo, oppure aprendo la modalità cucina quando il passaggio è già da fare (`cook.started`). Il timer del passaggio è salvato (`cook.timer`, con l'ora di fine) e riprende dopo un ricaricamento o dopo "Esci". Se l'utente cambia impostazioni durante la preparazione, il piano mostra un avviso con "Riprendila" e "Interrompi", e "Avvia la modalità cucina" chiede prima di sostituirla (`goCook`). Test in `test/ripresa.test.js`.

**Prima di partire (27 novembre 2026).** Nel piano, sotto gli ingredienti, il pannello “Prima di partire” elenca con caselle da spuntare: gli **ingredienti da avere** (dosi della ricetta più quanto comprarne: pacchi di farina, cubetti o bustine di lievito, uova contando quella per spennellare, patate crude; con il mix le due farine separate; con un prefermento già fatto solo la farina del rimpasto), il **condimento** indicativo di una margherita e lo spolvero, l'**attrezzatura** secondo stile, forma, forno, metodo e impastatrice, e i **controlli** con gli orari del piano (essere in casa, spazio in frigo, forno libero, mozzarella a scolare, uova fuori dal frigo, posto per il prefermento). Le voci vengono da `readyList(R)`; le spunte si salvano in `lievita.ready`, legate a `cookCfg()`, quindi ripartono da zero se cambia il piano. “Avvia la modalità cucina” mostra prima la stessa lista (“Hai tutto?”), finché non si preme “Iniziamo” o non si è fatto un passaggio. Test in `test/prima-di-partire.test.js`.

**Pane molto bagnato e frigo breve (27 novembre 2026).** Dal confronto con la pagnotta in pentola di Davide Zambelli (`docs/ricerca/zambelli-pane-2026-11-27.md`):

- dal 72% d'acqua, a mano, il pane si impasta in ciotola (non la ciabatta, che ha il suo testo);
- la prima serie di pieghe diventa una laminazione (stessa chiave `pieghe1`, animazione `HOW.laminate`);
- pagnotta e pane di semola (`shape:'boule'`) passano 1,5 ore in frigo nel cestino dopo l'appretto (`frigobreve`, `CHILL_H`), poi vanno in forno freddi. In giornata solo se restano almeno 3 ore a temperatura di casa.

In modalità cucina, con il frigo breve la prova del dito si fa prima del frigo e non prima di infornare: sull'impasto freddo ingannerebbe. Test in `test/pane.test.js` e `test/cucina.test.js`; dettagli in `docs/pane.md`.

**Quando può essere pronto (27 novembre 2026).** Nella pagina Quando c'è il nuovo modo “Posso iniziare da un’ora precisa” (`prepMode:'from'`, `prepFrom` in millisecondi, anche nei giorni prima; se è già passata vale adesso). Con questo modo, e con “da adesso” o “anche nei giorni prima”, la sezione “Quando può essere pronto?” elenca l'ora più vicina per ogni lievitazione possibile:

- per ogni lievitazione la cerca `earliestReady` a passi di 15 minuti, tra le 7 e le 23, con lo stesso `buildPlan` del piano;
- `readyOptions` le raccoglie;
- per i pani grandi (non stampo, non pugliese, non bun) aggiunge la giornata con pani da al massimo 450 g (`SMALL_BREAD`), se fa guadagnare almeno mezz'ora: si raffreddano in un'ora invece di due.

Un tocco imposta ora, lievitazione e, se serve, numero e peso dei pani (`applyReady`). L'avviso “non c'è abbastanza tempo” rimanda a queste scelte. Le scorciatoie dell'ora sono alle 20 per la pizza, e alle 12:30 e alle 19 per pane e bun. Test in `test/quando.test.js`.

**Pagina Quando riorganizzata (30 novembre 2026).** Prima c'erano quattro blocchi separati (ora della cena con scorciatoie, cinque schede “Da quando puoi preparare?”, spunte, “Quando può essere pronto?” con altre scorciatoie) che facevano cose simili in punti diversi. Ora, sotto la quantità, c'è una sola domanda, “Come ti organizzi?” (`orgOf(prepMode)`):

- **So a che ora si mangia** (pane e bun: “So per quando mi serve”), cioè `plan` o `day`: giorno e ora con le scorciatoie, poi “Quando puoi iniziare a preparare?” con due pulsanti (anche nei giorni prima, o “Da adesso” se è per oggi / solo il giorno stesso dalle…);
- **So da quando posso iniziare**, cioè `now` o `from`: da adesso o da un'ora precisa, poi le ore possibili da toccare (`soonHtml`);
- **Ho già biga o poolish** (`existing`, solo pizza).

Tutto il resto sta in un'unica scheda, spunte comprese. Se non c'è tempo, l'avviso mostra già le ore possibili partendo da adesso (con “solo il giorno stesso” rimanda alla seconda scelta). Cambiare disponibilità non apre più la finestra di conferma, salvo dopo aver visto il piano o con una ricetta salvata aperta. `renderResults` ridisegna solo le parti calcolate (`when-warn`, `dinner-chips`, `when-sub`, `ready-opts`, `when-checks`), non i campi in cui si scrive. Le schede `opt` senza disegno non hanno più la fascia vuota in alto.

Nella stessa pagina la spunta “Posso fare passaggi anche di notte” (`state.nightOk`, ricordata in `mem.last`) toglie in generale il limite tra le 23 e le 7: `nightAt` restituisce sempre falso, quindi niente partenza spostata alle 7:30, niente spostamento del frigo (`avoidNight`), niente avvisi sui passaggi notturni, e le ore proposte possono cadere di notte.

**Pane con poco tempo (27 novembre 2026).** Nella pagina Quando, solo per il pane e solo quando la giornata non ci sta, compare la spunta “Se il tempo è poco, posso far lievitare al caldo” (`state.warm`). La prima lievitazione va nel forno spento con la luce accesa (27 °C, `WARM_T`), almeno un'ora, e l'appretto a temperatura di casa copre il preriscaldo. Il minimo di 3 ore lascia il posto al tempo più corto con il lievito entro il 3% (`warmSplit`, `warmMin`). Con 3 ore o più il piano non cambia. “Quando può essere pronto?” propone anche questa scelta e, per ogni ora, quando il pane esce dal forno. Calcolato, da provare in cucina; dettagli in `docs/pane.md`, test in `test/caldo.test.js`.

**Pane per domani a pranzo (30 novembre 2026).** La notte in frigo non dura più per forza 24 ore esatte. Se l'inizio previsto è già passato, il piano parte al prossimo quarto d'ora e accorcia il frigo, fino a 8 ore e al 65% del previsto (`lateStart`, anche per la pizza); prima il percorso veniva scartato. Per pagnotta e pane di semola, quando con l'impasto intero in frigo la formatura cadrebbe di notte (il pane a pranzo), il pane si forma la sera e passa la notte nel cestino (`shapedNight`: puntata di 3 ore a 20 °C, formatura entro le 23, `frigobreve` di 14 ore, poi in forno freddo). In modalità cucina il controllo a fine puntata chiede che sia cresciuto di circa metà, e la notte in frigo fa da cuscinetto. Calcolato, da provare in cucina; dettagli in `docs/pane.md`, test in `test/quando.test.js` e `test/cucina.test.js`.

**Pesata degli ingredienti (28 novembre 2026).** Pesare tutto prende tempo, soprattutto la prima volta: prima di “Impasta” c'è il passaggio `pesata` (“Pesa gli ingredienti”), 10 minuti per pizza e pane e 15 per i bun (`WEIGH_MIN`, `weighH`). Elenca le dosi da pesare adesso (con il tangzhong solo il resto, con un prefermento solo il rimpasto), spiega tara, sale e lievito separati e l'acqua o il latte pesati per ultimi alla temperatura giusta; l'impasto dice “Hai già pesato tutto”. Non è una fase di `phases`, quindi non conta nel lievito: sposta solo l'inizio (`begin`, `weighLead`) e rientra nei controlli di adesso, notte e “al più presto”. Con il tangzhong sta nella sua ora d'attesa; con biga o poolish da preparare cade mentre maturano, e il controllo della maturità viene prima della pesata. Ha la sua animazione (`HOW.weigh`), la nota e il promemoria nel calendario.

Nello stesso giorno due altre azioni che prendono tempo sono diventate passaggi:

- **Patate dei bun** (`patate`, “Lessa le patate”, solo con `potato`): un'ora e mezza prima di impastare (`POTATO`), 35 minuti tra bollore e cottura, poi schiacciate e lasciate raffreddare (fredde di frigo con `coldExtras`). Come il tangzhong, sposta l'inizio (`potLead`); pesata e tangzhong stanno nella sua attesa. Il testo dice che si possono lessare anche il giorno prima.
- **Condimento della pizza** (`condimento`, “Prepara il condimento”): 15 minuti circa due ore prima di stendere (`TOPPING`), durante l'appretto e almeno 15 minuti dopo il suo inizio. Mozzarella a scolare in frigo, pomodoro condito a crudo, basilico, semola e pala; dosi da `toppingQty()`, le stesse della lista “Prima di partire”. Non cambia gli orari.

Animazioni `HOW.potato` e `HOW.drain`. Test in `test/pesata.test.js`.

**Autolisi e impasto più corto (30 novembre 2026).** Nella pizza e nel pane con impasto diretto l'autolisi non è più un “trucco” facoltativo dentro il testo dell'impasto: è un passaggio a sé, `autolisi` (“Mescola farina e acqua”), di 30 minuti tra la pesata e l'impasto (`AUTOLYSIS`, `autH`). Farina e il 90% dell'acqua riposano coperti 25 minuti; il resto dell'acqua (`autSplit`, di più se il lievito va sciolto in soluzione) serve per il lievito. Come la pesata non conta nel lievito e sposta solo l'inizio (`autLead`). Con l'autolisi l'impasto vero dura 15 minuti invece di 30 (`mixH`): prima erano 30 perché conteneva anche l'idratazione della farina e un margine per i principianti. Niente autolisi nei bun, con il tangzhong e al rimpasto di biga e poolish. In giornata, se con l'autolisi il tempo non basta, `buildPlan` rifà il piano senza (`noAut`).

Nello stesso giorno tutti i testi dei passaggi (pizza, pane, bun, biga e poolish, tangzhong, patate, forni) sono diventati brevi: una riga introduttiva al massimo, poi passi numerati (`OL`) o punti (`UL`), e una riga “È pronto quando…”. Le dosi non si ripetono: ognuna compare nel passo in cui si usa (`kneadHtml` per l'impasto). Restano le avvertenze di sicurezza e di riuscita (pentola rovente, carta forno, porta del frigo); le spiegazioni lunghe del perché sono state tolte o ridotte a mezza frase. Nuovi testi vanno scritti nello stesso stile.

La soluzione per il lievito difficile da pesare (`yeastSol`) ora sceglie la più piccola che resta precisa (almeno 17 g, pesata al grammo) e scioglie 2 g quando la dose supera 1 g: prima poteva chiedere 165 g da una soluzione di 100 g, e con l'autolisi portava via troppa acqua.

**Video YouTube in “Come si fa” (30 novembre 2026).** Sotto le animazioni SVG di ogni passaggio (sia in “Guarda come si fa” nel piano sia in modalità cucina), `howHtml()` mostra un pulsante per aprire un player YouTube incorporato direttamente dentro l'app (`youtube-nocookie.com/embed` con `start`, `end` e `playsinline=1`, caricato solo al clic, `HOW_VID`, `howVideo(key, c)`, `howVidPlayerHtml`): l'estratto parte al secondo giusto e si ferma automaticamente alla fine del gesto, con pulsanti `Riguarda`, `Chiudi` e link opzionale `YouTube ↗`. La scelta si adatta a strumento (a mano vs impastatrice/planetaria anche per autolisi, impasto diretto con o senza autolisi, burger bun, biga e poolish), stile, forma del pane, forno e metodo: 60 estratti verificati su trascrizioni, capitoli e incorporabilità (`oEmbed`), 59 in italiano e uno solo in inglese (la piega “a cavallo” del pane tipo Altamura, con badge `EN`). Finché il player è aperto, l'aggiornamento automatico ogni minuto del piano si mette in pausa; chiudendo “Guarda come si fa” o la modalità cucina il player si chiude. `saveView()` / `restoreView()` salvano inoltre lo stato della schermata in `sessionStorage` (`lievita.view`) se si apre il link esterno su smartphone. Coperto da `test/come-si-fa.test.js`.

**Pieghe del pane (4 dicembre 2026).** Nel pane ogni serie di pieghe parte dopo un riposo contato dalla fine della precedente (30 minuti con una puntata di almeno 2 ore, al minimo 15), non più ogni 20 minuti dall'inizio come nella pizza. Nel pane dal 72% (non ciabatta) la 2ª e la 3ª serie dopo la laminazione sono pieghe a bobina (`coilFold`, `HOW.coil`, video `HOW_VID.pieghe_bobina`), e con l'impastatrice l'impasto si ferma prima del velo (`kneadHtml` con `lam`). “Per ogni pezzo” nella formatura compare solo con più pani. Dettagli in `docs/pane.md`, test in `test/pane.test.js`.

**Partire tardi e impasto già iniziato (4 dicembre 2026).** Con la pagnotta pronta per domani alle 16 e l'impasto alle 20:30 l'app rifiutava la notte in frigo: il frigo accorciato doveva restare al 65% del previsto e le pieghe finivano dopo le 23. Ora, partendo tardi (`lateStart`):

- con la notte in frigo (`h24`, pane e pizza) bastano 8 ore di frigo; con 48 e 72 ore resta il 65%;
- la puntata prima del frigo si accorcia fino a mezz'ora per finire entro le 23 (il tempo va al frigo); se non basta, si accetta fino a mezzanotte con l'avviso;
- nella pagnotta, se il frigo resterebbe sotto le 8 ore, si salta il frigo breve nel cestino.

Nella pagina Quando c'è anche **“Ho già iniziato a impastare”** (dal 6 dicembre è “Ho appena impastato”, dentro “Ho già iniziato”) (`prepMode:'started'`, `prepFrom` è l'ora dell'impasto): il piano parte esattamente da lì (`startedAt`, `lateStart` con `anchor`), le ore possibili partono da quell'ora e l'ora del pane si può anche scrivere. In modalità cucina i passaggi già passati risultano fatti e si riprende da quello in corso (`startedIndex`), senza la lista “Hai tutto?”. Solo impasto diretto, fino a 48 ore indietro (`STARTED_MAX`); una ricetta salvata riparte sempre da capo.

Con l'impasto già iniziato si può scrivere il **lievito già messo** (`startedYeast`, grammi del tipo scelto, nella pagina Quando e nella scheda “Hai già impastato” del piano). Dalla dose, con la curva al contrario (`heqForYp`), le ore equivalenti che servono; con il frigo, a ora del pane ferma, si spostano ore tra frigo e lievitazione fuori (`fitYeast`: frigo almeno 8 ore, fuori 1,5–8 ore); senza frigo, se la dose non va per quell'ora (scarto oltre l'8%), l'app dice a che ora sarà pronto. Le ore possibili seguono la dose. Negli ingredienti compare la dose vera.

In modalità cucina, nella “Tabella di marcia”, ogni passaggio più avanti ha **“Sono già qui”** (`jumpTo`): i passaggi prima risultano fatti e quello scelto comincia adesso; se era previsto prima il resto slitta (il frigo assorbe), se era previsto dopo il resto si anticipa (prima allungando il frigo, poi l'ora finale). Euristiche da provare in cucina. Dettagli in `docs/pane.md`, test in `test/iniziato.test.js`.

**Mix di farine (30 novembre 2026).** La scheda “Mix di farine” della pagina Ingredienti non è più il solo 70% farina per pizza + 30% Manitoba: l'utente compone il suo mix (`state.flourMix`, `[{k,pct}]`, salvato solo con `flour:'mix'`).

- **Quante farine:** 2 per la pizza, fino a 3 per pane e bun, a passi del 5%. Ogni farina ha un minimo del 10% e un massimo per categoria (`mixIn`): segale solo nel pane e al massimo 30%, integrale nella pizza al 30%, tipo 1 nella pizza al 50%.
- **Segale:** è una farina nuova e si usa solo nei mix.
- **Caratteristiche (`mixFlour`):**
  - la forza è la media pesata delle W (`w`);
  - livello, acqua e ore massime vengono dalle stesse tabelle delle farine singole (`LEVEL_W`, `HYD_L`, `HOURS_L`), più l'acqua che bevono crusca e semola (`absorb`);
  - la velocità di fermentazione (`ferm`) è la media pesata e ora conta anche nella pizza diretta.
- **Compatibilità:** con le farine singole i numeri tornano uguali a prima. Le ricette vecchie senza `flourMix` usano il mix di partenza. Dal 9 dicembre 2026 il mix di partenza regge 54 ore e il 73% (prima 72 ore e 78%), vedi sotto “Farine controllate sulle schede”.
- **Dove si usa:** `flourOf(cfg)` sostituisce `FLOURS[cfg.flour]` nel motore.
- **Nell'app:** editor con barra, ±5, “Cosa ottieni” confrontato con lo stile, mix consigliati con pregi e difetti (`MIX_PRESETS`). Dopo aver visto il piano il mix resta in bozza finché non si preme “Usa questo mix”, che chiede conferma.
- **Dosi:** ogni farina compare con i suoi grammi (`mixGrams`) nella tabella, nella pesata, nella biga e nella lista “Prima di partire”.

Calcolato, da provare in cucina. Modello e limiti in `docs/farine.md`, test in `test/farine.test.js`.

**Setup diviso in più pagine (30 novembre 2026).** La vecchia pagina “Cucina” metteva insieme temperature, forno e modo di impastare: ora sono tre pagine, “Casa” (`pgRoom`), “Forno” (`pgOven`) e “Impasto” (`pgMixer`). Gli indici delle pagine stanno in `PG` (`PG.casa`, `PG.forno`, `PG.lievit`…): nel codice e nei test non si scrivono più numeri. In “Le tue scelte” del piano c'è anche la riga Impasto. Con 8 passi la barra in alto mostra solo l'etichetta del passo corrente sotto i 980 px. Test in `test/pane.test.js`.

**Dopo la cottura (1° dicembre 2026).** Il voto finale non è più solo stelle e nota: l'utente tocca i difetti che ha visto (`FAULTS` per pizza, pane e bun, nel motore). L'app spiega le cause e propone cosa cambiare la volta dopo (`diagnose`, `fixChanges`), tenendo conto di forno, stile, idratazione e delle ultime risposte ai controlli della modalità cucina (`cookChecks`, `proofSignal`): per esempio, cornicione basso con la prova del dito “l'impronta resta” vuol dire meno lievito; senza segnali il lievito non si tocca.

- **Modifiche possibili:** idratazione e olio (pochi punti, entro i limiti della farina), tangzhong, note fisse sui passaggi, e una nuova correzione personale del lievito, `over.yk` (moltiplica il calcolo tra 0,5 e 2, solo impasto diretto, prima dei tetti; si azzera con “Torna ai valori dello stile”).
- **Una cosa alla volta:** di base è spuntata una sola modifica alle dosi (`fixDefaultOff`).
- **Nuova versione:** “Salva e correggi” salva il voto sulla versione usata, applica le modifiche (`applyFix`, `startFix`) e apre “Nuova versione” con le differenze e la nota già scritta. Senza ricetta salvata, prima si salva la ricetta con il voto. Annullando, la ricetta torna com'era.
- **Dati:** la cottura salva anche `faults` e `checks`, visibili in “Le mie ricette”.

Euristiche da provare in cucina; modello in `docs/dopo-cottura.md`, test in `test/dopo-cottura.test.js`.

**Farine e forni per marca (3 dicembre 2026).** Idee prese dall'analisi di DoughMetry, con dati nostri:

- **Farine per marca.** Nella pagina Ingredienti, sopra i tipi, c'è “Cerca la tua farina”. `FLOUR_PRODUCTS` contiene 21 farine (Caputo, Barilla, Molino Grassi, Petra, Polselli, Molino Rossetto), ognuna con W o proteine e il link alla scheda del mulino. Si salva in `flourProd`, accanto alla categoria in `flour`.
  - Con la W dichiarata (00, 0, Manitoba), forza, acqua e ore vengono dalla W con le tabelle del mix (`prodFlour`). Le ore indicate dal mulino fanno da tetto.
  - Senza W, e per tipo 1, integrale e semola, valgono i numeri della categoria.
  - Etichetta per lo stile: adatta, con meno acqua, troppo debole.
- **Proteine del pacco.** Se la farina non c'è, i grammi di proteine (`flourProt`) scelgono la categoria con `wFromProt` e `kFromW`, e se ne usano i numeri.
- **Forni per modello.** Nella pagina Forno, solo per la pizza, si sceglie marca e modello (`OVEN_MODELS`, `ovenModel`): 25 modelli Ooni, Gozney, G3 Ferrari, Ariete, Necchi ed Effeuno. Gli elettrici da 450 °C in su (Effeuno, Ooni Volt, Necchi Pizza Genio) usano i tempi del forno a gas, senza fiamma (`hotElectric`); i programmi del produttore per stile, dove ci sono (`set`, Necchi Pizza Genio), decidono temperature, timer e testi di cottura (dal 10 dicembre 2026, vedi sotto). Il modello porta nome, temperatura massima, pizza massima (`ballMaxFor` per l'avviso sul panetto), combustibile e testi di cottura; il preriscaldo resta quello del tipo.
- **Niente foto** di confezioni e forni: sono dei produttori (vedi “Diritto d'autore”).

`choicePatch` tiene insieme categoria, nome, proteine e modello: scegliendo un tipo il nome si toglie. Dettagli in `docs/farine.md` e `docs/forni.md`.

Nello stesso giorno:

- **Ghiaccio:** quando l'acqua dovrebbe stare sotto i 4 °C, una parte (al massimo il 30%) diventa ghiaccio tritato (`ICE`, `I.ice`). Si vede negli ingredienti, nella pesata, nell'autolisi e nella lista “Prima di partire”. Non vale per il latte dei bun.
- **Temperatura della farina,** facoltativa, nella pagina Casa (`flourT`).
- **“Parti dalla farina che hai”** nella pagina Quando: dai kg di farina calcola quanti panetti o pani escono con il peso scelto, oppure tutti uguali usando tutta la farina (`byFlourOpts`).
- **“Segnala un problema o un'idea”** nel piè di pagina. “Apri su GitHub” apre il modulo delle issue del repository (`.github/ISSUE_TEMPLATE/segnalazione.yml`) già compilato con messaggio, scelte e punto dell'app (`feedbackIssueUrl`): serve un account GitHub e l'issue è pubblica. Niente token nella pagina: chiunque potrebbe leggerlo. In alternativa WhatsApp, mail se `FEEDBACK.mail` è impostato, o testo da copiare. Le scelte dell'impasto si allegano solo con la spunta.

Test in `test/marche.test.js`.

**Cottura con i programmi del Pizza Genio (10 dicembre 2026).** Dal confronto con il sito di Necchi (`docs/ricerca/necchi-calcolapizza-2026-12-09.md`): con il Pizza Genio i testi di cottura mettevano insieme i tempi del forno a gas e i programmi del produttore. Per esempio, la romana diceva “2–3 minuti” e “circa 6 minuti” nello stesso testo, e la teglia era sconsigliata nonostante il programma dedicato. Ora:

- **Il programma comanda:** con un modello che ha il programma per lo stile (`set` come `[sopra, sotto, minuti]`, `setOf`, `bakeSet`), preriscaldo, cottura e timer seguono quello: tonda 450/400 °C in 2 minuti, romana 300/300 °C in 6, teglia 280/300 °C in 7.
- **Preriscaldo e cottura:** coperchio nella porta, infornare quando REAL arriva a SET, girare la tonda a metà cottura, timer del forno che non spegne.
- **Teglia:** da 33 × 33 cm, con la mozzarella dopo 4 minuti.
- **Dopo la cottura:** anche i consigli usano il programma (`setCook`).
- **Romana nei forni caldi:** “Cosa aspettarti” non promette più il cornicione leopardato.

Dettagli in `docs/forni.md`, test in `test/marche.test.js`.

**Cotture multiple e tempi di divisione (10 dicembre 2026).** Per più pagnotte (es. 2 da 900 g), più teglie di pizza (es. 2 da 37×37 cm) o più teglie di bun:

- **Scelta insieme o a turni** (`state.bakeTogether`, `bakeOptInfo`): compare nella scheda quantità della pagina Quando e nella pagina Forno. Si adatta al forno scelto (in pentola di ghisa e nei fornetti/portatili resta 1 per volta; su pietra/acciaio di casa 2 pagnotte ≥ 700 g e 2 teglie partono da 1 per volta, ma l'utente può scegliere di cuocerle insieme; nel forno a legna partono insieme). Cambiando stile o forno torna al valore consigliato (`null`).
- **Tempi di divisione e preparazione:** `shapeH` allunga formatura/staglio al crescere della quantità (es. da 15 a 20 minuti per 2 pagnotte o 2 teglie); `stesDurFor` allunga incisione/stesura quando si infornano più pezzi insieme.
- **Infornate multiple anche per la teglia:** `bakeInfo` calcola `batches`, `gap` (3–5 min) e `total`, `makeSteps` mostra gli orari di ogni infornata (`batchTimes`) e i testi al plurale.

Test in `test/cotture-multiple.test.js`.

**Potato roll, varianti di liquidi e sesamo nei bun (15–16 dicembre 2026).** Aggiunto lo stile **`potato_roll`** (“Potato roll (burger e smash)”, 30% patate lesse, 40% metà latte e metà acqua di cottura delle patate, 12% uova, 10% burro, 9% zucchero, 95 g, 180 °C, tangzhong spento di base ma attivabile; ricerca e verifica su 9 video YouTube in `docs/ricerca/potato-roll-2026-12-15.md`). Dal 16 dicembre 2026 il vecchio stile `smash` è accorpato dentro `potato_roll` (restano 4 bun distinti: `bun`, `potato_roll`, `brioche`, `bun_olio`): scendendo fino a 85 g la formatura del Potato roll indica automaticamente di schiacciare le palline a 8 cm per lo smash burger, e `migrateCfg` converte in automatico eventuali ricette salvate, importazioni o preparazioni in corso con il vecchio `style:'smash'` (conservando `ball:80`). Per tutti i bun, nella pagina Ingredienti (`bunLiqBoxHtml`, tolto il duplicato dalla pagina Cosa) si può scegliere il liquido tra **solo latte intero** (`latte`), **metà latte e metà acqua** (`misto`), **solo acqua** (`acqua`, o acqua di cottura delle patate) e **bevanda vegetale** (`vegetale`, soia o avena senza zucchero), con pregi, difetti e tabella comparativa (`bunCompareHtml`); nella pagina Cosa resta la scelta **con semi di sesamo / lisci senza sesamo** (`bunSesameHtml`, `over.sesame`, che aggiorna disegno, lista “Prima di partire” e spennellatura). Il motore adegua automaticamente il peso del liquido in base alla frazione d'acqua libera (`waterF`: latte 0,88, bevanda vegetale 0,92, misto 0,94, acqua 1,00) quando `over.hyd` non è personalizzato, e aggiorna ingredienti, tangzhong, pesata, impasto, spennellatura, cottura, lista “Prima di partire” e controllo frigo (nessun riferimento al latte quando si sceglie sola acqua o bevanda vegetale). Per il Potato roll si può scegliere tra **patate lesse** e **fiocchi di patate** (`over.potKind:'fiocchi'`, 35% fiocchi + 65% liquidi extra, saltando il passaggio di bollitura). Nella pagina Dettagli e in `tzExplainHtml` il tangzhong è ora presentato con tutti i nomi (**tangzhong / water roux / milk roux**), il confronto acqua vs latte, il cenno allo **yudane** giapponese, il rapporto con le patate, il trucco sull'evaporazione in pentolino e il video YouTube dedicato `HOW_VID.water_roux` (`RegGCKDQ6xs`, `tu_valentina`, verificato su `oEmbed`) per i percorsi ad acqua e pan bauletto. Tutto è salvato in `state.over` (`liq`, `potKind`, `sesame`) e conservato dal reset delle percentuali. Calcolato, da provare in cucina; dettagli in `docs/bun.md`, test in `test/bun.test.js`.

**Temperature pratiche di acqua/latte e orari d'ufficio (15 dicembre 2026).** Tre rifiniture di usabilità:

- **Temperature pratiche (`liqTempBand`):** il motore continua a calcolare `I.waterT` e `I.remixT.t`, ma tabella ingredienti, pesata, rimpasto, conferme e lista “Prima di partire” usano 4 fasce pratiche da cucina (*freddo di frigo* ≤ 11 °C, *fresco* 12–16 °C — acqua di rubinetto o latte dal frigo / tolto 20 min prima, *a temperatura di casa* 17–25 °C, *tiepido* ≥ 26 °C), con i °C solo come nota facoltativa per chi usa il termometro (anche il termometro in “Prima di partire” diventa facoltativo).
- **Liquidi bun senza duplicati:** `bunLiqBoxHtml()` compare solo nella pagina Ingredienti (`PG.ingr`), coerente con l'acqua di pizza e pane e con il link “Liquidi” in “Le tue scelte”.
- **Disponibilità per chi lavora in ufficio (`prepMode:'after'`, `dayFrom`):** in “So a che ora si mangia / So per quando mi serve”, quando la cena è in un giorno futuro, “Quando puoi iniziare a preparare?” offre *Appena possibile* (`plan`), *Da giorno e ora* (`after`, con `prepFrom` `datetime-local`, predefinito alle 18:00 se prima delle 18) e *Solo il giorno stesso* (`day`), più la spunta opzionale *“Il giorno della pizza/del pane/dei panini sono libero solo da una certa ora”* (`state.dayFrom`, `dinnerDayStart`). Il motore garantisce che nessun passaggio attivo del giorno della cena (togliere dal frigo, formatura, preriscaldo, condimento) cada prima di `dayFrom`, accorciando l'appretto entro i limiti sicuri (e adeguando frigo e lievito) o passando a `shapedNight` per pagnotta e semola; `timeBlock()` non blocca la pagina se almeno un percorso in frigo funziona. Test in `test/bun.test.js` e `test/quando.test.js`.
- **Uova a pezzi (`eggPlan`, `eggWords`):** nei bun le uova non si chiedono più a grammi da pesare sbattute, ma in combinazioni pratiche di uova medie intere (55 g) e tuorli (20 g): *1 tuorlo*, *1 uovo intero*, *1 uovo intero + 1 tuorlo*, *2 uova intere*, ecc. (`I.eggParts`), aggiornando tabella ingredienti, pesata, impasto, lista “Prima di partire” e finestra di conferma. Test in `test/bun.test.js`, `test/correzioni.test.js` e `test/prima-di-partire.test.js`.

**Revisione controlli impasto e decisioni del motore (16 dicembre 2026).** Corretti bug e incoerenze nei controlli della modalità cucina, in `buildMidPlan` e in `proofSignal`:

- **`proofVerdict` e doppio controllo `proof`:** aggiunte le fasce attese al preriscaldo (`fermo` ≤ 0,48, `meta` 0,48–0,85, `pronto` > 0,85) e la correzione per il riscaldamento dopo il frigo (`fromFridge`), così ogni combinazione stile/piano/forno ha sempre una risposta “ok”; nota di uscita dal frigo aggiunta anche su `riscaldamento`; `ckPending` salta il secondo controllo `proof` se l'impasto è appena uscito dal frigo del preriscaldo; a `stesura` non anticipa mai prima della fine di `riscaldamento`; niente frigo da 15 min per i bun; testo `gaveUp` corretto su `def.chill`.
- **Timeline e `rec.base`:** `ckAnswer` riaggancia il passaggio ad `adesso` dopo un'attesa prima di applicare la risposta nuova (niente ritorno nel passato); `tlResize` protegge l'ordine con `condimento` e `preriscaldo`, garantisce almeno 1,5 h di appretto post-frigo e restituisce lo spostamento reale (`moved`); `delayAt`/`earlyAt` trattano `pieghe*` come azioni parallele dentro `puntata`.
- **Puntata, frigo, impasto e prefermenti:** il controllo anticipato su `rise` (“Controlla adesso”) aspetta senza far formare un impasto giovane; pizza in giornata accetta “cresciuto di metà” (`fastLim` 1,7); `shapedNight` avvisa su `doppio`; `pagnotta` in giornata anticipa `frigobreve` invece di un doppio frigo; `frigo` usa il singolare su massa unica, nasconde il banner “Sei in anticipo” (`holdFridge`) e offre `alt` per anticipare; `impasto` ferma e raffredda in frigo se `t ≥ 27 °C`, conta le attese per opzione (`waits(opt)`), usa `remixT` e il liquido reale dei bun, rispetta ciabatta/integrale/semola/laminazione; `pref` `oltre` anticipa `pesata` e lascia la nota su `impasto`.
- **Ripresa a metà e post-cottura:** `buildMidPlan` usa `0,3` in puntata per la `teglia`, limita `midRem` verso l'alto e il frigo di attesa a 2 h su `appretto` già `oltre` (con avviso esplicito), e salta il controllo `frigo` duplicato in cucina se l'uscita è entro 2 h; `proofSignal(ch, x)` evita i falsi `under` da `rise:'uguale'` sui piani con frigo e da `proof:'meta'` risultato `ok` al preriscaldo, conta `slowWaits`, e integra i segnali di maglia debole (`impasto`/`pieghe`) e prefermento (`pref`).

Test aggiunti in `test/cucina.test.js`, `test/riprendi.test.js` e `test/dopo-cottura.test.js`; documentazione aggiornata in `docs/cucina.md`, `docs/riprendi.md` e `docs/dopo-cottura.md`.

**Come lo vuoi e quanta acqua (6 dicembre 2026).** La pagina Ingredienti (“Farina, acqua e lievito”) prima dava solo numeri tecnici e chiedeva di sapere già quale farina usare. Ora:

- **Come lo vuoi:** in cima l'utente sceglie un obiettivo (pane alto, più saporito, che dura, facile, più integrale; per pizza e bun obiettivi simili, `FLOUR_GOALS`). `flourAdvice` propone tre farine o mix adatti allo stile, con almeno un mix, e “Usa questa” (un mix imposta anche `flour:'mix'`). Restano fuori le farine troppo deboli per lo stile o per la lievitazione, quelle che tolgono l'identità ai pani di semola e integrale, le deboli nei bun ricchi.
- **Cosa ottieni:** ogni farina ha un carattere da 0 a 5 (volume, sapore, si conserva, facilità, fibre: `FLOUR_TRAITS`, media pesata nei mix). Proposte, farina scelta e mix dicono in parole cosa cambia rispetto alla farina dello stile (`profileSay`), con barre, acqua consigliata, ore e fermentazione. “Le farine a confronto” mostra la tabella.
- **L'acqua segue la farina:** crusca e semola bevono di più, quindi l'idratazione consigliata si sposta di 0,6 punti per punto di `absorb` rispetto alla farina dello stile (`hydShift`): pagnotta con 30% di integrale al 71%, pane di semola con farina 0 al 69%. Non per il latte dei bun, non se l'utente ha scelto la sua acqua.
- **Quanta acqua?** (`hydChoices`): la consigliata, 5 punti in meno, 4 e 8 in più (al massimo una oltre la farina), con difficoltà, cosa viene e i passaggi che cambiano. Le soglie sono le stesse del motore, ora costanti: `HYD_FOLD` 66% pieghe, `HYD_LAM` 72% laminazione e pieghe a bobina nel pane, `HYD_BOWL_PIZZA` 70% impasto in ciotola nella pizza. Prima del piano cambia subito, dopo chiede conferma.

Euristiche da provare in cucina. Dettagli in `docs/farine.md`, test in `test/obiettivi.test.js`.

**Lievitazione nella pagina Quando e “Ho già iniziato” (6 dicembre 2026).** Prima la lievitazione (in giornata, 24, 48, 72 ore) era l'ultima pagina, mentre l'ora si chiedeva all'inizio: due risposte alla stessa domanda in punti lontani. Ora:

- **Quanta lievitazione?** sta nella pagina Quando, sotto l'ora, con “So a che ora si mangia” (`planPickHtml`). Ogni scheda dice quando si inizia. Per la pizza ci sono anche “Con la biga” e “Con il poolish” (`data-set="method"`, pregi e difetti in `METHOD_PC`, ora d'inizio calcolata con `methodReset`). Scegliere una lievitazione con biga o poolish attivi chiede di tornare al diretto (`then`).
- **La pagina 6 si chiama Dettagli** (`PG.lievit` resta l'indice): biga e poolish nel dettaglio, tangzhong, note sul metodo (`methodHead`). La riga Lievitazione di “Le tue scelte” porta alla pagina Quando.
- **“Come ti organizzi?”** ha tre scelte:
  - So a che ora si mangia;
  - So da quando posso iniziare (da adesso o da un'ora precisa);
  - **Ho già iniziato** (`orgOf` → `midway`): dentro ci sono “Ho appena impastato” (il vecchio “Ho già iniziato a impastare”) e “Biga o poolish pronti” (il vecchio `existing`).
- **Ho già iniziato da una fase successiva** (`startedPhase`: `puntata`, `frigo`, `appretto`, `frigobreve`):
  - l'utente dice da quando, quanto è cresciuto (`startedRise`, come i controlli in cucina) e com'è al tatto (`startedFeel`); per la pizza in frigo, se è in panetti o in un blocco (`startedBulk`);
  - `buildMidPlan` (percorso `mid`, `PLANS.mid`) fa un piano solo intermedio da adesso all'ora scelta. Il frigo fa da cuscinetto: quello in corso, oppure uno aggiunto dopo la prima lievitazione o durante l'ultima. Il forno acceso prima conta nell'ora più vicina;
  - la pagina mostra le ore possibili (`midReadyHtml`, `midFitDinner`);
  - il piano si chiama “Come continuare”: riquadro “Da dove riparti” con cosa fare adesso e come trattare l'impasto secondo com'è al tatto (`midAdviceHtml`, `midSteps`), dosi di riferimento chiuse, niente “Prima di partire”, passaggi già fatti in una riga;
  - in modalità cucina si riparte dalla fase in corso;
  - non entra nelle ricette salvate.
- **Pizza in frigo in un blocco:** frigo, poi panetti con l'impasto freddo, poi almeno 3,5 ore fuori.
- **Barra in basso:** dopo la pagina Quando, “Vai al piano” / “Torna al piano” (o “Come continuare”) porta dritti al piano.

Euristiche da provare in cucina. Modello e limiti in `docs/riprendi.md`, test in `test/riprendi.test.js`.

**Audit su farine e acqua (7 dicembre 2026).** Un'analisi di Gemini, controllata nel codice, è in `docs/ricerca/audit-farine-2026-12-07.md`. Corretti:

- **Laminazione** e pieghe a bobina solo nel pane a forma libera di grano tenero (`lamOn`): non nello stampo, non con metà o più di integrale e segale o di semola. Il pane di semola e il pane integrale in cassetta hanno le pieghe in ciotola.
- **Consigli per obiettivo:** “più integrale” vuole almeno il 20% di farine scure (`dark`), con il nuovo mix pizza 80% Manitoba + 20% integrale; la forza minima del metodo (`methodMinLevel`, biga e poolish); la Manitoba perde punti nel diretto in giornata e di 24 ore sotto il 72% (`strongPen`); obiettivi tolti dove non hanno senso (`goalsFor`, `skip`); nei bun al massimo il 30% di tipo 1; niente semola pura nel pan bauletto.
- **Quanta acqua:** testi propri per romana e teglia; più acqua aiuta solo se farina e forno la reggono, con avvisi per il forno di casa e per l'impasto a mano.
- **Farine di marca:** `prodVerdict` usa l'acqua che segue la farina e segnala bun ricchi e pani di semola o integrale.
- Niente più promesse di pizza “più digeribile”.

**Farine controllate sulle schede (9 dicembre 2026).** Una seconda risposta di Gemini con le schede dei mulini, controllate da noi una per una (Petra, Polselli, Molino Grassi, Caputo, più tre ricette e la guida di Molino Rachello), è nello stesso file. Corretti:

- **Curva della forza senza gradino:** livello 2,5 a W 310 (prima 290), con 76% e 60 ore (prima 78% e 72). Il mix di partenza 70/30 regge ora 54 ore e il 73%; 72 ore solo da W 350. Le soglie al livello 2,5 (canotto, ciabatta, brioche bun, biga corta e in frigo) scendono a 2,25, cioè restano a circa W 290.
- **Mix con crusca:** ore tolte fisse per la loro parte (`lost`: tipo 1 12, integrale e semola 24). Da sole restano con i numeri della categoria.
- **Acqua:** nel pane a forma libera sale al massimo di 4 punti (`FREE_SHIFT`); la Manitoba nei pani di semola e integrale conta come la semola (`FORTE_DRINK`), quindi l'acqua non scende.
- **Farine di marca:** Petra 0102 HP prende i numeri dalla sua W (`useW`, tetto di 48 ore) e c'è anche nella pizza; nuove Polselli Classica, Super e Italiana.
- **Semola nei mix per la pizza** fino al 30%, con il mix consigliato “Un po' di semola”.

Calcolato, da provare in cucina. Test in `test/audit-farine.test.js`.

Test in `test/audit-farine.test.js`.

**Promemoria e ripresa dal passaggio (22 dicembre 2026).** Il pulsante “Promemoria” nel piano e la campanella in modalità cucina aprono la stessa finestra (`openCal`): notifiche push, se il server è configurato, e calendario, che funziona sempre.

- **Il piano si fissa** quando si scarica il calendario o si attivano le notifiche (`commitRun`, `cook.fixed`): altrimenti riaprendo l'app più tardi si ricalcolerebbe da adesso, con orari diversi dagli avvisi. Finché mancano più di 15 minuti all'inizio l'app riapre il piano e non la cucina (`waitingStart`).
- **Il tocco riporta al passaggio:** gli avvisi hanno un link `?cucina=1&passo=…&p=…` (`openFromAlert`). Se l'attesa è finita va avanti da solo; se si sono saltati più passaggi chiede “Sei già a…?”.
- **Avvisi** (`alertList`): inizio dei passaggi da fare, controlli da ripetere, timer, pane pronto, con gli orari spostati dai ritardi. A ogni salvataggio il server riceve la lista nuova (`pushSoon`). Con l'app sullo schermo c'è un suono con un messaggio (`alertTick`).
- **Calendario:** usa gli orari spostati, solo i passaggi ancora da fare, UID stabili, righe entro 75 byte.
- **Server** (`server/worker.js`): Cloudflare Worker senza librerie, un Durable Object per dispositivo. Riceve ora e titolo dei passaggi e l'indirizzo push, solo dopo l'attivazione, e li cancella alla fine.

Le notifiche vere non sono ancora provate su un telefono. Dettagli in `docs/notifiche.md`, test in `test/notifiche.test.js`.

**Correzioni del 22 dicembre 2026.** Dopo una revisione con piani e preparazioni simulate:

- ricaricando la pagina durante la preparazione restano note e ricetta collegata (salvate in `lievita.cook`, `syncRun`);
- ricette importate incomplete vengono rimesse in forma o scartate (`cleanRecipe`), e un archivio illeggibile si copia in `lievita.v1.rotto` prima di ripartire;
- la giornata non si propone se, partendo adesso, coprirebbe più di 4 ore di notte (`allNight`), salvo che l'utente abbia scelto lui da quando iniziare;
- con “sono libero solo da una certa ora” lo spostamento per evitare la notte non porta più l'inizio alla mattina dello stesso giorno (`busyMorning`): si comincia la sera prima, o l'app dice perché non va;
- nel piano i passaggi si aprono e chiudono (“Apri tutti”), aperto solo quello del momento; “Prima di partire” parte chiuso su telefono. I pannelli restano come li lascia l'utente (`panelOpen`), anche se la pagina si ridisegna ogni minuto;
- offline: dopo 4 secondi senza risposta si apre la copia salvata, e solo la pagina dell'app entra al suo posto;
- il primo tocco in cucina sblocca l'audio (`unlockAudio`), così suonano anche i controlli a tempo.

**Forno elettrico ad alta temperatura e fasce orarie giornaliere (24 dicembre 2026).**

- **Tipo forno `elettrico` (`Forno elettrico per pizza`):** scheda dedicata nella pagina Forno per i fornetti elettrici da banco ad alta temperatura con platea e cielo separati fino a 450–509 °C (tipo Necchi Pizza Genio, Effeuno, Ooni Volt), senza dover scegliere un modello dalla tendina. `ooni-volt-2`, `necchi-genio` e tutti gli `effeuno-*` passano da `k:'portatile'` a `k:'elettrico'` (`migrateCfg` converte le vecchie ricette/preparazioni). Testi dedicati per tonda (cielo 450 °C / platea 400–430 °C), romana (330–350 / 300–330 °C) e teglia (280–300 / 300–320 °C, non più sconsigliata se entra sulla pietra), illustrazione SVG `ART.oven('elettrico')`, diagnosi post-cottura con `sep:true`. Dettagli in `docs/forni.md`, test in `test/marche.test.js`.
- **Fasce orarie per ogni giorno di lavoro (`state.dayRanges`):** nella pagina Quando (dentro “Disponibilità e fasce orarie”, sia in “Ora del pasto” sia in “Ora di inizio”) per ogni giorno coinvolto l'utente può scegliere *Tutto il giorno*, *Fascia* (`from`–`to`, es. oggi `16:00–19:00`) o *Non posso* (`off:true`, utile sui giorni intermedi di 48/72 ore in frigo). Il motore (`dayWindow`, `fitPreFridge`, `checkWorkDayEnd`, `checkExplicitRanges`):
  - sposta le lavorazioni dentro le fasce di ciascun giorno rispettando i limiti del frigo e ripulendo i giorni passati al riavvio;
  - per la pizza tonda con frigo (`h24`/`h48`/`h72`), se la fascia del giorno di impasto è troppo stretta per fare anche i panetti (es. 16:00–19:00) e il giorno della pizza lascia spazio per lo staglio freddo, consiglia e pianifica automaticamente **solo impasto in frigo in massa unica senza panetti oggi** (`pl.bulkFridge = true`), rimandando lo staglio al giorno della pizza (adeguando `heqOf` al raffreddamento in massa e spiegando il motivo in `shiftNote` e nella pagina Quando); se invece il giorno della pizza è stretto, mantiene i panetti il primo giorno accorciando la puntata;
  - per il pane (`pagnotta`, `semola`) passa a `shapedNight` quando è il giorno finale ad avere poco margine;
  - aggiorna `condimento`, `earliestReady`, prefermenti e avvisi notturni (rispettando le fasce esplicite). Test in `test/fasce.test.js`.

**Tema.** Il pulsante rotondo nella testata apre un menu Automatico (segue il telefono), Chiaro, Scuro. La scelta si salva in localStorage (`lievita.theme`) e uno script nel `<head>` la applica prima del disegno, per evitare il lampo di colore. Colori solo come variabili su `:root`: la palette scura è ripetuta in `@media (prefers-color-scheme: dark)` e in `:root[data-theme="dark"]`, da tenere uguali.

### Il modello di calcolo

- **Velocità di fermentazione rispetto a 20 °C:**
  - `fT(T) = 1.145^(T-20)` per T ≥ 12 °C (+14,5% per grado);
  - sotto i 12 °C: `1.145^-8 · 1.07^(T-12)`. A 4 °C vale circa 0,19.
- **Ore equivalenti (`heqOf`):** `heq = Σ durata_fase × fT(temperatura_fase)`. Le prime ore in frigo (2 per i panetti, 4 per la massa unica della teglia) contano alla temperatura media tra casa e frigo, perché l'impasto si raffredda lentamente.
- **Lievito di birra fresco in % sulla farina:** `0.55 · exp(1.53·x + 0.18·x²)` con `x = ln(6/heq)`. Oltre heq ≈ 27 prosegue in linea retta per non risalire. Limitato tra 0,02% e 3%. Per la teglia si moltiplica per 2 (`STYLES.teglia.yeastK`), una scelta prudente su 7 ricette verificate: è "calcolata, da testare" e l'app lo dice. Il lievito secco è un terzo del fresco.
- **Taratura (novembre 2026):** congiunta sulla tabella completa di Craig (`docs/craig-2014.json`) e su 18 riferimenti tra disciplinare AVPN, mulini, tabelle italiane e video di pizzaioli (`docs/riferimenti-lievito.json`). Per la temperatura ambiente pesa Craig; per il frigo le ricette italiane (la dose più bassa). Esempio: 24 ore a 20 °C, di cui circa 17 in frigo, danno 0,25% di lievito fresco. Le fonti tra loro differiscono anche del doppio: è una stima centrale, non una certezza. Dettagli e limiti in `docs/lievito.md`.
- **Temperatura dell'acqua:** `3 × DDT − temperatura_ambiente − temperatura_farina − attrito`. Senza temperatura della farina vale quella di casa, cioè `3 × DDT − 2 × temperatura_ambiente − attrito`.
  - DDT (temperatura finale dell'impasto voluta) è 23 °C in giornata e 22 °C con il frigo (con 24 °C a 20 °C di casa servirebbe acqua a 30 °C).
  - L'attrito vale 2 a mano e 8 con l'impastatrice.
  - Il risultato è limitato tra 4 e 30 °C. Sotto i 4 °C una parte dell'acqua diventa ghiaccio tritato: fondendo assorbe circa 80 calorie per grammo, quindi conta come acqua a −80 °C (al massimo il 30% dell'acqua).
- **Fasi previste:**
  - **Prima dell'impasto:** la pesata, 10 minuti (15 per i bun), poi nella pizza e nel pane diretti l'autolisi, 30 minuti; entrambe fuori dal calcolo del lievito. Con le patate dei bun si parte un'ora e mezza prima.
  - **Durante l'appretto della pizza:** il condimento, circa 2 ore prima di stendere.
  - **Pizza tonda:** impasto 15 minuti dopo l'autolisi (30 senza), poi puntata di 1,5–2 ore, con 3 serie di pieghe se l'idratazione è almeno del 66% (ogni 20 minuti, ogni 15 se la puntata dura meno di 70 minuti). Poi staglio, frigo e appretto. L'appretto dura `4 h / fT(ambiente)`, tra 2 e 6 ore.
  - **Teglia:** impasto e puntata con pieghe, frigo con l'impasto in un'unica massa, poi staglio e appretto di `4 h / fT(ambiente)` (almeno 3,5 ore, perché la massa esce fredda dal frigo, al massimo 6), stesura in teglia con 30 minuti di riposo e cottura.
  - **In giornata:** fino a 8 ore in tutto, minimo 3. Se l'inizio cade tra le 23 e le 7 si parte alle 7:30, purché restino almeno 3 ore; altrimenti la giornata non viene proposta (di solito vale per pizza o pane a pranzo), tranne quando quell'ora è proprio quella da cui l'utente ha detto di poter iniziare.
- **Notte** (salvo la spunta “anche di notte”): se i passaggi prima del frigo cadono tra le 23 e le 7 (compreso il tangzhong, un'ora prima di impastare), l'app sposta l'inizio prima o dopo. La durata del frigo resta tra il 65% e il 135% di quella prevista, e comunque almeno 8 ore.
- **Limiti delle farine:**
  - 00 debole: fino a 24 ore e 60% di idratazione;
  - farina per pizza: fino a 48 ore e 70%;
  - mix: lo compone l'utente; il mix di partenza (70% per pizza + 30% Manitoba) regge fino a 54 ore e al 73% (vedi `docs/farine.md`);
  - forte: fino a 72 ore e 82%.
- **Fornetto tipo G3 Ferrari:** avvisi se il panetto supera 240 g o l'idratazione il 65%.
- **Forno di casa:** pietra e acciaio sul ripiano alto, a 10–15 cm dalla resistenza, con il grill a fine cottura. Per le pizze tonde napoletane si aggiunge in automatico il 2% di olio.
- **Perdite:** al peso totale dell'impasto si aggiunge il 2%.
- **Dosi tonde (27 novembre 2026):** le dosi si arrotondano per essere facili da pesare (`roundG`). Farina, acqua o latte, uova, patate e olio a 5 g (10 g da un chilo in su, 1 g sotto i 10 g); sale e zucchero al grammo; lievito al decimo di grammo. Le altre dosi si calcolano dalla farina già arrotondata, e `I.total` è la somma vera delle dosi. Il tangzhong è al grammo per difetto (liquido 5 volte tanto), l'acqua della biga e del poolish al grammo (per restare al 45% e al 100%). La soluzione per il poco lievito e l'acqua tenuta da parte sono a 5 g. Un prefermento già fatto è accettato con 1 punto di scarto su percentuale e idratazione.
- **Acqua e farina:** senza una scelta dell'utente, l'idratazione dello stile si sposta di 0,6 punti per ogni punto di `absorb` di differenza rispetto alla farina dello stile (`hydShift`), poi resta entro l'acqua massima della farina.
- **Valori personalizzati dell'utente:** idratazione, sale, olio, peso del panetto e grammi per cm² prevalgono su quelli dello stile. La correzione del lievito dopo le cotture (`over.yk`) moltiplica la dose calcolata dell'impasto diretto, prima dei tetti.

### Dati salvati (localStorage, chiave `lievita.v1`)

Dal 12 novembre 2026 sono presenti anche biga e poolish, come **percorsi calcolati, da provare in cucina**. Vedi `docs/prefermenti.md` per fonti, assunzioni e formule: non estendere automaticamente a questi metodi la curva del diretto.

- Scelta nella pagina Quando (le schede “Con la biga” e “Con il poolish” accanto alle lievitazioni), con i dettagli nella pagina Dettagli: diretto, biga (50–100% della farina totale) o poolish (30–50%).
- Biga al 45% d'acqua, 16–18 ore a 16–18 °C; poolish al 100%, 12–16 ore a 18–22 °C. Temperatura del prefermento separata da quella di casa.
- Percorso dedicato `prefermento`: maturazione, poi impasto finale a temperatura ambiente (16–26 °C), senza altro lievito. Frigo facoltativo dopo il rimpasto: 0 oppure 8–18 ore a 3–5 °C misurati; riposo finale suggerito in base alla temperatura o scelto dall’utente entro i limiti spiegati in `docs/prefermenti.md`. Queste estensioni sono euristiche da validare in cucina. Le combinazioni non supportate sono rifiutate con un motivo, senza passaggio automatico al diretto.
- Ingredienti ripartiti tra le due fasi, passaggi in timeline, calendario e modalità cucina. Nuove note stabili: `prefermento`, `maturazione`, `avvio`. Ingresso e uscita dal frigo sono inclusi nei promemoria.
- Configurazioni e ultime scelte aggiungono `method`, `prefPct`, `prefTemp`, `prefHours`, `prefFridge`, `prefOut`, `prefAdd`. I due nuovi tempi valgono 0 nelle ricette precedenti; `prefOut=0` usa il suggerimento automatico. Le ricette senza questi campi restano dirette.
- Nella pagina Quando si indica la disponibilità: da ora, anche nei giorni prima, solo il giorno della pizza con ora iniziale, oppure prefermento già preparato. Il limite iniziale vale anche per il diretto. `prepMode`, `prepClock` e `batch:{flour,water,yeast,started,cold}` vengono salvati; le ricette vecchie mantengono il comportamento precedente. Il preparato esistente conserva grammi e tipo di lievito reali e mostra le proporzioni; il piano riparte dal rimpasto solo nei casi supportati (vedi `docs/prefermenti.md`), senza duplicare gli ingredienti o scalare le dosi già usate.
- Ricerca su cinque trascrizioni italiane in `docs/ricerca/indiretti-video-2026-11-12.md`: non applicare le tabelle poolish al solo lievito mantenendo arbitrariamente gli stessi tempi finali, né trasferire la biga fredda con aggiunte al rimpasto alla biga senza aggiunte.
- Dal 13 novembre, guida con confronto biga 50/100% e poolish 30/50%, bilanci di esempio a parità di farina e idratazione, e “Organizza per me”. Ricerca discreta nei limiti esistenti: meno lavorazioni tra 23–7, poi meno frigo, poi maturazione vicina al riferimento. Non aumenta la precisione biologica delle formule. Dosi e orari si vedono prima della conferma; preparati già esistenti esclusi. Fonti e modelli analizzati in `docs/ricerca/indiretti-fonti-modelli-2026-11-13.md`; algoritmo in `docs/prefermenti.md`.
- Dal 13 novembre (sera) il poolish usa le tabelle italiane (0,25% a 12 h e 21 °C; 8–18 h; 18–24 °C) al posto della dose Ooni, che era 5–7 volte troppo alta.
  - Al rimpasto del poolish si aggiunge lievito: curva del diretto sulle fasi finali, meno 1,5 volte il lievito del poolish (ritarato dalle testimonianze).
  - Frigo dopo il rimpasto fino a 24 h per il poolish e 18 h per la biga senza aggiunta.
  - Biga: lievito al rimpasto facoltativo (`prefAdd`, predefinito no). Con l'aggiunta il frigo arriva a 24 h. Il fattore di crescita, prima 1,2, è stato ritarato a 0,8 (vedi la revisione della notte).
  - Acqua del rimpasto calcolata con un bilancio termico pesato.
  - La guida confronta le quattro opzioni sugli orari reali.
  - Dettagli in `docs/prefermenti.md`, sezione “Revisione del 13 novembre”.
- Dal 13 novembre (notte) le tarature si basano su 59 ricette e testimonianze raccolte in `docs/ricerca/testimonianze-prefermenti.json`. Il confronto con il motore si esegue con `node docs/ricerca/confronto-prefermenti.js index.html`.
  - Biga: 14–20 h a 16–20 °C.
  - Poolish: dose 0,25%·(12/h)^1,9.
  - Efficacia del lievito al rimpasto: biga 0,8, poolish 1,5.
  - La biga senza aggiunta ricava il riposo finale dalla stessa curva, invece della vecchia radice della percentuale.
  - Dopo il frigo, i panetti con prefermento riposano `2,5 / fT(Tcasa)` ore, tra 2 e 4.
  - Biga al 20–40% resta esclusa: il motivo è in `docs/prefermenti.md`.
- Dal 14 novembre la biga ha tre tipi, nel campo `prefKind` (`corta`, `lunga`, `frigo`). Il vecchio `prefLong:true` viene letto come lunga.
- **Biga in frigo per le case calde:**
  - 2–4 h fuori a 21–26 °C, con le ore fuori calcolate da `6/fT`;
  - poi 16–20 h in frigo (in `prefHours`) e 1 h fuori prima del rimpasto;
  - dose ancorata alle ricette: 0,8% con 3 h a 25 °C e 18 h a 4 °C;
  - nuovi passaggi `bigainfrigo` e `bigafuori`;
  - dettagli in `docs/prefermenti.md`.
- **Biga lunga:** 24 h in frigo a 3–5 °C, poi 22–26 h a 18–20 °C, solo con farina forte.
  - La dose usa la stessa regola della biga corta, scalata sulle ore equivalenti: è l'1% con 24 h a 4 °C più 24 h a 18 °C.
  - Dopo il rimpasto valgono le regole della biga corta.
  - Le nuove chiavi stabili dei passaggi sono `bigafrigo` e `bigafuori`. L'uscita dal frigo ha un promemoria.
  - Per una biga lunga già preparata si indicano 20–28 ore di frigo.
  - Dettagli in `docs/prefermenti.md`, sezione “Biga lunga”.
- Eseguire anche `node --test test/prefermenti.test.js`: copre bilanci, limiti, temperature, tempi, conferme e salvataggi. Restano necessarie le prove in cucina, soprattutto per la stima dell'appretto dopo il rimpasto.

```
{ recipes: [ { id, name, created,
    versions: [ { date, note, diff:[testo], cfg:{style,flour,flourProd?,flourProt?,oven,ovenModel?,plan,yeast,mixer,over,notes}, bakes:[{date,rating,note,room,plan,faults?,checks?}] } ] } ],
  last: { ultime scelte del modulo } }
```

Le note sono legate a chiavi fisse dei passaggi (`patate`, `pesata`, `autolisi`, `impasto`, `puntata`, `pieghe1-3`, `staglio`, `frigo`, `appretto`, `condimento`, `preriscaldo`, `stesura`, `cottura`). Così restano al loro posto anche quando cambiano gli orari.

## Prossimi passi

1. ~~Verificare la dose di lievito~~ fatto (novembre 2026, vedi `docs/lievito.md`). Confermata su 10 video di pizzaioli letti dalle trascrizioni, con rapporto mediano video/modello di circa 1,0 (vedi `docs/ricerca/README.md`, che spiega anche come usare Gemini tramite `agy` e quanto fidarsi delle sue ricerche). Restano le prove in cucina sui percorsi principali (in giornata a 18–20 °C, 24 ore contemporanea, 24 ore teglia) e, più avanti, le etichette "testata" e "calcolata".
2. ~~Preparare l'app per GitHub Pages~~ fatto (24 novembre 2026): manifest, icone, service worker, git. Repository pubblico https://github.com/antonio94770/lievita, app online su https://antonio94770.github.io/lievita/ (Pages pubblica il ramo `main`, cartella principale, a ogni push).
3. Separare il motore in un file JS a parte. I test esistono già in `test/engine.test.js` (si eseguono con `node --test test/engine.test.js`) e per ora estraggono il blocco `engine` da `index.html`.
4. Scrivere e rivedere i testi di ogni passaggio, citando le fonti nel repository (non nell'app).
5. Fare il test "a mano" con 10–20 persone: piano e promemoria mandati su WhatsApp usando il motore.
6. Validare in cucina biga e poolish inclusi i nuovi percorsi con frigo dopo il rimpasto, prima di ampliare ulteriormente le durate. Per il pane: raccogliere ricette di riferimento e tarare `yeastK` come per la pizza, provare in cucina pagnotta 24 ore, filoncini in giornata e pan bauletto, poi biga e poolish anche per il pane (vedi `docs/pane.md`). Per i bun: provare smash bun, brioche bun e la notte in frigo (vedi `docs/bun.md`). Per la modalità cucina interattiva: provare in cucina attese, fattori di velocità e frigo durante il preriscaldo, e più avanti registrare le risposte insieme al voto della cottura per scoprire i percorsi con il lievito sbagliato (vedi `docs/cucina.md`). Aggiungere più avanti: lievito madre, altri lievitati, Supabase per account e sincronizzazione.

## Convenzioni

- **Interfaccia e testi:** solo in italiano. Tono semplice e diretto, rivolto a chi è alle prime armi.
- **Niente librerie** finché non servono davvero.
- **Nessun dato personale** viene inviato altrove. Tutto resta nel browser finché non si introduce un backend.
- **Ogni modifica al motore va controllata** con `node --test test/engine.test.js`, che copre: 16, 20 e 26 °C; contemporanea e teglia; in giornata e 24 ore; spostamento notturno; confronto con le fonti di `docs/lievito.md`. Con `node --test test/pane.test.js` si controlla il pane: tutti i tipi a 16, 20 e 26 °C, in giornata e 24 ore, orari dal pane pronto all'indietro, infornate, pentola, cambio tra pizza e pane e disegno delle pagine. Con `node --test test/bun.test.js` si controllano i bun e il tangzhong: tutti i tipi a 16, 20 e 26 °C con e senza tangzhong, la ricetta di Malati di Pizza, patate, infornate, salvataggio e pagine. Con `node --test test/come-si-fa.test.js` si controlla che ogni passaggio di ogni stile, forno e metodo abbia la sua animazione. Con `node --test test/cucina.test.js` si controllano i controlli della modalità cucina: punti in cui compaiono, ogni risposta di ogni controllo, frigo come cuscinetto, cena ferma o spostata, salvataggio. Con `node --test test/prima-di-partire.test.js` si controlla la lista “Prima di partire” per ogni stile, forno e lievitazione. Con `node --test test/correzioni.test.js` si controllano le correzioni dell'audit del 27 novembre 2026: ripresa, orari, bilanci, bun, forni. Con `node --test test/quando.test.js` si controlla la pagina Quando: ore più vicine da un orario d'inizio, pani più piccoli, scorciatoie. Con `node --test test/caldo.test.js` si controlla il pane con poco tempo e la prima lievitazione al caldo. Con `node --test test/ripresa.test.js` si controlla che una preparazione in corso sopravviva al ricaricamento, timer compresi, e finisca solo per scelta dell'utente. Con `node --test test/pesata.test.js` si controllano pesata, patate e condimento: posizione e durata per ogni stile, inizio, giornata con poco tempo, notte, prefermenti, lista “Prima di partire” e calendario. Con `node --test test/dopo-cottura.test.js` si controllano difetti, consigli, correzione del lievito e nuova versione dopo il voto. Con `node --test test/farine.test.js` si controlla il mix di farine: regole di calcolo, limiti, mix consigliati, dosi di ogni farina, pagina Ingredienti e salvataggi. Con `node --test test/iniziato.test.js` si controllano la partenza tardi con la notte in frigo e l'impasto già iniziato, dalla pagina Quando alla modalità cucina. Con `node --test test/marche.test.js` si controllano farine e forni per marca, proteine del pacco, ghiaccio, temperatura della farina, quantità dalla farina e segnalazioni. Con `node --test test/obiettivi.test.js` si controllano “Come lo vuoi”, il carattere delle farine, l'acqua che segue la farina e le scelte d'acqua, con i passaggi del piano che cambiano. Con `node --test test/audit-farine.test.js` si controllano le correzioni dell'audit su farine e acqua: laminazione, consigli per obiettivo, testi dell'acqua, farine di marca. Con `node --test test/riprendi.test.js` si controlla “Ho già iniziato” da una fase successiva: ogni stile, fase e temperatura, ore possibili, frigo come cuscinetto, crescita e consistenza, forno da accendere, modalità cucina, pagina Quando e piano. Con `node --test test/cotture-multiple.test.js` si controllano più pagnotte, più teglie di pizza e più teglie di bun: tempi di divisione/formatura, cottura insieme o a turni per ogni forno, UI e salvataggio. Con `node --test test/notifiche.test.js` si controllano promemoria, ripresa dal passaggio dell'avviso, server push, service worker e correzioni del 22 dicembre 2026. Con `node --test test/fasce.test.js` si controllano le fasce orarie per giorno di lavoro e il passaggio automatico all'impasto in massa senza panetti. Tutti insieme: `node --test test/*.test.js`.
