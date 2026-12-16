# Modalità cucina interattiva

Dal 25 novembre 2026, in alcuni passaggi la modalità cucina chiede com'è l'impasto e adatta tempi e fasi alla risposta. Il piano resta una previsione; le risposte dicono come sta andando davvero.

Le regole qui sotto sono **euristiche ragionate, non tarate in cucina**. Vanno verificate con le prove reali e, più avanti, con i voti degli utenti.

## Dove si fanno i controlli

`planGates(steps, pl)` decide i punti a partire dai passaggi del piano. Un controllo può arrivare **prima** di un passaggio (`before`: la domanda compare quando lo apri) oppure **dopo** (`after`: compare quando premi "Fatto, avanti").

| Controllo | Dove | Domanda |
|---|---|---|
| `pref` | prima dell'impasto finale, con biga o poolish | È maturo? |
| `impasto` | dopo l'impasto | Com'è la maglia glutinica? (prova del velo, temperatura facoltativa) |
| `pieghe` | dopo l'ultima serie di pieghe | Tiene la forma? |
| `rise` | prima del passaggio che chiude la puntata (staglio, formatura o frigo) | Quanto è cresciuto? |
| `frigo` | prima di togliere l'impasto dal frigo | Com'è cresciuto in frigo? |
| `proof` | prima di stendere, spennellare o incidere, sempre; in più prima di accendere il forno. Se il fuoco si accende prima dell'appretto o nel suo primo quarto (almeno 20 minuti) — forno a legna con i bun, oppure con la pizza a 26 °C, quando appretto e accensione durano entrambi 2 ore — a quell'ora l'impasto non dice ancora niente: la prova si fa solo prima di stendere o di spennellare | Prova del dito |

Ogni domanda ha una spiegazione per chi è alle prime armi ("Cos'è la maglia glutinica e perché conta", "Come leggere la prova del dito"…), il pulsante "Salta il controllo" e, dopo la risposta, "Cambia risposta".

Se il controllo è previsto tra più di 15 minuti, la schermata dice l'ora e offre "Controlla adesso". Quando arriva l'ora, o finisce un'attesa, la domanda torna da sola con un suono.

## Come le risposte cambiano gli orari

Gli orari si spostano con le stesse variabili dei ritardi: `os` e `oe`, gli spostamenti di inizio e fine di ogni passaggio. Le funzioni sono nel motore (`tl*`) e si possono testare senza interfaccia.

**Regola generale: l'ora della cena resta ferma quando si può.** Il cuscinetto è il frigo lungo:

- si accorcia fino al 25%, restando sopra le 8 ore (come per i ritardi);
- si allunga fino al 30%.

Le funzioni:

- `tlPush`: un ritardo da un passaggio in poi. Il primo frigo lungo lo assorbe accorciandosi; il resto sposta la cena.
- `tlPull`: un anticipo. Il frigo lo assorbe allungandosi. Senza `toEnd` si anticipa solo quanto il frigo riesce ad assorbire, così la cena non cambia.
- `tlResize`: allunga o accorcia un riposo a temperatura di casa (puntata, appretto).
  1. Se c'è un frigo prima e l'impasto è ancora dentro, si esce prima o dopo dal frigo.
  2. Altrimenti si usa il frigo successivo.
  3. Quello che nessun frigo assorbe diventa uno slittamento della cena (se il riposo si allunga) oppure un tempo da "frenare" (se si accorcia).
- `tlStartNow`: il passaggio comincia adesso invece che più tardi, e il riposo che segue dura di più.

Un anticipo che nessun frigo assorbe non sposta mai la cena da solo. L'app propone di mettere l'impasto in frigo (`slowFridgeH`) e offre il pulsante per anticipare la cena.

Le ore di frigo si calcolano come in `heqOf`: nelle prime ore l'impasto si raffredda piano, quindi fermenta alla temperatura media tra casa e frigo. A 20 °C, per frenare un'ora di lievitazione servono circa 1,5 ore di frigo.

