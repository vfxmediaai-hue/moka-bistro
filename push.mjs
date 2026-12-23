// Web Push sender for Moka Bistro — vendored, zero dependencies.
//
// Implements the two standards a push service (FCM / Mozilla / Apple /
// Windows) requires, with node:crypto only, so the Render deployment keeps
// its "no npm install" build:
//   - VAPID (RFC 8292): ES256 JWT identifying this server to the push
//     service. Keys are generated once and persisted by server.mjs in
//     data/db.json (or taken from VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
//     env vars when set). The private key never leaves the server.
//   - Message encryption (RFC 8291, aes128gcm): ECDH P-256 + HKDF-SHA256
//     + AES-128-GCM, so only the customer's browser can read the payload.
//
// A subscription is what the browser's PushManager hands the page:
//   { endpoint, keys: { p256dh, auth } }  (base64url strings)
import {
  createCipheriv, createECDH, createPrivateKey, generateKeyPairSync,
  hkdfSync, randomBytes, sign as cryptoSign,
} from "node:crypto";

export const b64url = (buf) => Buffer.from(buf).toString("base64url");
export const fromB64url = (s) => Buffer.from(String(s), "base64url");

/* Generate a VAPID key pair. publicKey is the uncompressed P-256 point
   (65 bytes, base64url) the browser needs as applicationServerKey;
   privateKey is the raw scalar d (base64url), stored server-side only. */
export function generateVapidKeys() {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pubJwk = publicKey.export({ format: "jwk" });
  const privJwk = privateKey.export({ format: "jwk" });
  const point = Buffer.concat([
    Buffer.from([0x04]), fromB64url(pubJwk.x), fromB64url(pubJwk.y),
  ]);
  return { publicKey: b64url(point), privateKey: privJwk.d };
}

function vapidPrivateKeyObject(keys) {
  const point = fromB64url(keys.publicKey);
  if (point.length !== 65 || point[0] !== 0x04) throw new Error("invalid VAPID public key");
  return createPrivateKey({
    key: {
      kty: "EC", crv: "P-256",
      x: b64url(point.subarray(1, 33)),
      y: b64url(point.subarray(33, 65)),
      d: keys.privateKey,
    },
    format: "jwk",
  });
}

/* Authorization header for one push endpoint (RFC 8292 §3). */
export function vapidAuthorization(endpoint, keys, subject) {
  const aud = new URL(endpoint).origin;
  const header = b64url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const payload = b64url(JSON.stringify({
    aud,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: subject,
  }));
  const signingInput = `${header}.${payload}`;
  const signature = cryptoSign("sha256", Buffer.from(signingInput), {
    key: vapidPrivateKeyObject(keys),
    dsaEncoding: "ieee-p1363",
  });
  return `vapid t=${signingInput}.${b64url(signature)}, k=${keys.publicKey}`;
}

/* Only real browser push services may be POSTed to (the endpoint comes
   from the client, so an allowlist stops SSRF to internal addresses).
   allowLocal is for the smoke test's mock push server only. */
const PUSH_HOSTS = [
  "fcm.googleapis.com",
  "android.googleapis.com",
];
const PUSH_HOST_SUFFIXES = [
  ".push.services.mozilla.com",
  ".push.apple.com",
  ".notify.windows.com",
];
export function isValidPushEndpoint(endpoint, { allowLocal = false } = {}) {
  let url;
  try { url = new URL(String(endpoint)); } catch { return false; }
  if (allowLocal && url.protocol === "http:"
    && (url.hostname === "127.0.0.1" || url.hostname === "localhost")) return true;
  if (url.protocol !== "https:") return false;
  return PUSH_HOSTS.includes(url.hostname)
    || PUSH_HOST_SUFFIXES.some((s) => url.hostname.endsWith(s));
}

/* Validate + normalize a PushManager subscription from the client.
   Returns null when malformed. */
