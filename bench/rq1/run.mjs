/**
 * T19 · RQ1 độ tin cậy – ba kịch bản trên API + web thật:
 *  1. offline-replay: N báo cáo gửi qua form thật khi mất mạng (nửa lẻ: trình duyệt offline;
 *     nửa chẵn: API không truy cập được), tải lại trang giữa mỗi báo cáo; sau đó có mạng trở lại
 *     nhưng cứ mỗi DROP_EVERY phản hồi POST /incidents thì một phản hồi bị cắt SAU KHI server đã ghi.
 *     Kỳ vọng: 0 mất, 0 trùng, hàng đợi IndexedDB rỗng, mã sự cố trên máy khớp server.
 *  2. idempotency: M request đồng thời cùng một Idempotency-Key → đúng 1 bản ghi.
 *  3. outbox-restart: tiến trình API bị kết thúc cưỡng bức ngay sau khi commit (relay chưa phát);
 *     tiến trình mới phát lại, client nhận qua `sync` như lib/realtime.ts.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { once } from "node:events";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cp, lstat, mkdir, mkdtemp, readFile, rm, symlink, unlink, writeFile } from "node:fs/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const apiDir = path.join(root, "apps/api");
const webDir = path.join(root, "apps/web");
const apiRequire = createRequire(path.join(apiDir, "package.json"));
const webRequire = createRequire(path.join(webDir, "package.json"));
const { Pool } = apiRequire("pg");
const { io } = apiRequire("socket.io-client");
const { chromium } = webRequire("playwright");
const apiEnv = apiRequire("dotenv").parse(await readFile(path.join(apiDir, ".env")).catch(() => ""));

const databaseUrl = process.env.BENCH_DATABASE_URL;
if (!databaseUrl) throw new Error("Bắt buộc đặt BENCH_DATABASE_URL trỏ tới database benchmark riêng (đã migrate + seed).");
if (/\/dau_campus(\?|$)/.test(databaseUrl)) throw new Error("Không chạy benchmark trên database dùng chung dau_campus.");

const requests = Number(process.env.RQ1_DUPLICATE_REQUESTS ?? 20);
const offlineCount = Number(process.env.RQ1_OFFLINE_REPORTS ?? 100);
const dropEvery = Number(process.env.RQ1_DROP_EVERY ?? 5);
if (requests < 20) throw new Error("RQ1_DUPLICATE_REQUESTS phải >= 20 theo NFR-02");
if (offlineCount < 2) throw new Error("RQ1_OFFLINE_REPORTS phải >= 2");
if (dropEvery < 2) throw new Error("RQ1_DROP_EVERY phải >= 2");

const apiPort = Number(process.env.RQ1_API_PORT ?? 4317);
const webPort = Number(process.env.RQ1_WEB_PORT ?? 4318);
const apiUrl = `http://127.0.0.1:${apiPort}`;
const webUrl = `http://localhost:${webPort}`;
const studentEmail = process.env.RQ1_STUDENT_EMAIL ?? "minhanh@st.dau.edu.vn";
const password = process.env.DEMO_PASSWORD ?? "demo1234";
const reportSlug = process.env.RQ1_ROOM_SLUG ?? "p302";
const marker = `RQ1-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${Math.random().toString(36).slice(2, 7)}`;

const gitHead = await new Promise((resolve) => {
  const git = spawn("git", ["rev-parse", "--short", "HEAD"], { cwd: root, windowsHide: true });
  let out = "";
  git.stdout.on("data", (b) => (out += b));
  git.on("close", () => resolve(out.trim() || "?"));
  git.on("error", () => resolve("?"));
});
const rows = [];
const processLogs = new Map();
const children = new Set();
const record = (scenario, metric, value, unit, n, notes = "") => rows.push({ scenario, metric, value, unit, n, notes });
const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
const csv = (items) => `${items.map((row) => row.map(quote).join(",")).join("\n")}\n`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (msg) => console.log(`[RQ1 ${new Date().toISOString().slice(11, 19)}] ${msg}`);

function track(child) {
  const lines = [];
  processLogs.set(child.pid, lines);
  children.add(child);
  child.stdout.on("data", (b) => lines.push(b.toString()));
  child.stderr.on("data", (b) => lines.push(b.toString()));
  return child;
}

function spawnApi(port, pollMs) {
  const code = `import { createApp } from "./dist/main.js"; const app = await createApp(); await app.listen(Number(process.env.PORT), "127.0.0.1");`;
  return track(
    spawn(process.execPath, ["--input-type=module", "-e", code], {
      cwd: apiDir,
      // RATE_LIMIT=off: gửi dồn từ một tài khoản (D28). DEDUPE_WINDOW_MIN=0: không gộp báo cáo cùng phòng (FR-REP-07),
      // để mỗi báo cáo là một bản ghi và đếm được mất/trùng.
      env: { ...apiEnv, ...process.env, DATABASE_URL: databaseUrl, PORT: String(port), WEB_ORIGIN: webUrl, OUTBOX_POLL_MS: String(pollMs), REDIS_URL: "", AI_PROVIDER: "", AI_API_KEY: "", RATE_LIMIT: "off", DEDUPE_WINDOW_MIN: "0", NODE_ENV: "development" },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    }),
  );
}

let tempWebRoot;
async function spawnWeb() {
  // Bản sao tạm của apps/web để next dev có .next riêng (không đụng server dev của người dùng)
  tempWebRoot = await mkdtemp(path.join(root, "apps", ".bench-rq1-web-"));
  await cp(webDir, tempWebRoot, {
    recursive: true,
    filter: (source) => !path.relative(webDir, source).split(path.sep).some((part) => ["node_modules", ".next", ".git"].includes(part)),
  });
  await symlink(path.join(webDir, "node_modules"), path.join(tempWebRoot, "node_modules"), "junction");
  return track(
    spawn(process.execPath, [path.join(webDir, "node_modules/next/dist/bin/next"), "dev", "--port", String(webPort)], {
      cwd: tempWebRoot,
      env: { ...process.env, NEXT_PUBLIC_API_URL: apiUrl },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    }),
  );
}

async function waitFor(url, child, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Tiến trình dừng sớm:\n${processLogs.get(child.pid)?.join("")}`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      if (response.ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error(`Hết giờ chờ ${url}:\n${processLogs.get(child.pid)?.join("").slice(-3000)}`);
}

/** Kết thúc tiến trình. Trên Windows SIGTERM = TerminateProcess (không chạy hook đóng) – đúng kịch bản "API chết". */
async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  child.kill("SIGTERM");
  await Promise.race([once(child, "exit"), sleep(8_000)]);
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
}

