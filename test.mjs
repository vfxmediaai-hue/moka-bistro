// Smoke tests for the standalone deployment: boots server.mjs on a scratch
// port with a throwaway DATA_DIR, then exercises the exact routes the
// built client calls (client/src/api.ts) plus the served bundle itself.
//   node test.mjs
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createECDH, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseVoiceOrder } from "./parser.mjs";

const PORT = 3217;
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = mkdtempSync(join(tmpdir(), "moka-test-"));
const server = spawn("node", ["server.mjs"], {
  env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", DATA_DIR: dataDir,
    MOKA_PUSH_ALLOW_LOCAL: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => { serverLog += d; });
server.stderr.on("data", (d) => { serverLog += d; });

let passed = 0;
function check(name, cond, extra = "") {
  if (!cond) throw new Error(`FAIL: ${name} ${extra}`);
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}
async function call(path, body) {
  const res = await fetch(BASE + path, body === undefined
    ? {}
    : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

try {
  for (let i = 0; i < 50; i += 1) {
    try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* booting */ }
    await new Promise((r) => setTimeout(r, 100));
  }

  const health = await call("/healthz");
  check("healthz menu=102 promos=9", health.data?.menu === 102 && health.data?.promos === 9, JSON.stringify(health.data));

  const menu = await call("/api/menu");
  check("GET /api/menu returns 102 items", menu.data?.items?.length === 102);
  const cappuccino = menu.data.items.find((i) => i.nameAr === "كابتشينو");
  check("menu item shape (price/available/featured)", cappuccino?.price === 110 && cappuccino.available === true && cappuccino.featured === true);

  const promos = await call("/api/promos/list", {});
  check("POST /api/promos/list returns 9 promos", promos.data?.promos?.length === 9);
  check("first promo is Grand Opening video", promos.data.promos[0].mediaType === "video" && promos.data.promos[0].mediaSrc === "grand-opening-video");
  const promosAdmin = await call("/api/promos/list", { includeInactive: true });
  check("promos includeInactive works for cashier admin", promosAdmin.data?.promos?.length === 9);

  const voice = await call("/api/voice/parse", { text: "عايز اتنين كابتشينو سكر قليل وواحد موهيتو فراولة" });
  check("voice parse matches items+qty+note", voice.data?.items?.length === 2
    && voice.data.items[0].qty === 2 && voice.data.items[0].note.includes("سكر قليل"),
    JSON.stringify(voice.data));

  /* ---- smart voice parser: 93 Egyptian utterances ----
     aliases/fuzzy/quantities/notes/splits/corrections/clarifications
     across every section (coffee, matcha, frappe, mojito, smoothie,
     bakery, desserts, sandwiches, salads, cookies, tea, soft drinks) */
  const voiceMenu = menu.data.items;
  const voiceCase = function(text, exp, opt = {}) {
  const r = parseVoiceOrder(text, voiceMenu);
  let ok = r.items.length === exp.length && exp.every((e, idx) => {
    const a = r.items[idx];
    return a && a.nameAr === e[0] && a.qty === e[1] && (!e[2] || a.note.includes(e[2]));
  });
  if (opt.clar !== undefined) ok = ok && r.clarifications.length === opt.clar;
  if (opt.clarHas) ok = ok && r.clarifications.some((c) => c.options.some((o) => o.nameAr === opt.clarHas));
  if (opt.unmatchedHas) ok = ok && r.unmatched.includes(opt.unmatchedHas);
  if (opt.suggHas) ok = ok && r.suggestions.some((x) => x.nameAr === opt.suggHas);
  return { ok, r };
}

  const T = (text, exp, opt) => {
    const { ok, r } = voiceCase(text, exp, opt);
    check(`voice: ${text}`, ok, JSON.stringify(r));
  };
  T("عايز اتنين كابتشينو سكر قليل وواحد موهيتو فراولة",[["كابتشينو",2,"سكر قليل"],["موهيتو الفراولة",1]]);
  T("اتنين لاتيه مثلج من غير ثلج وكيك ماتيلدا",[["لاتيه مثلج",2,"من غير ثلج"],["كيك ماتيلدا",1]]);
  T("كابتشينو",[["كابتشينو",1]]);
  T("عايز كابوتشينو",[["كابتشينو",1]]); // alias
  T("عايز كابتشينوا سكر زياده",[["كابتشينو",1,"سكر زيادة"]]);
  T("هات لاتي ساقع",[["لاتيه مثلج",1]]); // fuzzy? لاتي alias + temp
  T("عايز ايس لاتيه",[["لاتيه مثلج",1]]);
  T("لاتيه سخن",[["لاتيه",1]]);
  T("ايس لاتيه سخن",[["لاتيه",1]]);
  T("موكا ساقعه",[["موكا مثلجة",1]]);
  T("هوت شوكلت",[["هوت شوكلت",1]]);
  T("شوكولاته سخنه",[["هوت شوكلت",1]]);
  T("كاكاو",[["هوت شوكلت",1]]);
  T("اتنين كابتشينو واحد بسكر قليل وواحد من غير سكر",[["كابتشينو",1,"سكر قليل"],["كابتشينو",1,"من غير سكر"]]);
  T("تلاته لاتيه واحد ساده وواحد مظبوط وواحد عالريحه",[["لاتيه",1,"من غير سكر"],["لاتيه",1,"مظبوط"],["لاتيه",1,"على الريحة"]]);
  T("لا مش لاتيه، كابتشينو",[["كابتشينو",1]]);
  T("عايز لاتيه لا مش لاتيه كابتشينو",[["كابتشينو",1]]);
  T("بدل الكيك هات تشيز كيك لوتس",[["تشيز كيك اللوتس",1]]);
  T("عايز موهيتو وكابتشينو شيل الموهيتو",[["كابتشينو",1]]);
  T("كابتشينو وواحد زيه",[["كابتشينو",2]]);
  T("لاتيه وواحد زيه بس ساقع",[["لاتيه",1],["لاتيه مثلج",1]]);
  T("لاتيه وواحد زيه من غير سكر",[["لاتيه",1],["لاتيه",1,"من غير سكر"]]);
  T("نص دسته كوكيز لوتس",[["كوكيز اللوتس",6]]);
  T("دسته دونات لوتس",[["دونات اللوتس",12]]);
  T("زوج كابتشينو",[["كابتشينو",2]]);
  T("كابتشينو اتنين",[["كابتشينو",2]]);
  T("كابتشينو ولاتيه كل واحد اتنين",[["كابتشينو",2],["لاتيه",2]]);
  T("لاتيه وموهيتو اتنين من ده وواحد من ده",[["لاتيه",2],["كلاسيك موهيتو",1]]);
  T("سكر قليل كابتشينو",[["كابتشينو",1,"سكر قليل"]]);
  T("من غير ثلج ايس لاتيه",[["لاتيه مثلج",1,"من غير ثلج"]]);
  T("كابتشينو دبل شوت لبن شوفان",[["كابتشينو",1,"دبل شوت"]]);
  T("لاتيه كبير سكر مانو",[["لاتيه",1,"حجم كبير"]]);
  T("امريكانو تقيل ساده",[["أمريكانو",1,"تقيل"]]);
  T("قهوه فرنساوي مظبوط",[["قهوة فرنسي",1,"مظبوط"]]);
  T("عايز قهوه",[],{clar:1,clarHas:"كابتشينو"});
  T("عايز اسبريسو",[],{clar:1});
  T("عايز ايس كوفي",[],{clar:1,clarHas:"لاتيه مثلج"});
  T("عصير",[],{clar:1,clarHas:"عصير مانجو"});
  T("حاجه حلوه",[],{clar:1});
  T("عايز كيك",[],{clar:1,clarHas:"كيك ماتيلدا"});
  T("ساندويتش",[],{clar:1});
  T("سلطه",[],{clar:1,clarHas:"سلطة سيزر بالدجاج"});
  T("كوكيز",[],{clar:1,clarHas:"كوكيز اللوتس"});
  T("معجنات",[],{clar:1});
  T("مشروب غازي",[],{clar:1,clarHas:"ريد بول كلاسيك"});
  T("اتنين ساندويتش فراخ واحد سبايسي من غير بصل وواحد زياده جبنه متسخن",[],{clar:1});
  T("سلطه سيزر من غير دريسنج وصوص على جنب",[["سلطة سيزر بالدجاج",1,"من غير دريسنج"]]);
  T("تلاته كرواسون واحد بالشوكولاته واتنين ساده",[],{unmatchedHas:"كرواسون",suggHas:"دونات اللوتس"});
  T("ساندويتش تونه من غير بصل وطماطم زياده جبنه متسخن",[["ساندويتش تونة",1,"من غير بصل"]]);
  T("كلوب ساندويتش يتقطع نصين من غير مايونيز",[["كلوب تشيف ساندويتش",1,"يتقطع نصين"]]);
  T("باجيت فراخ محمص من غير خس",[["باجيت دجاج مدخن",1,"محمّص"]]);
  T("كيساديا فراخ سبايسي",[["راب كيساديا دجاج",1,"سبايسي"]]);
  T("سلطه تونه ليمون وزيت زيتون ملح قليل",[["سلطة تونة",1,"ليمون"]]);
  T("تشيزكيك لوتس",[["تشيز كيك اللوتس",1]]);
  T("تشيز كيك توت",[["تشيز كيك التوت الأزرق",1]]);
  T("تريسليشيس",[["تريس ليشيس",1]]);
  T("ميلفيه",[["ميلفه بالسكر",1]]);
  T("ريد فيلفت وواحد تيراميسو",[["ريد فيلفت",1],["تيراميسو",1]]);
  T("ماتشا ايس",[["ماتشا مثلجة",1]]);
  T("ماتشا فراوله",[["ماتشا كلاود فراولة",1]]);
  T("فرابتشينو",[["قهوة فرابيه",1]]); T("فرابيه",[],{clar:1});
  T("كراميل فرابيه كريمه زياده",[["كراميل فرابيه",1,"كريمة زيادة"]]);
  T("موهيتو خوخ تلج قليل",[["موهيتو الخوخ",1,"ثلج قليل"]]);
  T("سموذي فراوله",[["سموثي الفراولة",1]]);
  T("عصير برتقان",[["عصير برتقال",1]]);
  T("شاي اخضر",[["شاي أخضر بالنعناع",1]]);
  T("شاي ايرل جراي",[["شاي إيرل جراي",1]]);
  T("ريد بول",[["ريد بول كلاسيك",1]]);
  T("ريد بول دايت",[["ريد بول خالي من السكر",1]]);
  T("ازازه ميه وشيبس",[["مياه معدنية",1],["شيبس ملح البحر",1]]);
  T("two cappuccino no sugar and one iced latte",[["كابتشينو",2,"من غير سكر"],["لاتيه مثلج",1]]);
  T("one club sandwich toasted no onion extra cheese",[["كلوب تشيف ساندويتش",1,"محمّص"]]);
  T("عايز كابتشينوو",[["كابتشينو",1]]); // fuzzy extra letter
  T("عايز كبتشينو",[["كابتشينو",1]]); // missing ا fuzzy
  T("عايز موهيتو فروله",[["موهيتو الفراولة",1]]); // misspell
  T("عايز تشيز كيك لوتث",[["تشيز كيك اللوتس",1]]);
  T("عايز لاتيهه مثلج",[["لاتيه مثلج",1]]);
  T("عايز ساندوتش تونه",[["ساندويتش تونة",1]]); // fuzzy ساندوتش
  T("عايز برجر",[],{unmatchedHas:"برجر",suggHas:"كلوب تشيف ساندويتش"});
  T("عايز بيبسي",[],{suggHas:"ريد بول كلاسيك"});
  T("خمسه كوكيز شوفان",[["كوكيز الشوفان",5]]);
  T("كوكيز كيت كات اتنين",[["كوكيز كيت كات",2]]);
  T("دونات شوكولاته سخنهولي",[["دونات الشوكولاتة بوسطن",1,"متسخّن"]]);
  T("فلات وايت خفيف",[["فلات وايت",1,"خفيف"]]);
  T("سبانش لاتيه ساقع",[["آيس سبانش لاتيه",1]]);
  T("سولتد كراميل لاتيه",[["لاتيه الكراميل المملح",1]]);
  T("بستاشيو لاتيه ايس",[["لاتيه الفستق المثلج",1]]);
  T("وايت موكا فرابيه",[["وايت موكا فرابيه",1]]);
  T("عايز حاجه ساقعه",[],{clar:1});
  T("اتنين عصير مانجو وواحد عصير فراوله",[["عصير مانجو",2],["عصير فراولة",1]]);
  T("بلاش سكر كابتشينو",[["كابتشينو",1,"من غير سكر"]]);
  T("كابتشينو بلاش كريمه",[["كابتشينو",1,"من غير كريمة"]]);
  T("لاتيه شيل الثلج",[["لاتيه",1]]); // شيل الثلج -> من غير ثلج? الثلج canon ثلج noun

  const placed = await call("/api/orders", {
    tableNo: 5, customerName: "اختبار", note: "",
    items: [{ menuItemId: cappuccino.id, qty: 2, note: "سكر قليل" }],
  });
  check("place order total computed server-side", placed.data?.order?.total === 220 && placed.data.order.status === "new");
  const { order, trackingToken } = placed.data;

  const tracked = await call("/api/orders/list", { tracking: [{ id: order.id, token: trackingToken }], limit: 1 });
  check("customer tracking by token", tracked.data?.orders?.[0]?.id === order.id);
  const wrongToken = await call("/api/orders/list", { tracking: [{ id: order.id, token: "wrong" }], limit: 1 });
  check("wrong tracking token sees nothing", wrongToken.data?.orders?.length === 0);


  /* ---- Web Push: mock push service + real RFC 8291 decryption ---- */
  const pushRequests = [];
  const mockPush = createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      pushRequests.push({ url: req.url, headers: req.headers, body: Buffer.concat(chunks) });
      res.writeHead(req.url === "/gone" ? 410 : 201).end();
    });
  });
  await new Promise((r) => mockPush.listen(0, "127.0.0.1", r));
  const mockPort = mockPush.address().port;
  const ua = createECDH("prime256v1"); ua.generateKeys();
  const uaPublic = ua.getPublicKey();
  const authSecret = randomBytes(16);
  const subscription = {
    endpoint: `http://127.0.0.1:${mockPort}/push`,
    keys: { p256dh: uaPublic.toString("base64url"), auth: authSecret.toString("base64url") },
  };
  const decryptPush = (body) => {
    const salt = body.subarray(0, 16);
    const idlen = body[20];
    const asPublic = body.subarray(21, 21 + idlen);
    const ct = body.subarray(21 + idlen);
    const shared = ua.computeSecret(asPublic);
    const ikm = Buffer.from(hkdfSync("sha256", shared, authSecret,
      Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]), 32));
    const cek = Buffer.from(hkdfSync("sha256", ikm, salt,
      Buffer.from("Content-Encoding: aes128gcm\0"), 16));
    const nonce = Buffer.from(hkdfSync("sha256", ikm, salt,
      Buffer.from("Content-Encoding: nonce\0"), 12));
    const decipher = createDecipheriv("aes-128-gcm", cek, nonce);
    decipher.setAuthTag(ct.subarray(ct.length - 16));
    const pt = Buffer.concat([decipher.update(ct.subarray(0, ct.length - 16)), decipher.final()]);
    return JSON.parse(pt.subarray(0, pt.length - 1).toString("utf8"));
  };

  const pubKey = await call("/api/push/public-key");
  check("push public key is a 65-byte P-256 point",
    Buffer.from(pubKey.data?.publicKey ?? "", "base64url").length === 65);
  const pubKey2 = await call("/api/push/public-key");
  check("push public key stable across calls", pubKey2.data?.publicKey === pubKey.data?.publicKey);

  const badToken = await call("/api/push/subscribe",
    { orderId: order.id, trackingToken: "wrong", notify: false, subscription });
  check("push subscribe rejects wrong tracking token", badToken.status === 403);
  const badEndpoint = await call("/api/push/subscribe", {
    orderId: order.id, trackingToken, notify: false,
    subscription: { endpoint: "https://evil.example.com/push", keys: subscription.keys },
  });
  check("push subscribe rejects non-push-service endpoint", badEndpoint.status === 400);
  const badKeys = await call("/api/push/subscribe", {
    orderId: order.id, trackingToken, notify: false,
    subscription: { endpoint: subscription.endpoint, keys: { p256dh: "AAAA", auth: "AAAA" } },
  });
  check("push subscribe rejects malformed keys", badKeys.status === 400);

  const subscribed = await call("/api/push/subscribe",
    { orderId: order.id, trackingToken, notify: true, subscription });
  check("push subscribe + confirmation push sent",
    subscribed.data?.ok === true && subscribed.data?.notified === true
    && pushRequests.length === 1, JSON.stringify(subscribed.data));
  const enabledPush = decryptPush(pushRequests[0].body);
  check("confirmation push decrypts to Arabic enabled copy",
    enabledPush.title.includes("إشعارات موكا شغالة")
    && enabledPush.body.includes("كده هيوصلك تنبيه على شاشة موبايلك لما طلبك يجهز")
    && enabledPush.orderId === order.id
    && enabledPush.url.includes("track=1"), JSON.stringify(enabledPush));
  check("push request carries VAPID auth + aes128gcm",
    /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=/.test(pushRequests[0].headers.authorization ?? "")
    && pushRequests[0].headers["content-encoding"] === "aes128gcm"
    && pushRequests[0].headers.urgency === "high");

  const board = await call("/api/orders/list", { limit: 80 });
  check("cashier board + stats", board.data?.orders?.length === 1 && board.data.stats.todayOrders === 1 && board.data.stats.todayRevenue === 220);

  for (const status of ["preparing", "ready", "picked"]) {
    const moved = await call("/api/orders/status", { id: order.id, status });
    const after = await call("/api/orders/list", { tracking: [{ id: order.id, token: trackingToken }], limit: 1 });
    check(`status -> ${status} reaches customer`, moved.data?.ok === true && after.data.orders[0].status === status);
  }

  /* preparing/ready/picked above each sent one lock-screen push */
  check("status changes sent 3 pushes", pushRequests.length === 4,
    `got ${pushRequests.length}`);
  const statusPushes = pushRequests.slice(1).map((r) => decryptPush(r.body));
  check("push payloads carry Arabic status + order/table",
    statusPushes[0].title.includes("بيتحضّر")
    && statusPushes[1].title.includes("جاهز للاستلام")
    && statusPushes[2].title.includes("بالهنا والشفا")
    && statusPushes.every((x) => x.body.includes(`#${order.id}`) && x.body.includes("ترابيزة 5")),
    JSON.stringify(statusPushes));

  /* 410 from the push service deletes the dead subscription */
  const goneSub = { ...subscription, endpoint: `http://127.0.0.1:${mockPort}/gone` };
  await call("/api/push/subscribe",
    { orderId: order.id, trackingToken, notify: false, subscription: goneSub });
  await call("/api/orders/status", { id: order.id, status: "cancelled" });
  const afterCancel = pushRequests.length;
  check("cancelled push sent to both subs (one 410)",
    decryptPush(pushRequests[afterCancel - 1].body).title.includes("إلغاء")
    || decryptPush(pushRequests[afterCancel - 2].body).title.includes("إلغاء"));
  await call("/api/orders/status", { id: order.id, status: "ready" });
  check("410 subscription cleaned up (only live sub gets next push)",
    pushRequests.length === afterCancel + 1
    && pushRequests[pushRequests.length - 1].url === "/push");
  mockPush.close();

  const upd = await call("/api/menu/update", { id: cappuccino.id, price: 115 });
  const menu2 = await call("/api/menu");
  check("menu price edit", upd.data?.ok === true && menu2.data.items.find((i) => i.id === cappuccino.id).price === 115);
  const added = await call("/api/menu/add", { nameAr: "صنف اختبار", nameEn: "", category: "قهوة ساخنة", price: 50 });
  check("menu add", typeof added.data?.id === "number");
  const delItem = await call("/api/menu/delete", { id: added.data.id });
  check("menu delete", delItem.data?.ok === true);

  const savedPromo = await call("/api/promos/save", {
    titleAr: "إعلان اختبار", titleEn: "Test", subtitleAr: "", badgeEn: "NEW",
    mediaType: "flat", mediaUrl: "", linkUrl: "https://www.instagram.com/mokabistroegypt/?hl=en",
    category: "الكل", bg: "red", icon: "sparkle", sort: 99, active: true, media: null,
  });
  check("promo save", typeof savedPromo.data?.id === "number");
  const delPromo = await call("/api/promos/delete", { id: savedPromo.data.id });
  check("promo delete", delPromo.data?.ok === true);

  /* SSE: the realtime link the client opens in main.tsx */
  const sse = await fetch(`${BASE}/api/events`);
  const reader = sse.body.getReader();
  const first = new TextDecoder().decode((await reader.read()).value);
  check("SSE /api/events connects", sse.headers.get("content-type")?.includes("text/event-stream") && first.includes("connected"));
  await reader.cancel();

  /* Served page + bundle: root div, cache-bust, standalone routes only */
  const html = await (await fetch(`${BASE}/`)).text();
  check("index.html root div", html.includes("data-generated-space-root"));
  check("index.html cache-busts js+css", /index\.js\?v=[0-9a-f]{12}/.test(html) && /index\.css\?v=[0-9a-f]{12}/.test(html));
  check("index.html links manifest + apple touch icon",
    html.includes('rel="manifest"') && html.includes("apple-touch-icon"));
  const sw = await (await fetch(`${BASE}/sw.js`)).text();
  check("sw.js served with push + notificationclick handlers",
    sw.includes('addEventListener("push"') && sw.includes('addEventListener("notificationclick"')
    && sw.includes("showNotification"));
  /* Strong on-screen notification: stays until tapped, re-alerts,
     unique tag per order+status, big vibration, icon+badge, action. */
  check("sw.js requireInteraction keeps notification on screen",
    sw.includes("requireInteraction") && sw.includes('status !== "picked"'));
  check("sw.js renotify + silent false + timestamp",
    sw.includes("renotify: true") && sw.includes("silent: false")
    && sw.includes("timestamp: Date.now()"));
  check("sw.js tag unique per order+status",
    sw.includes("moka-order-${data.orderId}-${status}"));
  check("sw.js strong vibrate pattern",
    sw.includes("vibrate: [200, 100, 200, 100, 400]"));
  check("sw.js icon + badge + شوف طلبك action",
    sw.includes('icon: "/icons/icon-192.png"') && sw.includes('badge: "/icons/icon-192.png"')
    && sw.includes("شوف طلبك") && sw.includes("maxActions"));
  const manifest = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
  check("manifest standalone + icons", manifest.display === "standalone"
    && manifest.icons?.length >= 2 && manifest.start_url === "/");
  const icon = await fetch(`${BASE}/icons/icon-192.png`);
  check("icon-192 served as png", icon.ok
    && (icon.headers.get("content-type") ?? "").includes("image/png"));
  const js = readFileSync("public/assets/index.js", "utf8");
  for (const route of ["/api/menu", "/api/promos/list", "/api/orders", "/api/orders/list",
    "/api/orders/status", "/api/voice/parse", "/api/menu/update", "/api/menu/delete",
    "/api/menu/add", "/api/promos/save", "/api/promos/delete", "/api/populate-menu", "/api/events",
    "/api/push/public-key", "/api/push/subscribe"]) {
    check(`bundle calls ${route}`, js.includes(route));
  }
  check("bundle has no Muse SDK action endpoint", !js.includes("createActionClient") && !js.includes("space-sdk"));
  /* Centered post-order modal offering lock-screen notifications. */
  check("bundle has centered enable-notifications modal copy",
    js.includes("فعّل إشعارات الطلب عشان يوصلك تنبيه على شاشة الموبايل لما طلبك يجهز")
    && js.includes("بعدين") && js.includes("إشعارات موكا شغالة")
    && js.includes("لو سمعت صوت الإشعار ومشفتش الرسالة وانت قافل الشاشة"));
  check("bundle has denied/iOS notification guidance",
    js.includes("Site settings") && js.includes("Add to Home Screen"));
  const voiceClips = ["voice-order-open", "voice-order-review", "voice-order-retry",
    "voice-executing", "voice-preparing", "voice-ready", "voice-picked",
    "voice-cancelled", "voice-added", "voice-test"];
  for (const clip of voiceClips) check(`bundle references ${clip}`, js.includes(clip));

  console.log(`\nall ${passed} checks passed`);
} catch (error) {
  console.error(error.message);
  console.error("server log:", serverLog);
  process.exitCode = 1;
} finally {
  server.kill();
  rmSync(dataDir, { recursive: true, force: true });
}
