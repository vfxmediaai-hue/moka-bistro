// Moka Bistro QR Ordering — standalone server (no Muse, no dependencies).
// Node >= 18. Serves the built client from ./public, keeps data in
// ./data/db.json, pushes realtime order events over SSE (/api/events),
// parses Arabic voice orders locally (parser.mjs), and sends Web Push
// lock-screen notifications to the customer on status changes (push.mjs,
// service worker in public/sw.js).
//
// NOTE (owner's choice): there is NO cashier PIN. Anyone who has the link
// can open the cashier view and manage orders/menu/promos. Keep the link
// inside the cafe; do not post it publicly.
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, createReadStream } from "node:fs";
import { join, dirname, extname, normalize as normPath } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { parseVoiceOrder } from "./parser.mjs";
import {
  generateVapidKeys, normalizeSubscription, orderPushPayload, sendPush,
} from "./push.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.DATA_DIR || join(ROOT, "data");
const PUBLIC_DIR = join(ROOT, "public");
const UPLOAD_DIR = join(DATA_DIR, "uploads");
mkdirSync(UPLOAD_DIR, { recursive: true });

/* ---------- seed (exact live menu: 102 items, promos: 9 cards) ---------- */
const IG = "https://www.instagram.com/mokabistroegypt/?hl=en";
const PROMO_SEED = [
  { titleEn: "Grand Opening", titleAr: "الافتتاح الكبير", subtitleAr: "ريل افتتاح موكا بيسترو — بالونات حمرا ودي جي وألعاب نارية", badgeEn: "GRAND OPENING · REEL", mediaType: "video", mediaUrl: "grand-opening-video", category: "الكل", bg: "red", icon: "sparkle" },
  { titleEn: "New Tres Leches", titleAr: "التريس ليشيس الجديد", subtitleAr: "كلاود لاتيه · فرابيه · لاتيه بحليب مكثّف وكراميل", badgeEn: "NEW", mediaType: "asset", mediaUrl: "tres-green-hd", category: "حلويات", bg: "green", icon: "frappe" },
  { titleEn: "New Matcha", titleAr: "الماتشا الجديدة", subtitleAr: "آيس سولتد كراميل · مارشميلو فانيليا · سولتد كراميل", badgeEn: "NEW", mediaType: "asset", mediaUrl: "matcha-design", category: "ماتشا", bg: "green", icon: "matcha" },
  { titleEn: "Belgian Chocolate", titleAr: "شوكولاتة بلجيكي", subtitleAr: "كلاسيك · كوكيز · مارشميلو · سولتد كراميل", badgeEn: "NEW", mediaType: "asset", mediaUrl: "belgian-design", category: "مشروبات أخرى", bg: "red", icon: "choc" },
  { titleEn: "Hello December", titleAr: "أهلاً ديسمبر", subtitleAr: "Your favorite dessert now in a cup — حلوك المفضل بقى في كوباية", badgeEn: "DECEMBER", mediaType: "asset", mediaUrl: "hello-december", category: "حلويات", bg: "red", icon: "cake" },
  { titleEn: "Strawberry Mojito", titleAr: "موهيتو الفراولة", subtitleAr: "منعش ومثلج… ألوانه لوحدها تفتح النفس", badgeEn: "MOJITO", mediaType: "asset", mediaUrl: "strawberry-mojito", category: "موهيتو", bg: "green", icon: "mojito" },
  { titleEn: "What your Moka order says about you", titleAr: "طلبك بيقول عنك إيه؟", subtitleAr: "فطار وسلطات وساندويتشات على مزاجك", badgeEn: "MOKA VIBES", mediaType: "asset", mediaUrl: "order-says", category: "سلطات", bg: "wheat", icon: "salad" },
  { titleEn: "Craving Moka?", titleAr: "نفسك في موكا؟", subtitleAr: "We're just a tap away on Talabat — اطلب وانت في البيت", badgeEn: "TALABAT", mediaType: "asset", mediaUrl: "talabat-design", category: "الكل", bg: "red", icon: "bolt" },
  { titleEn: "Tres Leches", titleAr: "التريس ليشيس وصل!", subtitleAr: "Meet our new Tres Leches drink — جرّبه لاتيه أو فرابيه", badgeEn: "NEW", mediaType: "asset", mediaUrl: "tres-red", category: "حلويات", bg: "red", icon: "cake" },
];

