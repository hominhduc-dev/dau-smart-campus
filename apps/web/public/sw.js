/* DAU Smart Campus – Service Worker
 * 1. Cache app shell để mở được ứng dụng khi mất mạng.
 * 2. Background Sync "report-queue": gửi lại báo cáo trong IndexedDB kể cả khi đã đóng tab.
 * Schema IndexedDB phải khớp src/lib/offline-queue.ts.
 */
const VERSION = "v7";
/**
 * Đăng ký từ bản dev (`/sw.js?dev=1`, xem src/lib/push.ts): file JS của `next dev` giữ nguyên tên khi sửa mã,
 * cache-first sẽ chạy mã cũ mãi (D45) → dev dùng network-first, cache chỉ để dự phòng khi mất mạng.
 */
const DEV = new URL(self.location.href).searchParams.has("dev");
const SHELL = `dau-shell-${VERSION}`;
const STATIC = `dau-static-${VERSION}`;
const SHELL_URLS = ["/", "/home", "/scan", "/offline", "/incidents", "/notifications", "/map", "/emergency", "/dau-logo.png"];

/** Cache trang shell kèm các file JS/CSS mà trang đó tham chiếu, để mở được ngay cả khi chưa từng ghé */
async function precache() {
  const shell = await caches.open(SHELL);
  const stat = await caches.open(STATIC);
  const assets = new Set();
  await Promise.allSettled(
    SHELL_URLS.map(async (u) => {
      const res = await fetch(u, { cache: "reload" });
      if (!res.ok) return;
      await shell.put(u, res.clone());
      if ((res.headers.get("content-type") || "").includes("text/html")) {
        const html = await res.text();
        for (const m of html.matchAll(/\/_next\/static\/[^"'\s)]+/g)) assets.add(m[0]);
      }
    }),
  );
  await Promise.allSettled([...assets].map((a) => stat.add(a)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("dau-") && k !== SHELL && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Bản dev: network-first, mất mạng mới lấy cache
  if (DEV && url.pathname.startsWith("/_next/")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.pathname.startsWith("/_next/static/")) {
            const copy = res.clone();
            caches.open(STATIC).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || Response.error())),
    );
    return;
  }

  // Bản build: tài nguyên có hash trong tên → cache-first
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/_next/image")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone(); // clone ngay, trước khi trình duyệt đọc body
              caches.open(STATIC).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Điều hướng trang: network-first, mất mạng thì lấy bản đã cache, cuối cùng là /offline
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("/offline"))),
    );
  }
});

/* ---------- Background Sync ---------- */
function openDb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("dau-smart-campus", 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta");
      if (!d.objectStoreNames.contains("queue")) d.createObjectStore("queue", { keyPath: "idempotencyKey" });
      if (!d.objectStoreNames.contains("sent")) d.createObjectStore("sent", { keyPath: "idempotencyKey" });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function getAll(db, store) {
  return new Promise((resolve, reject) => {
    const r = db.transaction(store).objectStore(store).getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function getConfig(db) {
  return new Promise((resolve) => {
    const r = db.transaction("meta").objectStore("meta").get("config");
    r.onsuccess = () => resolve(r.result || null);
    r.onerror = () => resolve(null);
  });
}

function moveToSent(db, rec, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["queue", "sent"], "readwrite");
    tx.objectStore("sent").put({ ...rec, sentAs: id });
    tx.objectStore("queue").delete(rec.idempotencyKey);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

/** Chính sách mã lỗi (D33) – bản sao của isPermanent trong src/lib/offline-queue.ts, sửa thì sửa cả hai */
function isPermanent(status) {
  return status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;
}

async function errorMessage(res) {
  try {
    const m = (await res.json()).message;
    if (typeof m === "string" && m) return m;
    if (Array.isArray(m) && m.length) return m.map(String).join("; ");
  } catch {
    // body không phải JSON
  }
  return `HTTP ${res.status}`;
}

function markFailed(db, rec, message) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("queue", "readwrite");
    tx.objectStore("queue").put({ ...rec, failed: message });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function flushQueue() {
  const db = await openDb();
  const pending = (await getAll(db, "queue")).filter((r) => !r.failed);
  // Chế độ API: client lưu địa chỉ API + token khi đăng nhập; không có thì dùng endpoint giả lập
  const cfg = await getConfig(db);
  const target = cfg ? `${cfg.apiUrl}/incidents` : "/api/incidents";
  const auth = cfg ? { Authorization: `Bearer ${cfg.token}` } : {};
  const results = [];
  const failed = [];
  try {
    for (const r of pending) {
      // Lỗi mạng / lỗi tạm thời ném ra ngoài → trình duyệt tự lên lịch sync lại
      const res = await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": r.idempotencyKey, ...auth },
        body: JSON.stringify({ title: r.title, description: r.description, roomCode: r.roomCode, equipmentCode: r.equipmentCode, photos: r.photos }),
      });
      if (!res.ok) {
        if (!isPermanent(res.status)) throw new Error(`HTTP ${res.status}`);
        // Server từ chối hẳn: ghi lý do, bỏ qua bản này và gửi tiếp các bản sau
        const message = await errorMessage(res);
        await markFailed(db, r, message);
        failed.push({ idempotencyKey: r.idempotencyKey, message });
        continue;
      }
      const data = await res.json();
      await moveToSent(db, r, data.id);
      results.push({ idempotencyKey: r.idempotencyKey, id: data.id, duplicate: data.duplicate });
    }
  } finally {
    // Báo cả những bản đã xử lý trước khi gặp lỗi tạm thời
    if (results.length || failed.length) {
      const clients = await self.clients.matchAll({ includeUncontrolled: true });
      clients.forEach((c) => c.postMessage({ type: "QUEUE_SYNCED", results, failed }));
    }
  }
}

self.addEventListener("sync", (event) => {
  if (event.tag === "report-queue") event.waitUntil(flushQueue());
});

/* ---------- Web Push ---------- */
self.addEventListener("push", (event) => {
  let data = { title: "DAU Smart Campus", body: "Bạn có thông báo mới.", url: "/notifications", tag: "dau-push" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }
  const options = {
    body: data.body,
    icon: "/dau-logo.png",
    badge: "/dau-logo.png",
    tag: data.tag || "dau-push",
    data: { url: data.url || "/notifications" },
  };
  if (data.urgent) {
    // Cảnh báo khẩn: giữ trên màn hình tới khi người dùng thao tác, báo lại dù trùng tag, rung mạnh.
    options.requireInteraction = true;
    options.renotify = true;
    options.vibrate = [300, 100, 300, 100, 300];
  }
  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/notifications";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    }),
  );
});
