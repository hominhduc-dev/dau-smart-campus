#!/usr/bin/env node
/**
 * Bật cả hệ thống bằng một lệnh để chạy thử / demo:
 *   Redis (Docker) → Web + API:
 *   - dev: tsc --watch + API tự khởi động lại + Web next dev
 *   - demo: build production một lần cho cả API và Web rồi chạy dist/main.js + next start
 *
 *   pnpm dev            phát triển: tsc --watch + API tự khởi động lại khi sửa code (node scripts/dev.mjs)
 *   pnpm demo           trình diễn: build production API + Web một lần rồi chạy tối ưu tốc độ, mở trình duyệt
 *   pnpm demo:fast      trình diễn nhanh: dùng bản build có sẵn (--skip-build) nếu đã build trước đó
 *
 * Gọi thẳng node, không lồng `pnpm` trong script: chạy được trên Windows kể cả khi pnpm chỉ có qua corepack.
 * Ctrl+C tắt tsc, API và web; Redis vẫn chạy nền trong Docker (`docker compose stop redis` để tắt).
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.join(root, "apps", "api");
const webDir = path.join(root, "apps", "web");
const isWin = process.platform === "win32";
const openBrowser = process.argv.includes("--open");
const demoMode = process.argv.includes("--demo");
const skipBuild = process.argv.includes("--skip-build");

const COLORS = { dev: 36, redis: 31, tsc: 34, api: 32, web: 35 };
const tag = (name) => `\x1b[${COLORS[name]}m[${name}]\x1b[0m`;
const log = (name, msg) => console.log(`${tag(name)} ${msg}`);
const fail = (msg) => {
  log("dev", `\x1b[31m${msg}\x1b[0m`);
  process.exit(1);
};

// ---- Kiểm tra trước khi chạy ----
const resolveIn = (dir, id) => {
  try {
    return createRequire(path.join(dir, "package.json")).resolve(id);
  } catch {
    return null;
  }
};
const tscBin = resolveIn(apiDir, "typescript/bin/tsc");
const nextBin = resolveIn(webDir, "next/dist/bin/next");
if (!tscBin || !nextBin) fail("Chưa cài thư viện. Chạy: corepack pnpm install");

const apiEnvPath = path.join(apiDir, ".env");
if (!fs.existsSync(apiEnvPath)) fail("Thiếu apps/api/.env. Chép từ apps/api/.env.example rồi điền DATABASE_URL.");
const apiEnv = parseEnv(fs.readFileSync(apiEnvPath, "utf8"));
const webEnvPath = path.join(webDir, ".env.local");
const webEnv = fs.existsSync(webEnvPath) ? parseEnv(fs.readFileSync(webEnvPath, "utf8")) : {};
if (!webEnv.NEXT_PUBLIC_API_URL) {
  log("dev", "\x1b[33mapps/web/.env.local chưa có NEXT_PUBLIC_API_URL – web sẽ chạy dữ liệu giả lập, không nối API.\x1b[0m");
}

const API_PORT = Number(apiEnv.PORT || 4000);
const WEB_PORT = Number(process.env.WEB_PORT || 3000);

function portInUse(port) {
  const tryHost = (host) =>
    new Promise((resolve) => {
      const s = net.connect({ port, host });
      s.once("connect", () => {
        s.destroy();
        resolve(true);
      });
      s.once("error", () => resolve(false));
    });
  return Promise.all([tryHost("127.0.0.1"), tryHost("::1")]).then((r) => r.some(Boolean));
}
for (const [name, port] of [
  ["API", API_PORT],
  ["Web", WEB_PORT],
]) {
  if (await portInUse(port)) fail(`Cổng ${port} (${name}) đang bị chiếm – tắt tiến trình đang dùng cổng này rồi chạy lại.`);
}

// ---- 1. Redis ----
const redisUrl = apiEnv.REDIS_URL ?? "";
if (/localhost|127\.0\.0\.1/.test(redisUrl)) {
  log("redis", "docker compose up -d redis");
  const r = spawnSync("docker", ["compose", "up", "-d", "redis"], { cwd: root, stdio: "inherit" });
  if (r.error || r.status !== 0) {
    fail("Không bật được Redis. Mở Docker Desktop rồi chạy lại, hoặc để trống REDIS_URL trong apps/api/.env.");
  }
} else if (redisUrl) {
  log("redis", "REDIS_URL trỏ tới máy khác – bỏ qua Docker.");
} else {
  log("redis", "REDIS_URL trống – API chạy không cần Redis (SLA dùng vòng quét).");
}

// ---- 2. Tiến trình ----
const children = [];
let stopping = false;

function run(name, args, cwd, onLine) {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, FORCE_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"] });
  for (const stream of [child.stdout, child.stderr]) {
    readline.createInterface({ input: stream }).on("line", (line) => {
      console.log(`${tag(name)} ${line}`);
      onLine?.(line);
    });
  }
  child.on("exit", (code) => {
    if (stopping) return;
    log("dev", `\x1b[31m${name} đã dừng (mã ${code}) – tắt toàn bộ.\x1b[0m`);
    shutdown(1);
  });
  children.push(child);
}

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  log("dev", demoMode ? "đang tắt API, web…" : "đang tắt tsc, API, web…");
  for (const child of children) {
    if (child.exitCode !== null || !child.pid) continue;
    // Windows: kill() chỉ tắt tiến trình cha, next dev còn tiến trình con → tắt cả cây
    if (isWin) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGTERM");
  }
  process.exit(code);
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

function runBuild(name, args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd, env: { ...process.env, FORCE_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"] });
    for (const stream of [child.stdout, child.stderr]) {
      readline.createInterface({ input: stream }).on("line", (line) => {
        console.log(`${tag(name)} ${line}`);
      });
    }
    children.push(child);
    child.on("exit", (code) => {
      const idx = children.indexOf(child);
      if (idx >= 0) children.splice(idx, 1);
      resolve(code ?? 1);
    });
  });
}

if (demoMode) {
  const apiBuilt = fs.existsSync(path.join(apiDir, "dist", "main.js"));
  const webBuilt = fs.existsSync(path.join(webDir, ".next", "BUILD_ID"));
  if (skipBuild && apiBuilt && webBuilt) {
    log("dev", "dùng bản build có sẵn (--skip-build).");
  } else {
    log("dev", "đang build production cho API và Web…");
    const [apiCode, webCode] = await Promise.all([
      runBuild("tsc", [tscBin, "-p", "tsconfig.build.json"], apiDir),
      runBuild("web", [nextBin, "build"], webDir),
    ]);
    if (stopping) process.exit(0);
    if (apiCode !== 0 || webCode !== 0) {
      log("dev", `\x1b[31mBuild ${apiCode !== 0 ? "API" : "Web"} thất bại – xem log lỗi ở trên.\x1b[0m`);
      shutdown(1);
    }
  }
  run("api", ["--env-file-if-exists=.env", "dist/main.js"], apiDir);
  run("web", [nextBin, "start", "--port", String(WEB_PORT)], webDir);
} else {
  // Web không phụ thuộc API khi khởi động – bật trước để next dev biên dịch song song
  run("web", [nextBin, "dev", "--port", String(WEB_PORT)], webDir);
  // Dev: chỉ bật API sau lần biên dịch đầu của tsc --watch. Bật sớm hơn thì lần biên dịch đầu ghi lại dist/
  // và node --watch khởi động lại API ngay sau khi vừa sẵn sàng (web báo mất kết nối).
  await new Promise((resolve) => {
    let started = false;
    run("tsc", [tscBin, "-p", "tsconfig.build.json", "--watch", "--preserveWatchOutput"], apiDir, (line) => {
      const m = /Found (\d+) errors?\. Watching/.exec(line);
      if (!m || started) return;
      started = true;
      if (m[1] !== "0") log("dev", "\x1b[33mAPI còn lỗi TypeScript – vẫn chạy bản dist/ vừa biên dịch.\x1b[0m");
      run("api", ["--env-file-if-exists=.env", "--watch", "dist/main.js"], apiDir);
      resolve();
    });
  });
}

// ---- 3. Chờ sẵn sàng rồi in hướng dẫn ----
async function waitFor(url, check, timeoutMs = 180_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until && !stopping) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (await check(res)) return true;
    } catch {
      // chưa lên – thử lại
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

const apiUrl = `http://localhost:${API_PORT}`;
const webUrl = `http://localhost:${WEB_PORT}`;
const [apiOk, webOk] = await Promise.all([
  waitFor(`${apiUrl}/health`, async (res) => res.ok && (await res.json()).db === "ok"),
  waitFor(webUrl, async (res) => res.status < 500),
]);
if (stopping) process.exit(0);

const line = "─".repeat(52);
console.log(`\n\x1b[36m${line}\x1b[0m`);
console.log(`  DAU Smart Campus ${apiOk && webOk ? "\x1b[32mđã sẵn sàng\x1b[0m" : "\x1b[33mchưa sẵn sàng hết – xem log ở trên\x1b[0m"}`);
console.log(`  Web : ${webUrl}${webOk ? "" : "  (chưa phản hồi)"}`);
console.log(`  API : ${apiUrl}${apiOk ? "  (DB ok)" : "  (chưa kết nối được DB)"}`);
console.log("  Tài khoản demo: sv1, gv, ktv1, ql1 – mật khẩu demo1234");
console.log(demoMode ? "  Chế độ demo (production): chạy bản build sẵn cho cả API và Web" : "  Chế độ dev: sửa code API thì API tự khởi động lại");
console.log("  Ctrl+C để tắt");
console.log(`\x1b[36m${line}\x1b[0m\n`);

if (openBrowser && webOk) {
  const opener = isWin ? ["cmd", ["/c", "start", "", webUrl]] : process.platform === "darwin" ? ["open", [webUrl]] : ["xdg-open", [webUrl]];
  spawn(opener[0], opener[1], { stdio: "ignore", detached: true }).unref();
}
