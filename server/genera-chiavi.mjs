// Crea la coppia di chiavi VAPID per le notifiche. Si esegue una volta sola:  node server/genera-chiavi.mjs
// La pubblica va in wrangler.toml e in PUSH.key (index.html); la privata solo in "wrangler secret put VAPID_PRIVATE".
const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
console.log('Pubblica:', Buffer.from(await crypto.subtle.exportKey('raw', k.publicKey)).toString('base64url'));
console.log('Privata: ', (await crypto.subtle.exportKey('jwk', k.privateKey)).d);