const DB_FILE = join(DATA_DIR, "db.json");
function seedDb() {
  const menuSeed = JSON.parse(readFileSync(join(ROOT, "seed-menu.json"), "utf8"));
  return {
    menu: menuSeed.map((m, i) => ({ id: i + 1, ...m, available: true, sort: i })),
    promos: PROMO_SEED.map((p, i) => ({ id: i + 1, ...p, linkUrl: IG, sort: i, active: true })),
    orders: [],
    pushSubs: [],
    nextMenuId: menuSeed.length + 1,
    nextPromoId: PROMO_SEED.length + 1,
    nextOrderId: 1,
  };
}
let db;
try { db = existsSync(DB_FILE) ? JSON.parse(readFileSync(DB_FILE, "utf8")) : seedDb(); }
catch { db = seedDb(); }
if (!Array.isArray(db.pushSubs)) db.pushSubs = [];
const save = () => writeFileSync(DB_FILE, JSON.stringify(db));
save();

/* ---------- Web Push (lock-screen notifications) ----------
   VAPID keys: env vars win when set; otherwise generated once and kept in
   data/db.json so subscriptions survive restarts. The private key is
   never sent to any client — only the public key (applicationServerKey).
   NOTE: on Render's free plan the disk is ephemeral, so a redeploy can
   reset db.json (new VAPID keys = old subscriptions die; customers just
   tap «فعّل إشعارات الطلب» again on their next order). Setting
   VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY in Render env makes keys stable. */
const VAPID_SUBJECT = process.env.VAPID_SUBJECT
  || "https://www.instagram.com/mokabistroegypt/";
function vapidKeys() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  if (!db.vapid?.publicKey || !db.vapid?.privateKey) {
    db.vapid = generateVapidKeys();
    save();
  }
  return db.vapid;
}
vapidKeys(); // generate + persist on first boot, not on first customer

/* Send the status push to every device subscribed to this order.
   Dead subscriptions (404/410 from the push service) are deleted.
   Never throws: a push failure must not break the cashier's tap. */
async function sendOrderPush(order, status) {
  const subs = db.pushSubs.filter((x) => x.orderId === order.id);
  if (!subs.length) return;
  const payload = orderPushPayload(order, status);
  const results = await Promise.all(subs.map(async (sub) => ({
    sub,
    result: await sendPush(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      payload, vapidKeys(), VAPID_SUBJECT),
  })));
  const gone = new Set(results.filter((r) => r.result.gone).map((r) => r.sub.endpoint));
  if (gone.size) {
    db.pushSubs = db.pushSubs.filter((x) => !(x.orderId === order.id && gone.has(x.endpoint)));
    save();
  }
}

/* ---------- realtime (SSE) ---------- */
const listeners = new Set();
const broadcast = (type) => {
  const msg = `data: ${JSON.stringify({ type, at: Date.now() })}\n\n`;
  for (const res of listeners) { try { res.write(msg); } catch { listeners.delete(res); } }
};
setInterval(() => broadcast("ping"), 25000).unref();

/* ---------- helpers ---------- */
const STATUSES = ["new", "preparing", "ready", "picked", "cancelled"];
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const int = (v, min, max) => Math.min(max, Math.max(min, Math.trunc(Number(v) || 0)));
const publicOrder = (o) => ({
  id: o.id, tableNo: o.tableNo, customerName: o.customerName, note: o.note,
  status: o.status, total: o.total, createdAt: o.createdAt, updatedAt: o.updatedAt,
  items: o.items,
});
const publicPromo = (p) => ({
  id: p.id, titleAr: p.titleAr, titleEn: p.titleEn, subtitleAr: p.subtitleAr,
  badgeEn: p.badgeEn, mediaType: p.mediaType, mediaSrc: p.mediaUrl,
  linkUrl: p.linkUrl, category: p.category, bg: p.bg, icon: p.icon,
  sort: p.sort, active: p.active,
});

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(body);
}
const fail = (res, msg, code = 400) => json(res, code, { error: msg });

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > 40 * 1024 * 1024) { reject(new Error("الملف كبير أوي")); req.destroy(); }
      else chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); }
      catch { reject(new Error("طلب غير صالح")); }
    });
    req.on("error", reject);
  });
}

