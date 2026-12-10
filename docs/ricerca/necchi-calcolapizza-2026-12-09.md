# Necchi Pizza Genio: sito, Calcolapizza e ricettario a confronto con Lievita

Analisi del 9 dicembre 2026 di https://pizzagenio.necchi.it (versione v1.10.1 nel piè di pagina). Il sito è l'app web che accompagna il forno Necchi Pizza Genio (NK9022DIGITAL). L'ha pubblicato BTV srl, che ha la licenza del marchio Necchi.

**Come l'ho analizzata:**

- ho aperto e letto tutte le sezioni pubbliche: Home, Calcolapizza, Il tuo forno (9 pagine), Ricette (5 guide e 8 ricette), Community e la pagina di presentazione `/scopri`;
- Calcolapizza è calcolato dal server: ho letto le richieste e le risposte di `/api/calcola` e i preset di `/api/preset`, poi ho chiesto 70 calcoli variando temperatura, ore, W e tipo di farina;
- ho scaricato il manuale linkato dal sito (`manuale-NK9022DIGITAL.pdf`) e l'ho confrontato con quello già analizzato il 12 novembre (`manuale-necchi-genio.md`);
- ho confrontato le dosi con il motore di Lievita: `node docs/ricerca/confronto-necchi.js`.

**Cosa non ho visto:** profilo, ricette salvate e pubblicazione nella community richiedono un account, e non l'ho creato.

