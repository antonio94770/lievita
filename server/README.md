# Server dei promemoria

Un Cloudflare Worker che manda le notifiche all'ora dei passaggi. Come funziona e cosa conserva: `docs/notifiche.md`.

Serve un account Cloudflare gratuito. Dalla cartella principale del progetto:

1. `node server/genera-chiavi.mjs` stampa le due chiavi. Va fatto una volta sola: cambiandole, chi ha già attivato le notifiche deve riattivarle.
2. In `server/wrangler.toml` metti la chiave **pubblica** in `VAPID_PUBLIC`.
3. `cd server`, poi `npx wrangler login` e `npx wrangler deploy`. Alla fine compare l'indirizzo, tipo `https://lievita-promemoria.NOME.workers.dev`.
4. `npx wrangler secret put VAPID_PRIVATE` e incolla la chiave **privata**. Non va mai nel repository, che è pubblico.
5. In `index.html`, `const PUSH={url:``,key:``}`: metti l'indirizzo (senza `/` finale) e la chiave pubblica. Poi pubblica l'app.

Il server accetta richieste solo dall'indirizzo in `APP_URL`.
