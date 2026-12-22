// Promemoria di Lievita: riceve gli orari dei prossimi passaggi e manda una notifica push all'ora giusta.
// Cloudflare Worker con un Durable Object per dispositivo: ogni oggetto ha una sveglia (alarm) sul prossimo avviso.
// Nessuna libreria: cifratura del messaggio (RFC 8291/8188) e firma VAPID (RFC 8292) con WebCrypto.
// Cosa conserva: indirizzo push del browser, ora e testo degli avvisi ancora da mandare. Finiti gli avvisi, cancella tutto.
// Istruzioni per metterlo online: server/README.md. Test: test/notifiche.test.js

const MIN = 6e4, DAY = 864e5;
export const LIMITS = { items: 60, days: 8, body: 32768, tries: 5, late: 2 * 36e5 };
// si inviano richieste solo ai servizi push dei browser, mai a indirizzi qualsiasi
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];

/* ---------- utilità ---------- */
const te = new TextEncoder();
export function b64u(buf) { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export function unb64u(s) { return Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); }
function concat(...parts) { const L = parts.map(p => new Uint8Array(p)); const out = new Uint8Array(L.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of L) { out.set(p, o); o += p.length; } return out; }
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
const EC = { name: 'ECDH', namedCurve: 'P-256' };

/* ---------- messaggio cifrato (aes128gcm). opt serve solo ai test, per usare i valori dell'esempio della RFC ---------- */
export async function encrypt(text, p256dh, auth, opt = {}) {
  const ua = unb64u(p256dh), secret = unb64u(auth), salt = opt.salt || crypto.getRandomValues(new Uint8Array(16));
  const pair = opt.pair || await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, EC, false, []);
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, pair.privateKey, 256);
  const ikm = await hkdf(secret, shared, concat(te.encode('WebPush: info\0'), ua, as), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(te.encode(text), [2]));
  return concat(salt, [0, 0, 16, 0], [as.length], as, body);
}

