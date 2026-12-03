# DoughMetry: analisi del concorrente (3 dicembre 2026)

Sito: https://www.doughmetry.com/ (versione del calcolatore 2.0.12, interfaccia 1.4.2). È di Vita da Pizzachef (Salvatore Farina, Belgio). Il sito è fatto con Wix. Il calcolatore è una pagina HTML dentro un iframe.

Come l'abbiamo studiato:

- usato il calcolatore come un utente, con statistiche e cookie non essenziali rifiutati;
- letto il codice della pagina, che è pubblico. **Il motore che calcola dosi e orari non è nella pagina**: la pagina manda i dati al server di Wix e riceve la ricetta (`alfapizza:engine-request`). Le formule quindi non si vedono, e lo abbiamo trattato come una scatola nera;
- i numeri sono confrontati con il motore di Lievita in `docs/ricerca/confronto-doughmetry.js`.

I testi qui sotto sono un riassunto con parole nostre.

## Cosa offre

**Gratis:** napoletana classica, “pizza classica” (bilanciata, croccante o morbida) e la “Pizza facile e veloce”, una modalità per principianti di 4–10 ore in giornata. Solo percorsi con il frigo, tranne la pizza facile.

**Pro** (6,99 € al mese o 59,99 € l'anno; c'era anche “Infinity” a 249,99 € una tantum, esaurito):

- contemporanea, tonda romana e teglia;
- percorso senza frigo;
- temperatura finale dell'impasto misurata, che ricalcola gli orari;
- guida all'impasto con timer per impastatrice a spirale o planetaria;
- “Registro impasti”: diario delle prove con foto.

Un'app per iPhone e Android è annunciata, senza data.

**Il calcolatore** chiede in 4 pagine:

1. pizza, metodo (spirale, planetaria, a mano), contenitore dei panetti (cassettine o monoporzione), forno con marca e modello (Ooni, Gozney, Effeuno…) e base di cottura;
2. farina dal catalogo, con dati personalizzati o un mix di due farine. Poi idratazione, olio, temperatura della farina e autolisi facoltativa (breve, media o lunga fino a 24 ore);
3. quantità: numero e peso dei panetti, oppure kg di farina (“quanti panetti ottengo?”), oppure misure della teglia;
4. ora d'inizio **e** ora d'infornata, temperatura di casa, ghiaccio tritato al posto di una parte dell'acqua.

Il risultato contiene:

- ingredienti e temperatura dell'acqua;
- una tabella di marcia a fasi: impasto, riposo, staglio, sviluppo dei panetti, frigo, fuori frigo, condimento, cottura;
- il procedimento passo per passo.

**Catalogo farine:** 1.088 farine nel codice, 1.110 sulla pagina, 133 marchi. Soprattutto Italia, ma anche Germania, Regno Unito, Svezia, Danimarca e Portogallo.

- Per ogni farina: W minima e massima, proteine, tipo, link alla scheda del mulino, spesso un link affiliato Amazon.
- In 436 farine la W è **stimata**, non dichiarata dal mulino.
- Ogni farina ha una pagina con la fascia d'acqua consigliata (per esempio Caputo Pizzeria 60–70%) e un voto per ogni pizza: perfetta, ottima, buona, poco adatta, da valutare, sconsigliata.
- Nel calcolatore la farina limita l'idratazione possibile. Il voto (per esempio “Perfetta per la napoletana classica”) compare subito.

**Pizza facile e veloce:**

