// Standalone API shim for the Render/Node deployment.
//
// The Muse version of this app calls typed server actions through the
// Muse SDK (`createActionClient`, POST ./actions). That endpoint does not
// exist on Render, so this shim maps every action the UI calls onto the
// standalone server's own routes (server.mjs):
//
//   getMenu          -> GET  /api/menu
//   populateMenu     -> POST /api/populate-menu
//   placeOrder       -> POST /api/orders
//   getOrders        -> POST /api/orders/list      (tracking tokens / cashier)
//   updateOrderStatus-> POST /api/orders/status
//   parseVoiceOrder  -> POST /api/voice/parse      (local parser.mjs)
//   updateMenuItem   -> POST /api/menu/update
//   deleteMenuItem   -> POST /api/menu/delete
//   addMenuItem      -> POST /api/menu/add
//   getPromos        -> POST /api/promos/list      (includeInactive for admin)
//   savePromo        -> POST /api/promos/save
//   deletePromo      -> POST /api/promos/delete
//   getPushPublicKey -> GET  /api/push/public-key  (VAPID public key)
//   subscribePush    -> POST /api/push/subscribe   (lock-screen push)
//
// Realtime updates arrive over SSE (/api/events), wired in main.tsx;
// the UI's 2s polling stays as a fallback.

export type MenuItem = {
  id: number; nameAr: string; nameEn: string; category: string;
  price: number; available: boolean; featured: boolean; sort?: number;
};
export type OrderStatus = "new" | "preparing" | "ready" | "picked" | "cancelled";
export type Order = {
  id: number; tableNo: number; customerName: string; note: string;
  status: OrderStatus; total: number; createdAt: string; updatedAt: string;
  items: { nameAr: string; price: number; qty: number; note: string }[];
};
export type Promo = {
  id: number; titleAr: string; titleEn: string; subtitleAr: string;
  badgeEn: string; mediaType: "asset" | "image" | "video" | "flat";
  mediaSrc: string; linkUrl: string; category: string;
  bg: string; icon: string; sort: number; active: boolean;
};
export type ParsedItem = {
  menuItemId: number; nameAr: string; price: number; qty: number; note: string;
  confidence: number; split?: { qty: number; note: string }[];
};
export type VoiceClarification = {
  phrase: string; question: string; options: ParsedItem[];
};

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, body === undefined
      ? { method: "GET", credentials: "same-origin", cache: "no-store" }
      : {
          method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
  } catch {
    throw new Error("تعذّر الاتصال بالسيرفر — اتأكد من النت وحاول تاني");
  }
  const data = (await res.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!res.ok || data === null) {
    throw new Error(data?.error || "حصلت مشكلة، حاول تاني");
  }
  return data;
}

export const api = {
  populateMenu: (_args: Record<string, never> = {}) =>
    call<{ seeded: number }>("/api/populate-menu", {}),

  getMenu: (_args: Record<string, never> = {}) =>
    call<{ items: MenuItem[] }>("/api/menu"),

  placeOrder: (args: {
    tableNo: number; customerName: string; note: string;
    items: { menuItemId: number; qty: number; note: string }[];
  }) => call<{ order: Order; trackingToken: string }>("/api/orders", args),

  getOrders: (args: {
    tracking?: { id: number; token: string }[]; limit?: number;
  }) => call<{
    orders: Order[];
    stats: { todayOrders: number; todayRevenue: number; active: number };
  }>("/api/orders/list", args),

  updateOrderStatus: (args: { id: number; status: OrderStatus }) =>
    call<{ ok: boolean }>("/api/orders/status", args),

  parseVoiceOrder: (args: { text: string }) =>
    call<{ items: ParsedItem[]; unmatched: string; clarifications: VoiceClarification[]; suggestions: ParsedItem[] }>("/api/voice/parse", args),

  updateMenuItem: (args: {
    id: number; nameAr?: string; nameEn?: string; category?: string;
    price?: number; available?: boolean;
  }) => call<{ ok: boolean }>("/api/menu/update", args),

  deleteMenuItem: (args: { id: number }) =>
    call<{ ok: boolean }>("/api/menu/delete", args),

  addMenuItem: (args: {
    nameAr: string; nameEn: string; category: string; price: number;
  }) => call<{ id: number }>("/api/menu/add", args),

  getPromos: (args: { includeInactive?: boolean } = {}) =>
    call<{ promos: Promo[] }>("/api/promos/list", args),

  savePromo: (args: {
    id?: number; titleAr: string; titleEn: string; subtitleAr: string;
    badgeEn: string; mediaType: "asset" | "image" | "video" | "flat";
    mediaUrl: string; linkUrl: string; category: string;
    bg: "red" | "green" | "brown" | "wheat" | "mint"; icon: string;
    sort: number; active: boolean;
    media?: { dataBase64: string; mimeType: string } | null;
  }) => call<{ id: number }>("/api/promos/save", args),

  deletePromo: (args: { id: number }) =>
    call<{ ok: boolean }>("/api/promos/delete", args),

  getPushPublicKey: (_args: Record<string, never> = {}) =>
    call<{ publicKey: string }>("/api/push/public-key"),

  subscribePush: (args: {
    orderId: number; trackingToken: string; notify: boolean;
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  }) => call<{ ok: boolean; notified: boolean }>("/api/push/subscribe", args),
};

export type ApiResponse<T, K extends keyof T> =
  T[K] extends (...args: never[]) => Promise<infer R> ? R : never;
