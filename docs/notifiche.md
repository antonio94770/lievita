# Notifiche su iPhone e Android

22 dicembre 2026. Obiettivo: l'avviso arriva anche con il browser chiuso e, toccandolo, si riprende dal passaggio giusto.

## Cosa si può fare dal web

| Strada | App chiusa | iPhone | Android | Serve |
| --- | --- | --- | --- | --- |
| Calendario `.ics` / Google Calendar | sì | sì | sì | niente, funziona già |
| Notifica programmata dal sito (Notification Triggers) | – | no | no | sviluppo terminato da Chrome, mai pubblicata |
| Timer nella pagina | no | no | no | il telefono ferma le pagine in secondo piano |
| **Web Push** | sì | da iOS 16.4, solo con l'app nella schermata Home | sì, anche solo in Chrome | un server che le mandi all'ora giusta |
| App nativa (Capacitor o Flutter) con notifiche locali | sì | sì | sì | pubblicazione negli store |

Scelta: calendario per tutti, Web Push quando il server è online. L'app nativa resta il passo previsto dopo la validazione, e lì il server per gli avvisi non servirebbe più.

## Limiti da sapere

- **iPhone:** l'app nella schermata Home e Safari non condividono i dati. L'app installata parte vuota, e il link di un evento del calendario si apre in Safari, che non vede la preparazione dell'app installata. L'app lo spiega.
- **Calendario:** gli eventi non si spostano quando cambia il piano; bisogna riscaricare il file. Gli UID sono stabili, ma non tutti i calendari aggiornano gli eventi già importati.
- **Android:** con un risparmio energetico aggressivo, o con Chrome arrestato a forza, le notifiche possono tardare o non arrivare.
- **Senza rete** il server resta agli ultimi orari ricevuti; l'app li rimanda quando torna la rete.

## Come funziona

1. “Attiva le notifiche” chiede il permesso, iscrive il browser e fissa il piano (`commitRun`).
2. L'app manda la lista dei prossimi avvisi (`alertList`) con `PUT /piano/<codice casuale>`; il server risponde solo se la notifica di prova parte.
3. Il server mette una sveglia sul primo avviso, lo manda, passa al successivo. Se la rete manca riprova fino a 5 volte, un minuto dopo l'altra; oltre 2 ore di ritardo l'avviso si salta.
4. Ritardi, risposte ai controlli e timer cambiano la lista, e l'app la rimanda.
5. “Ho finito”, “Interrompi” o la fine degli avvisi cancellano tutto dal server.

Il messaggio è cifrato per il browser (RFC 8291) e nel formato “declarative web push”: su Safari da iOS 18.4 si vede anche se il service worker non risponde.

**Dati:** il server riceve l'indirizzo push del browser, l'ora e il testo dei prossimi avvisi (per esempio “Pizza: Panetti”). Non riceve note, ricette o dosi.

**Costi:** il piano gratuito di Cloudflare comprende i Durable Objects con SQLite, 100.000 richieste e 100.000 righe scritte al giorno. Una preparazione ne usa qualche decina.

Per attivarlo: `server/README.md`.

## Cosa resta da provare

Test automatici: cifratura confrontata con l'esempio della RFC 8291, firma, sveglie, nuovi tentativi, service worker con finte finestre. Mancano le prove vere: Android con Chrome chiuso, iPhone dalla schermata Home, telefono bloccato per una notte.

## Fonti

- WebKit: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ e https://webkit.org/blog/16535/meet-declarative-web-push/
- Chrome, Notification Triggers: https://developer.chrome.com/docs/web-platform/notification-triggers
- Cloudflare: https://developers.cloudflare.com/durable-objects/platform/pricing/ e https://developers.cloudflare.com/durable-objects/api/alarms/