export function normalizeSubscription(sub, opts = {}) {
  const endpoint = String(sub?.endpoint ?? "");
  const p256dh = String(sub?.keys?.p256dh ?? "");
  const auth = String(sub?.keys?.auth ?? "");
  if (endpoint.length > 2048 || !isValidPushEndpoint(endpoint, opts)) return null;
  const uaPublic = fromB64url(p256dh);
  const authSecret = fromB64url(auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 0x04) return null;
  if (authSecret.length < 16 || authSecret.length > 64) return null;
  return { endpoint, keys: { p256dh, auth } };
}

/* Encrypt one payload for one subscription (RFC 8291 aes128gcm).
   Body layout: salt(16) || record-size uint32BE || keyid-len(1) ||
   ephemeral public key(65) || ciphertext || GCM tag(16). */
export function encryptPushPayload(subscription, payloadText) {
  const uaPublic = fromB64url(subscription.keys.p256dh);
  const authSecret = fromB64url(subscription.keys.auth);

  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey(); // uncompressed point, 65 bytes
  const sharedSecret = ecdh.computeSecret(uaPublic);

  const keyInfo = Buffer.concat([
    Buffer.from("WebPush: info\0", "utf8"), uaPublic, asPublic,
  ]);
  const ikm = Buffer.from(hkdfSync("sha256", sharedSecret, authSecret, keyInfo, 32));

  const salt = randomBytes(16);
  const cek = Buffer.from(hkdfSync(
    "sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0", "utf8"), 16));
  const nonce = Buffer.from(hkdfSync(
    "sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0", "utf8"), 12));

  /* Single record: payload + 0x02 padding delimiter (final record). */
  const plaintext = Buffer.concat([Buffer.from(payloadText, "utf8"), Buffer.from([0x02])]);
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  const header = Buffer.alloc(16 + 4 + 1);
  salt.copy(header, 0);
  header.writeUInt32BE(4096, 16);
  header[20] = asPublic.length;
  return Buffer.concat([header, asPublic, ciphertext, tag]);
}

/* Send one push. Resolves { status, ok, gone } — gone (404/410) means the
   subscription is dead and the caller must delete it. Network errors
   resolve { status: 0 } instead of throwing, so a push failure can never
   break the cashier's status change. */
export async function sendPush(subscription, payload, keys, subject, fetchImpl = fetch) {
  try {
    const body = encryptPushPayload(subscription, JSON.stringify(payload));
    const res = await fetchImpl(subscription.endpoint, {
      method: "POST",
      headers: {
        authorization: vapidAuthorization(subscription.endpoint, keys, subject),
        "content-encoding": "aes128gcm",
        "content-type": "application/octet-stream",
        ttl: "86400",
        urgency: "high",
        topic: `moka-order-${payload.orderId ?? 0}`,
      },
      body,
      signal: AbortSignal.timeout(10000),
    });
    return { status: res.status, ok: res.status >= 200 && res.status < 300, gone: res.status === 404 || res.status === 410 };
  } catch {
    return { status: 0, ok: false, gone: false };
  }
}

/* Arabic lock-screen copy for every cashier status change. */
export function orderPushPayload(order, status) {
  const base = { orderId: order.id, status, url: `/?track=1&order=${order.id}` };
  switch (status) {
    case "preparing":
      return { ...base, title: "موكا بيسترو · طلبك بيتحضّر",
        body: `طلب #${order.id} · ترابيزة ${order.tableNo} — الباريستا شغال عليه دلوقتي` };
    case "ready":
      return { ...base, title: "موكا بيسترو · طلبك جاهز للاستلام!",
        body: `طلب #${order.id} · ترابيزة ${order.tableNo} — اتفضل استلمه من الكاونتر` };
    case "picked":
      return { ...base, title: "موكا بيسترو · بالهنا والشفا",
        body: `تم استلام طلب #${order.id} · ترابيزة ${order.tableNo} — نورتنا!` };
    case "cancelled":
      return { ...base, title: "موكا بيسترو · تم إلغاء الطلب",
        body: `طلب #${order.id} · ترابيزة ${order.tableNo} اتلغى — كلّم الكاشير لو محتاج مساعدة` };
    default:
      return { ...base, title: "إشعارات موكا اتفعّلت",
        body: `هنبعتلك إشعار على شاشة القفل أول ما حالة طلب #${order.id} تتغيّر` };
  }
}