**Vale l'ultima risposta.** Prima della prima risposta a un controllo si salvano gli orari (`base`). Ogni nuova risposta riparte da lì, riagganciando però il passaggio ad adesso se nel frattempo è passata un'attesa (così uno slittamento reale non viene perso). Quando si lascia il passaggio la copia si cancella (`ckSeal`), così i ritardi registrati dopo non vanno persi.

`tlResize` mantiene sempre l'ordine cronologico dei passaggi (il `condimento` e il `preriscaldo` restano dentro l'appretto) e garantisce almeno 1,5 ore di appretto dopo un frigo lungo. Le pieghe (`pieghe1/2/3`), essendo in parallelo dentro la puntata come il `condimento` nell'appretto, non anticipano né ritardano `staglio`/`formatura` e cena finché non vi sconfinano.

Lo stato dei controlli (`ck`) e le note aggiunte ai passaggi successivi (`adj`, il riquadro "Adattato per te") si salvano con il resto in `lievita.cook`.

**Gli orari scritti nei testi seguono gli spostamenti** (dal 27 novembre 2026). Nei testi dei passaggi gli orari sono marcati con `tAt(t)` (`<time data-at>`). In modalità cucina `liveTimes` li ricalcola con `os` e `oe`: dentro un passaggio lo spostamento va da quello dell'inizio a quello della fine, quindi il frigo che fa da cuscinetto sposta la sua fine e non il suo inizio. Il piano e il calendario mostrano gli orari originali.

**L'ora della prima pizza** è la fine della sua cottura (`first` sul passaggio `cottura`, cioè l'ora della cena), non l'infornata.

**Limiti dei prefermenti.** Con biga o poolish il frigo che fa da cuscinetto ha i limiti del percorso (`fmin`, `fmax` sul passaggio): biga in frigo 16–20 ore, biga lunga 20–28, frigo dopo il rimpasto da 8 ore a `prefFridgeMax` (18 o 24).

**Anticipi e ritardi avanzando nei passaggi.** Quando si apre un passaggio manuale prima dell'ora prevista (almeno 5 minuti di anticipo), la schermata avvisa subito ("Stai partendo prima del previsto" / "Sei in anticipo rispetto al piano"), mostra l'effetto esatto sul frigo e sull'ora finale e offre "Parti adesso e adatta il piano" (`startStepNow`). Se invece si preme "Fatto, avanti" prima dell'inizio previsto o mentre è ancora in corso un'attesa, appare una conferma (`confirmEarly`) che spiega come si spostano gli orari prima di applicare `tlPull`. Un passaggio manuale iniziato in orario e concluso prima della durata stimata adatta automaticamente il passaggio successivo (`earlyAt` / `applyEarly`). Per i ritardi al completamento conta l'ora reale di chiusura (`delayAt` con `commit=true`), aggiornando anche la fine delle attese (`applyDelay`). Il `condimento` (parallelo all'appretto) non anticipa né ritarda il resto del piano.

## Ripresa di una preparazione in corso

Il piano si calcola dall'ora attuale, quindi ricalcolato a impasto già fatto può cambiare percorso e dosi (per esempio da 24 ore a in giornata). Dal 27 novembre 2026 `lievita.cook` salva anche le impostazioni (`cfg`, compresa l'ora della cena) e l'ora del calcolo (`t0`). Finché almeno un passaggio è fatto e le impostazioni sono quelle, `compute()` usa `t0` (`planNow`, `activeCook`): dosi, percorso e orari restano quelli dell'impasto. Riaprendo l'app `resumeCook` rimette le impostazioni e riapre la modalità cucina dov'era. Cambiando un'impostazione si prepara un piano nuovo da adesso. La sessione scade 24 ore dopo l'ultimo passaggio previsto. Le ultime scelte (`mem.last`) ricordano ora l'ora della cena, se è ancora nel futuro, e la lievitazione scelta.

## Le decisioni

### Crescita della puntata (`riseVerdict`)

Le risposte diventano una crescita di volume `g`:

| Risposta | g |
|---|---|
| uguale | 0,05 |
| un quarto | 0,25 |
| metà | 0,5 |
| quasi doppio | 0,85 |
| più del doppio | 1,3 |

L'obiettivo segue i testi dei passaggi:

