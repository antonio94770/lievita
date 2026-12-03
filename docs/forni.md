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
- **Necchi:** necchishop.com. Per il Pizza Genio le impostazioni per stile vengono dal manuale (`docs/ricerca/manuale-necchi-genio.md`, p. 22).
- **Ariete Gourmet e 927:** dalla pagina dei forni pizza di ariete.net.

Spidocook non fa forni per pizza da casa (piastre e forni professionali): era un errore del primo elenco.

**Elettrici ad alta temperatura.** Effeuno, Ooni Volt e Necchi Pizza Genio arrivano a 450–509 °C: nel calcolo usano il tipo “forno per pizza a gas” (stessi tempi, 60–90 secondi per la napoletana), ma i testi non parlano di fiamma e la lista non chiede la bombola (`hotElectric`). Nella scheda del modello compaiono come “elettrico ad alta temperatura”.

**Impostazioni del produttore** (`set`): il Necchi Pizza Genio le dà per stile (tonda sopra 450 °C e sotto 400 °C, circa 2 minuti; romana 300/300, 6 minuti; teglia 280/300, 7 minuti). Si aggiungono al testo del preriscaldo; il tempo di cottura del piano resta quello del tipo.

## Cosa cambia nel piano

- `k` è il tipo di `OVENS` da cui il modello prende tempi e testi. `modelOf` vale solo se il tipo scelto è ancora quello del modello; `ovenOf` restituisce il tipo con nome e temperatura del modello.
- **Preriscaldo:** resta quello del tipo. I produttori dichiarano quando l'aria arriva in temperatura (Koda 2 20 minuti, Karu 15, Volt 12), ma la pietra ci mette di più.
- **Grandezza della pizza:** il panetto più grande comodo da infornare è 240 g su 31 cm, in proporzione all'area (`ballMaxFor`): 220 g sul Koda 12, 400 g sul Koda 16. Oltre, l'avviso in “Cosa aspettarti”. Il fornetto senza modello avvisa come prima, oltre i 240 g.
- **Teglia:** la teglia deve stare nella pizza massima del modello, con 2 cm di margine.
- **Testi:** il preriscaldo e la cottura nominano il forno (“Accendi il tuo Ooni Koda 12”). Il Volt è elettrico: niente fiamma. Con l'Ariete, che ha sopra e sotto separati, il consiglio è abbassare solo la resistenza superiore; con i G3 Ferrari, un solo termostato.
- **“Prima di partire”:** bombola del gas per i forni a gas, legna o carbonella per Karu, niente per il Volt.
- La scelta si salva in `ovenModel` e compare nelle differenze tra versioni (“Forno: Ooni Koda 12 → Gozney Arc”).

Niente foto dei forni: sono dei produttori e non si copiano.
