// e2e hàng đợi offline (D32) + lỗi gửi tin nhắn – chế độ API, cần web :3000 và API :4000
import { chromium } from "playwright";
const W = "http://localhost:3000";
let fail = 0;
const ok = (c, m) => { console.log((c ? "OK: " : "FAIL: ") + m); if (!c) fail++; };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto(W + "/");
await p.getByLabel("Email trường").fill("minhanh_230001@dau.edu.vn");
await p.getByLabel("Mật khẩu", { exact: true }).fill("demo1234");
await p.getByRole("button", { name: "Đăng nhập", exact: true }).click();
await p.waitForURL("**/home");
await p.waitForTimeout(1000);

// 1. Hai báo cáo nằm trong IndexedDB như khi tạo lúc mất mạng: bản sai (phòng không tồn tại) đứng trước bản hợp lệ
const stamp = String(Date.now()).slice(-6);
await p.evaluate(async (stamp) => {
  const db = await new Promise((res, rej) => { const r = indexedDB.open("dau-smart-campus"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const base = { photos: 1, sizeMb: 0.4, createdAt: "08:00", description: "Kiểm thử hàng đợi" };
  await new Promise((res, rej) => {
    const tx = db.transaction("queue", "readwrite");
    tx.objectStore("queue").put({ ...base, idempotencyKey: `a-bad-${stamp}`, title: `Báo cáo sai ${stamp}`, roomCode: "KHONG-CO" });
    tx.objectStore("queue").put({ ...base, idempotencyKey: `b-good-${stamp}`, title: `Bóng đèn chập chờn ${stamp}`, roomCode: "P.302" });
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
}, stamp);

// 2. Mở lại trang (có mạng) → vòng gửi chạy
await p.goto(W + "/offline");
const bad = p.locator("div.rounded-card", { hasText: `Báo cáo sai ${stamp}` });
const good = p.locator("div.rounded-card", { hasText: `Bóng đèn chập chờn ${stamp}` });
await good.getByText("Đã gửi").waitFor({ timeout: 10000 }).catch(() => {});
ok(await good.getByText("Đã gửi").isVisible(), "bản hợp lệ phía sau vẫn được gửi (không kẹt)");
ok(await bad.getByText("Không gửi được").isVisible(), "bản sai hiện \"Không gửi được\"");
ok(await bad.getByText(/Không có phòng KHONG-CO/).isVisible(), "hiện lý do từ server");
const href = await good.getByRole("link").getAttribute("href");

// 3. Xoá khỏi hàng đợi, tải lại vẫn không còn
await bad.getByRole("button", { name: "Xoá khỏi hàng đợi" }).click();
ok((await bad.count()) === 0, "xoá khỏi hàng đợi");
await p.waitForTimeout(300); // chờ IndexedDB hoàn tất transaction xoá trước khi reload
await p.reload(); await p.waitForTimeout(1500);
ok((await p.getByText(`Báo cáo sai ${stamp}`).count()) === 0, "tải lại vẫn không còn bản đã xoá");

// 4. Chat: server trả 500 → báo lỗi, giữ chữ; bỏ chặn → gửi được
await p.goto(W + href);
const input = p.getByLabel("Tin nhắn");
await input.waitFor();
await p.route("**/incidents/*/messages", (r) => r.request().method() === "POST" ? r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ statusCode: 500, message: "Lỗi máy chủ thử nghiệm" }) }) : r.continue());
await input.fill(`Phòng còn mở cửa ${stamp}`);
await p.getByRole("button", { name: "Gửi", exact: true }).click();
const alert = p.getByRole("alert").filter({ hasText: "Chưa gửi được tin nhắn" });
await alert.waitFor({ timeout: 5000 }).catch(() => {});
ok(await alert.isVisible(), "báo lỗi khi gửi tin hỏng");
ok((await input.inputValue()) === `Phòng còn mở cửa ${stamp}`, "chữ còn nguyên trong ô nhập");
await p.unroute("**/incidents/*/messages");
await p.getByRole("button", { name: "Gửi", exact: true }).click();
await p.getByText(`Phòng còn mở cửa ${stamp}`).last().waitFor({ timeout: 5000 }).catch(() => {});
ok((await alert.count()) === 0 && (await input.inputValue()) === "", "gửi lại thành công, hết báo lỗi");
ok(await p.locator("main, body").getByText(`Phòng còn mở cửa ${stamp}`).first().isVisible(), "tin hiện trong luồng");
await p.screenshot({ path: (process.env.OUT_DIR ?? ".") + "/offline-chat.png" });
await b.close();
console.log(fail ? `${fail} lỗi` : "TẤT CẢ OK");
process.exitCode = fail ? 1 : 0;