- pizza: 0,3 ("appena gonfio");
- prima di un frigo lungo: 0,25 ("deve solo iniziare a gonfiarsi");
- pane e bun in giornata: 0,9 ("quasi raddoppiato").

Se si controlla in anticipo (“Controlla adesso”) e l'impasto non ha ancora raggiunto l'obiettivo finale, non si passa alla formatura: il controllo imposta un'attesa fino al momento giusto (avvisando se sta correndo o è indietro rispetto alla curva `t^1,5`). Per la pizza in giornata (obiettivo 0,3) anche “cresciuto di metà” (0,5) rientra nella norma.

- **Con un frigo dopo:** un impasto lento va bene, perché il frigo lo recupera. Da “quasi doppio” in su l'impasto è veloce: si va in frigo subito (anticipando, se si è in anticipo) e la seconda lievitazione si accorcia di un fattore 1,25 o 1,5, restando in frigo più a lungo. Con il pane formato la sera per la notte in frigo (`shapedNight`), “più del doppio” avvisa del rischio di sovralievitazione e aggiunge una nota per incidere leggero.
- **Senza frigo, se f = g / obiettivo < 0,6:** si aspetta. L'attesa è il tempo per arrivare all'obiettivo, tra 15 minuti e 1 ora, poi si ricontrolla. Se l'impasto è molto indietro si suggerisce un posto più tiepido; se è fermo, di controllare il lievito. Dopo tre attese si procede comunque.
- **Senza frigo, se f > 1,35 (1,7 per la pizza in giornata):** si va avanti subito. La seconda lievitazione si accorcia di `f^0,4` (tra 1,1 e 1,6). Per tenere l'orario si propone il frigo (o, per pagnotta e semola con `frigobreve`, si anticipa il frigo nel cestino evitando un doppio giro); in alternativa si anticipa la cena.
- **Dopo un'attesa, quando la risposta è “a posto”:** la velocità reale è `(durata prevista / durata reale)^0,4`, tra 0,7 e 1. Allunga la seconda lievitazione. La correzione è smorzata perché parte della lentezza può venire dall'acqua o dalla puntata stessa, e il controllo prima del forno corregge il resto.

**Crescita accelerata.** La crescita si stima proporzionale a `t^1,5`, perché il lievito si moltiplica. Il tempo che manca dalla frazione `p` già fatta è `t·(p^(−1/1,5) − 1)` (`timeToTarget`). Con una stima lineare i tempi d'attesa venivano circa il doppio di quelli tipici.

### Uscita dal frigo (`fridgeVerdict`)