const db = new Pool({ connectionString: databaseUrl, max: 4 });
async function login(baseUrl, email = studentEmail) {
  const response = await fetch(`${baseUrl}/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  if (!response.ok) throw new Error(`Đăng nhập ${email} thất bại: HTTP ${response.status}`);
  return response.json();
}

/** Đếm bản ghi trong IndexedDB của app (cùng schema với lib/offline-queue.ts) */
const readQueue = (page) =>
  page.evaluate(async (prefix) => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open("dau-smart-campus");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!database.objectStoreNames.contains("queue")) return { pending: 0, sent: [] };
    return await new Promise((resolve, reject) => {
      const tx = database.transaction(["queue", "sent"], "readonly");
      const pending = tx.objectStore("queue").getAll();
      const sent = tx.objectStore("sent").getAll();
      tx.oncomplete = () =>
        resolve({
          pending: pending.result.filter((r) => r.title?.startsWith(prefix)).length,
          sent: sent.result.filter((r) => r.title?.startsWith(prefix)).map((r) => ({ key: r.idempotencyKey, sentAs: r.sentAs })),
        });
      tx.onerror = () => reject(tx.error);
    });
  }, marker);

/** Chờ React gắn handler vào form (điền trước khi hydrate sẽ mất dữ liệu) */
const waitHydrated = (page, selector) =>
  page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  }, selector, { timeout: 120_000 });

let regularApi;
let web;
let browser;

try {
  const ready = await db.query("SELECT count(*)::int AS n FROM users WHERE email = $1", [studentEmail]);
  if (ready.rows[0]?.n !== 1) throw new Error("Database benchmark chưa seed tài khoản demo; chạy migrate + seed trên DB riêng trước.");

  log("Khởi động API + web (chế độ API)...");
  regularApi = spawnApi(apiPort, 200);
  await waitFor(`${apiUrl}/health`, regularApi);
  web = await spawnWeb();
  await waitFor(`${webUrl}/`, web, 180_000);
  const student = await login(apiUrl);

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  await context.addInitScript((saved) => localStorage.setItem("dau.session", JSON.stringify(saved)), { token: student.accessToken, user: student.user });
  const page = await context.newPage();

  // ---------- Kịch bản 1a: tạo N báo cáo khi mất mạng ----------
  const blockApi = (route) => route.abort("internetdisconnected");
  await page.route(`${apiUrl}/**`, blockApi);
  log(`Tạo ${offlineCount} báo cáo qua form khi mất mạng...`);
  const enqueueStart = performance.now();
  let viaBrowserOffline = 0;
  let viaApiUnreachable = 0;
  for (let i = 1; i <= offlineCount; i++) {
    const browserOffline = i % 2 === 1;
    for (let attempt = 1; ; attempt++) {
      await page.goto(`${webUrl}/report/${reportSlug}`, { waitUntil: "domcontentloaded" });
      await waitHydrated(page, "#desc");
      if (browserOffline) {
        await context.setOffline(true);
        await page.waitForFunction(() => navigator.onLine === false);
      }
      await page.fill("#desc", `${marker}-${String(i).padStart(3, "0")}: ổ cắm bàn giáo viên mất điện. Báo cáo kiểm thử độ tin cậy.`);
      await page.getByRole("button", { name: "Gửi báo cáo" }).click();
      const shown = await page.getByText("Đã lưu vào hàng đợi").waitFor({ timeout: 15_000 }).then(() => true, () => false);
      // Chờ IndexedDB ghi xong (enqueue chạy bất đồng bộ) trước khi tải lại trang
      let stored = 0;
      for (let t = 0; t < 40 && stored < i; t++) {
        stored = (await readQueue(page)).pending;
        if (stored < i) await sleep(100);
      }
      if (browserOffline) await context.setOffline(false);
      if (shown && stored === i) break;
      if (stored > i) throw new Error(`Hàng đợi có ${stored} bản ghi, nhiều hơn ${i} báo cáo đã gửi.`);
      if (attempt >= 3) throw new Error(`Báo cáo ${i} không vào được hàng đợi (hiện ${shown}, IndexedDB ${stored}).`);
    }
    if (browserOffline) viaBrowserOffline++;
    else viaApiUnreachable++;
    if (i % 20 === 0 || i === offlineCount) log(`  đã xếp hàng ${i}/${offlineCount}`);
  }
  const enqueueMs = Math.round(performance.now() - enqueueStart);
  const queuedBefore = await readQueue(page);
  const serverBefore = await db.query("SELECT count(*)::int AS n FROM incidents WHERE title LIKE $1", [`${marker}%`]);
  if (queuedBefore.pending !== offlineCount) throw new Error(`IndexedDB giữ ${queuedBefore.pending}/${offlineCount} báo cáo.`);
  if (serverBefore.rows[0].n !== 0) throw new Error(`Server đã nhận ${serverBefore.rows[0].n} báo cáo trong lúc mất mạng – kịch bản không hợp lệ.`);

  // ---------- Kịch bản 1b: có mạng trở lại, một phần phản hồi bị cắt sau khi server đã ghi ----------
  await page.unroute(`${apiUrl}/**`, blockApi);
  let posts = 0;
  let dropped = 0;
  await page.route(`${apiUrl}/incidents`, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    posts++;
    if (posts % dropEvery !== 0) return route.continue();
    await route.fetch(); // server xử lý và commit
    dropped++;
    return route.abort("connectionreset"); // client không nhận được phản hồi → giữ lại trong hàng đợi
  });
  log(`Có mạng trở lại; cắt 1/${dropEvery} phản hồi POST /incidents...`);
  const replayStart = performance.now();
  let rounds = 0;
  let state = queuedBefore;
  while (state.pending > 0 && rounds < offlineCount * 2) {
    rounds++;
    // Mỗi vòng = mở lại ứng dụng: Pwa nạp hàng đợi từ IndexedDB và gửi tiếp (lib/store.ts#flushQueue dừng ở lỗi mạng đầu tiên)
    await page.goto(`${webUrl}/offline`, { waitUntil: "domcontentloaded" });
    let last = -1;
    let stable = 0;
    while (stable < 8) {
      await sleep(250);
      state = await readQueue(page);
      stable = state.pending === last ? stable + 1 : 0;
      last = state.pending;
      if (state.pending === 0) break;
    }
  }
  const replayMs = Math.round(performance.now() - replayStart);
  await page.unrouteAll({ behavior: "ignoreErrors" });

  const server = await db.query(
    "SELECT title, count(*)::int AS copies, array_agg(id) AS ids FROM incidents WHERE title LIKE $1 GROUP BY title",
    [`${marker}%`],
  );
  const serverIds = new Set(server.rows.flatMap((r) => r.ids));
  const duplicates = server.rows.reduce((sum, r) => sum + r.copies - 1, 0);
  const lost = offlineCount - server.rows.length;
  const local = await readQueue(page);
  const localIds = new Set(local.sent.map((r) => r.sentAs));
  const mismatched = [...localIds].filter((id) => !serverIds.has(id)).length + [...serverIds].filter((id) => !localIds.has(id)).length;

  record("offline-replay", "submitted", offlineCount, "reports", offlineCount, `Qua form /report/${reportSlug}: ${viaBrowserOffline} khi trình duyệt offline, ${viaApiUnreachable} khi API không truy cập được; tải lại trang sau mỗi báo cáo; ${enqueueMs} ms.`);
  record("offline-replay", "queued_in_indexeddb", queuedBefore.pending, "reports", offlineCount, "Trước khi có mạng; server có 0 bản ghi.");
  record("offline-replay", "post_requests", posts, "requests", offlineCount, `Gồm cả gửi lại sau phản hồi bị cắt.`);
  record("offline-replay", "responses_dropped_after_commit", dropped, "responses", offlineCount, `Cứ ${dropEvery} phản hồi cắt 1 sau khi server đã ghi.`);
  record("offline-replay", "replay_rounds", rounds, "page loads", offlineCount, `Tổng thời gian gửi lại ${replayMs} ms.`);
  record("offline-replay", "lost", lost, "reports", offlineCount, "Đếm trực tiếp trong bảng incidents theo tiêu đề có marker.");
  record("offline-replay", "duplicate", duplicates, "reports", offlineCount, "Số bản ghi thừa cùng tiêu đề trong bảng incidents.");
  record("offline-replay", "pending_after_replay", local.pending, "reports", offlineCount, "IndexedDB queue sau khi gửi xong.");
  record("offline-replay", "id_mismatch_client_server", mismatched, "ids", offlineCount, "sentAs trong IndexedDB so với mã sự cố trên server.");
  log(`Offline: mất ${lost}, trùng ${duplicates}, còn chờ ${local.pending}, POST ${posts}, cắt ${dropped}, ${rounds} vòng.`);
  if (lost !== 0 || duplicates !== 0 || local.pending !== 0 || mismatched !== 0 || dropped === 0) throw new Error("RQ1 offline-replay không đạt.");
  await browser.close();
  browser = undefined;

  // ---------- Kịch bản 2: M request đồng thời cùng Idempotency-Key ----------
  const idempotencyKey = `rq1-${marker}`;
  const dupeStart = performance.now();
  const responses = await Promise.all(
    Array.from({ length: requests }, () =>
      fetch(`${apiUrl}/incidents`, {
        method: "POST",
        headers: { authorization: `Bearer ${student.accessToken}`, "content-type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({ title: `${marker} concurrent-key`, description: "Benchmark idempotency khi request đến đồng thời.", roomCode: "P.302", photos: 0 }),
      }),
    ),
  );
  const bodies = await Promise.all(responses.map((r) => r.json()));
  const dupeMs = +(performance.now() - dupeStart).toFixed(1);
  const created = responses.filter((r) => r.status === 201).length;
  const duplicateResponses = bodies.filter((b) => b.duplicate === true).length;
  const distinctIds = new Set(bodies.map((b) => b.id)).size;
  const rowsWithKey = (await db.query("SELECT count(*)::int AS n FROM incidents WHERE title = $1", [`${marker} concurrent-key`])).rows[0].n;
  record("idempotency", "created", created, "responses", requests, `Một Idempotency-Key; tổng ${dupeMs} ms.`);
  record("idempotency", "duplicate_responses", duplicateResponses, "responses", requests);
  record("idempotency", "distinct_ids", distinctIds, "incidents", requests);
  record("idempotency", "rows_in_db", rowsWithKey, "incidents", requests);
  log(`Idempotency: 201=${created}, duplicate=${duplicateResponses}, mã khác nhau=${distinctIds}, bản ghi=${rowsWithKey}.`);
  if (created !== 1 || duplicateResponses !== requests - 1 || distinctIds !== 1 || rowsWithKey !== 1) throw new Error("RQ1 idempotency không đạt.");

  await stop(regularApi);
  regularApi = undefined;

  // ---------- Kịch bản 3: API chết sau commit, relay mới phát lại ----------
  await stop(web);
  web = undefined;
  const writerPort = apiPort + 10;
  const writer = spawnApi(writerPort, 0); // không chạy relay: sự kiện chắc chắn còn trong outbox
  await waitFor(`http://127.0.0.1:${writerPort}/health`, writer);
  const writerLogin = await login(`http://127.0.0.1:${writerPort}`);
  const createRes = await fetch(`http://127.0.0.1:${writerPort}/incidents`, {
    method: "POST",
    headers: { authorization: `Bearer ${writerLogin.accessToken}`, "content-type": "application/json", "idempotency-key": `rq1-outbox-${marker}` },
    body: JSON.stringify({ title: `${marker} outbox crash recovery`, description: "Sự cố được commit trước khi relay phát.", roomCode: "P.302", photos: 0 }),
  });
  if (createRes.status !== 201) throw new Error(`Không tạo được sự cố outbox: HTTP ${createRes.status}`);
  const createdIncident = await createRes.json();
  const pending = await db.query("SELECT id FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.created' AND published_at IS NULL", [createdIncident.id]);
  if (pending.rowCount !== 1) throw new Error("Sự kiện incident.created không ở trạng thái đã commit/chưa phát.");
  const eventId = Number(pending.rows[0].id); // pg trả bigint dạng chuỗi
  await stop(writer);
  const killedAt = Date.now();
  log(`Đã kết thúc tiến trình API sau khi commit ${createdIncident.id}; outbox #${eventId} chưa phát.`);

  const relayPort = apiPort + 11;
  const relay = spawnApi(relayPort, 200);
  await waitFor(`http://127.0.0.1:${relayPort}/health`, relay);
  let publishedAt = null;
  for (let t = 0; t < 100 && !publishedAt; t++) {
    publishedAt = (await db.query("SELECT published_at FROM outbox_events WHERE id = $1", [eventId])).rows[0]?.published_at ?? null;
    if (!publishedAt) await sleep(100);
  }
  const recoveredMs = Date.now() - killedAt;
  // Client kết nối lại và bù sự kiện bằng `sync` (giống lib/realtime.ts); đếm theo id để phát hiện trùng
  const socket = io(`http://127.0.0.1:${relayPort}`, { transports: ["websocket"], auth: { token: writerLogin.accessToken }, reconnection: false, timeout: 10_000 });
  const received = [];
  socket.on("event", (e) => e.id === eventId && received.push("live"));
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Socket.IO không kết nối được.")), 10_000);
    socket.once("ready", () => { clearTimeout(timer); resolve(); });
    socket.once("auth_error", () => { clearTimeout(timer); reject(new Error("JWT Socket.IO không hợp lệ.")); });
  });
  const synced = await socket.timeout(10_000).emitWithAck("sync", { afterId: eventId - 1 });
  for (const e of synced) if (e.id === eventId) received.push("sync");
  await sleep(500);
  socket.disconnect();
  await stop(relay);
  const publishedRows = (await db.query("SELECT count(*)::int AS n FROM outbox_events WHERE aggregate_id = $1 AND type = 'incident.created'", [createdIncident.id])).rows[0].n;
  record("outbox-restart", "events_committed_before_kill", 1, "events", 1, "API chạy với OUTBOX_POLL_MS=0 rồi bị kết thúc cưỡng bức.");
  record("outbox-restart", "published_after_restart", publishedAt ? 1 : 0, "events", 1, `Tiến trình mới (relay 200 ms).`);
  record("outbox-restart", "recovery_ms", recoveredMs, "ms", 1, "Từ lúc kết thúc tiến trình đến khi published_at được ghi (gồm thời gian khởi động API).");
  record("outbox-restart", "client_received", new Set(received).size > 0 ? 1 : 0, "events", 1, `Nhận qua: ${received.join(", ") || "không"}.`);
  record("outbox-restart", "outbox_rows_for_incident", publishedRows, "events", 1, "Không sinh sự kiện trùng.");
  log(`Outbox: phát lại sau ${recoveredMs} ms, client nhận qua ${received.join("+") || "không"}.`);
  if (!publishedAt || received.length === 0 || publishedRows !== 1) throw new Error("RQ1 outbox-restart không đạt.");

  // ---------- Ghi kết quả ----------
  const stamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
  const resultsDir = path.join(root, "bench/rq1/results");
  await mkdir(resultsDir, { recursive: true });
  await writeFile(path.join(resultsDir, `${stamp}.csv`), csv([["scenario", "metric", "value", "unit", "n", "notes"], ...rows.map((r) => [r.scenario, r.metric, r.value, r.unit, r.n, r.notes])]), "utf8");
  const cpu = os.cpus();
  const summary = [
    "# RQ1 · Độ tin cậy",
    "",
    `- Thời điểm: ${new Date().toISOString()} · marker \`${marker}\``,
    `- Máy đo: ${os.type()} ${os.release()} ${os.arch()}, ${cpu[0]?.model?.trim() ?? "CPU ?"} (${cpu.length} luồng), RAM ${Math.round(os.totalmem() / 2 ** 30)} GB, Node ${process.version}. PostgreSQL 16 trong Docker, cùng máy.`,
    `- API (commit ${gitHead}): RATE_LIMIT=off (D28), DEDUPE_WINDOW_MIN=0 (không gộp báo cáo cùng phòng, để mỗi báo cáo là một bản ghi), không Redis, không LLM.`,
    `- Web: Next dev ở chế độ API, Chromium headless (Playwright). Service Worker chỉ đăng ký ở bản production nên không đo Background Sync; việc gửi lại do client làm khi mở lại ứng dụng.`,
    "",
    "| Kịch bản | Chỉ số | Kết quả | Ghi chú |",
    "| --- | --- | ---: | --- |",
    ...rows.map((r) => `| ${r.scenario} | ${r.metric} | ${r.value} ${r.unit} | ${r.notes} |`),
    "",
    "Benchmark chỉ thêm bản ghi có marker vào database được chỉ định, không xoá dữ liệu.",
    "",
  ].join("\n");
  await writeFile(path.join(resultsDir, `${stamp}.md`), summary, "utf8");
  console.log(summary);
  console.log(`Kết quả: bench/rq1/results/${stamp}.md và .csv`);
} finally {
  if (browser) await browser.close().catch(() => {});
  for (const child of children) await stop(child);
  if (tempWebRoot) {
    const resolved = path.resolve(tempWebRoot);
    if (!resolved.startsWith(`${path.resolve(root, "apps")}${path.sep}.bench-rq1-web-`)) throw new Error(`Không xoá thư mục ngoài vùng tạm: ${resolved}`);
    await sleep(500);
    // Gỡ junction node_modules trước (chỉ xoá liên kết, không đụng apps/web/node_modules), rồi mới xoá thư mục tạm
    const link = path.join(resolved, "node_modules");
    await unlink(link).catch(() => {});
    const linkGone = await lstat(link).then(() => false, () => true);
    if (!linkGone) console.warn(`Giữ lại ${resolved}: chưa gỡ được liên kết node_modules.`);
    else await rm(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }).catch((e) => console.warn(`Không xoá được ${resolved}: ${e.message}`));
  }
  await db.end();
}