/* ---------- firma VAPID ---------- */
export async function vapid(endpoint, env, now = Date.now()) {
  const pub = unb64u(env.VAPID_PUBLIC), enc = o => b64u(te.encode(JSON.stringify(o)));
  const jwk = { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: env.VAPID_PRIVATE };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: env.APP_URL });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head));
  return `vapid t=${head}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
}

/* Formato “declarative web push” (Safari da iOS 18.4): se il service worker non risponde, la notifica si vede lo stesso.
   Gli altri browser lo ricevono come normale JSON nel service worker (sw.js). */
export function payload(it, env) {
  const navigate = new URL(env.APP_URL); navigate.search = it.q || '?cucina=1';
  return JSON.stringify({ web_push: 8030, notification: { title: it.title, body: it.body, lang: 'it', tag: it.id, navigate: navigate.href, silent: false } });
}
export async function sendPush(sub, it, env) {
  const body = await encrypt(payload(it, env), sub.keys.p256dh, sub.keys.auth);
  return fetch(sub.endpoint, { method: 'POST', body, headers: { Authorization: await vapid(sub.endpoint, env), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high' } });
}

/* ---------- controlli su quello che arriva ---------- */
export function cleanPlan(d, now = Date.now()) {
  const s = d && d.sub, k = s && s.keys;
  let host = ''; try { const u = new URL(s.endpoint); if (u.protocol === 'https:' && !u.port) host = u.hostname; } catch (e) { /* indirizzo non valido */ }
  if (!host || !PUSH_HOSTS.some(r => r.test(host)) || String(s.endpoint).length > 2048) return null;
  try { if (unb64u(k.p256dh).length !== 65 || unb64u(k.auth).length !== 16) return null; } catch (e) { return null; }
  const txt = (v, n) => String(v == null ? '' : v).slice(0, n);
  const items = (Array.isArray(d.items) ? d.items : [])
    .filter(i => i && Number.isFinite(i.at) && i.at > now - MIN && i.at < now + LIMITS.days * DAY && i.title)
    .slice(0, LIMITS.items)
    .map(i => ({ id: txt(i.id, 64), at: i.at, title: txt(i.title, 100), body: txt(i.body, 200), q: /^\?[\w=&.-]{0,120}$/.test(i.q || '') ? i.q : '?cucina=1', n: 0 }))
    .sort((a, b) => a.at - b.at);
  return { sub: { endpoint: s.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } }, items };
}

/* ---------- un oggetto per dispositivo ---------- */
export class Reminder {
  constructor(state, env) { this.store = state.storage; this.env = env; }
  async fetch(req) {
    if (req.method === 'DELETE') { await this.clear(); return new Response(null, { status: 204 }); }
    const d = await req.json().catch(() => null), plan = cleanPlan(d);
    if (!plan) return Response.json({ error: 'dati non validi' }, { status: 400 });
    if (d.test) {
      const r = await sendPush(plan.sub, { id: 'prova', title: 'Avvisi attivi', body: 'Ti avviso qui quando tocca al prossimo passaggio.', q: '?cucina=1' }, this.env).catch(() => null);
      if (!r || !r.ok) return Response.json({ error: 'invio non riuscito', status: r ? r.status : 0 }, { status: 502 });
    }
    if (!plan.items.length) { await this.clear(); return Response.json({ items: 0 }); }
    await this.store.put('plan', plan);
    await this.store.setAlarm(plan.items[0].at);
    return Response.json({ items: plan.items.length, next: plan.items[0].at });
  }
  async clear() { await this.store.deleteAlarm(); await this.store.deleteAll(); }
  async alarm() {
    const plan = await this.store.get('plan'); if (!plan) return;
    const now = Date.now(), done = new Set(), retry = new Set(); let gone = false;
    for (const it of plan.items) {
      if (it.at > now + 1000) break;
      if (now - it.at > LIMITS.late) { done.add(it.id + it.at); continue; }          // troppo vecchio: non serve più
      let status = 0; try { status = (await sendPush(plan.sub, it, this.env)).status; } catch (e) { /* rete: si riprova */ }
      if (status === 404 || status === 410) { gone = true; break; }                    // notifiche tolte dal telefono
      const temporary = status === 0 || status === 429 || status >= 500;
      (temporary && it.n + 1 < LIMITS.tries ? retry : done).add(it.id + it.at);
    }
    // mentre si inviava può essere arrivato un piano nuovo: si parte da quello salvato adesso, non dalla copia di prima
    const cur = await this.store.get('plan'); if (!cur) return;
    if (gone && cur.sub.endpoint === plan.sub.endpoint) { await this.clear(); return; }
    cur.items = cur.items.filter(i => !done.has(i.id + i.at)).map(i => retry.has(i.id + i.at) ? { ...i, n: i.n + 1 } : i);
    if (!cur.items.length) { await this.clear(); return; }
    await this.store.put('plan', cur);
    await this.store.setAlarm(retry.size ? Math.max(now + MIN, cur.items[0].at) : cur.items[0].at);
  }
}

/* ---------- ingresso: PUT /piano/<codice> salva, DELETE cancella. Il codice casuale lo sceglie l'app ---------- */
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', ok = origin === new URL(env.APP_URL).origin || (env.DEV === '1' && /^http:\/\/localhost:\d+$/.test(origin));
    const cors = ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'PUT, DELETE', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {};
    if (!ok) return new Response('Origine non ammessa', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const m = /^\/piano\/([a-f0-9]{32})$/.exec(new URL(req.url).pathname);
    if (!m || !['PUT', 'DELETE'].includes(req.method)) return new Response('Non trovato', { status: 404, headers: cors });
    let body; if (req.method === 'PUT') { body = await req.text(); if (body.length > LIMITS.body) return new Response('Troppo grande', { status: 413, headers: cors }); }
    const r = await env.REMINDER.get(env.REMINDER.idFromName(m[1])).fetch('https://do/', { method: req.method, body });
    const h = new Headers(r.headers); for (const k in cors) h.set(k, cors[k]);
    return new Response(r.body, { status: r.status, headers: h });
  }
};