- forno di casa o forno per pizza;
- farina tipo 0 o 00 con le **proteine lette sulla confezione** (11–13 g per 100 g; c'è anche “non trovo il valore”);
- ora d'inizio e ora di cena, 2 pizze di base, casa considerata a circa 22 °C;
- guida in 7 passaggi con piccole illustrazioni animate.

L'impasto è tutto in ciotola:

1. lievito sciolto nell'acqua, poi la farina, e 10 minuti di riposo;
2. sale sciolto in circa il 15% dell'acqua tenuto da parte, aggiunto in 2–3 volte, poi l'olio;
3. tre giri di pieghe a 10 minuti di distanza.

Nel forno di casa la cottura è **in due tempi**: base con il pomodoro 7–8 minuti, poi mozzarella e altri 3–5 minuti.

## I risultati delle sue ricette

Caputo Pizzeria, a mano, 6 panetti da 250 g, forno elettrico per pizza.

| Caso | Farina | Acqua | Lievito fresco | Sale | Acqua a | Fasi |
|---|---|---|---|---|---|---|
| Napoletana classica, 33,5 h, casa 20 °C, farina 23 °C | 920 g | 552 g (60%) | 0,92 g (0,10%) | 28 g (3,0%) | 26 °C | impasto 40', puntata 1 h, panetti fuori 3 h 08' (fino a +30%), frigo 23 h, fuori 5 h 40' |
| Stessa, 24,5 h, farina 20 °C | 920 g | 552 g | 0,92 g (0,10%) | 28 g | 29 °C | uguale, ma frigo 14 h |
| Stessa, 24,5 h, casa e farina 26 °C | 920 g | 552 g | 0,92 g (0,10%) | 28 g | 17 °C | panetti fuori 2 h 15', frigo 16 h 55', fuori 3 h 40' |
| Pizza facile, 5 h (2 pizze) | 300 g | 183 g (61%) | 2,1 g (0,70%) | 7,5 g (2,5%) | casa | impasto 50', riposo 2 h, panetti 1,5 h, forno acceso 1 h prima |
| Pizza facile, 8 h (2 pizze) | 300 g | 183 g | 1,5 g (0,50%) | 7,5 g | casa | impasto 50', riposo 3 h 45', panetti 2 h 45' |

Cosa si vede:

- **A mano la napoletana classica è fissata al 60% d'acqua**: minimo e massimo coincidono. Il metodo d'impasto decide l'idratazione massima.
- **Il lievito non cambia con le ore di frigo né con la temperatura di casa.** Con 14 o 23 ore di frigo, a 20 o a 26 °C, resta 0,10%. Cambiano solo i tempi fuori dal frigo, e “il volume decide il cambio di fase”: +30% prima del frigo, +10% circa prima di stendere. Il frigo per DoughMetry è una pausa, non una parte del calcolo.
- **Impasto più caldo del nostro:** a fine impasto chiede 24–26 °C, contro i nostri 22–23 °C. I numeri tornano con la formula `3 × 25 − casa − farina − 6`, cioè 25 °C voluti e 6 gradi di attrito a mano (noi usiamo 2). La temperatura della farina si inserisce a parte.
- Il peso dei panetti è esatto, senza margine per le perdite: 6 × 250 = 1.500 g. Noi aggiungiamo il 2%.
- Sale al 3% nella napoletana (noi 2,8%) e al 2,5% nella pizza facile.

### Confronto con il lievito di Lievita sulle stesse fasi

`node docs/ricerca/confronto-doughmetry.js`, frigo a 4 °C:

| Caso | Lievita | DoughMetry | DoughMetry / Lievita |
|---|---|---|---|
| Classica 33,5 h, casa 20 °C | 0,15% | 0,10% | 0,65 |
| Classica 24,5 h, casa 20 °C | 0,18% | 0,10% | 0,56 |
| Classica 24,5 h, casa 26 °C | 0,11% | 0,10% | 0,93 |
| Facile 5 h, casa 22 °C | 0,59% | 0,70% | 1,18 |
| Facile 8 h, casa 22 °C | 0,28% | 0,50% | 1,80 |

Per confronto, i piani di Lievita per la stessa pizza (Caputo Pizzeria è la nostra “farina per pizza”):

- 24 ore a 20 °C: 0,27%, con puntata 1,5 h, frigo 18 h e appretto 4 h;
- 24 ore a 26 °C: 0,18%;
- giornata di 8 ore a 22 °C: 0,25%.

Cosa vuol dire:

- **Con il frigo DoughMetry mette circa metà del nostro lievito, ma lascia l'impasto fuori molto più a lungo** (circa 10 ore a 20 °C contro le nostre 6). Alla fine le due strade si somigliano: poco lievito e tanto tempo fuori, oppure più lievito e meno tempo fuori.
- A 26 °C le dosi coincidono, perché la casa calda compensa.
- **In giornata DoughMetry mette di più**, fino a 1,8 volte a 8 ore. Con lo 0,5% a 22 °C per più di 7 ore la nostra curva, tarata su Craig e sulle ricette italiane, prevede un impasto che corre. Può darsi che sia una scelta prudente per i principianti: meglio un impasto che cresce che uno che resta fermo, e i panetti si controllano a vista.
- Un lievito fisso che non tiene conto delle ore di frigo va contro le nostre fonti, che con il frigo più lungo abbassano la dose (`docs/lievito.md`). **Non cambiamo la nostra curva per DoughMetry**: i suoi numeri vengono da un calcolatore, non da ricette provate, e non hanno fonti dichiarate. Restano un riferimento da tenere d'occhio nelle prove in cucina, soprattutto in giornata.

## Cosa fa meglio di noi

1. **Farine vere con un nome.** L'utente sceglie “Caputo Pizzeria” e vede W, proteine, voto per la sua pizza e acqua consigliata. Noi chiediamo una categoria, con alcuni esempi nel sottotitolo. Per chi è alle prime armi, trovare la propria farina è più facile che capire se è “media” o “forte”.
2. **Le proteine della confezione.** Il pacco del supermercato riporta le proteine, quasi mai la W. La pizza facile parte da quel numero.
3. **Idratazione legata al metodo.** A mano propone meno acqua. Noi diamo la stessa idratazione a mano e con l'impastatrice.
4. **Acqua divisa in due e ghiaccio:**
   - l'acqua si divide in due contenitori, una parte all'inizio e il resto poco alla volta;
   - con la casa calda una parte dell'acqua diventa ghiaccio tritato.

   Noi limitiamo l'acqua a 4 °C minimo e poi non diciamo niente: d'estate, con 28–30 °C in casa, l'impasto viene troppo caldo.
5. **Temperatura della farina a parte.** Conta quando la farina sta in un mobile freddo o caldo.
6. **Crescita in percentuale:** +30% prima del frigo, +10% prima di stendere, guardando un contenitore trasparente. Noi abbiamo i controlli, ma parliamo di “raddoppio” e “gonfio”.
7. **Quantità dai kg di farina:** “ho un pacco da 1 kg, quante pizze escono?”. Noi partiamo solo da numero e peso dei panetti.
8. **Cottura in due tempi nel forno di casa** anche sulla pietra: prima la base con il pomodoro, poi la mozzarella. Noi la facciamo solo con la teglia capovolta. Su pietra e acciaio mettiamo tutto insieme e accendiamo il grill alla fine.
9. **Forni per marca e modello** (Ooni Koda, Gozney Dome, Effeuno P134H…), con la base di cottura.
10. **Modulo per segnalazioni dentro l'app** (“Problema” o “Suggerimento”). Servirebbe per il test con 10–20 persone.

## Dove siamo più avanti noi

- **Tutto gratis, senza account e offline.** Da loro contemporanea, romana, teglia, percorso senza frigo e temperatura misurata sono a pagamento.
- **Il forno di casa per la napoletana.** DoughMetry dice “Sconsigliato” e il procedimento è “da definire”. Noi abbiamo pietra, acciaio e teglia capovolta, ed è il forno della maggior parte dei principianti.
- **Pane, burger bun, biga e poolish, tangzhong.** DoughMetry fa solo pizza con impasto diretto.
- **Modalità cucina che si adatta alle risposte:** prova del velo, crescita, prova del dito, frigo come cuscinetto, ritardi. La loro guida ha timer e la prova del velo solo con l'impastatrice, e il ricalcolo dalla temperatura è a pagamento.
- **Lievito che segue frigo e temperatura**, tarato su fonti dichiarate (`docs/lievito.md`).
- **Ricette con versioni, voto, difetti e consigli per la volta dopo.** Il loro registro raccoglie i dati ma non dà consigli (“No prediction rules”).
- **Calendario `.ics`, lista “Prima di partire”, notte evitata, “Quando può essere pronto?”.**
- **Niente dati inviati.** DoughMetry usa Wix, Sentry, statistiche con consenso e link affiliati.

## Cosa proponiamo di prendere

In ordine di utilità per chi è alle prime armi. Le idee e le tecniche si possono usare. I testi e il catalogo farine di DoughMetry **non si copiano**: i dati vanno ripresi dalle schede dei mulini.

1. **Farine per marca (motore invariato).** Un elenco breve, curato da noi, delle farine più comuni nei supermercati italiani e online, circa 40–60. Ogni farina ha la W dalla scheda del mulino, con la fonte in `docs/`, e la categoria che già usiamo (`debole`, `media`, `forte`…). Il motore continua a ragionare sulle caratteristiche. Cambia solo il modo di scegliere: si cerca per nome, oppure si inseriscono le proteine della confezione e otteniamo la categoria.
2. **Ghiaccio quando l'acqua dovrebbe essere sotto i 4 °C.** Oggi limitiamo l'acqua a 4 °C. Proposta: calcolare quanta acqua sostituire con ghiaccio. Per fondersi il ghiaccio assorbe circa 80 cal/g, quindi ne basta poco. Va spiegato in una riga. Copre l'estate e la casa a 26–30 °C.
3. **Meno acqua a mano.** Con l'impasto a mano, solo per gli stili a idratazione alta (contemporanea, canotto), proporre qualche punto in meno o avvisare, come già facciamo per il fornetto. Da decidere con prove in cucina: noi abbiamo pieghe e autolisi, che a mano aiutano molto.
4. **Mozzarella a metà cottura su pietra e acciaio.** Come opzione o come consiglio. Va verificata in cucina: con l'acciaio la cottura dura 5–6 minuti e i due tempi potrebbero non servire.
5. **Crescita in percentuale nei controlli** della modalità cucina, con il contenitore trasparente e il livello segnato (lo diciamo già nei segreti del pane). Va scritto come “circa un terzo in più”, che si vede meglio di +30%.
6. **Quantità dal pacco di farina:** “uso 1 kg di farina” e l'app calcola quanti panetti escono.
7. **Temperatura della farina** facoltativa, nella pagina Casa, per il calcolo dell'acqua.
8. **Pulsante “Segnala un problema”** che apre una mail già compilata. Non serve un server, e aiuta il test con le 10–20 persone.

Cose da **non** prendere:

- il lievito fisso con il frigo;
- l'impasto a 24–26 °C con il frigo (le nostre fonti stanno sui 22–23 °C);
- il sale al 3%: stiamo nella fascia AVPN e non ci sono motivi per cambiare;
- l'impastatrice a spirale per marca e modello, che è da appassionati;
- le funzioni a pagamento come modello.

## Cosa abbiamo preso (3 dicembre 2026)

I punti 1–4, più i forni per modello:

- farine per marca, con dati presi dalle schede dei mulini e non dal catalogo di DoughMetry, e proteine del pacco (`docs/farine.md`);
- forni per marca e modello (`docs/forni.md`);
- ghiaccio quando l'acqua dovrebbe stare sotto i 4 °C;
- segnalazioni via WhatsApp, mail o testo da copiare;
- quantità dalla farina che hai;
- temperatura della farina facoltativa.

Niente foto di confezioni e forni. Restano da decidere con prove in cucina:

- meno acqua impastando a mano;
- mozzarella a metà cottura su pietra e acciaio;
- crescita indicata in percentuale.