Testi, foto e grafica di Necchi non vanno copiati (vedi “Diritto d'autore” in `AGENTS.md`). Qui le idee sono descritte con parole nostre.

## In breve

- **L'interfaccia è migliore della nostra.** Si capisce subito dove andare e cosa fare. Le cose sono separate in quattro sezioni: calcolare, conoscere il forno, imparare, condividere. Il calcolatore sta in una sola pagina.
- **Il calcolo è molto più povero del nostro, e in alcuni casi sbagliato.** In giornata, con la casa calda, Calcolapizza dà 2–3 volte il lievito giusto: l'impasto è pronto in metà del tempo. Inoltre non è coerente con il suo stesso ricettario.
- **Le guide sono buone e ben divise in capitoli.** Le ricette aggiungono poco a quanto avevamo già raccolto dal manuale, con due idee nuove utili per noi: conservazione in freezer e doppia cottura.
- **Per il tuo futuro Pizza Genio,** Lievita oggi dà indicazioni di cottura in contraddizione con quelle del produttore (romana, teglia, tonda). Vanno sistemate prima delle prove: vedi più sotto.

## Com'è fatto il sito

La navigazione ha sei voci fisse: Home, Calcolapizza, Il tuo forno, Ricette, Community, Profilo. Sul computer sono in alto, sul telefono in una barra in basso con un pulsante “+” centrale per pubblicare. Ogni sezione è un elenco di schede (titolo + una riga di descrizione) che portano a pagine di lettura con “Precedente / Successivo”.

| Sezione | Contenuto |
|---|---|
| Calcolapizza | Calcolatore in una pagina (vedi sotto), salvataggio della ricetta con l'account. |
| Il tuo forno | Il manuale riscritto come pagine web: in breve, sicurezza, primo utilizzo, pannello, programmi, cottura passo passo, pulizia, problemi, garanzia. Più il PDF. |
| Ricette | “Guida all'impasto”: 4 fasi, pieghe e pirlatura, temperatura, stesura, problemi dell'impasto. “Ricettario”: note generali, napoletana, romana, romana express, teglia, New York, pinsa, torta rustica, pizza surgelata. |
| Community | Post con foto, like e commenti, profili utente. Si può pubblicare una ricetta di Calcolapizza. |
| Profilo | Account con email o social, ricette salvate sul server. |

Ogni pagina tecnica rimanda a quella collegata: dai programmi a Calcolapizza, dai problemi del forno ai problemi dell'impasto, dalla temperatura a Calcolapizza.

## Calcolapizza: cosa chiede e cosa restituisce

Una sola pagina con tre schede numerate, poi il pulsante “Calcola il mio impasto” e il risultato sotto.

1. **Che pizza vuoi preparare?** Tipo di pizza (Fai da te, Napoletana classica, Contemporanea, Romana tonda, Pinsa, Teglia romana, Focaccia genovese), numero di panetti, peso del panetto e la spunta “Pizza in teglia”.
2. **La ricetta.** È già compilata dal tipo di pizza ma si può modificare: idratazione con un cursore, sale, olio, forza (W), tipo di farina (00, 0, 1, 2, integrale).
3. **Calcoliamo i tempi.** Quando vuoi impastare (giorno e ora), quando vuoi infornare, temperatura di casa, metodo:
   - **Automatico:** decide il programma da solo;
   - **Manuale:** un cursore per le ore di frigo e una barra che mostra subito le quattro fasi con gli orari: riposo, frigo, fuori frigo, staglio e appretto.

**Il risultato** è una scheda scura su due colonne:

- a sinistra gli ingredienti in grandi riquadri: farina, acqua, sale, olio, lievito fresco “oppure secco”;
- a destra “Quando fare cosa”: una linea del tempo verticale (inizio impasto, fine impasto e riposo, frigo, staglio, pronta da stendere);
- sotto, “Salva come ricetta”.

Le scelte restano salvate nel browser.

**Cosa non chiede:** forno (è pensato per il suo), temperatura del frigo, impastatrice, tipo di lievito. Non dice a che temperatura mettere l'acqua, non mette in calendario preriscaldo e stesura, e non dà il programma di cottura. La pagina di presentazione invece promette anche il “programma giusto”.

### Come ragiona (ricostruito dalle risposte del server)

La risposta di `/api/calcola` mostra i fattori che usa, e con 70 casi la formula si ricostruisce esattamente:

```
lievito fresco % = 2,96 × fT × fW × fF / ore_eff
ore_eff = ore a temperatura di casa dopo l'impasto + 0,7 × ore di frigo
secco = fresco × 0,4
```

**Fattore temperatura `fT`:**

| Casa | 16 °C | 18 °C | 20 °C | 22 °C | 24 °C | 26 °C | 28 °C |
|---|---:|---:|---:|---:|---:|---:|---:|
| `fT` | 1,22 | 1,10 | 1,00 | 0,90 | 0,81 | 0,74 | 0,66 |

È circa il 5% di lievito in meno per ogni grado in più. Lievita e la tabella di Craig usano circa il 14,5% per grado (`docs/lievito.md`).

**Gli altri fattori:**

- **Forza `fW`:** W 180 → 1,2; W 220–260 → 1,1; W 300 → 1,0; W 350 → 0,9; W 400 → 0,8. Più la farina è forte, meno lievito.
- **Tipo di farina `fF`:** 00 → 1,00; 0 → 1,05; 1 → 1,10; 2 → 1,15; integrale → 1,20. Più crusca, più lievito.

**Frigo:** un'ora in frigo conta sempre come 0,7 ore a temperatura di casa, qualunque sia la temperatura di casa o del frigo. Il fattore `fT` si applica a tutta la dose, anche quando quasi tutto il tempo è in frigo. In Lievita un'ora a 4 °C vale circa 0,19 ore a 20 °C, con le prime ore alla media tra casa e frigo.

**Tempi:**

- l'impasto dura 30 minuti;
- il riposo prima del frigo è di 1,5 ore a 16–18 °C, 1 ora a 20–22 °C e mezz'ora da 24 °C in su;
- l'appretto è di 6 ore a 16–18 °C, 5 a 20 °C, 4 a 22 °C, 3 a 24 °C e 2,5 da 26 °C in su;
- in automatico sceglie “in giornata” fino a 12 ore e il frigo da 14 ore in su; il frigo arriva al massimo a 72 ore;
- sotto le 6 ore (7 a 16 °C) risponde solo “Tempo insufficiente!”, senza proporre alternative.

**Teglia e dosi:** la spunta “Pizza in teglia” non cambia né la dose né i tempi. Non chiede le misure della teglia: usa il peso del panetto. Le dosi sommano esattamente il peso dei panetti, senza margine per le perdite (Lievita aggiunge il 2%).

### Confronto delle dosi con Lievita

Stesse fasi restituite da Calcolapizza, frigo a 4 °C, farina 00 W 260. Lievito fresco in % sulla farina. Ricalcolo con `node docs/ricerca/confronto-necchi.js`.

| Caso | Lievita | Necchi | Necchi / Lievita |
|---|---:|---:|---:|
| 8 h in giornata, casa 16 °C | 0,82 | 0,53 | 0,64 |
| 8 h in giornata, casa 20 °C | 0,36 | 0,43 | 1,21 |
| 8 h in giornata, casa 22 °C | 0,25 | 0,39 | 1,58 |
| 8 h in giornata, casa 24 °C | 0,18 | 0,35 | 2,02 |
| 8 h in giornata, casa 26 °C | 0,13 | 0,32 | 2,51 |
| 8 h in giornata, casa 28 °C | 0,10 | 0,29 | 3,04 |
| 24 h con frigo, casa 16 °C | 0,35 | 0,21 | 0,61 |
| 24 h con frigo, casa 20 °C | 0,25 | 0,18 | 0,72 |
| 24 h con frigo, casa 26 °C | 0,19 | 0,14 | 0,75 |
| 48 h con frigo, casa 20 °C | 0,15 | 0,09 | 0,60 |
| 72 h con frigo, casa 20 °C | 0,11 | 0,06 | 0,56 |
| Ricettario Necchi: napoletana 24 h, casa 23 °C | 0,18 | 0,26 | 1,44 |
| Ricettario Necchi: romana express 6 h, casa 23 °C | 0,30 | 0,69 | 2,26 |

**Chi ha ragione?** Per la temperatura di casa la tabella di Craig (`docs/craig-2014.json`) è il riferimento più solido che abbiamo:

- **A 26 °C** lo 0,125% porta l'impasto a pronto in circa 8 ore, come dice Lievita. Con lo 0,32% di Necchi ci arriva in circa 4 ore.
- **A 28 °C per 12 ore** Necchi dà lo 0,19%, che secondo Craig basta per circa 5 ore.
- **Con la casa fredda** l'errore va al contrario: a 16 °C lo 0,53% richiede circa 10 ore invece di 8. È più lento ma meno grave: si aspetta un po' di più.

Con il frigo Necchi dà circa il 25–40% di lievito in meno di Lievita. Qui le fonti sono lontane anche tra loro: il ricettario Necchi stesso, per una 24 ore simile, usa lo 0,26%, cioè più di entrambi. Non è un motivo per cambiare la nostra curva.

**Romana express:** il ricettario (0,69% in 6 ore a 22–24 °C) è più alto sia di Lievita sia di Craig (circa 0,25–0,3%). È lo scarto già noto tra le ricette italiane “veloci” e Craig. Lo segno come riferimento, non come correzione.

### Errori e incoerenze di Necchi

1. **Il caldo non è gestito.** Con il 5% per grado, d'estate in giornata la dose è 2–3 volte troppo alta. Le guide dello stesso sito dicono il contrario: “un calo di 2–3 °C si compensa con +20–30%” vuol dire circa il 10% per grado, il doppio di quello che usa il calcolatore.
2. **Il calcolatore non corrisponde al ricettario.**
   - Napoletana 24 ore a 22 °C: 0,16% nel calcolatore, 0,26% nella ricetta.
   - Romana express 6 ore: circa 0,5% nel calcolatore, 0,69% nella ricetta.
3. **Integrale con più lievito.** Le farine con crusca fermentano più in fretta (`docs/farine.md`), quindi semmai ne serve meno.
4. **Lievito che scende con la W.** È discutibile: la forza dice quanto tempo regge la farina, non quanto lievito serve per un certo tempo.
5. **Frigo senza temperatura** e con un peso fisso di 0,7: un frigo a 8 °C e uno a 3 °C danno la stessa dose.
6. **Teglia:** la spunta non cambia nulla.
7. **Preset di cottura incoerenti con i programmi del forno.** `/api/preset` contiene impostazioni per stile che non corrispondono alla tabella ufficiale:
   - napoletana 450/380 °C in 90 secondi invece di 450/400 °C in 2 minuti;
   - teglia 280/240 °C in 10 minuti invece di 280/300 °C in 7 minuti: la resistenza inferiore è invertita;
   - romana 320/280 °C in 3 minuti invece di 300/300 °C in 6 minuti.

   Per ora la pagina non li mostra. Anche la presentazione dice “90 secondi” mentre programma e ricetta dicono 2 minuti.
8. **Restano gli errori del manuale** (vedi `manuale-necchi-genio.md`):
   - nella teglia l'acqua non torna: 450 g negli ingredienti, ma 400 g più 60–80 g nel procedimento;
   - il rapporto tra fresco e secco cambia da ricetta a ricetta;
   - si promette una pizza “digeribile”.
9. **“Testate e calibrate”,** ma senza protocollo, temperature misurate o numero di prove.

### Il manuale scaricato oggi

Il PDF linkato dal sito (824 kB) è una revisione di quello del 12 novembre (936 kB):

- cambia il testo dei passaggi di cottura (coperchio richiuso subito, pizza preparata solo quando la temperatura reale è vicina a quella impostata) e la garanzia;
- tabella dei programmi e ricette sono uguali;
- il testo parla ancora di “7 programmi”, mentre il sito e la tabella ne hanno 8.

Le conclusioni di `manuale-necchi-genio.md` restano valide.

## Cosa fa meglio Necchi

Sono soprattutto scelte di organizzazione. Sono anche le ragioni per cui il loro sito ti sembra più chiaro.

1. **Sezioni separate per bisogni diversi.** “Voglio fare i conti”, “voglio capire il forno”, “voglio imparare” e “voglio vedere gli altri” sono quattro porte diverse. In Lievita tutto passa dalla procedura a 8 pagine: le guide (pregi e difetti, “Segreti e accorgimenti”, “Come si fa”, “Le differenze tra i pani”) si trovano solo dentro la procedura o nel piano.
2. **Calcolatore in una pagina, con tre blocchi.** Chi sa già cosa vuole non deve passare 8 pagine. Si vede tutto, si cambia un valore e si ricalcola.
3. **Ogni scelta ha una riga di descrizione, non un elenco.** Da noi, nella pagina Quando sul telefono, ogni lievitazione ha 2–4 pregi e attenzioni, più l'ora d'inizio e a volte un paragrafo che spiega perché non si può. La pagina diventa un muro di testo.
4. **Valori precompilati e modificabili sul posto.** Idratazione, sale, olio e W sono campi visibili con il valore dello stile. Da noi le percentuali stanno nella pagina Dettagli dietro una finestra di conferma. Per il principiante va bene, ma per chi vuole solo cambiare il sale è lungo.
5. **Anteprima delle fasi mentre si sceglie.** In modalità Manuale una barra mostra subito riposo, frigo, fuori frigo e appretto con gli orari, prima ancora di calcolare.
6. **Risultato da leggere in un colpo d'occhio:** numeri grandi a sinistra, orari a destra. Il nostro piano è molto più ricco ma più lungo da scorrere prima di trovare dosi e orari.
7. **Guide come capitoli brevi**, ognuno con un titolo che è una domanda: 4 fasi, pieghe, temperatura, stesura, problemi. Hanno “Precedente / Successivo” e un rimando al calcolatore alla fine.
8. **Il forno ha la sua sezione.** Programmi, pannello, preriscaldo, infornata, pulizia, problemi. Per un forno preciso è utilissimo: si consulta mentre si cucina.
9. **Barra di navigazione in basso sul telefono**, con le sezioni sempre raggiungibili col pollice.
10. **Account, salvataggio sul server e community.** Era già nei nostri piani più avanti (Supabase): loro dimostrano che per un utente del forno è naturale condividere foto e ricette.

## Cosa facciamo meglio noi

1. **Dose di lievito:**
   - temperatura con il modello tarato su Craig e sulle ricette italiane;
   - frigo con la sua temperatura e il raffreddamento lento;
   - tetti per farina e stile, prefermenti, pane e bun.

   Calcolapizza sbaglia proprio dove i principianti sbagliano di più: d'estate in giornata.
2. **Si conta all'indietro dall'ora di cena.** Necchi vuole sapere tu quando impastare. Non evita la notte, non propone orari possibili e, se il tempo non basta, dice solo “Tempo insufficiente”. Noi abbiamo “Quando può essere pronto?”, la partenza tardi, “Ho già iniziato”, la notte evitata.
3. **Temperatura dell'acqua, ghiaccio, temperatura della farina, impastatrice.** Loro non danno l'acqua: le guide dicono solo “fredda d'estate, tiepida d'inverno”.
4. **Modalità cucina:** controlli sull'impasto, ritardi assorbiti dal frigo, timer, “Sono già qui”, animazioni e video per ogni gesto, calendario `.ics`, lista “Prima di partire”, pesata, autolisi, condimento in calendario.
5. **Forni diversi e stili italiani** (canotto, contemporanea, teglia con misure in cm, mix di farine, farine per marca), più pane e bun.
6. **Dopo la cottura:** difetti, cause, correzione e nuova versione della ricetta. Loro hanno solo “Salva come ricetta”.
7. **Onestà sui numeri:** “calcolato, da provare in cucina”, niente promesse di digeribilità, fonti documentate nel repository.
8. **Nessun account obbligatorio e nessun dato inviato:** per salvare, Necchi vuole email o social.

## Dove Lievita è confusionaria

Guardando le due app una accanto all'altra sul telefono:

- **Troppe cose nella procedura.** Otto pagine prima del piano. La pagina Quando da sola contiene quantità, “Parti dalla farina che hai”, tre modi di organizzarsi, giorno e ora con scorciatoie, “Quando puoi iniziare”, la spunta della notte e sette schede di lievitazione con pregi, attenzioni e ora d'inizio.
- **Le schede che non si possono scegliere mostrano un paragrafo di spiegazione:** “Dovresti iniziare ieri alle 18:58, che è già passato, e partendo adesso il frigo sarebbe troppo corto o…”. Necchi semplicemente non le offre.
- **Le guide non hanno una casa.** Il contenuto c'è ed è più ricco di quello di Necchi, ma non si può “andare a leggere come si fanno le pieghe” senza costruire un impasto.
- **Le scelte esperte stanno accanto a quelle di base:** biga e poolish nella stessa griglia di “In giornata” e “24 ore”.
- **Da verificare:** con la cena domani alle 20, la scheda “Con il poolish” proponeva “Inizi domani alle 00:38”, cioè un passaggio di notte anche senza la spunta “anche di notte”.

## Ricette e contenuti: cosa raccogliere (riscritto con parole nostre)

| Idea | Da Necchi | In Lievita oggi | Proposta |
|---|---|---|---|
| Conservare e congelare i panetti | Frigo fino a 48 h, freezer fino a 1 mese, scongelare in frigo 24 h prima | Assente | Una scheda “Avanzano panetti?” dopo la cottura, da verificare su altre fonti |
| Fondo bruciato e sopra crudo | Doppia cottura (prima la base con il pomodoro), abbassare la resistenza inferiore, meno sugo | In parte nei difetti (`FAULTS`) | Per i forni con sopra e sotto separati, nella diagnosi: “abbassa la resistenza inferiore” |
| Teglia nel forno elettrico | Mozzarella dopo 4–5 minuti, totale 7; teglia 33×33 con 545 g | Testo generico “troppo caldo e piccolo” | Vedi la sezione sul Pizza Genio |
| Pinsa (70% tipo 0, 20% riso, 10% soia, 80% d'acqua) | Ricetta e programma 8 | Assente | Possibile stile futuro: serve la farina di riso e di soia nei mix |
| New York style (zucchero 2%, olio di semi 3%, panetti da 300 g per 32–33 cm, salsa cotta) | Ricetta e programma 6 | Assente | Possibile stile futuro, da tarare su fonti americane |
| Romana express | 6 ore, lievito più alto | Coperta dalla giornata | Niente: il nostro motore la calcola già |
| Prova del lievito (schiuma in 10 minuti con acqua tiepida e zucchero) | Tra i problemi dell'impasto | Non c'è | Aggiungere al controllo “l'impasto non cresce” |
| Definizioni chiare: la puntata comprende il frigo in massa; il frigo dopo lo staglio è “appretto a freddo” | Guida 4 fasi | Coerente | Riprenderla nella futura sezione guide |
| Slap & fold per impasti appiccicosi a mano | Guida pieghe | Abbiamo laminazione e pieghe a bobina | Una riga nel testo dell'impasto a mano con molta acqua |

## Per quando avrai il Pizza Genio

Oggi Lievita ha il modello `necchi-genio` in `OVEN_MODELS`: tipo `portatile` (tempi del forno a gas), 450 °C, pizza fino a 37 cm, sopra e sotto separati, con le impostazioni del produttore per tonda, romana e teglia. Scegliendolo, il testo di cottura mette insieme due cose che non vanno d'accordo:

| Stile | Lievita dice | Il produttore dice | Problema |
|---|---|---|---|
| Tonda (napoletana, contemporanea, canotto) | Pietra a 400–450 °C, 60–90 secondi girando ogni 20–30 s; timer 1,5 min | 450/400 °C, 2 minuti, girare di 180° a metà | Tempo diverso: 90 secondi contro 2 minuti |
| Romana | Pietra a 330–380 °C, 2–3 minuti; timer 2,5 min | 300/300 °C, 6 minuti | Nello stesso testo compaiono “2–3 minuti” e “circa 6 minuti” |
| Teglia | “Rende meglio nel forno di casa”, 280–300 °C, 8–10 minuti | Programma dedicato 280/300 °C, 7 minuti, teglia 33×33 cm, mozzarella dopo 4–5 minuti | L'avviso scoraggia un uso previsto dal produttore |
| Preriscaldo | 30 minuti (come il forno a gas) | 15–20 minuti con il coperchio inserito, poi aspettare che REAL arrivi a SET | Non è un errore: 30 minuti sono prudenti. Ma il segnale giusto è il display, non l'orologio |
| Pinsa, New York, torta salata, surgelata | Non ci sono | Programmi 8, 6, 5, 4 | Da aggiungere solo se introduciamo questi stili |

**Proposte per il forno:** fatte il 10 dicembre 2026, tranne la quinta riga della tabella (pinsa e New York non sono stili di Lievita). Il preriscaldo resta di 30 minuti. Dettagli in `docs/forni.md`.

1. Con un modello che ha `set`, usare il tempo del produttore per timer e testo invece di quello del tipo di forno, e togliere i 330–380 °C della romana. In alternativa, dare un tipo proprio agli elettrici ad alta temperatura con sopra e sotto separati, come già proposto il 12 novembre.
2. Con il Pizza Genio non dire che la teglia rende meglio nel forno di casa. Proporre la teglia da 33×33 cm (entra sulla pietra da 37 cm con margine) e la mozzarella a metà cottura.
3. Nel preriscaldo scrivere “aspetta che la temperatura reale (REAL) arrivi a quella impostata (SET), circa 15–20 minuti, con il coperchio inserito”.
4. Ricordare che il timer del forno è solo un promemoria: il forno resta acceso.

**Come provarlo in cucina:**

- **Prima di tutto:** misura la pietra con un termometro a infrarossi quando il display dice REAL = SET, e annota i secondi di cottura reali per stile.
- **Le prove:** contemporanea 24 ore, romana 24 ore e teglia 24 ore. Fai a mano anche la romana express di Necchi accanto al piano in giornata di Lievita alla stessa temperatura, per vedere chi ha ragione sul lievito.
- **Dopo:** registra difetti e risposte ai controlli con il voto, così i dati restano legati alla versione della ricetta.

## Proposte ordinate

1. ~~**Sistemare la cottura del Pizza Genio**~~ fatto il 10 dicembre 2026. Nello stesso giorno, per la romana nei forni caldi, “Cosa aspettarti” non promette più il cornicione leopardato.
2. **Sezioni fisse “Calcola”, “Le mie ricette”, “Impara”, “Il mio forno”.** Le guide esistono già (`INFO`, “Segreti e accorgimenti”, `HOW` con animazioni e video): vanno raccolte in capitoli brevi leggibili fuori dalla procedura. Sul telefono, barra in basso.
3. **Alleggerire la pagina Quando:**
   - una riga per scheda, pregi e attenzioni in “Dettagli”;
   - le schede impossibili come disattivate con una frase breve (“troppo tardi per domani alle 20”);
   - biga e poolish in un gruppo “Per chi ha esperienza” chiuso.
4. **Un “calcolo veloce” in una pagina,** per chi ripete la stessa pizza o ha già una ricetta: stile, quantità, ora, temperatura di casa, poi il piano. Le altre risposte restano quelle salvate. La procedura guidata resta per la prima volta.
5. **In cima al piano, una scheda di riepilogo:** dosi in grande e “Quando fare cosa” compatto. I pannelli lunghi vanno sotto.
6. **Contenuti nuovi, solo dopo verifiche su altre fonti:** conservazione e congelamento dei panetti, prova del lievito, doppia cottura e resistenza inferiore nei difetti.
7. **Motore:** nessuna modifica dal confronto con Necchi. Il loro modello è più semplice e ha errori evidenti col caldo.
