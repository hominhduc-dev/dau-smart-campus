/**
 * Kiểm thử đầu-cuối chế độ API: 3 vai trò (SV, QL, KTV) trên 3 trình duyệt riêng.
 * Chuẩn bị: pnpm db:seed · pnpm dev:api · NEXT_PUBLIC_API_URL=http://localhost:4000 pnpm build:web rồi chạy web ở cổng 3000.
 * Chạy: node scripts/e2e-realtime.mjs (cần gói playwright + Chromium: pnpm dlx playwright install chromium).
 */
import { chromium } from "playwright";
const W = "http://localhost:3000";
const out = process.env.OUT_DIR ?? "/tmp";
const browser = await chromium.launch();
const errors = [];
const ctx = async (mobile) => {
  const c = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 } } : { viewport: { width: 1360, height: 860 } });
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  return { c, p };
};
const login = async (p, email, url) => {
  await p.goto(W + "/");
  await p.getByLabel("Email trường").fill(email);
  await p.getByLabel("Mật khẩu", { exact: true }).fill("demo1234");
  await p.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await p.waitForURL("**" + url);
};
const step = (m) => console.log("•", m);

const sv = await ctx(true), ql = await ctx(false), ktv = await ctx(true);
await login(sv.p, "minhanh_230001@dau.edu.vn", "/home"); step("SV đăng nhập");
await login(ql.p, "quantri_ql01@dau.edu.vn", "/admin"); step("QL đăng nhập");
await login(ktv.p, "b_ktv01@dau.edu.vn", "/tech"); step("KTV đăng nhập");
await ktv.p.getByText("SC-0128").first().waitFor(); step("KTV thấy SC-0128 từ API");

await ql.p.goto(W + "/admin/dispatch");
await ql.p.getByText("#SC-0127").first().waitFor(); step("QL thấy hàng đợi điều phối");

// Báo trùng (FR-REP-07): máy chiếu P.302 đang được xử lý ở SC-0128 → gộp, không tạo sự cố mới
await sv.p.goto(W + "/report/p302");
await sv.p.locator("textarea").fill("Máy chiếu phòng P.302 vẫn không lên hình");
await sv.p.getByRole("button", { name: "Gửi báo cáo" }).click();
await sv.p.getByRole("heading", { name: "Đã gộp vào sự cố #SC-0128" }).waitFor();
step("SV báo lại máy chiếu P.302 → gộp vào SC-0128 (báo cáo trùng)");