/* ---------- API ---------- */
async function api(req, res, path) {
  if (path === "/api/events") {
    res.writeHead(200, {
      "content-type": "text/event-stream", "cache-control": "no-cache",
      connection: "keep-alive", "x-accel-buffering": "no",
    });
    res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);
    listeners.add(res);
    req.on("close", () => listeners.delete(res));
    return;
  }
  const a = req.method === "POST" ? await readBody(req) : {};

  switch (path) {
    case "/api/populate-menu": return json(res, 200, { seeded: 0 });
    case "/api/menu":
      return json(res, 200, { items: [...db.menu].sort((x, y) => x.sort - y.sort || x.id - y.id) });

    case "/api/orders": {
      const tableNo = int(a.tableNo, 1, 99);
      const linesIn = Array.isArray(a.items) ? a.items.slice(0, 30) : [];
      if (!linesIn.length) return fail(res, "السلة فاضية");
      const items = [];
      for (const l of linesIn) {
        const m = db.menu.find((x) => x.id === Number(l.menuItemId));
        if (!m) return fail(res, "صنف غير موجود في المنيو");
        if (!m.available) return fail(res, `${m.nameAr} غير متاح دلوقتي`);
        items.push({ nameAr: m.nameAr, price: m.price, qty: int(l.qty, 1, 20), note: str(l.note, 120) });
      }
      const now = new Date().toISOString();
      const order = {
        id: db.nextOrderId++, tableNo,
        customerName: str(a.customerName, 60), note: str(a.note, 200),
        status: "new", total: items.reduce((s, l) => s + l.price * l.qty, 0),
        trackingToken: randomUUID(), createdAt: now, updatedAt: now, items,
      };
      db.orders.push(order); save(); broadcast("order:new");
      return json(res, 200, { order: publicOrder(order), trackingToken: order.trackingToken });
    }

    case "/api/orders/list": {
      const tracking = Array.isArray(a.tracking) ? a.tracking.slice(0, 20) : [];
      let rows;
      if (tracking.length) {
        const tokens = new Map(tracking.map((t) => [Number(t.id), String(t.token)]));
        rows = db.orders.filter((o) => tokens.get(o.id) === o.trackingToken);
      } else {
        rows = [...db.orders].slice(-int(a.limit ?? 80, 1, 200));
      }
      rows = [...rows].sort((x, y) => y.id - x.id);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const todays = db.orders.filter((o) => new Date(o.createdAt) >= today && o.status !== "cancelled");
      return json(res, 200, {
        orders: rows.map(publicOrder),
        stats: {
          todayOrders: todays.length,
          todayRevenue: todays.reduce((s, o) => s + o.total, 0),
          active: db.orders.filter((o) => ["new", "preparing", "ready"].includes(o.status)).length,
        },
      });
    }

    case "/api/orders/status": {
      const o = db.orders.find((x) => x.id === Number(a.id));
      if (!o || !STATUSES.includes(a.status)) return fail(res, "طلب غير موجود");
      o.status = a.status; o.updatedAt = new Date().toISOString();
      save(); broadcast("order:status");
      /* Lock-screen push to the customer's phone (even with the page
         closed) on every cashier move after the order is received. */
      if (["preparing", "ready", "picked", "cancelled"].includes(a.status)) {
        await sendOrderPush(o, a.status);
      }
      return json(res, 200, { ok: true });
    }

    /* Customer enables lock-screen push for their order: the page sends
       the PushManager subscription + the order's tracking token (proof
       the order is theirs). notify=true (the enable tap) also sends one
       confirmation push so the customer sees it land. */
    case "/api/push/public-key":
      return json(res, 200, { publicKey: vapidKeys().publicKey });
    case "/api/push/subscribe": {
      const order = db.orders.find((x) => x.id === Number(a.orderId));
      if (!order || String(a.trackingToken ?? "") !== order.trackingToken) {
        return fail(res, "طلب غير موجود", 403);
      }
      const sub = normalizeSubscription(a.subscription, {
        allowLocal: process.env.MOKA_PUSH_ALLOW_LOCAL === "1",
      });
      if (!sub) return fail(res, "اشتراك الإشعارات غير صالح — حدّث الصفحة وحاول تاني");
      const existing = db.pushSubs.find(
        (x) => x.orderId === order.id && x.endpoint === sub.endpoint);
      if (existing) {
        existing.p256dh = sub.keys.p256dh; existing.auth = sub.keys.auth;
      } else {
        db.pushSubs.push({
          orderId: order.id, endpoint: sub.endpoint,
          p256dh: sub.keys.p256dh, auth: sub.keys.auth,
          createdAt: new Date().toISOString(),
        });
      }
      save();
      let notified = false;
      if (a.notify === true) {
        const result = await sendPush(sub, orderPushPayload(order, "enabled"),
          vapidKeys(), VAPID_SUBJECT);
        notified = result.ok;
        if (result.gone) {
          db.pushSubs = db.pushSubs.filter(
            (x) => !(x.orderId === order.id && x.endpoint === sub.endpoint));
          save();
          return fail(res, "اشتراك الإشعارات انتهى — دوس «فعّل إشعارات الطلب» تاني", 410);
        }
      }
      return json(res, 200, { ok: true, notified });
    }

    case "/api/menu/update": {
      const m = db.menu.find((x) => x.id === Number(a.id));
      if (!m) return fail(res, "صنف غير موجود");
      if (a.nameAr !== undefined && str(a.nameAr, 80)) m.nameAr = str(a.nameAr, 80);
      if (a.nameEn !== undefined) m.nameEn = str(a.nameEn, 80);
      if (a.category !== undefined && str(a.category, 40)) m.category = str(a.category, 40);
      if (a.price !== undefined) m.price = int(a.price, 0, 10000);
      if (a.available !== undefined) m.available = !!a.available;
      save(); broadcast("menu");
      return json(res, 200, { ok: true });
    }
    case "/api/menu/delete":
      db.menu = db.menu.filter((x) => x.id !== Number(a.id));
      save(); broadcast("menu");
      return json(res, 200, { ok: true });
    case "/api/menu/add": {
      const nameAr = str(a.nameAr, 80);
      if (!nameAr) return fail(res, "اكتب اسم الصنف");
      const item = {
        id: db.nextMenuId++, nameAr, nameEn: str(a.nameEn, 80) || nameAr,
        category: str(a.category, 40) || "قهوة ساخنة",
        price: int(a.price, 0, 10000), available: true, featured: false, sort: 9999,
      };
      db.menu.push(item); save(); broadcast("menu");
      return json(res, 200, { id: item.id });
    }

    case "/api/voice/parse": {
      const text = str(a.text, 500);
      if (text.length < 2) return fail(res, "اكتب أو قول طلبك الأول");
      return json(res, 200, parseVoiceOrder(text, db.menu.filter((m) => m.available)));
    }

    case "/api/promos/list": {
      let rows = [...db.promos].sort((x, y) => x.sort - y.sort || x.id - y.id);
      if (!a.includeInactive) rows = rows.filter((p) => p.active);
      return json(res, 200, { promos: rows.map(publicPromo) });
    }
    case "/api/promos/save": {
      const urlOk = (u) => u === "" || /^https?:\/\//i.test(u) || u.startsWith("/uploads/");
      const linkUrl = str(a.linkUrl, 600);
      let mediaUrl = str(a.mediaUrl, 600);
      let mediaType = ["asset", "image", "video", "flat"].includes(a.mediaType) ? a.mediaType : "flat";
      if (!urlOk(linkUrl)) return fail(res, "رابط الإعلان لازم يبدأ بـ https://");
      if (mediaType !== "asset" && !urlOk(mediaUrl)) return fail(res, "رابط الصورة/الفيديو لازم يكون رابط مباشر يبدأ بـ https://");
      if (a.media?.dataBase64) {
        const mime = String(a.media.mimeType || "");
        if (!mime.startsWith("image/") && !mime.startsWith("video/")) return fail(res, "الملف لازم يكون صورة أو فيديو");
        const bytes = Buffer.from(a.media.dataBase64, "base64");
        if (bytes.length > 25 * 1024 * 1024) return fail(res, "الملف كبير أوي — أقصى حجم 25 ميجا، صغّر الفيديو وحاول تاني");
        const ext = mime.includes("mp4") ? ".mp4" : mime.includes("webm") ? ".webm"
          : mime.includes("png") ? ".png" : mime.includes("webp") ? ".webp" : ".jpg";
        const name = `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
        writeFileSync(join(UPLOAD_DIR, name), bytes);
        mediaUrl = `/uploads/${name}`;
        mediaType = mime.startsWith("video/") ? "video" : "image";
      }
      const titleAr = str(a.titleAr, 80);
      if (!titleAr) return fail(res, "اكتب عنوان الإعلان");
      const values = {
        titleAr, titleEn: str(a.titleEn, 80), subtitleAr: str(a.subtitleAr, 160),
        badgeEn: str(a.badgeEn, 24), mediaType, mediaUrl, linkUrl,
        category: str(a.category, 40) || "الكل",
        bg: ["red", "green", "brown", "wheat", "mint"].includes(a.bg) ? a.bg : "red",
        icon: str(a.icon, 24) || "sparkle",
        sort: int(a.sort, 0, 999), active: a.active !== false,
      };
      let id = Number(a.id) || null;
      const existing = id ? db.promos.find((p) => p.id === id) : null;
      if (existing) {
        if (!a.media && mediaUrl === "" && existing.mediaUrl && !/^https?:/i.test(existing.mediaUrl))
          values.mediaUrl = existing.mediaUrl;
        Object.assign(existing, values);
      } else {
        id = db.nextPromoId++;
        db.promos.push({ id, ...values });
      }
      save(); broadcast("promos");
      return json(res, 200, { id });
    }
    case "/api/promos/delete":
      db.promos = db.promos.filter((p) => p.id !== Number(a.id));
      save(); broadcast("promos");
      return json(res, 200, { ok: true });

    default: return fail(res, "غير موجود", 404);
  }
}

/* ---------- static files ---------- */
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".mp4": "video/mp4", ".webm": "video/webm",
  ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};
function serveFile(req, res, file) {
  const st = statSync(file);
  const type = MIME[extname(file).toLowerCase()] || "application/octet-stream";
  const cache = file.includes(`${join("public", "assets")}`) || file.startsWith(UPLOAD_DIR)
    ? "public, max-age=31536000, immutable" : "no-cache";
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (range && (type.startsWith("video") || type.startsWith("audio"))) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Number(range[2]) : st.size - 1;
    res.writeHead(206, {
      "content-type": type, "cache-control": cache, "accept-ranges": "bytes",
      "content-range": `bytes ${start}-${end}/${st.size}`, "content-length": end - start + 1,
    });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  const headers = { "content-type": type, "cache-control": cache, "content-length": st.size };
  /* Service worker at the root: allow it to control the whole origin and
     never let a phone cache a stale worker. */
  if (file.endsWith("sw.js")) headers["service-worker-allowed"] = "/";
  res.writeHead(200, headers);
  createReadStream(file).pipe(res);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const path = decodeURIComponent(url.pathname);
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("referrer-policy", "same-origin");
    if (path === "/healthz") return json(res, 200, { ok: true, menu: db.menu.length, promos: db.promos.length });
    if (path.startsWith("/api/")) return await api(req, res, path);
    if (path.startsWith("/uploads/")) {
      const file = join(UPLOAD_DIR, normPath(path.slice(9)).replace(/^(\.\.[/\\])+/, ""));
      if (file.startsWith(UPLOAD_DIR) && existsSync(file)) return serveFile(req, res, file);
      return fail(res, "غير موجود", 404);
    }
    const rel = normPath(path).replace(/^[/\\]+/, "");
    const file = join(PUBLIC_DIR, rel === "" ? "index.html" : rel);
    if (file.startsWith(PUBLIC_DIR) && existsSync(file) && statSync(file).isFile())
      return serveFile(req, res, file);
    return serveFile(req, res, join(PUBLIC_DIR, "index.html")); // SPA fallback
  } catch (e) {
    if (!res.headersSent) fail(res, e instanceof Error ? e.message : "حصلت مشكلة، حاول تاني", 500);
    else res.end();
  }
});
server.listen(PORT, HOST, () =>
  console.log(`Moka Bistro ready on http://${HOST}:${PORT} (menu ${db.menu.length}, promos ${db.promos.length})`));
