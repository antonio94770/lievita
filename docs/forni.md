# Forni per marca e modello (3 dicembre 2026)

Nella pagina Forno, per la pizza, sopra le schede dei tipi c'è “Marca e modello, se lo sai” (`OVEN_MODELS`). È facoltativo: chi non trova il suo forno sceglie il tipo come prima.

## Da dove vengono i dati

Pagine dei produttori lette il 3 dicembre 2026 (`src`). Molti siti bloccano le letture automatiche: Ooni, Gozney e Barilla sono stati letti con il browser.

| Modello | Tipo in Lievita | Combustibile | Temperatura massima | Pizza fino a |
|---|---|---|---|---|
| Ooni Koda 12 | forno a gas | gas | 500 °C | 30 cm |
| Ooni Koda 2 | forno a gas | gas | 500 °C | 35 cm (pietra da 14") |
| Ooni Koda 16 | forno a gas | gas | 500 °C | 40 cm |
| Ooni Karu 12, Karu 2 | forno a gas | legna, carbonella, gas | 500 °C | 30 cm |
| Ooni Karu 16 | forno a gas | legna, carbonella, gas | 500 °C | 40 cm |
| Ooni Volt 2 | forno a gas (stessi tempi) | elettrico | 450 °C (850 °F) | 30 cm |
| Gozney Roccbox | forno a gas | gas, legna | 500 °C | 30 cm |
| Gozney Tread | forno a gas | gas | 500 °C | 30 cm (camera 31 cm) |
| Gozney Arc | forno a gas | gas | 500 °C | 35 cm (camera 37,7 cm) |
| Gozney Arc XL | forno a gas | gas | 500 °C | 40 cm (camera 42,7 cm) |
| Gozney Dome | forno a gas | gas, legna | 500 °C | 40 cm (camera 60 × 50 cm) |
| G3 Ferrari Delizia | fornetto | elettrico, un termostato | 400 °C | 31 cm |
| G3 Ferrari Pizzeria Snack Napoletana | fornetto | elettrico, un termostato | 400 °C | 31 cm |
| Ariete Da Gennaro | fornetto | elettrico, sopra e sotto separati | 430 °C | 32 cm (pietra 32 × 32) |
| Ariete Pizzeria Gourmet | fornetto | elettrico, sopra e sotto separati | 400 °C | 31 cm |
| Ariete Pizzeria 927 (doppio) | fornetto | elettrico, due pietre | 400 °C | 32 cm |
| Necchi Pizza Genio (NK9022DIGITAL) | elettrico ad alta temperatura | elettrico, sopra e sotto separati | 450 °C | 37 cm (pietra 37 × 37) |
| Necchi Forno per Pizza (NK9022) | fornetto | elettrico, sopra e sotto separati | 400 °C | 34 cm |
| Effeuno P134H 509 PRO, P134HA 509 PRO | elettrico ad alta temperatura | elettrico, cielo e platea separati | 509 °C | 34 cm (camera 35 × 40) |
| Effeuno P234H 509 PRO | elettrico ad alta temperatura | elettrico, due camere | 509 °C | 34 cm, due pizze |
| Effeuno N3 | elettrico ad alta temperatura | elettrico, controllo meccanico | 500 °C | 34 cm |
| Effeuno N4, N5 | elettrico ad alta temperatura | elettrico | 500 °C | 42 cm, 50 cm |

La pagina del Koda 12 non è più online: i dati sono quelli della linea Koda (500 °C, 12").

Fonti dei forni aggiunti:

- **Effeuno:** letto su effeuno.biz, il negozio del produttore; effeuno.it non risponde. Il P134H 509E Extra Power è rimasto fuori perché la sua scheda non dà le misure.
- **Necchi:** necchishop.com. Per il Pizza Genio i programmi per stile vengono dal manuale (`docs/ricerca/manuale-necchi-genio.md`, p. 22), confermati dal sito del forno (`docs/ricerca/necchi-calcolapizza-2026-12-09.md`).
- **Ariete Gourmet e 927:** dalla pagina dei forni pizza di ariete.net.

Spidocook non fa forni per pizza da casa (piastre e forni professionali): era un errore del primo elenco.

**Elettrici ad alta temperatura (`elettrico`, dal 24 dicembre 2026).** I forni elettrici da banco ad alta temperatura con cielo e platea regolabili separatamente (Necchi Pizza Genio, Effeuno, Ooni Volt e simili fino a 450–509 °C) hanno ora un tipo dedicato in `OVENS` (`elettrico`, visibile direttamente tra le schede della pagina Forno, senza dover selezionare un modello specifico):

- **Senza modello specifico:** preriscaldo di 30 minuti, tonda con cielo a 450 °C e platea a 400–430 °C (60–90 s fino a 2 minuti), romana con cielo a 330–350 °C e platea a 300–330 °C (3–4 minuti), teglia con cielo a 280–300 °C e platea a 300–320 °C (non sconsigliata come nel forno a gas; avvisa solo se la teglia supera la pietra). Nessun riferimento a fiamma o bombola; diagnosi post-cottura con resistenza superiore/inferiore separate (`sep: true`).
- **Con modello specifico:** `ooni-volt-2`, `necchi-genio` e gli `effeuno-*` usano `k: 'elettrico'` (`migrateCfg` migra automaticamente le ricette/preparazioni salvate in precedenza con `oven: 'portatile'` + uno di questi modelli). Con `set` (Necchi Pizza Genio) comandano i programmi del produttore.

**Programmi del produttore** (`set`, `[sopra °C, sotto °C, minuti]`): il Necchi Pizza Genio li dà per stile.

| Stile | Sopra | Sotto | Minuti |
|---|---:|---:|---:|
| Tonda (napoletana, contemporanea, canotto) | 450 °C | 400 °C | 2 |
| Romana | 300 °C | 300 °C | 6 |
| Teglia | 280 °C | 300 °C | 7 |

Dal 10 dicembre 2026, con un modello che ha il programma per lo stile (`setOf`, `bakeSet`), la cottura segue quello e non il tipo di forno:

- il preriscaldo dice le due temperature; sul Pizza Genio dice anche di tenere il coperchio nella porta (`lid`) e di infornare quando la temperatura reale (REAL) arriva a quella impostata (SET), di solito in 15–20 minuti (`real`, `heat`);
- la cottura usa i minuti del programma: il timer è di 2, 6 o 7 minuti e ogni pizza occupa 2 minuti in più (3 per la teglia) per girarla e lasciar recuperare la pietra;
- la tonda si gira di mezzo giro a metà cottura, come dice il manuale. La romana si gira solo se un lato colora prima;
- il timer del forno è solo un promemoria: allo scadere il forno resta acceso (`timerOnly`);
- la teglia non è più sconsigliata. Va una teglia che stia sulla pietra con 2 cm di margine (`tray`: 33 × 33 cm, quella del ricettario), con la mozzarella dopo 4 minuti; la teglia troppo grande resta segnalata;
- anche i consigli dopo la cottura usano temperature e minuti del programma (`setCook` in `FAULTS`). Per la pizza pallida a 450 °C, che è già il massimo, consigliano 20–30 secondi in più invece di alzare la resistenza.

Prima i 60–90 secondi e i 330–380 °C del forno a gas contraddicevano il programma (romana “2–3 minuti” e “circa 6 minuti” nello stesso testo). Il preriscaldo resta di 30 minuti, come per il tipo: il Pizza Genio di solito ne vuole 15–20, quindi c'è margine. Un elettrico senza programmi, come gli Effeuno, resta con i tempi del forno a gas.

## Cosa cambia nel piano

- `k` è il tipo di `OVENS` da cui il modello prende tempi e testi. `modelOf` vale solo se il tipo scelto è ancora quello del modello; `ovenOf` restituisce il tipo con nome e temperatura del modello.
- **Preriscaldo:** resta quello del tipo. I produttori dichiarano quando l'aria arriva in temperatura (Koda 2 20 minuti, Karu 15, Volt 12), ma la pietra ci mette di più.
- **Grandezza della pizza:** il panetto più grande comodo da infornare è 240 g su 31 cm, in proporzione all'area (`ballMaxFor`): 220 g sul Koda 12, 400 g sul Koda 16. Oltre, l'avviso in “Cosa aspettarti”. Il fornetto senza modello avvisa come prima, oltre i 240 g.
- **Teglia:** la teglia deve stare nella pizza massima del modello, con 2 cm di margine.
- **Testi:** il preriscaldo e la cottura nominano il forno (“Accendi il tuo Ooni Koda 12”). Il Volt è elettrico: niente fiamma. Con l'Ariete, che ha sopra e sotto separati, il consiglio è abbassare solo la resistenza superiore; con i G3 Ferrari, un solo termostato.
- **“Prima di partire”:** bombola del gas per i forni a gas, legna o carbonella per Karu, niente per il Volt.
- La scelta si salva in `ovenModel` e compare nelle differenze tra versioni (“Forno: Ooni Koda 12 → Gozney Arc”).

Niente foto dei forni: sono dei produttori e non si copiano.