- I testi distinguono massa unica (“l'impasto”: teglia, pane, bun, pizza in blocco) e panetti.
- “Quasi come prima” e “un po' più gonfi” sono normali.
- “Molto gonfi” vale una velocità di 1,35 per la seconda lievitazione; “enormi o afflosciati” vale 1,7.
- La seconda lievitazione si accorcia restando in frigo di più (entro il 30%, lasciando almeno 1,5 ore fuori): l'ora della cena non cambia e il banner “Sei in anticipo” viene nascosto per non contraddire l'indicazione. È sempre presente il pulsante per anticipare invece la cena (consigliato su “enormi o afflosciati” se il frigo è caldo).

### Prova del dito (`proofVerdict`)

A che punto è l'appretto (`p`):

| Risposta | p |
|---|---|
| sodi | 0,3 |
| più gonfi ma sodi | 0,65 |
| pronti | 1 |
| oltre | 1,35 |

Il tempo che manca si calcola con la crescita accelerata (tenendo conto del riscaldamento iniziale quando l'impasto esce freddo dal frigo) e si confronta con quello che il piano concede fino alla stesura o all'infornata. Al preriscaldo ogni fascia copre il relativo intervallo atteso (`fermo` ≤ 0,48, `meta` 0,48–0,85, `pronto` > 0,85), così uno stato in linea con la tabella dà sempre “ok”.

- **Lento (mancano più di 15 minuti oltre il previsto):** si rimanda l'accensione del forno, al massimo di 1,5 ore per volta.
- **Avanti:** un impasto pronto regge ancora circa il 15% del suo tempo di appretto. Oltre quel margine si accende il forno all'ora prevista e intanto si mette l'impasto in frigo (`slowFridgeH`), togliendolo 15 minuti prima di stendere (con la nota visibile sia durante `riscaldamento` sia su `stesura`; per i bun non si propone il frigo se dura meno di 25 minuti). Se l'impasto è stato messo in frigo durante il preriscaldo, la seconda prova del dito prima di stendere viene saltata automaticamente perché sull'impasto freddo ingannerebbe. In alternativa, se si è in anticipo, si accende il forno subito (prima di stendere non si anticipa mai oltre la fine del preriscaldo).
- **Oltre:** se si è in anticipo, si accende il forno subito; in ogni caso il frigo durante il preriscaldo e consigli per maneggiarlo con delicatezza.
- **Dopo tre attese** non si aspetta ancora, ma l'esito resta esplicito: se l'impasto è ancora fermo l'app dice che non sta crescendo, con le cause probabili (lievito non attivo, casa più fredda) e la scelta tra aspettare in un punto tiepido o procedere sapendo che verrà basso; se è solo indietro, procede avvisando che verrà meno gonfio.

### Impasto

- **Maglia glutinica:**
  - con temperatura misurata ≥ 27 °C e impasto che si strappa o appiccica, si ferma subito l'impasto e si raffredda 15–20 minuti in frigo (il calore indebolisce il glutine);
  - con le pieghe previste, con la ciabatta o con farine ad alta crusca/semola (o laminazione in impastatrice), “si strappa” e “appiccicoso” vanno bene senza aggiungere farina (i tentativi si contano per opzione, così “Cambia risposta” non contraddice il consiglio);
  - senza pieghe: riposo di 10 minuti e ancora 2–3 minuti di impasto (15 minuti totali per “appiccicoso” anche con l'impastatrice);
  - “appiccicoso” ripetuto: farina a cucchiai, al massimo il 3% della farina;
  - “duro”: acqua (o liquido) a cucchiai, sempre entro il 3%;
  - dopo due o tre tentativi si procede.
- **Temperatura (facoltativa):** lo scarto dal DDT cambia la puntata di `−min(B, 1,5) · 0,5 · (fT(T)/fT(DDT) − 1)` ore, entro il 40% della puntata (mostrando lo spostamento effettivo misurato dopo `tlResize`). Si suggerisce anche il liquido per la prossima volta (acqua, latte/liquido bun, o acqua del rimpasto `remixT` per i prefermenti): 3 °C in meno per ogni grado di impasto in più.

### Biga e poolish

- “Giovane”: si aspetta 1 ora (biga) o 45 minuti (poolish), al massimo due volte. Per la biga maturata in frigo (`warm`) il testo chiarisce che da fresca resta più compatta.
- “Oltre”: anticipa subito pesata/rimpasto se controllato prima, aggiunge la nota sull'acqua del rimpasto più fredda di 2 °C (o ghiaccio se già presente) sul passaggio `impasto`, e il controllo della puntata dirà se anticipare.

## Test

`node --test test/cucina.test.js` controlla:

- le funzioni della linea del tempo, cioè il frigo come cuscinetto e le pieghe legate all'inizio della puntata;
- le decisioni;
- che ogni piano (pizza, teglia, pane, bun, giornata e 24 ore) abbia i controlli nei punti giusti;
- che ogni risposta di ogni controllo dia un testo senza valori rotti e orari validi;
- i casi principali: puntata lenta e veloce in giornata, frigo troppo caldo, prova del dito, forno a legna, temperatura dell'impasto, biga e poolish, salvataggio.

## Da validare in cucina

- I fattori di velocità (1,25, 1,35, 1,5, 1,7) e l'esponente della crescita (1,5): sono stime.
- Il margine del 15% di un impasto pronto, soprattutto per il pane, che regge meno della pizza.
- Il frigo per frenare durante il preriscaldo, nei panetti piccoli e nel pane in stampo.
- Le risposte vanno lette insieme ai voti delle cotture: una risposta frequente su un percorso (per esempio "molto gonfi" all'uscita dal frigo) indica che la dose di lievito di quel percorso è da rivedere.