// SV báo sự cố mới
await sv.p.goto(W + "/report/p305");
await sv.p.locator("textarea").fill("Máy chiếu bị mất tín hiệu HDMI, không chiếu được slide");
const t0 = Date.now();
await sv.p.getByRole("button", { name: "Gửi báo cáo" }).click();
const h = sv.p.getByRole("heading", { name: /Đã gửi báo cáo #SC-\d+/ });
await h.waitFor();
const id = (await h.textContent()).match(/SC-\d+/)[0];
step(`SV gửi được ${id}`);

// QL thấy realtime, không tải lại trang
await ql.p.getByText("#" + id).first().waitFor({ timeout: 5000 });
step(`QL thấy ${id} sau ${Date.now() - t0} ms (không tải lại trang)`);
await ql.p.getByText("#" + id).first().click();
await ql.p.screenshot({ path: `${out}/1-dispatch.png` });
await ql.p.getByRole("button", { name: /\(đề xuất\)/ }).click();
await ql.p.getByRole("button", { name: "Đã phân công" }).waitFor();
step("QL phân công theo đề xuất");

// KTV nhận realtime
await ktv.p.getByText(id).first().waitFor({ timeout: 5000 });
step(`KTV thấy ${id} trong danh sách việc`);
await ktv.p.screenshot({ path: `${out}/2-tech.png` });

// SV nhận thông báo
await sv.p.goto(W + "/notifications"); // tải lại trang: thông báo realtime vẫn còn
await sv.p.getByText(new RegExp(`${id} đã được phân công`)).first().waitFor({ timeout: 5000 });
step("SV có thông báo phân công");
await sv.p.screenshot({ path: `${out}/3-notif.png` });

// Offline: mở form khi còn mạng, mất mạng lúc bấm gửi → vào hàng đợi IndexedDB; có mạng lại thì gửi lên API thật
await sv.p.goto(W + "/report/p304");
await sv.p.locator("textarea").fill("Ổ cắm bàn giảng viên có tia lửa điện khi cắm sạc");
await sv.c.setOffline(true);
await sv.p.waitForTimeout(300);
await sv.p.getByRole("button", { name: "Gửi báo cáo" }).click();
await sv.p.getByRole("heading", { name: "Đã lưu vào hàng đợi" }).waitFor();
step("Mất mạng: báo cáo vào hàng đợi");
await sv.p.screenshot({ path: `${out}/4-queued.png` });
const before = await (await fetch("http://localhost:4000/health")).json();
await sv.c.setOffline(false);
const t1 = Date.now();
await ql.p.goto(W + "/admin/dispatch");
await ql.p.getByText(/Ổ cắm bàn giảng viên/).first().waitFor({ timeout: 8000 });
step(`Có mạng lại: QL thấy báo cáo offline sau ${Date.now() - t1} ms`);
await ql.p.screenshot({ path: `${out}/5-after-offline.png` });

// Gửi lại cùng khoá (giả lập SW và client cùng gửi) không tạo bản trùng
const n = await sv.p.evaluate(async () => {
  const s = JSON.parse(localStorage.getItem("dau.session"));
  const db = await new Promise((r) => { const q = indexedDB.open("dau-smart-campus", 2); q.onsuccess = () => r(q.result); });
  const sent = await new Promise((r) => { const q = db.transaction("sent").objectStore("sent").getAll(); q.onsuccess = () => r(q.result); });
  const rec = sent.at(-1);
  const res = await fetch("http://localhost:4000/incidents", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.token}`, "Idempotency-Key": rec.idempotencyKey }, body: JSON.stringify({ title: rec.title, description: rec.description, roomCode: rec.roomCode, photos: 0 }) });
  return { status: res.status, body: await res.json(), sentAs: rec.sentAs };
});
step(`Gửi lại cùng Idempotency-Key → HTTP ${n.status}, duplicate=${n.body.duplicate}, id ${n.body.id} = ${n.sentAs}`);

// KTV chấp nhận việc → SV thấy trạng thái đổi
await ktv.p.goto(W + "/tech/" + id);
await sv.p.goto(W + "/incidents/" + id);
await ktv.p.getByRole("button", { name: "Nhận việc" }).click();
await ktv.p.getByRole("button", { name: /Quét QR xác nhận có mặt/ }).waitFor();
step("KTV nhận việc (PATCH kèm version)");
await sv.p.getByText(/đã nhận việc/i).first().waitFor({ timeout: 5000 });
step("SV thấy tin hệ thống 'đã nhận việc' trong luồng trao đổi, realtime");
await sv.p.locator("input, textarea").last().fill("Em cảm ơn, lớp đang chờ ạ");
await sv.p.keyboard.press("Enter");
await ktv.p.goto(W + "/incidents/" + id);
await ktv.p.getByText("Em cảm ơn, lớp đang chờ ạ").waitFor({ timeout: 5000 });
step("Chat: KTV nhận tin nhắn của SV");
await ktv.p.screenshot({ path: `${out}/6-thread.png` });

// FR-CHAT-04: màn Tin nhắn liệt kê luồng theo sự cố, đếm tin chưa đọc; mở luồng thì hết chưa đọc
await sv.p.goto(W + "/messages");
await ktv.p.locator("input, textarea").last().fill("Em đang lên P.305 ạ");
await ktv.p.keyboard.press("Enter");
const row = sv.p.getByRole("link", { name: new RegExp(`#${id}`) });
await row.getByText("Chưa đọc:").waitFor({ timeout: 5000 });
step(`Tin nhắn: SV thấy luồng #${id} có tin chưa đọc từ KTV`);
await row.click();
await sv.p.getByText("Em đang lên P.305 ạ").waitFor();
await sv.p.waitForTimeout(300); // effect ghi "đã đọc" chạy sau khi vẽ
await sv.p.goto(W + "/messages");
await sv.p.getByRole("link", { name: new RegExp(`#${id}`) }).waitFor();
if (await sv.p.getByRole("link", { name: new RegExp(`#${id}`) }).getByText("Chưa đọc:").count()) throw new Error("Mở luồng rồi vẫn còn chưa đọc");
step("Mở luồng → hết chưa đọc");

// Sơ đồ (FR-ROOM-03): GV báo sự cố ở WC 2.1 qua API → SV (không liên quan) thấy ô WC tô đỏ nhờ /rooms/status
const API = "http://localhost:4000";
const gv = (await (await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "tung_gv01@dau.edu.vn", password: "demo1234" }) })).json()).accessToken;
const wc = await fetch(`${API}/incidents`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${gv}`, "Idempotency-Key": crypto.randomUUID() },
  body: JSON.stringify({ title: "Vòi nước rò", description: "Vòi bồn rửa rò nước liên tục", roomCode: "WC 2.1", photos: 1 }),
});
if (!wc.ok) throw new Error(`Tạo sự cố WC 2.1 lỗi ${wc.status}`);
await sv.p.goto(W + "/map");
await sv.p.getByRole("tab", { name: "T2" }).click();
const wcCell = sv.p.getByRole("button", { name: /^WC 2\.1, 1 sự cố đang xử lý$/ });
await wcCell.waitFor({ timeout: 5000 });
await wcCell.click();
await sv.p.getByRole("heading", { name: "WC 2.1" }).waitFor();
const reportHref = await sv.p.getByRole("link", { name: "Báo sự cố tại đây" }).getAttribute("href");
if (reportHref !== "/report/wc-2-1") throw new Error("Link báo sự cố WC sai: " + reportHref);
await sv.p.screenshot({ path: `${out}/r9-map-wc.png` });
step("Sơ đồ: SV thấy WC 2.1 có 1 sự cố (của người khác), báo tại đây → /report/wc-2-1");
console.log("errors:", errors.length ? errors : "không có");
await browser.close();
