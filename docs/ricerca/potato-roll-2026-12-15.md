# Potato roll e varianti di liquidi nei burger bun (15 dicembre 2026)

Obiettivo: verificare cosa mancava nella sezione panini (avevamo lo smash bun con il 20% di patate lesse ma non il classico **Potato roll** americano stile Martin's), raccogliere fonti affidabili in rete su potato roll (patate lesse vs fiocchi di patate) e sulle varianti di liquidi (latte 100%, 50/50 latte e acqua, sola acqua, bevande vegetali), e integrare le scelte con le differenze ben spiegate nell'app.

## 1. Ricette di Potato Roll confrontate

| Fonte | Farina | Patate | Liquidi | Uova | Burro / grassi | Zucchero | Sale | Pezzatura e forno |
|---|---|---|---|---|---|---|---|---|
| **Martin's Copycat (patate lesse)** | 100% bread flour | 20–23% patate lesse schiacciate | 34% latte + 8% acqua di patate (42%) | 10% | 11% burro | 10% | 2,2% | ~80 g · 175 °C, 15–18 min |
| **Martin's Copycat (fiocchi)** | 100% bread flour | 17% fiocchi secchi | 44% latte + 12% acqua (56%) | 10% | 11% burro | 10% | 2,2% | ~80 g · 175 °C, 15–18 min |
| **King Arthur Baking** (Hamburger Potato Buns) | 100% AP (360 g) | 12% fiocchi (43 g) o farina di patate | 63% acqua (227 g) + 8% latte in polvere | — | 16% burro (57 g) | 7% (25 g) | 2,2% (8 g) | ~120 g (6 pz) · 190 °C |
| **Brian Lagerstrom** (Squishy Burger Bun) | 100% AP (625 g) | 24% patate cotte al forno schiacciate (150 g) | 32% acqua (200 g) | 8% (1 uovo) | 12% burro (75 g) | 11% (70 g) | 1,9% (12 g) | ~90 g (12 pz) · 190 °C |
| **ChainBaker** (Silky Smooth Potato Buns) | 100% strong ~13% (300 g) | 33% patate lesse (100 g) | 37% acqua di cottura delle patate (110 g) | 6% tuorlo (20 g) | 10% burro (30 g) | 3,3% miele (10 g) | 2% (6 g) | ~80 g · 180 °C |
| **Ricette italiane con patate lesse** (GialloZafferano, BurgerBoss, Fun&Food) | 100% tipo 0 / Manitoba (400 g) | 35–38% patate lesse (140–150 g) | 25–30% acqua patate + 12% latte (38–42%) | 14% (1 uovo) | 12% burro (50 g) | 5–6% (20 g) | 2,2% (9 g) | 90–100 g · 180 °C, 18–20 min |
| **Ricette italiane con fiocchi** (GialloZafferano) | 100% tipo 0 / Manitoba (350 g) | 12–14% fiocchi (40–50 g) | 57–63% acqua o latte (200–220 g) | 15% (1 uovo) | 13% burro (45 g) | 6% (20 g) | 1,7% (6 g) | ~90 g · 180 °C, 15–18 min |

### Punti in comune e scelte per Lievita (`STYLES.potato_roll`)

- **Identità rispetto a `smash`:** lo `smash` (80 g, 20% patate, schiacciato basso a 8 cm, con tangzhong) resta il panino dedicato allo smash burger. Il **Potato roll** (`potato_roll`) è il classico panino americano nuvoloso (95 g, 10–11 cm, 30% patate, 40% liquidi 50/50 latte e acqua di cottura delle patate, 12% uova, 10% burro, 9% zucchero, 2% sale, cottura dolce a 180 °C, tangzhong spento di base perché l'amido della patata svolge già una funzione analoga, ma attivabile in Dettagli).
- **Acqua di cottura delle patate:** quando si usano patate lesse e la ricetta include acqua (`misto` o `acqua`), il passaggio `patate` chiede di tenere da parte l'acqua di cottura (ricca di amido) da usare nell'impasto.
- **Patate lesse vs fiocchi di patate (`POT_FLAKES`):** le patate lesse sono circa 78–80% acqua e 20–22% solidi; i fiocchi secchi di patate (100% patate, senza sale né latte aggiunto) contengono amido già gelatinizzato. Sostituendo il peso delle patate lesse con **35% fiocchi + 65% liquidi extra** (`30% patate lesse → 10,5% fiocchi + 19,5% liquidi`, portando i liquidi del potato roll al 59,5%, coerente con King Arthur 12%/63% e GialloZafferano 12–14%/57–63%), la massa totale e la farina restano invariate e si risparmia il passaggio di bollitura da 1 ora e mezza.
- **Formatura e finitura:** in teglia distanziati (4–5 cm) per burger classici, oppure a 2 cm l'uno dall'altro per ottenere i fianchi morbidi da staccare stile Martin's; pizzico opzionale di curcuma per il colore dorato; spennellata di uovo o solo burro fuso, di solito lisci senza sesamo; burro fuso appena sfornati.

## 2. Varianti di liquidi nei bun (`BUN_LIQS`)

Il latte intero è composto per circa l'**87–88% da acqua** e per il 12–13% da solidi (grassi, caseina, sieroproteine, lattosio). Sostituirlo 1:1 con acqua pura aumenta l'acqua libera effettiva di circa 12–14% rispetto al peso del liquido, rendendo l'impasto più bagnato.

- **Adeguamento automatico del peso:** senza personalizzazione manuale (`over.hyd == null`), `bunLiqHyd` scala il peso del liquido in base alla frazione d'acqua libera (`waterF`: latte `0,88`, bevanda vegetale `0,92`, metà latte e metà acqua `0,94`, acqua `1,00`). Esempio sul bun classico al 60% di latte: `56%` con 50/50, `57%` con bevanda vegetale, `53%` con sola acqua (coerente con le ricette ad acqua già in `riferimenti-bun.json`: CiroPizza 55%, Fulvio Marino 55%, King Arthur 47%).
- **Differenze spiegate durante la scelta:**
  - **Solo latte intero:** mollica vellutata e fine, crosta sottile e scura (il lattosio caramella in fretta), durata più lunga (3–4 giorni); contiene lattosio e rallenta leggermente la lievitazione.
  - **Metà latte e metà acqua (50/50):** compromesso tra volume e morbidezza; l'acqua aiuta la spinta del lievito e la formazione del glutine, il latte mantiene la mollica tenera e la doratura.
  - **Solo acqua (o acqua di cottura delle patate):** senza lattosio nei liquidi, impasto più leggero e arioso, crosta più chiara e consistente; si asciuga prima senza patate o tangzhong. Con `bun_olio` dà un panino 100% vegetale.
  - **Bevanda vegetale (soia o avena, senza zucchero):** senza lattosio e più morbida della sola acqua. La soia ha proteine e lecitina naturale (emulsionante, simile a latte/uova, ottima anche nel tangzhong); l'avena (meglio tipo barista) è naturalmente più dolce e colora prima, ma nel tangzhong addensa molto in fretta.

## 3. Verifica diretta su YouTube (descrizioni e trascrizioni `yt-dlp`)

Scaricate descrizioni e sottotitoli originali in `tmp/ricerca-potato-roll/` (fuori dal repository) di 9 video dedicati a potato roll e water roux / tangzhong / yudane:

| Video | Canale | Lingua | Dati chiave verificati da descrizione/trascrizione |
|---|---|---|---|
| [KAGJ60GOGA0](https://www.youtube.com/watch?v=KAGJ60GOGA0) | Filippo Food Lab | IT | 560 g farina 0/00, 125 g purea di patate (22%), 240 g latte (43%), 1 uovo, 55 g burro (10%), 55 g zucchero (10%), 12 g sale, 10 g lievito fresco; 90 g/panino; 5 min in frigo se molliccio dopo 10 min; 94 °C al cuore; 3–4 giorni in sacchetto. |
| [TO2o5t8ONI8](https://www.youtube.com/watch?v=TO2o5t8ONI8) | Junkfully | IT | 400 g Manitoba + 100 g fecola, 100 g patata dolce lessa, **120 ml latte + 100 ml acqua di cottura delle patate** (quasi 50/50), 50 g burro, 50 g zucchero + 10 g miele, 1 uovo, 10 g sale, 7 g lievito; 100 g/panino; 180 °C 20–25 min. |
| [CPXUcg12Yo8](https://www.youtube.com/watch?v=CPXUcg12Yo8) | Rosariarinaldi_speedychef | IT | 500 g Manitoba, **150 g patate lesse (30%)**, **200 ml latte (40%)**, 1 uovo + 2 tuorli, 60 g burro (12%), 20 g zucchero, 10 g sale, 10 g lievito fresco; 180 °C statico 20 min. |
| [WehQz1Hi7ZM](https://www.youtube.com/watch?v=WehQz1Hi7ZM) | Kitchen & Craft (ricetta Mark Sinclair's Bakery) | EN | Percentuali dichiarate: 100% farina (585 g), **34,2% latte + 8% acqua di cottura delle patate** (42,2%), **22,9% patate Yukon Gold lesse schiacciate**, 10% burro, 9,7% uovo, 8,2% zucchero, 2,4% sale, 0,68% istantaneo; ~90 g/panino; 190 °C (375 °F) 15 min; opzione distanziati o vicini "pull-apart", spennellata opzionale. |
| [xI88gkqSIUo](https://www.youtube.com/watch?v=xI88gkqSIUo) | ChainBaker (Silky Smooth Potato Buns) | EN | 300 g farina forte, 100 g patate gialle lesse (33%), **110 g acqua di cottura delle patate (37%, senza latte)**, 30 g burro, 1 tuorlo, 10 g miele, 6 g sale; 180 °C statico; confronta direttamente patate vs tangzhong/scalding (entrambi danno morbidezza per 2–3 giorni; le patate aggiungono sapore e colore giallo); consiglia di premere il sesamo con la mano così non cade. |
| [kgOPS52e59E](https://www.youtube.com/watch?v=kgOPS52e59E) | Brian Lagerstrom | EN | 625 g farina, 150 g patata cotta schiacciata (24%), **200 g acqua tiepida (32%, senza latte)**, 1 uovo, 75 g burro, 70 g zucchero, 12 g sale, 8 g istantaneo; spennellata **1 uovo + acqua**; burro fuso appena sfornati. |
| [qbCNIfapvxY](https://www.youtube.com/watch?v=qbCNIfapvxY) | COOKTOPIA | EN | Copycat Martin's con patata russet lessa, latte scremato e burro fuso; 12 panini. |
| [RegGCKDQ6xs](https://www.youtube.com/watch?v=RegGCKDQ6xs) | tu_valentina | IT | Spiega la differenza di nome tra **tangzhong**, **water roux** (acqua 1:5) e **milk roux** (latte 1:5); 65 °C, pellicola a contatto, max 1–2 giorni in frigo; utile soprattutto negli impasti più leggeri e poveri di grassi per dare sofficità senza aumentare burro o uova. **Incorporabile (`oEmbed` OK):** aggiunto in `HOW_VID.water_roux` (`117–260 s`) per il water roux ad acqua. |
| [dzHOVeZtjhM](https://www.youtube.com/watch?v=dzHOVeZtjhM) | ChainBaker (Tangzhong & Yudane) | EN | Confronto diretto **tangzhong** (cinese, cotto 1:4–1:5 a 65 °C, 4–10% farina) vs **yudane** (giapponese, acqua bollente 1:1 in ciotola, 10–25% farina): stesso principio di gelatinizzazione, ottimo anche senza burro/uova/latte (vegano); nota sull'**evaporazione in pentolino** (~10 g da pesare e reintegrare se si vuole idratazione esatta) e sul controllo temperatura (freddo d'estate, ambiente d'inverno). |

## Limiti

- `potato_roll`, la conversione ai fiocchi (`0,35 / 0,65`) e i fattori `waterF` delle varianti di liquido sono **calcolati, da provare in cucina**.
