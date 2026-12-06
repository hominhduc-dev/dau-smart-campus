/**
 * T15 · RQ2 độ trễ realtime: mở 50/200/500 client Socket.IO có JWT, phát lần lượt cảnh báo khẩn
 * (POST /alerts, đã xác nhận) và đo từng client nhận `alert.emergency` qua transactional outbox.
 *
 * Độ trễ đầu-cuối = lúc client nhận − lúc bắt đầu gửi POST, cùng một đồng hồ đơn điệu (performance.now)
 * trong tiến trình đo, nên không bị lệch giờ giữa máy và container PostgreSQL. Gồm: HTTP + transaction
 * + chờ vòng quét outbox (OUTBOX_POLL_MS) + phát Socket.IO.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const apiDir = path.join(root, "apps/api");
const apiRequire = createRequire(path.join(apiDir, "package.json"));
const { io } = apiRequire("socket.io-client");
const { Pool } = apiRequire("pg");
const apiEnv = apiRequire("dotenv").parse(await readFile(path.join(apiDir, ".env")).catch(() => ""));

const databaseUrl = process.env.BENCH_DATABASE_URL;
if (!databaseUrl) throw new Error("Bắt buộc đặt BENCH_DATABASE_URL trỏ tới database benchmark riêng (đã migrate + seed).");
if (/\/dau_campus(\?|$)/.test(databaseUrl)) throw new Error("Không chạy benchmark trên database dùng chung dau_campus.");

const apiPort = Number(process.env.RQ2_API_PORT ?? 4327);
const apiUrl = `http://127.0.0.1:${apiPort}`;
const pollMs = Number(process.env.RQ2_OUTBOX_POLL_MS ?? 200);
const clientCounts = (process.env.RQ2_CLIENTS ?? "50,200,500").split(",").map(Number);
const samples = Number(process.env.RQ2_SAMPLES ?? 30);
const timeoutMs = Number(process.env.RQ2_EVENT_TIMEOUT_MS ?? 8_000);
const gapMs = Number(process.env.RQ2_GAP_MS ?? 300);
const email = process.env.RQ2_MANAGER_EMAIL ?? "quantri@dau.edu.vn";
const password = process.env.DEMO_PASSWORD ?? "demo1234";
const marker = `RQ2-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${Math.random().toString(36).slice(2, 7)}`;

if (samples < 10) throw new Error("RQ2_SAMPLES phải >= 10 để percentile có ý nghĩa.");
if (clientCounts.some((n) => !Number.isInteger(n) || n < 1 || n > 2000)) throw new Error("RQ2_CLIENTS là danh sách số nguyên 1–2000, ví dụ 50,200,500.");

const gitHead = await new Promise((resolve) => {
  const git = spawn("git", ["rev-parse", "--short", "HEAD"], { cwd: root, windowsHide: true });
  let out = "";
  git.stdout.on("data", (b) => (out += b));
  git.on("close", () => resolve(out.trim() || "?"));
  git.on("error", () => resolve("?"));
});
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (msg) => console.log(`[RQ2 ${new Date().toISOString().slice(11, 19)}] ${msg}`);
const round = (v) => +v.toFixed(1);
const percentile = (values, p) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
};
const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
const csv = (items) => `${items.map((row) => row.map(quote).join(",")).join("\n")}\n`;

// API riêng trên DB benchmark, không Redis (SLA dùng vòng quét), không gọi LLM
const apiLog = [];
const api = spawn(process.execPath, ["--input-type=module", "-e", `import { createApp } from "./dist/main.js"; const app = await createApp(); await app.listen(Number(process.env.PORT), "127.0.0.1");`], {
  cwd: apiDir,
  env: { ...apiEnv, ...process.env, DATABASE_URL: databaseUrl, PORT: String(apiPort), OUTBOX_POLL_MS: String(pollMs), REDIS_URL: "", AI_PROVIDER: "", AI_API_KEY: "", RATE_LIMIT: "off", NODE_ENV: "development" },
  windowsHide: true,
  stdio: ["ignore", "pipe", "pipe"],
});
api.stdout.on("data", (b) => apiLog.push(b.toString()));
api.stderr.on("data", (b) => apiLog.push(b.toString()));

const db = new Pool({ connectionString: databaseUrl, max: 2 });
const rows = [];
const deliveryRows = [];
const summaries = [];

try {
  const deadline = Date.now() + 60_000;
  for (;;) {
    if (api.exitCode !== null) throw new Error(`API dừng sớm:\n${apiLog.join("").slice(-3000)}`);
    const ok = await fetch(`${apiUrl}/health`, { signal: AbortSignal.timeout(2_000) }).then((r) => r.ok, () => false);
    if (ok) break;
    if (Date.now() > deadline) throw new Error(`API không lên:\n${apiLog.join("").slice(-3000)}`);
    await sleep(250);
  }

  const loginResponse = await fetch(`${apiUrl}/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  if (!loginResponse.ok) throw new Error(`Đăng nhập ${email} thất bại: HTTP ${loginResponse.status}`);
  const { accessToken } = await loginResponse.json();

  const connect = () =>
    new Promise((resolve, reject) => {
      const socket = io(apiUrl, { transports: ["websocket"], auth: { token: accessToken }, reconnection: false, timeout: 10_000, forceNew: true });
      const timer = setTimeout(() => { socket.disconnect(); reject(new Error("Socket.IO handshake quá 15 s")); }, 15_000);
      socket.once("ready", () => { clearTimeout(timer); resolve(socket); });
      socket.once("auth_error", () => { clearTimeout(timer); socket.disconnect(); reject(new Error("Socket.IO từ chối JWT")); });
      socket.once("connect_error", (error) => { clearTimeout(timer); socket.disconnect(); reject(error); });
    });

  // Khởi động nóng: một cảnh báo không đo để JIT/kết nối DB ổn định
  await fetch(`${apiUrl}/alerts`, {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json", "idempotency-key": `${marker}-warmup` },
    body: JSON.stringify({ kind: "CAMPUS", level: "INFO", area: "Toàn trường", title: `${marker} warmup`, body: "Khởi động nóng benchmark." }),
  });

  for (const count of clientCounts) {
    log(`Kết nối ${count} client Socket.IO...`);
    const connectStart = performance.now();
    const sockets = [];
    // Kết nối theo lô 50 để không dồn handshake cùng lúc
    for (let i = 0; i < count; i += 50) sockets.push(...(await Promise.all(Array.from({ length: Math.min(50, count - i) }, connect))));
    const connectMs = round(performance.now() - connectStart);
    const e2e = [];
    const posts = [];
    let delivered = 0;
    let missing = 0;
    let duplicateDeliveries = 0;

    for (let sample = 1; sample <= samples; sample++) {
      const title = `${marker}-${count}-${String(sample).padStart(2, "0")}`;
      const receivedAt = new Map();
      let resolveAll;
      const all = new Promise((resolve) => { resolveAll = resolve; });
      const listeners = sockets.map((socket, clientIndex) => {
        const onEvent = (event) => {
          if (event.type !== "alert.emergency" || event.payload?.title !== title) return;
          if (receivedAt.has(clientIndex)) { duplicateDeliveries++; return; }
          receivedAt.set(clientIndex, performance.now());
          if (receivedAt.size === count) resolveAll();
        };
        socket.on("event", onEvent);
        return () => socket.off("event", onEvent);
      });

      const start = performance.now();
      const response = await fetch(`${apiUrl}/alerts`, {
        method: "POST",
        headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json", "idempotency-key": `${marker}-${count}-${sample}` },
        body: JSON.stringify({ kind: "EMERGENCY", level: "CRITICAL", area: "Toàn trường", title, body: `Đo độ trễ phát cảnh báo cho ${count} client.`, confirm: true }),
      });
      const postMs = performance.now() - start;
      if (response.status !== 201) {
        listeners.forEach((off) => off());
        throw new Error(`POST /alerts trả HTTP ${response.status}: ${await response.text()}`);
      }
      const { id } = await response.json();
      posts.push(postMs);
      await Promise.race([all, sleep(timeoutMs)]);
      listeners.forEach((off) => off());

      const latencies = [...receivedAt.entries()].map(([clientIndex, at]) => ({ clientIndex, ms: at - start }));
      delivered += latencies.length;
      missing += count - latencies.length;
      for (const l of latencies) {
        e2e.push(l.ms);
        deliveryRows.push([count, sample, id, l.clientIndex, round(l.ms)]);
      }
      const ms = latencies.map((l) => l.ms);
      rows.push([count, sample, id, count, latencies.length, round(postMs), ms.length ? round(Math.min(...ms)) : "", ms.length ? round(Math.max(...ms)) : ""]);
      if (sample % 10 === 0 || sample === samples) log(`  ${sample}/${samples}: nhận ${latencies.length}/${count}, chậm nhất ${ms.length ? round(Math.max(...ms)) : "-"} ms`);
      await sleep(gapMs);
    }

    sockets.forEach((socket) => socket.disconnect());
    summaries.push({
      clients: count,
      samples,
      expected: count * samples,
      delivered,
      missing,
      duplicateDeliveries,
      connectMs,
      p50: round(percentile(e2e, 0.5)),
      p95: round(percentile(e2e, 0.95)),
      p99: round(percentile(e2e, 0.99)),
      max: round(Math.max(...e2e)),
      postP95: round(percentile(posts, 0.95)),
    });
    await sleep(1_000);
  }

  const published = (await db.query("SELECT count(*)::int AS n FROM outbox_events WHERE type = 'alert.emergency' AND payload->>'title' LIKE $1 AND published_at IS NOT NULL", [`${marker}%`])).rows[0].n;

  const stamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
  const output = path.join(root, "bench/rq2/results");
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, `${stamp}.csv`), csv([["clients", "sample", "alert_id", "expected_clients", "delivered_clients", "post_ms", "min_e2e_ms", "max_e2e_ms"], ...rows]), "utf8");
  await writeFile(path.join(output, `${stamp}-deliveries.csv`), csv([["clients", "sample", "alert_id", "client_index", "e2e_ms"], ...deliveryRows]), "utf8");
  const cpu = os.cpus();
  const report = [
    "# RQ2 · Độ trễ phát cảnh báo khẩn qua Socket.IO",
    "",
    `- Thời điểm: ${new Date().toISOString()} · marker \`${marker}\``,
    `- Máy đo: ${os.type()} ${os.release()} ${os.arch()}, ${cpu[0]?.model?.trim() ?? "CPU ?"} (${cpu.length} luồng), RAM ${Math.round(os.totalmem() / 2 ** 30)} GB, Node ${process.version}. API (1 tiến trình), PostgreSQL 16 trong Docker và mọi client chạy cùng máy, qua loopback.`,
    `- Cấu hình (commit ${gitHead}): OUTBOX_POLL_MS=${pollMs}, RATE_LIMIT=off (D28), không Redis, transport WebSocket. Mỗi mẫu là một cảnh báo khẩn đã xác nhận (POST /alerts); ${samples} mẫu mỗi mức tải, cách nhau ${gapMs} ms; chờ tối đa ${timeoutMs} ms.`,
    "- Độ trễ đầu-cuối: từ lúc bắt đầu gửi POST tới lúc từng client nhận `alert.emergency`, cùng đồng hồ đơn điệu. Percentile tính trên mọi lượt nhận (client × mẫu).",
    "",
    "| Client đồng thời | Lượt nhận / kỳ vọng | Mất | Nhận trùng | Kết nối (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | POST p95 (ms) |",
    "| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...summaries.map((s) => `| ${s.clients} | ${s.delivered}/${s.expected} | ${s.missing} | ${s.duplicateDeliveries} | ${s.connectMs} | ${s.p50} | ${s.p95} | ${s.p99} | ${s.max} | ${s.postP95} |`),
    "",
    `Outbox: ${published}/${samples * clientCounts.length} sự kiện \`alert.emergency\` có marker đã được đánh dấu phát.`,
    "",
    "## Đọc số liệu",
    "",
    `- Độ trễ gồm thời gian chờ vòng quét outbox (0–${pollMs} ms, trung bình ~${pollMs / 2} ms); muốn thấp hơn thì giảm OUTBOX_POLL_MS hoặc thêm LISTEN/NOTIFY.`,
    "- Client và API cùng máy nên không có độ trễ mạng thật; đây không phải phép đo trên máy chủ 2 vCPU như NFR-06 mô tả. CSV `*-deliveries.csv` có từng lượt nhận.",
    "",
  ].join("\n");
  await writeFile(path.join(output, `${stamp}.md`), report, "utf8");
  console.log(report);
  console.log(`Kết quả: bench/rq2/results/${stamp}.md, .csv, -deliveries.csv`);
} finally {
  await db.end().catch(() => {});
  if (api.exitCode === null) {
    api.kill("SIGTERM");
    await Promise.race([once(api, "exit"), sleep(5_000)]);
  }
}
